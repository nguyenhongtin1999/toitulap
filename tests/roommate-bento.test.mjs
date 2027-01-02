import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const url = path => new URL('../' + path, import.meta.url), src = path => readFileSync(url(path), 'utf8');
const PARTS = ['workspace', 'parts', 'home', 'rules', 'chores', 'board', 'money', 'talk'].map(name => `components/roommate-${name}.tsx`);

test('Trang Ở ghép: năm phần ở thanh đáy, mỗi phần có nút thêm riêng, bảng chồng lên nhau', () => {
  const page = src('components/roommate-workspace.tsx');
  for (const part of ['<HomePart', '<RulesPart', '<ChoresPart', '<MoneyPart', '<TalkPart', '<BentoDock label="Phần" accent="sky"', 'Panel={HabitSyncPanel}', "useLifeSpace('home')", "useLifeSpace('money')"]) assert.ok(page.includes(part), part);
  for (const label of ['Thêm vào nhà mình', 'Thêm một điều', 'Thêm việc nhà', 'Ghi khoản chung', 'Soạn lời khác']) assert.ok(page.includes(`['${label}', { kind: '`), label);
  const kinds = [...src('components/roommate-parts.tsx').match(/export type Sheet =[\s\S]*?;\n\/\*\*/)[0].matchAll(/kind: '([a-z-]+)'/g)].map(m => m[1]); assert.equal(new Set(kinds).size, 18); for (const kind of new Set(kinds)) assert.match(page, new RegExp(`case '${kind}': return <`), `bảng ${kind}`);
  assert.match(page, /const open = sheets\.filter\(alive\)/, 'bảng của thứ không còn nữa tự đóng'); assert.match(page, /if \(opened && open\.length < sheets\.length\) setSheets\(open\)/, 'và bỏ hẳn, để hoàn tác không làm nó bật lên lại');
  assert.match(page, /house\.people\.length < 2 && \['turn-form', 'bill-form', 'spend-form', 'guest-form'\]/, 'chưa có người ở cùng thì thêm người trước');
});

