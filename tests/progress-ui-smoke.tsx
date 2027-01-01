import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import React from 'react';
import { parseHTML } from 'linkedom';
import { lifeDeviceKey } from '../lib/life-sync';
import type { LifeChange } from '../lib/life-spaces';

// Dùng trang Tiến độ như người thật: lúc trống, đi lộ trình, xem tuần, tự hứa, nhận thử thách, xem huy hiệu, đọc thư;
// rồi đọc lại bản lưu trong máy. Đồng hồ đặt ở 10 giờ sáng thứ Sáu 1/1/2027.
const NOW = new Date(2027, 0, 1, 10).getTime(), RealDate = Date;
class SetDate extends RealDate { constructor(...a: unknown[]) { if (a.length) super(...a as [number]); else super(NOW); } static now() { return NOW; } }
globalThis.Date = SetDate as DateConstructor;
const { window, document } = parseHTML('<html><body><main class="iphone-shell"><div class="account-underlay"><div class="mini-app-scroll" id="root"></div></div></main></body></html>');
const shelf = new Map<string, string>(), localStorage = { getItem: (key: string) => shelf.get(key) ?? null, setItem: (key: string, value: string) => { shelf.set(key, value); }, removeItem: (key: string) => { shelf.delete(key); } };
Object.assign(globalThis, { window, document, localStorage, Event: window.Event, HTMLElement: window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });
const frame = (run: () => void) => setTimeout(run, 0) as unknown as number;
Object.assign(globalThis, { requestAnimationFrame: frame, cancelAnimationFrame: clearTimeout }); Object.assign(window, { scrollX: 0, scrollY: 0, scrollTo() {}, visualViewport: null, localStorage, requestAnimationFrame: frame, cancelAnimationFrame: clearTimeout });
// Đồng hồ 6 giây của bản tin tuần được giữ riêng để bài thử tự bấm, không phải ngồi chờ.
const turns = new Map<number, () => void>(), later = setTimeout, cancel = clearTimeout, still = (on: boolean) => { document.documentElement.dataset.reduceMotion = String(on); }; let turn = 1e6;
Object.assign(window, { setTimeout: (run: () => void, wait = 0) => wait < 5000 ? later(run, wait) : (turns.set(++turn, run), turn), clearTimeout: (id: number) => { if (!turns.delete(id)) cancel(id); } });
window.HTMLElement.prototype.getBoundingClientRect = () => ({ left: 0, top: 0, width: 390, height: 700, right: 390, bottom: 700 }) as DOMRect;
Object.defineProperty(window.HTMLElement.prototype, 'getClientRects', { value: () => [{}] }); window.HTMLElement.prototype.scrollTo = () => {};
const seen: string[] = []; window.HTMLElement.prototype.scrollIntoView = function (this: HTMLElement) { seen.push(this.getAttribute('data-part') ?? ''); };
const errors: string[] = []; console.error = (...args: unknown[]) => { errors.push(args.map(String).join(' ').slice(0, 300)); };
const { createRoot } = await import('react-dom/client'), { ProgressWorkspace } = await import('../components/progress-workspace'), { habitChange, toggleCheck, shiftDay } = await import('../lib/habits');
const settle = (work: () => void = () => {}) => React.act(async () => { work(); for (let i = 0; i < 4; i++) await new Promise(resolve => setTimeout(resolve, 0)); });
const one = (selector: string) => document.querySelector(selector) as HTMLElement | null, all = (selector: string) => [...document.querySelectorAll(selector)] as HTMLElement[];
const words = (text: string | null | undefined) => (text || '').replace(/[\s\u00a0]+/g, ' ').trim(), say = (selector: string) => words(one(selector)?.textContent), texts = (selector: string) => all(selector).map(el => words(el.textContent));
const press = (el: Element | undefined | null, name: string) => { assert.ok(el, 'Có ' + name); return settle(() => { el!.dispatchEvent(new window.Event('click', { bubbles: true })); }); };
const labelled = (name: string) => all('button').find(el => el.getAttribute('aria-label') === name), button = (text: string, inside = 'body') => all(inside + ' button').find(el => words(el.textContent) === text);
const props = (el: Element) => (el as unknown as Record<string, { value?: unknown; placeholder?: string; onChange: (event: unknown) => void }>)[Object.keys(el).find(key => key.startsWith('__reactProps$'))!]!, type = (selector: string, value: string) => { const el = one(selector); assert.ok(el, 'Có ' + selector); return settle(() => { props(el!).onChange({ target: { value } }); }); };
/* Không đưa phần tử vào assert.equal: lúc sai, Node in cả cây trang ra và hết bộ nhớ. */ const gone = (selector: string) => assert.ok(!one(selector), selector + ' phải đóng');
const pictures = () => { for (const src of all('img').map(el => el.getAttribute('src')!)) assert.ok(existsSync('public' + src), 'có tệp hình ' + src); };
type Row = { kind: string; day: string | null; data: Record<string, unknown> };
const kept = (space: string) => JSON.parse(shelf.get(lifeDeviceKey(space, 'guest')) ?? '{"items":{}}').items as Record<string, Row>;
const keep = (space: string, changes: LifeChange[]) => shelf.set(lifeDeviceKey(space, 'guest'), JSON.stringify({ v: 1, mode: 'device', cursor: 0, pending: {}, items: Object.fromEntries(changes.map(change => [change.id, { kind: (change as unknown as Row).kind, day: (change as unknown as Row).day, data: (change as unknown as Row).data }])) }));
const notes: string[] = [], went: string[] = [], part = (name: string) => press(labelled(name) ?? button(name, '.bd-dock'), 'mục ' + name), close = () => press(one('.tq-panel .life-icon') ?? one('.tq-panel header button'), 'nút đóng bảng');
const show = async (view?: string) => { const root = createRoot(document.querySelector('#root')!); await settle(() => root.render(<ProgressWorkspace notify={text => notes.push(text)} onOpenArea={area => went.push('area:' + area)} onOpenApp={(app, at) => went.push(app + (at ? ':' + at : ''))} initialQuick={view ? { view, nonce: 1 } : null} />)); await settle(); return root; };

