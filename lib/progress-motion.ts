// Chuyển động của bản tin tuần ở trang Tiến độ: một khung trắng, khối màu sau hình nắn từ dáng này sang dáng khác, màu của
// thẻ sau tràn vào từ bên phải theo ngón tay. `place` là chỗ đang xem tính bằng thẻ: 1,5 là đang ở giữa thẻ thứ hai và thứ ba.
// Vòng không có điểm cuối: qua thẻ cuối là tới thẻ đầu, vẫn đi cùng chiều, không tua ngược.

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
export const wrap = (index: number, count: number) => ((index % count) + count) % count;
const smooth = (value: number) => { const k = clamp(value, 0, 1); return k * k * (3 - 2 * k); };

// ---- Vẽ
/** Dáng của khối màu: [số múi, độ sâu, góc xoay]. Thẻ đầu luôn là hình tròn nên chỗ nối vòng không bao giờ thấy giật. */
const SHAPES = [[0, 0, 0], [8, .055, 0], [4, .13, 45], [12, .045, 0], [3, .1, -90], [5, .125, -90]] as const;
const POINTS = 144, RADIUS = 97, TURN = 36;
const outlines = SHAPES.map(([lobes, depth, turn]) => Array.from({ length: POINTS }, (_, i) => 1 - depth + depth * Math.cos(lobes * (i / POINTS * 2 - turn / 180) * Math.PI)));

/** Hai thẻ đang thấy ở một chỗ: thẻ đi ra, thẻ đi vào, và đã đi được bao nhiêu phần đường. */
export function reelAt(place: number, count: number) {
  const floor = Math.floor(place + 1e-4), part = place - floor;
  return { out: wrap(floor, count), into: wrap(floor + 1, count), part: part < 1e-4 ? 0 : part };
}
/** Đường viền của khối màu, tâm ở 0, bán kính 97. */
export function shapePath({ out, into, part }: ReturnType<typeof reelAt>) {
  const from = outlines[out % outlines.length]!, to = outlines[into % outlines.length]!, mix = smooth(part), turn = (out + part) * TURN * Math.PI / 180;
  let path = '';
  for (let i = 0; i < POINTS; i++) { const reach = (from[i]! + (to[i]! - from[i]!) * mix) * RADIUS, angle = i / POINTS * 2 * Math.PI + turn; path += `${i ? 'L' : 'M'}${(reach * Math.cos(angle)).toFixed(1)} ${(reach * Math.sin(angle)).toFixed(1)}`; }
  return path + 'Z';
}
/** Góc của kim đồng hồ: 0 điểm nằm ngang bên trái, 100 điểm nằm ngang bên phải. Thẻ vào tới đâu kim chạy tới đó, quá đà một chút rồi về. */
export function needleAngle(score: number, shown = 1) {
  const left = clamp(shown, 0, 1) - 1, swing = 1 + 2.2 * left ** 3 + 1.2 * left ** 2;
  return clamp(-90 + clamp(score, 0, 100) * 1.8 * swing, -90, 92);
}
/** Chấm của thẻ đang xem dài ra, chấm của thẻ vừa qua ngắn lại. */
export const dotShare = (index: number, { out, into, part }: ReturnType<typeof reelAt>) => index === out ? smooth(1 - part) : index === into ? smooth(part) : 0;

// ---- Kéo, thả, tự sang thẻ
/** Thời gian trượt sang một thẻ khi tự sang hoặc khi chạm chấm, tính bằng mili giây. */
export const GLIDE = 820;
const SPRING = 12.5, FLICK = .4, MEMORY = 90;
const ease = (k: number) => k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
/** Nhả tay thì dừng ở thẻ nào: hất nhanh là sang một thẻ theo chiều hất, kéo chậm thì về thẻ gần hơn; mỗi lần không quá một thẻ. */
export function landing(place: number, speed: number, home: number) {
  const next = Math.abs(speed) > FLICK ? speed > 0 ? Math.floor(place) + 1 : Math.ceil(place) - 1 : Math.round(place);
  return clamp(next, home - 1, home + 1);
}

