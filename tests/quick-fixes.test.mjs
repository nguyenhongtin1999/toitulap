import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FIX_GROUPS, QUICK_FIXES } from '../content/quick-fixes.ts';
import { MINI_APP_DIRECTORY } from '../content/mini-app-directory.ts';
import { INCIDENTS } from '../content/incident-catalog.ts';
import { WALLET_APPS } from '../content/wallet-guides.ts';
import { TRANSPORT_APPS } from '../content/transport-catalog.ts';
import { CLOTHING_APPS } from '../content/clothing-catalog.ts';
import { HEALTH_APPS } from '../content/health-catalog.ts';
import { PAPERS_VIEWS } from '../lib/papers-os.mjs';
import { APP_QUICK_ACTIONS } from '../lib/app-quick-actions.ts';
import { APP_LIBRARY_GROUPS } from '../lib/app-library.ts';
import { LIFE_BOOK_LABELS } from '../lib/life-backup.ts';
import { checkLifeChange, normalizeFixState } from '../lib/life-spaces.ts';
import { filterFixes, findQuickFixes, fixChange, fixStateId, fixStates, fixSummary, fixesForApp, parseFixLaunch, toggleFixDone, toggleFixSaved, toggleFixStep, emptyFixState, NO_FIX_FILTER } from '../lib/quick-fixes.ts';

