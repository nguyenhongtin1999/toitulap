import test from 'node:test';
import assert from 'node:assert/strict';
import { QUICK_FIXES } from '../content/quick-fixes.ts';
import { FIX_SLIPS } from '../content/fix-slips.ts';
import { FIX_TOOLS, compareTexts, toolDate, toolDay, runTool, toolFor, toolNumber, toolReady, toolResultText } from '../lib/fix-tools.ts';
import { emptySlip, fitSlip, hasSlip, parseSlip, pickSlipChoice, setSlipValue, slipChange, slipEmpty, slipFor, slipProgress, slipStates, slipText, toggleSlipCheck } from '../lib/fix-slips.ts';
import { SLIP_LIMITS, checkLifeChange, normalizeSlipState } from '../lib/life-spaces.ts';
import { electricCost } from '../lib/home-more.ts';
import { filterFixes, fixSummary, NO_FIX_FILTER } from '../lib/quick-fixes.ts';

const HUB = new Set(QUICK_FIXES.map(f => f.ref));
const covered = new Set(QUICK_FIXES.filter(f => f.covered).map(f => f.ref));

test('Công cụ và phiếu chỉ gắn với bài đang có; bài đã có công cụ trong app không có công cụ trùng', () => {
  assert.equal(FIX_TOOLS.length, 44);
  assert.equal(new Set(FIX_TOOLS.map(t => t.ref)).size, 44);
  for (const t of FIX_TOOLS) { assert.ok(HUB.has(t.ref), t.ref); assert.equal(covered.has(t.ref), false, t.ref); }
  assert.equal(FIX_SLIPS.length, 57);
  for (const s of FIX_SLIPS) assert.ok(HUB.has(s.ref), s.ref);
  assert.equal(toolFor('r16-05')?.ref, 'R16-05');
  assert.equal(toolFor('R10-02'), null);
  assert.equal(hasSlip('R17-02'), true); assert.equal(hasSlip('R99-01'), false);
  // Giữ lại: so khớp từ khoá dị ứng (dễ trấn an sai), soạn hành lý (đã có Soạn đồ), ghi chú đi khám (đã có Sức khoẻ · Đi khám).
  for (const ref of ['R20-04', 'R19-02', 'R09-04']) assert.equal(toolFor(ref), null, ref);
  for (const t of FIX_TOOLS) {
    if (t.kind === 'select') { assert.equal(t.options.length, t.outcomes.length, t.ref); assert.ok(t.options.length >= 2); continue; }
    assert.ok(t.fields.length >= 3 && new Set(t.fields.map(f => f.key)).size === t.fields.length, t.ref);
    for (const f of t.fields) assert.ok(f.label && f.hint, t.ref + ':' + f.key);
    assert.doesNotMatch(JSON.stringify(t.fields) + t.note, /HTML/);
  }
});

test('Số kiểu Việt Nam đọc đúng; kết quả chỉ hiện khi đủ ô', () => {
  assert.equal(toolNumber('2.500.000'), 2500000);
  assert.equal(toolNumber('2 500 000'), 2500000);
  assert.equal(toolNumber('1,8'), 1.8);
  assert.equal(toolNumber('3.5'), 3.5);
  assert.equal(toolNumber('abc'), 0);
  assert.equal(toolNumber(''), 0);
  const t = toolFor('R01-01');
  assert.equal(toolReady(t, { cash: '2.500.000', days: '20' }), false);
  assert.equal(runTool(t, { cash: '2.500.000', days: '20' }, '2026-12'), null);
  const r = runTool(t, { cash: '2.500.000', days: '20', rent: '900.000' }, '2026-12');
  assert.equal(r.headline, '80.000 ₫ / ngày');
  assert.equal(r.tone, undefined);
  const short = runTool(t, { cash: '500000', days: '10', rent: '900000' }, '2026-12');
  assert.equal(short.headline, '0 ₫ / ngày'); assert.equal(short.tone, 'warn'); assert.match(short.details, /chưa đủ/);
  // Biểu mẫu toàn chữ hiện khi có ít nhất một ô.
  const form = toolFor('R02-02');
  assert.equal(runTool(form, {}, '2026-12'), null);
  assert.match(runTool(form, { main: 'trứng' }, '2026-12').body, /NGUYÊN LIỆU CHÍNH\ntrứng/);
  assert.match(toolResultText(r), /^80\.000 ₫ \/ ngày\nTiền sau khoản bắt buộc: 1\.600\.000 ₫/);
});