// Chưa có gì: năm vòng trống, thẻ mời, bốn việc để bắt đầu; chưa hiện việc của tuần và tám tuần.
let root = await show();
assert.equal(say('.td-head p'), 'Tuần 28/12 – 3/1'); assert.equal(all('.td-rings [data-empty]').length, 5); assert.deepEqual(texts('.td-news h3'), ['Bản tin đầu tiên của bạn', 'Hạt mầm']); assert.deepEqual(texts('.td-big'), ['7 lần nữa']); gone('.td-tasks'); gone('.td-weeks');
assert.deepEqual(texts('.tq-idea strong'), ['Điểm danh một thói quen', 'Ghi một khoản chi', 'Ghi giờ ngủ đêm qua', 'Đọc 10 phút rồi ghi lại']);
await press(all('.tq-idea')[0], 'việc đầu tiên'); await press(all('.tq-idea')[2], 'ghi giờ ngủ'); assert.deepEqual(went.splice(0), ['area:habits', 'health']);
await press(all('.td-rings button')[1], 'vòng Tiền bạc'); assert.equal(say('.tq-panel h3'), 'Tiền bạc'); assert.equal(say('.tq-cover-note'), 'Chưa tính tuần này'); assert.equal(say('.tq-panel h4'), 'Vì sao chưa có điểm'); assert.equal(all('.td-cols li').length, 8); pictures(); await close(); gone('.tq-panel');
await press(one('.td-toggle'), 'công tắc trang Hôm nay'); assert.equal(one('.td-toggle')!.getAttribute('aria-checked'), 'false'); await press(one('.td-toggle'), 'công tắc trang Hôm nay'); assert.equal(one('.td-toggle')!.getAttribute('aria-checked'), 'true');
await press(one('.article-link'), 'bài đọc'); assert.ok(one('.tq-panel p')); await close();

