// Ví · Mười lăm trang còn lại (thiết kế lại ngày 27/12/2026): phần tính thêm và những điều phải giữ khi trình bày.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { cashPlan, costBlocks, lineScale, monthDues, outingMessage, placePins, recentMonths, settleLine, usualCosts, usualSpending } from '../lib/wallet-pages.ts';
import { insuranceOf, INSURANCE_CAP, tetGiftRows, tetGifts } from '../lib/money-long.ts';
import { groupMessage, groupViews } from '../lib/split-groups.ts';
import { cashProjection } from '../lib/everyday-math.mjs';
import { emptyFinance } from '../lib/everyday.ts';
import { PICTURES } from '../lib/wallet-picture.ts';
import { WALLET_APPS, WALLET_GUIDES } from '../content/wallet-guides.ts';

const src = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8'), TODAY = '2026-12-25';
const money = n => `${n.toLocaleString('vi-VN')} ₫`;
const row = (id, kind, day, data) => ({ id, kind, day, data }), spend = (day, amount, category = 'Ăn uống') => row(`x${day}${amount}${category}`, 'expense', day, { amount, category, note: '', method: null, emotion: null }), pay = (day, amount) => row(`i${day}`, 'income', day, { amount, source: 'Lương', note: '' });
const line = (id, amount, day, kind = 'expense', more = {}) => ({ id, title: id, amount: String(amount), day, kind, paid: false, ...more });

