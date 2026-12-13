#!/usr/bin/env node
// Deploys the built app (dist/) to Cloudflare Workers with a D1 database.
// Run after `npm run build`. Used by .github/workflows/deploy-cloudflare.yml.
//
// Environment:
//   CLOUDFLARE_API_TOKEN   required (read by wrangler)
//   CLOUDFLARE_ACCOUNT_ID  optional when the token can see a single account
//   FIREBASE_WEB_CONFIG    required: the firebaseConfig block copied from the Firebase console
//   ADMIN_GOOGLE_EMAIL     optional: verified Google email of the single Admin account
//   R2_BUCKET              optional: an existing R2 bucket name for avatars and uploads
//   R2_BACKUP_BUCKET       optional: bucket for the hourly photo backup (default: <R2_BUCKET>-backup)
//   WORKER_NAME, D1_NAME   optional overrides
//
// The admin content pages need TTL_CONTENT_MFA_KEY (encrypts each editor's authenticator secret).
// It is generated once on Cloudflare as a Worker secret and never printed or stored in the repo.
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const WORKER_NAME = process.env.WORKER_NAME || "toi-tu-lap";
const D1_NAME = process.env.D1_NAME || "toi-tu-lap-db";
const wranglerBin = process.env.WRANGLER_BIN || resolve(root, "node_modules/.bin/wrangler");

function wrangler(args, { capture = false } = {}) {
  console.log(`$ wrangler ${args.join(" ")}`);
  const output = execFileSync(wranglerBin, args, {
    cwd: root,
    encoding: "utf8",
    env: { ...process.env, CI: "true", WRANGLER_SEND_METRICS: "false" },
    stdio: ["ignore", "pipe", "inherit"],
    maxBuffer: 64 * 1024 * 1024,
  });
  if (!capture) process.stdout.write(output);
  return output;
}

function fail(message) {
  console.error(`::error::${message}`);
  process.exit(1);
}

// Accepts the console's JavaScript snippet or plain JSON.
function firebaseVars(text) {
  const pick = (key) =>
    text.match(new RegExp(`["']?${key}["']?\\s*:\\s*["']([^"']+)["']`))?.[1]?.trim();
  const vars = {
    FIREBASE_API_KEY: pick("apiKey"),
    FIREBASE_AUTH_DOMAIN: pick("authDomain"),
    FIREBASE_PROJECT_ID: pick("projectId"),
    FIREBASE_APP_ID: pick("appId"),
  };
  const missing = Object.entries(vars).filter(([, value]) => !value).map(([name]) => name);
  if (missing.length) {
    fail(`Secret FIREBASE_WEB_CONFIG thiếu ${missing.join(", ")}. Dán nguyên khối firebaseConfig từ Firebase console.`);
  }
  return vars;
}

function listDatabases() {
  const text = wrangler(["d1", "list", "--json"], { capture: true });
  const start = text.indexOf("[");
  if (start < 0) fail("Không đọc được danh sách D1 từ wrangler.");
  return JSON.parse(text.slice(start));
}

function ensureDatabase() {
  let found = listDatabases().find((db) => db.name === D1_NAME);
  if (!found) {
    wrangler(["d1", "create", D1_NAME]);
    found = listDatabases().find((db) => db.name === D1_NAME);
  }
  const id = found?.uuid || found?.id;
  if (!id) fail(`Không tạo hoặc tìm được cơ sở dữ liệu D1 "${D1_NAME}".`);
  return id;
}

