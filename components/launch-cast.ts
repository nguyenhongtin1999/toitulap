/* Nhân vật và đồ vật nhỏ trong kho màn hình khởi động: Cò Vàng, mèo ngủ, chậu cây, đèn bàn, trời sao. Đều vẽ phẳng, chân chạm gốc toạ độ của nhóm bọc nó. */
import { H, PI, W, add, disc, dice, move, n, part, put, shape, show, sin, stand, stroke, clamp, type LaunchTheme } from './launch-kit';

/** Màu của đồ vật, ban ngày và ban đêm. */
export const PAINT = {
  light: { ink: '#15181f', white: '#ffffff', coral: '#ff7a45', coralDeep: '#e5602c', coralSoft: '#ffa47c', leaf: '#4f9d6b', leafDeep: '#3b7f54', leafSoft: '#86cda0', navy: '#34457e', navySoft: '#4a5d9e', wood: '#c98a45', woodDeep: '#a96e30', amber: '#f2b400', shade: '#8a5a00', cat: '#ffffff', catPatch: '#ff9d57', catTail: '#f08a45', catEdge: '#f0d9b0' },
  dark: { ink: '#0b1020', white: '#e9edfb', coral: '#e2643a', coralDeep: '#b0451f', coralSoft: '#f08a62', leaf: '#3f8262', leafDeep: '#2f6a50', leafSoft: '#5fa683', navy: '#4a5d9e', navySoft: '#6478ba', wood: '#8a5a32', woodDeep: '#5f3b1e', amber: '#e0a200', shade: '#04060f', cat: '#f3ecdd', catPatch: '#f2935a', catTail: '#d97c42', catEdge: '#d9c39a' },
} as const;
export const MOON = 'M8-20.5A22 22 0 1 1-20.6 7.6 18 18 0 0 0 8-20.5Z';
export const CLOUD = 'M-34 12C-44 12-47-1-36-4C-37-17-20-22-13-13C-8-25 12-24 15-11C25-17 38-10 35 0C44 1 43 12 34 12Z';
const STAR = 'M0-9C.8-2.4 2.4-.8 9 0 2.4.8.8 2.4 0 9-.8 2.4-2.4.8-9 0-2.4-.8-.8-2.4 0-9Z';
const WING = 'M0 0C-13 4-22 17-20 33C-16 34-13 31-12 28C-11 33-7 33-5 29C-3 32 1 30 2 25C6 16 6 7 0 0Z';