test('Dòng tiền: số dư cuối mỗi ngày, khoản trễ tính vào hôm nay, thấp nhất và ngày thiếu tiền nói đúng', () => {
  const plan = (balance, lines, end = '') => { const f = { ...emptyFinance(), balance: String(balance), end, lines }; return cashPlan(balance, cashProjection(f), TODAY, end); };
  const normal = plan(5_000_000, [line('nuoc', 120_000, '2026-12-21'), line('nha', 3_200_000, '2026-12-30'), line('luong', 9_500_000, '2027-01-05', 'income')], '2027-01-05');
  assert.equal(normal.days.length, 12); assert.equal(normal.days[0].value, 4_880_000, 'khoản trễ trừ ngay hôm nay'); assert.equal(normal.last, 11_180_000); assert.deepEqual([normal.low.day, normal.low.value], ['2026-12-30', 1_680_000]); assert.equal(normal.short, null);
  const thin = plan(2_000_000, [line('nha', 3_200_000, '2026-12-28')]); assert.equal(thin.days.length, 7, 'chưa chọn ngày cuối thì ít nhất bảy ngày'); assert.equal(thin.short.day, '2026-12-28'); assert.equal(thin.last, -1_200_000); assert.equal(thin.low, null, 'chỗ thấp nhất là ngày cuối thì không nêu riêng');
  // Câu dẫn trên thẻ: vơi dần thì nói vơi bao nhiêu, chỉ khi không ngày nào xuống dưới số đang có mới nói vậy.
  const down = plan(12_500_000, [line('mang', 340_000, '2026-12-27'), line('xe', 1_000_000, '2026-12-30')]); assert.equal(down.low, null); assert.equal(down.drop, 1_340_000); assert.equal(normal.drop, 0); const up = plan(1_000_000, [line('luong', 500_000, '2026-12-28', 'income')]); assert.deepEqual([up.low, up.drop], [null, 0]);
  assert.equal(plan(1_000_000, []).last, 1_000_000); assert.ok(plan(1_000_000, [line('xa', 10, '2028-01-01')]).days.length <= 92);
});
test('Đánh dấu đã xong ngay ở danh sách: ngày chưa tới thì ghi hôm nay, thiếu tiền hoặc thuộc kế hoạch kỳ thì mở bảng', () => {
  assert.deepEqual([settleLine(line('a', 100, '2026-12-28'), TODAY).day, settleLine(line('a', 100, '2026-12-20'), TODAY).day, settleLine(line('a', 100, ''), TODAY).day], [TODAY, '2026-12-20', TODAY]); assert.equal(settleLine(line('a', 100, '2026-12-28'), TODAY).paid, true);
  for (const bad of [line('a', '', '2026-12-20'), line('a', 100, '2026-12-20', 'reserve'), line('a', 100, '2026-12-20', 'expense', { paid: true }), line('a', 100, '2026-12-20', 'expense', { paymentFor: 'b' })]) assert.equal(settleLine(bad, TODAY), null);
});
test('Đường số dư: điểm cao nằm trên, có số âm thì có vạch 0 nằm giữa', () => {
  const plus = lineScale([100, 300, 200]); assert.equal(plus.zero, null); assert.ok(plus.y(300) < plus.y(200) && plus.y(200) < plus.y(100)); for (const v of [100, 300]) assert.ok(plus.y(v) >= 0 && plus.y(v) <= 100);
  const minus = lineScale([500, -200]); assert.ok(minus.zero > 0 && minus.zero < 100); assert.ok(minus.y(-200) > minus.zero); const flat = lineScale([700, 700]); assert.ok(Number.isFinite(flat.y(700))); assert.ok(Number.isFinite(lineScale([0, 0]).y(0)));
});
test('Sáu tháng gần đây: đủ tháng kể cả tháng trống, tháng này đứng cuối, khoản không ngày thì bỏ qua', () => {
  const months = recentMonths([{ day: '2026-12-03', amount: 50 }, { day: '2026-12-09', amount: null }, { day: '2026-10-01', amount: 30 }, { day: '', amount: 999 }, { day: '2026-01-01', amount: 7 }], TODAY, 6);
  assert.deepEqual(months.map(m => m.month), ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12']); assert.deepEqual(months.map(m => m.sum), [0, 0, 0, 30, 0, 50]);
});
test('Ghim trên trục tháng không chồng nhau: chen quá thì gộp vào ghim trước và đếm đủ', () => {
  for (const dates of [[1, 5, 10, 20, 28], [5, 5, 5, 5], [27, 28, 28, 30, 31, 31], Array.from({ length: 14 }, (_, i) => i * 2 + 1)]) {
    const spots = placePins(dates, 31), shown = spots.filter(s => s.left !== null); assert.equal(spots.length, dates.length); assert.equal(shown.length + shown.reduce((n, s) => n + s.more, 0), dates.length, 'ghim ẩn đều được đếm');
    for (const level of [0, 1]) { const row = shown.filter(s => s.level === level).map(s => s.left); for (let i = 1; i < row.length; i++) assert.ok(row[i] - row[i - 1] >= 10.3, `${dates}: ${row}`); }
    for (const s of shown) assert.ok(s.left >= 5 && s.left <= 95);
  }
});
test('Khoản cần trả trong tháng: đủ hóa đơn, gia hạn, trả góp, thẻ; kỳ trễ từ tháng trước ghim ở ngày 1 nhưng vẫn nói đúng hạn', () => {
  const bill = (id, name, dueDay) => row(id, 'bill', null, { name, amount: 100_000, dueDay, category: 'Hóa đơn', note: '', payeeName: '', payeeBank: '', payeeAccount: '', payeeContent: '' });
  const items = [bill('b000000000001', 'Điện', 28), bill('b000000000002', 'Nước', 21), row('bp-b000000000002-202612', 'billpay', '2026-12-20', { billId: 'b000000000002', month: '2026-12', amount: 130_000, expenseId: null }),
    row('s000000000001', 'sub', null, { name: 'Spotify', kind: 'service', amount: 59_000, cycle: 'monthly', nextRenewal: '2026-12-27', category: 'Giải trí', note: '', status: 'active', trialEnd: null, registrar: '', autoRenew: false }),
    row('g000000000001', 'installment', null, { name: 'Điện thoại', platform: 'store', total: 12_000_000, perPeriod: 1_000_000, periods: 12, dueDay: 15, startDate: '2026-08-01', fee: null, paidPeriods: 3, category: 'Mua sắm', note: '' })];
  const dues = monthDues(items, TODAY); assert.deepEqual(dues.map(d => d.title).sort(), ['Spotify', 'Điện', 'Điện thoại', 'Nước'].sort()); const by = Object.fromEntries(dues.map(d => [d.title, d]));
  assert.equal(by['Nước'].state, 'done'); assert.equal(by['Nước'].amount, 130_000, 'đã trả thì lấy số thật'); assert.equal(by['Điện'].state, 'open'); assert.equal(by['Spotify'].day, '2026-12-27'); assert.equal(by['Điện thoại'].state, 'late');
  assert.ok(dues.every(d => d.day.startsWith('2026-12'))); assert.ok(by['Điện thoại'].due <= by['Điện thoại'].day);
});
test('Tin nhắn cho nhóm và cho buổi đi chơi: nói đủ số, người dùng tự gọi mình, khoản chưa có giá vẫn được kể', () => {
  const items = [row('kg0000000001', 'sgroup', null, { name: 'Phòng 302', kind: 'house', members: ['Mình', 'Lan', 'Tú'], me: 'Mình', note: '' }), row('kx0000000001', 'sexp', '2026-12-22', { groupId: 'kg0000000001', title: 'Điện', amount: 600_000, payer: 'Mình', participants: ['Mình', 'Lan', 'Tú'], expenseId: null })];
  const text = groupMessage(groupViews(items)[0], money); assert.match(text, /^Phòng 302: đã chi chung 600\.000 ₫, 3 người\./); assert.match(text, /- Lan chuyển mình 200\.000 ₫/); assert.match(text, /- Tú chuyển mình 200\.000 ₫/); assert.doesNotMatch(text, /chuyển Mình/);
  const outing = { people: 4, buffer: '100000', lines: [{ id: 'a', title: 'Vé', amount: '400000', people: [] }, { id: 'b', title: 'Quà', amount: '', people: [] }] }, told = outingMessage(outing, { total: 500_000, unknown: 1, each: 125_000 }, money);
  assert.match(told, /4 người, tổng 500\.000 ₫, mỗi người khoảng 125\.000 ₫\./); assert.match(told, /- Quà: chưa có giá/); assert.match(told, /- Dự phòng: 100\.000 ₫/); assert.match(told, /Còn 1 khoản chưa có giá/); assert.match(told, /chưa phải hóa đơn/); assert.doesNotMatch(outingMessage({ ...outing, buffer: '', lines: outing.lines.slice(0, 1) }, { total: 400_000, unknown: 0, each: 100_000 }, money), /Dự phòng|chưa có giá/);
});
test('Cân nhắc mua: mức so sánh lấy từ chính sổ, chưa đủ thì để trống chứ không đoán', () => {
  assert.deepEqual(usualCosts([], TODAY), { day: null, meal: null, hour: null });
  // Mức chi một ngày đếm từ ngày đầu có ghi chép: ghi đều 100 nghìn trong chín ngày thì là 100 nghìn, không bị chia cho cả tháng; mới ghi vài ngày thì chưa nói gì.
  const daily = Array.from({ length: 9 }, (_, i) => spend(`2026-12-${17 + i}`, 100_000)); assert.equal(usualCosts(daily, TODAY).day, 100_000); assert.equal(usualCosts(daily.slice(0, 6), TODAY).day, null, 'sáu ngày có ghi thì chưa đủ'); assert.equal(usualCosts([spend('2026-08-01', 9_000_000), ...daily], TODAY).day, 15_000, 'đã dùng lâu thì chia cho cả 60 ngày, khoản cũ hơn không tính'); assert.deepEqual(usualSpending(daily, TODAY), { loose: 100_000, fixed: 0 });
  const meals = [20, 30, 35, 40, 900].map((k, i) => spend(`2026-12-${10 + i}`, k * 1000)); assert.equal(usualCosts(meals, TODAY).meal, 35_000, 'lấy khoản ở giữa nên một bữa tiệc không làm lệch'); assert.equal(usualCosts(meals.slice(1), TODAY).meal, null, 'bốn khoản thì chưa đủ'); assert.equal(usualCosts([spend('2026-09-01', 50_000), ...meals.slice(1)], TODAY).meal, null, 'khoản quá 60 ngày không tính');
  assert.equal(usualCosts([pay('2026-12-05', 10_400_000)], TODAY).hour, 50_000); const shift = row('f0000000000001', 'shift', '2026-12-20', { placeId: 'p0000000000001', placeName: 'Quán', start: '18:00', end: '22:00', rate: 28_000, bonus: 0, note: '' });
  assert.equal(usualCosts([shift], TODAY).hour, 28_000); assert.equal(usualCosts([shift, pay('2026-12-05', 10_400_000)], TODAY).hour, 50_000, 'có lương thì tính theo lương');
  assert.deepEqual([costBlocks(5.1), costBlocks(10), costBlocks(14), costBlocks(90)].map(b => [b.unit, b.count]), [['ngày', 5.1], ['ngày', 10], ['tuần', 2], ['tháng', 3]]); assert.equal(costBlocks(9_999).count, 10, 'không bao giờ vẽ quá mười ô'); assert.equal(costBlocks(0).count, 0);
});
test('Thuế: bảo hiểm có mức trần; Tết: từng món quà khớp với số đếm, món chưa mua đứng trước', () => {
  assert.equal(insuranceOf(0), 0); assert.equal(insuranceOf(20_000_000), 2_100_000); assert.equal(insuranceOf(INSURANCE_CAP), Math.round(INSURANCE_CAP * .105)); assert.equal(insuranceOf(100_000_000), Math.round(INSURANCE_CAP * .095 + 1_000_000));
  // Quá mức trần thì số bảo hiểm không còn bằng 10,5% lương, nên nhãn phải đổi theo, trừ khi đang ẩn số tiền.
  assert.match(src('components/money-long.tsx'), /capped = !hidden && !slip && gross > INSURANCE_CAP/); assert.match(src('components/money-long.tsx'), /capped \? 'Bảo hiểm, đã tới mức trần' : 'Bảo hiểm bắt buộc 10,5%'/);
  const gift = (id, recipient, status, occasionDate, occasion = 'Tết', actual = null) => row(id, 'gift', null, { recipient, personId: null, occasion, occasionDate, idea: '', budget: 200_000, actual, status, note: '' });
  const people = [gift('gf1', 'Bà', 'bought', '2027-02-06', 'Tết', 150_000), gift('gf2', 'Bố mẹ', 'pending', '2027-02-06'), gift('gf3', 'Lan', 'pending', '2027-01-10', 'Sinh nhật'), gift('gf4', 'Tú', 'pending', '2026-09-01', 'Sinh nhật')], rows = tetGiftRows(people, 2027);
  assert.deepEqual(rows.map(g => g.recipient), ['Lan', 'Bố mẹ', 'Bà']); assert.deepEqual([tetGifts(people, 2027).total, tetGifts(people, 2027).done, tetGifts(people, 2027).actual], [rows.length, 1, 150_000]);
});

/** Trang, tệp vẽ trang ấy, và tên thành phần được gọi ở khung Ví. */
const PAGES = [['budget', 'wallet-budget-pages'], ['cash', 'cash-workspace'], ['small', 'spent-workspace'], ['recurring', 'commitments-workspace', 'RecurringWorkspace'], ['debt', 'commitments-workspace', 'DebtWorkspace'], ['group', 'split-groups', 'SplitGroupWorkspace'], ['saving', 'saving-wealth', 'SavingWorkspace'], ['wealth', 'saving-wealth', 'WealthWorkspace'], ['tax', 'money-long', 'TaxWorkspace'], ['sidejob', 'sidejob-event', 'SideJobWorkspace'], ['event', 'sidejob-event', 'EventBudgetWorkspace'], ['tet', 'money-long', 'TetWorkspace'], ['outing', 'outing-workspace'], ['compare', 'compare-workspace'], ['learn', 'learn-workspace', 'LearnWorkspace']];
const FILES = [...new Set(PAGES.map(p => p[1])), 'wallet-page-parts', 'cash-plan-panels', 'wish-list'];
test('Mười lăm trang dùng chung khung với Thu chi, Chia tiền, Quỹ: có thẻ đầu trang, mẹo riêng, và cùng nghe nút ẩn số tiền', () => {
  const wallet = src('components/wallet-workspace.tsx'), hosted = src('components/finance-workspace.tsx');
  assert.equal(PAGES.length + 3 + 0, WALLET_APPS.length, 'không trang nào bị bỏ sót'); assert.match(wallet, /const HOSTED_PAGES:readonly string\[\]=\['budget','cash','small','outing','compare'\];/); assert.doesNotMatch(wallet, /WalletGenZHeading|OWN_PAGES/, 'không còn trang nào dùng thẻ tiêu đề cũ');
  assert.match(wallet, /const shared=\{notify,hidden:privateAmounts,eye,onOpen:open\};/); assert.match(wallet, /<FinanceWorkspace hidden=\{privateAmounts\} eye=\{eye\} tips=\{/);
  for (const [view, file, name] of PAGES) { const text = src(`components/${file}.tsx`); assert.ok(text.includes(`<WalletPage name="${view}">`), view); if (view === 'learn') { assert.match(wallet, /\{view==='learn'&&<LearnWorkspace /); continue; }
    if (name) assert.match(wallet, new RegExp(`\\{view==='${view}'&&<${name} \\{\\.\\.\\.shared\\} tips=\\{tips\\('${view}'\\)\\}`), view); else assert.match(hosted, new RegExp(`\\{tab==='${view}'&&<\\w+ [^\\n]*hidden=\\{hidden\\} eye=\\{eye\\} tips=\\{tips\\}`), view); }
  // Sửa một khoản từ trang chính của Ví vẫn phải hoàn tác được (thông báo chung có nút Hoàn tác); năm trang ở đây tự đặt lời báo cạnh danh sách.
  const inside = hosted.match(/const DONE_INSIDE:readonly string\[\]=\[([^\]]+)\]/)[1].replaceAll("'", '').split(','); assert.match(hosted, /if\(!text\|\|away\|\|!DONE_INSIDE\.includes\(tab\)\)\{setUndo\(null\);if\(text\)notify\(text,run\);\}/); for (const view of inside) assert.match(hosted, new RegExp(`\\{tab==='${view}'&&<\\w+ [^\\n]*done=\\{done\\}`), view);
  // Món đã đủ tiền không còn nút Góp, nên lối rút bớt nằm ngay trong bảng sửa món ấy.
  assert.match(src('components/saving-wealth.tsx'), /onTake=\{/); assert.match(src('components/saving-panels.tsx'), /kind: 'link', name: 'have'[^}]*onOpen: onTake/);
  // Sổ mới ghi vài hôm thì không kết luận sống được bao lâu hay cần bao nhiêu tiền; tiền gốc vừa bỏ vào không bị kể là lãi trong tháng.
  const plans = src('components/cash-plan-panels.tsx'); assert.match(plans, /thin = useMemo\(\(\) => usualSpending\(items, today\) === null/); assert.match(plans, /months = thin \? null : v\.months/); assert.equal((plans.match(/\bv\.months\b/g) ?? []).length, 1, 'mọi chỗ khác đọc months đã xét sổ mỏng'); assert.match(src('components/money-long.tsx'), /usualSpending\(items, today\) && financialFreedom\(items, today\)/); assert.match(src('components/saving-wealth.tsx'), /moved = x\.month\.diff - active\.filter\(v => v\.inv\.startDate > x\.month\.start\)/);
  // Việc nào bản cũ làm được thì bản mới vẫn có lối: gia hạn sớm, rút sổ trước hạn, xoá thử thách đã đi hết, mở đúng sự kiện Tết.
  assert.match(src('components/commitments-workspace.tsx'), /onRenew=\{sub\.id && sub\.status === 'active' \? renewNow : undefined\}/); assert.match(src('components/saving-wealth.tsx'), /onShut=\{inv\.id \? shut : undefined\}[^\n]*onReopen=\{closed\.some\(v => v\.id === inv\.id\) \? reopen : undefined\}/); assert.match(src('components/saving-wealth.tsx'), /Xoá thử thách từ /); assert.match(src('components/money-long.tsx'), /openEvent\(budget\.id\); onOpen\('event'\);/);
  for (const file of FILES) { const text = src(`components/${file}.tsx`); for (const [, id] of text.matchAll(/\bpicture[=:] ?\{?["']([a-z]+)["']/g)) assert.ok(id in PICTURES, `${file}: ${id}`); assert.equal((text.match(/<MoneyLine /g) ?? []).length, (text.match(/<MoneyLine [^>]*?hidden=\{hidden\}/g) ?? []).length, `${file}: ô tiền phụ cũng phải che`); }
});
test('Sổ tay: nhãn nào nhắc trong bài cũng có thật trên màn hình, và lọc được theo từng trang', () => {
  const code = readdirSync(new URL('../components/', import.meta.url)).filter(name => name.endsWith('.tsx')).map(name => src('components/' + name)).join('\n');
  // Câu ví dụ để gõ ở Ghi nhanh và nhãn có số tháng ở cuối thì không so nguyên chữ.
  const loose = ['chi 1tr2 tiền điện', 'Lưu mốc tháng']; for (const g of WALLET_GUIDES) for (const text of [...g.steps, ...g.check]) for (const [, label] of text.matchAll(/“([^”]+)”/g)) if (!loose.includes(label)) assert.ok(code.includes(label.replace('…', '')), `${g.id}: “${label}”`);
  for (const g of WALLET_GUIDES) for (const text of [g.title, g.note, ...g.steps, ...g.check]) assert.doesNotMatch(text, /Sổ chi tiêu|Số tiền & kỳ tính|Cần bổ sung|Lập kế hoạch nhận tiền|Tôi đã trả|Cách trả ít lần nhất/, `${g.id}: còn nhắc nút cũ`);
  const learn = src('components/learn-workspace.tsx'); assert.match(learn, /PAGE_GROUPS\.flatMap\(g => g\.pages\)\.filter\(id => WALLET_GUIDES\.some/);
});
test('Kiểu dáng các trang mới: nặng hơn luật chung dù nạp trước hay sau, ô nhập đủ to, tôn trọng giảm chuyển động', () => {
  const css = src('app/wallet-more-pages.css').replace(/\/\*[\s\S]*?\*\//g, ''); assert.doesNotMatch(css, /@container|\d(?:dvw|vw|cqw)\b/);
  const split = list => { let depth = 0; const out = ['']; for (const ch of list) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === ',' && !depth) out.push(''); else out[out.length - 1] += ch; } return out.map(one => one.trim()).filter(Boolean); };
  const rules = text => [...text.matchAll(/(?:^|[}{])\s*([^{}@]+)\{([^{}]*)\}/g)].flatMap(([, list, body]) => split(list).map(one => ({ one, body, end: /(\.w[hq]-[a-z]+)(?:\[[^\]]*\]|:[a-z-]+(?:\([^)]*\))?)*$/.exec(one)?.[1], heavy: (one.replace(/:where\([^)]*\)/g, '').replace(/::[a-z-]+/g, '').match(/\.|\[|:(?!is|not|has)/g) ?? []).length })));
  const props = body => body.split(';').map(d => d.split(':')[0].trim()).filter(p => p && !p.startsWith('--')), base = [...rules(src('app/wallet-home-cards.css').replace(/\/\*[\s\S]*?\*\//g, '')), ...rules(src('app/wallet-pages.css').replace(/\/\*[\s\S]*?\*\//g, ''))]
    // Chỉ so với luật chung cho mọi thẻ: luật dành riêng cho một phần khác của trang thì không bao giờ cùng nhắm vào một chỗ.
    .filter(r => r.end && !/^html/.test(r.one) && [...r.one.slice(0, r.one.lastIndexOf(r.end)).matchAll(/\.([a-z-]+)|\[/g)].every(([, name]) => ['wallet-genz', 'bento', 'wq', 'wh', 'wh-card'].includes(name)));
  for (const mine of rules(css).filter(r => r.end && !/^html/.test(r.one))) for (const theirs of base) if (theirs.end === mine.end && !/\[data-|\[aria-|:focus|:active|:disabled|:first|:last|:empty|::/.test(theirs.one.slice(theirs.one.lastIndexOf(theirs.end))) && props(theirs.body).some(p => props(mine.body).includes(p))) assert.ok(mine.heavy > theirs.heavy, `${mine.one} so với ${theirs.one}`);
  for (const [, rule] of css.matchAll(/\binput(?!\[type="range"\]|::)[^{}]*\{([^}]*)\}/g)) for (const [, size] of rule.matchAll(/(?<!input-)font-size: ?([\d.]+)(px|rem)/g)) assert.ok(rule.includes('--app-input-font-size:'), `${size}: ${rule}`);
  for (const [, rule] of css.matchAll(/\{([^{}]*transition:[^{}]*)\}/g)) assert.ok(css.slice(0, css.indexOf(rule)).lastIndexOf('@media (prefers-reduced-motion: no-preference)') > 0, rule);
});
