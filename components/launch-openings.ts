/* Ba mẫu mở lối vào app trong kho màn hình khởi động, chọn ngày 25/12/2026: 918 Khung biến hình, 937 Cửa vẽ phấn, 944 Rẽ mây. Tên và số là tên đã gửi trong các đợt mẫu.
 * Cách vẽ như launch-designs.ts: cho giây thứ mấy thì vẽ đúng khung hình ở giây đó. Các bước khi dùng một mẫu cho app cũng ghi ở đầu tệp đó, thêm ba điều riêng:
 * - 918 và 937 để lộ trang Hôm nay lúc nó còn thu nhỏ hoặc còn ở bên cạnh, nên khi dùng thật thì thu nhỏ và dời chính trang của người dùng bằng transform, không dùng ảnh.
 * - 937 và 944 kết thúc bằng Cò Vàng chui vào ô Trợ lý. Trang không có thanh đáy (Đăng nhập, màn hình khoá) cần một đoạn kết riêng.
 * - Cả ba dài hơn mẫu đang chạy: 3,4 tới 4,4 giây mới vào hẳn trang, mẫu 850 khoảng 2,6 giây. Nên phát đủ ở lần mở đầu tiên trong ngày, các lần sau chỉ phát từ đoạn mở cửa. */
import { CLOUD, CoVang, MOON, PAINT, blinkAt, deskLamp, pothos, sleepingCat, snakePlant, starrySky, waving } from './launch-cast';
import { DIVE, HomePieces } from './launch-pieces';
import { CX, CY, H, PI, W, add, bezier, clamp, cos, dice, disc, ease, glide, launchArt, mix, move, n, overshoot, part, popIn, present, put, rounded, set, shake, shape, show, sin, slab, slowIn, slowOut, spring, stand, steady, stroke, tossHats, track, type Attrs, type Draw, type Stage } from './launch-kit';

