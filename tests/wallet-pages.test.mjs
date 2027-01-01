// Ví · Ba trang Thu chi, Chia tiền và Quỹ: phần tính (lib/wallet-pages.ts) và những điều phải giữ khi trình bày.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { barScale, billMessage, billView, changeBill, dropBillPerson, evenWeights, filterDays, firstDays, freshBill, fundCover, fundMonths, fundPace, itemPicture, knownTotal, lastDay, longText, markPaid, monthDays, openFundTab, payFirst, setBillCount, setBillMethod, setBillPeople, setBillTotal, takeFundTab } from '../lib/wallet-pages.ts';
import { monthRows, vnd } from '../lib/ledger.ts';
import { incomeYear } from '../lib/money-insights.ts';
import { emptyFinance } from '../lib/everyday.ts';
import { LIFE_KEYS } from '../lib/life-tools.ts';
import { validEverydayRecord } from '../lib/everyday-records.mjs';
import { calculateBill } from '../lib/everyday-math.mjs';
import { PICTURES } from '../lib/wallet-picture.ts';
import { WALLET_GUIDES } from '../content/wallet-guides.ts';

const src = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8'), TODAY = '2026-12-25';
const spend = (day, amount, category = 'Ăn uống', note = '') => ({ id: `x${day}${amount}${note}`, kind: 'expense', day, data: { amount, category, note, method: null, emotion: null } });
const earn = (day, amount, source = 'Lương') => ({ id: `i${day}${amount}`, kind: 'income', day, data: { amount, source, note: '' } });
const BASE = emptyFinance().bill, sum = list => list.reduce((a, b) => a + b, 0), paid = bill => bill.paid.map(p => Number(p) || 0);
const line = (id, amount, people, title = id) => ({ id, title, amount: String(amount), people: people.map(String) });
/** Hóa đơn nào cũng phải lưu được, và số người ở mọi phần phải khớp nhau. */
const sound = bill => { assert.ok(validEverydayRecord(LIFE_KEYS.finance, { ...emptyFinance(), bill }), JSON.stringify(bill)); assert.equal(bill.weights.length, bill.names.length); assert.equal(bill.paid.length, bill.names.length); for (const l of bill.lines) for (const p of l.people) assert.ok(Number(p) < bill.names.length); return bill; };

test('Biểu đồ tháng: đủ mọi ngày; một khoản lớn gấp nhiều lần thì cắt ngọn để ngày thường vẫn thấy được', () => {
  const items = [spend('2026-12-05', 3_200_000, 'Nhà ở'), spend('2026-12-12', 250_000), spend('2026-12-12', 50_000, 'Đi lại'), spend('2026-12-20', 90_000), spend('2026-11-30', 70_000), earn('2026-12-05', 9_500_000)], days = monthDays(items, '2026-12');
  assert.equal(days.length, 31); assert.deepEqual([days[4].sum, days[11].sum, days[24].sum], [3_200_000, 300_000, 0]); assert.equal(sum(days.map(d => d.sum)), 3_590_000);
  assert.equal(monthDays(items, '2028-02').length, 29); assert.equal(lastDay('2026-11'), '2026-11-30'); assert.equal(lastDay('2026-12'), '2026-12-31');
  assert.equal(barScale(days.map(d => d.sum)), 300_000 * 1.45); assert.equal(barScale([500, 400, 300]), 500); assert.equal(barScale([900, 0, 0]), 900, 'chỉ có một khoản thì để nguyên'); assert.equal(barScale([]), 0);
});
test('Lọc khoản theo ngày, theo danh mục, theo khoản thu; gấp bớt đúng ranh giới ngày', () => {
  const items = [spend('2026-12-05', 40_000), spend('2026-12-05', 60_000, 'Đi lại'), earn('2026-12-05', 500_000, 'Làm thêm'), spend('2026-12-07', 35_000)], groups = monthRows(items, '2026-12');
  assert.equal(filterDays(groups, {}).length, 2); assert.deepEqual(filterDays(groups, { day: '2026-12-05' }).map(g => [g.day, g.rows.length, g.spent]), [['2026-12-05', 3, 100_000]]);
  assert.deepEqual(filterDays(groups, { only: 'Đi lại' }).map(g => [g.day, g.spent]), [['2026-12-05', 60_000]]); assert.deepEqual(filterDays(groups, { only: 'income' }).map(g => [g.rows.length, g.spent]), [[1, 0]]); assert.equal(filterDays(groups, { day: '2026-12-09' }).length, 0);
  const many = [3, 2, 4, 1, 1].map((n, i) => ({ day: String(i), rows: Array(n).fill(0) })); assert.deepEqual(firstDays(many, 5).map(g => g.day), ['0', '1']); assert.equal(firstDays(many.slice(0, 3), 7).length, 3); assert.equal(firstDays([many[0], many[3], many[4]], 3).length, 3, 'chỉ thừa một hai khoản thì hiện hết');
});

