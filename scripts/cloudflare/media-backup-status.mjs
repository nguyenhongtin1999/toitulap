#!/usr/bin/env node
// Đọc tiến độ sao lưu ảnh (_backup/state.json trong bucket sao lưu) và in ra số liệu.
// Chỉ đọc. Không in tên khoá ảnh vì log của kho mã công khai.
import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const wranglerBin = process.env.WRANGLER_BIN || resolve(root, "node_modules/.bin/wrangler");
const BACKUP = process.env.R2_BACKUP_BUCKET || `${process.env.R2_BUCKET || "toi-tu-lap-uploads"}-backup`;
const HOUR = 3_600_000;

const iso = (ms) => (typeof ms === "number" && ms > 0 ? new Date(ms).toISOString() : null);
/** Chỉ số liệu: không có cursor, không có danh sách khoá. */
export function summarize(state, now = Date.now()) {
  const pass = state?.lastFullPass ?? null, run = state?.lastRun ?? null, verify = state?.lastVerify ?? null;
  const stale = !run || now - run.at > 3 * HOUR;
  const fullPass = pass && { finishedAt: iso(pass.finishedAt), objects: pass.objects, megabytes: Math.round((pass.bytes / 1048576) * 10) / 10, copied: pass.copied, identical: pass.identical, failed: pass.failed, skippedLarge: pass.skippedLarge, keptAfterDelete: pass.keptAfterDelete, purged: pass.purged };
  const healthy = Boolean(pass && !stale && pass.failed === 0 && pass.skippedLarge === 0 && pass.identical === pass.objects && (!verify || verify.ok));
  return {
    healthy,
    lastRun: run && { at: iso(run.at), copied: run.copied, purged: run.purged, failed: run.failed, complete: run.complete },
    stale,
    fullPass,
    currentPass: state?.pass ? { startedAt: iso(state.pass.startedAt), objectsSoFar: state.pass.objects } : null,
    keptAfterDelete: Object.keys(state?.missing ?? {}).length,
    lastVerify: verify && { at: iso(verify.at), ok: verify.ok, method: verify.method },
  };
}

async function main() {
  let text;
  try {
    text = execFileSync(wranglerBin, ["r2", "object", "get", `${BACKUP}/_backup/state.json`, "--remote", "--pipe"], { cwd: root, encoding: "utf8", env: { ...process.env, CI: "true", WRANGLER_SEND_METRICS: "false" }, stdio: ["ignore", "pipe", "ignore"], maxBuffer: 64 * 1024 * 1024 });
  } catch {
    console.log(JSON.stringify({ healthy: false, error: "Chưa có tệp tiến độ: lịch chạy đầu tiên (phút 17 mỗi giờ) chưa chạy hoặc chưa ghi được." }, null, 2));
    process.exit(1);
  }
  const summary = summarize(JSON.parse(text.slice(text.indexOf("{"))));
  console.log(JSON.stringify(summary, null, 2));
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, "## Sao lưu ảnh\n\n```json\n" + JSON.stringify(summary, null, 2) + "\n```\n");
  if (!summary.healthy) process.exit(1);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
