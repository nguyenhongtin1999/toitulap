import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { balanceSeries, compactMoney, dayMonth, dayName, dayPhrase, roundMoney, weekForecast, weekdayName, weekdayShort } from '../lib/wallet-widget.ts';
import { dayIdeas, dueIdeas, regularPictures, walletDueList } from '../lib/wallet-due.ts';
import { CATEGORY_PICTURES, PICTURES, PICTURE_FIT, linePicture, pictureFit, wordPicture } from '../lib/wallet-picture.ts';
import { EXPENSE_CATEGORIES } from '../lib/life-spaces.ts';
import { dueSoon } from '../lib/commitments.ts';
import { tetInfo } from '../lib/money-long.ts';

const src = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const TODAY = '2026-12-23';
const line = (id, day, amount, title = id) => ({ id, title, day, amount, income: (amount ?? 0) > 0 });
// Dự tính của Ví cộng dồn đúng thứ tự ngày, bỏ qua khoản chưa có số tiền.
const project = (balance, lines) => { let total = balance; return lines.filter(l => l.amount !== null).sort((a, b) => a.day.localeCompare(b.day)).map(l => ({ day: l.day, balance: total += l.amount })); };

test('Dự tính 7 ngày: mỗi ngày đúng số dư và đúng những khoản làm nó thay đổi', () => {
  const lines = [line('nuoc', '2026-12-21', -120_000), line('mang', '2026-12-25', -220_000), line('ve', '2026-12-26', -850_000), line('qua', '2026-12-27', null), line('luong', '2026-12-28', 9_500_000), line('nha', '2026-12-30', -3_200_000), line('xa', '2027-01-03', -1_000_000)];
  const f = weekForecast(12_500_000, project(12_500_000, lines), lines, TODAY);
  assert.deepEqual(f.days.map(d => d.day.slice(5)), ['12-24', '12-25', '12-26', '12-27', '12-28', '12-29', '12-30']);
  assert.deepEqual(f.days.map(d => d.value), [12_380_000, 12_160_000, 11_310_000, 11_310_000, 20_810_000, 20_810_000, 17_610_000]);
  assert.equal(f.last, 17_610_000); assert.equal(f.diff, 5_110_000);
  // Khoản quá hạn vẫn được trừ ngay, nên phải thấy ở ngày đầu; khoản ngoài 7 ngày không lọt vào.
  assert.deepEqual(f.days.map(d => d.lines.map(l => l.id)), [['nuoc'], ['mang'], ['ve'], ['qua'], ['luong'], [], ['nha']]);
  f.days.forEach((d, i) => assert.equal(d.lines.reduce((n, l) => n + (l.amount ?? 0), 0), d.value - (i ? f.days[i - 1].value : 12_500_000), d.day));
  assert.deepEqual(f.watch, { day: '2026-12-26', value: 11_310_000 }, 'ngày thấp nhất');
});

test('Dự tính 7 ngày: ngày cần để ý là ngày đầu tiên bị thiếu, không thì ngày thấp nhất giữa tuần', () => {
  const nha = [line('mang', '2026-12-25', -220_000), line('nha', '2026-12-28', -3_200_000)];
  assert.deepEqual(weekForecast(2_000_000, project(2_000_000, nha), nha, TODAY).watch, { day: '2026-12-28', value: -1_420_000 });
  // Thiếu rồi mới có lương: vẫn báo ngày thiếu, dù sau đó còn thấp hơn.
  const lines = [line('a', '2026-12-24', -1_100_000), line('b', '2026-12-26', -500_000), line('luong', '2026-12-29', 9_000_000)];
  assert.deepEqual(weekForecast(1_000_000, project(1_000_000, lines), lines, TODAY).watch, { day: '2026-12-24', value: -100_000 });
  // Chỉ giảm rồi giữ nguyên tới cuối tuần: số cuối tuần đã nói đủ, không nhắc lại lần nữa.
  const giam = [line('mang', '2026-12-26', -220_000)];
  assert.equal(weekForecast(5_000_000, project(5_000_000, giam), giam, TODAY).watch, null);
  const flat = weekForecast(5_000_000, [], [], TODAY); assert.equal(flat.moves, false); assert.equal(flat.watch, null); assert.equal(flat.last, 5_000_000);
  // Chỉ có khoản chưa nhập số tiền: số dư chưa đổi nhưng khoản vẫn nằm đúng ngày.
  const blank = weekForecast(5_000_000, [], [line('qua', '2026-12-26', null)], TODAY); assert.equal(blank.moves, false); assert.equal(blank.days[2].lines[0].id, 'qua');
  const now = weekForecast(5_000_000, [{ day: TODAY, balance: 4_500_000 }], [line('nay', TODAY, -500_000)], TODAY); assert.equal(now.days[0].value, 4_500_000); assert.equal(now.days[0].lines[0].id, 'nay');
  assert.equal(balanceSeries(0, [], TODAY, 7).percent, null);
});

