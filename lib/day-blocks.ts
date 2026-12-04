// Khung giờ trong ngày (ported from the package's time_blocks and time_block_templates): xếp việc
// vào giờ cụ thể cho hôm nay hoặc ngày mai, lưu một tuần thành mẫu rồi áp lại cho tuần khác.
// A block without an end time counts as 30 minutes when checking overlaps, as in the package.
import type { BlockTemplate, BlockTemplateRow, LifeChange, LifeItem, TimeBlock } from './life-spaces.ts';
import { addDays } from './health-records.ts';

export type BlockRow = { id: string; day: string; data: TimeBlock };
type Span = { start: string; end: string | null };
const rid = (prefix: string) => prefix + Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
export const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
export const fromMin = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const ASSUMED_MINUTES = 30;
export const spanEnd = (b: Span) => b.end ? toMin(b.end) : Math.min(toMin(b.start) + ASSUMED_MINUTES, 24 * 60);
export const overlaps = (a: Span, b: Span) => toMin(a.start) < spanEnd(b) && toMin(b.start) < spanEnd(a);
export const BLOCK_SOURCE_LABELS: Record<TimeBlock['source'], string> = { habit: 'Thói quen', chore: 'Việc nhà', custom: 'Tự ghi' };

export function blocksOn(items: readonly LifeItem[], day: string): BlockRow[] {
  return items.filter(i => i.kind === 'block' && i.day === day).map(i => ({ id: i.id, day: i.day!, data: i.data as unknown as TimeBlock }))
    .sort((a, b) => a.data.start.localeCompare(b.data.start) || a.data.title.localeCompare(b.data.title, 'vi'));
}
export const blockChange = (id: string | null, day: string, block: TimeBlock): LifeChange => ({ id: id ?? rid('tb'), kind: 'block', day, data: block as unknown as Record<string, unknown> });
export const blockToggle = (row: BlockRow): LifeChange => blockChange(row.id, row.day, { ...row.data, done: !row.data.done });
export const blockDelete = (id: string): LifeChange => ({ id, deleted: true });

// Checks a new or edited block before saving; returns a Vietnamese reason when it cannot be saved.
export function blockProblem(rows: readonly BlockRow[], draft: Span & { title: string }, editingId: string | null): string | null {
  if (!draft.title.trim()) return 'Nhập nội dung khung giờ, hoặc chọn một việc gợi ý.';
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(draft.start)) return 'Chọn giờ bắt đầu.';
  if (draft.end && draft.end <= draft.start) return 'Giờ kết thúc phải sau giờ bắt đầu.';
  const clash = rows.find(r => r.id !== editingId && overlaps(r.data, draft));
  return clash ? `Trùng với “${clash.data.title}” (${clash.data.start}${clash.data.end ? '–' + clash.data.end : ''}). Đổi giờ để hai việc không chồng nhau.` : null;
}

// Where the day stands right now: the block in progress and the next one.
export function nowAndNext(rows: readonly BlockRow[], now: string) {
  const m = toMin(now);
  const current = rows.find(r => !r.data.done && toMin(r.data.start) <= m && m < spanEnd(r.data)) ?? null;
  const next = rows.find(r => !r.data.done && toMin(r.data.start) > m) ?? null;
  return { current, next };
}

// Khoảng trống ≥ 30 phút giữa hai khung giờ liên tiếp (as the package's gap suggestions).
export function blockGaps(rows: readonly BlockRow[], min = 30): { start: string; end: string; minutes: number }[] {
  const out: { start: string; end: string; minutes: number }[] = [];
  let cursor: number | null = null;
  for (const r of rows) {
    const s = toMin(r.data.start), e = spanEnd(r.data);
    if (cursor !== null && s - cursor >= min) out.push({ start: fromMin(cursor), end: fromMin(s), minutes: s - cursor });
    cursor = cursor === null ? e : Math.max(cursor, e);
  }
  return out;
}

// Mẫu tuần: blocks of the week starting on `monday`, by weekday (0 = thứ Hai).
export function weekTemplateRows(items: readonly LifeItem[], monday: string): BlockTemplateRow[] {
  const rows: BlockTemplateRow[] = [];
  for (let w = 0; w < 7; w++) for (const r of blocksOn(items, addDays(monday, w))) rows.push({ weekday: w, start: r.data.start, end: r.data.end, title: r.data.title });
  return rows.slice(0, 70);
}
export const templateViews = (items: readonly LifeItem[]) => items.filter(i => i.kind === 'tpl').map(i => ({ id: i.id, data: i.data as unknown as BlockTemplate })).sort((a, b) => a.data.name.localeCompare(b.data.name, 'vi'));
export const templateChange = (id: string | null, tpl: BlockTemplate): LifeChange => ({ id: id ?? rid('tt'), kind: 'tpl', day: null, data: tpl as unknown as Record<string, unknown> });

// Puts a template's blocks into the week starting on `monday`; a block that would overlap one already
// there (or one added earlier in the same run) is skipped and counted.
export function applyTemplate(items: readonly LifeItem[], tpl: BlockTemplate, monday: string): { changes: LifeChange[]; skipped: number } {
  const changes: LifeChange[] = [];
  let skipped = 0;
  const placed = new Map<string, Span[]>();
  for (const row of [...tpl.blocks].sort((a, b) => a.weekday - b.weekday || a.start.localeCompare(b.start))) {
    const day = addDays(monday, row.weekday);
    if (!placed.has(day)) placed.set(day, blocksOn(items, day).map(r => r.data));
    const taken = placed.get(day)!;
    if (taken.some(t => overlaps(t, row))) { skipped++; continue; }
    taken.push(row);
    changes.push(blockChange(null, day, { start: row.start, end: row.end, title: row.title, source: 'custom', sourceId: null, done: false }));
  }
  return { changes, skipped };
}

// Totals for badges and the progress screens.
export function blockStats(items: readonly LifeItem[]) {
  const blocks = items.filter(i => i.kind === 'block').map(i => i.data as unknown as TimeBlock);
  return { total: blocks.length, done: blocks.filter(b => b.done).length, days: new Set(items.filter(i => i.kind === 'block').map(i => i.day)).size };
}

// Lịch dạng Day Agenda (Motionary): vị trí dọc của đường "bây giờ" theo chiều cao từng khung (đã giãn/co).
// Trong một khung thì theo tỉ lệ thời gian đã qua của khung; giữa hai khung thì theo khoảng trống giữa chúng.
export function agendaNowY(spans: readonly Span[], heights: readonly number[], now: number, gap = 6) {
  if (!spans.length) return 0;
  const tops: number[] = [];
  let y = 0;
  for (const h of heights) { tops.push(y); y += h + gap; }
  const total = y - gap, dayEnd = Math.max(...spans.map(spanEnd)) + 30;
  let prevEnd = toMin(spans[0]!.start) - 30, prevBottom = -4;
  for (let i = 0; i < spans.length; i++) {
    const s = toMin(spans[i]!.start), e = spanEnd(spans[i]!);
    if (now < s) return prevBottom + (tops[i]! - prevBottom) * Math.max(0, (now - prevEnd) / Math.max(s - prevEnd, 1));
    if (now < e) return tops[i]! + heights[i]! * ((now - s) / Math.max(e - s, 1));
    prevEnd = Math.max(prevEnd, e); prevBottom = Math.max(prevBottom, tops[i]! + heights[i]!);
  }
  return prevBottom + (total + 4 - prevBottom) * Math.min((now - prevEnd) / Math.max(dayEnd - prevEnd, 1), 1);
}