/** Cò Vàng, cao khoảng 116 điểm. Đầu, mào, mắt, mỏ và hai cánh cử động riêng; hàm nào cũng trả lại chính nó để gọi nối nhau. */
export class CoVang {
  node: SVGElement; private head: SVGElement; private crest: SVGElement; private eyes: SVGElement; private pupils: SVGElement; private lids: SVGElement; private throat: SVGElement; private beak: SVGElement; private sides: SVGElement[];
  constructor(parent: Element) {
    const node = this.node = add(parent, 'g'), rim = { stroke: '#eebb1e', 'stroke-width': 1.1 };
    stroke(node, 'M-9-24V-4M11-24V-4M-18-1L-9-5L-1-1M2-1L11-5L20-1', '#ff8a24', 4.6);
    shape(node, 'M-16-70C-19-58-35-51-35-34C-35-19-20-14 1-14C24-14 37-20 37-36C37-53 22-58 18-71Z', '#ffd21f'); shape(node, 'M-19-34C-19-46-10-52 1-52C13-52 21-46 21-34C21-23 12-17 1-17C-10-17-19-23-19-34Z', '#ffe683');
    const head = this.head = add(stand(node, 0, -46), 'g'); this.crest = shape(head, 'M-6-57C-13-67-20-66-22-62C-17-63-12-60-8-54ZM-1-58C-2-69-11-74-17-71C-10-70-6-64-5-56Z', '#f2b400'); shape(head, 'M-17 0C-15-12-13-17-15-27C-22-36-17-58 2-58C21-58 24-39 17-29C13-20 15-10 19 0V6H-17Z', '#ffd21f');
    this.eyes = add(head, 'g'); disc(this.eyes, -6.5, -41, 10, '#ffffff', rim); disc(this.eyes, 12, -43, 9.4, '#ffffff', rim);
    this.pupils = add(this.eyes, 'g'); disc(this.pupils, -4.6, -39.6, 4.6, '#15181f'); disc(this.pupils, 11.2, -41.4, 4.4, '#15181f'); disc(this.pupils, -3, -41.4, 1.5, '#ffffff'); disc(this.pupils, 12.8, -43.2, 1.4, '#ffffff');
    this.lids = stroke(head, 'M-15-41q8 8 16 .5M4-43q7.6 7.6 15-.4', '#15181f', 3, { opacity: 0 });
    this.throat = shape(head, 'M0-26C3-27 6-27 8-26C7.4-20 6.6-15.5 5.2-12.5C2.6-15.5 .8-20 0-26Z', '#d94f12', { opacity: 0 }); this.beak = shape(head, 'M-2-34C1-37 6-37.4 9-35.4C8.4-26 7.4-19 5.4-14.6C1-20-1.6-27-2-34Z', '#ff6b24');
    this.sides = [stand(node, -24, -56), stand(node, 27, -57)].map((joint, right) => { const wing = add(joint, 'g'); shape(wing, WING, '#f6bb0c', right ? { transform: 'scale(-1 1)' } : {}); return wing; });
  }
  place(x: number, y: number, size = 1, turn = 0, wide = 1, high = 1) { put(this.node, x, y, size * wide, size * high, turn); return this; }
  /** Đưa mắt nhìn sang đâu. */
  look(x: number, y: number) { move(this.pupils, `translate(${n(x)} ${n(y)})`); return this; }
  /** Mắt: 1 là mở, 0 là nhắm. */
  blink(open: number) { move(this.eyes, `translate(0 -41.5) scale(1 ${clamp(open, .06).toFixed(3)}) translate(0 41.5)`); show(this.eyes, open > .14 ? 1 : 0); show(this.lids, open > .14 ? 0 : 1); return this; }
  /** Há mỏ, từ 0 tới 1. */
  speak(open: number) { move(this.throat, `translate(0 ${n(7 * clamp(open))})`); show(this.throat, open > .04 ? 1 : 0); move(this.beak, `translate(0 -34) rotate(${n(-9 * clamp(open))}) translate(0 34)`); return this; }
  /** Nghiêng đầu. */
  tilt(turn: number) { move(this.head, `rotate(${n(turn)})`); move(this.crest, `translate(-4 -56) rotate(${n(-.7 * turn)}) translate(4 56)`); return this; }
  /** Góc của cánh trái và cánh phải. */
  wings(left: number, right: number) { move(this.sides[0], `rotate(${n(left)})`); move(this.sides[1], `rotate(${n(right)})`); return this; }
}
/** Mắt mở bao nhiêu, nếu chớp ở từng mốc. */
export const blinkAt = (time: number, moments: readonly number[]) => moments.reduce((open, at) => Math.min(open, Math.abs(time - at) / .085), 1);
/** Góc cánh phải khi vẫy chào từ lúc from: vẫy times lần, mỗi giây speed lần, biên độ reach độ. */
export const waving = (time: number, from: number, times: number, speed: number, reach: number) => { const end = from + times / speed; return -132 + (time > from ? reach * sin(2 * PI * speed * (time - from)) * (1 - part(time, end - .15, end + .05)) : 0); };