test('Chữ trên thẻ: thứ, ngày và số viết gọn đúng cách người Việt đọc', () => {
  assert.deepEqual(['2026-12-24', '2026-12-26', '2026-12-27', '2026-12-28'].map(weekdayShort), ['T5', 'T7', 'CN', 'T2']);
  assert.equal(dayName('2026-12-27'), 'Chủ Nhật 27/12'); assert.equal(weekdayName('2027-02-06'), 'Thứ Bảy'); assert.equal(dayMonth('2027-02-06'), '6/2');
  // Ngày thứ bảy cùng thứ với hôm nay: phải nói “tới” để không lẫn với hôm nay.
  assert.deepEqual(['2026-12-24', '2026-12-26', '2026-12-30'].map(d => dayPhrase(d, TODAY)), ['Ngày mai', 'Thứ Bảy', 'Thứ Tư tới']);
  assert.deepEqual([0, 500, 120_000, 999_499, 999_500, 3_200_000, 12_380_000, 99_960_000, 187_500_000, 1_250_000_000].map(n => compactMoney(n).join('')), ['0', '500đ', '120K', '999K', '1tr', '3,2tr', '12,4tr', '100tr', '188tr', '1,3tỷ']);
  assert.deepEqual(compactMoney(-1_420_000), ['1,4', 'tr'], 'dấu trừ do nơi gọi tự viết');
  assert.deepEqual([0, 850_000, 4_390_000, 9_500_000, 11_310_000, 168_500_000, 999_960_000, 1_250_000_000, -2_300_000].map(roundMoney), ['0\u00a0₫', '850.000\u00a0₫', '4,39 triệu', '9,5 triệu', '11,31 triệu', '168,5 triệu', '1 tỷ', '1,25 tỷ', '2,3 triệu']);
});

test('Sắp đến hạn: gộp Dòng tiền với hóa đơn, đăng ký, nợ thành một danh sách theo ngày, nhãn ghi đúng hạn', () => {
  const scheduled = [{ id: 'l1', title: 'Tiền nước', day: '2026-12-21', kind: 'expense', amount: 120_000 }, { id: 'l2', title: 'Thưởng', day: TODAY, kind: 'income', amount: 2_000_000 }, { id: 'l3', title: '', day: '2026-12-27', kind: 'expense', amount: null }, { id: 'l4', title: 'Lương', day: '2026-12-22', kind: 'income', amount: 9_500_000 }, { id: 'l5', title: 'Tiền nhà', day: '2027-01-05', kind: 'expense', amount: 3_200_000 }];
  const items = [
    { id: 'b0000000000001', kind: 'bill', day: null, data: { name: 'Chung cư', amount: 480_000, dueDay: 24, category: 'Hóa đơn', note: '', payeeName: '', payeeBank: '', payeeAccount: '', payeeContent: '' } },
    { id: 'd0000000000001', kind: 'debt', day: null, data: { title: 'Cho Minh mượn', kind: 'lent', counterparty: 'Minh', total: 500_000, dueDate: '2026-12-24', rate: null, note: '', payments: [] } },
    { id: 's0000000000001', kind: 'sub', day: null, data: { name: 'Nhạc', kind: 'service', amount: 59_000, cycle: 'monthly', nextRenewal: '2027-01-20', category: 'Giải trí', note: '', status: 'active', trialEnd: null, registrar: '', autoRenew: true } },
  ];
  const rows = walletDueList(scheduled, dueSoon(items, TODAY, 7), TODAY);
  assert.deepEqual(rows.map(r => r.title), ['Tiền nước', 'Lương', 'Thưởng', 'Chung cư', 'Minh hẹn trả', 'Khoản chưa đặt tên', 'Tiền nhà']);
  assert.deepEqual(rows.map(r => r.label), ['trễ 2 ngày', 'trễ 1 ngày', 'hôm nay', 'ngày mai', 'ngày mai', 'còn 4 ngày', 'còn 13 ngày']);
  assert.deepEqual(rows.map(r => r.ticket.join(' ')), ['Trễ 2 ngày', 'Trễ 1 ngày', 'Hôm nay 23/12', 'Ngày mai 24/12', 'Ngày mai 24/12', 'Chủ Nhật 27/12', 'Còn 13 ngày']);
  assert.deepEqual(rows.map(r => r.tone), ['late', 'late', 'today', 'soon', 'soon', 'soon', 'soon']);
  assert.deepEqual(rows.map(r => r.income), [false, true, true, false, true, false, false]);
  assert.deepEqual(rows.map(r => r.picture), ['water', 'pay', 'tet', 'rent', 'wallet', 'bill', 'rent']);
  // Mỗi khoản nhớ nơi đã ghi để mở đúng chỗ; khoản chưa có số tiền giữ nguyên là chưa có, không thành 0.
  assert.deepEqual(rows.map(r => r.line ?? r.item.tool), ['l1', 'l4', 'l2', 'recurring', 'debt', 'l3', 'l5']); assert.equal(rows[5].amount, null);
  assert.equal(new Set(rows.map(r => r.key)).size, rows.length);
  assert.deepEqual(walletDueList([], [], TODAY), []);
});

