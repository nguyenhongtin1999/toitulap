/* Bộ vẽ cho kho màn hình khởi động (components/launch-designs.ts).
 * Mỗi mẫu là một hàm theo thời gian: cho giây thứ mấy thì vẽ đúng khung hình ở giây đó, không tự đếm giờ. Nhờ vậy phát lại, dừng ở một khung hay quay thành phim đều ra cùng một hình.
 * Tên app lấy từ LAUNCH_PIECES của màn hình khởi động đang chạy: mười hai mảnh, toạ độ gốc 402.3 × 100. */
import { LAUNCH_PIECES } from './launch-screen';

export type LaunchTheme = 'light' | 'dark';
export type Draw = (time: number) => void;
/** Khung vẽ, đúng màn hình 414 × 896 điểm. */
export const W = 414, H = 896, CX = W / 2, CY = H / 2;
/** Tên app ở giữa màn hình rộng 292 điểm: mép trái, mép trên, tỉ lệ so với nét gốc. */
export const NAME = { x: 61, y: 412.07, k: 292 / 402.3 };
/** Chỗ của logo ở đầu trang Hôm nay, nơi tên app bay về. */
export const HEADER = { x: 17.9, y: 15.3, k: .1939 };
/** Ảnh trang Hôm nay nằm dưới màn hình khởi động (dữ liệu mẫu), nền trống của trang và mười hai ô ứng dụng: hàng trên chưa có biểu tượng, hàng dưới có. */
export const launchArt = (theme: LaunchTheme) => ({ home: `/launch-designs/home-${theme}-v1.webp`, ground: `/launch-designs/ground-${theme}-v1.webp`, tiles: `/launch-designs/tiles-${theme}-v1.webp` });

/* ---- Nhịp chuyển động. x là phần đã đi được, từ 0 đến 1; time tính bằng giây. */
export const { sin, cos, PI } = Math;
export const clamp = (x: number, low = 0, high = 1) => Math.min(high, Math.max(low, x));
/** Phần đã đi được của một chuyển động bắt đầu lúc from, xong lúc to. */
export const part = (time: number, from: number, to: number) => clamp((time - from) / (to - from));
export const mix = (a: number, b: number, x: number) => a + (b - a) * x;
export const slowIn = (x: number) => x * x;
export const slowOut = (x: number) => 1 - (1 - x) ** 3;
export const settle = (x: number) => 1 - (1 - x) ** 5;
export const ease = (x: number) => x < .5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2;
export const glide = (x: number) => x < .5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2;
export const overshoot = (x: number, extra = 1.7) => 1 + (extra + 1) * (x - 1) ** 3 + extra * (x - 1) ** 2;
/** Lò xo đi từ 0 tới 1: speed là số nhịp mỗi giây, damp là độ hãm. */
export function spring(time: number, speed: number, damp: number) {
  if (time <= 0) return 0;
  const pull = 2 * PI * speed, beat = pull * Math.sqrt(1 - damp * damp);
  return 1 - Math.exp(-damp * pull * time) * (cos(beat * time) + damp * pull / beat * sin(beat * time));
}
/** Rung quanh 0 rồi tắt dần. */
export const shake = (time: number, speed: number, fade: number) => time <= 0 ? 0 : Math.exp(-fade * time) * sin(2 * PI * speed * time);
/** Lên từng nấc bằng lò xo: [[0, giá trị đầu], [lúc, giá trị], …]. */
export const notches = (time: number, steps: readonly (readonly [number, number])[], speed: number, damp: number) => steps.reduce((value, [at, next], i) => i ? value + (next - steps[i - 1][1]) * spring(time - at, speed, damp) : next, 0);
/** Bật lên rồi rơi về chỗ cũ. */
const hop = (x: number, height: number) => -4 * height * clamp(x) * (1 - clamp(x));
export function blend(from: string, to: string, x: number) {
  const channel = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
  return '#' + [1, 3, 5].map(i => Math.round(mix(channel(from, i), channel(to, i), clamp(x))).toString(16).padStart(2, '0')).join('');
}
/** Dãy số ngẫu nhiên cố định theo seed, để lần nào vẽ cũng ra cùng một hình. */
export const dice = (seed: number) => () => {
  seed = seed + 0x6D2B79F5 | 0; let value = Math.imul(seed ^ seed >>> 15, 1 | seed);
  value = value + Math.imul(value ^ value >>> 7, 61 | value) ^ value; return ((value ^ value >>> 14) >>> 0) / 4294967296;
};