type Point = readonly [number, number];
/** Một chặng trên viền hình: hai số là đường thẳng tới đó, ba số là cung tròn tới đó kèm bán kính, sáu số là đường cong. */
type Step = readonly [number, number] | readonly [number, number, number] | readonly [number, number, number, number, number, number];
/** Viền của một hình cân đối, chia đều thành count điểm theo chiều kim đồng hồ, bắt đầu từ đỉnh. steps chỉ tả nửa bên phải. Hình nào cũng đủ từng ấy điểm nên biến được từ hình này sang hình kia. */
function outline(count: number, top: number, steps: readonly Step[]): Point[] {
  const right: Point[] = [[0, top]], reach = [0];
  for (const step of steps) {
    const [ax, ay] = right[right.length - 1];
    if (step.length === 2) { right.push(step); continue; }
    if (step.length === 3) {
      const [bx, by, r] = step, long = Math.hypot(bx - ax, by - ay), lift = Math.sqrt(Math.max(0, r * r - long * long / 4)) / long, cx = (ax + bx) / 2 - (by - ay) * lift, cy = (ay + by) / 2 + (bx - ax) * lift, from = Math.atan2(ay - cy, ax - cx), turn = 2 * Math.asin(Math.min(1, long / 2 / r));
      for (let i = 1; i <= 32; i++) right.push([cx + r * cos(from + turn * i / 32), cy + r * sin(from + turn * i / 32)]);
    } else for (let i = 1; i <= 32; i++) { const x = i / 32, left = 1 - x, at = (a: number, b: number, c: number, d: number) => left ** 3 * a + 3 * left * left * x * b + 3 * left * x * x * c + x ** 3 * d; right.push([at(ax, step[0], step[2], step[4]), at(ay, step[1], step[3], step[5])]); }
  }
  const line = [...right, ...right.slice(0, -1).reverse().map(([x, y]): Point => [-x, y])]; for (let i = 1; i < line.length; i++) reach.push(reach[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  return Array.from({ length: count }, (_, k): Point => { const goal = k / count * reach[reach.length - 1], i = Math.max(1, reach.findIndex(far => far >= goal)), x = (goal - reach[i - 1]) / (reach[i] - reach[i - 1] || 1); return [mix(line[i - 1][0], line[i][0], x), mix(line[i - 1][1], line[i][1], x)]; });
}
/** Năm hình của khung, gốc toạ độ ở giữa: lỗ khoá, cửa vòm, cửa tròn, ngôi nhà, cả màn hình. */
const FRAMES: readonly (readonly [number, readonly Step[]])[] = [
  [-174, [[58, 10, 101], [97, 146], [101, 160, 94, 172, 80, 172], [0, 172]]],
  [-174, [[104, -70, 104], [104, 156], [88, 172, 16], [0, 172]]],
  [-158, [[158, 0, 158], [0, 158, 158]]],
  [-180, [[6, -180, 11, -178, 16, -174], [146, -62], [158, -52, 152, -36, 136, -36], [136, 146], [116, 166, 20], [0, 166]]],
  [-448, [[171, -448], [207, -412, 36], [207, 412], [171, 448, 36], [0, 448]]],
];
/** Mỗi phòng rộng ROOM điểm, gốc toạ độ ở giữa, vẽ dư ra trên dưới để khung nào cũng kín. */
const ROOM = 344;
type Room = (parent: Element, stage: Stage) => Draw;
const walls = (parent: Element, wall: string, floor: string, y: number) => { slab(parent, -172, -200, 344.6, 400, 0, wall); slab(parent, -172, y, 344.6, 220, 0, floor); slab(parent, -172, y - 4, 344.6, 5, 0, '#000000', { opacity: .07 }); };
/** Cửa sổ có viền, trả về nhóm để vẽ cảnh ngoài trời vào trong. */
const casement = (parent: Element, stage: Stage, x: number, y: number, width: number, height: number) => { const light = stage.theme === 'light', view = { x, y, width, height, rx: 3 }; slab(parent, x - 7, y - 7, width + 14, height + 14, 9, PAINT[stage.theme].white); const pane = add(parent, 'g', { 'clip-path': stage.clip('rect', view).url }); slab(pane, x, y, width, height, 0, stage.paint('linearGradient', { x1: 0, y1: y, x2: 0, y2: y + height }, light ? [[0, '#a9daff'], [1, '#fff1c9']] : [[0, '#0e1638'], [1, '#2b3a80']])); return pane; };
/** Hơi nước bốc lên rồi tan. */
const steam = (threads: SVGElement[], speed: number, gap: number, height: number, strength: number): Draw => time => threads.forEach((node, i) => { const x = (time * speed + i * gap) % 1; move(node, `translate(0 ${n(-height * x)})`); show(node, strength * sin(PI * x)); });

const bedroom: Room = (parent, stage) => {
  const light = stage.theme === 'light', paint = PAINT[stage.theme]; walls(parent, light ? '#fff0c4' : '#5b3e23', light ? '#efc06a' : '#3e2716', 104);
  const view = casement(parent, stage, -46, -128, 92, 112); if (light) { disc(view, 18, -42, 30, '#fff6cf'); disc(view, 18, -42, 20, '#ffc92a'); } else shape(view, MOON, '#fff1c0', { transform: 'translate(14 -92) scale(.72)' });
  shape(view, 'M-60-22C-40-46-18-40-4-30C14-48 40-44 60-26V0H-60Z', light ? '#8fcf9f' : '#24506b'); if (!light) stroke(view, 'M-28-104h.01M-34-72h.01M-14-118h.01M34-58h.01', '#ffffff', 2.6);
  stroke(parent, 'M0-128V-16M-46-72H46', paint.white, 5); slab(parent, -60, -14, 120, 8, 4, paint.white); shape(parent, 'M64-140H30C34-92 46-54 64-32ZM-64-140H-30C-34-92-46-54-64-32Z', light ? '#ffc93a' : '#e0a030'); slab(parent, -72, -146, 144, 7, 3.5, paint.woodDeep);
  add(parent, 'ellipse', { cx: 0, cy: 150, rx: 92, ry: 17, fill: light ? '#fff6dc' : '#8a5a3a' }); shape(parent, 'M-70 128C-70 112-52 108 0 108C52 108 70 112 70 128C70 146 52 150 0 150C-52 150-70 146-70 128Z', paint.coral); shape(parent, 'M-58 118C-40 111 40 111 58 118C46 124-46 124-58 118Z', paint.coralSoft);
  const breathe = sleepingCat(stand(parent, 0, 121, 1.15), stage.theme); snakePlant(stand(parent, -86, 150, .92), stage.theme, paint.white);
  const snores = ['M0 0H8L0 9H8', 'M0 0H11L0 12H11'].map(d => stroke(stand(parent, -24, 72), d, light ? '#a96e30' : '#ffe0a0', 2.7));
  return time => { breathe(time); snores.forEach((node, i) => { const x = (time * .75 + i * .5) % 1; put(node, x * 16, -34 * x, .6 + x * .6); show(node, .9 * sin(PI * x)); }); };
};
const kitchen: Room = (parent, stage) => {
  const light = stage.theme === 'light', paint = PAINT[stage.theme]; walls(parent, light ? '#ddf1e4' : '#1d3b40', light ? '#f3c983' : '#3a2a20', 74);
  shape(parent, Array.from({ length: 60 }, (_, i) => { const row = i % 6; return rounded((Math.floor(i / 6) - 5) * 36 + (row % 2 ? 18 : 0) + 1.5, -52 + row * 21, 33, 18, 3); }).join(''), light ? '#c4e6d0' : '#2a5257', { opacity: light ? .55 : .35 }); slab(parent, -120, -96, 240, 8, 3, paint.wood);
  for (const [x, height, jar, lid] of [[-72, 30, '#ffffff', paint.coral], [-36, 38, paint.coralSoft, paint.woodDeep], [0, 26, light ? '#ffe28a' : '#e8be58', paint.leaf], [60, 34, paint.navySoft, '#ffffff']] as const) { slab(parent, x - 13, -96 - height, 26, height, 5, jar); slab(parent, x - 14, -101 - height, 28, 8, 3, lid); }
  shape(parent, 'M22-96C20-108 26-118 34-120C32-110 34-104 38-96Z', paint.leaf); stroke(parent, 'M0-200V-152', '#15181f', 3); shape(parent, 'M-26-128C-26-146-14-154 0-154C14-154 26-146 26-128Z', paint.amber); add(parent, 'ellipse', { cx: 0, cy: -128, rx: 26, ry: 4, fill: '#fff6d8' }); if (!light) stage.glow(parent, 0, -122, 120, '#ff9a34', .5);
  slab(parent, -172, 72, 344.6, 14, 0, paint.white); slab(parent, -172, 86, 344.6, 120, 0, light ? '#ffd66b' : '#6b4a2c'); for (const x of [-52, 52]) { slab(parent, x - 44, 100, 88, 84, 7, light ? '#ffc93a' : '#7c5735'); slab(parent, x - 14, 110, 28, 5, 2.5, paint.ink); }
  slab(parent, -52, 64, 104, 9, 4, paint.ink); slab(parent, -46, 22, 92, 43, 10, paint.coral); slab(parent, -46, 22, 92, 12, 4, paint.coralSoft); slab(parent, -62, 32, 18, 9, 4.5, paint.coralDeep); slab(parent, 44, 32, 18, 9, 4.5, paint.coralDeep);
  const lid = add(parent, 'g'); shape(lid, 'M-48 21C-46 8-26 2 0 2C26 2 46 8 48 21Z', paint.coralDeep); slab(lid, -8, -6, 16, 9, 4, paint.ink); const boil = steam([-18, 4, 24].map(x => stroke(parent, `M${x}-8c-9-10 9-17 0-29s8-15 1-25`, '#ffffff', 6)), 1.25, .33, 20, .85);
  pothos(stand(parent, 82, 72, .78), stage.theme, paint.white); shape(parent, 'M-96 72L-100 38H-76L-80 72Z', paint.navy); stroke(parent, 'M-92 40L-98 8M-88 40V2M-84 40L-76 10', paint.woodDeep, 4);
  return time => { move(lid, `translate(0 ${n(-2.4 * Math.abs(sin(time * 21)))}) rotate(${n(1.6 * sin(time * 17))} 0 20)`); boil(time); };
};
const study: Room = (parent, stage) => {
  const light = stage.theme === 'light', paint = PAINT[stage.theme]; walls(parent, light ? '#ffe1d0' : '#3a2742', light ? '#e8b27c' : '#291a2c', 118); slab(parent, -118, -84, 124, 8, 3, paint.wood);
  ([[paint.coral, 40], [paint.navy, 46], ['#ffffff', 36], [paint.leaf, 44], [paint.amber, 40], [paint.navySoft, 34]] as const).forEach(([colour, height], i) => slab(parent, -110 + i * 13, -84 - height, 11, height, 2.5, colour)); snakePlant(stand(parent, -14, -84, .55), stage.theme, paint.white);
  const view = casement(parent, stage, 44, -116, 66, 62); disc(view, 77, -84, 15, light ? '#ffc92a' : '#fff1c0'); shape(view, 'M40-54C56-78 72-66 84-62C96-76 106-74 114-66V-50H40Z', light ? '#86cda0' : '#24506b');
  slab(parent, -128, 56, 256, 12, 5, paint.wood); stroke(parent, 'M-104 68L-112 140M104 68L112 140', paint.woodDeep, 9); slab(parent, -42, 2, 84, 54, 7, light ? '#e8ecf4' : '#c9d5f2'); slab(parent, -36, 8, 72, 42, 4, light ? '#ffd83c' : '#ffc93c');
  const face = stand(parent, 0, 29, .393), eyes = add(face, 'g'); for (const cx of [-17, 17]) add(eyes, 'ellipse', { cx, cy: -9, rx: 5, ry: 7.6, fill: '#15181f' }); stroke(face, 'M-20 11C-12 26 12 26 20 11', '#15181f', 5.4); slab(parent, -54, 50, 108, 7, 3.5, light ? '#c9d0de' : '#8ea0d6');
  deskLamp(add(parent, 'g', { transform: 'translate(94 56) scale(-.8 .8)' }), stage.theme); if (!light) stage.glow(parent, 70, 24, 120, '#ff9a34', .55); shape(parent, 'M-96 56L-99 32H-77L-80 56Z', '#ffffff'); stroke(parent, 'M-77 37C-66 37-66 50-79 50', '#ffffff', 4);
  const warm = steam(['M-91 26c-5-7 5-11 0-19', 'M-84 26c-5-7 5-11 0-19'].map(d => stroke(parent, d, '#ffffff', 3.6)), 1.1, .5, 9, .9); shape(parent, 'M-30 158V104C-30 92-18 88 0 88C18 88 30 92 30 104V158Z', paint.navy); slab(parent, -36, 122, 72, 14, 6, paint.navySoft);
  return time => { warm(time); move(eyes, `translate(0 -9) scale(1 ${n(clamp(blinkAt(time, [1.55]), .1))}) translate(0 9)`); };
};
const porch: Room = (parent, stage) => {
  const light = stage.theme === 'light', paint = PAINT[stage.theme]; slab(parent, -172, -200, 344.6, 400, 0, stage.paint('linearGradient', { x1: 0, y1: -190, x2: 0, y2: 120 }, light ? [[0, '#9bd5ff'], [1, '#fff0c2']] : [[0, '#0c1433'], [1, '#35448f']]));
  if (light) { disc(parent, 82, -58, 40, '#ffffff', { opacity: .6 }); disc(parent, 82, -58, 27, '#ffc92a'); shape(parent, CLOUD, '#ffffff', { transform: 'translate(-70 -92) scale(.8)' }); } else { shape(parent, MOON, '#fff1c0', { transform: 'translate(84 -72) scale(1.05)' }); stroke(parent, 'M-90-88h.01M-40-120h.01M-110-40h.01M30-110h.01M-70-60h.01M10-70h.01', '#ffffff', 2.8); }
  shape(parent, 'M-180 60C-140 24-104 34-70 48C-34 16 20 18 60 44C96 22 140 26 180 52V120H-180Z', light ? '#a9dcb2' : '#1f3f63'); shape(parent, Array.from({ length: 15 }, (_, i) => rounded((i - 7) * 24 - 4, 58, 8, 62, 3)).join(''), '#ffffff', { opacity: light ? 1 : .85 }); slab(parent, -172, 54, 344.6, 9, 3, light ? '#ffffff' : '#dde4fa');
  slab(parent, -172, 108, 344.6, 100, 0, light ? '#f0be74' : '#4a3224'); slab(parent, -172, 108, 344.6, 6, 0, paint.woodDeep, { opacity: .5 }); stroke(parent, 'M-150-70Q-75-22 0-58T150-66', light ? '#8a6a1c' : '#8492c8', 2.6);
  const bulbs = [[-118, -52], [-82, -40], [-44, -42], [-8, -55], [34, -68], [74, -74], [112, -73]].map(([x, y]) => disc(parent, x, y + 5, 6, light ? '#ffffff' : '#ffd34d', { opacity: .95 })); pothos(stand(parent, -92, 140, 1.02), stage.theme, paint.coral); snakePlant(stand(parent, 96, 142, .95), stage.theme, paint.white);
  const host = new CoVang(parent).place(4, 142, 1.28);
  return time => { host.blink(blinkAt(time, [2.38])).tilt(4 * sin(time * 4)).wings(-6 + 4 * sin(time * 4), mix(0, waving(time, 2.16, 3, 3, 22), clamp(spring(time - 2, 2.6, .55), 0, 1.1))).speak(.7 * sin(PI * part(time, 2.14, 2.42))); if (!light) bulbs.forEach((node, i) => show(node, .55 + .45 * sin(time * 9 + i * 1.7))); };
};

/** Khung biến hình: khe nhìn đổi hình liên tục, lỗ khoá, cửa vòm, cửa tròn rồi ngôi nhà, mỗi hình thấy một căn phòng. Căn thứ năm là trang Hôm nay, khung nở ra bằng cả màn hình. */
export function shiftingFrame(stage: Stage): Draw {
  const light = stage.theme === 'light', { root } = stage, TURN = [.62, 1.16, 1.7, 2.62], LAST = [.36, .36, .38, .78], OPEN = TURN[3], WIDE = 2.36;
  const HALO = [330, 262, 204, 154, 111, 75, 45, 21], tones = light ? ['#ffc50f', '#ffcb1c', '#ffd12a', '#ffd73a', '#ffde52', '#ffe678', '#ffefa6', '#fff9df'] : ['#0d1326', '#10162c', '#131a33', '#171f3d', '#1c2649', '#232e57', '#2c3a70', '#4356a4'], edge = light ? '#ffffff' : '#ffe3a0';
  slab(root, -20, -20, W + 40, H + 40, 0, light ? '#ffc008' : '#0a1022'); const halos = HALO.map((_, i) => add(root, 'path', { fill: tones[i], stroke: tones[i], 'stroke-linejoin': 'round' })), glint = light ? null : starrySky(root, 918, 34, 4, [[30, 150, 384, 570], [80, 660, 334, 810]]);
  const rim = add(root, 'path', { fill: edge, stroke: edge, 'stroke-linejoin': 'round' }), hole = stage.clip('path'), strip = add(add(root, 'g', { 'clip-path': hole.url }), 'g'), rooms = [bedroom, kitchen, study, porch].map((room, i) => { const node = stand(strip, i * ROOM, 0); return { node, draw: room(node, stage) }; });
  const home = stage.home(root, hole.url), { letters, box } = stage.title(root, 694, 232), words = stage.caption(root, 792, 'Căn nào cũng là nhà mình'), flight = stage.flight({ from: box });
  // Quầng sáng quanh khung tròn mềm sẵn nên cần ít điểm hơn mép khung.
  const sharp = FRAMES.map(([top, steps]) => outline(220, top, steps)), soft = FRAMES.map(([top, steps]) => outline(72, top, steps));
  const drawn = (frames: Point[][], time: number, size: number, y: number) => {
    const from = Math.max(0, TURN.filter(at => time >= at).length - 1), x = part(time, TURN[from], TURN[from] + LAST[from]), gone = time < TURN[0] ? 0 : from === 3 ? glide(x) : x >= 1 ? 1 : overshoot(ease(x), .55), next = frames[from + 1];
    return 'M' + frames[from].map(([ax, ay], i) => `${n(CX + size * mix(ax, next[i][0], gone))} ${n(y + size * mix(ay, next[i][1], gone))}`).join('L') + 'Z';
  };
  return time => {
    glint?.(time); const open = glide(part(time, OPEN, OPEN + .78)), y = mix(356, CY, open), breath = 1 + .016 * sin(time * 2.6) * part(time, .5, .9) * (1 - part(time, 2.3, OPEN)), size = Math.max(.01, (time < OPEN ? clamp(spring(time - .02, 2, .52), 0, 1.2) * breath : 1) * TURN.slice(0, 3).reduce((sum, at) => sum + .05 * shake(time - at - .22, 3, 6), 1));
    halos.forEach((node, i) => set(node, { d: drawn(soft, Math.max(0, time - (7 - i) * (time > OPEN ? .016 : .045)), size, y), 'stroke-width': n(2 * HALO[i] * clamp(spring(time - .02 - (7 - i) * .035, 1.8, .62), 0, 1.15) * (1 + .05 * sin(time * 3 - i * .55))) }));
    const d = open > .998 ? `M-9 -9H${W + 9}V${H + 9}H-9Z` : drawn(sharp, time, size * (1 + .1 * open * open), y); set(rim, { d, 'stroke-width': n(16 * (1 - open)) }); set(hole.shape, { d });
    // Dải phòng trượt ngang mỗi lần khung đổi hình; lần cuối chỉ trượt vừa đủ cho trang Hôm nay lấp kín.
    const large = mix(1.02, WIDE, open), gone = TURN.reduce((sum, at, i) => sum + glide(part(time, at - .02, at + LAST[i] + (i === 3 ? -.08 : .02))) * (i === 3 ? .5 + CX / (ROOM * WIDE) : 1), 0); put(strip, CX - gone * ROOM * large, y, large);
    rooms.forEach(({ node, draw }, i) => { const near = open < .998 && Math.abs(gone - i) < .98; present(node, near); if (near) draw(time); });
    present(home.node, time > OPEN - .02); move(home.page, `translate(${n(CX + (3.5 - gone) * ROOM * large)} ${n(y)}) scale(${mix(.74, 1, clamp(open / .72)).toFixed(4)}) translate(0 ${-CY})`);
    popIn(time, [letters], .1, .022); tossHats(time - 2.06, [letters], 40); show(words, part(time, .9, 1.2) * (1 - part(time, 2.56, 2.72))); show(letters.node, flight.draw(time, OPEN - .06, OPEN + .56) ? 0 : 1);
  };
}

/** Nét phấn có hạt, hiện dần theo đường vẽ. Vẽ xong thì bỏ mặt nạ cho nhẹ. box là khung bao quanh nét. */
function chalkLine(stage: Stage, parent: Element, d: string, width: number, colour: string, grain: string, seed: number, box: Attrs) {
  const veil = stage.mask(box), line = stroke(veil.node, d, '#ffffff', width + 8, { pathLength: 1000 }), node = add(parent, 'g'), next = dice(seed * 77 + 5); stroke(node, d, colour, width, { opacity: .95 });
  for (let i = 0; i < 9; i++) { const gaps = Array.from({ length: 22 }, () => `${n(.2 + next() * next() * 2.6)} ${n(1.6 + next() * next() * 17)}`).join(' '); stroke(node, d, grain, width * (.07 + next() * .13), { 'stroke-dasharray': gaps, 'stroke-linecap': 'butt', transform: `translate(${n((next() - .5) * width * .86)} ${n((next() - .5) * width * .86)})`, opacity: .9 }); }
  return { node, draw: (x: number) => { set(line, { 'stroke-dasharray': `${n(1000 * clamp(x))} 3000` }); set(node, { mask: x >= 1 ? 'none' : veil.url }); show(node, x > 0 ? 1 : 0); } };
}

/** Cửa vẽ phấn: Cò Vàng vẽ một cánh cửa lên tường, vẽ tay nắm rồi đẩy. Sau cửa là chính trang Hôm nay; máy quay đi thẳng qua cửa vào đó. */
export function chalkDoor(stage: Stage): Draw {
  const light = stage.theme === 'light', { root } = stage, art = launchArt(stage.theme);
  const tone = light ? { wall: '#ffcb28', patch: '#ffd655', floor: '#fff4d2', skirting: '#ffffff', chalk: '#ffffff', door: '#ffd84e', frame: '#ffffff', halo: '#ffffff', tip: '#f1e6c6' } : { wall: '#1a2560', patch: '#232f76', floor: '#0e1538', skirting: '#3a4a98', chalk: '#eaf0ff', door: '#25327c', frame: '#ffe3a0', halo: '#ffdf98', tip: '#c9d4f8' };
  const FLOOR = 664, LEFT = 118, RIGHT = 296, RADIUS = 89, ARCH = 336, MIDDLE = (FLOOR + ARCH - RADIUS) / 2, KNOB = { x: 254, y: 494 }, arch = (bottom: number) => `M${LEFT} ${bottom}V${ARCH}A${RADIUS} ${RADIUS} 0 0 1 ${RIGHT} ${ARCH}V${bottom}`;
  // Vẽ khung cửa từ DRAW tới DRAWN, vẽ tay nắm tới TURNED, đẩy cửa lúc PUSH, máy quay tiến vào từ ENTER, Cò Vàng nhảy theo lúc HOP và đáp vào ô Trợ lý lúc LAND.
  const DRAW = .24, DRAWN = 1.74, GRIP = 1.97, TURNED = 2.18, FREE = 2.19, PUSH = 2.56, ENTER = 3.34, HOP = 3.28, LAND = 4.18, pace = bezier(.46, 0, .16, 1);
  // Trang Hôm nay đứng ngay sau cửa nên lúc đầu nhỏ SMALL lần, vừa khít lòng cửa. FAR là khoảng cách tới trang, tính theo khoảng cách tới cửa.
  const SMALL = .397, HOME_Y = FLOOR - 4 - H * SMALL / 2, FAR = .76 / (1 - SMALL);
  const wall = add(root, 'g'); slab(wall, -420, -420, W + 840, H + 840, 0, tone.wall);
  shape(wall, [[-30, 60, 190, 120], [250, 200, 220, 150], [-60, 420, 150, 170], [300, 470, 170, 110], [120, -60, 170, 90]].map(([x, y, w, h]) => `M${x} ${y + h * .5}C${x} ${y} ${x + w * .3} ${y - 12} ${x + w * .6} ${y + 6}C${x + w} ${y + 14} ${x + w + 10} ${y + h * .5} ${x + w * .86} ${y + h * .8}C${x + w * .6} ${y + h + 12} ${x + w * .2} ${y + h} ${x} ${y + h * .5}Z`).join(''), tone.patch, { opacity: light ? .45 : .4 });
  const warmth = stage.glow(wall, CX, 470, 330, light ? '#ffffff' : '#8e9bff', light ? .85 : .42); slab(wall, -420, FLOOR, W + 840, 700, 0, tone.floor); slab(wall, -420, FLOOR - 13, W + 840, 14, 0, tone.skirting, { opacity: light ? 1 : .8 }); slab(wall, -420, FLOOR + 1, W + 840, 5, 0, '#000000', { opacity: light ? .06 : .25 });
  const spill = shape(wall, `M${LEFT} ${FLOOR}H${RIGHT}L${RIGHT + 74} ${FLOOR + 118}H${LEFT - 74}Z`, stage.paint('linearGradient', { x1: 0, y1: FLOOR, x2: 0, y2: FLOOR + 118 }, light ? [[0, '#fffffff2'], [1, '#ffffff00']] : [[0, '#aeb9ff6b'], [1, '#aeb9ff00']]));
  // Phía sau cửa: nền của app ở xa, trang Hôm nay ở gần hơn. Ánh sáng chỉ loé rất ngắn lúc cửa vừa hé.
  const hole = stage.clip('path', { d: arch(FLOOR) + 'Z' }), beyond = add(root, 'g', { 'clip-path': hole.url }), ground = add(beyond, 'g'), page = add(beyond, 'g'); stage.picture(ground, art.ground);
  const pieces = new HomePieces(stage, page), whole = stage.picture(page, art.home); stage.logo(page); const flash = slab(beyond, -20, -20, W + 40, H + 40, 0, stage.paint('linearGradient', { x1: 0, y1: 250, x2: 0, y2: FLOOR }, light ? [[0, '#ffffff'], [1, '#fff6dc']] : [[0, '#e4e9ff'], [1, '#9c8cff']]));
  // Cánh cửa, nét phấn trên tường và tên app trên sàn.
  const front = add(root, 'g'), frame = stroke(front, arch(FLOOR) + 'Z', tone.frame, light ? 5 : 4), leaf = add(front, 'g'), panel = shape(leaf, arch(FLOOR) + 'Z', tone.door), draws = (parent: Element, d: string, width: number, seed: number, box: Attrs) => chalkLine(stage, parent, d, width, tone.chalk, tone.wall, seed, box);
  const outside = draws(leaf, arch(FLOOR - 16), 8.5, 1, { x: 100, y: 230, width: 214, height: 440 }), handle = add(leaf, 'g'), ring = draws(handle, `M265 494a11 11 0 1 1-22 0a11 11 0 1 1 22 0`, 6.5, 2, { x: 230, y: 470, width: 48, height: 48 }), pane = draws(leaf, 'M178 340a29 29 0 1 1 58 0a29 29 0 1 1-58 0M207 311V369M178 340H236', 5.5, 3, { x: 165, y: 298, width: 84, height: 84 });
  const halo = add(front, 'g'); for (const [width, opacity] of [[40, .07], [33, .09], [27, .11], [21, .14], [15, .2], [10, .3]]) stroke(halo, arch(FLOOR), tone.halo, width, { 'stroke-linecap': 'butt', opacity });
  const doodles = ([
    [light ? 'M62 132a22 22 0 1 1 44 0a22 22 0 1 1-44 0M84 98V88M84 176V166M50 132H40M128 132H118M60 108L53 101M108 108L115 101M60 156L53 163M108 156L115 163' : 'M96 98a34 34 0 1 0 22 58a28 28 0 1 1-22-58Z', 5, 1.46, 84, 132],
    ['M306 150c-14 0-16-19-2-21c0-18 24-22 31-9c8-9 25-4 24 9c14 1 13 21 0 21Z', 5, 1.6, 332, 140], ['M352 300c-20-13-18-31-8-31c6 0 8 6 8 6c0 0 2-6 8-6c10 0 12 18-8 31Z', 5, 1.74, 352, 280],
    ['M62 646V592M62 620c-14-2-18-12-16-18c10 2 15 9 16 18M62 612c12-2 16-10 15-16c-9 2-14 8-15 16M62 580a9 9 0 1 0 .01 0M62 580c-8-8-3-18 0-20c3 2 8 12 0 20M53 588c-10 4-18-3-19-6c4-4 14-4 19 6M71 588c10 4 18-3 19-6c-4-4-14-4-19 6', 4.6, 1.88, 62, 600], ['M348 420l5 11l12 1l-9 8l3 12l-11-6l-10 6l2-12l-9-8l12-1Z', 4.6, 2.02, 348, 435],
  ] as const).map(([d, width, from, cx, cy], i) => ({ line: draws(front, d, width, 10 + i, { x: cx - 60, y: cy - 60, width: 120, height: 120 }), from, cx, cy, i }));
  const stick = add(front, 'g'); slab(stick, -4.5, -4, 9, 26, 3, '#ffffff'); slab(stick, -4.5, -4, 9, 7, 3, tone.tip); const dust = Array.from({ length: 16 }, (_, i) => { const next = dice(i + 3); return { side: (next() - .5) * 14, size: 1 + next() * 1.6, from: DRAW + .02 + i * .092, node: disc(front, 0, 0, 1.6, tone.chalk) }; });
  const { letters } = stage.title(front, 716, 238), words = stage.caption(front, 816, 'Chưa có cửa thì tự vẽ lấy'), runner = add(root, 'g'), dive = stage.clip('path', { d: DIVE }).url, inner = add(runner, 'g'), co = new CoVang(inner), top = add(root, 'g'); top.append(pieces.tile);
  /** Đầu viên phấn đang ở đâu khi đã vẽ được x phần khung cửa. */
  const side = FLOOR - 16 - ARCH, trail = (x: number): Point => { const far = x * (2 * side + PI * RADIUS), turn = (far - side) / RADIUS; return far < side ? [LEFT, FLOOR - 16 - far] : turn < PI ? [CX - RADIUS * cos(turn), ARCH - RADIUS * sin(turn)] : [RIGHT, ARCH + far - side - PI * RADIUS]; }, traced = (time: number) => steady(part(time, DRAW, DRAWN));
  return time => {
    // Phối cảnh: cửa ở gần nên lớn nhanh, trang Hôm nay ở sau cửa nên lớn chậm hơn rồi dừng đúng cỡ thật.
    const gone = time <= ENTER ? 0 : pace(part(time, ENTER, ENTER + 1.04)), size = SMALL ** (1 - gone), grown = (size - SMALL) / (1 - SMALL), near = 1 / (1 - FAR + SMALL * FAR / size), through = near > 3.1, homeY = mix(HOME_Y, CY, grown);
    const door = `translate(${CX} ${n(mix(MIDDLE, CY, clamp((near - 1) / 2.2)))}) scale(${near.toFixed(4)}) translate(${-CX} ${-MIDDLE})`, plane = `translate(${CX} ${homeY.toFixed(3)}) scale(${size.toFixed(5)}) translate(${-CX} ${-CY})`;
    for (const node of [wall, front]) { move(node, door); present(node, !through); } move(hole.shape, door); set(beyond, { 'clip-path': through ? 'none' : hole.url }); for (const node of [page, top]) move(node, plane); move(ground, `translate(${CX} ${n(mix(MIDDLE + 6, CY, clamp(near - 1)))}) scale(${mix(.62, 1, clamp(near - 1)).toFixed(4)}) translate(${-CX} ${-CY})`);
    // Vẽ phấn.
    const [px, py] = trail(traced(time)); outside.draw(traced(time)); ring.draw(part(time, GRIP - .01, TURNED + .02)); pane.draw(part(time, 1.94, 2.24));
    for (const { line, from, cx, cy, i } of doodles) { line.draw(ease(part(time, from, from + .36))); move(line.node, `rotate(${n(time > PUSH ? 1.6 * Math.round(sin(time * 9 + i * 2)) : 0)} ${cx} ${cy})`); }
    for (const { side: drift, size: grain, from, node } of dust) { const past = time - from, [x, y] = trail(traced(from)); set(node, { cx: n(x + drift), cy: n(y + 90 * past * past + 20 * past), r: n(grain) }); show(node, past < 0 ? 0 : .9 * (1 - past / .55)); }
    // Mở cửa: tay nắm lún xuống, quầng sáng hiện quanh cửa, cánh cửa bật mở quá vuông góc.
    const swing = clamp(spring(time - PUSH, 1.3, .66), 0, 1.07), press = 1 - .16 * ease(part(time, PUSH - .2, PUSH - .08)) * (1 - part(time, PUSH + .02, PUSH + .12)); move(handle, `translate(${KNOB.x} ${KNOB.y}) scale(${press.toFixed(3)}) translate(${-KNOB.x} ${-KNOB.y})`); move(leaf, `translate(${LEFT} 0) skewY(${n(-6.5 * swing)}) scale(${mix(1, -.2, swing).toFixed(4)} 1) translate(${-LEFT} 0)`);
    show(panel, part(time, PUSH - .28, PUSH - .18)); show(halo, part(time, PUSH - .28, PUSH - .03) * (1 - part(time, PUSH + .08, PUSH + .34)) * (light ? 1 : .85)); show(warmth, part(time, PUSH - .08, PUSH + .28)); show(spill, part(time, PUSH + .04, PUSH + .34)); show(frame, part(time, PUSH + .04, PUSH + .16));
    present(beyond, time > PUSH - .03); show(flash, (light ? .92 : .7) * (1 - ease(part(time, PUSH + .01, PUSH + (light ? .22 : .19))))); pieces.wake(time - PUSH); show(whole, part(time, LAND + .3, LAND + .5));
    // Cò Vàng cầm phấn, đẩy cửa, vẫy chào rồi nhảy qua cửa.
    const reach = ease(part(time, DRAWN, GRIP)), loop = part(time, GRIP, TURNED) * 2 * PI, tipX = time > GRIP ? KNOB.x + 11 * cos(loop) : mix(px, KNOB.x + 11, reach), tipY = time > GRIP ? KNOB.y + 11 * sin(loop) : mix(py, KNOB.y, reach), busy = 1 - part(time, FREE, FREE + .1), heldX = clamp(tipX + 66, 70, 372), heldY = Math.min(tipY + 92, FLOOR + 8);
    const path = (held: number, back: number, brace: number, shove: number, rest: number) => track(time, [[FREE, held], [FREE + .18, back], [PUSH - .12, back], [PUSH, brace], [PUSH + .11, shove], [PUSH + .32, rest]], ease), standX = path(heldX, 319, 328, 300, 352), standY = path(heldY, 584, 580, 592, FLOOR + 34), lean = path(0, 0, 8, -13, 0);
    const fallen = Math.max(0, time - FREE - .04), rolled = clamp(fallen / .45); put(stick, tipX + 22 * rolled, fallen ? Math.min(FLOOR + 13, tipY + 900 * fallen * fallen) : tipY, 1, 1, mix(28 + 8 * sin(time * 13) * busy, 97, rolled)); show(stick, 1 - part(time, PUSH + .02, PUSH + .18));
    const flap = 1 - part(time, PUSH + .14, PUSH + .3), left = track(time, [[FREE, 96], [FREE + .16, 100], [PUSH, 98], [PUSH + .11, 122], [PUSH + .32, 8]], ease) + 8 * sin(time * 13) * busy, right = mix(mix(-8, waving(time, PUSH + .3, 2.6, 3, 22), clamp(spring(time - PUSH - .24, 2.6, .55), 0, 1.1)), -62 - 32 * sin(time * 24), flap);
    if (time < HOP) { move(runner, 'translate(0 0)'); co.place(standX, standY + 4 * sin(time * 15) * (1 - part(time, PUSH - .02, PUSH + .08)), .98, lean + 4 * sin(time * 7.5) * busy).wings(left, right); } else {
      // Đường bay tính trên mặt phẳng của trang Hôm nay, nên Cò nhỏ dần khi vào cửa và luôn rơi trúng ô Trợ lý.
      const x = part(time, HOP, LAND), forward = .7 * x * x * (3 - 2 * x) + .1 * x + .2 * x * x, sunk = clamp(spring(time - LAND, 2.6, .55), 0, 1.25), beat = .5 + .5 * sin(time * 36), take = clamp((time - HOP) / .1), fromX = (352 - CX) / SMALL + CX, fromY = (FLOOR + 34 - HOME_Y) / SMALL + CY; move(runner, plane);
      co.place(mix(fromX, CX, mix(forward, 1 - (1 - clamp(x * 1.05)) ** 2.3, .75)), time < LAND ? mix(fromY, 800, forward) - 215 * sin(PI * x) ** 1.1 / size : mix(800, 902.7, sunk), mix(.98 / SMALL, .9, 1 - (1 - ease(x)) ** 1.5), (x < .62 ? -10 * sin(PI * clamp(x * 1.6)) : 0) + (x < 1 ? 5 * sin(PI * clamp((x - .5) * 2)) : 0), 1, 1 + .05 * shake(time - LAND - .1, 3, 8)).wings(mix(left, mix(26, 98, beat), take), mix(right, -mix(26, 98, beat), take));
    }
    co.tilt(mix(-5, 0, part(time, PUSH - .04, PUSH + .08)) + 3.4 * sin(time * 5) * part(time, PUSH + .28, PUSH + .4) * (1 - part(time, HOP - .08, HOP))).look(-3.6 * (1 - part(time, PUSH + .16, PUSH + .26)), mix(-1, 0, part(time, FREE, FREE + .1)) + 1.4 * part(time, HOP, HOP + .08)).blink(time > HOP ? 1 : blinkAt(time, [1.24, PUSH + .54])).speak(.8 * sin(PI * part(time, PUSH + .32, PUSH + .62)) + .7 * sin(PI * part(time, HOP + .04, HOP + .32)));
    set(inner, { 'clip-path': time >= LAND - .02 ? dive : 'none' }); present(runner, time < LAND + .25); pieces.welcome(time - LAND, shake(time - LAND - .1, 2.6, 7));
    popIn(time, [letters], .1, .04); tossHats(time - PUSH - .18, [letters], 40); show(words, part(time, .95, 1.3) * (1 - part(time, ENTER - .02, ENTER + .12)));
  };
}

/** Hình tròn viết thành nét, để gộp nhiều hình vào một. */
const ring = (x: number, y: number, r: number) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0Z`;
/** Gom mọi hình cùng lớp, cùng màu thành một nét, nên cả khu phố nhiều trăm hình chỉ còn vài chục nét vẽ. width lớn hơn 0 là nét viền. */
function printer(parent: Element) {
  const plates = new Map<string, { layer: number; colour: string; width: number; opacity: number; d: string }>();
  return {
    ink: (layer: number, colour: string, d: string, { width = 0, opacity = 1 } = {}) => { const key = `${layer} ${colour} ${width} ${opacity}`, plate = plates.get(key) ?? { layer, colour, width, opacity, d: '' }; plate.d += d; plates.set(key, plate); },
    print: () => { for (const { colour, width, opacity, d } of [...plates.values()].sort((a, b) => a.layer - b.layer)) if (width) stroke(parent, d, colour, width, { 'stroke-linecap': 'butt', opacity }); else shape(parent, d, colour, { opacity }); },
  };
}
/** Tâm của mái nhà vàng, cũng là chỗ máy quay ngắm tới. */
const ROOF = { x: CX, y: 300 };

/** Khu phố nhìn từ trên cao: đường, công viên, mái ngói, mái tôn, sân thượng và khu vườn quanh ngôi nhà vàng. */
function neighbourhood(parent: Element, stage: Stage) {
  const light = stage.theme === 'light', { leaf, leafDeep, leafSoft, shade } = PAINT[stage.theme], next = dice(944), pick = <T>(from: readonly T[]) => from[Math.floor(next() * from.length)], { ink: press, print } = printer(parent); let seen = true; const ink: typeof press = (...plate) => { if (seen) press(...plate); };
  const tone = light ? { ground: '#f5dfa6', road: '#fff7e0', dash: '#e9cc86', lawn: '#a9d58a', mown: '#93c776', tank: ['#eef3fa', '#ffffff', '#d5deea'], rope: '#8a7340', window: '#ffffff' } : { ground: '#121a42', road: '#26316c', dash: '#4757a6', lawn: '#1f4b4a', mown: '#18403f', tank: ['#8ea0d6', '#a9b8ee', '#8495d2'], rope: '#9fb0e8', window: '#ffd27a' };
  const hips = light ? [['#ff7a45', '#e25a28', '#ff9a6e'], ['#ee5e40', '#c94429', '#f98468'], ['#f39a4b', '#d97f2e', '#ffbb78']] : [['#a8442a', '#7c2e1a', '#c25a3c'], ['#8e3a40', '#69272e', '#a84f54'], ['#a0622e', '#7b481e', '#ba7a42']];
  const tins = light ? [['#62aeeb', '#4b97d6'], ['#5cb98f', '#47a179'], ['#cbd5e3', '#afbccf']] : [['#2f5c94', '#264c7c'], ['#2c6a5c', '#23564a'], ['#5a68a0', '#4a5788']], decks = light ? [['#ffffff', '#f1e4c1'], ['#ffe6d4', '#f6cdae'], ['#e2effc', '#c6dbf0']] : [['#6b79b4', '#525f98'], ['#80645e', '#664e4a'], ['#55699e', '#435583']];
  slab(parent, -760, -900, 1950, 2400, 0, tone.ground); const dashes = { 'stroke-dasharray': '12 13' }, across = [-2, -1, 0, 1].map(k => ROOF.x + 165 + 330 * k), down = [-3, -2, -1, 0, 1, 2].map(k => ROOF.y + 156 + 312 * k);
  shape(parent, across.map(x => `M${x - 23} -900h46V1500h-46Z`).join(''), tone.road); stroke(parent, across.map(x => `M${x} -900V1500`).join(''), tone.dash, 2.4, dashes); shape(parent, down.map(y => `M-760 ${y - 23}H1190v46H-760Z`).join(''), tone.road); stroke(parent, down.map(y => `M-760 ${y}H1190`).join(''), tone.dash, 2.4, dashes);
  const tree = (x: number, y: number, k: number, layer = 2) => { ink(layer, shade, ring(x + 3 * k, y + 5 * k, 15 * k), { opacity: light ? .16 : .5 }); ink(layer + 1, leafDeep, ring(x, y, 14 * k)); for (const [a, b, r] of [[-6, -5, 10], [5, -6, 9], [-2, 5, 8]]) ink(layer + 2, leaf, ring(x + a * k, y + b * k, r * k)); ink(layer + 3, leafSoft, ring(x - 3 * k, y - 8 * k, 5 * k)); };
  const house = (x: number, y: number, width: number, height: number, kind: number) => {
    const a = width / 2, b = height / 2, block = (left: number, top: number, w: number, h: number, r: number) => rounded(x + left, y + top, w, h, r), trace = (...points: (readonly [number, number])[]) => 'M' + points.map(([px, py]) => `${n(x + px)} ${n(y + py)}`).join('L') + 'Z'; ink(0, shade, block(5 - a, 7 - b, width, height, 2), { opacity: light ? .17 : .5 });
    if (kind < .4) {      // mái ngói bốn phía
      const [side, dim, lit] = pick(hips), slope = Math.min(a, b) * .95, long = a - slope, tall = b - slope;
      if (width > height) { ink(3, lit, trace([-a, -b], [a, -b], [long, 0], [-long, 0])); ink(3, dim, trace([-a, b], [a, b], [long, 0], [-long, 0])); ink(3, side, trace([-a, -b], [-a, b], [-long, 0]) + trace([a, -b], [a, b], [long, 0])); }
      else { ink(3, lit, trace([-a, -b], [-a, b], [0, tall], [0, -tall])); ink(3, dim, trace([a, -b], [a, b], [0, tall], [0, -tall])); ink(3, side, trace([-a, -b], [a, -b], [0, -tall]) + trace([-a, b], [a, b], [0, tall])); }
      if (next() < .4) ink(4, tone.window, block(a * .3, -b * .62, 11, 11, 1.5), { opacity: .9 });
    } else if (kind < .66) {      // mái tôn, có khi có bồn nước nằm
      const [base, rib] = pick(tins); ink(3, base, block(-a, -b, width, height, 2)); for (let rx = 5 - a; rx < a; rx += 8) ink(4, rib, `M${n(x + rx)} ${n(y - b)}V${n(y + b)}`, { width: 2.4 });
      if (next() < .5) { ink(5, tone.tank[0], block(-a * .5, -b * .3, 28, 13, 6.5)); ink(6, '#ffffff', block(3 - a * .5, 3 - b * .3, 22, 3, 1.5), { opacity: .8 }); }
    } else {      // sân thượng: dây phơi, bồn nước đứng hoặc hàng chậu cây
      const [base, deck] = pick(decks), use = next(), pot = (i: number) => i % 2 ? leaf : leafDeep; ink(3, base, block(-a, -b, width, height, 3)); ink(4, deck, block(5 - a, 5 - b, width - 10, height - 10, 1.5));
      if (use < .42) { for (const line of [-b * .3, b * .42]) ink(5, tone.rope, `M${n(x - a + 12)} ${n(y + line)}H${n(x + a - 12)}`, { width: 1.4 }); for (let i = 0; i < 4; i++) for (const line of [-b * .3, b * .42]) if (next() < .85) { const cloth = block(14 - a + i * (width - 30) / 4, line - 1, 8 + next() * 5, 12 + next() * 5, 1); ink(6, pick(['#ff6f5e', '#ffc21a', '#5b8def', '#ffffff', '#7fcba0']), cloth); } }
      else if (use < .75) { ink(5, tone.tank[1], ring(x - a * .45, y - b * .3, 11)); ink(6, tone.tank[2], ring(x - a * .45, y - b * .3, 7)); for (let i = 0; i < 4; i++) ink(6, pot(i), ring(x + a * .62 - i % 2 * 15, y - b * .45 + i * 13, 5.5)); }
      else for (let i = 0; i < 6; i++) ink(6, pot(i), ring(x - a + 14 + i * (width - 28) / 5, y + b - 14, 6));
    }
  };
  // Khu phố gồm từng dãy ba nhà, cách nhau một con đường. Hàng trên cùng và hai cột ngoài cùng nằm ngoài tầm máy quay: chỉ xúc xắc cho đúng thứ tự, không vẽ.
  const step = (i: number, pitch: number) => i * pitch + 36 * Math.floor((i + 1) / 3);
  for (let row = -5; row <= 4; row++) for (let column = -4; column <= 4; column++) {
    if (!row && Math.abs(column) < 2) continue;
    seen = row > -5 && Math.abs(column) < 4;
    const x = ROOF.x + step(column, 98), y = ROOF.y + step(row, 92);
    if (next() < .11) { ink(1, tone.lawn, rounded(x - 46, y - 43, 92, 86, 8)); for (let k = 0; k < 4; k++) tree(x - 26 + k % 2 * 48 + next() * 8, y - 22 + Math.floor(k / 2) * 42 + next() * 6, .9 + next() * .45); }
    else house(x + (next() - .5) * 4, y + (next() - .5) * 4, 78 + next() * 13, 70 + next() * 13, next());
  }
  seen = true; const { x, y } = ROOF; ink(8, tone.lawn, rounded(x - 146, y - 45, 292, 96, 12)); for (let i = 0; i < 5; i++) ink(9, tone.mown, rounded(x - 146, y - 45 + i * 20, 292, 10, i ? 0 : 6), { opacity: .45 }); ink(10, tone.road, rounded(x - 11, y + 20, 22, 34, 4)); for (const [dx, dy, k] of [[-118, -14, 1.15], [-104, 28, .85], [116, 20, 1.2], [100, -24, .8]]) tree(x + dx, y + dy, k, 11);
  for (const [dx, dy, colour] of [[-132, 34, '#ff6fa6'], [-84, 38, '#ffffff'], [86, 40, '#ff6fa6'], [134, -26, '#ffffff'], [128, 44, '#ffc21a']] as const) for (let k = 0; k < 5; k++) ink(15, colour, ring(x + dx + 4 * cos(k * 1.2566), y + dy + 4 * sin(k * 1.2566), 3.2));
  print();
}

/** Rẽ mây: nhìn từ trên cao xuống, mây rẽ ra để lộ khu phố đầy mái nhà. Máy quay hạ dần xuống mái vàng ở giữa, cửa mái bật mở, Cò Vàng bay ra dẫn vào trang Hôm nay. */
export function partingClouds(stage: Stage): Draw {
  const light = stage.theme === 'light', { root } = stage, art = launchArt(stage.theme), paint = PAINT[stage.theme], OPEN = 2.62, LIFT = 2.52, LAND = 3.38, RUSH = 12.4;
  const tone = light ? { cloud: '#ffffff', under: '#ffe9b4', sky: '#ffcb2b', roof: ['#ffc61a', '#f0a800', '#ffdc5e'], attic: ['#5a70b8', '#34457e'], ladder: '#aebef0' } : { cloud: '#3a4a98', under: '#2a3778', sky: '#19235c', roof: ['#ffc21e', '#d99a08', '#ffd95e'], attic: ['#c25a1c', '#7a3210'], ladder: '#f0a050' };
  const town = add(root, 'g'); neighbourhood(town, stage); const waves = [0, 1].map(() => add(town, 'rect', { fill: 'none', stroke: light ? '#ffffff' : '#ffd84c', 'stroke-width': 4 }));
  // Mái nhà vàng, gốc toạ độ ở giữa mái: cửa mái, thang, Cò Vàng và hai cánh cửa.
  slab(town, ROOF.x - 71, ROOF.y - 48, 150, 110, 4, paint.shade, { opacity: light ? .26 : .6 }); const roof = stand(town, ROOF.x, ROOF.y); slab(roof, -80, -59, 160, 118, 5, '#ffffff'); shape(roof, 'M-76 -55H76L26 0H-26Z', tone.roof[2]); shape(roof, 'M-76 55H76L26 0H-26Z', tone.roof[1]); shape(roof, 'M-76 -55V55L-26 0ZM76 -55V55L26 0Z', tone.roof[0]);
  stroke(roof, [-44, -33, -22, -11].map(y => { const wide = n(73 - (55 + y) * 50 / 55); return `M-${wide} ${y}H${wide}M-${wide} ${-y}H${wide}`; }).join(''), '#b87a00', 1.6, { opacity: .35 }); const glow = stage.glow(roof, 0, 0, 120, light ? '#ffffff' : '#ffd888', light ? .8 : .82);
  slab(roof, -33, -33, 66, 66, 6, '#ffffff'); slab(roof, -28, -28, 56, 56, 3, stage.paint('linearGradient', { x1: 0, y1: -28, x2: 0, y2: 28 }, [[0, tone.attic[0]], [1, tone.attic[1]]])); stroke(roof, 'M-13-28V28M13-28V28M-13-14H13M-13 2H13M-13 18H13', tone.ladder, 3, { opacity: .75 });
  const hero = new CoVang(add(roof, 'g', { 'clip-path': stage.clip('path', { d: 'M-120-160H120V25.5H-120Z' }).url })), shutters = [-1, 1].map(side => { const node = add(roof, 'g'); slab(node, 0, -28, 28, 56, 3, paint.coral); stroke(node, 'M7-21V21M14-21V21M21-21V21', paint.coralDeep, 2.6); return { node, side }; });
  const riders = ([[ROOF.x + 176, 1, 0, '#ff5a3c'], [ROOF.x - 154, -1, .55, '#3e6fe0'], [ROOF.x + 176, 1, 1, '#2f9e74']] as const).map(([x, way, from, shirt]) => { const node = add(town, 'g'), bike = add(node, 'g', way > 0 ? {} : { transform: 'rotate(180)' }); if (!light) shape(bike, 'M-4-12L-17-62H17L4-12Z', '#ffe9a0', { opacity: .35 }); shape(bike, rounded(-4.5, -13, 9, 28, 4.5) + rounded(-10, -9, 20, 3.4, 1.7), '#15181f'); add(bike, 'ellipse', { cx: 0, cy: 3, rx: 8, ry: 6.5, fill: shirt }); disc(bike, 0, 1, 5.4, '#ffffff'); slab(bike, -6.5, 9, 13, 10, 2, '#ffc21a'); return { node, x, way, from }; });
  const BIRD = 'M-15 4C-10-5-5-5 0-1C5-5 10-5 15 4C10 0 5 1 0 6C-5 1-10 0-15 4Z', birds = [[0, 0], [30, 6], [24, 34]].map(([dx, dy]) => ({ dx, dy, under: shape(town, BIRD, paint.shade, { opacity: light ? .18 : .4 }), node: shape(town, BIRD, '#ffffff') }));
  // Ba lớp mây rẽ sang hai bên, và dải mây ở đáy đỡ tên app.
  const sky = slab(root, -10, -10, W + 20, H + 20, 0, tone.sky), PUFFS = [[0, 0, 62], [-64, 12, 46], [62, 8, 50], [-30, -36, 46], [36, -38, 42], [6, 32, 48], [-104, 24, 28], [104, 20, 30]], puff = (parent: Element) => { shape(parent, PUFFS.map(([x, y, r]) => ring(x + 3, y + 13, r)).join(''), tone.under); shape(parent, PUFFS.map(([x, y, r]) => ring(x, y, r)).join(''), tone.cloud); };
  const clouds = [[70, 150, 1.05, 0, 1], [330, 90, 1.2, 1, 1], [207, 300, 1.35, 0, 0], [40, 390, 1.1, 1, 1], [372, 330, 1.15, 0, 1], [190, 30, 1, 1, 1], [250, 520, 1.3, 0, 1], [70, 585, 1, 0, 1], [395, 560, 1.05, 1, 1], [130, 250, .8, 1, 2], [300, 215, .75, 0, 2]].map(([x, y, size, flip, deck], i) => {
    const node = add(root, 'g'), dx = x - ROOF.x, dy = y - ROOF.y, far = Math.hypot(dx, dy) + .01, side = deck ? dx / far : -1; puff(flip ? add(node, 'g', { transform: 'scale(-1 1)' }) : node);
    return { node, x, y, size, i, driftX: (Math.sign(side) || 1) * Math.max(Math.abs(side), .55) * (deck === 2 ? 672 : 560), driftY: (deck ? dy / far * .6 : -.25) * .7 * (deck === 2 ? 672 : 560) };
  });
  const bank = add(root, 'g'), HILLS = [[-14, 672, 62], [62, 640, 54], [140, 656, 52], [214, 634, 62], [296, 654, 54], [362, 638, 58], [430, 672, 62]]; shape(bank, HILLS.map(([x, y, r]) => ring(x, y, r)).join(''), tone.under); shape(bank, HILLS.map(([x, y, r]) => ring(x, y + 18, r)).join(''), tone.cloud); slab(bank, -30, 666, W + 60, 320, 0, tone.cloud);
  // Sau cửa mái là nền thật của app và một quầng sáng thu nhỏ dần, đi theo Cò Vàng.
  const hole = stage.clip('path'), beyond = add(root, 'g', { 'clip-path': hole.url }), ground = add(beyond, 'g'); stage.picture(ground, art.ground);
  const lamp = disc(beyond, 0, 0, 560, stage.paint('radialGradient', { cx: 0, cy: 0, r: 560 }, light ? [[0, '#fffef8'], [.3, '#fff9e2eb'], [.6, '#fff1c88c'], [.82, '#ffebb42e'], [1, '#ffe8a800']] : [[0, '#ffebc0'], [.16, '#ffd07afa'], [.36, '#ffa63cd6'], [.58, '#e8741c7a'], [.8, '#a8420e29'], [1, '#7a2a0800']]));
  const { letters, box } = stage.title(root, 682, 238), words = stage.caption(root, 782, 'Từ trên mây cũng thấy nhà mình', light ? undefined : '#e4eaff'), arrival = add(root, 'g'), pieces = new HomePieces(stage, arrival), whole = stage.picture(arrival, art.home);
  const flight = stage.flight({ from: box, edge: light ? {} : { stroke: '#0b1130', 'stroke-width': 9, 'stroke-linejoin': 'round', 'paint-order': 'stroke' }, pace: x => { const soft = (glide(x) + ease(x)) / 2, ahead = 1 - (1 - ease(x)) ** 2.2; return { x: ahead, y: soft, k: mix(soft, ahead, .45) }; } }), dive = stage.clip('path', { d: DIVE }).url, above = add(root, 'g'), guide = new CoVang(above); root.append(pieces.tile);
  /** Cò Vàng đứng ở cửa mái: độ cao, góc hai cánh và góc đầu. */
  const NEAR = 1.42, SIZE = .76, idle = (time: number) => ({ y: mix(128, 58, clamp(spring(time - 1.8, 1.9, .52), 0, 1.15)), tilt: 3 * sin(time * 5), left: mix(8, 122 + 10 * sin(time * 20), part(time, 2.04, 2.14) * (1 - part(time, 2.46, 2.56))), right: mix(-8, waving(time, 2.06, 2.4, 3, 22), clamp(spring(time - 1.98, 2.6, .55), 0, 1.1)) }), start = idle(LIFT);
  /** Đường bay của Cò Vàng: nhún lên khỏi cửa mái, lượn sang phải rồi sà xuống ô Trợ lý. */
  const glidePath = (x: number) => {
    const y0 = ROOF.y + start.y * NEAR, top = Math.min(y0 - 150, 430), go = .55 * x * x * (3 - 2 * x) + .15 * x + .3 * x * x, left = 1 - go, curve = (a: number, b: number, c: number, d: number) => left ** 3 * a + 3 * left * left * go * b + 3 * left * go * go * c + go ** 3 * d;
    return { x: curve(CX, mix(CX, 250, .35), 292, CX), y: curve(y0, top - 60, top + 20, 800), k: mix(SIZE * NEAR, .9, ease(part(x, .1, .92))) * (1 + .52 * clamp((2.2 - SIZE * NEAR) / 1.2) * sin(PI * clamp(x)) ** 1.3) };
  };
  return time => {
    // Máy quay hạ xuống mái nhà, tới OPEN thì lùi rất nhẹ lấy đà rồi lao qua cửa mái.
    const fall = part(time, .05, 1.95), low = mix(.74, NEAR, .25 * slowIn(fall) + .75 * glide(fall)), rush = part(time, OPEN - .04, OPEN + .56), deep = .55 * rush ** 2 + .45 * rush ** 3, zoom = (1 - .02 * sin(PI * clamp(part(time, OPEN - .1, OPEN + .56) / .4)) ** 2) * RUSH ** deep, eyeY = mix(ROOF.y, CY, (1 - RUSH ** -deep) / (1 - 1 / RUSH)), inside = time >= OPEN + .64;
    move(town, `translate(${CX} ${n(eyeY)}) rotate(${n(mix(-13, 0, ease(fall)))}) scale(${(low * zoom).toFixed(4)}) translate(${-ROOF.x} ${-ROOF.y})`); for (const node of [town, bank]) present(node, !inside);
    show(sky, 1 - ease(part(time, .1, .72))); present(sky, time < .75); for (const { node, x, y, size, i, driftX, driftY } of clouds) { const gone = ease(part(time, .1 + .05 * (i % 4), 1.42 + .06 * (i % 5))); put(node, x + driftX * gone + 4 * sin(time * 1.3 + i), y + driftY * gone, size * mix(1, 1.75, gone)); present(node, gone < 1); }
    for (const { node, x, way, from } of riders) put(node, x + 1.4 * sin(time * 7), way > 0 ? ROOF.y + 470 - 300 * (time - from) : ROOF.y - 420 + 280 * (time - from), 1, 1, 1.6 * sin(time * 7 + 1));
    birds.forEach(({ dx, dy, under, node }, i) => { const x = (time - .55) / 1.5, px = mix(ROOF.x - 230, ROOF.x + 250, x) - dx, py = mix(ROOF.y + 170, ROOF.y - 190, x) + dy, beat = .65 + .35 * sin(time * 17 + i * 2); put(node, px, py, beat, 1, 52); put(under, px + 22, py + 34, beat, 1, 52); });
    waves.forEach((node, i) => { const x = part(time, 1.34 + i * .24, 2 + i * .24), out = 70 * (1 - (1 - x) ** 2); set(node, { x: n(ROOF.x - 80 - out), y: n(ROOF.y - 59 - out), width: n(160 + 2 * out), height: n(118 + 2 * out), rx: n(5 + out * .8) }); show(node, x > 0 && x < 1 ? .95 * (1 - x) : 0); });
    const swing = clamp(spring(time - 1.62, 1.9, .58), 0, 1.12); for (const { node, side } of shutters) put(node, side * 28, 0, -side * mix(1, -.86, swing), 1 + .05 * sin(PI * clamp(swing))); show(glow, clamp(swing) * (light ? .9 : 1));
    popIn(time, [letters], .1, .022); tossHats(time - 2, [letters], 40); show(words, part(time, 1, 1.3) * (1 - part(time, OPEN - .02, OPEN + .1))); show(letters.node, flight.draw(time, OPEN + .02, OPEN + .78) ? 0 : 1); move(bank, `translate(0 ${n(3 * sin(time * 1.7) + 300 * ease(part(time, OPEN, OPEN + .5)))})`);
    // Lòng cửa mái nới dần cho tới khi phủ kín màn hình.
    const wide = ease(part(time, OPEN + .16, OPEN + .52)), half = mix(40, 264 / RUSH, wide), reach = mix(40, 545 / RUSH, wide), across = Math.max(40, half), tall = Math.max(40, reach); set(hole.shape, { d: rounded(ROOF.x - across, ROOF.y - tall, 2 * across, 2 * tall, 4), transform: `translate(${CX} ${n(eyeY)}) scale(${zoom.toFixed(4)}) translate(${-ROOF.x} ${-ROOF.y})` });
    const x = part(time, LIFT, LAND), at = glidePath(x), follow = ease(part(time, OPEN + .16, OPEN + .56)), shrink = part(time, OPEN + .1, OPEN + .86); show(beyond, part(time, OPEN - .02, OPEN + .2)); move(ground, `translate(${CX} ${CY}) scale(${mix(1.12, 1, slowOut(part(time, OPEN, OPEN + 1))).toFixed(4)}) translate(${-CX} ${-CY})`); put(lamp, mix(CX, at.x, follow), mix(CY - 10, at.y - 62 * at.k, follow), mix(2.6, light ? .55 : .24, 1 - (1 - shrink) ** 2.4)); show(lamp, 1 - part(time, OPEN + .48, OPEN + .92) ** 2);
    // Lúc mới cất cánh Cò còn ở trong lòng cửa mái, sau đó bay lên trên mọi thứ rồi chui vào ô Trợ lý.
    const { y, tilt, left, right } = idle(time), away = x >= .12, sunk = clamp(spring(time - LAND, 2.6, .55), 0, 1.25), beat = .5 + .5 * sin(time * 36), take = clamp((time - LIFT) / .1), turn = x < 1 ? 9 * sin(PI * x) : 0, scale = low * zoom;
    if (time < LIFT) hero.place(0, y, SIZE).look(1.5 * sin(time * 3) * part(time, 2.05, 2.2), -1.5).blink(blinkAt(time, [1.98, 2.44])).tilt(tilt).wings(left, right).speak(.85 * sin(PI * part(time, 2.06, 2.38)));
    else { const flyer = away ? guide : hero; if (away) guide.place(at.x, time < LAND ? at.y : mix(800, 902.7, sunk), at.k, turn, 1, 1 + .05 * shake(time - LAND - .1, 3, 8)); else hero.place((at.x - CX) / scale, (at.y - eyeY) / scale, at.k / scale, turn); flyer.wings(mix(start.left, mix(26, 96, beat), take), mix(start.right, -mix(26, 96, beat), take)).tilt(mix(start.tilt, 0, take)).blink(1).speak(.7 * sin(PI * part(time, LIFT + .02, LIFT + .3))).look(0, 1.6 * x); }
    show(hero.node, away ? 0 : 1); present(above, away && time < LAND + .25); set(above, { 'clip-path': time >= LAND - .02 ? dive : 'none' });
    present(arrival, time > OPEN - .02); pieces.gather(time - OPEN - .44); pieces.welcome(time - LAND, shake(time - LAND - .1, 2.6, 7)); show(whole, part(time, OPEN + 1.62, OPEN + 1.72));
  };
}
