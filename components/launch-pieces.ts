/* Trang Hôm nay tách thành từng mảnh trong suốt, để mẫu 937 và 944 cho mỗi mảnh tới chỗ của nó một cách riêng. Ảnh là trang thật với dữ liệu mẫu, xếp gọn trong public/launch-designs/pieces-*.webp.
 * Khi dùng cho app thì không cần tấm ảnh này: cho chính các phần tử của trang chuyển động với cùng số liệu. */
import { CX, CY, W, add, launchArt, mix, move, n, part, show, slowOut, spring, type Stage } from './launch-kit';

const SHEET = { width: W, height: 818 };
/** Mỗi mảnh: chỗ trên trang (trái, trên, rộng, cao) rồi chỗ trên tấm ảnh (trái, trên). blank là ô Trợ lý chưa có Cò Vàng, dock2 là ô Trợ lý đủ hình. */
const PIECES: Record<string, readonly [number, number, number, number, number, number]> = {
  bell: [305, 16, 18, 20, 394, 0], theme: [340, 16, 20, 20, 372, 0], tune: [378, 18, 16, 16, 388, 487], island: [120, 0, 174, 74, 0, 567],
  date: [17, 71, 134, 13, 0, 804], hello: [18, 93, 171, 26, 72, 715], quick: [235, 65, 76, 76, 160, 487], history: [286, 65, 76, 76, 238, 487], avatar: [340, 67, 70, 70, 316, 487],
  card: [22, 141, 370, 200, 0, 0], pager: [114, 748, 186, 70, 176, 567], dock: [0, 777, 414, 119, 0, 202], blank: [172, 802, 70, 70, 0, 643],
  icon0: [21, 352, 78, 78, 84, 323], icon1: [119, 352, 78, 78, 164, 323], icon2: [217, 352, 78, 78, 244, 323], icon3: [315, 352, 78, 78, 324, 323], icon4: [21, 433, 78, 78, 0, 407], icon5: [119, 433, 78, 78, 80, 407],
  icon6: [217, 433, 78, 78, 160, 407], icon7: [315, 433, 78, 78, 240, 407], icon8: [21, 514, 78, 78, 320, 407], icon9: [119, 514, 78, 78, 0, 487], icon10: [217, 514, 78, 78, 80, 487], icon11: [313, 512, 82, 82, 0, 323],
  label0: [46, 413, 29, 15, 34, 787], label1: [153, 413, 10, 15, 404, 323], label2: [236, 413, 40, 15, 245, 715], label3: [340, 413, 27, 15, 65, 787], label4: [41, 494, 39, 15, 287, 715], label5: [141, 494, 35, 15, 328, 715],
  label6: [239, 494, 34, 15, 365, 715], label7: [338, 494, 32, 15, 0, 787], label8: [48, 575, 24, 15, 123, 787], label9: [134, 575, 49, 15, 364, 567], label10: [233, 575, 45, 15, 360, 643], label11: [340, 575, 27, 15, 94, 787],
  dock0: [22, 802, 70, 70, 72, 643], dock1: [97, 802, 70, 70, 144, 643], dock2: [172, 802, 70, 70, 216, 643], dock3: [247, 802, 70, 70, 288, 643], dock4: [322, 802, 70, 70, 0, 715],
  dockLabel0: [38, 853, 38, 14, 194, 787], dockLabel1: [122, 853, 20, 14, 260, 787], dockLabel2: [195, 853, 24, 14, 234, 787], dockLabel3: [261, 853, 43, 14, 149, 787], dockLabel4: [351, 853, 12, 14, 400, 407],
};
type Arrival = { dx?: number; dy?: number; size?: number; speed?: number; damp?: number; fade?: number };

