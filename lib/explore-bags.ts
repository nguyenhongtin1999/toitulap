import { EXPLORE_EDITORIAL, EXPLORE_PODCASTS, EXPLORE_VIDEOS } from '../content/explore-catalog.ts';

export type BagKind = 'read' | 'watch' | 'listen';
/** Một món trong túi: bài viết, video hoặc podcast có thật trong Khám phá. */
export type BagItem = { id: string; kind: BagKind; title: string; meta: string; image: string; alt: string; topic: string };

const reads: BagItem[] = EXPLORE_EDITORIAL.map(item => ({ id: item.id, kind: 'read', title: item.title, meta: `${item.steps.length} bước nhỏ`, image: item.image, alt: item.alt, topic: item.topic }));
const watches: BagItem[] = EXPLORE_VIDEOS.map(item => ({ id: item.id, kind: 'watch', title: item.title, meta: item.creator, image: item.image, alt: item.alt, topic: item.topic }));
const listens: BagItem[] = EXPLORE_PODCASTS.map(item => ({ id: item.id, kind: 'listen', title: item.episode, meta: item.name, image: item.image, alt: item.alt, topic: item.topic }));
/** Xếp xen kẽ bài viết, video, podcast để hai lần xé liền nhau hiếm khi ra cùng một loại. */
export const BAG_ITEMS: readonly BagItem[] = Array.from({ length: Math.max(reads.length, watches.length, listens.length) }, (_, row) => [reads[row], watches[row], listens[row]]).flat().filter(item => !!item);
export const bagsOf = (kind: BagKind) => BAG_ITEMS.filter(item => item.kind === kind);
export const bagsAbout = (topic: string) => BAG_ITEMS.filter(item => item.topic === topic);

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
