/* Kho màn hình khởi động, xem ở Quản trị nội dung, mục Màn hình khởi động. App chưa dùng mẫu nào ở đây: màn hình đang chạy là mẫu 850, components/launch-screen.tsx.
 * Các mẫu vẽ bằng hàm theo thời gian (components/launch-kit.ts): bốn mẫu 870, 882, 892, 909 trong tệp này, ba mẫu 918, 937, 944 ở components/launch-openings.ts. Mẫu 777 Lỗ khoá vẽ bằng CSS, nằm ở components/launch-keyhole.tsx.
 *
 * Khi dùng một mẫu cho app:
 * 1. Đưa vào components/launch-screen.tsx, giữ nguyên phần khung: chờ app sẵn sàng, mạng chậm, mất mạng, giảm chuyển động, bay về đúng logo đang hiện.
 * 2. Phần mở đầu phải chạy bằng CSS từ khung hình đầu do máy chủ vẽ, vì lúc đó mã của app chưa tải. Số liệu vị trí và nhịp lấy trong hàm vẽ ở đây.
 * 3. Đổi màu nền ở LAUNCH_BASE (lib/launch-theme.ts), ba đầu trang, app Android, rồi chạy scripts/build-launch-images.mjs để ảnh mở app của iPhone trùng khung hình đầu.
 * 4. Mẫu 892 cần ô ứng dụng thật: các khối bay về đúng những ô người dùng đang để ở trang Hôm nay. Trang không có lưới ứng dụng (Đăng nhập, màn hình khoá) cần một đoạn kết riêng. */
import { CX, CY, FULL_NAME, H, HEADER, LETTERS, Lettering, NAME, PI, W, add, blend, centre, clamp, cos, dice, ease, glide, launchArt, mix, move, n, notches, overshoot, part, popIn, rounded, set, settle, shake, show, sin, slowIn, slowOut, spring, swell, tossHats, type Draw, type Stage } from './launch-kit';
import { chalkDoor, partingClouds, shiftingFrame } from './launch-openings';

/** seconds: cả mẫu dài bao lâu. still: giây có khung hình dùng cho hình nhỏ trong danh sách. */
export type LaunchDesign = { id: string; name: string; note: string; seconds: number; still: number; build: (stage: Stage) => Draw };

/** Tường chữ: mười một hàng tên app chạy so le, sáng dần từ hai đầu vào giữa. Đủ thì các hàng thẳng tắp rồi trượt sang hai bên. */
function wallOfNames(stage: Stage): Draw {
  const light = stage.theme === 'light', { root } = stage;
  const tone = light ? { odd: '#ffd02a', even: '#ffc71c', dim: '#f2b705', lit: '#fff8dc', warm: '#ff7a2f', ink: '#15181f' } : { odd: '#121a3e', even: '#0e1533', dim: '#263370', lit: '#5b74e8', warm: '#ffc93c', ink: '#ffffff' };
  const ROWS = 11, MIDDLE = 5, tall = H / ROWS, step = 330, size = .7, FULL = 2.5, LEAVE = 2.76, stamp = stage.name();
  add(stage.defs, 'path', { id: stamp, d: FULL_NAME, 'fill-rule': 'evenodd' });
  const home = stage.home();
  const rows = Array.from({ length: ROWS }, (_, row) => {
    const node = add(root, 'g'), band = { x: -8, y: n(row * tall - .5), width: W + 16, height: n(tall + 1) }, back = add(node, 'rect', { ...band, fill: row % 2 ? tone.odd : tone.even }), away = Math.abs(row - MIDDLE), cut = stage.clip('path');
    const line = (clip: string, fill: string) => {
      const run = add(add(node, 'g', { 'clip-path': clip }), 'g');
      for (let i = -2; i < 3; i++) if (row !== MIDDLE || i) add(run, 'use', { href: `#${stamp}`, fill, transform: `translate(${n(CX - 201.2 * size + i * step)} ${n((row + .5) * tall - 49.7 * size)}) scale(${size})` });
      return run;
    };
    return { node, back, runs: [line(stage.clip('rect', band).url, tone.dim), line(cut.url, (MIDDLE - away) % 2 ? tone.lit : tone.warm)], cut: cut.shape, row, away };
  });
  root.append(rows[MIDDLE].node);
  const name = add(root, 'g'), ghost = new Lettering(name, tone.dim).place({ x: 0, y: 0, k: 1 }), fill = stage.clip('path'), solid = new Lettering(add(name, 'g', { 'clip-path': fill.url }), tone.ink).place({ x: 0, y: 0, k: 1 }), flight = stage.flight();
  return time => {
    const left = Math.max(0, FULL - time);
    for (const { node, back, runs, cut, row, away } of rows) {
      const side = row % 2 ? 1 : -1, begin = row === MIDDLE ? 1.96 : .42 + (MIDDLE - away) * .31, x = ease(part(time, begin, begin + .46));
      const drift = row === MIDDLE ? 0 : side * (58 + 13 * (row * 7 % 5)) * left * (1 + .25 * left), shift = ((drift + step / 2) % step + step) % step - step / 2;
      for (const run of runs) move(run, `translate(${n(shift)} 0)`);
      set(cut, { d: x <= 0 ? 'M0 0' : swell(-10, W + 10, mix((row + 1) * tall + 4, row * tall - 6, x), 3.2 * sin(PI * x), .03, time * 9 + row, (row + 1) * tall + .5, 20) });
      if (row === MIDDLE) {      // hàng giữa ôm theo tên app lên tới đầu trang
        const up = glide(part(time, LEAVE, 3.44)), k = mix(NAME.k, HEADER.k, up), high = mix(tall + 1, 48, up);
        set(back, { y: n(time < LEAVE ? row * tall - .5 : mix(NAME.y, HEADER.y, up) + 49.7 * k - high / 2), height: n(high) });
        for (const run of runs) show(run, 1 - part(time, 2.7, 2.86));
        show(node, 1 - part(time, 3.42, 3.58));
      } else { const from = 2.8 + away * .062 + (row > MIDDLE ? .02 : 0); move(node, `translate(${n(side * (W + 40) * glide(part(time, from, from + .58)))} 0)`); }
    }
    const x = ease(part(time, 1.96, 2.42)); set(fill.shape, { d: time > FULL - .05 ? 'M-60 -200H470V200H-60Z' : swell(-20, 424, mix(118, -20, x), 3.6 * sin(PI * x), .04, time * 9, 150) });
    popIn(time, [ghost, solid], 0, .02); centre(name, 1 + .1 * shake(time - FULL, 2.6, 6.2)); tossHats(time - FULL, [ghost, solid]);
    home.zoom(mix(1.08, 1, slowOut(part(time, 2.9, 3.8)))); show(name, flight.draw(time, LEAVE, 3.44) ? 0 : 1);
  };
}

