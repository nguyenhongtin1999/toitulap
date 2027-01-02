import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('Thanh đáy chung (mẫu 3 + 4): viên trắng, mục đang mở là viên màu của trang có chữ, nút tròn thêm mới cùng màu', () => {
  const css = src('app/bento-dock.css'), dock = src('components/bento-dock.tsx');
  assert.match(css, /MIT, Copyright \(c\) 2026 ScreenBench/); assert.match(dock, /ScreenBench/);
  for (const [accent, hex] of [['peach', '#FFB899'], ['lime', '#D8EE2E'], ['mint', '#45CC8C'], ['sky', '#9DC4F2'], ['pink', '#F5B3DB'], ['lilac', '#DDD1FC'], ['amber', '#FFD15C']]) assert.match(css, new RegExp(`\\[data-accent="${accent}"\\] \\{ --bd-accent: ${hex}; \\}`), accent);
  assert.match(css, /\.bd-dock > button\[aria-current="page"\] \{ flex: 1\.9 1 auto; flex-direction: row;[^}]*background: var\(--bd-accent\); color: #18181B;/, 'mục đang mở giãn thành viên màu có chữ');
  assert.match(css, /\.bd-fab \{[^}]*border-radius: 50%; background: var\(--bd-accent\);/, 'nút thêm tròn cùng màu');
  assert.match(css, /--bd-frame-line: rgb\(32 34 39 \/ \.25\); --bd-frame-shadow: 0 0 0 1px #FFFFFF, 0 4px 0 rgb\(32 34 39 \/ \.125\)/, 'viền ngoài như thẻ Ví, vòng trắng 1px');
  for (const sel of ['.bd-dock', '.bd-fab']) assert.match(css, new RegExp(sel.replace('.', '\\.') + ' \\{[^}]*border: 1px solid var\\(--bd-frame-line\\)[^}]*box-shadow: var\\(--bd-frame-shadow\\)'), sel);
  assert.match(css, /prefers-reduced-motion: no-preference/); assert.match(css, /html:not\(\[data-reduce-motion="true"\]\)/);
  assert.match(dock, /aria-label=\{dot \? `\$\{name\}, \$\{dot\}` : name\} aria-current=\{!onClick && current === id \? 'page' : undefined\} style=/, 'mỗi mục có tên đầy đủ cho trình đọc màn hình, có chấm đỏ thì nói thêm vì sao');
  assert.match(dock, /const grow = \(text: string, count: number\) => text\.length <= 4 \? 1\.4 : count >= 5 \? 2\.1 : 1\.9;/, 'viên màu giãn vừa đủ cho chữ');
  assert.match(dock, /<button type="button" className="bd-fab" disabled=\{disabled\} aria-label=\{add\.label\}/);
  for (const file of ['app/layout.tsx', 'web-pages/app-styles.ts']) assert.match(src(file), /reflect-bento\.css";\n\s*import "(\.\/|\.\.\/app\/)bento-dock\.css";/, file);
  assert.match(src('components/wellbeing-workspace.tsx'), /add=\{\{label:'Bắt đầu nhanh trong Tâm trạng',onClick:\(\)=>setPanel\('switcher'\)\}\}/, 'Tâm trạng: nút + mở Bắt đầu nhanh');
  assert.match(src('components/health-workspace.tsx'), /\{id:'emergency',label:'Khẩn cấp',icon:Phone,danger:true\}/, 'Sức khoẻ: Khẩn cấp vẫn màu đỏ');
  assert.match(css, /\.bd-dock > button\[data-danger\]:not\(\[aria-current="page"\]\) \{ color: #C8321F; \}/);
  assert.match(src('components/clothing-workspace.tsx'), /<BentoDock label="Dock Mặc gì" accent=\{\(!detail&&!\(view==='mix'&&mixMode==='rows'\)&&DOCK_TONE\[view\]\)\|\|'amber'\} disabled=\{!life\.ready\|\|!!life\.conflicts\.clothing\}/, 'Mặc gì: khoá thanh đáy khi dữ liệu chưa sẵn sàng');
  assert.match(src('components/pantry-workspace.tsx'), /add=\{\{label:'Ghi nguyên liệu',onClick:editItem\}\}/);
  assert.match(src('components/papers-workspace.tsx'), /add=\{\{label:'Ghi giấy tờ',onClick:\(\)=>newPaper\(\)\}\}/);
  // Mặc gì đổi màu viên theo mảng màu của từng mục (mẫu 1158, 1167, 1169, 1170, 1163).
  assert.match(src('components/clothing-workspace.tsx'), /const DOCK_TONE[^\n]*=\{mix:'lime',capsule:'mint',palette:'ice',looks:'pink'\};/);
  assert.ok(!src('components/clothing-workspace.tsx').includes('className="clothing-dock"'));
  // Mười một trang còn lại, mỗi trang một màu; nút + ở đầu trang chuyển xuống thanh đáy.
  for (const [file, accent, head] of [['components/people-workspace.tsx', 'lavender', 'px-add'], ['components/reflect-workspace.tsx', 'peach', 'rx-add'], ['components/growth-workspace.tsx', 'lime', 'gx-add'], ['components/wallet-workspace.tsx', 'mint', null], ['components/habit-workspace.tsx', 'lime', 'hx-add'], ['components/wellbeing-workspace.tsx', 'lilac', 'className="mood-dock"'], ['components/transport-workspace.tsx', 'amber', 'className="transport-dock"'], ['components/health-workspace.tsx', 'teal', 'className="health-dock"'], ['components/house-workspace.tsx', 'sand', 'className="house-dock"'], ['components/pantry-workspace.tsx', 'tangerine', 'className="meal-dock"'], ['components/papers-workspace.tsx', 'ice', 'className="papers-dock"']]) {
    const page = src(file);
    assert.match(page, new RegExp(`<BentoDock label="[^"]+" accent="${accent}"`), file);
    if (head) assert.ok(!page.includes(head), `${file}: nút + ở đầu trang đã chuyển xuống thanh đáy`);
  }
});
