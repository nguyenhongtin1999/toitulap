import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { balanceSeries, chipName, compactMoney, dayMonth, dayName, dayPhrase, longDate, weekForecast, weekdayShort } from '../lib/wallet-widget.ts';
import { walletDueList } from '../lib/wallet-due.ts';
import { dueSoon } from '../lib/commitments.ts';

const src = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const TODAY = '2026-12-23';
const line = (id, day, amount, title = id) => ({ id, title, day, amount });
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

test('Chữ trên trang vở: thứ, ngày, tên ngắn và số viết gọn đúng cách người Việt đọc', () => {
  assert.deepEqual(['2026-12-24', '2026-12-26', '2026-12-27', '2026-12-28'].map(weekdayShort), ['T5', 'T7', 'CN', 'T2']);
  assert.equal(dayName('2026-12-27'), 'Chủ Nhật 27/12'); assert.equal(dayMonth('2027-02-06'), '6/2'); assert.equal(longDate(TODAY), 'Thứ Tư, ngày 23 tháng 12');
  // Ngày thứ bảy cùng thứ với hôm nay: phải nói “tới” để không lẫn với hôm nay.
  assert.deepEqual(['2026-12-24', '2026-12-26', '2026-12-30'].map(d => dayPhrase(d, TODAY)), ['Ngày mai', 'Thứ Bảy', 'Thứ Tư tới']);
  assert.deepEqual([0, 500, 120_000, 999_499, 999_500, 3_200_000, 12_380_000, 99_960_000, 187_500_000, 1_250_000_000].map(n => compactMoney(n).join('')), ['0', '500đ', '120K', '999K', '1tr', '3,2tr', '12,4tr', '100tr', '188tr', '1,3tỷ']);
  assert.deepEqual(compactMoney(-1_420_000), ['1,4', 'tr'], 'dấu trừ do nơi gọi tự viết');
  assert.deepEqual(['Tiền nước', 'Tiền nhà tháng 1', 'Lương tháng 12/2026', 'Vé xe về quê', 'tiền', ''].map(chipName), ['Nước', 'Nhà', 'Lương', 'Vé xe về quê', 'Tiền', 'Khoản']);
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
  assert.deepEqual(rows.map(r => r.label), ['trễ 2 ngày', 'trễ 1 ngày', 'hôm nay', 'ngày mai', 'ngày mai', 'còn 4 ngày']);
  assert.deepEqual(rows.map(r => r.late), [true, true, false, false, false, false]);
  assert.deepEqual(rows.map(r => r.income), [false, true, true, true, false, false]);
  // Mỗi dòng nhớ nơi đã ghi để mở đúng chỗ; khoản chưa có số tiền giữ nguyên là chưa có, không thành 0.
  assert.deepEqual(rows.map(r => r.line ?? r.item.tool), ['l1', 'l4', 'l2', 'debt', 'recurring', 'l3']); assert.equal(rows[5].amount, null);
  assert.equal(new Set(rows.map(r => r.key)).size, rows.length);
  assert.deepEqual(walletDueList([], [], TODAY), []);
});

