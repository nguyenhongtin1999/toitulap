// Thư viện tự lập bày như một kệ sách: mỗi bài là một cuốn, có gáy và bìa cùng màu. Tên ngắn, nhân vật và tháng hợp ở content/library-books.ts.
import { LIBRARY, LIBRARY_TOPICS, type LibraryArticle, type LibraryTopic, type SeasonId } from '../content/library-articles.ts';
import { LIBRARY_BOOKS, LIBRARY_MONTHS } from '../content/library-books.ts';
import type { ArticleState } from './life-spaces.ts';
import { tetSeason } from './explore-season.ts';
import { currentSeason } from './library.ts';

/** Màu của từng ngăn (.lb-money… trong app/library-books.css) và nhân vật chặn sách ở cuối hàng. */
export const SHELF: Readonly<Record<LibraryTopic, { tone: string; end: string }>> = {
  'Tài chính': { tone: 'money', end: 'heo' },
  'Sức khoẻ': { tone: 'health', end: 'meo' },
  'Nhà cửa': { tone: 'home', end: 'mam' },
  'Nấu ăn': { tone: 'cook', end: 'noi' },
  'Năng suất': { tone: 'focus', end: 'cumeo' },
  'Kỹ năng sống': { tone: 'skills', end: 'gaubong' },
};
export const bookArt = (name: string) => `/explore-finds/${name}.webp`;

/** Năm màu của gáy và bìa: nền chủ đề, nhạt, đậm, sáng, gần đen. Gáy màu nào thì rút ra bìa màu đó. */
const LOOKS = ['a', 'b', 'c', 'd', 'e'] as const, BANDS = ['two', 'one', 'fine', 'low'] as const;
const WIDTHS = [46, 48, 54, 44, 50, 46, 56, 46, 52, 44, 48, 44, 54, 46, 50], HEIGHTS = [160, 148, 168, 154, 172, 142, 164, 150, 170, 156, 146, 166, 152, 162, 158];
export type Book = {
  id: string; article: LibraryArticle; topic: LibraryTopic; tone: string;
  /** Tên in trên gáy và bìa. */ short: string; /** Tên trên gáy: tên dài chia hai dòng đều nhau. */ lines: readonly string[]; /** Tên trên bìa, từng dòng, và cỡ chữ theo phần trăm bề ngang bìa. */ cover: readonly string[]; type: number; /** Tên bài, phần trước dấu hai chấm. */ head: string; /** Phần sau dấu hai chấm, hoặc câu hỏi thay cho nó. */ sub: string;
  art: string; look: typeof LOOKS[number]; band: typeof BANDS[number]; /** Bề ngang và chiều cao của gáy, tính bằng px. */ width: number; height: number; minutes: number;
};
const upper = (text: string) => text[0].toLocaleUpperCase('vi-VN') + text.slice(1);
/** Chỗ ngắt làm hai dòng gần bằng nhau nhất. */
const halves = (text: string): string[] => {
  const words = text.split(' '), uneven = (at: number) => Math.abs(words.slice(0, at).join(' ').length - words.slice(at).join(' ').length);
  const at = words.slice(1).reduce((best, _, i) => uneven(i + 1) < uneven(best) ? i + 1 : best, 1);
  return [words.slice(0, at).join(' '), words.slice(at).join(' ')];
};
/** Bề ngang một dòng chữ Dela theo cỡ chữ, đã trừ khoảng cách chữ của .lb-cover > b. Sai số chừng 3%. */
const wide = (line: string) => [...line].reduce((sum, ch) => sum - .055 + (/[ ,]/.test(ch) ? .23 : /[ijlíìỉĩị]/.test(ch) ? .34 : /[frt/1]/.test(ch) ? .54 : /m/i.test(ch) ? 1.1 : /[ưứừửữự]/.test(ch) ? .83 : /\d/.test(ch) || ch !== ch.toLowerCase() ? .91 : .73), 0);
const book = (article: LibraryArticle, order: number): Book => {
  const { id, title, topic, minutes } = article, cut = title.indexOf(': '), head = cut > 0 ? title.slice(0, cut) : title, rest = cut > 0 ? title.slice(cut + 2) : '';
  const own = LIBRARY_BOOKS[id], name = own?.[0] ?? (head.length > 11 ? halves(head).join('\n') : head), short = name.replaceAll('\n', ' '), cover = name.split('\n'), at = LIBRARY_TOPICS.indexOf(topic), look = LOOKS[(order * 3 + at) % 5];
  // Gáy màu a và e in chữ Dela, rộng hơn nên sớm phải chia hai dòng.
  const long = short.length > (look === 'a' || look === 'e' ? 14 : 17);
  return {
    id, article, topic, tone: SHELF[topic].tone, minutes, short, head, sub: rest ? upper(rest) : own?.[2] ?? '', art: bookArt(own?.[1] ?? SHELF[topic].end),
    // Tên trên bìa to hết mức mà dòng dài nhất vẫn chừa 7% bề ngang, vì mỗi trình duyệt đo chữ lệch nhau một chút.
    cover, type: Math.round(Math.min(cover.length > 2 ? 14.6 : 16.6, 76 / Math.max(...cover.map(wide))) * 10) / 10,
    look, lines: long ? halves(short) : [short], band: BANDS[(order * 2 + id.length) % 4],
    width: long ? 60 : WIDTHS[order % 15], height: long ? [168, 174, 162, 176][order % 4] : Math.min(176, Math.max(HEIGHTS[(order * 4 + at) % 15], Math.round(short.length * (look === 'a' || look === 'e' ? 8.9 : 7.6)) + 48)),
  };
};
let made: { size: number; books: Map<string, Book> } | null = null;
/** Mọi cuốn theo đúng thứ tự của Thư viện. Bản cài từ cửa hàng bớt vài bài lúc khởi động (lib/store-edition-apply.ts) nên tính lại khi số bài đổi. */
export function allBooks(): Map<string, Book> {
  if (!made || made.size !== LIBRARY.length) made = { size: LIBRARY.length, books: new Map(LIBRARY_TOPICS.flatMap(topic => LIBRARY.filter(a => a.topic === topic).map((a, order) => [a.id, book(a, order)] as const))) };
  return made.books;
}
export const topicBooks = (topic: LibraryTopic) => [...allBooks().values()].filter(b => b.topic === topic);