test('Các phép tính giữ đúng công thức của gói', () => {
  const run = (ref, v) => runTool(toolFor(ref), v, '2026-12');
  assert.equal(run('R18-02', { w: '4', h: '3', exclude: '2', layers: '2', coverage: '10', reserve: '10' }).headline, '2,2 lít sơn');
  assert.equal(run('R20-02', { w: '150', h: '180', side: '15', drop: '20', full: '1,8' }).headline, '324 cm vải ngang');
  assert.equal(run('R16-03', { px: '3024', py: '4032', w: '30', h: '40' }).headline, '256 DPI ước tính');
  assert.equal(run('R08-02', { roomw: '145', roomd: '80', itemw: '120', itemd: '60' }).tone, 'ok');
  assert.equal(run('R17-04', { boxw: '90', boxh: '190', doorw: '85', doorh: '200' }).tone, 'warn');
  assert.equal(run('R07-02', { plan: '120000', data: '12', quota: '30' }).headline, 'Dùng 40% dung lượng gói');
  const repair = run('R04-02', { repair: '350000', fresh: '1000000', life: '8' });
  assert.deepEqual(repair.rows.at(-1), ['Tiền sửa so với giá mới', '35%']);
  const cook = run('R16-02', { dish1: 'Canh', min1: '12', dish2: 'Trứng', min2: '8', dish3: 'Rau', min3: '10' });
  assert.equal(cook.headline, '30 phút dùng bếp'); assert.match(cook.body, /1\. Canh: 12 phút\n2\. Rau: 10 phút\n3\. Trứng: 8 phút/);
});

test('Tiền điện thiết bị dùng bảng giá bậc EVN của app (phần tăng thêm, kèm thuế GTGT)', () => {
  const t = toolFor('R16-05');
  const r = runTool(t, { watts: '850', hours: '2', days: '25', base: '150' }, '2026-12');
  const diff = electricCost(192.5).total - electricCost(150).total;
  assert.equal(r.rows[0][1], '42,5 kWh');
  assert.equal(r.rows[1][1], Math.round(diff).toLocaleString('vi-VN') + ' ₫');
  assert.equal(r.headline, '≈ ' + Math.round(diff * 1.08).toLocaleString('vi-VN') + ' ₫ / tháng');
  assert.match(r.details, /Quyết định 2892\/QĐ-BCT/);
  assert.equal(runTool(t, { watts: '850', hours: '2', days: '25', base: '150' }, '2027-01').rows[2][0], 'Thuế GTGT 10%');
  const flat = runTool(t, { watts: '1000', hours: '1', days: '30', base: '150', rate: '3.500' }, '2026-12');
  assert.equal(flat.headline, '105.000 ₫ / tháng');
  assert.equal(runTool(t, { watts: '850', hours: '2', days: '25' }, '2026-12'), null, 'cần số điện đang dùng');
});

