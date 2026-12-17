// Gỡ rối nhanh (GĐ11.1): tìm bài, lọc theo khu và lưu trạng thái của từng bài (đã lưu, bước đã làm, đã xử lý).
// Trạng thái nằm trong sổ "fixes" trên máy, chỉ gửi lên tài khoản khi người dùng bật lưu.
import { FIX_GROUPS, QUICK_FIXES, type FixGroup, type QuickFix } from '../content/quick-fixes.ts';
import { FIX_FOLLOW_MAX_DAYS, FIX_STATE_ID, normalizeFixState, type FixFollow, type FixState, type LifeChange, type LifeItem, type SlipState } from './life-spaces.ts';
import { isPlayEdition, playKeepsFix } from './store-edition.ts';

// Bản Google Play ẩn vài bài thuộc nhóm Y tế. Dữ liệu Gỡ rối nhanh nằm ngoài gói chính và chỉ được tải sau khi app đã chọn bản
// (lib/store-edition-apply.ts chạy lúc khởi động), nên lọc ngay lúc tải. Trong app, mọi nơi đọc QUICK_FIXES đều nhập tệp này
// (Gỡ rối nhanh nhập cả hai, tệp này chạy trước khi màn hình vẽ), nên đều thấy cùng một bản đã lọc.
if (isPlayEdition()) QUICK_FIXES.splice(0, QUICK_FIXES.length, ...QUICK_FIXES.filter(fix => playKeepsFix(fix.ref)));

export const fixFold = (value: string) => value.toLocaleLowerCase('vi-VN').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/\s+/g, ' ').trim();
export const fixGroupLabel = (group: FixGroup) => FIX_GROUPS.find(g => g.id === group)?.label ?? '';
export const fixStateId = (fix: Pick<QuickFix, 'ref'>) => 'fx-' + fix.ref.toLowerCase();
// Hình theo chủ đề của bài (lấy từ bộ hình 3D sẵn có); bài chưa có thì dùng hình nhóm.
export const fixArtSrc = (fix: QuickFix) => fix.art ? `/fix-art/t-${fix.art}.webp` : `/fix-art/${fix.group}-v4.webp`;
export const fixByRef = (ref: string) => QUICK_FIXES.find(f => f.ref.toLowerCase() === ref.toLowerCase()) ?? null;
export const fixesForApp = (app: string, list: readonly QuickFix[] = QUICK_FIXES) => list.filter(f => f.app === app);

const haystacks = new Map<string, { title: string; all: string }>();
function hay(fix: QuickFix) {
  let found = haystacks.get(fix.ref);
  if (!found) {
    found = { title: fixFold(fix.title), all: fixFold([fix.title, fixGroupLabel(fix.group), ...(fix.tags ?? []), ...fix.steps, fix.light, fix.outcome].join(' ')) };
    haystacks.set(fix.ref, found);
  }
  return found;
}