type States = ReadonlyMap<string, ArticleState>;
export type ShelfPick = { book: Book; /** Vì sao cuốn này đứng ở quầy: dịp nào, hay bạn đã lưu. */ why: string };
/** Dịp hợp với bài theo mùa, viết giữa câu. */
export const SEASON_TIME: Readonly<Record<SeasonId, string>> = { 'mua-mua': 'mùa mưa', tet: 'dịp Tết', 'tuu-truong': 'mùa tựu trường', 'cuoi-nam': 'dịp cuối năm' };
/** Những cuốn hợp với lúc này: bài của mùa đang diễn ra, bài Tết từ sáu tuần trước cho tới mùng 1, rồi bài hợp với tháng này. */
export function timelyBooks(today: string): ShelfPick[] {
  const season = currentSeason(today), month = Number(today.slice(5, 7)), tet = tetSeason(today), books = allBooks(), of = (id: SeasonId) => LIBRARY.filter(a => a.season === id).map(a => a.id);
  const list: [ids: readonly string[], why: string][] = [
    [season === 'tet' ? [] : of(season), upper(SEASON_TIME[season])],
    [(tet ? tet.left > 0 : month === 1) ? of('tet') : [], 'Sắp tới Tết'],
    [Object.entries(LIBRARY_MONTHS).filter(([, months]) => months.includes(month)).map(([id]) => id), `Hợp tháng ${month}`],
  ];
  return list.flatMap(([ids, why]) => ids.flatMap(id => { const book = books.get(id); return book ? [{ book, why }] : []; }));
}
/** Quầy “Nên đọc lúc này”: ba cuốn đúng dịp chưa đọc, hai cuốn bạn đã lưu, còn chỗ thì bày cuốn chưa đọc của chủ đề khác, đổi theo ngày. */
export function shelfPicks(states: States, today: string, size = 5): ShelfPick[] {
  const read = (b: Book) => !!states.get(b.id)?.readOn, books = [...allBooks().values()], timely = timelyBooks(today), fresh = timely.filter(p => !read(p.book)), out = new Map<string, ShelfPick>();
  const add = (list: readonly ShelfPick[]) => { for (const p of list) if (out.size < size && !out.has(p.book.id)) out.set(p.book.id, p); };
  add(fresh.slice(0, 3));
  add(books.filter(b => states.get(b.id)?.saved && !read(b)).slice(0, 2).map(b => ({ book: b, why: 'Bạn đã lưu' })));
  add(fresh);
  const day = Math.floor(Date.parse(today + 'T00:00:00Z') / 864e5), turn = <T,>(list: readonly T[]) => list.length ? [...list.slice(day % list.length), ...list.slice(0, day % list.length)] : [];
  for (const why of ['Bạn chưa đọc', 'Đọc lại cũng hay'] as const) {
    const left = books.filter(b => read(b) === (why !== 'Bạn chưa đọc')), taken = new Set([...out.values()].map(p => p.book.topic));
    add(turn(LIBRARY_TOPICS.filter(t => !taken.has(t))).flatMap(t => turn(left.filter(b => b.topic === t)).slice(0, 1)).map(b => ({ book: b, why })));
    add(turn(left).map(b => ({ book: b, why })));
  }
  return [...out.values()];
}
/** Hai chữ cuối ngắn đi cùng nhau để không có dòng nào chỉ còn một chữ. */
export const tie = (text: string, limit = 10) => { const words = text.split(' '), n = words.length; return n > 2 && words[n - 1].length + words[n - 2].length < limit ? words.slice(0, -1).join(' ') + '\u00a0' + words[n - 1] : text; };
/** Cỡ chữ theo độ dài: lấy cỡ của bậc đầu tiên mà chữ còn vừa. */
export const fitSize = (text: string, steps: readonly (readonly [upTo: number, size: number])[]) => (steps.find(([upTo]) => text.length <= upTo) ?? steps[steps.length - 1])[1];