test('Mẫu phiếu đọc thành ô điền, ô tích, lựa chọn và ghi chú', () => {
  for (const s of FIX_SLIPS) {
    const p = parseSlip(s);
    assert.ok(p.blanks <= SLIP_LIMITS.blanks && p.checks <= SLIP_LIMITS.checks && p.choices <= SLIP_LIMITS.choices, s.ref);
    assert.ok(p.blanks + p.checks + p.choices > 0, s.ref);
    for (const l of p.lines) if (l.kind === 'choice') assert.ok(l.options.length <= SLIP_LIMITS.options, s.ref);
    assert.ok(p.variants.length >= 1, s.ref);
  }
  const a = slipFor('R01-01');
  assert.equal(a.title, 'PHIẾU SỐNG ĐẾN NGÀY CÓ TIỀN');
  assert.equal(a.blanks, 5); assert.equal(a.checks, 0);
  assert.equal(a.lines.at(-1).kind, 'note');
  const b = slipFor('R03-01');
  const choice = b.lines.find(l => l.kind === 'choice');
  assert.deepEqual(choice, { kind: 'choice', choice: 0, label: 'Quyết định của tôi', options: ['mua', 'đợi', 'bỏ qua'] });
  assert.ok(b.lines.some(l => l.kind === 'fill' && l.parts.some(p => 'text' in p && p.text.startsWith('Nếu không mua hôm nay'))));
  const c = slipFor('R07-03');
  const order = c.lines.find(l => l.kind === 'fill' && l.parts[0].text === 'Thứ tự dự kiến: ');
  assert.equal(order.parts.filter(p => 'blank' in p).length, 3);
  const d = slipFor('R01-02');
  assert.equal(d.checks, 5); assert.ok(d.lines.slice(0, 5).every(l => l.kind === 'fill' && l.check !== null));
  const e = slipFor('R19-03');
  assert.equal(e.lines[0].parts[1].hint, 'nhiệt độ / tay / máy / không giặt');
  // "a/b/c" không cách là ghi chú, không phải lựa chọn.
  assert.equal(slipFor('R08-04').lines.at(-1).kind, 'note');
  assert.equal(slipFor('R12-04').lines[1].kind, 'choice');
  // Các bước khẩn cấp đánh số cũng tích được.
  const flood = slipFor('R20-05');
  assert.equal(flood.checks, 4); assert.equal(flood.lines[0].kind, 'check'); assert.match(flood.lines[0].text, /^1\. Giữ người/);
});

test('Phiếu lưu vào sổ "fixes", chép ra chữ và xoá khi trống', () => {
  const slip = slipFor('R03-01');
  let st = emptySlip(slip);
  assert.ok(slipEmpty(st));
  st = setSlipValue(st, 0, '  1.200.000 ₫ ');
  st = pickSlipChoice(st, 0, 1);
  assert.equal(pickSlipChoice(st, 0, 1).choices[0], -1, 'chạm lần hai bỏ chọn');
  assert.deepEqual(slipProgress(slip, st), { done: 2, total: slip.blanks + slip.choices });
  const change = slipChange('R03-01', st, '2026-12-04');
  assert.equal(change.id, 'fs-r03-01'); assert.equal(change.data.values[0], '1.200.000 ₫');
  assert.equal(checkLifeChange('fixes', change).ok, true);
  const text = slipText(slip, st);
  assert.match(text, /^QUYẾT ĐỊNH MUA HAY KHÔNG\nGiá cuối cùng và phí: 1\.200\.000 ₫\nMức tiền có thể chi: …/);
  assert.match(text, /Quyết định của tôi: đợi/);
  const checks = slipFor('R09-05');
  assert.match(slipText(checks, toggleSlipCheck(emptySlip(checks), 1)), /☐ Bọc từng món[^\n]*\n☑ Đệm đủ/);
  assert.deepEqual(slipChange('R03-01', emptySlip(slip), '2026-12-04'), { id: 'fs-r03-01', deleted: true });
  const map = slipStates([{ id: 'fs-r03-01', kind: 'slip', day: null, data: change.data }, { id: 'fs-r03-01x', kind: 'slip', day: null, data: change.data }]);
  assert.equal(map.size, 1);
  // Phiếu cũ không khớp mẫu mới được cắt cho vừa, không mất cả phiếu.
  const fitted = fitSlip(slip, { values: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], checks: [0, 9], choices: [7], updatedOn: '2026-12-01' });
  assert.equal(fitted.values.length, slip.blanks); assert.deepEqual(fitted.checks, []); assert.deepEqual(fitted.choices, [-1]);
  // Dữ liệu sai bị từ chối.
  const base = { values: ['x'], checks: [], choices: [], updatedOn: '2026-12-04' };
  assert.ok(normalizeSlipState('fs-r03-01', null, base));
  assert.equal(normalizeSlipState('fs-r03-01', null, { ...base, values: ['x'.repeat(161)] }), null);
  assert.equal(normalizeSlipState('fs-r03-01', null, { ...base, values: Array(17).fill('x') }), null);
  assert.equal(normalizeSlipState('fs-r03-01', null, { ...base, checks: [1, 1] }), null);
  assert.equal(normalizeSlipState('fs-r03-01', null, { ...base, choices: [8] }), null);
  assert.equal(normalizeSlipState('fs-r03-01', null, { ...base, updatedOn: 'hôm nay' }), null);
  assert.equal(normalizeSlipState('fs-r03-01', null, { values: [' '], checks: [], choices: [-1], updatedOn: '2026-12-04' }), null);
  assert.equal(checkLifeChange('fixes', { id: 'fs-n003', kind: 'slip', day: null, data: base }).ok, false);
  // Bài có phiếu đã lưu hiện trong "Đã lưu".
  const slips = new Map([['fs-r03-01', change.data]]);
  assert.deepEqual(filterFixes({ ...NO_FIX_FILTER, saved: true }, new Map(), undefined, slips).map(f => f.ref), ['R03-01']);
  assert.deepEqual(fixSummary(new Map(), undefined, slips), { total: 110, saved: 0, done: 0, slips: 1, kept: 1 });
});