test('Ô mời thêm: gợi ý khoản hay phải trả, bỏ qua khoản đã có, thêm rồi thì hình vẫn là hình ấy', () => {
  const names = (taken, tet) => dueIdeas(new Set(taken), tet).map(i => i.title);
  // Mùa Tết có vé xe về quê; ngoài mùa thì thôi. Khoản đã ghi (nhận theo hình) xếp sau cùng nên không bị mời lại.
  assert.deepEqual(names([], true).slice(0, 3), ['Tiền nước', 'Tiền mạng', 'Vé xe về quê']); assert.deepEqual(names([], false).slice(0, 3), ['Tiền nước', 'Tiền mạng', 'Tiền nhà']); assert.ok(!names([], false).includes('Vé xe về quê'));
  assert.deepEqual(names(['water', 'rent'], true).slice(0, 3), ['Tiền mạng', 'Vé xe về quê', 'Tiền điện']); assert.deepEqual(names(['water', 'rent'], true).slice(-2), ['Tiền nước', 'Tiền nhà']);
  for (const tet of [true, false]) { const all = dueIdeas(new Set(), tet); assert.ok(all.length >= 6); assert.equal(new Set(all.map(i => i.picture)).size, all.length); for (const { title, picture } of all) assert.equal(linePicture({ title, income: false }), picture, title); }
  // Bảy ngày: ngày nào chưa có khoản cũng có hình và gợi ý riêng, gắn cố định với thứ; hình của khoản thật trong tuần thì không lặp lại.
  const week = ['2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01'], free = dayIdeas(week, new Set());
  assert.deepEqual(week.map(d => free.get(d).title), ['Mua sắm', 'Xem phim', 'Đổ xăng', 'Đi chợ', 'Giặt đồ', 'Mua quà', 'Đi ăn']); assert.equal(dayIdeas(['2027-01-02'], new Set()).get('2027-01-02').title, 'Mua sắm', 'tuần sau vẫn vậy');
  for (const used of [[], ['gift'], ['gift', 'meal', 'scooter'], ['fun', 'fuel', 'market']]) { const ideas = [...dayIdeas(week, new Set(used)).values()]; assert.equal(ideas.length, 7); assert.equal(new Set(ideas.map(i => i.picture)).size, 7, used.join()); for (const { title, picture } of ideas) { assert.ok(!used.includes(picture), picture); assert.equal(linePicture({ title, income: false }), picture, title); } }
  // Khoản định kỳ chưa tới hạn trong tuần cũng tính là đã có.
  const item = (kind, name, category) => ({ id: name, kind, day: null, data: { name, category } });
  assert.deepEqual(regularPictures([item('bill', 'Tiền nước', 'Hóa đơn'), item('sub', 'Netflix', 'Giải trí'), item('installment', 'Trả góp laptop', 'Mua sắm'), item('expense', 'Tiền điện', 'Hóa đơn')]), ['water', 'fun', 'shopping']);
});

