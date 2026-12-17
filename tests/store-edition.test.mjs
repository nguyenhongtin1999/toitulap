import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {HEALTH_APPS, HEALTH_GUIDES} from '../content/health-catalog.ts';
import {QUICK_FIXES} from '../content/quick-fixes.ts';
import {LIBRARY} from '../content/library-articles.ts';
import {GUIDES} from '../content/guides.ts';
import {isPlayEdition, playKeepsArticle, playKeepsExploreGuide, playKeepsFix, playKeepsGuide, playKeepsHealthTool, setStoreEdition} from '../lib/store-edition.ts';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('bản Google Play chỉ giữ công cụ nhóm Sức khoẻ & thể chất', () => {
  assert.deepEqual(HEALTH_APPS.filter(a => playKeepsHealthTool(a.id)).map(a => a.id), ['daily', 'records']);
  assert.deepEqual(HEALTH_GUIDES.filter(g => playKeepsGuide(g.id)).map(g => g.id), ['sleep', 'move', 'food']);
  const hiddenFixes = QUICK_FIXES.filter(f => !playKeepsFix(f.ref)).map(f => f.title);
  assert.equal(hiddenFixes.length, 2);
  assert.ok(hiddenFixes.some(t => /thuốc/.test(t)) && hiddenFixes.some(t => /khám/.test(t)));
  assert.deepEqual(LIBRARY.filter(a => !playKeepsArticle(a.id)).map(a => a.id).sort(), ['lich-kham-dinh-ky', 'the-khan-cap', 'uong-thuoc-dung-buoi']);
  for (const fix of QUICK_FIXES.filter(f => f.app === 'health' && playKeepsFix(f.ref))) assert.doesNotMatch(fix.title, /thuốc|khám/i);
  // Cẩm nang: bài về triệu chứng, thuốc và sơ cứu thuộc nhóm Y tế nên bản Google Play bỏ đi; bài an toàn, giấy tờ vẫn giữ.
  assert.deepEqual(GUIDES.filter(g => !playKeepsExploreGuide(g.id)).map(g => g.sourceId).sort(), ['HEALTH-01', 'HEALTH-02']);
  assert.ok(GUIDES.filter(g => playKeepsExploreGuide(g.id)).some(g => g.sourceId === 'SAFE-03'));
});

test('mặc định là bản đầy đủ; chỉ Android bật bản Google Play', () => {
  assert.equal(isPlayEdition(), false);
  setStoreEdition('play'); assert.equal(isPlayEdition(), true); setStoreEdition('full');
  assert.match(read('mobile/main.tsx'), /configureStoreEdition\(Capacitor\.getPlatform\(\)==='android'\?'play':'full'\)/);
  assert.match(read('web-pages/main.tsx'), /get\("edition"\) === "play"\) configureStoreEdition\("play"\)/);
  assert.doesNotMatch(read('app/page.tsx'), /store-edition/);
});

test('Sức khoẻ bản Google Play: ba công cụ, nút gọi 115, không mở phần Y tế', () => {
  const ui = read('components/health-workspace.tsx');
  assert.match(ui, /const playTools=\[\{id:'daily'.*\{id:'weight'.*\{id:'sleep'/);
  assert.match(ui, /\{id:'call115',tool:'emergency',title:'Gọi cấp cứu 115'.*go:call115\}/);
  assert.match(ui, /view==='home'&&play\?playHome/);
  assert.match(ui, /play\?<button type="button" aria-label="Gọi cấp cứu 115" onClick=\{call115\}>/);
  const apply = read('lib/store-edition-apply.ts');
  for (const list of ['HEALTH_APPS', 'HEALTH_GUIDES', 'LIBRARY', 'GUIDES', 'APP_QUICK_ACTIONS.health']) assert.ok(apply.includes(`keepOnly(${list}`), list);
  // Gỡ rối nhanh tải riêng khỏi gói chính nên tự lọc lúc được tải (xem bài kiểm tra cuối tệp).
  assert.doesNotMatch(apply, /import \{ QUICK_FIXES \}/);
  const records = read('components/health-records.tsx');
  assert.match(records, /PLAY_RECORD_TABS/);
  assert.match(records, /\{!play && <button type="button" className="life-secondary" onClick=\{\(\) => setSummary\(true\)\}>/);
  assert.match(records, /metricTypes = play \? PLAY_METRIC_TYPES : METRIC_TYPES/);
});

test('Gỡ rối nhanh tải riêng khỏi gói chính vẫn ẩn bài Y tế ở bản Google Play', async () => {
  const before = [...QUICK_FIXES];
  setStoreEdition('play');
  try {
    // Dữ liệu được tải sau khi app đã chọn bản: lib/quick-fixes.ts lọc ngay lúc tải.
    await import('../lib/quick-fixes.ts?ban-google-play');
    assert.equal(QUICK_FIXES.length, before.length - 2);
    assert.ok(QUICK_FIXES.every(f => playKeepsFix(f.ref)));
  } finally {
    setStoreEdition('full');
    QUICK_FIXES.splice(0, QUICK_FIXES.length, ...before);
  }
  assert.match(read('lib/quick-fixes.ts'), /if \(isPlayEdition\(\)\) QUICK_FIXES\.splice\(0, QUICK_FIXES\.length, \.\.\.QUICK_FIXES\.filter\(fix => playKeepsFix\(fix\.ref\)\)\);/);
  // Gói chính không nhập thẳng dữ liệu Gỡ rối nhanh, nên tệp trên luôn chạy sau khi đã chọn bản.
  for (const file of ['app/page.tsx', 'lib/store-edition-apply.ts', 'components/app-quick-action-panel.tsx', 'components/fixes-today.tsx'])
    assert.doesNotMatch(read(file), /^import (?!type )[^\n]*from ['"]\.\.\/(?:lib|content)\/quick-fixes(?:\.ts)?['"]/m, file);
});