test('Công cụ của bài rủi ro cao không bao giờ báo "an toàn"', () => {
  const t = toolFor('R17-02');
  const under = runTool(t, { p1: '800', p2: '1000', rated: '2200' }, '2026-12');
  assert.equal(under.tone, undefined, 'không tô xanh khi chưa vượt');
  assert.match(under.details, /không có nghĩa là an toàn/);
  assert.equal(under.rows[1][1], 'Chưa vượt định mức ghi trên ổ');
  const over = runTool(t, { p1: '2000', p2: '1500', p3: '', rated: '2200' }, '2026-12');
  assert.equal(over.tone, 'warn'); assert.equal(over.rows[1][1], 'VƯỢT 1.300 W');
  for (const ref of ['R17-03', 'R18-03', 'R19-01', 'R20-05', 'R21-02', 'R22-01', 'R22-05']) {
    const tool = toolFor(ref);
    assert.equal(tool.kind, 'select', ref);
    assert.doesNotMatch(tool.outcomes.join(' ') + tool.note, /an toàn để (ăn|dùng)|chắc chắn an toàn/, ref);
  }
  assert.match(toolFor('R20-05').outcomes[2], /112 hoặc 114/);
  assert.match(toolFor('R22-05').outcomes[0], /114/);
  assert.match(toolFor('R18-03').outcomes[2], /48 giờ/);
});