// Lộ trình: mùa 2 còn khoá; bắt đầu, đánh dấu ngày 1 kèm ghi chú, xem trước ngày mai, đặt lại.
await part('Lộ trình'); assert.equal(say('.td-hero h3'), 'Mỗi ngày đúng một việc nhỏ'); assert.equal(all('.td-tasks li').length, 5); pictures();
await press(button('Mùa 2', '.td-seasons'), 'nút Mùa 2'); assert.equal(notes.pop(), 'Mùa 2 mở sau khi đi hết 30 ngày của mùa 1.'); assert.equal(one('.td-seasons button')!.getAttribute('aria-pressed'), 'true');
await press(button('Bắt đầu từ hôm nay'), 'nút bắt đầu'); assert.equal(notes.pop(), 'Ngày 1 của mùa 1 đã mở. Bắt đầu thôi!'); assert.equal(say('.td-hero .tq-tag'), 'Ngày 1, hôm nay'); assert.equal(all('.td-day').length, 30); assert.deepEqual(texts('.td-legs header p'), ['0/6 ngày', 'Mở ngày 7/1', 'Mở ngày 13/1', 'Mở ngày 19/1', 'Mở ngày 25/1']); pictures();
await press(button('Mở Thói quen', '.td-hero'), 'nút mở nơi làm'); assert.deepEqual(went.splice(0), ['habits']);
await press(all('.td-day')[0], 'ngày 1'); assert.equal(say('.tq-cover-note'), 'Đang chờ bạn'); await type('.tq-panel input', 'Dậy lúc 6 giờ'); await press(button('Đánh dấu xong', '.tq-panel'), 'nút đánh dấu'); gone('.tq-panel'); assert.equal(notes.pop(), 'Xong ngày 1!');
assert.equal(say('.td-hero h3'), 'Hôm nay xong rồi'); assert.equal(all('.td-day[data-status="done"]').length, 1); assert.equal((kept('goals')['p30-s1']!.data.marks as Record<string, { note: string }>)['1']!.note, 'Dậy lúc 6 giờ');
await press(all('.td-day')[0], 'ngày 1'); assert.match(say('.tq-panel .tq-box'), /“Dậy lúc 6 giờ”/); await close(); await press(button('Xem trước ngày 2'), 'nút xem trước'); assert.equal(say('.tq-cover-note'), 'Mở vào thứ Bảy, 2/1'); gone('.tq-panel input'); await close();
await press(button('Đặt lại lượt này'), 'nút đặt lại'); await press(button('Giữ nguyên', '.tq-panel'), 'nút giữ nguyên'); assert.equal(all('.td-day[data-status="done"]').length, 1); await press(button('Đặt lại lượt này'), 'nút đặt lại'); await press(button('Đặt lại', '.tq-panel'), 'nút đặt lại thật'); assert.equal(say('.td-hero h3'), 'Mỗi ngày đúng một việc nhỏ');

// Thành tích và Nhìn lại lúc trống vẫn có lời chỉ dẫn.
await part('Thành tích'); gone('.td-near'); assert.equal(all('.td-groups [data-empty]').length, 8); assert.equal(say('.td-climb strong'), 'Hạt mầm'); assert.equal(all('.td-best [data-empty]').length, 8); pictures();
await press(all('.td-groups button')[0], 'nhóm Thói quen'); assert.equal(say('.tq-cover-note'), 'Chưa có huy hiệu nào'); pictures(); await press(button('Đóng', '.tq-panel .life-editor-footer'), 'nút Đóng');
await part('Nhìn lại'); assert.equal(say('.td-hero h3'), 'Chưa có thư nào'); assert.ok(one('.td-none')); await settle(() => root.unmount());

