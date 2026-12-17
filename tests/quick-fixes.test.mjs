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
import { FOLLOW_CHOICES, fixArtSrc, addDays, clearFixFollow, filterFixes, findQuickFixes, fixChange, fixFollowsDue, fixStateId, fixStates, fixSummary, fixesForApp, fixesInProgress, followDraft, parseFixLaunch, setFixFollow, snoozeFixFollow, toggleFixDone, toggleFixSaved, toggleFixStep, emptyFixState, NO_FIX_FILTER } from '../lib/quick-fixes.ts';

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
  // GĐ12: 24 bài cần cẩn thận còn lại được kiểm nguồn ngày 12/12/2026; bài không cần cẩn thận vẫn không có nguồn.
  for (const f of QUICK_FIXES.filter(x => !VERIFIED.includes(x.ref))) {
    if (!f.care) { assert.equal(f.sources, undefined, f.ref); assert.equal(f.checked, undefined, f.ref); continue; }
    assert.equal(f.checked, '2026-12-12', f.ref);
    assert.ok(f.sources.length >= 1 && f.sources.every(s => /^https:\/\/[^\s]+$/.test(s.url) && s.label.length > 5), f.ref);
  }
  assert.equal(QUICK_FIXES.filter(f => f.checked === '2026-12-12').length, 24);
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
  assert.match(page, /const spotlightFixData=useLazyModule\(quickFixesLoader,hasSpotlightQuery,false\)\.module;/);
  assert.match(page, /spotlightFixes = hasSpotlightQuery && !spotlightIncidents\.length && spotlightFixData \? spotlightFixData\.findQuickFixes\(searchQuery\)\.slice\(0,3\)/);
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
  // Dữ liệu Gỡ rối nhanh tải riêng khỏi gói chính; dòng “Gỡ rối nhanh” hiện khi dữ liệu về.
  assert.match(src('components/app-quick-action-panel.tsx'), /const fixData=useLazyModule\(quickFixesLoader,app\.id!=='fixes',false\)\.module;/);
  assert.match(src('components/app-quick-action-panel.tsx'), /app\.id==='fixes'\|\|!fixData\?0:fixData\.fixesForApp\(app\.id\)\.length/);
});

