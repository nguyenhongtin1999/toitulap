import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { goalFocus, learnFocus, readingStrip } from '../lib/growth-bento.ts';

const src = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const book = (id, status, extra = {}) => ({ id, book: { title: id, author: '', totalPages: 200, currentPage: 40, status, genre: '', rating: null, note: '', finishedOn: null }, progress: 20, minutes: 0, lastRead: null, quotes: 0, ...extra });
const course = (id, status = 'active') => ({ id, course: { title: id, source: '', status, examDate: null, note: '' }, lessons: [], done: 0, total: 0, weekMinutes: 0, examIn: null, next: null });
const deck = (name, due) => ({ id: name, deck: { name, note: '' }, total: 5, due, learned: 0 });
const goal = (title, daysLeft, extra = {}) => ({ id: title, goal: { title, detail: '', unit: '', target: null, current: 0, deadline: null, done: false, archived: false, ...extra }, history: [], progress: null, daysLeft, perDay: null });

test('Học · việc nên làm trước: thẻ đến hạn, rồi sách đang đọc, rồi khoá đang học; không có gì thì không gợi ý', () => {
  const books = [book('Atomic Habits', 'want'), book('Nhà giả kim', 'reading')];
  assert.deepEqual(learnFocus(books, [course('IELTS')], [deck('Từ vựng', 3), deck('Công thức', 0)]), { kind: 'cards', due: 3, decks: ['Từ vựng'] });
  assert.equal(learnFocus(books, [course('IELTS')], [deck('Từ vựng', 0)]).book.id, 'Nhà giả kim');
  assert.equal(learnFocus([book('Atomic Habits', 'want')], [course('Xong', 'done'), course('IELTS')], []).course.id, 'IELTS');
  assert.equal(learnFocus([book('Cũ', 'done')], [course('Xong', 'done')], []), null);
});

test('Mục tiêu · nên nhìn trước: chưa đạt, hạn gần nhất kể cả đã quá hạn; dải 7 ngày đọc có thứ và số phút', () => {
  assert.equal(goalFocus([goal('Xa', 40), goal('Quá hạn', -2), goal('Không hạn', null), goal('Đã đạt', 1, { done: true })]).id, 'Quá hạn');
  assert.equal(goalFocus([goal('Không hạn', null)]).id, 'Không hạn'); assert.equal(goalFocus([goal('Đã đạt', 1, { done: true })]), null);
  const strip = readingStrip([{ day: '2026-12-04', minutes: 0 }, { day: '2026-12-10', minutes: 25 }], '2026-12-10');
  assert.deepEqual(strip.map(d => [d.label, d.number, d.minutes, d.today]), [['T6', 4, 0, false], ['T5', 10, 25, true]]);
});

test('Học & mục tiêu theo màn Activity và Yoga Flow của Color Bento: đầu trang theo nhóm, khối Đang học có ảnh, ô phần có ảnh, danh sách trước cột phút đọc, thanh đáy', () => {
  const css = src('app/growth-bento.css'), page = src('components/growth-workspace.tsx');
  for (const f of [css, page, src('lib/growth-bento.ts')]) assert.match(f, /ScreenBench/);
  assert.match(css, /MIT, Copyright \(c\) 2026 ScreenBench/); assert.doesNotMatch(css, /border: 1px solid/, 'Color Bento không viền');
  for (const file of ['app/layout.tsx', 'web-pages/app-styles.ts']) assert.match(src(file), /people-bento\.css";\n\s*import "(\.\/|\.\.\/app\/)growth-bento\.css";/, file);
  for (const part of ['className="gx-head bento"', 'className="gx-now bento"', 'className="gx-tiles bento" role="tablist" aria-label="Phần"', 'className="gx-now-art"', 'aria-selected={tab === id}', "learn: 'Việc học', aim: 'Mục tiêu', make: 'Dự án'", 'className="gx-minutes"', 'className="gx-list"', 'className="gx-dock-wrap bento" aria-label="Nhóm"', '<WatchPanel', '<ProjectsPanel', '<ContentPanel', '<VisionPanel']) assert.ok(page.includes(part), part);
  // Không mượn bố cục trang Giữ liên lạc.
  for (const borrowed of ['gx-head-badge', 'gx-quick', 'gx-feature', 'gx-week']) { assert.ok(!page.includes(borrowed), borrowed); assert.ok(!css.includes(borrowed), borrowed); }
  assert.ok(page.indexOf('className="gx-list"') < page.indexOf('className="gx-minutes"'), 'danh sách sách đứng trước cột phút đọc');
  for (const name of ['book', 'listen', 'course', 'cards', 'vision', 'goals', 'challenge', 'bucket', 'project', 'content']) { assert.ok(page.includes(`'/growth-art/${name}-v1.webp'`), name); assert.ok(existsSync(new URL(`../public/growth-art/${name}-v1.webp`, import.meta.url)), name); }
  assert.match(page, /alt="" aria-hidden="true"/, 'ảnh minh hoạ không đọc thành tiếng');
  assert.ok(!page.includes('gx-review'), 'khối Đang học đã lo phần ôn thẻ, không lặp khối thứ hai');
  assert.match(page, /setMottoEdit\(yearMotto\)/, 'câu của năm vẫn sửa được');
  assert.match(page, /<FlipCard key=\{`\$\{card\.id\}:\$\{review\.done\}`\} turns=\{review\.turns\}/, 'ôn thẻ giữ nguyên');
  assert.doesNotMatch(page, /growth-groups|className="growth-hero"/, 'thanh đáy và đầu trang mới thay khối cũ');
  assert.ok(page.indexOf('<nav className="gx-dock-wrap') > page.indexOf('<LifeSyncCard'), 'thanh đáy nằm cuối trang');
  assert.match(css, /prefers-reduced-motion: no-preference/); assert.match(css, /html:not\(\[data-reduce-motion="true"\]\)/);
});
