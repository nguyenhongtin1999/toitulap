import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const url = path => new URL('../' + path, import.meta.url), src = path => readFileSync(url(path), 'utf8');
const PARTS = ['workspace', 'parts', 'home', 'panels', 'lend', 'gifts', 'battery'].map(name => `components/people-${name}.tsx`);

test('Trang Liên lạc: năm phần ở thanh đáy, mỗi phần có nút thêm riêng, bảng chồng lên nhau', () => {
  const page = src('components/people-workspace.tsx');
  for (const part of ['<PeoplePart', '<DatesPart', '<LendPart', '<GiftsPart', '<BatteryPart', '<BentoDock label="Phần" accent="lavender"', 'Panel={HabitSyncPanel}']) assert.ok(page.includes(part), part);
  for (const label of ['Thêm người', 'Thêm ngày quan trọng', 'Ghi món cho mượn', 'Ghi quà đã nhận', 'Thêm quà sẽ tặng', 'Ghi buổi gặp']) assert.ok(page.includes(`['${label}', { kind: '`), label);
  const kinds = [...src('components/people-parts.tsx').match(/export type Sheet =[\s\S]*?;\n/)[0].matchAll(/kind: '([a-z-]+)'/g)].map(m => m[1]); assert.equal(kinds.length, 15);
  for (const kind of kinds) assert.match(page, new RegExp(`case '${kind}': return <`), `bảng ${kind}`);
  assert.ok(page.indexOf('<BentoDock') > page.indexOf('<LifeSyncCard'), 'thanh đáy nằm cuối trang'); assert.match(page, /sheets\.filter\(sheet => !\('id' in sheet\) \|\| sheet\.id === null \|\| items\.some/, 'bảng của thứ không còn nữa tự đóng');
  assert.match(page, /view === 'new' \? \[\{ kind: 'person-form', id: null \}\]/, 'lối tắt Thêm người mở thẳng biểu mẫu');
  assert.match(src('app/page.tsx'), /<PeopleWorkspace [^\n]*notify=\{notifyMoney\}/, 'lời báo có nút Hoàn tác');
});

test('Gọi và nhắn đều do người dùng bấm trong máy của mình; việc ghi nhanh và việc xoá hoàn tác được', () => {
  const all = PARTS.map(src).join('\n'), parts = src('components/people-parts.tsx'), panels = src('components/people-panels.tsx');
  assert.match(parts, /href=\{telLink\(view\.person\.phone\)\}/, 'nút Gọi chỉ dùng số người dùng đã lưu'); assert.match(panels, /href=\{smsLink\(phone, ready, apple\)\}/); assert.match(panels, /const \{ person, lines \} = draft, phone = person\?\.person\.phone \?\? ''/);
  assert.doesNotMatch(all, /fetch\(|sendBeacon|XMLHttpRequest/, 'trang này không tự gửi gì đi');
  assert.match(parts, /export const tick = [^\n]*'other'\)\], `Đã ghi: [^\n]*, true\);/, 'chỉ bấm dấu thì không ghi là đã gọi');
  const removes = [...all.matchAll(/<Feet [^\n]*/g)].map(m => m[0]); assert.equal(removes.length, 6, 'người, ngày, món mượn, quà tặng, quà nhận, buổi gặp đều hỏi lại trước khi xoá'); for (const line of removes) assert.match(line, /onRemove=\{\(\) => desk\.save\([^\n]*, true\)\}>/, 'xoá xong hoàn tác được');
  assert.match(panels, /const drop = |drop = \(row: PersonView/); assert.match(src('components/people-lend.tsx'), /const settle = [^\n]*, true\);/); assert.match(src('components/people-gifts.tsx'), /const step = [^\n]*, true\);/);
  const page = src('app/page.tsx'); assert.match(page, /<MotionTouch \/>\n\s*<\/div>\n[^\n]*\n\s*\{!isLocked && !screenLock\.flow && toast && <div className="ios-toast"/, 'lời báo nằm ngoài lớp bị khoá khi có bảng mở, nên nút Hoàn tác vẫn bấm được');
});

test('Kiểu dáng trang Liên lạc: theo Color Bento, không viền, không còn kiểu cũ, tôn trọng giảm chuyển động', () => {
  const css = src('app/people-bento.css');
  assert.match(css, /MIT, Copyright \(c\) 2026 ScreenBench/); for (const file of PARTS) assert.match(src(file), /ScreenBench/, file); for (const file of [...PARTS, 'components/bento-parts.tsx']) assert.ok(src('THIRD_PARTY_NOTICES.md').includes('`' + file + '`'), file);
  for (const file of ['app/layout.tsx', 'web-pages/app-styles.ts']) assert.match(src(file), /life-items\.css";\n\s*import "(\.\/|\.\.\/app\/)people-bento\.css";/, file);
  assert.doesNotMatch(css, /border: 1px solid/, 'Color Bento không viền'); for (const old of ['.people-hero', '.commit-list', '.habits-sheet', '.life-card']) assert.ok(!css.includes(old), old);
  const old = src('app/life-items.css'); for (const name of ['people-hero', 'people-section', 'people-date', 'circle-goal', 'circle-weeks', 'circle-kinds', 'circle-energy', 'circle-switch']) assert.ok(!old.includes(name), name);
  for (const gone of ['components/people-more.tsx', 'lib/people-bento.ts']) assert.ok(!existsSync(url(gone)), gone);
  assert.match(css, /prefers-reduced-motion: no-preference/); assert.match(css, /html:not\(\[data-reduce-motion="true"\]\)/); for (const line of css.split('\n').filter(l => /animation: tq-in|animation: px-|transition: stroke/.test(l))) assert.match(line, /:where\(html:not\(\[data-reduce-motion="true"\]\)\)/);
  const used = [...new Set([...PARTS, 'components/bento-parts.tsx'].flatMap(file => [...src(file).matchAll(/px-[a-z]+/g)].map(m => m[0])))], styled = new Set([...css.matchAll(/\.(px-[a-z]+)/g)].map(m => m[1]));
  assert.deepEqual(used.filter(name => !styled.has(name) && !/^px-(month|back|missing|given|kinds|meets)$/.test(name)), [], 'lớp nào dùng trong trang cũng có kiểu'); assert.deepEqual([...styled].filter(name => !used.includes(name)), [], 'không để kiểu thừa');
});