test('Làm tiếp (GĐ11.6): chỉ việc đã hẹn và đến ngày mới lên Hôm nay; không lưu nội dung riêng', () => {
  const fix = QUICK_FIXES.find(f => f.ref === 'N014'), other = QUICK_FIXES.find(f => f.ref === 'R06-02');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.deepEqual(FOLLOW_CHOICES.map(c => [c.kind, c.days]), [['continue', 1], ['continue', 7], ['waiting', 3]]);
  // Hẹn hỏi lại sau 3 ngày: lưu được, chưa đến ngày thì không hiện.
  let s = setFixFollow(emptyFixState(), 'waiting', 3, '2026-12-04');
  assert.deepEqual(s.follow, { kind: 'waiting', on: '2026-12-07', since: '2026-12-04' });
  const change = fixChange(fix, s);
  assert.deepEqual(change.data, { saved: false, steps: [], doneOn: null, follow: { kind: 'waiting', on: '2026-12-07', since: '2026-12-04' } });
  assert.equal(checkLifeChange('fixes', change).ok, true);
  const states = fixStates([change]);
  assert.equal(fixFollowsDue(states, '2026-12-06').length, 0);
  const due = fixFollowsDue(states, '2026-12-09');
  assert.equal(due.length, 1); assert.equal(due[0].late, 2); assert.equal(due[0].fix.ref, 'N014');
  // Dời sang mai giữ loại hẹn và ngày bắt đầu chờ; xong việc thì bỏ hẹn; bỏ hẹn thì bản ghi trống bị xoá.
  assert.deepEqual(snoozeFixFollow(s, '2026-12-09').follow, { kind: 'waiting', on: '2026-12-10', since: '2026-12-04' });
  const done = toggleFixDone(s, '2026-12-08');
  assert.equal(done.follow, undefined); assert.equal(done.doneOn, '2026-12-08');
  assert.equal(fixFollowsDue(fixStates([fixChange(fix, { ...s, doneOn: '2026-12-08' })]), '2026-12-09').length, 0);
  assert.deepEqual(fixChange(fix, clearFixFollow(s)), { id: 'fx-n014', deleted: true });
  // Bản ghi cũ (không có follow) vẫn đọc được; follow sai bị từ chối.
  assert.deepEqual(normalizeFixState('fx-n014', null, { saved: true, steps: [0], doneOn: null }), { saved: true, steps: [0], doneOn: null });
  for (const follow of [{ kind: 'later', on: '2026-12-07', since: '2026-12-04' }, { kind: 'waiting', on: '2026-12-01', since: '2026-12-04' }, { kind: 'waiting', on: '2027-03-01', since: '2026-12-04' }, { kind: 'waiting', on: '2026-12-07' }])
    assert.equal(normalizeFixState('fx-n014', null, { saved: false, steps: [], doneOn: null, follow }), null, JSON.stringify(follow));
  assert.equal(normalizeFixState('fx-n014', null, { saved: true, steps: [], doneOn: null, touchedOn: 'hôm qua' }), null);
  // Đang làm dở: có bước, có hẹn hoặc phiếu đang điền; bài đã xong thì không tính. Bài có hẹn xếp trước.
  const stepped = toggleFixStep(emptyFixState(), 1, other.steps.length, '2026-12-04');
  assert.equal(stepped.touchedOn, '2026-12-04');
  const all = fixStates([fixChange(other, stepped), change]);
  const slips = new Map([['fs-r03-01', { values: ['500.000'], checks: [], choices: [-1], updatedOn: '2026-12-03' }]]);
  assert.deepEqual(fixesInProgress(all, slips).map(p => [p.fix.ref, p.tab]), [['N014', 'steps'], ['R06-02', 'steps'], ['R03-01', 'slip']]);
  assert.equal(fixesInProgress(new Map([[fixStateId(other), { ...stepped, doneOn: '2026-12-04' }]]), new Map()).length, 0);
  // Lời hỏi lại: chỉ là bản nháp có chỗ để người dùng điền.
  const d = followDraft(fix, s.follow);
  assert.equal(d.scenario, 'landlord'); assert.match(d.text, /\[việc\][^]*4\/12/);
  assert.equal(followDraft(other, s.follow).scenario, 'support');
  // Gắn vào Hôm nay và Soạn lời.
  assert.match(src('components/today-life-cards.tsx'), /<FixFollowTodayCard today=\{today\} onOpen=\{onOpenApp\} \/>/);
  // Thẻ Hôm nay chỉ tải dữ liệu Gỡ rối nhanh khi sổ có bài đã lưu hay đang làm.
  assert.match(src('components/fixes-today.tsx'), /useLazyModule\(quickFixesLoader, space\.ready && space\.items\.some\(item => item\.kind === 'fix'\), false\)\.module/);
  assert.match(src('components/fixes-today.tsx'), /fixes\.fixFollowsDue\(fixes\.fixStates\(space\.items\), today\)/);
  assert.match(src('components/fixes-today.tsx'), /if \(!space\.ready \|\| !fixes \|\| !due\.length\) return null;/);
  assert.match(src('app/page.tsx'), /if\(target\.app==='message'&&target\.draft\)\{openMiniApp\('message'/);
});

test('Trang chi tiết bài: tình huống mở bài, cách làm từng bước và khi nào gọi người giúp', async () => {
  const { toolFor } = await import('../lib/fix-tools.ts');
  for (const f of QUICK_FIXES) {
    assert.ok(f.situation.length >= 40 && f.situation.length <= 220 && f.situation !== f.outcome, f.ref);
    assert.ok(f.caution.trim().length > 10, f.ref);
    // GĐ12.2: mọi bài đều có cách làm từng bước, thời gian ước tính và thứ cần chuẩn bị; chỉ bài cần cẩn thận có mục gọi người giúp.
    assert.ok(Array.isArray(f.details) && f.details.length === f.steps.length && f.details.some(Boolean), f.ref);
    assert.ok(f.time.length >= 1 && f.time.length <= 20, f.ref);
    assert.ok(f.need.length >= 1 && f.need.length <= 3 && f.need.every(n => n.length >= 3 && n.length <= 40), f.ref);
    if (f.care) assert.ok(Array.isArray(f.help) && f.help.length >= 1 && f.help.length <= 3 && f.help.every(h => h.includes(':')), f.ref);
    else assert.equal(f.help, undefined, f.ref);
    if (f.toolStep !== undefined) assert.ok(toolFor(f.ref) && f.toolStep >= 0 && f.toolStep < f.steps.length, f.ref);
    else assert.equal(toolFor(f.ref), null, f.ref);
  }
  // Số liệu mới chỉ nằm ở bài đã có nguồn tương ứng.
  const text = ref => JSON.stringify(QUICK_FIXES.find(x => x.ref === ref));
  assert.match(text('R03-03'), /1–2 ngày[^"]*3–4 ngày[^"]*3–5 tuần/);
  assert.match(text('R12-02'), /2 giờ/);
  assert.match(text('R21-03'), /22 giờ đến 6 giờ[\s\S]*40 giờ mỗi tháng/);
  assert.match(text('R04-03'), /3 ngày làm việc/);
});

test('Chi tiết bài: bài liên quan cùng nhóm, làm lại từ đầu và chép các bước', async () => {
  const { relatedFixes, resetFixProgress, fixStepsText } = await import('../lib/quick-fixes.ts');
  for (const f of QUICK_FIXES) {
    const rel = relatedFixes(f);
    assert.ok(rel.length >= 1 && rel.length <= 3, f.ref);
    assert.ok(rel.every(r => r.group === f.group && r.ref !== f.ref), f.ref);
  }
  const fix = QUICK_FIXES.find(f => f.ref === 'R17-02');
  const start = { saved: true, steps: [0, 2], doneOn: '2026-12-12', follow: { kind: 'later', on: '2026-12-13', since: '2026-12-12' } };
  assert.deepEqual(resetFixProgress(start), { ...start, steps: [], doneOn: null });
  const text = fixStepsText(fix);
  assert.ok(text.startsWith(fix.title + '\n1. '));
  assert.ok(fix.steps.every((s, i) => text.includes(`${i + 1}. ${s}`)));
  assert.match(text, /Cách nhẹ hơn: .+\nKết quả cần có: .+\nLưu ý: .+\n— Gỡ rối nhanh · Tôi Tự Lập$/);
  const page = readFileSync(new URL('../components/fixes-workspace.tsx', import.meta.url), 'utf8');
  assert.match(page, /className="fx-article-lede">\{fix\.situation\}/);
  assert.match(page, /Khi nào dừng lại và gọi người giúp/);
  assert.match(page, /aria-expanded=\{open\} aria-controls=\{`fx-how-\$\{i\}`\}/);
});

test('Hình theo chủ đề: mọi tên hình đều có tệp 256px trong public/fix-art', () => {
  const used = new Set(QUICK_FIXES.filter(f => f.art).map(f => f.art));
  assert.ok(used.size >= 30);
  for (const slug of used) assert.ok(readFileSync(new URL(`../public/fix-art/t-${slug}.webp`, import.meta.url)).length > 2000, slug);
});

test('Hình nhóm Gỡ rối (bộ sticker Checklist): đủ 12 nhóm, ảnh 256px nền trong suốt', () => {
  const page = readFileSync(new URL('../components/fixes-workspace.tsx', import.meta.url), 'utf8');
  assert.match(page, /\/fix-art\/\$\{g\}-v4\.webp/);
  for (const g of FIX_GROUPS) assert.ok(readFileSync(new URL(`../public/fix-art/${g.id}-v4.webp`, import.meta.url)).length > 2000, g.id);
  assert.ok(fixArtSrc(QUICK_FIXES.find(f => !f.art)).endsWith('-v4.webp'));
});