/** Hoa mai nở: hai cành vươn vào, mỗi nấc tải nở thêm hoa quanh tên app. Đủ hoa thì một bông lớn nở bung thành app. */
function apricotBlossom(stage: Stage): Draw {
  const light = stage.theme === 'light', { root } = stage;
  const tone = light ? { ground: ['#ffffff', '#fffaea', '#fff1cc'], ghost: '#f0e3bc', ink: '#15181f', branch: '#6b4423', petals: ['#ffc61a', '#ffd84f'], throat: '#fff0a8', stamen: '#e8590c', bud: '#8cc152', bloom: ['#ffc71a', '#ff7a2f', '#fff6d8'] }
    : { ground: ['#26316e', '#121a40', '#090d20'], ghost: '#303e7c', ink: '#ffffff', branch: '#8e6a4a', petals: ['#ffc93c', '#ffdd6e'], throat: '#fff3bd', stamen: '#ff7a2f', bud: '#6fae4a', bloom: ['#ffc93c', '#3f55d8', '#1f2b66'] };
  const PETAL = 'M0 0C-9.5 -5 -14 -15.5 -10.6 -24.6C-8.4 -30 -3.2 -31.6 0 -28.4C3.2 -31.6 8.4 -30 10.6 -24.6C14 -15.5 9.5 -5 0 0Z', THROAT = 'M0 0C-4.6 -4 -6 -10 -3.6 -15C-1.6 -12.6 1.6 -12.6 3.6 -15C6 -10 4.6 -4 0 0Z', FULL = 2.46;
  const threads = Array.from({ length: 10 }, (_, i) => { const turn = i * PI / 5 + .2, long = i % 2 ? 10.5 : 8; return [n(long * sin(turn)), n(-long * cos(turn))]; });
  const STAMEN = { lines: threads.map(([x, y]) => `M0 0L${x} ${y}`).join(''), dots: threads.map(([x, y]) => `M${x} ${y}h.01`).join('') };
  stage.ground(tone.ground);
  // Cành là đường cong đi qua các điểm, dày ở gốc, nhỏ dần ra ngọn.
  const bend = (points: number[][]) => points.slice(0, -1).flatMap((from, i) => { const before = points[Math.max(0, i - 1)], to = points[i + 1], after = points[Math.min(points.length - 1, i + 2)]; return Array.from({ length: 12 }, (_, k) => { const s = k / 12; return [0, 1].map(d => .5 * (2 * from[d] + (to[d] - before[d]) * s + (2 * before[d] - 5 * from[d] + 4 * to[d] - after[d]) * s * s + (3 * from[d] - before[d] - 3 * to[d] + after[d]) * s ** 3)); }); }).concat([points[points.length - 1]]);
  const grow = (line: number[][], thick: number, thin: number, x: number) => {
    const last = line.length - 1, tip = x * last, above: string[] = [], below: string[] = []; if (tip < .4) return 'M0 0';
    for (let i = 0; i <= Math.ceil(tip); i++) {
      const at = Math.min(i, tip), j = Math.min(last - 1, Math.floor(at)), [ax, ay] = line[j], [bx, by] = line[j + 1], px = mix(ax, bx, at - j), py = mix(ay, by, at - j), long = Math.hypot(bx - ax, by - ay) || 1, wide = mix(thick, thin, at / last) * clamp((tip - at) / 3 + .25), dx = (bx - ax) / long * wide, dy = (by - ay) / long * wide;
      above.push(`${n(px - dy)} ${n(py + dx)}`); below.unshift(`${n(px + dy)} ${n(py - dx)}`);
    }
    return `M${above.join('L')}L${below.join('L')}Z`;
  };
  const branches = ([[[[430, 150], [372, 196], [318, 214], [262, 262], [196, 276], [128, 316], [70, 318]], 8, 1.8, .12, 1.25], [[[352, 206], [330, 268], [346, 322], [384, 350]], 3.8, 1.2, .55, 1.3], [[[262, 262], [226, 226], [172, 214]], 3.4, 1.2, .7, 1.4], [[[-16, 752], [44, 700], [98, 682], [152, 632], [220, 618], [290, 574], [346, 574]], 8, 1.8, .2, 1.33], [[[62, 694], [84, 628], [66, 574], [30, 548]], 3.8, 1.2, .62, 1.4], [[[152, 632], [190, 668], [246, 682]], 3.4, 1.2, .78, 1.5]] as [number[][], number, number, number, number][])
    .map(([points, thick, thin, from, to]) => ({ line: bend(points), thick, thin, from, to, node: add(root, 'path', { fill: tone.branch }) }));
  // Hoa: chỗ, cỡ, lúc nở. Nụ: chỗ, lúc nhú.
  const flowers = [[70, 318, 1, .95], [128, 312, 1.32, .62], [198, 272, 1.05, 1.3], [172, 212, .9, 1.75], [262, 258, 1.42, .9], [320, 212, 1.15, 1.62], [384, 350, 1, 1.98], [336, 292, .82, 2.12], [346, 574, 1, 1.02], [286, 578, 1.32, .7], [218, 620, 1.05, 1.4], [246, 684, .9, 1.84], [150, 634, 1.42, .98], [96, 684, 1.15, 1.7], [30, 548, 1, 2.05], [78, 604, .82, 2.18]].map(([x, y, size, open], i) => {
    const node = add(root, 'g'), petals = Array.from({ length: 5 }, (_, k) => { const petal = add(node, 'g'); add(petal, 'path', { d: PETAL, fill: tone.petals[(i + k) % 2] }); add(petal, 'path', { d: THROAT, fill: tone.throat, opacity: .85 }); return petal; }), heart = add(node, 'g');
    add(heart, 'path', { d: STAMEN.lines, fill: 'none', stroke: tone.stamen, 'stroke-width': 1.1, 'stroke-linecap': 'round' }); add(heart, 'path', { d: STAMEN.dots, fill: 'none', stroke: tone.stamen, 'stroke-width': 3.4, 'stroke-linecap': 'round' }); add(heart, 'circle', { r: 3, fill: tone.stamen });
    return { node, petals, heart, x, y, size, open, turn: i * 47 % 72 };
  });
  const buds = [[226, 226, 1.3], [352, 322, 1.5], [100, 322, 1.1], [190, 668, 1.4], [62, 578, 1.6], [318, 566, 1.2], [300, 232, 1.35], [120, 664, 1.45]].map(([x, y, open]) => { const node = add(root, 'g'); add(node, 'circle', { r: 6.2, fill: tone.petals[0] }); add(node, 'path', { d: 'M-6.2 1C-5 7 5 7 6.2 1C3 3.4 -3 3.4 -6.2 1Z', fill: tone.bud }); return { node, x, y, open }; });
  const wild = dice(37), falling = Array.from({ length: 16 }, () => ({ x: wild() * W, phase: wild(), speed: .13 + wild() * .1, size: .42 + wild() * .3, turn: wild() * 360, node: add(root, 'path', { d: PETAL, fill: tone.petals[wild() < .5 ? 0 : 1], opacity: 0 }) }));
  const name = add(root, 'g'), ghost = new Lettering(name, tone.ghost).place({ x: 0, y: 0, k: 1 }), fill = stage.clip('path'), solid = new Lettering(add(name, 'g', { 'clip-path': fill.url }), tone.ink).place({ x: 0, y: 0, k: 1 });
  /** Bông mai lớn: năm cánh liền thành một nét, để làm khuôn mở app. */
  const bloom = (radius: number) => radius <= 0 ? 'M0 0' : Array.from({ length: 5 }, (_, i) => {
    const turn = i * 72 * PI / 180, at = (x: number, y: number) => `${n((x * cos(turn) - y * sin(turn)) * radius / 30)} ${n((x * sin(turn) + y * cos(turn)) * radius / 30)}`;
    return `M${at(0, 1.5)}C${at(-13, -4)} ${at(-17.6, -15.5)} ${at(-13.6, -24.6)}C${at(-10.6, -30.6)} ${at(-3.6, -32)} ${at(0, -28.4)}C${at(3.6, -32)} ${at(10.6, -30.6)} ${at(13.6, -24.6)}C${at(17.6, -15.5)} ${at(13, -4)} ${at(0, 1.5)}Z`;
  }).join('');
  const blooms = tone.bloom.map(colour => add(root, 'path', { fill: colour })), door = stage.clip('path'), home = stage.home(root, door.url), flight = stage.flight();
  const LEVELS = [[0, 108], [.62, 86], [1, 62], [1.42, 38], [1.82, 12], [2.16, -18]] as const;
  return time => {
    for (const { line, thick, thin, from, to, node } of branches) set(node, { d: grow(line, thick, thin, ease(part(time, from, to))) });
    flowers.forEach(({ node, petals, heart, x, y, size, open, turn }, i) => {
      const past = time - open, grown = clamp(spring(past, 1.5, .5)); show(node, past > 0 ? 1 : 0); if (past <= 0) return;
      move(node, `translate(${x} ${y}) rotate(${n(turn - 70 * (1 - grown) + 4 * sin(time * 1.6 + i))}) scale(${(size * clamp(grown * 1.4) * (1 + .1 * shake(time - FULL - .02 * (i % 8), 2.4, 6))).toFixed(3)})`);
      petals.forEach((petal, k) => { const wide = spring(past - k * .035, 1.7, .5); move(petal, `rotate(${k * 72}) scale(${mix(.25, 1, wide).toFixed(3)} ${wide.toFixed(3)})`); });
      move(heart, `scale(${spring(past - .2, 2, .5).toFixed(3)})`);
    });
    buds.forEach(({ node, x, y, open }, i) => move(node, `translate(${x} ${y}) rotate(${i * 50}) scale(${spring(time - open, 2, .5).toFixed(3)})`));
    falling.forEach(({ x, phase, speed, size, turn, node }, i) => { move(node, `translate(${n(x + 26 * sin(time * 1.5 + i))} ${n((time * speed + phase) % 1 * (H + 60) - 30)}) rotate(${n(turn + time * 70 * (i % 2 ? 1 : -1))}) scale(${size.toFixed(2)} ${(size * (.55 + .45 * sin(time * 2.4 + i))).toFixed(2)})`); show(node, .9 * part(time, .9, 1.5)); });
    popIn(time, [ghost, solid]); const stir = LEVELS.slice(1).reduce((sum, [at]) => sum + (time > at ? Math.exp(-5 * (time - at)) : 0), 0);
    set(fill.shape, { d: swell(-20, 424, time > FULL ? -240 : notches(time, LEVELS, 1.7, .68), 2.2 + 2.6 * stir, .04, time * 6.6, 150) }); centre(name, 1 + .075 * shake(time - FULL, 2.4, 6)); tossHats(time - FULL, [ghost, solid], 40);
    const radius = (from: number, to: number) => { const x = part(time, from, to); return 820 * (slowIn(x) + glide(x)) / 2; }, spin = mix(-60, 14, 1 - (1 - part(time, 2.9, 3.8)) ** 2);
    blooms.forEach((node, i) => set(node, { d: bloom(radius([2.9, 2.97, 3.05][i], [3.56, 3.64, 3.72][i])), transform: `translate(${CX} ${CY}) rotate(${n(spin + i * 6)})` }));
    set(door.shape, { d: bloom(radius(3.13, 3.8)), transform: `translate(${CX} ${CY}) rotate(${n(spin + 20)})` }); home.zoom(mix(1.12, 1, slowOut(part(time, 3.15, 4.05)))); show(name, flight.draw(time, 2.86, 3.5) ? 0 : 1);
  };
}

