import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {MINI_APP_DIRECTORY} from '../content/mini-app-directory.ts';
import {searchLibraryApps} from '../lib/app-library.ts';
import {COLLECTION_APP_NAMES} from '../lib/collection-sources.mjs';
import {assistantApp} from '../lib/assistant-catalog.mjs';

const root = new URL('../', import.meta.url).pathname;
const read = path => readFileSync(join(root, path), 'utf8');
const sources = ['app', 'components', 'lib'].flatMap(folder => readdirSync(join(root, folder), {recursive: true}).filter(name => /\.(tsx?|mjs|css)$/.test(name)).map(name => [join(folder, name), read(join(folder, name))]));

test('Trợ lý là tên nút và tên ứng dụng ở mọi nơi; Cò Vàng chỉ là tên nhân vật khi trò chuyện', () => {
  const app = MINI_APP_DIRECTORY.find(item => item.id === 'coach');
  assert.deepEqual([app.title, app.shortTitle], ['Trợ lý', 'Trợ lý']);
  assert.equal(COLLECTION_APP_NAMES.coach, 'Trợ lý');
  assert.equal(assistantApp('coach').title, 'Trợ lý');
  assert.match(read('lib/collection-icons.ts'), /coach:\{label:'Trợ lý',/);
  assert.match(read('lib/task-hub.ts'), /coach:'Trợ lý'/);
  assert.match(read('content/editorial-directory.generated.ts'), /\{"id":"coach","group":"[^"]+","label":"Trợ lý",/);
  // Gõ tên nào cũng tìm ra, có dấu hay không dấu.
  for (const query of ['trợ lý', 'tro ly', 'cò vàng', 'Co Vang']) assert.ok(searchLibraryApps(MINI_APP_DIRECTORY, query).some(item => item.id === 'coach'), query);
  // Không còn nút hay nhóm cài đặt nào chỉ ghi "Cò Vàng".
  assert.ok(sources.length > 300);
  for (const [path, text] of sources) {
    assert.doesNotMatch(text, />\s*(?:Nhờ |Mở )?Cò Vàng\s*<\/(?:span><\/)?button>/, path);
    assert.doesNotMatch(text, /<Section title="Cò Vàng"/, path);
  }
});

test('biểu tượng Trợ lý là một hình cận mặt duy nhất, không còn dùng hình cò cũ', () => {
  for (const [path, text] of sources) assert.doesNotMatch(text, /co-vang-icon\.|co-vang-mascot/, path);
  const page = read('app/page.tsx'), css = read('app/globals.css');
  assert.match(page, /const ASSISTANT_GLYPH = "\/tro-ly-icon-v1\.webp";/);
  // Ngoài các nút, thẻ chìa khoá ở trang Đăng nhập và kho mẫu ở Quản trị nội dung dùng lại đúng ảnh này.
  assert.deepEqual(sources.filter(([, text]) => text.includes('tro-ly-icon-v1.webp')).map(([path]) => path).sort(), ['app/page.tsx', 'components/account-panel.tsx', 'components/auth-page-designs.tsx'], 'chỉ khai báo ảnh ở đúng ba nơi');
  // Ảnh cắt vuông sẵn và nhẹ, vì thanh dưới hiện ngay khi mở app.
  const image = readFileSync(join(root, 'public/tro-ly-icon-v1.webp'));
  assert.equal(image.toString('latin1', 8, 16), 'WEBPVP8X');
  assert.ok(image[20] & 0x10, 'ảnh có nền trong suốt để giữ màu nền của nút');
  assert.deepEqual([image.readUIntLE(24, 3) + 1, image.readUIntLE(27, 3) + 1], [256, 256]);
  assert.ok(image.length < 30_000, `${image.length} byte`);
  assert.equal([...page.matchAll(/className="glyph-mascot"/g)].length, 1);
  // Cùng lớp kính bóng với mọi nút khác; với Trợ lý, lớp này nằm sau nhân vật để không làm mờ mắt cò.
  assert.match(page, /\{mascot\n\s+\? <><span className="glyph-shine" \/><img src=\{ASSISTANT_GLYPH\}[^\n]+<\/>\n\s+: <><Icon [^\n]+ \/><span className="glyph-shine" \/><\/>\}/);
  assert.match(css, /\n\.glyph-shine \{\n  position: absolute;\n  top: -24px;\n  left: -10px;\n  width: 66px;\n  height: 44px;\n  border-radius: 50%;\n  background: rgba\(255,255,255,\.3\);/);
  assert.doesNotMatch(css, /glyph-shine[^{]*\{[^}]*display:\s*none/, 'không nơi nào tắt lớp kính');
  // Thanh dưới và Xem nhanh lấy đúng biểu tượng chung, không có ảnh hay kiểu riêng.
  assert.match(page, /\(\["today", "tasks", "coach", "explore", "profile"\] as MiniAppId\[\]\)\.map\(\(id\) => <button key=\{id\} onClick=\{\(\) => openMiniApp\(id\)\} aria-label=\{`Mở \$\{appById\[id\]\.shortTitle\}`\}><AppGlyph app=\{appById\[id\]\} size="small" \/><span>\{appById\[id\]\.shortTitle\}<\/span><\/button>\)\}<\/nav>/);
  for (const [path, text] of sources) assert.doesNotMatch(text, /qv-foot-coach|dock-coach|mascotSrc/, path);
  assert.match(css, /\n\.glyph-mascot \{\n  position: absolute;\n  inset: 0;\n  display: block;\n  width: 100%;\n  height: 100%;\n  max-width: none;\n  object-fit: cover;\n\}/);
  assert.match(css, /\n\.tone-yellow \{ background: linear-gradient\(145deg, #fff06b, #ffc400 56%, #ff9a00\); color: #3b2d00; \}/, 'giữ nguyên màu nền của nút');
});