test('Công cụ N (GĐ11.4) khớp ví dụ trong đặc tả và không kết luận "đủ tiền"', () => {
  const run = (ref, v) => runTool(toolFor(ref), v, '2026-12');
  // N003: 700.000 − 250.000, 5 ngày → 90.000/ngày; thiếu thì không hiện mức chi/ngày.
  const n3 = run('N003', { cash: '700.000', days: '5', must: '250.000' });
  assert.match(n3.headline, /^90\.000 ₫ \/ ngày/); assert.match(n3.details, /tạm tính/); assert.ok(n3.rows.some(([k, v]) => k === 'Dự phòng' && v === 'chưa rõ'));
  const short = run('N003', { cash: '200.000', days: '5', must: '280.000' });
  assert.equal(short.headline, 'Đang thiếu 80.000 ₫'); assert.equal(short.tone, 'warn'); assert.doesNotMatch(JSON.stringify(short), /\/ ngày/);
  assert.equal(run('N003', { cash: '700.000', days: '0', must: '250.000' }).headline, 'Kiểm tra lại số ngày');
  assert.equal(run('N003', { cash: '700.000', days: '5' }), null);
  // N005: 8tr − 5,6tr − 0,6tr = 1,8tr; gửi 1,5tr còn 0,3tr; gửi 2,1tr vượt 0,3tr.
  const n5 = run('N005', { income: '8.000.000', must: '5.600.000', keep: '600.000', send: '1.500.000' });
  assert.equal(n5.headline, 'Còn 300.000 ₫ sau khi gửi'); assert.match(n5.body, /1\.500\.000 ₫/);
  const over = run('N005', { income: '8.000.000', must: '5.600.000', keep: '600.000', send: '2.100.000' });
  assert.equal(over.headline, 'Vượt 300.000 ₫ so với phần còn lại'); assert.equal(over.tone, 'warn');
  assert.match(run('N005', { income: '8.000.000', must: '5.600.000', send: '1.500.000' }).details, /tạm tính/);
  // N015: 1.240 → 1.325 = 85; 480.000 / 3 = 160.000; phần lẻ có người nhận; số giảm thì "Cần đối chiếu".
  const n15 = run('N015', { start: '1.240', end: '1.325', bill: '480.000', people: '3' });
  assert.equal(n15.headline, '160.000 ₫ / người'); assert.ok(n15.rows.some(([k, v]) => k === 'Lượng dùng' && v.startsWith('85')));
  assert.ok(run('N015', { start: '10', end: '20', bill: '100.000', people: '3' }).rows.some(([k]) => k === 'Phần lẻ'));
  assert.equal(run('N015', { start: '1.325', end: '1.240', bill: '480.000', people: '3' }).headline, 'Cần đối chiếu');
  // Bản nháp quy ước không tự điền "đồng ý"; sổ tay ngày đầu giữ tối đa ba việc.
  const guests = run('N012', { people: '3' });
  assert.equal((guests.body.match(/□ Chưa hỏi/g) || []).length, 3); assert.match(guests.body, /chưa thống nhất/);
  const day = run('N021', { first: 'a\nb\nc\nd' });
  assert.match(day.body, /3\. c/); assert.doesNotMatch(day.body, /4\. d/); assert.match(day.details, /mật khẩu/);
  assert.match(run('N045', { skill: 'Nấu cơm', goal: '3 bước' }).body, /2 phút · Chuẩn bị/);
  for (const t of FIX_TOOLS.filter(x => x.ref.startsWith('N'))) {
    const all = JSON.stringify(t) + (t.kind === 'calc' ? t.compute.toString() : '');
    assert.doesNotMatch(all, /vay (thêm|ngay)|mức an toàn là|(?<!kết luận )bạn (đã )?đủ tiền|streak|8 ly|2 lít/i, t.ref);
  }
  assert.match(toolFor('N013').outcomes[2], /Không cần đối thoại trực tiếp/);
});