/* ---- Nét vẽ */
type Attrs = Record<string, string | number>;
type Box = { x: number; y: number; k: number };
export const n = (value: number) => value.toFixed(2);
export const set = <T extends Element>(node: T, attrs: Attrs) => { for (const name in attrs) node.setAttribute(name, String(attrs[name])); return node; };
export const add = (parent: Element, tag: string, attrs: Attrs = {}) => parent.appendChild(set(document.createElementNS('http://www.w3.org/2000/svg', tag), attrs));
export const move = (node: Element, transform: string) => set(node, { transform });
export const show = (node: Element, opacity: number) => set(node, { opacity: clamp(opacity).toFixed(3) });
/** Phần nằm dưới một mép sóng: sóng ở độ cao level, đáy ở floor. */
export function swell(left: number, right: number, level: number, height: number, tight: number, phase: number, floor: number, count = 26) {
  let line = `M${left} ${n(floor)}`;
  for (let i = 0; i <= count; i++) { const x = mix(left, right, i / count); line += `L${n(x)} ${n(level + height * sin(tight * x + phase))}`; }
  return line + `L${right} ${n(floor)}Z`;
}
export function rounded(x: number, y: number, width: number, height: number, radius: number) {
  const r = Math.min(radius, width / 2, height / 2), turn = (dx: number, dy: number) => `a${n(r)} ${n(r)} 0 0 1 ${n(dx)} ${n(dy)}`;
  return `M${n(x + r)} ${n(y)}h${n(width - 2 * r)}${turn(r, r)}v${n(height - 2 * r)}${turn(-r, r)}h${n(2 * r - width)}${turn(-r, -r)}v${n(2 * r - height)}${turn(r, -r)}Z`;
}

/* ---- Tên app */
/** Tâm của mười hai mảnh, theo thứ tự trong LAUNCH_PIECES. */
const CENTRES = [[30.14, 53.25], [70.5, 53.55], [80.37, 10.08], [110.26, 53.25], [174.98, 53.25], [214.81, 49.66], [196.9, 91.9], [265.37, 53.25], [311.5, 53.3], [326.11, 10.47], [311.3, 90.2], [369.96, 53.25]] as const;
const HATS = [2, 9];
/** Tám chữ, mỗi chữ kèm mũ và dấu của nó: nét vẽ và tâm. */
export const LETTERS = ([[[0], 30.14, 53.2], [[1, 2], 70.5, 46], [[3], 110.26, 53.2], [[4], 174.98, 53.2], [[5, 6], 214.81, 54], [[7], 265.37, 53.2], [[8, 9, 10], 314.6, 50], [[11], 369.96, 53.2]] as const).map(([pieces, cx, cy]) => ({ shape: pieces.map(piece => LAUNCH_PIECES[piece]).join(''), cx, cy }));
/** Nét của cả tên app. */
export const FULL_NAME = LAUNCH_PIECES.join('');

/** Tên app tách thành mười hai mảnh, mỗi mảnh cử động riêng quanh tâm của nó. */
export class Lettering {
  node: SVGElement; private pieces: SVGElement[];
  constructor(parent: Element, fill: string, more: Attrs = {}) {
    this.node = add(parent, 'g');
    this.pieces = LAUNCH_PIECES.map(shape => { const piece = add(this.node, 'g'); add(piece, 'path', { d: shape, 'fill-rule': 'evenodd', fill, ...more }); return piece; });
  }
  place({ x, y, k }: Box) { move(this.node, `translate(${n(x)} ${n(y)}) scale(${k.toFixed(4)})`); return this; }
  pose(piece: number, { y = 0, size = 1, turn = 0 }: { y?: number; size?: number; turn?: number }) {
    const [cx, cy] = CENTRES[piece]; move(this.pieces[piece], `translate(${n(cx)} ${n(cy + y)}) rotate(${n(turn)}) scale(${size.toFixed(3)}) translate(${n(-cx)} ${n(-cy)})`);
  }
}
/** Các mảnh nảy ra lần lượt từ trái sang phải. */
export const popIn = (time: number, names: Lettering[], delay = .02, gap = .026) => LAUNCH_PIECES.forEach((_, piece) => { const size = spring(time - delay - piece * gap, 2.2, .52); for (const name of names) name.pose(piece, { size }); });
/** Hai chiếc mũ bật lên rồi rơi về. */
export const tossHats = (time: number, names: Lettering[], height = 42) => HATS.forEach((hat, i) => { const x = (time - i * .06) / .5; if (time > 0) for (const name of names) name.pose(hat, { y: hop(x, height), turn: (i ? 13 : -13) * sin(PI * clamp(x)) }); });
/** Đặt một nhóm chứa tên app vào giữa màn hình, phóng thêm size lần. */
export const centre = (node: Element, size = 1) => move(node, `translate(${CX} ${CY}) scale(${(NAME.k * size).toFixed(4)}) translate(-201.2 -49.7)`);

