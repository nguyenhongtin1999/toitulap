// Cam kết tuần (ported from weekly_commitments): đầu tuần tự viết một câu cam kết, chọn mảng điểm
// và mốc cần đạt; cuối tuần điểm của mảng đó cho biết đã giữ lời hay chưa. Scores are read from the
// books each time, so a late entry for that week still counts.
import type { LifeChange, WeekCommitment } from './life-spaces.ts';
import { addDays } from './health-records.ts';
import { AREAS, mondayOf, scoreWeek, type ScoreBooks } from './self-score.ts';

export const COMMIT_TARGETS = [60, 70, 80] as const;
export const COMMIT_EXAMPLES: Record<WeekCommitment['area'], string> = {
  habits: 'Tuần này mình điểm danh thói quen đủ 5 ngày.',
  money: 'Tuần này mình ghi mọi khoản chi và không mua đồ ngoài kế hoạch.',
  home: 'Tuần này mình làm việc nhà ngay khi đến hạn.',
  health: 'Tuần này mình ngủ trước 23 giờ ít nhất 4 tối.',
  learning: 'Tuần này mình đọc 20 phút mỗi tối.',
};
export const commitId = (monday: string) => `ck-${monday.replace(/-/g, '')}`;
export const commitChange = (monday: string, c: WeekCommitment): LifeChange => ({ id: commitId(monday), kind: 'commit', day: null, data: c as unknown as Record<string, unknown> });
export const commitDelete = (monday: string): LifeChange => ({ id: commitId(monday), deleted: true });
export const areaLabel = (area: WeekCommitment['area']) => AREAS.find(a => a.key === area)?.label ?? area;

const scoreOf = (b: ScoreBooks, monday: string, area: WeekCommitment['area'], today: string) => scoreWeek(b, monday, today).areas.find(a => a.key === area)?.score ?? null;
export type CommitHistory = { monday: string; c: WeekCommitment; final: number | null; met: boolean };
export function commitView(b: ScoreBooks, today: string) {
  const monday = mondayOf(today);
  const rows = (b.goals ?? []).filter(i => i.kind === 'commit').map(i => ({ monday: `${i.id.slice(3, 7)}-${i.id.slice(7, 9)}-${i.id.slice(9, 11)}`, c: i.data as unknown as WeekCommitment }));
  const now = rows.find(r => r.monday === monday) ?? null;
  const score = now ? scoreOf(b, monday, now.c.area, today) : null;
  const history: CommitHistory[] = rows.filter(r => r.monday < monday).map(r => { const final = scoreOf(b, r.monday, r.c.area, today); return { ...r, final, met: final !== null && final >= r.c.target }; })
    .sort((a, c) => c.monday.localeCompare(a.monday));
  return {
    monday, sunday: addDays(monday, 6), daysLeft: Math.round((Date.parse(addDays(monday, 6) + 'T00:00:00Z') - Date.parse(today + 'T00:00:00Z')) / 86400000),
    current: now ? { ...now.c, score, met: score !== null && score >= now.c.target } : null,
    history: history.slice(0, 8), metCount: history.filter(h => h.met).length, pastCount: history.length,
  };
}
// One line for the weekly letter: how the commitment of the week starting on `monday` turned out.
export function commitLine(b: ScoreBooks, monday: string, today: string): string | null {
  const row = (b.goals ?? []).find(i => i.kind === 'commit' && i.id === commitId(monday));
  if (!row) return null;
  const c = row.data as unknown as WeekCommitment, final = scoreOf(b, monday, c.area, today);
  if (final === null) return `Về cam kết tuần “${c.text}”: mảng ${areaLabel(c.area).toLowerCase()} chưa có dữ liệu để tính.`;
  return final >= c.target
    ? `Về cam kết tuần “${c.text}”: bạn đã giữ lời, mảng ${areaLabel(c.area).toLowerCase()} đạt ${final} điểm, qua mốc ${c.target}.`
    : `Về cam kết tuần “${c.text}”: mảng ${areaLabel(c.area).toLowerCase()} được ${final} điểm, chưa tới mốc ${c.target}. Tuần sau chọn mốc vừa sức hơn cũng là một cách giữ lời.`;
}
