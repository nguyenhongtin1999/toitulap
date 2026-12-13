#!/usr/bin/env node
// Diễn tập sao lưu/khôi phục D1 mà không đụng vào cơ sở dữ liệu thật:
//   1. Đọc thông tin Time Travel (điểm khôi phục hiện tại) của D1 thật — chỉ đọc.
//   2. Xuất toàn bộ D1 thật ra tệp SQL tạm trên máy chạy GitHub Actions.
//   3. Nạp tệp đó vào một D1 tạm mới tạo, so số dòng từng bảng giữa hai bên.
//   4. Luôn xoá D1 tạm và tệp SQL, kể cả khi lỗi.
// Báo cáo chỉ có tên bảng và số dòng, không có dữ liệu người dùng.
import { execFileSync } from "node:child_process";
import { readFileSync, rmSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const D1_NAME = process.env.D1_NAME || "toi-tu-lap-db";
const wranglerBin = process.env.WRANGLER_BIN || resolve(root, "node_modules/.bin/wrangler");

export function parseJsonOutput(text) {
  const start = text.search(/[\[{]/);
  if (start < 0) throw new Error("wrangler không trả về JSON.");
  return JSON.parse(text.slice(start));
}
/** Kết quả `d1 execute --json` → các dòng của câu lệnh đầu tiên. */
export function rowsOf(output) {
  const parsed = parseJsonOutput(output);
  const first = Array.isArray(parsed) ? parsed[0] : parsed;
  return first?.results ?? [];
}
/** Dữ liệu xuất theo thứ tự tên bảng: hoãn kiểm tra khoá ngoại tới cuối để dòng con có thể đứng trước dòng cha. */
export const withDeferredKeys = (sql) => /PRAGMA defer_foreign_keys\s*=\s*(true|on|1)/i.test(sql) ? sql : "PRAGMA defer_foreign_keys = true;\n" + sql;
export const safeTable = (name) => /^[A-Za-z_][A-Za-z0-9_]*$/.test(name) && !name.startsWith("sqlite_") && !name.startsWith("_cf_") && name !== "d1_migrations";
export function compareCounts(source, restored) {
  const tables = [...new Set([...Object.keys(source), ...Object.keys(restored)])].sort();
  const rows = tables.map((table) => ({ table, source: source[table] ?? null, restored: restored[table] ?? null }));
  return { tables: rows, passed: rows.length > 0 && rows.every((r) => r.source !== null && r.source === r.restored) };
}

function wrangler(args) {
  console.log(`$ wrangler ${args.join(" ")}`);
  return execFileSync(wranglerBin, args, { cwd: root, encoding: "utf8", env: { ...process.env, CI: "true", WRANGLER_SEND_METRICS: "false" }, stdio: ["ignore", "pipe", "inherit"], maxBuffer: 256 * 1024 * 1024 });
}
// Một tệp cấu hình tạm liệt kê cả hai D1 để wrangler tìm đúng cơ sở dữ liệu theo tên.
let config = null;
const withConfig = (args) => (config ? [...args, "--config", config] : args);
const query = (db, sql) => rowsOf(wrangler(withConfig(["d1", "execute", db, "--remote", "--json", "--command", sql])));
function databaseId(name) {
  const found = parseJsonOutput(wrangler(["d1", "list", "--json"])).find((db) => db.name === name);
  const id = found?.uuid || found?.id;
  if (!id) throw new Error("Không tìm thấy D1 " + name);
  return id;
}
function writeConfig(dir, names) {
  config = join(dir, "drill.wrangler.json");
  writeFileSync(config, JSON.stringify({ name: "ttl-restore-drill", compatibility_date: "2026-11-01", d1_databases: names.map((name, i) => ({ binding: "DB" + i, database_name: name, database_id: databaseId(name) })) }));
}
function counts(db) {
  const tables = query(db, "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").map((r) => r.name).filter(safeTable);
  const out = {};
  for (const table of tables) out[table] = Number(query(db, `SELECT COUNT(*) AS n FROM "${table}"`)[0]?.n ?? NaN);
  return out;
}

async function main() {
  const started = Date.now(), temp = `${D1_NAME}-restore-drill-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.random().toString(36).slice(2, 7)}`;
  const dir = mkdtempSync(join(tmpdir(), "ttl-drill-")), schema = join(dir, "schema.sql"), data = join(dir, "data.sql");
  const report = { date: new Date().toISOString(), database: D1_NAME, timeTravel: null, exportSeconds: null, restoreSeconds: null, tables: [], passed: false, error: null };
  let created = false;
  try {
    writeConfig(dir, [D1_NAME]);
    try { report.timeTravel = parseJsonOutput(wrangler(withConfig(["d1", "time-travel", "info", D1_NAME, "--json"]))); }
    catch { report.timeTravel = { error: "Không đọc được thông tin Time Travel" }; }
    const source = counts(D1_NAME);
    let t = Date.now();
    // Xuất riêng cấu trúc và dữ liệu: nạp toàn bộ bảng trước, rồi mới nạp dòng, để khoá ngoại tìm thấy bảng cha.
    wrangler(withConfig(["d1", "export", D1_NAME, "--remote", "--no-data", "--output", schema]));
    wrangler(withConfig(["d1", "export", D1_NAME, "--remote", "--no-schema", "--output", data]));
    writeFileSync(data, withDeferredKeys(readFileSync(data, "utf8")));
    report.exportSeconds = Math.round((Date.now() - t) / 1000);
    wrangler(["d1", "create", temp]); created = true;
    writeConfig(dir, [D1_NAME, temp]);
    t = Date.now();
    wrangler(withConfig(["d1", "execute", temp, "--remote", "--yes", "--file", schema]));
    wrangler(withConfig(["d1", "execute", temp, "--remote", "--yes", "--file", data]));
    report.restoreSeconds = Math.round((Date.now() - t) / 1000);
    const result = compareCounts(source, counts(temp));
    report.tables = result.tables; report.passed = result.passed;
  } catch (error) {
    report.error = String(error?.message || error).slice(0, 500);
  } finally {
    if (created) { try { wrangler(withConfig(["d1", "delete", temp, "--skip-confirmation"])); } catch { report.cleanup = "Chưa xoá được D1 tạm " + temp + ": hãy xoá trong Cloudflare."; } }
    rmSync(dir, { recursive: true, force: true });
    report.totalSeconds = Math.round((Date.now() - started) / 1000);
    writeFileSync(resolve(root, "restore-drill-report.json"), JSON.stringify(report, null, 2) + "\n");
    console.log(JSON.stringify({ passed: report.passed, tables: report.tables.length, exportSeconds: report.exportSeconds, restoreSeconds: report.restoreSeconds, error: report.error, cleanup: report.cleanup ?? "ok" }, null, 2));
  }
  if (!report.passed) process.exit(1);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
