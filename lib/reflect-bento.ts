// Phần Thư và Bài học của trang Ký ức: việc nên mở trước, quãng đường của thư gửi tương lai và nhịp tổng kết tuần.
// Hệ màu và cách xếp thẻ của trang theo Color Bento (ScreenBench, MIT © 2026 ScreenBench).

/** Điều nên mở trước ở phần Bài học: quyết định tới hẹn nhìn lại, rồi tới tuần chưa tổng kết.
 *  Mở từ lời nhắc tổng kết tuần (`weekFirst`) thì tuần đứng trước. */
export function lessonFocus<D>(due: readonly D[], week: string | null, weekFirst = false): { kind: 'decision'; item: D; more: number } | { kind: 'week'; monday: string } | null {
  if (week && (weekFirst || !due.length)) return { kind: 'week', monday: week };
  return due.length ? { kind: 'decision', item: due[0]!, more: due.length - 1 } : null;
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
