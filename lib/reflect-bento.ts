// Ký ức & bài học theo Color Bento và Calm (ScreenBench, MIT © 2026 ScreenBench): việc nổi bật hôm nay cho khối đầu trang,
// đoạn trích câu chuyện cho thẻ ký ức.

export type ReflectFocus<M, L, D> =
  | { kind: 'letter'; item: L; more: number }
  | { kind: 'memory'; item: M; more: number }
  | { kind: 'decision'; item: D; more: number }
  | { kind: 'week'; monday: string }
  | null;

/** Điều nên mở trước: thư đã đến ngày mở, rồi ngày này năm xưa, rồi quyết định đến hẹn, rồi tổng kết tuần. */
export function reflectFocus<M, L, D>(t: { memories: readonly M[]; letters: readonly L[]; decisions: readonly D[]; week: string | null }): ReflectFocus<M, L, D> {
  if (t.letters.length) return { kind: 'letter', item: t.letters[0]!, more: t.letters.length - 1 };
  if (t.memories.length) return { kind: 'memory', item: t.memories[0]!, more: t.memories.length - 1 };
  if (t.decisions.length) return { kind: 'decision', item: t.decisions[0]!, more: t.decisions.length - 1 };
  if (t.week) return { kind: 'week', monday: t.week };
  return null;
}

/** Đoạn trích ngắn của câu chuyện: gộp khoảng trắng, cắt ở ranh giới từ và thêm dấu ba chấm. */
export function storyExcerpt(story: string, max = 90): string {
  const flat = story.replace(/\s+/g, ' ').trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max), space = cut.lastIndexOf(' ');
  return (space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,.;:–-]+$/, '') + '…';
}
