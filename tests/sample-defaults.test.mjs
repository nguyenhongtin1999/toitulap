import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MESSAGE_PRESETS, cleanAgreements, cleanPackChecks, isSampleMessage, withoutSampleDraft } from '../lib/sample-defaults.ts';
import { composeMessage, emptyWriting } from '../lib/life-tools.ts';
import { validLifeRecord } from '../lib/life-records.mjs';
import { LIFE_KEYS } from '../lib/life-tools.ts';
import { NOTICE_TYPES } from '../lib/notifications.mjs';

const src = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('tin nhắn mẫu app tự chép vào thì đọc như chưa có nháp; người dùng đụng vào một ô nào cũng giữ nguyên', () => {
  for (const [scenario, draft] of Object.entries(MESSAGE_PRESETS)) {
    const imported = { ...emptyWriting(), scenario, draft, updatedAt: 5 }, clean = withoutSampleDraft(imported);
    assert.deepEqual(clean, { ...imported, draft: '' });
    assert.ok(validLifeRecord(LIFE_KEYS.writing, clean));
    for (const edit of [{ draft: draft + ' ' }, { subject: 'chủ trọ' }, { impact: 'x' }, { when: 'tối nay' }, { tone: 'direct' }]) { const own = { ...imported, ...edit }; assert.equal(withoutSampleDraft(own), own); }
  }
  assert.equal(withoutSampleDraft(null), null); assert.equal(withoutSampleDraft(undefined), undefined);
  const own = { ...emptyWriting(), draft: 'Mai mình về muộn nhé', updatedAt: 1 };
  assert.equal(withoutSampleDraft(own), own);
});

test('mẫu người dùng tự chọn trong Soạn lời không bao giờ trùng tin mẫu cũ, nên không bị coi là trống', () => {
  for (const scenario of ['roommate', 'landlord', 'work', 'decline', 'leave', 'move', 'cook', 'wish', 'support', 'reschedule']) for (const tone of ['gentle', 'direct']) assert.equal(isSampleMessage(composeMessage({ ...emptyWriting(), scenario, tone })), false, scenario);
});

test('danh sách túi sáng mai và quy ước ở ghép: chỉ bỏ đúng phần chọn sẵn, phần người dùng thêm thì giữ', () => {
  assert.deepEqual(cleanPackChecks({ 'Sáng mai': ['Chìa khóa'], 'Công tác': [], 'Du lịch': [] }), { 'Sáng mai': [], 'Công tác': [], 'Du lịch': [] });
  const mine = { 'Sáng mai': ['Chìa khóa', 'Ví hoặc thẻ'], 'Công tác': [], 'Du lịch': [] }, trip = { 'Sáng mai': ['Chìa khóa'], 'Công tác': ['CCCD và vé'], 'Du lịch': [] };
  assert.equal(cleanPackChecks(mine), mine); assert.equal(cleanPackChecks(trip), trip);
  assert.deepEqual(cleanAgreements(['quiet'], false), []);
  assert.deepEqual(cleanAgreements(['quiet'], true), ['quiet'], 'dọn một lần; sau đó người dùng tự chọn thì giữ');
  assert.deepEqual(cleanAgreements(['quiet', 'bills'], false), ['quiet', 'bills']);
});

test('người mới mở app: không có nháp, món đã đánh dấu hay quy ước nào điền sẵn', () => {
  const page = src('app/page.tsx'), life = src('components/life-workspace.tsx');
  assert.match(page, /const \[messageDraft, setMessageDraft\] = useState\(""\);/);
  assert.match(page, /const \[roommateAgreements, setRoommateAgreements\] = useState<string\[\]>\(\[\]\);/);
  assert.doesNotMatch(page, /"Sáng mai": \["Chìa khóa"\], "Công tác": \[\]|useState<string\[\]>\(\["quiet"\]\)|savedRoommateAgreements: string\[\] = \["quiet"\]/);
  assert.match(page, /JSON\.stringify\(\{energy,[^\n]*, clean: 1\}\)\);/);
  assert.match(life, /if\(group==='writing'\)\{cloud=withoutSampleDraft\(cloud\);onDevice=withoutSampleDraft\(onDevice\);\}/, 'đọc cả hai bản như nhau nên không báo lệch bản lưu');
  assert.match(life, /old\.messageDraft\.trim\(\)&&!isSampleMessage\(old\.messageDraft\)/);
});

test('thông báo Soạn đồ chỉ có khi đang soạn một danh sách thật, nhắc nhẹ và không ghi “Trước khi ngủ”', () => {
  const page = src('app/page.tsx');
  assert.match(page, /noticePrefs\.categories\.packing && packing\.updatedAt > 0 && !packing\.ready && packingLeft > 0 \? \[\{ id: `notify-pack-\$\{noticeDay\}`, quiet: true/);
  assert.doesNotMatch(page, /Túi sáng mai chưa kiểm tra xong|time: "Trước khi ngủ"/);
  assert.equal(NOTICE_TYPES.find(t => t.key === 'packing').label, 'Soạn đồ: danh sách đang soạn');
});