/** Khối chữ rơi: tám khối mang tám chữ rơi chồng thành ba tầng. Đủ tầng thì sàn nhún, tung cả tám khối về thành các ô ứng dụng ở trang Hôm nay. */
function fallingBlocks(stage: Stage): Draw {
  const light = stage.theme === 'light', { root } = stage;
  const tone = light ? { ground: ['#fff9e8', '#ffefc4', '#ffe39a'], floor: '#ffc71a', edge: '#f2ae00', ink: '#15181f', shade: '#d99a00', dust: '#ffcf52', rise: ['#ffc71a', '#fff6d8'] } : { ground: ['#26326f', '#121a40', '#0a0f24'], floor: '#33459e', edge: '#26357f', ink: '#ffffff', shade: '#0a0f28', dust: '#8fa2f0', rise: ['#33459e', '#1f2b66'] };
  stage.ground(tone.ground);
  const SIZE = 88, FLOOR = 622, LEVEL = [2, 2, 2, 1, 1, 0, 0, 0], PLACE = [0, 1, 2, 0, 1, 0, 1, 2], WIDE = [3, 2, 3], ORDER = [5, 7, 6, 3, 4, 0, 2, 1], DROP = .3, FULL = 2.44, LEAVE = 2.72;
  const blockX = (i: number) => CX + (PLACE[i] - (WIDE[2 - LEVEL[i]] - 1) / 2) * (SIZE + 7), blockY = (i: number) => FLOOR - SIZE / 2 - LEVEL[i] * (SIZE + 3), lands = LEVEL.map((_, i) => .86 + ORDER.indexOf(i) * .178);
  /** Tâm của mười hai ô ứng dụng ở trang Hôm nay, ô rộng 50 điểm. */
  const slot = (i: number) => ({ x: 60.375 + i % 4 * 97.75, y: 381.61 + Math.floor(i / 4) * 81 });
  const letterInk = (i: number) => i === 2 ? '#33270a' : '#ffffff';
  const floor = add(root, 'path', { fill: tone.floor }), edge = add(root, 'path', { fill: 'none', stroke: tone.edge, 'stroke-width': 4 }), shadows = lands.map(() => add(root, 'ellipse', { fill: tone.shade, ry: 7 }));
  const sheets = tone.rise.map(colour => add(root, 'path', { fill: colour })), door = stage.clip('path'), page = add(root, 'g', { 'clip-path': door.url }), art = launchArt(stage.theme);
  add(page, 'rect', { width: W, height: H, fill: light ? '#efeaf7' : '#100e15' }); stage.picture(page, art.ground);
  const slides = [[0, 346], [738, 158]].map(([y, height]) => { const slide = add(page, 'g'); stage.picture(add(slide, 'g', { 'clip-path': stage.clip('rect', { x: 0, y, width: W, height }).url }), art.home); return slide; }), whole = stage.picture(page, art.home);
  const wild = dice(61), dust = Array.from({ length: 64 }, (_, i) => ({ block: ORDER[i >> 3], side: i % 2 ? 1 : -1, vx: 40 + wild() * 150, vy: -20 - wild() * 110, size: 2.4 + wild() * 5, node: add(root, 'circle', { fill: tone.dust }) }));
  const pile = add(root, 'g'), corner = stage.clip('rect', { width: 50, height: 50, rx: 16 }).url;
  const tiles = Array.from({ length: 12 }, (_, i) => {
    const node = add(pile, 'g'); [[5, .05], [2.6, .07], [.4, .09]].forEach(([out, opacity]) => add(node, 'rect', { x: 1 - out, y: 4 - out, width: 48 + 2 * out, height: 48 + 2 * out, rx: 15 + out, fill: light ? '#5a3a00' : '#000000', opacity: light ? opacity : opacity * 1.9 }));
    const face = add(node, 'g', { 'clip-path': corner }), [plain, icon] = [0, 1].map(row => stage.picture(face, art.tiles, { x: -50 * i, y: -50 * row, width: 600, height: 100 }));
    return { icon, plain, place: (x: number, y: number, size: number, turn = 0, wide = 1, high = 1) => { move(node, `translate(${n(x)} ${n(y)}) rotate(${n(turn)}) scale(${(size * wide).toFixed(4)} ${(size * high).toFixed(4)}) translate(-25 -25)`); }, node };
  });
  // Bốn ô cuối hiện sau, nằm dưới các khối đang bay.
  for (const { node } of tiles.slice(8).reverse()) pile.insertBefore(node, tiles[0].node);
  const letters = stage.looseLetters();
  return time => {
    const press = time < LEAVE ? ease(part(time, LEAVE - .2, LEAVE)) * 26 : time < LEAVE + .6 ? -34 * shake(time - LEAVE + .02, 2.6, 6) + 26 * Math.exp(-14 * (time - LEAVE)) : 0, dent = (x: number) => press * Math.exp(-(((x - CX) / 150) ** 2)), up = (1 - settle(part(time, .1, .62))) * 300;
    const top = Array.from({ length: 41 }, (_, i) => { const x = -10 + i * (W + 20) / 40; return `${n(x)} ${n(FLOOR + dent(x) + up)}`; }).join('L'); set(floor, { d: `M-10 ${H + 20}L${top}L${W + 10} ${H + 20}Z` }); set(edge, { d: `M${top}` });
    lands.forEach((land, i) => {
      const x = blockX(i), y = blockY(i), fall = part(time, land - DROP, land), past = time - land, squash = shake(past, 3, 7.2), leave = LEAVE + LEVEL[i] * .022 + PLACE[i] * .012, go = part(time, leave, leave + .86), side = i % 2 ? 1 : -1, tile = tiles[i], letter = letters[i];
      let wide = past > 0 ? 1 + .17 * squash : 1 - .07 * fall, high = past > 0 ? 1 - .21 * squash : 1 + .11 * fall;
      // Khối ở dưới lún theo mỗi khi có khối rơi lên trên.
      const load = lands.reduce((sum, other, k) => LEVEL[k] > LEVEL[i] && Math.abs(blockX(k) - x) < SIZE * .75 ? sum + shake(time - other, 3.4, 9) : sum, 0), cheer = 1 + .07 * shake(time - FULL - LEVEL[i] * .05, 2.6, 6.4);
      wide *= 1 + .05 * load; high *= 1 - .07 * load;
      let px = x, py = (past > 0 ? y : mix(-90 - 20 * (i % 3), y, slowIn(fall))) + (time < LEAVE ? dent(x) : 0) + (1 - high) * SIZE / 2 + 3.5 * load * (LEVEL[i] ? 0 : .4), size = SIZE / 50, turn = side * 4 * shake(past, 2.2, 8); wide *= cheer; high *= cheer;
      if (go > 0) {
        const goal = slot(i), landed = time - leave - .86, bump = shake(landed, 3, 9), arc = -(300 + 40 * (i * 3 % 4) - LEVEL[i] * 30) * .82;
        px = mix(x, goal.x, ease(clamp(go * 1.05))); py = mix(y, goal.y, go) + 4 * go * (1 - go) * arc; size = mix(SIZE / 50, 1, ease(go)); turn = side * 360 * ease(go); wide = 1; high = 1;
        if (landed > 0) { py = goal.y - (landed < .24 ? 22 * sin(PI * landed / .24) : 0); wide = 1 + .1 * bump; high = 1 - .12 * bump; }
      }
      tile.place(px, py, size, turn, wide, high); show(tile.node, fall > 0 ? 1 : 0); show(tile.icon, part(go, .42, .62));
      set(shadows[i], { cx: n(x), cy: n(FLOOR + dent(x) + 7), rx: LEVEL[i] ? 0 : n(SIZE * .46 * mix(.3, 1, slowIn(fall))), opacity: n(.34 * slowIn(fall) * (1 - part(time, LEAVE, LEAVE + .12))) });
      // Chữ: tên app bật lên khỏi màn hình, theo khối rơi xuống, cuối cùng bay về đầu trang.
      const jump = part(time, .44 + i * .022, .78 + i * .022);
      if (time < land - DROP) {
        const k = NAME.k * spring(time - .02 - i * .035, 2.2, .52); letter.tint(tone.ink); show(letter.node, jump < 1 ? 1 : 0);
        letter.place(letter.x, letter.y - (jump > .16 ? slowIn((jump - .16) / .84) * 620 : 0), k);
      } else if (go <= 0) { letter.tint(letterInk(i)); show(letter.node, 1); letter.place(px, py, .62 * wide, .62 * high, turn); }
      else { const x2 = part(time, leave, leave + .8); letter.tint(blend(letterInk(i), tone.ink, part(x2, .02, .2))); show(letter.node, 1); letter.fly(x2, x, y, .62); }
    });
    for (const { block, side, vx, vy, size, node } of dust) { const past = time - lands[block], x = clamp(past / .46); set(node, past > 0 && x < 1 ? { cx: n(blockX(block) + side * (SIZE * .44 + vx * past)), cy: n(blockY(block) + SIZE / 2 - 3 + vy * past + 190 * past * past), r: n(size * (1 - x) * clamp(past / .03)), opacity: .85 } : { opacity: 0 }); }
    tiles.slice(8).forEach((tile, i) => { const from = LEAVE + .62 + i * .05, x = part(time, from, from + .44), goal = slot(i + 8); tile.place(goal.x, mix(goal.y - 81, goal.y, slowOut(x)), clamp(x * 2) * mix(.5, 1, overshoot(x, 1.3))); show(tile.node, x > 0 ? 1 : 0); });
    // Sàn dâng lên thành màn hình.
    const rise = (from: number, to: number, start = H + 40) => { const x = glide(part(time, from, to)), y = mix(start, -90, x); return x <= 0 ? 'M0 0' : `M-10 ${H + 20}${Array.from({ length: 31 }, (_, i) => { const at = -10 + i * (W + 20) / 30; return `L${n(at)} ${n(y - 70 * sin(PI * x) * cos((at - CX) / W * PI))}`; }).join('')}L${W + 10} ${H + 20}Z`; };
    set(sheets[0], { d: rise(LEAVE + .02, LEAVE + .6, FLOOR) }); set(sheets[1], { d: rise(LEAVE + .03, LEAVE + .64) }); set(door.shape, { d: rise(LEAVE + .11, LEAVE + .74) });
    slides.forEach((slide, i) => { const from = LEAVE + .36 + i * .06; move(slide, `translate(0 ${n((i ? 46 : -46) * (1 - settle(part(time, from, from + .62))))})`); show(slide, part(time, from, from + .3)); }); show(whole, part(time, LEAVE + 1.25, LEAVE + 1.43));
  };
}

