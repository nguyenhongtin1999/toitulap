import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('Thanh đáy chung (mẫu 3 + 4): viên trắng, mục đang mở là viên màu của trang có chữ, nút tròn thêm mới cùng màu', () => {
  const css = src('app/bento-dock.css'), dock = src('components/bento-dock.tsx');
  assert.match(css, /MIT, Copyright \(c\) 2026 ScreenBench/); assert.match(dock, /ScreenBench/);
  for (const [accent, hex] of [['peach', '#FFB899'], ['lime', '#D8EE2E'], ['mint', '#8FD9B6'], ['sky', '#9DC4F2']]) assert.match(css, new RegExp(`\\[data-accent="${accent}"\\] \\{ --bd-accent: ${hex}; \\}`), accent);
  assert.match(css, /\.bd-dock > button\[aria-current="page"\] \{ flex: 1\.9 1 0; flex-direction: row;[^}]*background: var\(--bd-accent\); color: #18181B;/, 'mục đang mở giãn thành viên màu có chữ');
  assert.match(css, /\.bd-fab \{[^}]*border-radius: 50%; background: var\(--bd-accent\);/, 'nút thêm tròn cùng màu');
  // Viền ngoài nhẹ kiểu thẻ Ví: nét xám mảnh nằm ngoài mép, không có vòng trắng 2px.
  assert.match(css, /--bd-frame-shadow: 0 0 0 1px rgb\(32 34 39 \/ \.25\), 0 4px 0 rgb\(32 34 39 \/ \.125\)/, 'nét xám ngoài mép');
  assert.ok(!css.includes('0 0 0 2px #FFFFFF'), 'không còn vòng trắng 2px');
  for (const sel of ['.bd-dock', '.bd-fab']) assert.match(css, new RegExp(sel.replace('.', '\\.') + ' \\{[^}]*border: 0;[^}]*box-shadow: var\\(--bd-frame-shadow\\)'), sel);
  assert.match(css, /prefers-reduced-motion: no-preference/); assert.match(css, /html:not\(\[data-reduce-motion="true"\]\)/);
  assert.match(dock, /aria-label=\{name\} aria-current=\{!onClick && current === id \? 'page' : undefined\} style=/, 'mỗi mục có tên đầy đủ cho trình đọc màn hình');
  assert.match(dock, /const grow = \(text: string, count: number\) => text\.length <= 4 \? 1\.4 : count >= 5 \? 2\.1 : 1\.9;/, 'viên màu giãn vừa đủ cho chữ');
  assert.match(dock, /<button type="button" className="bd-fab" aria-label=\{add\.label\}/);
  for (const file of ['app/layout.tsx', 'web-pages/app-styles.ts']) assert.match(src(file), /reflect-bento\.css";\n\s*import "(\.\/|\.\.\/app\/)bento-dock\.css";/, file);
  // Năm trang dùng chung thanh đáy, mỗi trang một màu; nút + ở đầu trang chuyển xuống thanh đáy.
  for (const [file, accent, head] of [['components/people-workspace.tsx', 'lavender', 'px-add'], ['components/reflect-workspace.tsx', 'peach', 'rx-add'], ['components/growth-workspace.tsx', 'lime', 'gx-add'], ['components/wallet-workspace.tsx', 'mint', null], ['components/habit-workspace.tsx', 'sky', 'hx-add']]) {
    const page = src(file);
    assert.match(page, new RegExp(`<BentoDock label="[^"]+" accent="${accent}"`), file);
    if (head) assert.ok(!page.includes(head), `${file}: nút + ở đầu trang đã chuyển xuống thanh đáy`);
  }
});
