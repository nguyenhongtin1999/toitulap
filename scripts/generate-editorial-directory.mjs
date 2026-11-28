import { build } from "esbuild";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const { outputFiles } = await build({
  stdin: { resolveDir: root, contents: [
    'export { MINI_APP_DIRECTORY } from "./content/mini-app-directory.ts";',
    'export { GUIDES } from "./content/guides.ts";',
    'export { HOUSE_GUIDES } from "./content/house-catalog.ts";',
    'export { CLOTHING_GUIDES } from "./content/clothing-catalog.ts";',
    'export { MEAL_GUIDES } from "./content/meal-guides.ts";',
    'export { APP_LIBRARY_GROUPS } from "./lib/app-library.ts";',
  ].join("\n") },
  bundle: true, platform: "node", format: "esm", write: false, logLevel: "warning",
});
const { MINI_APP_DIRECTORY, GUIDES, HOUSE_GUIDES, CLOTHING_GUIDES, MEAL_GUIDES, APP_LIBRARY_GROUPS } =
  await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"));
const apps = new Map(MINI_APP_DIRECTORY.map(app => [app.id, app]));
const mealGroups = { recipes: "Công thức", plan: "Lên thực đơn", pantry: "Nguyên liệu", nutrition: "Dinh dưỡng",
  water: "Nước uống", shopping: "Đi chợ", saved: "Món đã lưu" };
const guideRows = (guides, group, hint) => guides.map(guide => ({ id: guide.id, group: group(guide), label: guide.title, hint: hint(guide) }));
const rows = {
  apps: APP_LIBRARY_GROUPS.flatMap(group => group.ids.map(id => {
    const app = apps.get(id);
    if (!app) throw new Error("Missing mini app in directory: " + id);
    return { id, group: group.title, label: app.shortTitle, hint: app.subtitle };
  })),
  explore: guideRows(GUIDES.filter(guide => guide.status === "published"), guide => guide.category, guide => guide.summary[0] ?? ""),
  house: guideRows(HOUSE_GUIDES, guide => guide.category, guide => guide.note),
  clothing: guideRows(CLOTHING_GUIDES, guide => guide.category, guide => guide.note),
  meal: guideRows(MEAL_GUIDES, guide => mealGroups[guide.app], guide => guide.subtitle),
};
for (const [area, items] of Object.entries(rows)) {
  if (new Set(items.map(item => item.id)).size !== items.length || items.some(item =>
    !/^[A-Za-z0-9_-]+$/.test(item.id) || typeof item.group !== "string" || !item.label || typeof item.hint !== "string")) {
    throw new Error("Invalid editorial catalogue: " + area);
  }
}
const lines = ["// Generated from the app and guide catalogues. Run node scripts/generate-editorial-directory.mjs.", "export const EDITORIAL_DIRECTORY_SOURCE = {"];
for (const [area, items] of Object.entries(rows)) {
  lines.push("  " + area + ": [", ...items.map(item => "    " + JSON.stringify(item) + ","), "  ],");
}
const output = [...lines, "} as const;", ""].join("\n");
const destination = new URL("../content/editorial-directory.generated.ts", import.meta.url);
if (process.argv.includes("--check")) {
  const actual = await readFile(destination, "utf8").catch(() => "");
  if (actual !== output) {
    console.error("Editorial directory is out of date. Run node scripts/generate-editorial-directory.mjs.");
    process.exitCode = 1;
  }
} else await writeFile(destination, output);
