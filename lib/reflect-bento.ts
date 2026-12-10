// Ký ức & bài học theo Color Bento và Calm (ScreenBench, MIT © 2026 ScreenBench): việc nổi bật cho khối đầu trang theo nhóm,
// đoạn trích câu chuyện, quãng đường của thư gửi tương lai và nhịp tổng kết tuần.

export type ReflectGroup = 'keep' | 'learn' | 'review';
export type ReflectFocus<M, L, D> =
  | { kind: 'letter'; item: L; more: number }
  | { kind: 'memory'; item: M; more: number }
  | { kind: 'decision'; item: D; more: number }
  | { kind: 'week'; monday: string }
  | null;

/** Điều nên mở trước trong nhóm đang xem. Ký ức: thư đến ngày mở, rồi ngày này năm xưa. Bài học: quyết định đến hẹn, rồi tổng kết tuần.
 *  Nhìn lại không có khối này vì phần Đầu tháng và Nhìn lại năm đã có đầu riêng. */
export function reflectFocus<M, L, D>(t: { memories: readonly M[]; letters: readonly L[]; decisions: readonly D[]; week: string | null }, group: ReflectGroup = 'keep'): ReflectFocus<M, L, D> {
  if (group === 'keep') {
    if (t.letters.length) return { kind: 'letter', item: t.letters[0]!, more: t.letters.length - 1 };
    if (t.memories.length) return { kind: 'memory', item: t.memories[0]!, more: t.memories.length - 1 };
  }
  if (group === 'learn') {
    if (t.decisions.length) return { kind: 'decision', item: t.decisions[0]!, more: t.decisions.length - 1 };
    if (t.week) return { kind: 'week', monday: t.week };
  }
  return null;
}

/** Đoạn trích ngắn của câu chuyện: gộp khoảng trắng, cắt ở ranh giới từ và thêm dấu ba chấm. */
export function storyExcerpt(story: string, max = 90): string {
  const flat = story.replace(/\s+/g, ' ').trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max), space = cut.lastIndexOf(' ');
  return (space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,.;:–-]+$/, '') + '…';
}

const dayNo = (day: string) => Math.round(Date.parse(day + 'T00:00:00Z') / 86_400_000);
const dayOf = (n: number) => new Date(n * 86_400_000).toISOString().slice(0, 10);

/** Thư đang khoá đã đi được bao nhiêu phần quãng đường từ ngày viết tới ngày mở (0–100). */
export function letterJourney(writtenOn: string, openOn: string, today: string): number {
  const total = dayNo(openOn) - dayNo(writtenOn);
  if (total <= 0) return 100;
  return Math.max(0, Math.min(100, Math.round((dayNo(today) - dayNo(writtenOn)) / total * 100)));
}

/** Nhịp tổng kết tuần: n tuần gần nhất (cũ tới mới, tuần cuối là tuần này) và số tuần liền đã tổng kết.
 *  Tuần này chưa tổng kết thì chưa làm đứt chuỗi: đếm từ tuần trước. */
export function weekRhythm(mondays: readonly string[], today: string, n = 8) {
  const done = new Set(mondays), t = dayNo(today), dow = (((t + 4) % 7) + 7) % 7; // 1970-01-01 là thứ Năm
  const thisMonday = t - (dow === 0 ? 6 : dow - 1);
  const weeks = Array.from({ length: n }, (_, i) => { const monday = dayOf(thisMonday - (n - 1 - i) * 7); return { monday, done: done.has(monday), current: i === n - 1 }; });
  let streak = 0;
  for (let m = done.has(dayOf(thisMonday)) ? thisMonday : thisMonday - 7; done.has(dayOf(m)); m -= 7) streak++;
  return { weeks, streak, doneCount: weeks.filter(w => w.done).length };
}
