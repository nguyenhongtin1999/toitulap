import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { balanceSeries, dayMonth, dayName, weekForecast, weekdayShort } from '../lib/wallet-widget.ts';
import { walletDueList, walletDueTotals } from '../lib/wallet-due.ts';
import { sameDaysLastMonth } from '../lib/ledger.ts';
import { dueSoon } from '../lib/commitments.ts';

const src = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const TODAY = '2026-12-23';
const line = (id, day, amount, title = id) => ({ id, title, day, amount });
// Dự tính của Ví cộng dồn đúng thứ tự ngày, bỏ qua khoản chưa có số tiền.
const project = (balance, lines) => { let total = balance; return lines.filter(l => l.amount !== null).sort((a, b) => a.day.localeCompare(b.day)).map(l => ({ day: l.day, balance: total += l.amount })); };

test('Dự tính 7 ngày tới: mỗi ngày đúng số dư và đúng những khoản làm nó thay đổi', () => {
  const lines = [line('nuoc', '2026-12-21', -120_000), line('mang', '2026-12-25', -220_000), line('ve', '2026-12-26', -850_000), line('qua', '2026-12-27', null), line('luong', '2026-12-28', 9_500_000), line('nha', '2026-12-30', -3_200_000), line('xa', '2027-01-03', -1_000_000)];
  const f = weekForecast(12_500_000, project(12_500_000, lines), lines, TODAY);
  assert.deepEqual(f.days.map(d => d.day.slice(5)), ['12-24', '12-25', '12-26', '12-27', '12-28', '12-29', '12-30']);
  assert.deepEqual(f.days.map(d => d.value), [12_380_000, 12_160_000, 11_310_000, 11_310_000, 20_810_000, 20_810_000, 17_610_000]);
  assert.equal(f.last, 17_610_000); assert.equal(f.diff, 5_110_000);
  // Khoản quá hạn vẫn được trừ ngay, nên phải thấy ở ngày đầu; khoản ngoài 7 ngày không lọt vào.
  assert.deepEqual(f.days.map(d => d.lines.map(l => l.id)), [['nuoc'], ['mang'], ['ve'], ['qua'], ['luong'], [], ['nha']]);
  f.days.forEach((d, i) => assert.equal(d.lines.reduce((n, l) => n + (l.amount ?? 0), 0), d.value - (i ? f.days[i - 1].value : 12_500_000), d.day));
  // Cột đo từ mốc 0: cao thấp đúng tỉ lệ số tiền.
  assert.equal(f.zero, 1); f.days.forEach(d => assert.ok(Math.abs(d.size - d.value / 20_810_000) < 1e-9));
  assert.deepEqual(f.lowest, { day: '2026-12-26', value: 11_310_000 }); assert.deepEqual(f.days.map(d => d.low), [false, false, true, false, false, false, false]);
  assert.equal(f.pick, 2, 'mở sẵn ngày thấp nhất');
});

test('Dự tính 7 ngày tới: thiếu tiền, không có lịch và khoản hôm nay', () => {
  const lines = [line('mang', '2026-12-25', -220_000), line('nha', '2026-12-28', -3_200_000)];
  const short = weekForecast(2_000_000, project(2_000_000, lines), lines, TODAY);
  assert.deepEqual(short.days.map(d => d.value < 0), [false, false, false, false, true, true, true]);
  assert.ok(short.zero > 0 && short.zero < 1, 'mốc 0 nằm giữa khung, ngày âm mọc xuống'); assert.equal(short.pick, 4, 'mở sẵn ngày đầu tiên bị thiếu');
  assert.ok(Math.abs(short.zero - 2_000_000 / 3_420_000) < 1e-9);
  // Không có lịch: không bày ngày thấp nhất, số dư giữ nguyên.
  const flat = weekForecast(5_000_000, [], [], TODAY);
  assert.equal(flat.moves, false); assert.equal(flat.lowest, null); assert.equal(flat.last, 5_000_000); assert.equal(flat.pick, 6);
  // Chỉ có khoản chưa nhập số tiền: số dư chưa đổi nhưng vẫn mở đúng ngày có khoản đó.
  const blank = weekForecast(5_000_000, [], [line('qua', '2026-12-26', null)], TODAY); assert.equal(blank.moves, false); assert.equal(blank.pick, 2);
  const now = weekForecast(5_000_000, [{ day: TODAY, balance: 4_500_000 }], [line('nay', TODAY, -500_000)], TODAY); assert.equal(now.days[0].value, 4_500_000); assert.equal(now.days[0].lines[0].id, 'nay');
  // Số dư bằng 0 không làm hỏng tỉ lệ cột.
  assert.ok(weekForecast(0, [], [], TODAY).days.every(d => d.size === 0));
  assert.equal(balanceSeries(0, [], TODAY, 7).percent, null);
});