test('Công cụ N cần nguồn (GĐ11.5): ngày nhắc, so hợp đồng, đối chiếu phí không kết luận thay người dùng', () => {
  const run = (ref, v, when = '2026-12-04') => runTool(toolFor(ref), v, when);
  // N026: 30/06/2027 trừ 30 ngày = 31/05/2027; 31/02 không tồn tại; chưa rõ hạn thì không đặt lịch ảo; đã qua hạn thì cảnh báo.
  const due = run('N026', { expiry: '30/06/2027', lead: '30' });
  assert.equal(due.headline, 'Nhắc vào 31/05/2027'); assert.ok(due.rows.some(([k, v]) => k === 'Còn lại' && v === '208 ngày'));
  assert.equal(toolDay('31/02/2027'), null); assert.equal(toolDate(toolDay('29/02/2028')), '29/02/2028');
  assert.equal(run('N026', { expiry: '31/02/2027', lead: '30' }).headline, 'Ngày không hợp lệ');
  assert.equal(run('N026', { lead: '30' }).headline, 'Chưa rõ ngày hết hạn');
  assert.equal(run('N026', { expiry: '01/12/2026', lead: '7' }).headline, 'Đã hết hạn từ 01/12/2026');
  assert.equal(run('N026', { expiry: '20/12/2026', lead: '30' }).tone, 'warn');
  assert.equal(run('N026', { expiry: '30/06/2027', lead: '30' }, '2026-12').rows.some(([k]) => k === 'Còn lại'), false);
  // N028: thấy chỗ đổi ngày, chỗ thêm phí; không có "không khác biệt" giả khi thiếu một bản.
  const diff = run('N028', { before: 'Tiền thuê 3.000.000 đồng/tháng. Trả trước ngày 5 hằng tháng.', after: 'Tiền thuê 3.000.000 đồng/tháng. Trả trước ngày 3 hằng tháng. Phí vệ sinh 50.000 đồng/tháng.' });
  assert.equal(diff.headline, '2 chỗ khác nhau'); assert.equal(diff.tone, 'warn'); assert.match(diff.body, /ĐỔI \(số hoặc ngày khác\)\n   Cũ: Trả trước ngày 5/); assert.match(diff.body, /THÊM\n   Mới: Phí vệ sinh/);
  assert.equal(run('N028', { before: 'Một điều khoản.' }).headline, 'Dán đủ cả bản cũ và bản mới để so');
  assert.equal(compareTexts('A. B.', 'A. B.').changes.length, 0);
  assert.equal(compareTexts('A. B. C.', 'A. C.').changes[0].kind, 'Bỏ');
  assert.ok(toolFor('N028').fields.filter(f => f.type === 'textarea').every(f => f.max === 6000));
  // N004: chưa có căn cứ thì chỉ hỏi lại, không kết luận đúng/sai luật.
  const fee = run('N004', { item: 'phí vệ sinh', amount: '150.000' });
  assert.equal(fee.headline, 'Chưa tìm thấy căn cứ'); assert.match(fee.body, /xin cách tính, thời gian áp dụng và chứng từ/);
  assert.equal(run('N004', { item: 'tiền điện', amount: '300.000', basis: 'hoá đơn EVN' }).headline, 'Có căn cứ để đối chiếu');
  for (const ref of ['N004', 'N006', 'N007', 'N016', 'N026', 'N028']) {
    const t = toolFor(ref), all = JSON.stringify(t) + (t.kind === 'calc' ? t.compute.toString() : '');
    assert.doesNotMatch(all, /an toàn để ăn|chắc chắn an toàn|hợp pháp|trái luật|bạn nên ký/i, ref);
  }
  assert.match(toolFor('N016').outcomes[3], /15 phút[^]*115/); assert.match(toolFor('N007').outcomes[2], /không làm lạnh được/);
});

test('Chuyển tiếp (GĐ11.6): N015, N005 đưa số sang N003; N004, N012 mở bản nháp trong Soạn lời', () => {
  const run = (ref, v) => runTool(toolFor(ref), v, '2026-12-04');
  const share = run('N015', { start: '10', end: '20', bill: '100.000', people: '3' });
  assert.deepEqual(share.handoff.values, { must: '33.333' }); assert.equal(toolNumber(share.handoff.values.must), 33333); assert.equal(share.handoff.ref, 'N003'); assert.match(share.handoff.note, /chưa gồm phần lẻ 1 ₫/);
  assert.equal(run('N015', { start: '20', end: '10', bill: '100.000', people: '3' }).handoff, undefined);
  const send = run('N005', { income: '8.000.000', must: '5.600.000', send: '1.500.000' });
  assert.deepEqual(send.handoff.values, { must: '5.600.000' }); assert.equal(toolNumber(send.handoff.values.must), 5600000); assert.match(send.handoff.note, /bỏ bớt khoản đã trả/);
  // Ô đích phải có thật trong công cụ N003.
  assert.ok(toolFor('N003').fields.some(f => f.key === 'must'));
  const fee = run('N004', { item: 'phí vệ sinh', amount: '150.000' });
  assert.equal(fee.draft.scenario, 'landlord'); assert.equal(fee.draft.text, fee.body);
  const guests = run('N012', { people: '3', notice: 'trước 2 tiếng' });
  assert.equal(guests.draft.scenario, 'roommate'); assert.match(guests.draft.text, /trước 2 tiếng/); assert.doesNotMatch(guests.draft.text, /đã đồng ý/);
});