export class HomePieces {
  /** Các mảnh, xếp đúng thứ tự trên dưới. tile là ô Trợ lý đủ hình, để riêng vì phải nằm trên Cò Vàng lúc Cò chui vào. */
  node: SVGElement; tile: SVGElement; private parts: Record<string, { node: SVGElement; x: number; y: number }> = {};
  constructor(stage: Stage, parent: Element) {
    this.node = add(parent, 'g'); this.tile = add(parent, 'g', { opacity: 0 });
    for (const [name, [x, y, width, height, u, v]] of Object.entries(PIECES)) {
      const node = name === 'dock2' ? add(this.tile, 'g') : add(this.node, 'g', { opacity: 0 });
      stage.picture(add(node, 'svg', { x, y, width, height, viewBox: `${u} ${v} ${width} ${height}` }), launchArt(stage.theme).pieces, SHEET); this.parts[name] = { node, x: x + width / 2, y: y + height / 2 };
    }
  }
  /** Một mảnh tới chỗ bằng lò xo. past: đã qua bao lâu từ lúc nó bắt đầu. zoom: cả trang đang thu nhỏ quanh giữa màn hình bao nhiêu lần. */
  arrive(name: string, past: number, { dx = 0, dy = 0, size = .84, speed = 1.65, damp = .74, fade = .13 }: Arrival = {}, zoom = 1) {
    const { node, x, y } = this.parts[name], near = spring(past, speed, damp); show(node, part(past, 0, fade));
    move(node, past > 1.6 ? 'translate(0 0)' : `translate(${n(CX + (x - CX) * zoom + dx * (1 - near))} ${n(CY + (y - CY) * zoom + dy * (1 - near))}) scale(${(mix(size, 1, near) * zoom).toFixed(4)}) translate(${n(-x)} ${n(-y)})`);
  }
  /** Cả trang tới chỗ theo một nhịp: thanh đáy trượt lên, lưới ứng dụng nở từ giữa ra, đầu trang hạ xuống sau cùng. */
  gather(past: number) {
    const zoom = mix(.93, 1, slowOut(part(past, -.04, .74)));
    for (const name of ['dock', 'blank']) this.arrive(name, past + .06, { dy: 130, size: 1, speed: 1.5, damp: .78, fade: .06 });
    for (const i of [0, 1, 3, 4]) { const from = .1 + Math.abs(i - 2) * .045; this.arrive(`dock${i}`, past - from, { dy: 26, size: .5 }); this.arrive(`dockLabel${i}`, past - from - .05, { dy: 14, size: .9 }); }
    this.arrive('dockLabel2', past - .34, { dy: 10, size: .9 }); this.arrive('pager', past - .16, { dy: 26, size: .8 });
    for (let i = 0; i < 12; i++) { const { x, y } = this.parts[`icon${i}`], from = .06 + Math.hypot(x - CX, (y - 500) * 1.1) / 1050; this.arrive(`icon${i}`, past - from, { dx: (CX - x) * .16, dy: (470 - y) * .16, size: .45 }, zoom); this.arrive(`label${i}`, past - from - .07, { dy: -6, size: .85 }, zoom); }
    this.arrive('card', past - .12, { dy: 34, size: .9, speed: 1.45, damp: .8, fade: .18 }, zoom); this.arrive('hello', past - .24, { dx: -18, size: .94, fade: .16 }, zoom); this.arrive('date', past - .2, { dx: -18, size: .94, fade: .16 }, zoom);
    ['quick', 'history', 'avatar'].forEach((name, i) => this.arrive(name, past - .22 - i * .045, { dx: 16, size: .6 }, zoom)); this.arrive('island', past - .26, { dy: -46, size: .86, speed: 1.5, damp: .76 }); ['bell', 'theme', 'tune'].forEach((name, i) => this.arrive(name, past - .3 - i * .04, { dy: -12, size: .7 }));
  }
  /** Cả trang nảy nhẹ vào chỗ theo hướng cửa mở, từ phải sang trái. */
  wake(past: number) { for (const name in this.parts) if (name !== 'dock2') { const { x, y } = this.parts[name]; this.arrive(name, past + .04 - .12 * (1 - x / W) - .06 * y / (CY * 2), { dy: 18, size: name === 'dock' || name === 'card' ? .94 : name === 'blank' ? .6 : .72, speed: 2.3, fade: .12 }); } }
  /** Ô Trợ lý hiện đủ hình khi Cò Vàng đã vào, nảy một nhịp rồi yên. */
  welcome(past: number, bounce: number) { const { node, x, y } = this.parts.dock2; show(this.tile, part(past, .13, .25)); move(node, `translate(${n(x)} ${n(y)}) scale(${(1 + .16 * bounce).toFixed(4)}) translate(${n(-x)} ${n(-y)})`); }
}
/** Chỗ Cò Vàng còn thấy được lúc chui vào ô Trợ lý: phía trên ô và phần trong lòng ô. */
export const DIVE = 'M-900-900H1500V809H227V836A12 12 0 0 1 215 848H199A12 12 0 0 1 187 836V809H-900Z';