// Có dữ liệu: bốn tuần thói quen và đọc sách, tuần này đọc ít hơn.
const TODAY = '2027-01-01', HABIT = 'habcdefghij1', back = (n: number) => shiftDay(TODAY, -n);
const habit = { name: 'Đi bộ', note: '', tone: 'mint' as const, weeklyTarget: null, ifTrigger: '', ifAction: '', dailyTarget: null, dailyUnit: '', adaptReduced: false, origDailyTarget: null, adaptDismissedUntil: null, createdDay: '2026-12-01', order: 0 };
const read = (n: number, minutes: number): LifeChange => ({ id: `raaaaaaaaa${String(n).padStart(2, '0')}`, kind: 'read', day: back(n), data: { bookId: 'baaaaaaaaaa1', minutes, pages: 5 } });
const { lifeStoreFor } = await import('../components/use-life-space');
for (const [space, changes] of [['habits', [habitChange(HABIT, habit), ...Array.from({ length: 26 }, (_, n) => toggleCheck(HABIT, back(n), false))]], ['learning', [read(2, 30), read(8, 30), read(10, 45), read(16, 120)]]] as [string, LifeChange[]][]) { keep(space, changes); lifeStoreFor(space, 'guest', false).reloadFromDevice(); }
root = await show();
assert.equal(all('.td-rings [data-empty]').length, 3); const top = () => all('.td-news').filter(el => !el.hasAttribute('inert')), tag = () => words(top()[0]!.querySelector('small')!.textContent), dots = () => all('.td-dots button'), count = all('.td-news').length;
assert.equal(top().length, 1); assert.equal(dots().length, count); assert.equal(tag(), 'Điểm tuần'); assert.match(words(top()[0]!.querySelector('h3')!.textContent), /^Kém tuần trước \d+ điểm$/); pictures();
const needle = () => one('.td-shape [data-art="gauge"] img:last-child')!.style.transform, total = Number(say('.td-big b')); assert.ok(total > 0 && total < 100); assert.equal(needle(), `rotate(${(total * 1.8 - 90).toFixed(1)}deg)`, 'kim chỉ đúng điểm tuần');
// Để yên thì tự sang thẻ sau; ở thẻ cuối nối thẳng về thẻ đầu. Mỗi lúc chỉ có một đồng hồ chạy.
const tick = async (then: string) => { assert.equal(turns.size, 1, 'một đồng hồ'); const [[id, run]] = [...turns]; turns.delete(id); await React.act(async () => { run(); await new Promise(resolve => later(resolve, 1000)); }); assert.equal(tag(), then); };
await tick('Sáng nhất'); assert.equal(say('.td-story > p'), '', 'tự sang thì không đọc thành tiếng');
still(true); await press(dots()[count - 1], 'chấm cuối'); assert.match(say('.td-story > p'), new RegExp(`^Thẻ ${count} trên ${count}: `)); assert.equal(turns.size, 0, 'giảm chuyển động thì không tự sang'); still(false); await press(dots()[count - 1], 'chấm cuối'); pictures();
await settle(() => { document.dispatchEvent(new window.Event('visibilitychange')); }); await tick('Điểm tuần'); still(true);
await press(dots()[1], 'chấm thứ hai'); assert.equal(tag(), 'Sáng nhất'); assert.match(say('.td-story > p'), new RegExp(`^Thẻ 2 trên ${count}: `)); assert.equal(dots()[1]!.getAttribute('aria-current'), 'true'); assert.deepEqual(dots().map(el => el.getAttribute('tabindex')), dots().map((_, i) => i === 1 ? '0' : '-1'));
await press(dots()[2], 'chấm thứ ba'); assert.equal(tag(), 'Nên chăm'); await press([...top()[0]!.querySelectorAll('button')][0], 'nút trên thẻ Nên chăm'); assert.deepEqual(went.splice(0), ['area:learning']); await press(dots()[0], 'chấm đầu'); assert.equal(tag(), 'Điểm tuần'); still(false);

// Thử thách Cò gợi ý: để tuần sau rồi đổi ý nhận; lời hứa: thiếu chữ thì báo, lưu, sửa, xoá.
assert.equal(say('.td-task small'), 'Cò gợi ý thử thách'); await press(button('Để tuần sau', '.td-tasks'), 'nút để tuần sau'); assert.equal(notes.pop(), 'Đã bỏ qua tuần này.'); assert.match(say('.td-tasks'), /Bạn đã để qua tuần này/); await press(one('.td-task'), 'dòng thử thách'); await press(button('Nhận thử thách', '.tq-panel'), 'nút nhận'); gone('.tq-panel'); gone('.td-duo'); assert.equal(kept('goals')['wc-20261228']!.data.status, 'accepted');
await press(one('.td-task'), 'dòng thử thách'); await press(one('.tq-panel .tq-main'), 'nút mở Học tập'); assert.deepEqual(went.splice(0), ['area:learning']); await close();
await press(all('.td-task')[1], 'dòng lời hứa'); assert.ok(props(one('.tq-panel textarea')!).placeholder!.length > 10); await press(button('Lưu lời hứa', '.tq-panel'), 'nút lưu'); assert.equal(say('.tq-error'), 'Viết một câu cụ thể, ví dụ như dòng gợi ý.');
await type('.tq-panel textarea', 'Tuần này mình đọc 20 phút mỗi tối.'); gone('.tq-error'); await press(button('Học & đọc', '.td-pick'), 'mảng Học & đọc'); await press(labelled('60 điểm'), 'mốc 60'); await press(button('Lưu lời hứa', '.tq-panel'), 'nút lưu'); gone('.tq-panel');
assert.equal(notes.pop(), 'Đã ghi lời hứa tuần này.'); assert.deepEqual(kept('goals')['ck-20261228']!.data, { text: 'Tuần này mình đọc 20 phút mỗi tối.', area: 'learning', target: 60 }); assert.match(texts('.td-task')[1]!, /^Mình tự hứaĐọc 20 phút mỗi tốiHọc & đọc đang \d+, cần 60 điểm$/);
await press(all('.td-task')[1], 'dòng lời hứa'); assert.equal(props(one('.tq-panel textarea')!).value, 'Tuần này mình đọc 20 phút mỗi tối.'); await press(button('Xoá', '.tq-panel'), 'nút xoá'); gone('.tq-panel'); assert.equal(notes.pop(), 'Đã xoá lời hứa tuần này.'); assert.match(texts('.td-task')[1]!, /^Tự hứa một điều cho tuần này/); assert.ok(!kept('goals')['ck-20261228']?.data?.text);