test('Chia tiền: gõ tổng là một dòng hóa đơn, xoá hết số thì bỏ dòng ấy', () => {
  let bill = sound(setBillTotal(BASE, '860000', 'a')); assert.deepEqual(bill.lines, [line('a', 860000, [0, 1], 'Hóa đơn')]); bill = sound(setBillCount(bill, 4)); assert.deepEqual(bill.names, ['Bạn', 'Người 2', 'Người 3', 'Người 4']); assert.deepEqual(bill.lines[0].people, ['0', '1', '2', '3']);
  assert.deepEqual(billView(bill).rows.map(r => [r.share, r.state]), Array(4).fill([215_000, 'plain'])); assert.equal(sound(setBillTotal(bill, '', 'a')).lines.length, 0);
  const named = { ...bill, lines: [line('a', 860000, [0, 1, 2, 3], 'Lẩu')] }; assert.equal(setBillTotal(named, '', 'x').lines.length, 1, 'đã đặt tên món thì giữ lại'); assert.equal(setBillTotal(named, '900000', 'x').lines[0].id, 'a');
  assert.equal(setBillCount(bill, 99).names.length, 30); assert.equal(setBillCount(bill, 0).names.length, 1); assert.equal(sound(setBillCount({ ...BASE, names: ['Bạn', 'Người 3'] }, 3)).names[2], 'Người 4', 'không tạo hai người trùng tên');
});
test('Ai trả trước, ai chuyển cho ai; đánh dấu xong thì tổng đã trả vẫn đúng cả hóa đơn, bỏ dấu thì về như cũ', () => {
  const start = sound(payFirst(setBillCount(setBillTotal(BASE, '860000', 'a'), 4), 1)); let view = billView(start);
  assert.equal(view.way, 'first'); assert.deepEqual(view.rows.map(r => r.state), ['owes', 'lead', 'owes', 'owes']); assert.equal(view.rows[1].back, 645_000); assert.deepEqual(view.rows[0].to, [{ i: 1, amount: 215_000 }]);
  let bill = start; for (const i of [0, 2, 3]) { bill = sound(markPaid(bill, i, true, 1)); assert.equal(sum(paid(bill)), 860_000); } view = billView(bill); assert.ok(view.settled); assert.deepEqual(paid(bill), [215_000, 215_000, 215_000, 215_000]);
  assert.deepEqual(paid(markPaid(bill, 2, false, 1)), [215_000, 430_000, 0, 215_000], 'người trả trước nhận lại đúng phần ấy'); assert.deepEqual(paid(markPaid(markPaid(start, 3, true, 1), 3, false, 1)), paid(start));
  assert.deepEqual(paid(payFirst(start, null)), [0, 0, 0, 0]);
  const each = markPaid(payFirst(start, null), 2, true, null); assert.equal(billView(each).way, 'each'); assert.deepEqual(billView(each).rows.map(r => r.state), ['owes', 'owes', 'done', 'owes']); assert.deepEqual(paid(markPaid(each, 2, false, null)), [0, 0, 0, 0]);
});
test('Đổi hóa đơn giữa chừng: người trả trước trả luôn phần đổi, tiền người khác đã chuyển vẫn giữ', () => {
  const start = markPaid(payFirst(setBillCount(setBillTotal(BASE, '800000', 'a'), 4), 0), 2, true, 0); assert.deepEqual(paid(start), [600_000, 0, 200_000, 0]);
  const more = sound(changeBill(start, { lines: [...start.lines, line('b', 120_000, [0, 1, 2, 3])] })); assert.deepEqual(paid(more), [720_000, 0, 200_000, 0]); assert.deepEqual(billView(more).rows.map(r => r.state), ['lead', 'owes', 'owes', 'owes']); assert.equal(billView(more).rows[2].to[0].amount, 30_000, 'người đã chuyển chỉ còn thiếu phần tăng');
  assert.deepEqual(paid(sound(changeBill(start, { discount: '100000' }))), [500_000, 0, 200_000, 0]); assert.deepEqual(paid(sound(setBillCount(start, 5))), [600_000, 0, 200_000, 0, 0]);
  assert.deepEqual(paid(sound(dropBillPerson(start, 2))), [800_000, 0, 0], 'bỏ người đã chuyển thì người trả trước lại giữ đủ'); assert.deepEqual(paid(sound(dropBillPerson(start, 0))), [0, 0, 0], 'bỏ chính người trả trước thì hỏi lại từ đầu');
  assert.deepEqual(paid(changeBill({ ...start, paid: ['100000', '', '', ''] }, { fee: '50000' })), [100_000, 0, 0, 0], 'mới trả một phần thì không tự đổi');
});
test('Sửa danh sách người: ai còn tên cũ thì giữ món, phần trăm và số đã trả; món cả nhóm dùng thì người mới cũng dùng', () => {
  const bill = { ...BASE, names: ['Bạn', 'Lan', 'Minh'], method: 'weights', weights: ['50', '30', '20'], paid: ['', '100000', ''], lines: [line('a', 90_000, [0, 1, 2]), line('b', 30_000, [2])] };
  const next = sound(setBillPeople(bill, ['Bạn', 'Minh', 'Tú', 'Lan'])); assert.deepEqual(next.weights, ['50', '20', '', '30']); assert.deepEqual(next.paid, ['', '', '', '100000']); assert.deepEqual(next.lines.map(l => l.people), [['0', '1', '2', '3'], ['1']]);
  assert.deepEqual(sound(setBillPeople(bill, ['Bạn', 'Lan Anh', 'Minh'])).paid, ['', '100000', ''], 'chỉ đổi tên ở đúng chỗ cũ'); assert.deepEqual(sound(setBillPeople(bill, ['Bạn'])).lines[1].people, []);
});
test('Theo món, theo tỷ lệ: tổng các phần luôn đúng bằng hóa đơn', () => {
  let bill = { ...setBillCount(BASE, 3), lines: [line('a', 100_001, []), line('b', 50_000, [1])] }; bill = sound(setBillMethod(bill, 'items')); assert.deepEqual(bill.lines.map(l => l.people), [['0', '1', '2'], ['1']]);
  for (const extra of [{}, { discount: '7001' }, { fee: '12345' }, { discount: '7001', fee: '999' }]) { const view = billView({ ...bill, ...extra }); assert.equal(sum(view.rows.map(r => r.share)), view.total); assert.equal(view.total, knownTotal({ ...bill, ...extra })); assert.deepEqual(view.rows.map(r => r.share), calculateBill({ ...bill, ...extra }).shares); }
  const parts = sound(setBillMethod(bill, 'weights')); assert.equal(sum(parts.weights.map(Number)), 100); assert.equal(sum(billView(parts).rows.map(r => r.share)), 150_001); for (const n of [1, 3, 6, 7, 11, 30]) assert.equal(Math.round(sum(evenWeights(n).map(Number)) * 100), 10_000);
  const short = billView({ ...parts, weights: ['40', '30', '20'] }); assert.match(short.error, /100%/); assert.deepEqual(short.rows.map(r => r.share), [60_000, 45_000, 30_000], 'chưa đủ 100% vẫn thấy từng phần');
  assert.match(billView({ ...bill, lines: [{ ...bill.lines[0], amount: '' }] }).error, /chưa có giá/); assert.equal(billView(BASE).total, 0);
});
test('Hóa đơn mới giữ nhóm người; tin nhắn gọi người dùng là “mình” và nói rõ ai chuyển cho ai', () => {
  const bill = { ...setBillPeople(setBillCount(BASE, 3), ['Bạn', 'Lan', 'Minh']), lines: [line('a', 300_000, [0, 1, 2], 'Lẩu'), line('b', 60_000, [0, 1, 2], 'Bia')], fee: '30000' }, first = payFirst(bill, 0), text = billMessage(first, billView(first), vnd).replace(/\u00a0/g, ' ');
  assert.match(text, /^Chia tiền 390\.000 ₫, 3 người chia đều\./); assert.match(text, /Gồm Lẩu 300\.000 ₫, Bia 60\.000 ₫, phí 30\.000 ₫\./); assert.match(text, /Mình trả trước\./); assert.match(text, /- Lan: 130\.000 ₫, chuyển cho mình/); assert.doesNotMatch(text, /Bạn/);
  const lan = payFirst(bill, 1); assert.match(billMessage(lan, billView(lan), vnd), /- Mình: .*chuyển cho Lan/); const plain = setBillTotal(BASE, '100000', 'a'); assert.doesNotMatch(billMessage(plain, billView(plain), vnd), /Gồm|Hóa đơn/);
  const fresh = sound(freshBill(first)); assert.deepEqual(fresh.names, ['Bạn', 'Lan', 'Minh']); assert.equal(fresh.lines.length + fresh.fee.length + fresh.paid.join('').length, 0); assert.equal(fresh.method, 'equal');
  assert.equal(itemPicture('Nước ngọt'), 'market'); assert.equal(itemPicture('Bia'), 'market'); assert.equal(itemPicture('Lẩu Thái'), 'meal'); assert.equal(itemPicture('Taxi về nhà'), 'scooter'); assert.equal(itemPicture('Hóa đơn'), 'bill'); assert.equal(itemPicture('xyz'), 'meal');
});