test('Tên thứ trong lịch đúng cách gọi của người Việt', () => {
  assert.deepEqual(['2026-12-24', '2026-12-26', '2026-12-27', '2026-12-28'].map(weekdayShort), ['T5', 'T7', 'CN', 'T2']);
  assert.equal(dayName('2026-12-27'), 'Chủ Nhật 27/12'); assert.equal(dayName('2027-01-05'), 'Thứ Ba 5/1'); assert.equal(dayMonth('2027-02-06'), '6/2');
});

test('Sắp đến hạn: gộp Dòng tiền với hóa đơn, đăng ký, nợ thành một danh sách theo ngày', () => {
  const scheduled = [{ id: 'l1', title: 'Tiền nước', day: '2026-12-21', kind: 'expense', amount: 120_000 }, { id: 'l2', title: 'Thưởng', day: TODAY, kind: 'income', amount: 2_000_000 }, { id: 'l3', title: '', day: '2026-12-27', kind: 'expense', amount: null }, { id: 'l4', title: 'Lương', day: '2026-12-22', kind: 'income', amount: 9_500_000 }];
  const items = [
    { id: 'b0000000000001', kind: 'bill', day: null, data: { name: 'Tiền điện', amount: 480_000, dueDay: 24, category: 'Hóa đơn', note: '', payeeName: '', payeeBank: '', payeeAccount: '', payeeContent: '' } },
    { id: 'd0000000000001', kind: 'debt', day: null, data: { title: 'Cho Minh mượn', kind: 'lent', counterparty: 'Minh', total: 500_000, dueDate: '2026-12-24', rate: null, note: '', payments: [] } },
    { id: 's0000000000001', kind: 'sub', day: null, data: { name: 'Nhạc', kind: 'service', amount: 59_000, cycle: 'monthly', nextRenewal: '2027-01-20', category: 'Giải trí', note: '', status: 'active', trialEnd: null, registrar: '', autoRenew: true } },
  ];
  const rows = walletDueList(scheduled, dueSoon(items, TODAY, 7), TODAY);
  assert.deepEqual(rows.map(r => r.title), ['Tiền nước', 'Lương', 'Thưởng', 'Minh hẹn trả', 'Tiền điện', 'Khoản chưa đặt tên']);
  assert.deepEqual(rows.map(r => r.label), ['Quá hạn 2 ngày', 'Trễ 1 ngày', 'Dự kiến hôm nay', 'Dự kiến ngày mai', 'Hạn ngày mai', 'Còn 4 ngày']);
  assert.deepEqual(rows.map(r => r.income), [false, true, true, true, false, false]);
  // Mỗi dòng nhớ nơi đã ghi để mở đúng chỗ.
  assert.deepEqual(rows.map(r => r.line ?? r.item.tool), ['l1', 'l4', 'l2', 'debt', 'recurring', 'l3']);
  assert.equal(new Set(rows.map(r => r.key)).size, rows.length);
  // Khoản chưa có số tiền đếm riêng, không coi là 0.
  assert.deepEqual(walletDueTotals(rows), { out: 600_000, in: 12_000_000, unknown: 1 });
  assert.deepEqual(walletDueList([], [], TODAY), []);
});