// Tám tuần: chạm một tuần cũ thì hiện đúng điểm tuần đó.
const weeks = all('.td-weeks button'); assert.equal(weeks.length, 8); assert.equal(weeks.at(-1)!.getAttribute('aria-pressed'), 'true'); assert.match(weeks[0]!.getAttribute('aria-label')!, /chưa có điểm$/); await press(weeks[6], 'cột tuần trước'); assert.equal(say('[aria-labelledby="progress-weeks"] header p'), 'Tuần 21/12 – 27/12'); assert.equal(`Tuần 21/12 – 27/12: ${say('.td-sum strong')} điểm`, weeks[6]!.getAttribute('aria-label'));

// Thành tích có dữ liệu, sáu cấp cây; Nhìn lại: Cò viết thư cho các tuần đã qua, đọc rồi thì hết chữ Mới.
await part('Thành tích'); assert.ok(all('.td-near li').length > 0); assert.match(say('.td-climb strong'), /^(Cây con|Mầm non)$/); await press(one('.td-climb'), 'thẻ cây'); assert.equal(all('.td-levels li').length, 6); assert.equal(all('.td-levels [data-state="now"]').length, 1); pictures(); await close();
await press(all('.td-groups button')[0], 'nhóm Thói quen'); assert.ok(all('.td-badges[aria-label="Đã có"] li').length > 0); pictures(); await close();
await part('Nhìn lại'); const unread = Number(/^(\d+) thư chưa đọc$/.exec(say('.td-hero .tq-tag'))?.[1]); assert.ok(unread >= 2, 'Cò đã viết thư'); assert.equal(all('.td-new').length, unread - 1); await press(button('Đọc thư'), 'nút Đọc thư'); assert.match(say('.td-letter'), /^Chào bạn, Cò đây/); const title = say('.tq-panel h3'); await press(button('Thư trước đó', '.tq-panel'), 'thư trước đó'); assert.notEqual(say('.tq-panel h3'), title); await press(button('Đóng', '.tq-panel .life-editor-footer'), 'nút Đóng');
assert.equal(say('.td-hero .tq-tag'), unread > 2 ? `${unread - 2} thư chưa đọc` : 'Đã đọc hết thư'); assert.equal(Object.values(kept('coach')).filter(row => row.kind === 'letter' && row.data.read).length, 2); pictures();
const marks = all('.td-months li').length; assert.ok(marks > 0); await press(button('Lên cấp', '.td-chips'), 'lọc Lên cấp'); assert.ok(all('.td-months li').length <= marks); await press(button('Hành trình', '.td-chips'), 'lọc Hành trình'); assert.match(say('.td-none'), /Lộ trình 30 ngày/); await settle(() => root.unmount());

// Lối tắt theo tên mục cũ mở đúng phần, cuộn tới đúng chỗ.
for (const [view, name, at] of [['week', 'Tiến độ', ''], ['letters', 'Nhìn lại', ''], ['road', 'Lộ trình', ''], ['records', 'Thành tích', 'records'], ['timeline', 'Nhìn lại', 'timeline'], ['badges', 'Thành tích', ''], ['level', 'Thành tích', 'level'], ['không có', 'Tiến độ', '']] as const) { seen.length = 0; root = await show(view); assert.equal(say('.td-head h2'), name, view); assert.deepEqual(seen, at ? [at] : [], view); await settle(() => root.unmount()); }
assert.deepEqual(errors, []);
console.log('Trang Tiến độ: bản tin tuần, lộ trình, thử thách, lời hứa, huy hiệu, thư và lối tắt đều chạy đúng, lưu đúng trong máy'); process.exit(0);