export type Reel = ReturnType<typeof createReel>;
/** `draw` vẽ một chỗ bất kỳ; `rest` gọi khi đã đứng yên, cho biết vừa tự trượt tới hay vừa rời ngón tay; `calm` là người dùng
    chọn giảm chuyển động, khi đó thẻ đổi ngay. */
export function createReel({ count, start = 0, draw, rest, calm }: { count: number; start?: number; draw: (place: number) => void; rest: (slid: boolean) => void; calm: () => boolean }) {
  let place = start, goal = start, frame = 0, slid = false, grip: { x: number; from: number; home: number; trail: { x: number; at: number }[] } | null = null;
  const paint = (next: number) => { place = next; draw(next); };
  const halt = () => { cancelAnimationFrame(frame); frame = 0; };
  // Đứng yên rồi thì gọi lại đúng số thứ tự thẻ, để con số không lớn mãi sau nhiều vòng.
  const stay = (next: number) => { goal = wrap(next, count); paint(goal); rest(slid); };
  const run = (step: (seconds: number) => number | null, end: number) => {
    halt(); goal = end;
    if (calm()) { stay(end); return; }
    const from = performance.now();
    const tick = () => { const next = step((performance.now() - from) / 1000); if (next === null) { frame = 0; stay(end); } else { paint(next); frame = requestAnimationFrame(tick); } };
    frame = requestAnimationFrame(tick);
  };
  const glide = (end: number) => { slid = true; const from = place, time = GLIDE + 90 * Math.max(0, Math.abs(end - from) - 1); run(seconds => { const k = seconds * 1000 / time; return k >= 1 ? null : from + (end - from) * ease(k); }, end); };
  const spring = (end: number, speed: number) => { const off = place - end, push = speed + SPRING * off; run(seconds => { const fade = Math.exp(-SPRING * seconds), left = (off + push * seconds) * fade; return seconds > .1 && Math.abs(left) < .0012 ? null : end + left; }, end); };
  return {
    get place() { return place; },
    get moving() { return frame !== 0 || grip !== null; },
    redraw: () => draw(place),
    /** Ngón tay vừa đặt xuống: thẻ đang trôi thì đứng lại dưới ngón tay. */
    hold(x: number, at: number) { const home = frame ? goal : Math.round(place); halt(); slid = false; grip = { x, from: place, home, trail: [{ x, at }] }; },
    /** Bắt đầu tính quãng kéo từ đây, để thẻ không nhảy một đoạn lúc nhận ra là đang kéo ngang. */
    grab(x: number, at: number) { if (grip) { grip.x = x; grip.trail = [{ x, at }]; } },
    pull(x: number, at: number, width: number) { if (!grip || !(width > 0)) return; grip.trail.push({ x, at }); paint(grip.from - (x - grip.x) / width); },
    release(at: number, width: number, flung = true) {
      if (!grip) return;
      const { home, trail } = grip; grip = null;
      const last = trail.at(-1)!, first = trail.find(point => last.at - point.at <= MEMORY) ?? last, span = last.at - first.at;
      const speed = flung && width > 0 && span > 0 && at - last.at < 60 ? (first.x - last.x) / width / span * 1000 : 0;
      const end = landing(place, speed, home);
      if (Math.abs(place - end) < .0005) stay(end); else spring(end, speed);
    },
    /** Sang thẻ sau hoặc thẻ trước, tính từ thẻ đang nhắm tới. */
    by(step: number) { glide(goal + step); },
    /** Tới một thẻ theo đường gần hơn. */
    to(index: number) { let step = wrap(index - goal, count); if (step > count / 2) step -= count; if (step) glide(goal + step); },
    stop: halt,
  };
}

/** Hình của ngày vừa đánh dấu xong nảy lên. */
export const popDay = (picture: Element | null | undefined) => { if (picture && typeof picture.animate === 'function') picture.animate([{ transform: 'scale(.3) rotate(-25deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 620, easing: 'cubic-bezier(.3,1.5,.5,1)' }); };