test('Quỹ: từng tháng, nhịp để dành, ngày dự kiến đủ và đủ chi bao lâu', () => {
  const e = (amount, day, kind = 'contribution') => ({ id: day + amount, amount: String(amount), day, kind }), entries = [e(2_000_000, '2026-10-05'), e(1_500_000, '2026-11-05'), e(500_000, '2026-11-20', 'use'), e(1_500_000, '2026-12-06')];
  assert.deepEqual(fundMonths(entries, TODAY, 3), [{ month: '2026-10', in: 2_000_000, out: 0 }, { month: '2026-11', in: 1_500_000, out: 500_000 }, { month: '2026-12', in: 1_500_000, out: 0 }]); assert.equal(fundMonths([], TODAY).length, 6);
  assert.deepEqual(fundPace(entries, 4_500_000, 9_000_000, TODAY), { perMonth: 1_500_000, doneBy: '2027-03' }); assert.equal(fundPace(entries, 4_500_000, 4_000_000, TODAY).doneBy, null); assert.equal(fundPace(entries, 4_500_000, null, TODAY).doneBy, null); assert.deepEqual(fundPace([], 0, 5_000_000, TODAY), { perMonth: 0, doneBy: null });
  assert.equal(fundPace(entries.slice(0, 1), 2_000_000, 20_000_000, '2026-12-02').perMonth, 1_000_000, 'tháng này chưa ghi thì chưa tính vào nhịp, tháng trước bỏ trống thì có');
  const items = [spend('2026-10-10', 6_000_000), spend('2026-11-10', 4_000_000), spend('2026-12-10', 1_000_000)]; assert.equal(fundCover(items, 10_000_000, TODAY).monthly, 5_000_000); assert.equal(fundCover(items, 10_000_000, TODAY).days, 60); assert.equal(fundCover([spend('2026-12-10', 1_250_000)], 3_000_000, TODAY).monthly, 1_500_000);
  assert.equal(fundCover([], 10_000_000, TODAY), null); assert.equal(fundCover(items, 0, TODAY), null); assert.equal(fundCover([spend('2026-12-01', 50_000)], 1_000_000, '2026-12-03'), null, 'mới vài ngày đầu tháng thì chưa đoán'); assert.equal(longText(26), '26 ngày'); assert.equal(longText(60), '2 tháng'); assert.equal(longText(76), '2,5 tháng');
});

