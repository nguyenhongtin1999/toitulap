import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import postcss from "postcss";

async function runFixture(name) {
  const runtime = new URL("../.sites-runtime/", import.meta.url);
  await mkdir(runtime, { recursive: true });
  const dir = await mkdtemp(new URL("editorial-catalog-smoke-", runtime));
  try {
    const file = dir + "/smoke.mjs";
    await build({ entryPoints: [new URL("./" + name, import.meta.url).pathname],
      outfile: file, bundle: true, platform: "node", format: "esm", packages: "external", jsx: "automatic", logLevel: "warning" });
    const result = await promisify(execFile)(process.execPath, [file], { timeout: 20000, maxBuffer: 1024 * 1024 });
    console.log(result.stdout.trim());
  } finally { await rm(dir, { recursive: true, force: true }); }
}

test("editorial catalogue keeps the actual editor safe across filters, rename, save, failure and stale reads", () => runFixture("editorial-catalog-ui-smoke.tsx"));
test("overview opens the correct guide or card and protects text entered in the retained editor", () => runFixture("editorial-overview-ui-smoke.tsx"));

test("catalogue status controls retain a scroll rail and compile for mobile Safari", async () => {
  const css = await readFile(new URL("../app/quan-tri/noi-dung/editorial.css", import.meta.url), "utf8");
  const tree = postcss.parse(css);
  const rail = tree.nodes.find(node => node.type === "rule" && node.selector === ".ce-catalog-statuses");
  assert.ok(rail.nodes.some(node => node.prop === "overflow-x" && node.value === "auto"));
  assert.ok(css.includes(":focus-visible"));
  await build({ entryPoints: [new URL("../components/editorial-catalog-picker.tsx", import.meta.url).pathname],
    bundle: true, platform: "browser", target: "safari17", format: "esm", packages: "external", jsx: "automatic", write: false, logLevel: "warning" });
});