// Every word must appear; bài có từ khoá ngay trong tiêu đề được xếp trước.
export function findQuickFixes(query: string, list: readonly QuickFix[] = QUICK_FIXES) {
  const terms = fixFold(query).split(' ').filter(Boolean);
  if (!terms.length) return [...list];
  return list.map((fix, index) => ({ fix, index, h: hay(fix) }))
    .filter(r => terms.every(t => r.h.all.includes(t)))
    .map(r => ({ ...r, score: terms.filter(t => r.h.title.includes(t)).length }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(r => r.fix);
}

export function fixStates(items: readonly LifeItem[]) {
  const map = new Map<string, FixState>();
  for (const item of items) if (item.kind === 'fix' && FIX_STATE_ID.test(item.id)) {
    const state = normalizeFixState(item.id, item.day, item.data);
    if (state) map.set(item.id, state);
  }
  return map;
}
export const emptyFixState = (): FixState => ({ saved: false, steps: [], doneOn: null });
export const fixStateOf = (states: ReadonlyMap<string, FixState>, fix: QuickFix) => states.get(fixStateId(fix)) ?? emptyFixState();

// Một bài không còn gì để nhớ thì xoá hẳn khỏi sổ.
export function fixChange(fix: QuickFix, next: FixState): LifeChange {
  const id = fixStateId(fix);
  if (!next.saved && !next.steps.length && !next.doneOn && !next.follow) return { id, deleted: true };
  return { id, kind: 'fix', day: null, data: { saved: next.saved, steps: [...new Set(next.steps)].sort((a, b) => a - b), doneOn: next.doneOn, ...(next.follow ? { follow: next.follow } : {}), ...(next.touchedOn ? { touchedOn: next.touchedOn } : {}) } };
}
export const toggleFixSaved = (state: FixState): FixState => ({ ...state, saved: !state.saved });
// GĐ12 · Trang chi tiết bài: làm lại từ đầu (giữ "Đã lưu" và hẹn làm tiếp), bài liên quan cùng nhóm, chép các bước thành chữ.
export const resetFixProgress = (state: FixState): FixState => ({ ...state, steps: [], doneOn: null });
export function relatedFixes(fix: QuickFix, list: readonly QuickFix[] = QUICK_FIXES, n = 3) {
  const tags = new Set(fix.tags ?? []);
  return list.filter(f => f.ref !== fix.ref && f.group === fix.group)
    .map((f, i) => ({ f, i, score: (f.tags ?? []).filter(t => tags.has(t)).length * 2 + (fix.app && f.app === fix.app ? 1 : 0) }))
    .sort((a, b) => b.score - a.score || a.i - b.i).slice(0, n).map(r => r.f);
}
export function fixStepsText(fix: QuickFix) {
  return [fix.title, ...fix.steps.map((step, i) => `${i + 1}. ${step}`), `Cách nhẹ hơn: ${fix.light}`, `Kết quả cần có: ${fix.outcome}`,
    ...(fix.caution ? [`Lưu ý: ${fix.caution}`] : []), '— Gỡ rối nhanh · Tôi Tự Lập'].join('\n');
}
export function toggleFixStep(state: FixState, step: number, total: number, today?: string): FixState {
  if (!Number.isInteger(step) || step < 0 || step >= total) return state;
  const steps = state.steps.includes(step) ? state.steps.filter(s => s !== step) : [...state.steps, step].sort((a, b) => a - b);
  return { ...state, steps, ...(today ? { touchedOn: today } : {}) };
}
// "Đã xử lý" giữ ngày đánh dấu và bỏ hẹn làm tiếp; bỏ đánh dấu thì xoá ngày nhưng vẫn giữ các bước đã tích.
export function toggleFixDone(state: FixState, today: string): FixState {
  if (state.doneOn) return { ...state, doneOn: null };
  const { follow: _drop, ...rest } = state;
  void _drop;
  return { ...rest, doneOn: today };
}

// GĐ11.6 · Làm tiếp: người dùng tự chọn ngày; chỉ việc đã đến ngày hẹn mới lên Hôm nay.
export const addDays = (day: string, n: number) => new Date(Date.parse(day + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
const gapDays = (from: string, to: string) => Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86400000);
export const FOLLOW_CHOICES: { id: string; label: string; kind: FixFollow['kind']; days: number }[] = [
  { id: 'tomorrow', label: 'Làm tiếp ngày mai', kind: 'continue', days: 1 },
  { id: 'week', label: 'Làm tiếp tuần sau', kind: 'continue', days: 7 },
  { id: 'waiting', label: 'Đang chờ phản hồi, hỏi lại sau 3 ngày', kind: 'waiting', days: 3 },
];
export function setFixFollow(state: FixState, kind: FixFollow['kind'], days: number, today: string): FixState {
  const n = Math.min(FIX_FOLLOW_MAX_DAYS, Math.max(1, Math.round(days)));
  return { ...state, doneOn: null, follow: { kind, on: addDays(today, n), since: today } };
}
export function clearFixFollow(state: FixState): FixState {
  const { follow: _drop, ...rest } = state;
  void _drop;
  return rest;
}
// "Dời sang mai": giữ loại hẹn và ngày bắt đầu chờ.
export function snoozeFixFollow(state: FixState, today: string): FixState {
  if (!state.follow) return state;
  const on = addDays(today, 1);
  return { ...state, follow: { ...state.follow, on, since: gapDays(state.follow.since, on) > FIX_FOLLOW_MAX_DAYS ? today : state.follow.since } };
}
export type FixFollowView = { fix: QuickFix; state: FixState; follow: FixFollow; late: number };
export function fixFollowsDue(states: ReadonlyMap<string, FixState>, today: string, list: readonly QuickFix[] = QUICK_FIXES): FixFollowView[] {
  return list.flatMap(fix => {
    const state = states.get(fixStateId(fix)), follow = state?.follow;
    return state && follow && !state.doneOn && follow.on <= today ? [{ fix, state, follow, late: gapDays(follow.on, today) }] : [];
  }).sort((a, b) => a.follow.on.localeCompare(b.follow.on) || a.fix.title.localeCompare(b.fix.title, 'vi'));
}
// Bài đang làm dở: chưa đánh dấu xong mà đã tích bước, đã hẹn làm tiếp hoặc đã điền phiếu.
export type FixProgress = { fix: QuickFix; state: FixState; slip: boolean; tab: 'steps' | 'slip' };
const slipStarted = (slip: SlipState | undefined) => !!slip && (slip.values.some(v => v.trim()) || slip.checks.length > 0 || slip.choices.some(c => c >= 0));
export function fixesInProgress(states: ReadonlyMap<string, FixState>, slips: ReadonlyMap<string, SlipState>, list: readonly QuickFix[] = QUICK_FIXES): FixProgress[] {
  return list.flatMap(fix => {
    const state = fixStateOf(states, fix), slipState = slips.get(slipKey(fix)), slip = slipStarted(slipState);
    if (state.doneOn || !(state.steps.length || state.follow || slip)) return [];
    return [{ fix, state, slip, tab: (!state.steps.length && slip ? 'slip' : 'steps') as FixProgress['tab'], at: state.touchedOn ?? slipState?.updatedOn ?? state.follow?.since ?? '' }];
  }).sort((a, b) => (a.state.follow?.on ?? '9999').localeCompare(b.state.follow?.on ?? '9999') || b.at.localeCompare(a.at) || a.fix.title.localeCompare(b.fix.title, 'vi'))
    .map(({ fix, state, slip, tab }) => ({ fix, state, slip, tab }));
}
// Lời hỏi lại khi đang chờ phản hồi: chỉ là bản nháp để người dùng sửa và tự gửi.
const FOLLOW_SCENARIO: Record<string, string> = { N004: 'landlord', N014: 'landlord', N015: 'landlord', N028: 'landlord', N012: 'roommate', N013: 'roommate', N038: 'reschedule', N021: 'work' };
export function followDraft(fix: QuickFix, follow: FixFollow) {
  const scenario = FOLLOW_SCENARIO[fix.ref] ?? 'support', when = `${Number(follow.since.slice(8, 10))}/${Number(follow.since.slice(5, 7))}`;
  const text = scenario === 'landlord' || scenario === 'work'
    ? `Em chào anh/chị. Em hỏi lại về [việc] em đã nhắn hôm ${when}. Anh/chị xem giúp em khi tiện và báo em một câu nhé. Em cảm ơn.`
    : `Mình hỏi lại về [việc] mình đã nhắn hôm ${when}. Bạn xem giúp mình khi tiện và báo mình một câu nhé. Cảm ơn bạn.`;
  return { scenario, text };
}

export type FixFilter = { query: string; group: FixGroup | null; saved: boolean; app: string | null };
export const NO_FIX_FILTER: FixFilter = { query: '', group: null, saved: false, app: null };
// "Đã lưu" gồm bài đã lưu và bài có phiếu đã lưu.
const slipKey = (fix: QuickFix) => 'fs-' + fix.ref.toLowerCase();
const kept = (fix: QuickFix, states: ReadonlyMap<string, FixState>, slips: ReadonlyMap<string, unknown>) => fixStateOf(states, fix).saved || slips.has(slipKey(fix));
export function filterFixes(filter: FixFilter, states: ReadonlyMap<string, FixState>, list: readonly QuickFix[] = QUICK_FIXES, slips: ReadonlyMap<string, unknown> = new Map()) {
  return findQuickFixes(filter.query, list).filter(f => (!filter.group || f.group === filter.group) && (!filter.app || f.app === filter.app) && (!filter.saved || kept(f, states, slips)));
}

// Lối vào từ nơi khác: "saved", "g:<khu>", "app:<ứng dụng>", "fix:<mã bài>".
export type FixLaunch = { filter: FixFilter; open: string | null };
export function parseFixLaunch(view: string | null | undefined): FixLaunch {
  const filter = { ...NO_FIX_FILTER };
  if (!view) return { filter, open: null };
  if (view === 'saved') return { filter: { ...filter, saved: true }, open: null };
  const [kind, value = ''] = view.split(':', 2);
  if (kind === 'g' && FIX_GROUPS.some(g => g.id === value)) return { filter: { ...filter, group: value as FixGroup }, open: null };
  if (kind === 'app' && /^[a-zA-Z]{2,20}$/.test(value) && fixesForApp(value).length) return { filter: { ...filter, app: value }, open: null };
  if (kind === 'fix') { const fix = fixByRef(value); return { filter, open: fix ? fix.ref : null }; }
  return { filter, open: null };
}

export function fixSummary(states: ReadonlyMap<string, FixState>, list: readonly QuickFix[] = QUICK_FIXES, slipMap: ReadonlyMap<string, unknown> = new Map()) {
  let saved = 0, done = 0, slips = 0, keptCount = 0;
  for (const fix of list) { const s = fixStateOf(states, fix); if (s.saved) saved++; if (s.doneOn) done++; if (slipMap.has(slipKey(fix))) slips++; if (kept(fix, states, slipMap)) keptCount++; }
  return { total: list.length, saved, done, slips, kept: keptCount };
}
