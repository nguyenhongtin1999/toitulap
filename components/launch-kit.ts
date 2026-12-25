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
/** Ảnh trang Hôm nay nằm dưới màn hình khởi động (dữ liệu mẫu), nền trống của trang, mười hai ô ứng dụng (hàng trên chưa có biểu tượng, hàng dưới có) và các mảnh rời của trang (components/launch-pieces.ts). */
export const launchArt = (theme: LaunchTheme) => ({ home: `/launch-designs/home-${theme}-v1.webp`, ground: `/launch-designs/ground-${theme}-v1.webp`, tiles: `/launch-designs/tiles-${theme}-v1.webp`, pieces: `/launch-designs/pieces-${theme}-v1.webp` });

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
/** Đều tay: nhanh dần ở đoạn đầu, chậm dần ở đoạn cuối, giữa chừng giữ nguyên tốc độ. ramp là độ dài của mỗi đoạn đầu và cuối. */
export const steady = (x: number, ramp = .22) => { const top = 1 / (1 - ramp); return x < ramp ? top * x * x / 2 / ramp : x < 1 - ramp ? top * (x - ramp / 2) : 1 - top * (1 - x) ** 2 / 2 / ramp; };
/** Nhịp theo hai điểm lái, giống cubic-bezier của CSS. */
export const bezier = (x1: number, y1: number, x2: number, y2: number) => (x: number) => {
  const at = (u: number, a: number, b: number) => 3 * (1 - u) ** 2 * u * a + 3 * (1 - u) * u * u * b + u ** 3; let u = x;
  for (let i = 0; i < 9; i++) u = clamp(u - (at(u, x1, x2) - x) / (3 * (1 - u) ** 2 * x1 + 6 * (1 - u) * u * (x2 - x1) + 3 * u * u * (1 - x2) || 1e-6));
  return at(u, y1, y2);
};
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
/** Đi qua nhiều mốc: [[lúc, giá trị], …]; giữa hai mốc liền nhau đi theo curve. */
export function track(time: number, points: readonly (readonly [number, number])[], curve: (x: number) => number = glide) {
  if (time <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) if (time <= points[i][0]) return mix(points[i - 1][1], points[i][1], curve(part(time, points[i - 1][0], points[i][0])));
  return points[points.length - 1][1];
}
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
export type Attrs = Record<string, string | number>;
export type Box = { x: number; y: number; k: number };
export const n = (value: number) => value.toFixed(2);
export const set = <T extends Element>(node: T, attrs: Attrs) => { for (const name in attrs) node.setAttribute(name, String(attrs[name])); return node; };
export const add = (parent: Element, tag: string, attrs: Attrs = {}) => parent.appendChild(set(document.createElementNS('http://www.w3.org/2000/svg', tag), attrs));
export const move = (node: Element, transform: string) => set(node, { transform });
export const show = (node: Element, opacity: number) => set(node, { opacity: clamp(opacity).toFixed(3) });
/** Có mặt hay không: không thì trình duyệt khỏi phải vẽ cả nhóm. */
export const present = (node: Element, on: boolean) => set(node, { display: on ? 'inline' : 'none' });
/** Đặt một nhóm: chỗ, cỡ ngang, cỡ dọc, góc xoay. */
export const put = (node: Element, x: number, y: number, wide = 1, high = wide, turn = 0) => move(node, `translate(${n(x)} ${n(y)}) rotate(${n(turn)}) scale(${wide.toFixed(4)} ${high.toFixed(4)})`);
/** Hình tô kín, nét vẽ đầu tròn, hình tròn, khối bo góc và một nhóm đứng yên ở chỗ của nó. */
export const shape = (parent: Element, d: string, fill: string, more: Attrs = {}) => add(parent, 'path', { d, fill, ...more });
export const stroke = (parent: Element, d: string, colour: string, width: number, more: Attrs = {}) => add(parent, 'path', { d, fill: 'none', stroke: colour, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...more });
export const disc = (parent: Element, cx: number, cy: number, r: number, fill: string, more: Attrs = {}) => add(parent, 'circle', { cx, cy, r, fill, ...more });
export const slab = (parent: Element, x: number, y: number, width: number, height: number, rx: number, fill: string, more: Attrs = {}) => add(parent, 'rect', { x, y, width, height, rx, fill, ...more });
export const stand = (parent: Element, x: number, y: number, size = 1, turn = 0) => add(parent, 'g', { transform: `translate(${x} ${y}) rotate(${turn}) scale(${size})` });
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
  /** Mặt nạ: chỗ nào vẽ trắng thì thấy. */
  mask(box: Attrs) { const id = this.name(), node = add(this.defs, 'mask', { id, maskUnits: 'userSpaceOnUse', ...box }); return { url: `url(#${id})`, node }; }
  /** Quầng sáng tan dần ra mép. strength là độ đậm ở giữa. */
  glow(parent: Element, cx: number, cy: number, r: number, colour: string, strength: number) {
    const stops = [[0, 1], [.18, .93], [.36, .76], [.52, .54], [.68, .31], [.84, .12], [1, 0]].map(([at, left]) => [at, colour + Math.round(strength * left * 255).toString(16).padStart(2, '0')] as const);
    return disc(parent, cx, cy, r, this.paint('radialGradient', { cx, cy, r }, stops));
  }
  picture(parent: Element, href: string, box: Attrs = { width: W, height: H }) { return add(parent, 'image', { href, preserveAspectRatio: 'none', ...box }); }
  /** Trang Hôm nay, chưa có logo ở đầu trang vì logo chính là tên app bay về. */
  home(parent: Element = this.root, clip = '') {
    const node = add(parent, 'g', clip ? { 'clip-path': clip } : {}), page = add(node, 'g'); add(page, 'rect', { width: W, height: H, fill: this.theme === 'light' ? '#efeaf7' : '#100e15' }); this.picture(page, launchArt(this.theme).home);
    return { node, page, zoom: (size: number) => { move(page, `translate(${CX} ${CY}) scale(${size.toFixed(4)}) translate(${-CX} ${-CY})`); } };
  }
  /** Màu của logo ở đầu trang: vàng viền nâu ở giao diện sáng, trắng bạc ở giao diện tối. */
  logoInk(): Attrs {
    const light = this.theme === 'light', fill = this.paint('linearGradient', { x1: 0, y1: 0, x2: 0, y2: 100 }, light ? [[0, '#ffd54f'], [1, '#ffa733']] : [[0, '#ffffff'], [1, '#a9a9ad']]);
    return light ? { fill, stroke: '#a9640f', 'stroke-width': 3.2, 'stroke-linejoin': 'round', 'paint-order': 'stroke' } : { fill };
  }
  /** Logo ở đầu trang, cho mẫu không có đoạn tên app bay về. */
  logo(parent: Element = this.root) { const { fill, ...more } = this.logoInk(); return new Lettering(parent, String(fill), more).place(HEADER); }
  /** Tên app đặt dưới cảnh vẽ, rộng width điểm, mép trên ở y. box là chỗ để tên app cất cánh. */
  title(parent: Element, y: number, width: number) { const box = { x: CX - width / 2, y, k: width / 402.3 }; return { letters: new Lettering(parent, this.theme === 'light' ? '#15181f' : '#ffffff').place(box), box }; }
  /** Một dòng chữ nhỏ ở giữa. Dùng cho app thì vẽ sẵn thành nét như mẫu 777, vì lúc mở app phông chữ có thể chưa tải xong. */
  caption(parent: Element, y: number, words: string, fill = this.theme === 'light' ? '#4a3d05' : '#c3cce2') { const node = add(parent, 'text', { x: CX, y, 'text-anchor': 'middle', 'font-size': 17, 'font-weight': 600, fill, opacity: 0 }); node.textContent = words; return node; }
  /** Tên app thu nhỏ, bay về đầu trang và đổi sang màu của logo ở đó. Hàm trả về cho biết đã cất cánh chưa, để tên app ở giữa màn hình ẩn đi.
   * from: chỗ cất cánh. pace: phần đã đi được theo bề ngang, bề dọc và cỡ chữ. edge: viền của chữ lúc chưa đổi màu, khi phải bay qua chỗ nền sáng. */
  flight({ from: start = NAME, edge = {}, pace = x => ({ x: ease(x), y: glide(x), k: glide(x) }) }: { from?: Box; edge?: Attrs; pace?: (x: number) => Box } = {}) {
    const node = add(this.root, 'g', { opacity: 0 }), { fill, ...more } = this.logoInk(), plain = new Lettering(node, this.theme === 'light' ? '#15181f' : '#ffffff', edge), logo = new Lettering(node, String(fill), more);
    return { node, draw: (time: number, from: number, to: number) => {
      show(node, time < from ? 0 : 1); if (time < from) return false;
      const x = part(time, from, to), gone = pace(x), box = { x: mix(start.x, HEADER.x, gone.x), y: mix(start.y, HEADER.y, gone.y), k: mix(start.k, HEADER.k, gone.k) }, gold = part(x, .45, .86);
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