/** Mèo cuộn tròn ngủ, rộng 74 điểm. Hàm trả về cho mèo thở. */
export function sleepingCat(parent: Element, theme: LaunchTheme) {
  const paint = PAINT[theme], back = add(parent, 'g'); shape(back, 'M-27 0C-34-15-19-31 4-31C25-31 37-17 35-4C34 1 29 2 23 2H-19C-24 2-26 2-27 0Z', paint.cat); shape(back, 'M9-30.7C24-29 35.4-18 35.2-5C25-6 11-14 9-30.7Z', paint.catPatch);
  stroke(parent, 'M33-5C35 4 18 5.4-1 2.6', paint.catTail, 7); stroke(parent, 'M6 3.4L-1 2.6', paint.cat, 7);
  shape(parent, 'M-37-9C-37-14-36.4-21-35.4-24.6C-32.6-24.4-30-22-28.4-20.4C-26-21-22.6-21-20.2-20.4C-18.4-22-15.8-24.4-13-24.6C-12-21-11.4-14-11.4-9C-11.4-1.6-17 2.6-24.2 2.6C-31.4 2.6-37-1.6-37-9Z', paint.cat, { stroke: paint.catEdge }); shape(parent, 'M-14-22C-12.6-19-12.2-15-12-12C-14.6-13.6-17.4-17-18.4-19.8C-17-21-15.6-22-14-22Z', paint.catPatch);
  stroke(parent, 'M-31.4-8.6q2.4 2.6 4.8 0M-21.8-8.6q2.4 2.6 4.8 0', '#15181f', 1.5); shape(parent, 'M-25.4-5h2.4l-1.2 1.4z', '#ff7a5c');
  return (time: number) => { move(back, `scale(1 ${(1 + .028 * sin(time * 3)).toFixed(4)})`); };
}
/** Chậu lưỡi hổ và chậu trầu bà. */
export function snakePlant(parent: Element, theme: LaunchTheme, pot: string) {
  const { leaf, leafDeep } = PAINT[theme]; shape(parent, 'M-3-20C-13-28-17-40-14-52C-5-46 0-34 2-20ZM3-20C5-34 11-44 20-49C21-37 15-26 7-20Z', leaf); shape(parent, 'M0-20C-5-32-4-48 3-58C11-48 11-32 6-20Z', leafDeep); shape(parent, 'M-12 0L-15-21H18L15 0Z', pot);
}
export function pothos(parent: Element, theme: LaunchTheme, pot: string) {
  const { leaf, leafDeep } = PAINT[theme]; stroke(parent, 'M0-22C-3-36-13-44-20-48M1-22C2-42 3-52 6-60M2-22C7-34 14-38 22-42', leafDeep, 2.6);
  for (const [x, y, size, turn, colour] of [[-18, -42, .8, -38, leafDeep], [21, -37, .78, 42, leafDeep], [5, -50, 1, 8, leaf]] as const) { const blade = stand(parent, x, y, size, turn); shape(blade, 'M0 0C-16-3-23-17-19-33C-14-31-11-29-9-26C-9-31-8-36-5-41C-1-37 1-33 2-29C5-33 9-36 14-38C17-24 13-6 0 0Z', colour); stroke(blade, 'M0 0L-3-28', '#ffffff', 1.4, { opacity: .4 }); }
  shape(parent, 'M-13 0L-16-24H18L15 0Z', pot);
}
/** Đèn bàn cong cổ. */
export function deskLamp(parent: Element, theme: LaunchTheme) {
  const { coral, coralDeep } = PAINT[theme], arm = theme === 'light' ? '#15181f' : '#6478ba'; shape(parent, 'M-27 0C-27-10-16-13 0-13C16-13 27-10 27 0Z', arm); stroke(parent, 'M0-10L-20-60L14-104', arm, 6.4); disc(parent, -20, -60, 6.4, coralDeep);
  const hood = stand(parent, 16, -108, 1, -24); shape(hood, 'M-13 27A14 11 0 0 0 15 27Z', '#fff2b8', { stroke: '#fff2b8', 'stroke-width': 3 }); shape(hood, 'M-8-12H10C12-12 13-10 13-8L32 22C34 26 32 28 28 28H-26C-30 28-32 26-30 22L-11-8C-11-10-10-12-8-12Z', coral); shape(hood, 'M-28 22.4H30C32 26 31 28 28 28H-26C-30 28-31 26-28 22.4ZM-2-20H4A4 4 0 0 1 8-16V-13A4 4 0 0 1 4-9H-2A4 4 0 0 1-6-13V-16A4 4 0 0 1-2-20Z', coralDeep);
}
/** Trời sao: small ngôi sao nhỏ đứng yên, big ngôi sao to lấp lánh. avoid: những khung [trái, trên, phải, dưới] không có sao. */
export function starrySky(parent: Element, seed: number, small: number, big: number, avoid: readonly (readonly [number, number, number, number])[]) {
  const next = dice(seed), taken: [number, number, number][] = [], free = (x: number, y: number, gap: number) => avoid.every(([left, top, right, bottom]) => x <= left - gap || x >= right + gap || y <= top - gap || y >= bottom + gap) && taken.every(([sx, sy, r]) => Math.hypot(x - sx, y - sy) > r + gap), stars: { node: SVGElement; x: number; y: number; size: number; phase: number }[] = [];
  for (let tries = 0; stars.length < big && tries < 3000; tries++) { const x = 14 + next() * (W - 28), y = 14 + next() * (H - 28); if (!free(x, y, 46)) continue; taken.push([x, y, 8]); stars.push({ node: shape(parent, STAR, '#ffe9ae'), x, y, size: [.95, .75, .6][stars.length % 3], phase: next() * 6 }); }
  for (let count = 0, tries = 0; count < small && tries < 6000; tries++) { const x = next() * W, y = next() * H; if (!free(x, y, 13)) continue; taken.push([x, y, 2]); disc(parent, +n(x), +n(y), [.7, .8, .9, 1.1, 1.3][Math.floor(next() * 5)], ['#ffffff', '#dbe5ff', '#dbe5ff', '#ffe9ae'][Math.floor(next() * 4)], { opacity: n(.4 + next() * .55) }); count++; }
  return (time: number) => { for (const { node, x, y, size, phase } of stars) { const glint = .72 + .28 * sin(time * 3.1 + phase); put(node, x, y, size * (.8 + .25 * glint)); show(node, .55 + .45 * glint); } };
}
