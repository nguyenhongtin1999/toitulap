import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";

test("renders the Tôi Tự Lập shell metadata", async () => {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  const response = await worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );

  assert.equal(response.status, 200);
  assert.match(
    response.headers.get("content-type") ?? "",
    /^text\/html\b/i,
  );
  const html = await response.text();
  assert.match(html, /<html[^>]*\blang=["']vi["']/i);
  assert.match(html, /Tôi Tự Lập/i);
  assert.doesNotMatch(html, /codex-preview/i);
  assert.match(html, /Đang mở không gian của bạn/);
  assert.doesNotMatch(html, /Nguyễn Hồng Tính/);
  assert.doesNotMatch(html, /class="identity-card"/);
});

test("ships the font files referenced by the production styles", async () => {
  const root = new URL("../dist/client/", import.meta.url);
  const files = await readdir(root, { recursive: true });
  const styles = (await Promise.all(files.filter(file => file.endsWith(".css")).map(file => readFile(new URL(file, root), "utf8")))).join("\n");
  assert.doesNotMatch(styles, /url\([^)]*\/workspace\//);
  const fonts = [...styles.matchAll(/url\(["']?(\/fonts\/[^\s"')]+\.woff2)["']?\)/g)].map(match => match[1]);
  assert.ok(fonts.length > 0, "Production CSS must reference the bundled fonts");
  for (const font of new Set(fonts)) {
    const content = await readFile(new URL(font.slice(1), root));
    assert.equal(content.subarray(0, 4).toString(), "wOF2", `Valid WOFF2 asset: ${font}`);
  }
});

test("uses Light by default, keeps a two-state quick toggle, and offers Auto in Control Center", async () => {
  const [pageSource, layoutSource] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
  ]);

  assert.match(pageSource, /useState<AppearanceMode>\("light"\)/);
  assert.match(pageSource, /let savedAppearance: AppearanceMode = "light"/);
  assert.match(pageSource, /type AppearanceMode = "light" \| "dark" \| "auto"/);
  assert.match(pageSource, /appearance === "light" \|\| appearance === "dark" \|\| appearance === "auto"/);
  const controls = await readFile(new URL("../components/control-center.tsx", import.meta.url), "utf8");
  assert.match(controls, /id:"auto",label:"Tự động"/);
  assert.match(pageSource, /chooseAppearance\(isDarkAppearance \? "light" : "dark"\)/);
  assert.match(pageSource, /const resolvedAppearance = isDarkAppearance \? "dark" : "light"/);
  assert.match(layoutSource, /m==="auto"\|\|m==="system"/);
});

test("Control Center contains real app tools with working integration and no phone simulations", async () => {
  const [page, controls, styles] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../components/control-center.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/control-center.css", import.meta.url), "utf8"),
  ]);
  assert.doesNotMatch(page, /systemToggles|toggleSystem|setBrightness|setVolume|cycleFocusSound/);
  assert.doesNotMatch(controls, /Bluetooth|Wi.?Fi|Đến 07:00|Vuốt lên từ cạnh dưới|TÔI TỰ LẬP OS/);
  assert.match(page, /onToggleFocus=\{toggleFocusTimer\}/);
  assert.match(page, /onFocusSound=\{chooseFocusSound\}/);
  assert.match(page, /onDayMode=\{chooseDayMode\}/);
  // Ghi nhanh trong Trung tâm điều khiển mở Ghi chú ý tưởng (bảng Ghi nhanh cũ đã bỏ).
  assert.match(page, /shortcut === "capture"[^\n]*openIdea\("Trung tâm điều khiển"\)/);
  assert.match(page, /shortcut === "saved"\) openUtilityMenu\("saved"\)/);
  assert.match(controls, /account\.isMember/);
  assert.match(controls, /role="dialog" aria-modal="true" aria-labelledby="control-title"/);
  assert.match(controls, /event\.key !== "Tab"/);
  assert.match(controls, /Âm thanh nền Focus/);
  assert.match(styles, /\.cc-content\s*\{[^}]*overflow-y: auto;[^}]*touch-action: pan-y;/);
  assert.match(styles, /\.iphone-shell\[data-theme="dark"\] \.control-center/);
});

test("uses the logo as a Home button and reserves top utilities for explicit controls", async () => {
  const [pageSource, styles] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);

  assert.match(pageSource, /<button type="button" className="app-utility-brand" onClick=\{onHome\} disabled=\{disabled\} aria-label="Về Màn hình chính"/);
  const homeHandler = pageSource.slice(pageSource.indexOf('const goHome ='), pageSource.indexOf('const prepareScreenLock ='));
  assert.match(homeHandler, /const goHome = \(\) => requestHealthExit\(\(\) => \{[^}]*commitActiveApp\(null\);[^}]*setMenuOpen\(false\);[^}]*setOverlay\(null\);[^}]*setHomePage\(0\);[^}]*\}\);/s);
  assert.match(pageSource, /onHome=\{goHome\}/);
  assert.doesNotMatch(pageSource, /dragStart\.current\.y < 88[^;]*setOverlay/);
  assert.match(pageSource, /onControl=\{\(\) => \{ setIslandOpen\(false\); setOverlay\("control"\); \}\}/);
  assert.match(pageSource, /onNotifications=\{\(\) => \{ setIslandOpen\(false\); setOverlay\("notifications"\); \}\}/);
  assert.match(styles, /\.app-utility-brand\s*\{[^}]*pointer-events:\s*auto;/s);
});

test("keeps Spotlight accessible, scrollable, and theme-aware", async () => {
  const [pageSource, styles] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);

  assert.match(pageSource, /aria-label="Tìm kiếm"/);
  assert.match(pageSource, /aria-label="Tìm kiếm trong Tôi Tự Lập"/);
  assert.doesNotMatch(pageSource, /id="spotlight-title"/);
  assert.doesNotMatch(pageSource, />TÌM TRONG</);
  assert.match(pageSource, /aria-live="polite"/);
  assert.match(pageSource, /Xóa nội dung tìm kiếm/);
  assert.doesNotMatch(pageSource, /Chạm để tìm/);
  assert.equal((pageSource.match(/className="spotlight-private"/g) ?? []).length, 1);
  assert.match(pageSource, /<LockKeyhole size=\{12\} \/> Trên thiết bị<\/span>/);
  assert.match(pageSource, /aria-label="Tìm kiếm được xử lý trực tiếp trên thiết bị"/);
  assert.match(styles, /\.spotlight-scroll\s*\{[^}]*overflow-y:\s*auto;[^}]*overscroll-behavior:\s*contain;[^}]*touch-action:\s*pan-y;/s);
  assert.match(styles, /--spotlight-glass:\s*rgba\(255, 255, 255, \.7\)/);
  assert.match(styles, /\.iphone-shell\[data-theme="dark"\][^}]*\.spotlight-overlay\s*\{[^}]*--spotlight-glass:\s*rgba\(19, 24, 35, \.74\)/s);
  assert.match(styles, /\.spotlight-search-field input:focus-visible\s*\{[^}]*outline:\s*0;/s);
  assert.match(styles, /\.spotlight-row-trailing\s*\{[^}]*color:\s*var\(--spotlight-muted\);/s);
});
