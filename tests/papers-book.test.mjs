import test from 'node:test';
import assert from 'node:assert/strict';
import { accountChange, accounts, cardChange, legacyLetter, papersDue, policyChange, trustedChange, warrantyChange, warranties, yearlyInsurance } from '../lib/papers-book.ts';
import { checkLifeChange } from '../lib/life-spaces.ts';

const T = '2026-11-29';
const ok = c => assert.equal(checkLifeChange('papers', c).ok, true, JSON.stringify(c));
test('warranties, insurance and cards report what is ending soon', () => {
  const laptop = warrantyChange('wlaptop000001', { name: 'Laptop', category: 'Điện tử', serial: '', store: 'FPT', purchased: '2024-12-20', until: '2026-12-20', receiptAt: 'Hộp giấy tờ', note: '' });
  const fridge = warrantyChange('wfridge000001', { name: 'Tủ lạnh', category: '', serial: '', store: '', purchased: null, until: '2025-01-01', receiptAt: '', note: '' });
  const health = policyChange('bhealth000001', { kind: 'health', company: 'Bảo Việt', number: 'HD1', yearlyFee: 1200000, renewal: '2026-12-05', claimsPhone: '1900 1234', note: '', active: true });
  const old = policyChange('bold000000001', { kind: 'vehicle', company: 'PVI', number: '', yearlyFee: 66000, renewal: '2026-12-01', claimsPhone: '', note: '', active: false });
  const card = cardChange('cmart00000001', { name: 'Co.op', number: '123', points: 1500, pointsExpiry: '2026-12-10', cardExpiry: null, benefits: '', note: '' });
  [laptop, fridge, health, old, card].forEach(ok);
  assert.equal(checkLifeChange('papers', warrantyChange(null, { name: 'X', category: '', serial: '', store: '', purchased: '2026-01-02', until: '2026-01-01', receiptAt: '', note: '' })).ok, false);
  assert.deepEqual(warranties([laptop, fridge], T).map(w => [w.w.name, w.active]), [['Laptop', true], ['Tủ lạnh', false]]);
  assert.equal(yearlyInsurance([health, old]), 1200000);
  assert.deepEqual(papersDue([laptop, fridge, health, old, card], T).map(d => d.title), ['Hết bảo hành: Laptop', 'Gia hạn bảo hiểm sức khoẻ', 'Điểm Co.op sắp hết hạn']);
});
test('digital legacy lists accounts and wishes, never passwords', () => {
  const mail = accountChange('amail00000001', { service: 'Gmail', login: 'an@example.com', category: 'mail', status: 'active', lastUsed: null, wish: 'handover', note: 'Ảnh gia đình trong Google Photos' });
  const fb = accountChange('afb0000000001', { service: 'Facebook', login: '', category: 'social', status: 'rare', lastUsed: null, wish: 'keep', note: '' });
  const sis = trustedChange('tsis000000001', { name: 'Em gái Lan', phone: '0912 222 333', role: 'Xử lý email, ảnh' });
  [mail, fb, sis].forEach(ok);
  assert.deepEqual(accounts([mail, fb]).map(g => g.category), ['mail', 'social']);
  const letter = legacyLetter([mail, fb, sis]);
  assert.match(letter, /Gmail \(an@example.com\): đang dùng; mong muốn: giao cho người tin cậy/);
  assert.match(letter, /Em gái Lan, 0912 222 333: Xử lý email, ảnh/);
  assert.doesNotMatch(letter, /mật khẩu:/);
  assert.equal(checkLifeChange('papers', accountChange(null, { service: 'X', login: '', category: 'nope', status: 'active', lastUsed: null, wish: '', note: '' })).ok, false);
});