test('Sổ chi tiêu so với đúng khoảng ngày đó của tháng trước', () => {
  const spend = (day, amount) => ({ id: 'x' + day + amount, kind: 'expense', day, data: { amount, category: 'Khác', note: '', method: null, emotion: null } });
  const items = [spend('2026-12-01', 300_000), spend('2026-12-23', 200_000), spend('2026-11-05', 700_000), spend('2026-11-23', 50_000), spend('2026-11-24', 9_000_000), { id: 'i1', kind: 'income', day: '2026-11-02', data: { amount: 1, source: 'Khác', note: '' } }];
  assert.deepEqual(sameDaysLastMonth(items, TODAY), { month: '2026-11', spent: 750_000, diff: -250_000 });
  assert.equal(sameDaysLastMonth([spend('2026-12-01', 1)], TODAY), null, 'tháng trước chưa ghi gì thì không so');
  // Ngày 31/3 so với trọn tháng 2, tháng 1 so với tháng 12 năm trước.
  assert.equal(sameDaysLastMonth([spend('2027-02-28', 100), spend('2027-03-31', 40)], '2027-03-31').diff, -60);
  assert.equal(sameDaysLastMonth([spend('2026-12-10', 100)], '2027-01-12').month, '2026-12');
});

test('Trang chủ Ví: năm phần đúng thứ tự, nút Ẩn số tiền che hết, dòng nào cũng mở đúng chỗ', () => {
  const wallet = src('components/wallet-workspace.tsx'), cards = src('components/wallet-home-cards.tsx'), ledger = src('components/ledger-workspace.tsx'), tet = src('components/money-long.tsx');
  assert.match(wallet, /<WeekCard [^\n]*\n\s*<DueCard [^\n]*\n\s*<TetHomeCard onOpen=\{\(\)=>open\('tet'\)\}\/>\n\s*<LedgerHomeCard amount=\{amount\} onOpen=\{\(\)=>open\('ledger'\)\} onRecord=\{\(\)=>record\('expense'\)\}\/>\n\s*<\/WalletBentoTop>\n\s*<WalletGenZTools onNavigate=\{open\}\/>\n\s*<RecordsCard rows=\{records\}\/>/);
  assert.doesNotMatch(wallet, /DueSoonCard|WalletStackWidget|forecastBars/);
  // Mọi số tiền đi qua `amount`, hàm biết chế độ ẩn; thẻ Sổ chi tiêu không tự định dạng tiền.
  const home = ledger.slice(ledger.indexOf('export function LedgerHomeCard'), ledger.indexOf('// Biểu mẫu ghi khoản nằm ở Ví'));
  assert.ok(home.includes('amount(s.spent)') && !/vnd\(/.test(home)); assert.doesNotMatch(cards, /\bvnd\(|\bmoney\(|toLocaleString/);
  for (const id of ['budget', 'fund', 'small']) assert.match(wallet, new RegExp(`\\{id:'${id}',[^\\n]*onOpen:\\(\\)=>open\\('${id}'\\)`), id);
  assert.match(wallet, /if\(line\)\{edit\('line',line\);return;\}/); assert.match(wallet, /openDebtTab\(kind\)/); assert.match(wallet, /openRecurringTab\(kind==='trial'\?'sub':kind==='installment'\?'inst':kind\)/);
  // Dự tính chỉ gồm Dòng tiền; hóa đơn, định kỳ, nợ tới hạn trong tuần có trong Sắp đến hạn thì phải nói rõ là chưa tính.
  assert.match(wallet, /outside=recurring\.length\?\{count:recurring\.length,places:/); assert.match(cards, /Chưa tính \$\{outside\.count\} khoản ghi ở \$\{outside\.places\}/);
  // Lịch 7 ngày: từng ngày là nút có tên đầy đủ, phần chi tiết được đọc lại khi đổi ngày.
  assert.match(cards, /className="wh-day" aria-pressed=\{i === index\}/); assert.match(cards, /aria-label=\{`\$\{dayName\(d\.day\)\}: /); assert.match(cards, /className="wh-day-detail"[^>]*aria-live="polite"/);
  for (const title of ['Dự tính 7 ngày tới', 'Sắp đến hạn', 'Theo ghi chép của bạn']) assert.ok(cards.includes(`>${title}</h3>`), title);
  assert.match(ledger, />Sổ chi tiêu tháng \{month\}<\/h3>/);
  // Thẻ Tết dùng đúng danh sách việc người dùng tích trong Trung tâm Tết.
  assert.match(tet, /checklistOf\(money\.items, tetPrepId\(tet\.lunarYear\)\)/); assert.match(tet, /className="wh-tet" onClick=\{onOpen\}/);
});

test('Trang chủ Ví: chữ đủ to, đủ tương phản ở cả giao diện sáng và tối', () => {
  const css = src('app/wallet-home.css'), tokens = src('app/bento.css');
  for (const file of ['app/layout.tsx', 'web-pages/app-styles.ts']) assert.match(src(file), /wallet-bento\.css";\n\s*import "(\.\/|\.\.\/app\/)wallet-home\.css";/, file);
  assert.match(css, /:is\(\.wh-card, \.wh-tet\) \{ border: 1px solid var\(--wb-frame-line\); box-shadow: var\(--wb-frame-shadow\); \}/);
  // Safari không quy đổi @container và px trong gradient theo zoom của cỡ chữ lớn.
  assert.doesNotMatch(css.replace(/\/\*[^]*?\*\//g, ''), /@container|gradient\([^)]*px/);
  for (const [, size, unit] of css.matchAll(/font-size: ([\d.]+)(rem|px)/g)) assert.ok(unit === 'rem' && Number(size) >= 0.6875, size + unit);
  assert.equal((css.match(/font-size: \.6875rem/g) || []).length, 1, 'chỉ chữ thứ trên tờ lịch nhỏ dùng cỡ 11px');
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\)/);
  const read = (text, dark) => { const at = dark ? text.indexOf('[data-theme="dark"]') : 0, end = dark ? text.length : text.indexOf('[data-theme="dark"]'); const map = {}; for (const [, k, v] of text.slice(at, end).matchAll(/(--[a-z0-9-]+): (#[0-9A-Fa-f]{6})/g)) map[k] ??= v; return map; };
  const lum = hex => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  for (const dark of [false, true]) {
    const light = { ...read(tokens, false), ...read(css, false) }, v = dark ? { ...light, ...read(tokens, true), ...read(css, true) } : light, at = (a, b, min) => assert.ok(ratio(v[a] ?? a, v[b] ?? b) >= min, `${dark ? 'tối' : 'sáng'}: ${a} trên ${b} = ${ratio(v[a] ?? a, v[b] ?? b).toFixed(2)}, cần ${min}`);
    for (const paper of ['--bt-surface', '--wh-tab', '--bt-surface-2']) { at('--bt-ink', paper, 7); at('--bt-muted', paper, 4.5); at('--wh-in', paper, 4.5); }
    at('--bt-danger', '--bt-surface', 4.5); at('--bt-danger', '--wh-neg-soft', 4.5); at('--bt-ink', '--wh-neg-soft', 7); at('--bt-muted', '--wh-neg-soft', 4.5);
    for (const fill of ['--wh-bar', '--wh-neg']) at(fill, '--bt-surface', 3);
    at('#FFF7E6', '--wh-tet', 7); at('--wh-gold', '--wh-tet', 4.5); at('#5C1008', '--wh-gold', 7);
    for (const sheet of ['--wh-sheet-later', '--wh-sheet-late', '--wh-sheet-in']) at('#FFFFFF', sheet, 4.5); at('--wh-sheet-soon-ink', '--wh-sheet-soon', 7);
  }
});