/** Con lắc Newton: chữ T vung vào, chữ P bật ra, mỗi cú chạm sáng thêm hai chữ. Cú cuối cùng là cả màn hình app đu vào thay chỗ. */
function newtonCradle(stage: Stage): Draw {
  const light = stage.theme === 'light', { root } = stage;
  const tone = light ? { ground: ['#fff7dc', '#ffe48e', '#ffcf3f'], off: '#f3c750', ink: '#15181f', string: '#a9791a', bar: '#15181f', pin: '#ffc71a', spark: '#ff6a1f', shade: '#7a4a00' } : { ground: ['#26336f', '#141d48', '#0a0f26'], off: '#33428c', ink: '#ffffff', string: '#6377c8', bar: '#ffc93c', pin: '#15181f', spark: '#ffc93c', shade: '#000000' };
  stage.ground(tone.ground);
  const BAR = 284, HITS = [.84, 1.24, 1.62, 1.98, 2.3], SWING = [21, -21, 19, -15, 7], LEAVE = 2.6, ARRIVE = 3.1, PIVOT = -760;
  /** Chỗ buộc dây trên từng chữ, đổi sang điểm ảnh. */
  const knots = [[31, 23], [80.5, 4], [121.5, 23], [175, 23], [231, 27], [273.5, 23], [326.3, 4], [372, 23]].map(([x, y]) => ({ x: NAME.x + x * NAME.k, y: NAME.y + y * NAME.k }));
  const frame = add(root, 'g'), strings = knots.map(() => add(frame, 'path', { fill: 'none', stroke: tone.string, 'stroke-width': 1.8, 'stroke-linecap': 'round' })); add(frame, 'path', { d: rounded(CX - 164, BAR - 7, 328, 14, 7), fill: tone.bar }); for (const { x } of knots) add(frame, 'circle', { cx: n(x), cy: BAR, r: 2.6, fill: tone.pin });
  const name = add(root, 'g'), letters = LETTERS.map(({ shape }, i) => { const node = add(name, 'g'); return { node, face: add(node, 'path', { d: shape, 'fill-rule': 'evenodd', transform: `translate(${NAME.x} ${NAME.y}) scale(${NAME.k.toFixed(4)})` }), knot: add(node, 'circle', { cx: n(knots[i].x), cy: n(knots[i].y), r: 2.8, fill: tone.string }) }; }), sparks = add(root, 'path', { fill: 'none', stroke: tone.spark, 'stroke-width': 3.4, 'stroke-linecap': 'round' });
  // Bóng của tấm màn hình: một lớp nền rồi mười hai viền nối nhau, càng ra ngoài càng nhạt. Nhẹ hơn nhiều so với làm nhoè cả tấm ở từng khung hình.
  const card = add(root, 'g'), shade = add(card, 'g'), dark = light ? .18 : .34; add(shade, 'rect', { y: 10, width: W, height: H, rx: 50, fill: tone.shade, 'fill-opacity': dark });
  for (let i = 0; i < 12; i++) { const out = i * 4 + 2; add(shade, 'rect', { x: -out, y: 10 - out, width: W + 2 * out, height: H + 2 * out, rx: 50 + out, fill: 'none', stroke: tone.shade, 'stroke-width': 4, 'stroke-opacity': (dark * (1 - (i + .5) / 12) ** 2).toFixed(3) }); }
  const door = stage.clip('path'), home = stage.home(card, door.url), flight = stage.flight();
  /** Góc của từng chữ. T và P thay nhau vung ra, các chữ ở giữa chỉ rung nhẹ khi có va chạm. */
  const angle = (i: number, time: number) => {
    const outer = i === 0 ? 0 : i === 7 ? 1 : -1;
    if (outer < 0) return HITS.reduce((sum, hit, k) => { const past = time - hit - (k % 2 ? 7 - i : i) * .01; return sum + (k % 2 ? 1 : -1) * 1.5 * shake(past, 5.5, 13) * (1 - k * .12); }, 0);
    if (!outer && time < HITS[0]) return time < .63 ? SWING[0] * ease(part(time, .44, .63)) : SWING[0] * cos(PI / 2 * part(time, .63, HITS[0]));
    for (let k = 0; k < 4; k++) if (k % 2 !== outer && time >= HITS[k] && time < HITS[k + 1]) return SWING[k + 1] * sin(PI * part(time, HITS[k], HITS[k + 1]));
    return outer ? -5 * shake(time - HITS[4], 1.5, 5) : 0;
  };
  return time => {
    const pull = part(time, LEAVE - .1, LEAVE + .12); move(frame, `translate(0 ${n(-360 * (1 - spring(time - .02, 2, .62)) - 400 * slowIn(part(time, LEAVE - .1, LEAVE + .24)))})`);
    letters.forEach(({ node, face, knot }, i) => {
      const { x, y } = knots[i], turn = angle(i, time), drop = -(y + 140) * (1 - clamp(spring(time - .12 - i * .022, 2.1, .5), 0, 1.14)), lit = HITS[i >> 1] + .01 + i % 2 * .03, long = y + drop - BAR;
      move(node, `translate(0 ${n(drop)}) rotate(${n(turn)} ${n(x)} ${BAR})`); set(face, { fill: blend(tone.off, tone.ink, part(time, lit, lit + .1)) }); show(knot, 1 - part(time, LEAVE - .12, LEAVE - .06));
      set(strings[i], { d: `M${n(x)} ${BAR}L${n(mix(x - long * sin(turn * PI / 180), x, pull))} ${n(mix(Math.max(BAR, BAR + long * cos(turn * PI / 180)), BAR, pull))}` });
    });
    set(sparks, { d: HITS.map((hit, k) => {
      const past = time - hit; if (past < 0 || past > .26) return '';
      const x = NAME.x + (k % 2 ? 345 : 62) * NAME.k, open = 1 - (1 - past / .26) ** 2, soft = 1 - k * .12;
      return [-62, -90, -118, 62, 90, 118].map(turn => { const a = turn * PI / 180, near = mix(40, 58, open) * soft + (turn < 0 ? 8 : 4), far = near + 13 * soft * (1 - open); return `M${n(x + near * cos(a))} ${n(CY + 4 + near * sin(a))}L${n(x + far * cos(a))} ${n(CY + 4 + far * sin(a))}`; }).join('');
    }).join('') || 'M0 0' });
    // Cả màn hình app đu vào từ bên trái, treo ở một điểm rất cao.
    const swing = 31 * (1 - spring(time - LEAVE, 1.32, .8)), flat = ease(part(time, LEAVE + .4, LEAVE + .84)), size = mix(.93, 1, flat);
    show(card, time > LEAVE ? 1 : 0); move(card, `rotate(${swing.toFixed(3)} ${CX} ${PIVOT})`); set(door.shape, { d: rounded(0, 0, W, H, mix(52, .1, flat)) }); for (const node of [home.node, shade]) move(node, `translate(${CX} ${CY}) scale(${size.toFixed(4)}) translate(${-CX} ${-CY})`); show(shade, 1 - part(time, LEAVE + .55, LEAVE + .85));
    show(name, flight.draw(time, LEAVE - .12, LEAVE + .46) ? 0 : 1); move(flight.node, `rotate(${(swing * part(time, ARRIVE, ARRIVE + .12)).toFixed(3)} ${CX} ${PIVOT})`);
  };
}