const N_CHECKED = ['N004', 'N006', 'N007', 'N014', 'N016', 'N026', 'N027', 'N028'];
const HIGH = ['R05-04', 'R09-03', 'R09-04', 'R10-02', 'R11-03', 'R13-02', 'R17-02', 'R17-03', 'R18-03', 'R19-01', 'R19-02', 'R20-04', 'R20-05', 'R21-02', 'R22-01', 'R22-05'];
const VERIFIED = [...HIGH, ...N_CHECKED];
const src = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('Gỡ rối nhanh có đủ 110 bài; 24 bài cần nguồn đều đã kiểm chứng và ghi nguồn', () => {
  assert.equal(QUICK_FIXES.length, 110);
  assert.equal(new Set(QUICK_FIXES.map(f => f.ref)).size, 110);
  // GĐ11.4: 12 công cụ N không cần nguồn; GĐ11.5: 8 công cụ N cần nguồn, đã kiểm chứng như 16 bài R rủi ro cao.
  assert.equal(QUICK_FIXES.filter(f => f.ref.startsWith('N')).length, 20);
  for (const ref of VERIFIED) {
    const f = QUICK_FIXES.find(x => x.ref === ref);
    assert.ok(f, ref);
    assert.equal(f.care, true, ref);
    assert.equal(f.checked, '2026-12-04', ref);
    assert.ok(f.sources.length >= 1 && f.sources.every(s => /^https:\/\/[^\s]+$/.test(s.url) && s.label.length > 5), ref);
  }
  for (const f of QUICK_FIXES.filter(x => !VERIFIED.includes(x.ref))) { assert.equal(f.sources, undefined, f.ref); assert.equal(f.checked, undefined, f.ref); }
  // Số khẩn cấp và mốc cụ thể đã kiểm chứng có mặt đúng bài.
  const text = ref => JSON.stringify(QUICK_FIXES.find(x => x.ref === ref));
  assert.match(text('R05-04'), /2 giờ[^"]*32°C[^"]*1 giờ/); assert.match(text('R05-04'), /3–4 ngày/); assert.match(text('R05-04'), /74°C/);
  assert.match(text('R18-03'), /4 giờ[^"]*48 giờ[^"]*24 giờ/);
  assert.match(text('R19-02'), /tối đa 2 sạc dự phòng/); assert.match(text('R19-02'), /160 Wh bị cấm/); assert.match(text('R19-02'), /100 ml[^"]*1 lít/);
  assert.match(text('R20-05'), /112 hoặc 114/); assert.match(text('R20-05'), /15 cm/); assert.match(text('R20-05'), /không lội vào để ngắt/);
  assert.match(text('N014'), /3 tháng[^"]*30 ngày/); assert.match(text('N026'), /14, 25, 40 và 60/); assert.match(text('N026'), /A1, A, B1 không thời hạn/);
  assert.match(text('N004'), /4 người thuê[^"]*20–30 triệu/); assert.match(text('N007'), /hai nguồn lạnh/); assert.match(text('N006'), /2 giờ[^"]*32°C/);
  assert.match(text('N016'), /15 phút/); assert.match(text('N016'), /115/); assert.match(text('N027'), /không được yêu cầu bản sao có chứng thực/);
  assert.match(text('R22-05'), /114/); assert.match(text('R13-02'), /30 phút/); assert.match(text('R13-02'), /không vùi vào gạo/);
  const groups = new Set(FIX_GROUPS.map(g => g.id));
  for (const g of groups) assert.ok(QUICK_FIXES.some(f => f.group === g), g);
  for (const f of QUICK_FIXES) {
    assert.match(f.ref, /^(R\d{2}-\d{2}|N\d{3})$/);
    assert.ok(groups.has(f.group), f.ref);
    assert.ok(f.title.length > 10 && f.light && f.outcome, f.ref);
    assert.ok(f.steps.length >= 2 && f.steps.length <= 5 && f.steps.every(s => s.trim().length > 8), f.ref);
    const all = JSON.stringify(f);
    assert.doesNotMatch(all, /Kết quả chỉ dựa trên thông tin đã nhập|Bản HTML|kéo thả|không tạo chuỗi điểm/, f.ref);
    if (f.covered) assert.ok(f.open, f.ref + ' covered needs a destination');
    if (f.app) assert.ok(MINI_APP_DIRECTORY.some(a => a.id === f.app), f.ref);
  }
  // Bài trùng mục đã bỏ (GĐ10.3, 10.6) chỉ là bài đọc: không mở lời nhắc hay lịch.
  for (const ref of ['R05-05', 'R13-03']) assert.equal(QUICK_FIXES.find(f => f.ref === ref).open, undefined, ref);
  assert.equal(QUICK_FIXES.find(f => f.ref === 'R03-03').open.view, 'pantry');
});

test('Nút "Mở …" của mỗi bài trỏ đúng công cụ đang có', () => {
  const writing = [...src('components/writing-genz.tsx').matchAll(/\{id:'([a-z]+)',label:/g)].map(m => m[1]);
  const peopleTabs = [...src('components/people-workspace.tsx').match(/const PEOPLE_TABS[^\n]*/)[0].matchAll(/\['([a-z]+)', /g)].map(m => m[1]);
  const quick = {
    money: WALLET_APPS.map(a => a.id), meal: ['recipes', 'pantry', 'plan'], laundry: ['plan', 'dose', 'dry'], homecare: ['clean', 'essentials', 'decor', 'chores'],
    moving: ['rooms', 'plan', 'handover'], transport: TRANSPORT_APPS.map(a => a.id), clothing: CLOTHING_APPS.map(a => a.id), message: writing, people: peopleTabs,
    calendar: ['new-reminder'], tasks: ['library'], notes: ['new'], incident: INCIDENTS.map(i => i.id), health: HEALTH_APPS.map(a => a.id),
    documents: PAPERS_VIEWS, habits: ['today', 'new', 'quit'], growth: ['cards', 'goals', 'watch'],
  };
  const life = { homecare: ['meters', 'repairs', 'safety'], documents: ['warranty'], health: ['water'] };
  assert.ok(writing.includes('leave') && writing.includes('reschedule') && peopleTabs.includes('gifts'));
  for (const [app, views] of Object.entries(quick)) for (const view of views) if (['habits', 'growth'].includes(app)) assert.ok(APP_QUICK_ACTIONS[app].some(a => a.target?.view === view), `${app}/${view}`);
  assert.match(src('components/health-records.tsx'), /\['water', 'Nước & năng lượng'\]/);
  for (const f of QUICK_FIXES) {
    if (!f.open) continue;
    const { app, view, via, label } = f.open;
    assert.ok(MINI_APP_DIRECTORY.some(a => a.id === app), f.ref);
    assert.ok(label.length >= 5 && label.length <= 40, f.ref);
    if (!view) continue;
    const allowed = via === 'life' ? life[app] : quick[app];
    assert.ok(allowed?.includes(view), `${f.ref}: ${app}/${view}`);
  }
  const page = src('app/page.tsx');
  assert.match(page, /view === 'meters' \|\| view === 'repairs' \|\| view === 'safety'\) openHomeBookTab\(view\)/);
  assert.match(page, /const openFixTarget=\(target:FixOpen\)=>/);
  assert.match(page, /if\(key==='quick-fixes'\)/);
  assert.match(page, /spotlightFixes = hasSpotlightQuery && !spotlightIncidents\.length \? findQuickFixes\(searchQuery\)\.slice\(0,3\)/);
});

test('Tìm bài không dấu, ưu tiên tiêu đề, lọc theo khu, theo ứng dụng và bài đã lưu', () => {
  const refs = q => findQuickFixes(q).map(f => f.ref);
  assert.deepEqual(refs('wifi').slice(0, 2).sort(), ['R06-02', 'R19-05']);
  assert.equal(refs('dong ho nuoc')[0], 'R12-02');
  assert.equal(refs('Đồng hồ NƯỚC')[0], 'R12-02');
  assert.ok(refs('tiền cọc').includes('R06-05'));
  assert.ok(refs('nhan giat').includes('R19-03'));
  assert.deepEqual(refs('xyz khong co'), []);
  assert.equal(findQuickFixes('  ').length, 110);
  assert.equal(fixesForApp('laundry').length, 6);
  assert.ok(fixesForApp('homecare').length >= 10);
  assert.deepEqual(fixesForApp('nope'), []);
  const states = new Map([[fixStateId({ ref: 'R06-02' }), { saved: true, steps: [], doneOn: null }]]);
  assert.deepEqual(filterFixes({ ...NO_FIX_FILTER, saved: true }, states).map(f => f.ref), ['R06-02']);
  assert.equal(filterFixes({ ...NO_FIX_FILTER, group: 'so' }, states).length, 12);
  assert.deepEqual(filterFixes({ ...NO_FIX_FILTER, group: 'suco' }, states).map(f => f.ref), ['R10-02', 'R17-02', 'R20-05', 'R22-05']);
  assert.ok(filterFixes({ ...NO_FIX_FILTER, app: 'laundry', query: 'chan ga' }, states).every(f => f.app === 'laundry'));
  // Tác vụ nhanh và Tìm kiếm mở đúng bộ lọc hoặc đúng bài.
  assert.equal(parseFixLaunch('saved').filter.saved, true);
  assert.equal(parseFixLaunch('g:so').filter.group, 'so');
  assert.equal(parseFixLaunch('g:khong').filter.group, null);
  assert.equal(parseFixLaunch('app:laundry').filter.app, 'laundry');
  assert.equal(parseFixLaunch('app:__proto__').filter.app, null);
  assert.equal(parseFixLaunch('fix:R06-02').open, 'R06-02');
  assert.equal(parseFixLaunch('fix:R10-02').open, 'R10-02');
  assert.equal(parseFixLaunch('fix:R99-99').open, null);
  assert.deepEqual(parseFixLaunch(undefined), { filter: NO_FIX_FILTER, open: null });
});

test('Sổ "fixes": lưu bài, tích bước, đánh dấu xử lý; bài trống thì xoá', () => {
  const fix = QUICK_FIXES.find(f => f.ref === 'R06-02');
  let s = toggleFixSaved(emptyFixState());
  s = toggleFixStep(s, 2, fix.steps.length); s = toggleFixStep(s, 0, fix.steps.length);
  assert.deepEqual(s.steps, [0, 2]);
  assert.deepEqual(toggleFixStep(s, 9, fix.steps.length), s);
  s = toggleFixDone(s, '2026-12-04');
  const change = fixChange(fix, s);
  assert.deepEqual(change, { id: 'fx-r06-02', kind: 'fix', day: null, data: { saved: true, steps: [0, 2], doneOn: '2026-12-04' } });
  assert.equal(checkLifeChange('fixes', change).ok, true);
  const states = fixStates([{ ...change }, { id: 'fx-r01-01', kind: 'fix', day: null, data: { saved: false, steps: [], doneOn: null } }]);
  assert.equal(states.size, 1);
  assert.deepEqual(fixSummary(states), { total: 110, saved: 1, done: 1, slips: 0, kept: 1 });
  // Bỏ hết thì xoá bản ghi; dữ liệu sai bị từ chối.
  assert.deepEqual(fixChange(fix, emptyFixState()), { id: 'fx-r06-02', deleted: true });
  assert.equal(checkLifeChange('fixes', { id: 'fx-r06-02', deleted: true }).ok, true);
  assert.equal(normalizeFixState('fx-r06-02', null, { saved: false, steps: [], doneOn: null }), null);
  assert.equal(normalizeFixState('fx-r06-02', null, { saved: true, steps: [1, 1], doneOn: null }), null);
  assert.equal(normalizeFixState('fx-r06-02', null, { saved: true, steps: [8], doneOn: null }), null);
  assert.equal(normalizeFixState('fx-r06-02', null, { saved: true, steps: [], doneOn: '2026-13-01' }), null);
  assert.equal(normalizeFixState('fx-r06-02', '2026-12-04', { saved: true, steps: [], doneOn: null }), null);
  assert.equal(checkLifeChange('fixes', { id: 'fx-../x', kind: 'fix', day: null, data: { saved: true, steps: [], doneOn: null } }).ok, false);
  assert.equal(checkLifeChange('fixes', { id: 'fx-n003', kind: 'fix', day: null, data: { saved: true, steps: [], doneOn: null } }).ok, true);
});

test('Ứng dụng Gỡ rối có lối vào: thư viện, tác vụ nhanh, Cò Vàng, sao lưu', () => {
  assert.equal(MINI_APP_DIRECTORY.find(a => a.id === 'fixes')?.title, 'Gỡ rối nhanh');
  assert.equal(APP_LIBRARY_GROUPS.flatMap(g => g.ids).filter(id => id === 'fixes').length, 1);
  assert.equal(APP_QUICK_ACTIONS.fixes.length, 3);
  assert.equal(LIFE_BOOK_LABELS.fixes, 'Gỡ rối nhanh');
  assert.match(src('lib/assistant-catalog.mjs'), /app\('fixes','Gỡ rối nhanh'/);
  assert.match(src('components/app-quick-action-panel.tsx'), /app\.id==='fixes'\?0:fixesForApp\(app\.id\)\.length/);
});
