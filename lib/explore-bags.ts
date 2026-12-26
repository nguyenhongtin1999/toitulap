import { EXPLORE_EDITORIAL, EXPLORE_PODCASTS, EXPLORE_VIDEOS } from '../content/explore-catalog.ts';
import { FINDS, TOPIC_ROOMS } from '../content/explore-finds.ts';
import { formOf } from './explore-finds.ts';
import { inSeason } from './explore-season.ts';
import { dayKey } from './habits.ts';

export type BagKind = 'read' | 'watch' | 'listen';
/** Một món trong túi: bài viết, video hoặc podcast có thật trong Khám phá. */
export type BagItem = { id: string; kind: BagKind; title: string; meta: string; intro: string; image: string; alt: string; topic: string; /** Nhân vật ló ra khỏi túi khi xé trúng, cũng là hình trên thẻ và ở đầu bảng. */ art: string; /** Độ dài của video hay podcast. */ minutes?: number; /** Tên gọi khi xé trúng: “một phép tính nhỏ”, “một video”. */ found: string; /** Chữ trên nút mở. */ now: string };

const reads: BagItem[] = EXPLORE_EDITORIAL.map(item => ({ id: item.id, kind: 'read', title: item.title, meta: formOf(FINDS[item.id]).use, intro: item.intro, image: item.image, alt: item.alt, topic: item.topic, art: FINDS[item.id]?.art || item.image, found: formOf(FINDS[item.id]).found, now: formOf(FINDS[item.id]).now }));
const watches: BagItem[] = EXPLORE_VIDEOS.map(item => ({ id: item.id, kind: 'watch', title: item.title, meta: item.creator, intro: item.description, image: item.image, alt: item.alt, topic: item.topic, art: item.image, minutes: item.minutes, found: `một video ${item.minutes} phút`, now: 'Xem ngay' }));
const listens: BagItem[] = EXPLORE_PODCASTS.map(item => ({ id: item.id, kind: 'listen', title: item.episode, meta: item.name, intro: item.description, image: item.image, alt: item.alt, topic: item.topic, art: item.image, minutes: item.minutes, found: `một tập podcast ${item.minutes} phút`, now: 'Nghe ngay' }));
/** Chia bài theo lượt, mỗi lượt mỗi chủ đề một bài, để hai món liền nhau không cùng chủ đề. */
const byTurns = (items: readonly BagItem[]) => { const topics = [...new Set(items.map(item => item.topic))], seen = new Map<string, number>(); return items.map(item => { const turn = seen.get(item.topic) || 0; seen.set(item.topic, turn + 1); return { item, at: turn * topics.length + topics.indexOf(item.topic) }; }).sort((a, b) => a.at - b.at).map(({ item }) => item); };
/** Trải đều bài viết, video và podcast, để hai lần xé liền nhau hiếm khi ra cùng một loại. */
export const BAG_ITEMS: readonly BagItem[] = [byTurns(reads), watches, listens].flatMap(list => list.map((item, index) => ({ item, at: (index + .5) / list.length }))).sort((a, b) => a.at - b.at).map(({ item }) => item);
/** Các món đang bày vào ngày `today`: hết mùa thì món của túi Tết không ra nữa, ai đã lưu vẫn mở được. */
export const bagsOn = (today = dayKey(new Date())) => BAG_ITEMS.filter(item => inSeason(item.topic, today));
export const bagsOf = (kind: BagKind, items: readonly BagItem[] = BAG_ITEMS) => items.filter(item => item.kind === kind);
export const bagsAbout = (topic: string) => BAG_ITEMS.filter(item => item.topic === topic);
/** Món của túi khác cũng hợp với túi này (TOPIC_ROOMS, mục also). */
export const bagsNear = (topic: string) => (TOPIC_ROOMS[topic]?.also || []).flatMap(id => BAG_ITEMS.find(item => item.id === id) ?? []);

/** Các màu của túi Hôm nay, cũng là tên ảnh trong public/explore-bags/. Ảnh nào cũng cùng dáng, khít nhau từng điểm, nên đường xé và miệng túi dùng chung số đo. */
export const BAG_LOOKS = ['today', 'today-yellow', 'today-blue', 'today-pink', 'today-green', 'today-sky', 'today-violet', 'today-lime'] as const;
export type BagLook = typeof BAG_LOOKS[number];
/** Màu của túi kế tiếp: ngẫu nhiên, trừ các màu vừa ra ở ba túi gần nhất. */
export function nextBagLook(recent: readonly BagLook[], random: () => number = Math.random): BagLook {
  const fresh = BAG_LOOKS.filter(look => !recent.slice(-3).includes(look));
  return fresh[Math.floor(random() * fresh.length)];
}

const gcd = (a: number, b: number): number => b ? gcd(b, a % b) : a;
/** Số thứ tự của ngày theo giờ Việt Nam. */
export const bagDay = (time = Date.now()) => Math.floor((time + 7 * 3_600_000) / 86_400_000);
/** Món nhận được ở lần xé thứ `turn` trong ngày. Mỗi ngày bắt đầu từ một món khác, ra hết các món rồi mới lặp lại. */
export function bagPick(day: number, turn: number, items: readonly BagItem[] = BAG_ITEMS): BagItem {
  const total = items.length, steps = Array.from({ length: total }, (_, step) => step + 1).filter(step => gcd(step, total) === 1);
  const at = (value: number) => ((value % total) + total) % total;
  return items[at(day + turn * steps[((day % steps.length) + steps.length) % steps.length])];
}