/** Bảy mẫu vẽ theo thời gian, được chọn ngày 24 và 25/12/2026. Tên và số là tên đã gửi trong các đợt mẫu. */
export const LAUNCH_DESIGNS: readonly LaunchDesign[] = [
  { id: '870', name: 'Tường chữ', note: 'Tường chữ sáng dần từ hai đầu vào giữa, rồi trượt sang hai bên.', seconds: 4.65, still: 2.3, build: wallOfNames },
  { id: '882', name: 'Hoa mai nở', note: 'Cành mai nở dần quanh tên app, một bông lớn bung ra thành app. Hợp dịp Tết.', seconds: 4.75, still: 2.44, build: apricotBlossom },
  { id: '892', name: 'Khối chữ rơi', note: 'Tám khối rơi xuống chồng thành tên app, sàn nhún tung về thành các ô ứng dụng.', seconds: 4.85, still: 2.4, build: fallingBlocks },
  { id: '909', name: 'Con lắc Newton', note: 'Mỗi cú chạm sáng thêm hai chữ, cú cuối là cả màn hình app đu vào.', seconds: 4.9, still: 1.42, build: newtonCradle },
  { id: '918', name: 'Khung biến hình', note: 'Khung nhìn đổi từ lỗ khoá sang cửa vòm, cửa tròn rồi ngôi nhà, căn phòng cuối cùng là app.', seconds: 4.7, still: 2.3, build: shiftingFrame },
  { id: '937', name: 'Cửa vẽ phấn', note: 'Cò Vàng vẽ cánh cửa bằng phấn rồi đẩy ra, sau cửa là chính màn hình chính của app.', seconds: 5.4, still: 3.2, build: chalkDoor },
  { id: '944', name: 'Rẽ mây', note: 'Mây rẽ ra lộ khu phố nhìn từ trên cao, cửa mái nhà vàng mở, Cò Vàng dẫn vào app.', seconds: 4.7, still: 2.3, build: partingClouds },
];
