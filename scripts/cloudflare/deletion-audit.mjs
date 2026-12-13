#!/usr/bin/env node
// Kiểm tra sau khi xoá tài khoản: không còn dữ liệu, ảnh gốc hay bản sao ảnh của tài khoản đã xoá.
// Chỉ đọc D1 và R2. Chỉ in số đếm; mã tài khoản và tên khoá ảnh không bao giờ được in
// (log của kho mã công khai).
import { execFileSync } from "node:child_process";
import { appendFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { mediaOwner } from "../../server/media-backup.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const D1_NAME = process.env.D1_NAME || "toi-tu-lap-db";
const MAIN = process.env.R2_BUCKET || "toi-tu-lap-uploads";
const BACKUP = process.env.R2_BACKUP_BUCKET || `${MAIN}-backup`;
const wranglerBin = process.env.WRANGLER_BIN || resolve(root, "node_modules/.bin/wrangler");

/** Chỉ số đếm từ các tập khoá; không trả về khoá hay mã nào. */
export function auditCounts({ accountIds, fileKeys, mainKeys, backupKeys, d1 }) {
  const accounts = new Set(accountIds), files = new Set(fileKeys), main = new Set(mainKeys);
  const owned = (keys) => keys.filter((key) => mediaOwner(key) !== null);
  const gone = (keys) => owned(keys).filter((key) => !accounts.has(mediaOwner(key))).length;
  const backup = backupKeys.filter((key) => !key.startsWith("_backup/"));
  const r2 = {
    mainObjects: mainKeys.length,
    mainOwnedObjects: owned(mainKeys).length,
    mainOwnedByDeletedAccounts: gone(mainKeys),
    mainOwnedWithoutFileRow: owned(mainKeys).filter((key) => !files.has(key)).length,
    fileRowsWithoutObject: fileKeys.filter((key) => !main.has(key)).length,
    backupObjects: backup.length,
    backupOwnedByDeletedAccounts: gone(backup),
  };
  const problems = [
    d1.foreignKeyViolations && "dòng mồ côi theo khoá ngoại",
    d1.orphanUploads && "phiếu tải lên của tài khoản không còn",
    d1.reportsAboutDeletedProfiles && "báo cáo nhắm vào hồ sơ đã xoá",
    d1.pendingDeletions && "yêu cầu xoá chưa hoàn tất",
    d1.pendingDeletionFiles && "tệp chờ xoá",
    r2.mainOwnedByDeletedAccounts && "ảnh gốc của tài khoản đã xoá",
    r2.backupOwnedByDeletedAccounts && "bản sao ảnh của tài khoản đã xoá",
    r2.mainOwnedWithoutFileRow && "ảnh không có dòng account_files",
    r2.fileRowsWithoutObject && "dòng account_files không có ảnh",
  ].filter(Boolean);
  return { clean: problems.length === 0, problems, d1, r2 };
}

function wrangler(args) {
  console.log(`$ wrangler ${args.filter((arg) => !arg.startsWith("SELECT") && !arg.startsWith("PRAGMA")).join(" ")}`);
  return execFileSync(wranglerBin, args, { cwd: root, encoding: "utf8", env: { ...process.env, CI: "true", WRANGLER_SEND_METRICS: "false" }, stdio: ["ignore", "pipe", "inherit"], maxBuffer: 256 * 1024 * 1024 });
}
const json = (text) => JSON.parse(text.slice(text.search(/[\[{]/)));
let config = null;
const rows = (sql) => { const parsed = json(wrangler(["d1", "execute", D1_NAME, "--remote", "--json", "--command", sql, "--config", config])); return (Array.isArray(parsed) ? parsed[0] : parsed)?.results ?? []; };
const count = (sql) => Number(rows(sql)[0]?.n ?? NaN);

async function accountId() {
  if (process.env.CLOUDFLARE_ACCOUNT_ID) return process.env.CLOUDFLARE_ACCOUNT_ID;
  const body = await (await fetch("https://api.cloudflare.com/client/v4/accounts?per_page=50", { headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}` } })).json();
  if (body?.result?.length !== 1) throw new Error("Không xác định được một tài khoản Cloudflare.");
  return body.result[0].id;
}
async function listKeys(account, bucket) {
  const keys = []; let cursor = "";
  for (let page = 0; page < 1000; page++) {
    const url = new URL(`https://api.cloudflare.com/client/v4/accounts/${account}/r2/buckets/${bucket}/objects`);
    url.searchParams.set("per_page", "1000");
    if (cursor) url.searchParams.set("cursor", cursor);
    const response = await fetch(url, { headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}` } });
    const body = await response.json();
    if (!response.ok || body?.success === false) throw new Error(`Không liệt kê được bucket ${bucket} (HTTP ${response.status}).`);
    const objects = Array.isArray(body.result) ? body.result : body.result?.objects ?? [];
    for (const object of objects) keys.push(object.key);
    cursor = body.result_info?.cursor || "";
    if (!body.result_info?.is_truncated || !cursor) break;
  }
  return keys;
}

async function main() {
  const dir = mkdtempSync(join(tmpdir(), "ttl-audit-"));
  try {
    const listed = json(wrangler(["d1", "list", "--json"])).find((db) => db.name === D1_NAME);
    config = join(dir, "audit.wrangler.json");
    writeFileSync(config, JSON.stringify({ name: "ttl-deletion-audit", compatibility_date: "2026-11-01", d1_databases: [{ binding: "DB", database_name: D1_NAME, database_id: listed?.uuid || listed?.id }] }));
    const d1 = {
      accounts: count("SELECT COUNT(*) AS n FROM accounts"),
      accountData: count("SELECT COUNT(*) AS n FROM account_data"),
      accountFiles: count("SELECT COUNT(*) AS n FROM account_files"),
      communityProfiles: count("SELECT COUNT(*) AS n FROM community_profiles"),
      communityPosts: count("SELECT COUNT(*) AS n FROM community_posts"),
      accountUploads: count("SELECT COUNT(*) AS n FROM account_uploads"),
      orphanUploads: count("SELECT COUNT(*) AS n FROM account_uploads WHERE account_id NOT IN (SELECT id FROM accounts)"),
      reportsAboutDeletedProfiles: count("SELECT COUNT(*) AS n FROM community_reports WHERE target_kind='profile' AND target_id NOT IN (SELECT id FROM accounts)"),
      pendingDeletions: count("SELECT COUNT(*) AS n FROM account_deletions"),
      pendingDeletionFiles: count("SELECT COUNT(*) AS n FROM account_deletion_files"),
      foreignKeyViolations: rows("PRAGMA foreign_key_check").length,
    };
    const accountIds = rows("SELECT id FROM accounts").map((row) => row.id);
    const fileKeys = rows("SELECT object_key FROM account_files").map((row) => row.object_key);
    const account = await accountId();
    const result = auditCounts({ accountIds, fileKeys, mainKeys: await listKeys(account, MAIN), backupKeys: await listKeys(account, BACKUP), d1 });
    const report = { date: new Date().toISOString(), ...result };
    console.log(JSON.stringify(report, null, 2));
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, "## Kiểm tra sau khi xoá tài khoản\n\n```json\n" + JSON.stringify(report, null, 2) + "\n```\n");
    if (!result.clean) process.exitCode = 1;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