test('Hình cho từng khoản: đoán theo tên, có dấu hay không dấu đều đúng, không chắc thì lấy hình chung', () => {
  const pick = names => names.map(wordPicture);
  assert.deepEqual(pick(['Tiền nước', 'Tiền mạng', 'Tiền điện', 'Vé xe về quê', 'Tiền nhà tháng 1', 'Quà sinh nhật Lan', 'Đổ xăng', 'Đi chợ', 'Gửi xe']), ['water', 'wifi', 'power', 'bus', 'rent', 'gift', 'fuel', 'market', 'scooter']);
  // Từ nói rõ hơn thắng: “điện thoại” không phải tiền điện, “phòng tập” không phải tiền phòng, “nhà thuốc” không phải tiền nhà.
  assert.deepEqual(pick(['Tiền điện thoại', 'Phòng tập', 'Nhà thuốc', 'Vé máy bay', 'Bảo hiểm xe']), ['phone', 'sport', 'health', 'trip', 'scooter']);
  assert.deepEqual(pick(['tien dien', 'tien nuoc', 'tien nha', 've xe']), ['power', 'water', 'rent', 'bus']);
  // Gõ có dấu thì so đúng dấu; hai cách đặt dấu “hoá/hóa” là một; tên người hay tên lạ thì không đoán bừa.
  assert.deepEqual(pick(['Thuê nhà', 'Thuế thu nhập', 'Khoá học Excel', 'Khóa học Excel', 'Cho Minh mượn', 'Trả lại Hà 200k', '']), ['rent', 'papers', 'study', 'study', null, null, null]);
  assert.equal(linePicture({ title: 'Lương tháng 12', income: true }), 'pay'); assert.equal(linePicture({ title: 'Mẹ mừng tuổi', income: true }), 'gift');
  assert.equal(linePicture({ title: 'Trả Nhà Thuốc Long', income: false, kind: 'owe' }), 'wallet', 'nợ mang tên người, không đoán theo tên');
  assert.equal(linePicture({ title: 'Gói tháng', income: false, kind: 'sub', category: 'Giải trí' }), 'fun'); assert.equal(linePicture({ title: 'Gói tháng', income: false, kind: 'sub', category: 'Khác' }), 'phone'); assert.equal(linePicture({ title: 'Khoản lạ', income: false }), 'bill');
  assert.deepEqual(Object.keys(CATEGORY_PICTURES).sort(), [...EXPENSE_CATEGORIES].sort(), 'danh mục nào cũng có hình');
  // Hình ở góc trên trái ô: hình ngang, hình dọc đều to như nhau, mép trái và chân hình thẳng hàng, không tính lề trong suốt của tệp.
  for (const [id, { width, height, box: [left, top, right, bottom] }] of Object.entries(PICTURES)) {
    assert.ok(left >= 0 && top >= 0 && right <= width && bottom <= height && right > left && bottom > top, id);
    const fit = pictureFit(id), k = fit.width / width, w = (right - left) * k, h = (bottom - top) * k;
    assert.ok(Math.abs(fit.left + left * k) < .1 && Math.abs(fit.top + bottom * k - PICTURE_FIT.foot) < .1, id); assert.ok(w <= PICTURE_FIT.width + .1 && h <= PICTURE_FIT.height + .1 && w * h <= PICTURE_FIT.area + 9 && w * h > PICTURE_FIT.area * .7, `${id}: ${w.toFixed(0)}x${h.toFixed(0)}`);
  }
  for (const [id, { src: file, width, height }] of Object.entries(PICTURES)) { assert.ok(existsSync(new URL('../public' + file, import.meta.url)), `${id}: ${file}`); assert.ok(width > 0 && height > 0); assert.ok(statSync(new URL('../public' + file, import.meta.url)).size < 26_000, `${id} nặng`); }
  // Hình mới thêm cho riêng các thẻ và bảng của Ví: đều đang được dùng.
  const used = new Set([...Object.values(PICTURES).map(p => p.src), ...(src('components/ledger-entry.tsx') + src('components/wallet-bento.tsx')).match(/\/wallet-cards\/[a-z0-9-]+\.webp/g)]); for (const name of readdirSync(new URL('../public/wallet-cards/', import.meta.url))) assert.ok(used.has('/wallet-cards/' + name), name);
});

