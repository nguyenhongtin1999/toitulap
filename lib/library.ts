// Thư viện tự lập: lọc bài theo chủ đề, mùa, từ khoá; ghi bài đã đọc và bài lưu để đọc sau.
import type { ArticleState, LifeChange, LifeItem } from './life-spaces.ts';
import { LIBRARY, LIBRARY_ALIASES, LIBRARY_TOPICS, seasonForMonth, type LibraryArticle, type LibraryTopic, type SeasonId } from '../content/library-articles.ts';

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase();
/** Reading state per article. A record kept under an id that was merged into another article (LIBRARY_ALIASES) counts for
 *  the article that now carries its content: saved if either is saved, read on the article's own date when it has one. */
export function articleStates(items: readonly LifeItem[]) {
  const states = new Map(items.filter(i => i.kind === 'artread').map(i => [i.id.slice(3), i.data as unknown as ArticleState]));
  for (const [old, id] of Object.entries(LIBRARY_ALIASES)) {
    const was = states.get(old);
    if (!was) continue;
    states.delete(old);
    const cur = states.get(id);
    states.set(id, cur ? { saved: cur.saved || was.saved, readOn: cur.readOn ?? was.readOn } : was);
  }
  return states;
}
/** Records still kept under the old ids of an article: removed together with a change to that article, so the old record
 *  cannot bring a bookmark or read mark back after the reader clears it. */
export const aliasRecordDeletes = (items: readonly LifeItem[], id: string): LifeChange[] =>
  Object.entries(LIBRARY_ALIASES).filter(([old, to]) => to === id && items.some(i => i.id === `ar-${old}`)).map(([old]) => ({ id: `ar-${old}`, deleted: true }));
export const articleChange = (id: string, state: ArticleState): LifeChange => !state.saved && !state.readOn ? { id: `ar-${id}`, deleted: true } : { id: `ar-${id}`, kind: 'artread', day: null, data: state as unknown as Record<string, unknown> };
export const toggleRead = (states: Map<string, ArticleState>, id: string, today: string) => { const cur = states.get(id) ?? { saved: false, readOn: null }; return articleChange(id, { ...cur, readOn: cur.readOn ? null : today, saved: cur.readOn ? cur.saved : false }); };
export const toggleSaved = (states: Map<string, ArticleState>, id: string) => { const cur = states.get(id) ?? { saved: false, readOn: null }; return articleChange(id, { ...cur, saved: !cur.saved }); };
export const currentSeason = (today: string): SeasonId => seasonForMonth(Number(today.slice(5, 7)) || 1);
/** The "Trong bài này" lines for an article: its section headings, in reading order. */
export const articlePoints = (article: LibraryArticle): readonly string[] => article.sections.map(s => s.heading);

export type LibraryFilter = { topic: LibraryTopic | null; season: SeasonId | null; saved: boolean; unread: boolean; query: string };
export function filterLibrary(states: Map<string, ArticleState>, f: LibraryFilter): LibraryArticle[] {
  const q = fold(f.query.trim());
  return LIBRARY.filter(a => (!f.topic || a.topic === f.topic) && (!f.season || a.season === f.season) && (!f.saved || states.get(a.id)?.saved) && (!f.unread || !states.get(a.id)?.readOn)
    && (!q || fold(a.title).includes(q) || a.body.some(p => fold(p).includes(q)) || a.sections.some(s => fold(s.heading).includes(q))));
}
export function libraryProgress(states: Map<string, ArticleState>) {
  const read = LIBRARY.filter(a => states.get(a.id)?.readOn);
  return { read: read.length, total: LIBRARY.length, saved: LIBRARY.filter(a => states.get(a.id)?.saved).length, topics: LIBRARY_TOPICS.map(t => ({ topic: t, read: read.filter(a => a.topic === t).length, total: LIBRARY.filter(a => a.topic === t).length })) };
}
// Bài kế tiếp cùng chủ đề mà bạn chưa đọc; hết thì bài chưa đọc bất kỳ.
export function nextArticle(states: Map<string, ArticleState>, current: LibraryArticle) {
  const unread = (a: LibraryArticle) => a.id !== current.id && !states.get(a.id)?.readOn;
  return LIBRARY.find(a => a.topic === current.topic && unread(a)) ?? LIBRARY.find(unread) ?? null;
}
// Gợi ý đầu trang: bài theo mùa hiện tại chưa đọc, rồi bài đã lưu.
export function seasonPicks(states: Map<string, ArticleState>, today: string) {
  const season = currentSeason(today);
  return LIBRARY.filter(a => a.season === season).sort((a, b) => Number(!!states.get(a.id)?.readOn) - Number(!!states.get(b.id)?.readOn));
}
// Counts every read record, including ones kept under an article id merged in 12/2026, so earlier reading still counts.
export const readCount = (items: readonly LifeItem[]) => items.filter(i => i.kind === 'artread' && (i.data as unknown as ArticleState).readOn).length;
export const readTopics = (items: readonly LifeItem[]) => { const states = articleStates(items); return new Set(LIBRARY.filter(a => states.get(a.id)?.readOn).map(a => a.topic)).size; };