test('Gợi ý nói về hũ thì mở thẳng phần Hũ mục tiêu; vào trang Quỹ bình thường thì thấy phần Quỹ', () => {
  assert.equal(takeFundTab(), 'fund'); openFundTab('jars'); assert.equal(takeFundTab(), 'jars'); assert.equal(takeFundTab(), 'fund', 'chỉ dùng một lần');
  assert.match(src('app/page.tsx'), /view === 'fund-jars'\) \{ openFundTab\('jars'\); openMiniApp\('money', 'fund'\); \}/); const coach = src('lib/coach.ts'); assert.equal((coach.match(/key: 'fund-thin'[^\n]*?view: 'fund-jars'/g) ?? []).length, 2);
});

const PAGES = ['ledger-workspace', 'ledger-insights', 'bill-workspace', 'wallet-fund-workspace', 'wallet-jars', 'wallet-page-kit'];
test('Ba trang dùng chung một khung, mở đầu bằng thẻ có số liệu, và cùng nghe nút ẩn số tiền', () => {
  const wallet = src('components/wallet-workspace.tsx'); assert.doesNotMatch(wallet, /<WalletGenZHeading|shelves\(view\)/, 'mỗi trang có thẻ đầu trang và ba bài mẹo riêng');
  for (const [view, name] of [['ledger', 'LedgerWorkspace'], ['bill', 'BillWorkspace'], ['fund', 'WalletFundWorkspace']]) assert.match(wallet, new RegExp(`\\{view==='${view}'&&<${name} [^\\n]*hidden=\\{privateAmounts\\} onToggleHidden=\\{\\(\\)=>setPrivateAmounts\\(!privateAmounts\\)\\} tips=\\{tips\\('${view}'\\)\\}`), view);
  for (const file of ['ledger-workspace', 'bill-workspace', 'wallet-fund-workspace']) { const text = src(`components/${file}.tsx`); assert.match(text, /<WalletPage name="/); assert.match(text, /<PageTabs /); assert.match(text, /<PageHero /); assert.match(text, /<HideButton /); assert.match(text, /\{(?:tab === 'book' && )?tips\}/); }
  for (const file of PAGES) for (const [, id] of src(`components/${file}.tsx`).matchAll(/\bpicture[=:] ?\{?["']([a-z]+)["']/g)) assert.ok(id in PICTURES, `${file}: ${id}`);
  // Mẹo dùng trang: mỗi trang đủ ba bài, bài nào cũng có hình có thật.
  const kit = src('components/wallet-page-kit.tsx'); for (const app of ['ledger', 'bill', 'fund']) assert.ok(WALLET_GUIDES.filter(g => g.app === app).length >= 3); for (const [, id] of kit.matchAll(/'[a-z]+-[a-z]+': \['([a-z]+)'/g)) assert.ok(id in PICTURES, id);
  assert.ok(!/SavingsJars/.test(readdirSync(new URL('../components/', import.meta.url)).filter(f => f.endsWith('.tsx')).map(f => src('components/' + f)).join('')), 'hũ chỉ còn một chỗ trình bày');
});
test('Lời nói khớp với số: ẩn số tiền thì che hết, tháng chưa trọn thì nói rõ là chưa tính', () => {
  const bill = src('components/bill-workspace.tsx'); assert.equal((bill.match(/<MoneyLine /g) ?? []).length, (bill.match(/<MoneyLine [^>]*?hidden=\{hidden\}/g) ?? []).length, 'giảm giá và phí cũng phải che');
  const report = src('components/ledger-insights.tsx'); assert.match(report, /chưa hết nên chưa tính/); assert.match(report, /so \{income\.running && 'cùng kỳ '\}\{income\.prevYear\}/); assert.match(report, /moods\.now\.taggedCount\} trên \{/, 'phần trăm cảm xúc chỉ tính trên khoản đã gắn');
  const items = [earn('2026-10-01', 9_500_000), earn('2026-11-01', 10_100_000), earn('2026-12-01', 11_000_000)], year = incomeYear(items, '2026', TODAY); assert.equal(year.average, 9_800_000); assert.equal(year.best.index, 11); assert.equal(year.months[year.upto].index, 12, 'tháng nói “chưa hết” đúng là tháng này');
});
test('Nút đang chọn trong các trang con của Ví màu xanh dương, không nền đen, chữ đủ rõ ở cả hai nền', () => {
  const css = src('app/wallet-pages.css'), more = src('app/wallet-more-pages.css'); assert.doesNotMatch(css + more, /var\(--bt-(?:on-)?primary\)|--hq-do: #202227/, 'không còn nút nền đen');
  assert.match(css, /\.wq-tabs::before \{[^}]*background: var\(--wq-act\); box-shadow: inset 0 0 0 1px var\(--wq-act-line\);/);
  for (const rule of [/\.wq-tabs > button\[aria-selected="true"\] \{ color: var\(--wq-on-act\); \}/, /\.wq-picks > button\[aria-pressed="true"\] \{ background: var\(--wq-act\); color: var\(--wq-on-act\); \}/]) assert.match(css, rule);
  assert.match(more, /\.wq-rooms > \[aria-pressed="true"\] \{ background: var\(--wq-act\); color: var\(--wq-on-act\); \}/);
  // Thẻ vàng phải có màu nút riêng: màu nút mặc định của thẻ đầu trang cũng là vàng nên nút sẽ chìm vào nền.
  assert.match(css, /\.wq-hero\[data-hue="yellow"\] \{[^}]*--hq-do: var\(--wq-act\); --hq-on-do: var\(--wq-on-act\); \}/);
  const light = hex => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
  const acts = [...css.matchAll(/--wq-act: (#[0-9A-F]{6});/g)]; assert.equal(acts.length, 2, 'nền sáng và nền tối'); assert.match(css, /--wq-on-act: #FFFFFF;/); for (const [, act] of acts) assert.ok(1.05 / (light(act) + .05) >= 4.5, act);
});
test('Kiểu dáng ba trang: thắng luật chung dù nạp trước hay sau, ô nhập đủ to, tôn trọng giảm chuyển động', () => {
  const css = src('app/wallet-pages.css').replace(/\/\*[\s\S]*?\*\//g, ''); assert.doesNotMatch(css, /@container|\d(?:dvw|vw|cqw)\b/);
  // Mỗi luật nhắm vào một phần của thẻ trang chính (.wh-…) phải nặng hơn mọi luật cùng đích ở wallet-home-cards.css: hai tệp nạp theo thứ tự nào cũng ra một kiểu.
  const split = list => { let depth = 0; const out = ['']; for (const ch of list) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === ',' && !depth) out.push(''); else out[out.length - 1] += ch; } return out.map(one => one.trim()).filter(Boolean); };
  const rules = text => [...text.matchAll(/(?:^|[}{])\s*([^{}@]+)\{([^{}]*)\}/g)].flatMap(([, list, body]) => split(list).map(one => ({ one, body, end: /(\.wh-[a-z]+)(?:\[[^\]]*\]|:[a-z-]+(?:\([^)]*\))?)*$/.exec(one)?.[1], heavy: (one.replace(/:where\([^)]*\)/g, '').replace(/::[a-z-]+/g, '').match(/\.|\[|:(?!is|not|has)/g) ?? []).length })));
  const props = body => body.split(';').map(d => d.split(':')[0].trim()).filter(Boolean), home = rules(src('app/wallet-home-cards.css').replace(/\/\*[\s\S]*?\*\//g, '')).filter(r => r.end);
  for (const mine of rules(css).filter(r => r.end)) for (const theirs of home) if (theirs.end === mine.end && !/\[data-|:focus|:active|::/.test(theirs.one.slice(theirs.one.lastIndexOf(theirs.end))) && props(theirs.body).some(p => props(mine.body).includes(p))) assert.ok(mine.heavy > theirs.heavy, `${mine.one} so với ${theirs.one}`);
  for (const [, rule] of css.matchAll(/\binput[^{}]*\{([^}]*)\}/g)) for (const [, size] of rule.matchAll(/(?<!input-)font-size: ?([\d.]+)px/g)) { assert.ok(Number(size) >= 16, rule); assert.ok(rule.includes(`--app-input-font-size: ${size}px`), rule); }
  for (const [, rule] of css.matchAll(/\{([^{}]*transition:[^{}]*)\}/g)) assert.ok(css.slice(0, css.indexOf(rule)).lastIndexOf('@media (prefers-reduced-motion: no-preference)') > 0, rule);
  assert.ok(existsSync(new URL('../components/use-quick-log.ts', import.meta.url))); for (const file of ['quick-log', 'ledger-workspace']) assert.match(src(`components/${file}.tsx`), /useQuickLog\(today\)/, 'hai ô ghi nhanh hiểu câu như nhau');
});
