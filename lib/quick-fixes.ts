// Gỡ rối nhanh (GĐ11.1): tìm bài, lọc theo khu và lưu trạng thái của từng bài (đã lưu, bước đã làm, đã xử lý).
// Trạng thái nằm trong sổ "fixes" trên máy, chỉ gửi lên tài khoản khi người dùng bật lưu.
import { FIX_GROUPS, QUICK_FIXES, type FixGroup, type QuickFix } from '../content/quick-fixes.ts';
import { FIX_STATE_ID, normalizeFixState, type FixState, type LifeChange, type LifeItem } from './life-spaces.ts';

export const fixFold = (value: string) => value.toLocaleLowerCase('vi-VN').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/\s+/g, ' ').trim();
export const fixGroupLabel = (group: FixGroup) => FIX_GROUPS.find(g => g.id === group)?.label ?? '';
export const fixStateId = (fix: Pick<QuickFix, 'ref'>) => 'fx-' + fix.ref.toLowerCase();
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
  if (!next.saved && !next.steps.length && !next.doneOn) return { id, deleted: true };
  return { id, kind: 'fix', day: null, data: { saved: next.saved, steps: [...new Set(next.steps)].sort((a, b) => a - b), doneOn: next.doneOn } };
}
export const toggleFixSaved = (state: FixState): FixState => ({ ...state, saved: !state.saved });
export function toggleFixStep(state: FixState, step: number, total: number): FixState {
  if (!Number.isInteger(step) || step < 0 || step >= total) return state;
  const steps = state.steps.includes(step) ? state.steps.filter(s => s !== step) : [...state.steps, step].sort((a, b) => a - b);
  return { ...state, steps };
}
// "Đã xử lý" giữ ngày đánh dấu; bỏ đánh dấu thì xoá ngày nhưng vẫn giữ các bước đã tích.
export const toggleFixDone = (state: FixState, today: string): FixState => ({ ...state, doneOn: state.doneOn ? null : today });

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