/* ---- Khung vẽ */
let serial = 0;
/** Một màn hình khởi động đang vẽ trong thẻ svg. Tên của mặt cắt và màu chuyển là duy nhất trên trang, nên mở nhiều mẫu cùng lúc không lẫn nhau. */
export class Stage {
  theme: LaunchTheme; root: SVGElement; defs: SVGElement; private key = `launch-${++serial}`; private count = 0;
  constructor(svg: SVGSVGElement, theme: LaunchTheme) { svg.replaceChildren(); this.theme = theme; this.defs = add(svg, 'defs'); this.root = add(svg, 'g'); }
  name() { return `${this.key}-${++this.count}`; }
  clip(tag: 'path' | 'rect', attrs: Attrs = {}) { const id = this.name(); return { url: `url(#${id})`, shape: add(add(this.defs, 'clipPath', { id }), tag, attrs) }; }
  paint(kind: 'linearGradient' | 'radialGradient', attrs: Attrs, stops: readonly (readonly [number, string])[]) {
    const id = this.name(), node = add(this.defs, kind, { id, gradientUnits: 'userSpaceOnUse', ...attrs });
    for (const [offset, colour] of stops) add(node, 'stop', { offset, 'stop-color': colour });
    return `url(#${id})`;
  }
  /** Nền sáng ở giữa, đậm dần ra mép. */
  ground([middle, half, edge]: readonly string[]) {
    return add(this.root, 'rect', { x: -6, y: -6, width: W + 12, height: H + 12, fill: this.paint('radialGradient', { cx: CX, cy: CY, r: 560 }, [[0, middle], [.5, half], [1, edge]]) });
  }
  picture(parent: Element, href: string, box: Attrs = { width: W, height: H }) { return add(parent, 'image', { href, preserveAspectRatio: 'none', ...box }); }
  /** Trang Hôm nay, chưa có logo ở đầu trang vì logo chính là tên app bay về. */
  home(parent: Element = this.root, clip = '') {
    const node = add(parent, 'g', clip ? { 'clip-path': clip } : {}), page = add(node, 'g'); add(page, 'rect', { width: W, height: H, fill: this.theme === 'light' ? '#efeaf7' : '#100e15' }); this.picture(page, launchArt(this.theme).home);
    return { node, zoom: (size: number) => { move(page, `translate(${CX} ${CY}) scale(${size.toFixed(4)}) translate(${-CX} ${-CY})`); } };
  }
  /** Màu của logo ở đầu trang: vàng viền nâu ở giao diện sáng, trắng bạc ở giao diện tối. */
  logoInk(): Attrs {
    const light = this.theme === 'light', fill = this.paint('linearGradient', { x1: 0, y1: 0, x2: 0, y2: 100 }, light ? [[0, '#ffd54f'], [1, '#ffa733']] : [[0, '#ffffff'], [1, '#a9a9ad']]);
    return light ? { fill, stroke: '#a9640f', 'stroke-width': 3.2, 'stroke-linejoin': 'round', 'paint-order': 'stroke' } : { fill };
  }
  /** Logo ở đầu trang, cho mẫu không có đoạn tên app bay về. */
  logo() { const { fill, ...more } = this.logoInk(); return new Lettering(this.root, String(fill), more).place(HEADER); }
  /** Tên app thu nhỏ, bay về đầu trang và đổi sang màu của logo ở đó. Hàm trả về cho biết đã cất cánh chưa, để tên app ở giữa màn hình ẩn đi. */
  flight(ink = this.theme === 'light' ? '#15181f' : '#ffffff') {
    const node = add(this.root, 'g', { opacity: 0 }), { fill, ...more } = this.logoInk(), plain = new Lettering(node, ink), logo = new Lettering(node, String(fill), more);
    return { node, draw: (time: number, from: number, to: number) => {
      show(node, time < from ? 0 : 1); if (time < from) return false;
      const x = part(time, from, to), box = { x: mix(NAME.x, HEADER.x, ease(x)), y: mix(NAME.y, HEADER.y, glide(x)), k: mix(NAME.k, HEADER.k, glide(x)) }, gold = part(x, .45, .86);
      plain.place(box); logo.place(box); show(plain.node, gold < 1 ? 1 : 0); show(logo.node, gold); return true;
    } };
  }
  /** Tám chữ rời, đặt được ở bất kỳ đâu, cuối cùng bay về ghép thành logo ở đầu trang. */
  looseLetters() {
    const node = add(this.root, 'g'), { fill, ...more } = this.logoInk();
    return LETTERS.map(({ shape, cx, cy }) => {
      const letter = add(node, 'g'), plain = add(letter, 'path', { d: shape, 'fill-rule': 'evenodd' }), logo = add(letter, 'path', { d: shape, 'fill-rule': 'evenodd', fill, opacity: 0, ...more });
      const put = (x: number, y: number, kx: number, ky = kx, turn = 0) => { move(letter, `translate(${n(x)} ${n(y)}) rotate(${n(turn)}) scale(${kx.toFixed(4)} ${ky.toFixed(4)}) translate(${n(-cx)} ${n(-cy)})`); };
      const place: typeof put = (...at) => { put(...at); show(plain, 1); show(logo, 0); };
      return { node: letter, place, tint: (colour: string) => { set(plain, { fill: colour }); }, x: NAME.x + cx * NAME.k, y: NAME.y + cy * NAME.k, fly: (x: number, fromX: number, fromY: number, k: number) => {
        put(mix(fromX, HEADER.x + HEADER.k * cx, ease(x)), mix(fromY, HEADER.y + HEADER.k * cy, glide(x)), mix(k, HEADER.k, glide(x))); show(logo, part(x, .55, .9)); show(plain, x >= .9 ? 0 : 1);
      } };
    });
  }
}