test('Gắn vào app: mở từ lối tắt đúng phần, sang Ví và Nhà ở, danh sách quy ước cũ vẫn theo kịp', async () => {
  const app = src('app/page.tsx'), mount = app.match(/if \(id === "roommate"\) return <RoommateWorkspace [^\n]*/)[0];
  for (const part of ['initialQuick={launcherView', 'agreements={roommateAgreements}', 'onAgreements={setRoommateAgreements}', 'ready={hydrated}', 'notify={notifyMoney}', 'openMiniApp("money","group")', 'houseView:"chores"']) assert.ok(mount.includes(part), part);
  for (const gone of ['roommateTopics', 'toggleRoommateAgreement', 'draftRoommateMessage', '4 quy ước']) assert.ok(!app.includes(gone), gone);
  const { APP_QUICK_ACTIONS } = await import('../lib/app-quick-actions.ts'), page = src('components/roommate-workspace.tsx'); for (const { target } of APP_QUICK_ACTIONS.roommate) { assert.equal(target.app, 'roommate'); assert.ok(page.includes(`['${target.view}', '`), target.view); }
  assert.match(page, /if \(!legacy && ready && book\.ready\) setLegacy\(/, 'chụp danh sách cũ một lần, sau khi đã đọc xong từ máy'); assert.match(page, /if \(ids\.join\(\) !== agreements\.join\(\)\) onAgreements\(ids\)/);
});

test('Bảng phân công: nằm cuối phần Việc nhà, kẻ dọc và kẻ ngang cùng một nét, lùi tuần và xem riêng từng người', () => {
  const chores = src('components/roommate-chores.tsx'), board = src('components/roommate-board.tsx'), css = src('app/roommate-bento.css');
  assert.match(chores, /<\/ul><TurnBoard desk=\{desk\} \/>\{more\}\{own\}/, 'đứng ngay dưới các thẻ việc'); assert.match(board, /\{now >= 0 && <i className="og-today"/, 'chỉ tuần có hôm nay mới có cột xanh');
  const line = '1px solid var\\(--tq-line\\)'; assert.match(css, new RegExp(`\\.og-chore \\{ min-height: \\d+px; border-top: ${line}; \\}`)); assert.match(css, new RegExp(`:is\\(\\.og-days, \\.og-chore\\) > :not\\(:first-child\\) \\{ border-left: ${line}; \\}`), 'kẻ dọc chạy từ hàng ngày xuống hết bảng, cùng nét với kẻ ngang');
  for (const role of ['table', 'row', 'columnheader', 'rowheader', 'cell']) assert.ok(board.includes(`role="${role}"`), role); assert.match(board, /aria-pressed=\{only === name\}/); assert.match(board, /kind: 'month', name: only/, 'mở được lịch cả tháng của người đang xem');
});

test('Trang không tự gửi gì đi; lưu hai sổ cùng lúc, việc nào cũng hoàn tác được, xoá thì hỏi lại', () => {
  const all = PARTS.map(src).join('\n'), page = src('components/roommate-workspace.tsx'); assert.doesNotMatch(all + src('lib/shared-home-card.ts') + src('lib/shared-home.ts'), /fetch\(|sendBeacon|XMLHttpRequest/, 'trang này không tự gửi gì đi');
  assert.match(page, /const before = undoHouse\(home, money, changes\)/); assert.match(page, /if \(message\) notify\(message, \(\) => \{ const back = run\(before\)/, 'lời báo nào cũng kèm nút hoàn tác'); assert.match(page, /if \(second && !second\.ok && first\) purse\.apply\(undoHouse/, 'sổ nhà không lưu được thì sổ tiền trở về như cũ');
  const removes = [...all.matchAll(/<Feet [^\n]*/g)].map(m => m[0]); assert.equal(removes.length, 6, 'điều tự thêm, việc nhà, khoản hằng tháng, khoản chung, khách ghé, người dọn đi'); for (const line of removes) assert.match(line, /ask=/); for (const save of all.matchAll(/deleted: true \}\] \}, (`[^`]*`|'[^']*')?/g)) assert.ok(save[1], 'xoá xong phải có lời báo để hoàn tác');
  assert.equal([...all.matchAll(/navigator\.(share|clipboard)/g)].length, 4, 'chỉ chép và gửi khi người dùng bấm'); assert.match(src('components/roommate-rules.tsx'), /onClick=\{\(\) => void send\(\)\}/);
});

test('Kiểu dáng trang Ở ghép: theo Color Bento, không viền, không còn kiểu cũ, tôn trọng giảm chuyển động', () => {
  const css = src('app/roommate-bento.css'), notices = src('THIRD_PARTY_NOTICES.md');
  assert.match(css, /MIT, Copyright \(c\) 2026 ScreenBench/); for (const file of PARTS) { assert.match(src(file), /ScreenBench/, file); assert.ok(notices.includes('`' + file + '`'), file); } assert.ok(notices.includes('`app/roommate-bento.css`'));
  for (const file of ['app/layout.tsx', 'web-pages/app-styles.ts']) { assert.match(src(file), /bento-dock\.css";\n\s*import "(\.\/|\.\.\/app\/)roommate-bento\.css";/, file); assert.ok(!src(file).includes('roommate-genz'), file); } assert.ok(!existsSync(url('app/roommate-genz.css')));
  assert.doesNotMatch(css, /border: \d/, 'Color Bento không viền'); assert.doesNotMatch(css.replace(/0 0 0 \d/g, ''), /box-shadow: 0 \d+px/, 'không bóng đổ trên khối màu');
  for (const line of css.split('\n').filter(l => /animation: /.test(l))) assert.match(line, /:where\(html:not\(\[data-reduce-motion="true"\]\)\)/); assert.match(css, /@media \(prefers-reduced-motion: no-preference\) \{\n  :where/);
  for (const line of css.split('\n')) if (/^\s*[.:@][^{]*\{/.test(line) && !/^\s*@/.test(line)) assert.match(line, /^\s*(:root |html:is\(\[data-text-size|:is\(\.iphone-shell|:where\(html|\.mini-app-scroll:has\(> \.roommate-app\)|\.roommate-app \+)/, line.slice(0, 90));
  const used = [...new Set(PARTS.flatMap(file => [...src(file).matchAll(/\bog-[a-z]+(?:-[a-z]+)*/g)].map(m => m[0])))], styled = new Set([...css.matchAll(/\.(og-[a-z]+(?:-[a-z]+)*)/g)].map(m => m[1]));
  assert.deepEqual(used.filter(name => !styled.has(name)), [], 'lớp nào dùng trong trang cũng có kiểu'); assert.deepEqual([...styled].filter(name => !used.includes(name)), [], 'không để kiểu thừa');
  const px = src('app/people-bento.css'); for (const name of new Set(PARTS.flatMap(file => [...src(file).matchAll(/\bpx-[a-z]+/g)].map(m => m[0])))) assert.ok(px.includes('.' + name), name);
});