test('Năm thẻ: đúng thứ tự, nút Ẩn số tiền che hết, chỗ nào cũng mở đúng nơi', () => {
  const wallet = src('components/wallet-workspace.tsx'), page = src('components/wallet-home-cards.tsx');
  assert.match(wallet, /<WalletHomeCards today=\{today\} hidden=\{privateAmounts\} amount=\{amount\} [^]*?\/>\n\s*<WalletHomeMore [^]*?\/>\n\s*<\/WalletBentoTop>\n\s*<\/>;/, 'năm thẻ, rồi ba thẻ cuối trang, không còn phần nào khác');
  const body = page.slice(page.indexOf('export function WalletHomeCards')), order = ['>Dự tính 7 ngày<', '<Due due=', '>Tết {tet.name}<', '<Ledger ledger=', '>Theo ghi chép<'].map(t => body.indexOf(t));
  assert.ok(order.every((at, i) => at > (order[i - 1] ?? 0)), String(order));
  // Mọi số tiền đi qua `amount`, hàm biết chế độ ẩn; số viết gọn tự che khi `hidden`.
  assert.doesNotMatch(page, /\bvnd\(|\bmoney\(|toLocaleString/);
  assert.match(page, /hidden \? '••••' : roundMoney\(n\)/); assert.match(page, /\{hidden \? '••' : priced\.length \?/); assert.match(page, /hidden \? 'số dư đang ẩn'/); assert.match(page, /!hidden && text\.length \+ Number\(income\) > 11 \? roundMoney\(value\) : text/); assert.match(page, /hidden \|\| fund\.target === null \? `Đạt \$\{fund\.progress\}% mục tiêu`/);
  assert.equal((page.match(/roundMoney\(/g) || []).length, 3, 'chỗ nào viết gọn cũng phải biết chế độ ẩn');
  // Các lối đi của những thẻ cũ vẫn còn đủ.
  for (const tool of ['cash', 'ledger', 'tet', 'fund', 'budget']) assert.ok(page.includes(`onOpen('${tool}')`), tool);
  assert.match(wallet, /if\(line\)\{edit\('line',line\);return;\}/); assert.match(wallet, /openDebtTab\(kind\)/); assert.match(wallet, /openRecurringTab\(kind==='trial'\?'sub':kind==='installment'\?'inst':kind==='recur'\?'auto':kind\)/);
  assert.match(wallet, /onEditBalance=\{\(\)=>edit\('balance'\)\} onAddDue=\{start=>edit\('expense',undefined,start\)\} onRecord=\{category=>record\('expense',category&&\{category\}\)\}/);
  // Chạm một ngày hay một ô gợi ý: biểu mẫu mở ra đã có sẵn ngày, tên khoản hoặc danh mục đó, vẫn phải bấm Lưu.
  assert.match(src('components/finance-workspace.tsx'), /kind,paid:false,\.\.\.start\}\)/); assert.match(wallet, /setEntry\(\{\.\.\.newEntry\(kind,today\),\.\.\.start\}\)/);
  // Hạn mức tuần, danh mục vượt mức, kỳ kết thúc giữa tuần, thiếu tiền sau tuần này: không báo gì bị mất so với thẻ cũ.
  for (const text of ['Tuần này còn chi được', 'Tuần này đã vượt', 'danh mục vượt hạn mức', 'khoản chi thiếu số tiền', 'Chỉ tính tới hết kỳ', 'Sau đó thiếu', 'khoản cần dành chưa có số tiền']) assert.ok(page.includes(text), text);
  // Dự tính chỉ gồm Dòng tiền; hóa đơn, định kỳ, nợ có trong Sắp đến hạn thì phải nói rõ là chưa tính.
  assert.match(page, /Chưa tính \{outside\} khoản hóa đơn, định kỳ, nợ/); assert.match(wallet, /const outside=recurring\.length;/);
  // Bảy ngày: từng ngày là nút có tên đầy đủ, câu bên trên được đọc lại khi đổi ngày; hình chỉ để nhìn nên trình đọc màn hình bỏ qua.
  assert.match(page, /<button type="button" key=\{d\.day\} aria-pressed=\{d\.day === picked\}/); assert.match(page, /aria-label=\{`\$\{dayName\(d\.day\)\}: /); assert.match(page, /className="wh-say" aria-live="polite"/); assert.match(page, /alt="" aria-hidden="true"/);
  // Safari chỉ tải hình `lazy` khi nó đã hiện trong khung cuộn nên ô sẽ trống một nhịp: hình thẻ dưới tải ngay, chỉ nhường phần trên trước.
  assert.doesNotMatch(page, /loading=/); assert.match(page, /fetchPriority=\{later \? 'low' : undefined\}/);
  // Ví trống hay mới ghi vài khoản vẫn giữ nguyên khung của mẫu: đủ bảy ngày, đủ ba ô khoản, đủ bốn ô danh mục. Không có khung rút gọn riêng.
  assert.doesNotMatch(page, /wh-empty|wh-ask|wh-start|wh-cta/); assert.match(page, /spare = rows\.length && !last \? 0 : ROW - last/); assert.match(page, /slice\(0, TOP - top\.length\)/); assert.match(wallet, /const plan=weekForecast\(s\.budget\.balance\?\?0,[^]*?forecast=s\.budget\.balance===null\?null:plan;/); assert.match(wallet, /plan=\{plan\} known=\{forecast!==null\}/);
  // Ô chưa có số liệu là lời mời nhập, không phải số giả: chưa nhập số dư thì chỗ của con số là nút nhập, kể cả với trình đọc màn hình.
  for (const text of ['Nhập số tiền<Plus', "['Chọn', 'ngày']", '>Thêm</span>', 'data-tone="idea"><Pic id={idea.picture} /><b>Thêm</b>', '>Ghi chi</b>', "'Chưa ghi'", "'chưa nhập số dư'", 'Chưa đặt mục tiêu', 'Chưa chọn ngày cuối kỳ']) assert.ok(page.includes(text), text);
  // Góc phải thẻ Sắp đến hạn luôn có nút thêm khoản mới, biểu mẫu mở ra còn trống; hơn ba khoản thì nút đứng cạnh “Xem cả”, thu về dấu cộng (chủ app yêu cầu ngày 25/12/2026).
  assert.match(page, /<button type="button" className="wh-new" data-round=\{long \|\| undefined\} aria-label="Thêm khoản mới" onClick=\{\(\) => onAddDue\(\)\}><Plus size=\{16\} aria-hidden="true" \/>\{!long && 'Thêm mới'\}<\/button><\/div>/); assert.match(page, /long = due\.length > ROW;/); assert.match(page, /\{long && <button type="button" className="wh-more"/);
  // Không ngày nào trong bảy ngày để trống: có khoản thì hình và số, chưa có thì hình và chữ “Thêm” (chủ app yêu cầu ngày 25/12/2026).
  assert.doesNotMatch(page, /data-tone="(?:none|add)"|\? 'none'/); assert.match(page, /if \(!d\.lines\.length\) \{\n\s*const idea = ideas\.get\(d\.day\)!;/); assert.match(page, /onAddDue\(\{ day: d\.day, title: idea\.title \}\)/);
  assert.match(page, /\{known \? <strong/); assert.match(page, /watch = known \? plan\.watch : null/); assert.match(page, /short = known && shown\.value < 0/); assert.match(page, /ledger\.count \? amount\(ledger\.spent\) : 'Chưa ghi'/);
  // Thẻ Tết ghi rõ năm và không dán nhãn (chủ app chọn ngày 25/12/2026); mùng 1 năm sau thì tên và năm cùng đổi.
  assert.match(page, /tet: info\?\.season \? \{ name: `\$\{info\.name\} \$\{info\.lunarYear\}`/); const tet = tetInfo(TODAY); assert.equal(`Tết ${tet.name} ${tet.lunarYear}`, 'Tết Đinh Mùi 2027'); assert.equal(tetInfo('2027-12-01').lunarYear, 2028);
  assert.equal((page.match(/<Ticket /g) || []).length, 1, 'chỉ ô của Sắp đến hạn có nhãn'); assert.match(page, /<Pic id="tet" className="wh-gift" later \/>\n\s*<\/section>/);
  // Danh mục nào cũng có màu riêng.
  const tones = page.match(/const CATEGORY_TONES[^=]*= \{([^}]*)\}/)[1]; const list = [...tones.matchAll(/'([^']+)': '([a-z]+)'/g)]; assert.deepEqual(list.map(m => m[1]).sort(), [...EXPENSE_CATEGORIES].sort()); assert.equal(new Set(list.map(m => m[2])).size, list.length, 'không hai danh mục nào trùng màu');
});

test('Năm thẻ: chữ đủ to, đủ tương phản cả sáng lẫn tối, cùng cỡ trên Chrome và Safari khi phóng chữ', () => {
  const css = src('app/wallet-home-cards.css'), code = css.replace(/\/\*[^]*?\*\//g, '');
  for (const file of ['app/layout.tsx', 'web-pages/app-styles.ts']) assert.match(src(file), /wallet-bento\.css";\n\s*import "(\.\/|\.\.\/app\/)wallet-home-cards\.css";/, file);
  assert.match(css, /\.wallet-genz\.bento \.wh-card \{ border: 1px solid var\(--wb-frame-line\); box-shadow: var\(--wb-frame-shadow\); \}/, 'cùng khung với thẻ số dư');
  // Safari không phóng @container, vw và px trong gradient theo zoom của cỡ chữ lớn.
  assert.doesNotMatch(code, /@container|\d(?:vw|cqw)\b|gradient\([^)]*px/);
  // Thang co theo bề ngang: khoảng nào cũng lấy cạnh hẹp nhất, nên thẻ không bao giờ tràn.
  const widths = [...code.matchAll(/@media \(max-width: (\d+)px\) \{ \.wallet-genz\.bento \.wh \{ --w: ([.\d]+)px; \} \}/g)].map(m => [Number(m[1]), Number(m[2])]);
  assert.deepEqual(widths.map(w => w[0]), [411, 401, 389, 374, 359, 343]);
  const floors = [402, 390, 375, 360, 344, 320]; widths.forEach(([, w], i) => assert.ok(w <= floors[i] / 412 + .0008 && w > floors[i] / 412 - .004, `${floors[i]}px: ${w}`));
  for (const width of [320, 344, 360, 375, 384, 390, 393, 402, 411]) { const [, w] = widths.filter(([max]) => width <= max).at(-1); assert.ok(w <= width / 412 + .0008, `${width}: ${w}`); }
  // Safari trên iPhone mặc định xếp nội dung nút lên mép trên; không đưa về thì chữ trong ô bị dính mép trên (ảnh chủ app gửi 25/12/2026).
  assert.match(css, /\.wh button \{ align-items: normal; /);
  // Vùng chạm phủ cả thẻ: nút không được co lại khi nhấn, nếu không vùng phủ thu về bằng cái nút và chạm hụt.
  assert.match(css, /\.wh \.wh-cover:active \{ transform: none; \}/); assert.match(css, /button\.wh-cat \{ position: relative; z-index: 1; \}/, 'ô ghi nhanh nằm trên vùng chạm chung của thẻ');
  // Nút thêm cùng kiểu với “Dành riêng” ở thẻ số dư, vùng chạm từ 44 điểm; chỗ hẹp thì “Xem cả 6 khoản” rút còn “Xem cả 6”.
  assert.match(css, /\.wh-new \{[^}]*height: 34px;[^}]*background: var\(--bt-surface-2\);/); assert.match(css, /\.wh-new::after \{ content: ""; position: absolute; inset: -5px -5px -5px -4px; \}/); assert.match(css, /html\[data-text-size="xlarge"\] \.wallet-genz\.bento \.wh-more i \{ display: none; \}/);
  // Sắp đến hạn: ba ô một hàng, mọi ô cùng hình dáng. Chữ lớn trên máy hẹp thì hai ô một hàng: ô lẻ cuối nằm ngang cho kín hàng, còn ô mời thêm bị lẻ thì ẩn.
  assert.match(css, /\.wh-tickets \{ display: grid; grid-template-columns: repeat\(3, minmax\(0, 1fr\)\);/);
  for (const [width, size] of [[401, 'xlarge'], [343, 'large']]) { const at = css.indexOf(`@media (max-width: ${width}px) {\n  html[data-text-size="${size}"]`), block = css.slice(at, css.indexOf('\n}', at)); assert.ok(at > 0, size); assert.match(block, /\.wh-tickets \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\); \}/); assert.match(block, /li:nth-child\(odd\):last-child \{ grid-column: 1 \/ -1; --g: auto \/ auto minmax\(0, 1fr\);/); assert.match(block, /li\[data-idea\]:nth-child\(odd\):last-child \{ display: none; \}/); }
  // Hình ở phía trên bên trái, nhãn ở phía dưới bên phải và chỉ hơi chồng lên góc phải dưới của hình; nhãn không nhỏ đi vì thế (mẫu 151).
  const page = src('components/wallet-home-cards.tsx'); assert.match(page, /<span className="wh-art"><Pic id=\{picture\} style=\{fitStyle\(picture\)\} \/><Ticket lines=\{ticket\} tone=\{due\} \/><\/span>/); assert.match(page, /line\.length > 7 \? 168 : \/m\/i\.test\(line\) \? 156 : 144/);
  const [, foot, lift, size] = css.match(/\.wh-ticket \{ position: absolute; right: -3px; top: calc\(var\(--a\) \* (\d+) - (\d+)px[^}]*? height: calc\(([.\d]+)px - var\(--step\) \* 3\.9px\);/).map(Number), over = foot - (foot - lift + 14.5 * size / 112);
  assert.equal(foot, PICTURE_FIT.foot); assert.equal(size, 57.5, 'cỡ nhãn giữ nguyên'); assert.ok(over >= 8 && over <= 13, `nhãn chồng lên chân hình ${over.toFixed(1)}px`);
  assert.match(css, /\.wh-art \{ --a: var\(--u\); --edge: calc\(100% \+ 6px - var\(--step\) \* 1\.5px\); position: relative; width: var\(--edge\);/, 'nhãn gắn ở mép phải ô như bản vẽ');
  // Cỡ chữ: mỗi bậc nhỏ lại một chút, bậc hẹp nhất vẫn từ 10,5px.
  const steps = [...code.matchAll(/calc\(([.\d]+)rem - var\(--step\) \* ([.\d]+)rem\)/g)]; assert.ok(steps.length > 12);
  for (const [text, base, step] of steps) assert.ok((base - 2 * step) * 16 >= 9.99, text);
  for (const [text, least] of code.matchAll(/max\(([.\d]+)rem, calc\(var\(--u\)/g)) assert.ok(least * 16 >= 10.5, text);
  for (const [, size, unit] of code.matchAll(/font-size: ([.\d]+)(rem|px)/g)) assert.ok(unit === 'rem' && Number(size) * 16 >= 11.5, size + unit);
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\) \{\n\s*:where\(html:not\(\[data-reduce-motion="true"\]\)\)/);
  const read = text => Object.fromEntries([...text.matchAll(/(--wh-[a-z0-9-]+): (#[0-9A-Fa-f]{6})/g)].map(m => [m[1], m[2]]));
  const [light, dark] = [code.slice(0, code.indexOf('[data-theme="dark"]')), code.slice(code.indexOf('[data-theme="dark"]'))].map(read);
  assert.deepEqual(Object.keys(light).filter(k => !dark[k]), [], 'màu nào cũng có bản cho nền tối');
  const lum = hex => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  for (const [name, v] of [['sáng', light], ['tối', dark]]) {
    const at = (ink, paper, min) => assert.ok(ratio(v[ink], v[paper]) >= min, `${name}: ${ink} trên ${paper} = ${ratio(v[ink], v[paper]).toFixed(2)}, cần ${min}`);
    at('--wh-ink', '--wh-paper', 7); at('--wh-soft', '--wh-paper', 4.5); at('--wh-red', '--wh-paper', 4.5); at('--wh-paper', '--wh-ink', 7);
    // Thẻ xanh, thẻ đỏ: số lớn từ 3, chữ thường từ 4.5.
    at('--wh-on-blue', '--wh-blue', 4.5); at('--wh-on-blue-soft', '--wh-blue', 4.5); at('--wh-yellow', '--wh-blue', 3); at('--wh-on-blue-red', '--wh-blue', 3); at('--wh-tag-ink', '--wh-yellow', 7);
    // Dự tính 7 ngày (chủ app yêu cầu đổi màu ngày 1/1/2027): nền tím nhạt cùng màu với thẻ Sổ tay tiền nhỏ, số lớn màu xanh, ngày chưa có khoản nhạt hơn thẻ một chút.
    assert.equal(v['--wh-week-num'], name === 'sáng' ? '#1F47C4' : '#B4CCFF', 'số tiền lớn màu xanh, theo ảnh chủ app khoanh');
    at('--wh-week-ink', '--wh-week', 7); at('--wh-week-num', '--wh-week', 4.5); at('--wh-week-soft', '--wh-week', 4.5); at('--wh-week-red', '--wh-week', 4.5); for (const ink of ['--wh-week-soft', '--wh-week-ink']) at(ink, '--wh-week-idea', 4.5);
    at('--wh-on-tet', '--wh-tet', 4.5); at('--wh-tet-big', '--wh-tet', 3);
    for (const slot of ['', '-late', '-in']) at(`--wh-slot${slot}-ink`, `--wh-slot${slot}`, 4.5);
    for (const due of ['late', 'violet', 'yellow', 'sky', 'peach', 'mint']) at('--wh-ink', `--wh-due-${due}`, 7); at('--wh-in', '--wh-due-mint', 4.5); for (const due of ['late', 'violet', 'yellow', 'sky', 'peach']) at('--wh-link', `--wh-due-${due}`, 4.5);
    for (const tone of ['yellow', 'peach', 'sky', 'violet', 'mint', 'pink', 'aqua', 'lime', 'gray']) { at(`--wh-t-${tone}`, `--wh-c-${tone}`, 4.5); at('--wh-red', `--wh-c-${tone}`, 4.5); }
  }
  const more = src('app/wallet-home-more.css').replace(/\/\*[^]*?\*\//g, ''), cut = more.indexOf('[data-theme="dark"]'); for (const [v, part] of [[light, more.slice(0, cut)], [dark, more.slice(cut)]]) for (const [week, lilac] of [['--wh-week', '--wh-lilac'], ['--wh-week-line', '--wh-lilac-line'], ['--wh-week-ink', '--wh-lilac-ink']]) assert.equal(v[week], read(part)[lilac], `${week} cùng màu với thẻ Sổ tay`);
  assert.doesNotMatch(code.slice(code.indexOf('.wh .wh-week {'), code.indexOf('.wh-head {')), /var\(--wh-(?:on-)?blue/, 'thẻ Dự tính 7 ngày không còn dùng màu xanh của đầu trang con');
  // Nhãn dán: chữ trắng trên đỏ và xanh, chữ đen trên vàng.
  for (const [ink, paper] of [['#FFFFFF', '#D2362A'], ['#FFFFFF', '#345BDD'], ['#202227', '#FFD51E']]) { assert.ok(code.includes(paper), paper); assert.ok(ratio(ink, paper) >= 4.5, paper); }
});