// Find the account the token can reach, so CLOUDFLARE_ACCOUNT_ID is not needed for one account.
async function resolveAccountId() {
  if (process.env.CLOUDFLARE_ACCOUNT_ID || process.env.WRANGLER_BIN) return;
  try {
    const response = await fetch("https://api.cloudflare.com/client/v4/accounts?per_page=50", {
      headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}` },
    });
    const body = await response.json();
    const accounts = Array.isArray(body?.result) ? body.result : [];
    if (accounts.length === 1) {
      process.env.CLOUDFLARE_ACCOUNT_ID = accounts[0].id;
      console.log(`Tài khoản Cloudflare: ${accounts[0].name}`);
    } else if (accounts.length > 1) {
      fail("Token thấy nhiều tài khoản Cloudflare. Thêm secret CLOUDFLARE_ACCOUNT_ID để chọn một tài khoản.");
    } else if (!response.ok) {
      fail(`Cloudflare từ chối token (HTTP ${response.status}). Kiểm tra lại secret CLOUDFLARE_API_TOKEN.`);
    }
  } catch (error) {
    console.log(`Không tự tìm được Account ID (${error.message}); để wrangler tự xác định.`);
  }
}

// Create the admin pages' encryption key once. Rotating it would unlink every authenticator,
// so an existing key is always kept.
async function ensureEditorialKey() {
  const account = process.env.CLOUDFLARE_ACCOUNT_ID;
  if (process.env.WRANGLER_BIN) return;
  if (!account) {
    console.log("::warning::Chưa xác định được tài khoản Cloudflare nên chưa tạo khoá xác thực hai bước cho trang Quản trị.");
    return;
  }
  const url = `https://api.cloudflare.com/client/v4/accounts/${account}/workers/scripts/${WORKER_NAME}/secrets`;
  const headers = { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}` };
  try {
    const listed = await (await fetch(url, { headers })).json();
    if (!listed?.success || !Array.isArray(listed.result)) throw new Error("không đọc được danh sách secret");
    if (listed.result.some((secret) => secret?.name === "TTL_CONTENT_MFA_KEY")) {
      console.log("Khoá xác thực hai bước của trang Quản trị: đã có.");
      return;
    }
    const created = await (await fetch(url, {
      method: "PUT",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ name: "TTL_CONTENT_MFA_KEY", text: randomBytes(32).toString("hex"), type: "secret_text" }),
    })).json();
    if (!created?.success) throw new Error("Cloudflare từ chối tạo secret");
    console.log("Khoá xác thực hai bước của trang Quản trị: đã tạo (chỉ lưu trên Cloudflare).");
  } catch (error) {
    console.log(`::warning::Chưa tạo được khoá xác thực hai bước cho trang Quản trị (${error.message}).`);
  }
}

// R2 keeps avatars and uploaded photos. Create the bucket when R2 is enabled on the account
// and the token has R2 permission; otherwise deploy without it (photo features show "not ready").
function ensureBucket(name) {
  try {
    const list = wrangler(["r2", "bucket", "list"], { capture: true });
    if (!list.split(/\s+/).includes(name)) wrangler(["r2", "bucket", "create", name]);
    console.log(`R2 bucket "${name}" sẵn sàng.`);
    return name;
  } catch {
    console.log(
      `::warning::Chưa dùng được R2 (cần bật R2 trên Cloudflare và thêm quyền Workers R2 Storage · Edit cho token). Triển khai tiếp mà chưa có kho ảnh.`,
    );
    return null;
  }
}

if (!process.env.CLOUDFLARE_API_TOKEN) fail("Thiếu secret CLOUDFLARE_API_TOKEN.");
if (!process.env.FIREBASE_WEB_CONFIG) fail("Thiếu secret FIREBASE_WEB_CONFIG.");
await resolveAccountId();

const vars = firebaseVars(process.env.FIREBASE_WEB_CONFIG);
const admin = process.env.ADMIN_GOOGLE_EMAIL?.trim();
if (admin) vars.ADMIN_GOOGLE_EMAIL = admin;

const databaseId = ensureDatabase();
console.log(`D1 "${D1_NAME}": ${databaseId}`);

// Apply the drizzle migrations in file-name order. Wrangler records applied ones.
const d1Config = resolve(root, "dist", "d1.wrangler.json");
writeFileSync(
  d1Config,
  JSON.stringify(
    {
      name: WORKER_NAME,
      compatibility_date: "2026-05-15",
      d1_databases: [
        { binding: "DB", database_name: D1_NAME, database_id: databaseId, migrations_dir: "../drizzle" },
      ],
    },
    null,
    2,
  ),
);
wrangler(["d1", "migrations", "apply", D1_NAME, "--remote", "--config", d1Config]);

// Point the Worker config generated by the build at the real database and settings.
const workerConfigPath = resolve(root, "dist", "server", "wrangler.json");
const config = JSON.parse(readFileSync(workerConfigPath, "utf8"));
config.name = WORKER_NAME;
if ("topLevelName" in config) config.topLevelName = WORKER_NAME;
config.workers_dev = true;
config.d1_databases = [{ binding: "DB", database_name: D1_NAME, database_id: databaseId }];
const bucket = ensureBucket(process.env.R2_BUCKET || "toi-tu-lap-uploads");
// Bản sao ảnh ở một bucket riêng, cập nhật mỗi giờ bởi lịch chạy của Worker (server/media-backup.ts).
const backupBucket = bucket ? ensureBucket(process.env.R2_BACKUP_BUCKET || `${bucket}-backup`) : null;
const MEDIA_BACKUP_CRON = "17 * * * *";
config.r2_buckets = [
  ...(bucket ? [{ binding: "BUCKET", bucket_name: bucket }] : []),
  ...(backupBucket ? [{ binding: "MEDIA_BACKUP", bucket_name: backupBucket }] : []),
];
config.triggers = { ...(config.triggers || {}), crons: backupBucket ? [MEDIA_BACKUP_CRON] : [] };
config.vars = { ...(config.vars || {}), ...vars };
writeFileSync(workerConfigPath, JSON.stringify(config));

const output = wrangler(["deploy"], { capture: true });
process.stdout.write(output);
const url = output.match(/https:\/\/[a-z0-9.-]+\.workers\.dev/i)?.[0];
if (url && process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(
    process.env.GITHUB_STEP_SUMMARY,
    `## Đã triển khai\n\n${url}\n\nThêm \`${new URL(url).hostname}\` vào Firebase → Authentication → Settings → Authorized domains.\n`,
  );
}
await ensureEditorialKey();
console.log(url ? `Ứng dụng: ${url}` : "Đã triển khai.");
