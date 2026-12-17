// Vị trí các thẻ trong chồng thẻ theo Motionary (cards.wallet-stack, cards.notification-stack, cards.stamp-card).
// Chỉ là phép tính vị trí và lịch dấu; dữ liệu thật do màn hình gọi truyền vào.
import { computeStreak, shiftDay } from './habits.ts';

export type CardSlot = { y: number; scale: number; z: number; covered: boolean };

// Chồng thẻ Ví: xoè ra thì mỗi thẻ đè thẻ trước, chỉ lộ dải đầu `peek`.
// Chọn một thẻ thì thẻ đó lên đầu, các thẻ còn lại xếp gọn ở đáy, cách nhau `step`, thu nhỏ từ 90% (thẻ sau cùng) lên dần 3% mỗi thẻ.
// Chiều cao khi đã chọn chừa đủ dải đầu của thẻ gần nhất trong xấp để còn chạm được.
export function walletStackLayout(count: number, selected: number | null, card = 168, peek = 46, step = 10) {
  if (selected === null || selected < 0 || selected >= count) {
    const slots: CardSlot[] = Array.from({ length: count }, (_, i) => ({ y: i * peek, scale: 1, z: i + 1, covered: i < count - 1 }));
    return { slots, height: count ? (count - 1) * peek + card : 0 };
  }
  const rest = Array.from({ length: count }, (_, i) => i).filter(i => i !== selected);
  const slots: CardSlot[] = [];
  rest.forEach((index, k) => { slots[index] = { y: card + step + k * step, scale: Math.round((0.9 + k * 0.03) * 1000) / 1000, z: index + 1, covered: k < rest.length - 1 }; });
  slots[selected] = { y: 0, scale: 1, z: count + 1, covered: false };
  return { slots, height: rest.length ? card + step + (rest.length - 1) * step + peek : card };
}

// Chồng thông báo: thu lại thì chỉ thẻ trước hiện nội dung, hai tấm phía sau lộ ra, mỗi tấm thấp hơn `drop` và nhỏ đi 5%.
// Xoè ra thì thành danh sách cách nhau `gap`.
export function notifyStackLayout(count: number, expanded: boolean, row = 64, gap = 6, drop = 12) {
  const slots = Array.from({ length: count }, (_, i) => {
    if (expanded) return { y: i * (row + gap), scale: 1, z: count - i, covered: false, hidden: false };
    const depth = Math.min(i, 2);
    return { y: depth * drop, scale: Math.round((1 - depth * 0.05) * 1000) / 1000, z: count - i, covered: i > 0, hidden: i > 2 };
  });
  return { slots, height: count ? expanded ? count * (row + gap) - gap : row + Math.min(count - 1, 2) * drop : 0 };
}

// Thẻ đóng dấu cho chuỗi thói quen: mỗi chặng 8 ngày liền, mỗi ngày một dấu.
// Ngày đầu chặng tính lùi từ hôm nay (đã làm) hoặc hôm qua (hôm nay chưa làm, chuỗi vẫn còn).
export type StampSlot = { day: string; stamped: boolean; today: boolean };
export function stampCard(dates: ReadonlySet<string>, today: string, size = 8) {
  const doneToday = dates.has(today), streak = computeStreak(dates, today);
  const filled = streak === 0 ? 0 : ((streak - 1) % size) + 1;
  const full = filled === size;
  // Đủ chặng từ hôm qua mà hôm nay chưa làm: mặt trước là chặng mới, hôm nay là ô đầu.
  const fresh = full && !doneToday;
  const shown = fresh ? 0 : filled;
  const end = doneToday ? today : shiftDay(today, -1);
  const start = shown ? shiftDay(end, -(shown - 1)) : today;
  const slots: StampSlot[] = Array.from({ length: size }, (_, i) => {
    const day = shiftDay(start, i);
    return { day, stamped: i < shown, today: day === today };
  });
  return { size, streak, filled: shown, full, fresh, chapter: streak ? Math.floor((streak - 1) / size) + 1 : 0, doneToday, slots, next: doneToday ? -1 : shown };
}

// Độ nghiêng (±12°) và vị trí bảy giọt mực cố định theo ngày, để mở lại vẫn y như lúc đóng.
export function stampSeed(day: string) {
  let h = 2166136261;
  for (let i = 0; i < day.length; i++) { h ^= day.charCodeAt(i); h = Math.imul(h, 16777619); }
  const rand = () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 10000) / 10000; };
  const tilt = Math.round((rand() * 24 - 12) * 10) / 10;
  const specks = Array.from({ length: 7 }, (_, i) => {
    const angle = (i / 7) * Math.PI * 2 + rand() * 0.7, dist = 18 + 3 + rand() * 8, size = 1.5 + rand() * 2;
    return { x: Math.round(Math.cos(angle) * dist * 10) / 10, y: Math.round(Math.sin(angle) * dist * 10) / 10, size: Math.round(size * 10) / 10 };
  });
  return { tilt, specks };
}

// Lưới bento (cards.bento-expand): chưa chọn thì hai cột, ô lẻ cuối trải hết bề ngang.
// Chọn một ô thì ô đó thành ô lớn ở trên (cao theo nội dung), các ô khác thu thành dải ô nhỏ ở dưới, giữ nguyên thứ tự.
// Nhiều ô (như 9 góc sống của Xem nhanh) thì dải xuống hàng, tối đa `perRow` ô mỗi hàng để ô nhỏ vẫn đủ rộng để chạm.
export type BentoFrame = { x: number; y: number; w: number; h: number };
export function bentoLayout(count: number, selected: number | null, width: number, heroHeight: number, gap = 10, tile = 112, strip = 62, perRow = 4) {
  const half = (width - gap) / 2;
  if (selected === null || selected < 0 || selected >= count) {
    const frames: BentoFrame[] = Array.from({ length: count }, (_, i) => {
      const wide = count % 2 === 1 && i === count - 1;
      return { x: wide ? 0 : (i % 2) * (half + gap), y: Math.floor(i / 2) * (tile + gap), w: wide ? width : half, h: tile };
    });
    return { frames, height: count ? Math.ceil(count / 2) * (tile + gap) - gap : 0 };
  }
  const others = Array.from({ length: count }, (_, i) => i).filter(i => i !== selected);
  const columns = Math.max(1, Math.min(others.length, perRow)), rows = Math.ceil(others.length / columns);
  const w = others.length ? (width - gap * (columns - 1)) / columns : 0;
  const frames: BentoFrame[] = [];
  frames[selected] = { x: 0, y: 0, w: width, h: heroHeight };
  others.forEach((index, slot) => { frames[index] = { x: (slot % columns) * (w + gap), y: heroHeight + gap + Math.floor(slot / columns) * (strip + gap), w, h: strip }; });
  return { frames, height: others.length ? heroHeight + gap + rows * strip + (rows - 1) * gap : heroHeight };
}