test('Trang vở: năm phần đúng thứ tự, nút Ẩn số tiền che hết, dòng nào cũng mở đúng chỗ', () => {
  const wallet = src('components/wallet-workspace.tsx'), page = src('components/wallet-notebook.tsx');
  assert.match(wallet, /<WalletNotebook today=\{today\} hidden=\{privateAmounts\} amount=\{amount\} [^]*?\/>\n\s*<\/WalletBentoTop>\n\s*<WalletGenZTools onNavigate=\{open\}\/>\n\s*<div className="wallet-os-mini-widgets">/);
  const order = ['>Dự tính 7 ngày</Title>', '>Sắp đến hạn</Title>', '>Tết {tet.name}</Title>', '>Sổ chi tiêu tháng {ledger.month}</Title>', '>Theo ghi chép</Title>'].map(t => page.indexOf(t));
  assert.ok(order.every((at, i) => at > (order[i - 1] ?? 0)), String(order));
  // Mọi số tiền đi qua `amount`, hàm biết chế độ ẩn; số viết gọn trong bảng tự che khi `hidden`.
  assert.doesNotMatch(page, /\bvnd\(|\bmoney\(|toLocaleString/);
  assert.match(page, /\{hidden \? '••' : known\.length \?/); assert.match(page, /\{hidden \? '•••' : <>/); assert.match(page, /hidden \? 'số dư đang ẩn'/);
  // Các lối đi của những thẻ cũ vẫn còn đủ.
  for (const tool of ['cash', 'ledger', 'tet', 'small', 'fund', 'budget']) assert.ok(page.includes(`onOpen('${tool}')`), tool);
  assert.match(wallet, /if\(line\)\{edit\('line',line\);return;\}/); assert.match(wallet, /openDebtTab\(kind\)/); assert.match(wallet, /openRecurringTab\(kind==='trial'\?'sub':kind==='installment'\?'inst':kind\)/);
  assert.match(wallet, /onEditBalance=\{\(\)=>edit\('balance'\)\} onAddDue=\{\(\)=>edit\('expense'\)\} onRecord=\{\(\)=>record\('expense'\)\}/);
  // Hạn mức tuần, danh mục vượt mức, kỳ kết thúc giữa tuần, thiếu tiền sau tuần này: không báo gì bị mất so với thẻ cũ.
  for (const text of ['Tuần này còn chi được', 'Tuần này đã vượt', 'danh mục vượt hạn mức', 'Chỉ tính tới hết kỳ', 'Sau đó thiếu', 'khoản cần dành chưa có số tiền']) assert.ok(page.includes(text), text);
  // Dự tính chỉ gồm Dòng tiền; hóa đơn, định kỳ, nợ có trong Sắp đến hạn thì phải nói rõ là chưa tính.
  assert.match(page, /Chưa tính \{outside\} khoản hóa đơn, định kỳ, nợ/); assert.match(wallet, /outside=forecast\?recurring\.length:0/);
  // Hàng số dưới bảng không ghi đơn vị, nên phải có câu giải thích ngay dưới.
  assert.match(page, /Tiền còn mỗi ngày\{forecast\.days\.some\(d => compactMoney\(d\.value\)\[1\] === 'tr'\) && ', tính bằng triệu'\}/);
  // Bảng bảy ngày: từng ngày là nút có tên đầy đủ, câu bên trên được đọc lại khi đổi ngày.
  assert.match(page, /<button type="button" key=\{d\.day\} aria-pressed=\{d\.day === shown\.day\}/); assert.match(page, /aria-label=\{`\$\{dayName\(d\.day\)\}: /); assert.match(page, /className="wn-say" aria-live="polite"/);
  // Chưa có dữ liệu thì chỉ đúng việc cần làm.
  for (const text of ['Nhập số tiền hiện có để xem dự tính', 'Chưa có khoản nào', 'Ghi khoản sắp chi', 'Chưa ghi khoản nào']) assert.ok(page.includes(text), text);
});

test('Trang vở: chữ đủ to, đủ tương phản, dòng kẻ không trôi khi phóng chữ', () => {
  const css = src('app/wallet-notebook.css'), code = css.replace(/\/\*[^]*?\*\//g, '');
  for (const file of ['app/layout.tsx', 'web-pages/app-styles.ts']) assert.match(src(file), /wallet-bento\.css";\n\s*import "(\.\/|\.\.\/app\/)wallet-notebook\.css";/, file);
  assert.match(css, /\.wallet-genz\.bento \.wn \{ border: 1px solid var\(--wb-frame-line\); box-shadow: var\(--wb-frame-shadow\); \}/, 'cùng khung với thẻ số dư');
  // Safari không quy đổi @container và px trong gradient theo zoom của cỡ chữ lớn, lại làm tròn xuống cỡ ô nền theo điểm ảnh.
  assert.doesNotMatch(code, /@container|gradient\([^)]*px/);
  const zoom = src('app/globals.css'), rows = [32, ...[1.12, 1.06].map(z => { const un = Number(zoom.match(new RegExp(`--ttl-text-zoom: ${z}; --ttl-text-unzoom: ([.\\d]+);`))[1]); return 36 * un * z; }), 32 * 1.25];
  assert.match(code, /data-text-size="large"\] \.wallet-genz\.bento \.wn \{ --step: 1; --o: calc\(36px \* var\(--ttl-text-unzoom\)\); \}/);
  for (const px of rows) { const near = Math.round(px / 4) * 4; assert.ok(px >= near && px - near < .02, `ô cao ${px}px phải là số nguyên chia hết cho 4`); }
  // Cỡ chữ: mỗi bậc nhỏ lại một chút, bậc hẹp nhất vẫn từ 11px.
  const sizes = [...code.matchAll(/--wn-(\w+): calc\(([.\d]+)rem - var\(--step\) \* ([.\d]+)rem\)/g)]; assert.equal(sizes.length, 6);
  for (const [, name, base, step] of sizes) assert.ok((base - 2 * step) * 16 >= 11, `${name}: ${(base - 2 * step) * 16}px`);
  for (const [, size, unit] of code.matchAll(/font-size: ([.\d]+)(rem|px)/g)) assert.ok(unit === 'rem' && Number(size) * 16 >= 11, size + unit);
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\) \{\n\s*:where\(html:not\(\[data-reduce-motion="true"\]\)\)/);
  const read = text => Object.fromEntries([...text.matchAll(/(--wn-[a-z0-9-]+): (#[0-9A-Fa-f]{6})/g)].map(m => [m[1], m[2]]));
  const [light, dark] = [code.slice(0, code.indexOf('[data-theme="dark"]')), code.slice(code.indexOf('[data-theme="dark"]'))].map(read);
  assert.deepEqual(Object.keys(light).filter(k => !dark[k]), [], 'màu nào cũng có bản cho nền tối');
  const lum = hex => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  for (const [name, v] of [['sáng', light], ['tối', dark]]) {
    const at = (ink, paper, min) => assert.ok(ratio(v[ink], v[paper]) >= min, `${name}: ${ink} trên ${paper} = ${ratio(v[ink], v[paper]).toFixed(2)}, cần ${min}`);
    for (const ink of ['--wn-soft', '--wn-red', '--wn-link', '--wn-in']) at(ink, '--wn-paper', 4.5); at('--wn-ink', '--wn-paper', 7);
    for (const pen of ['yellow', 'orange', 'pink', 'blue', 'green']) at('--wn-pen-ink', `--wn-${pen}`, 7);
    for (const n of [1, 2, 3, 4, 5, 6]) at(`--wn-t${n}`, `--wn-c${n}`, 4.5);
    at('--wn-ink', '--wn-board', 7); at('--wn-ink', '--wn-board-head', 7); at('--wn-soft', '--wn-board-head', 4.5); at('--wn-red', '--wn-board', 4.5); at('--wn-red', '--wn-board-on', 4.5); at('--wn-ink', '--wn-board-on', 7); at('--wn-board-on-ink', '--wn-board-on-head', 7); at('--wn-ring', '--wn-board', 3);
  }
});
