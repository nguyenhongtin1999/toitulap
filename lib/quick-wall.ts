import { normalizeQuickWall, type LifeChange, type LifeItem } from './life-spaces.ts';
import { lunarToSolar, lunarYearName, solarToLunar } from './lunar.ts';

// Xem nhanh, bản thử bức tường (Mẫu 100.4.72.19): kiểu tường và đồ treo trên tường, chọn trong bảng Tuỳ chỉnh bức tường.
// Lưu là một mục của sổ "quickview" như cách sắp xếp Các góc sống: trên máy này trước, lên tài khoản khi bạn chọn Lưu vào tài khoản.
export type WallStyle = 'plain' | 'pastel' | 'hoian' | 'brick' | 'tile' | 'terrazzo' | 'wood' | 'bamboo';
export type WallLeft = 'clock' | 'zodiac' | 'radio' | 'tally';
export type WallCenter = 'tv' | 'window';
export type WallTop = 'none' | 'shelf' | 'chalk';
export type WallTet = 'auto' | 'on' | 'off';
export type QuickWallLook = { style: WallStyle; tet: WallTet; left: WallLeft; center: WallCenter; top: WallTop; lunar: boolean };
export type WallOption<K extends string> = { key: K; name: string; note: string };

export const DEFAULT_WALL: QuickWallLook = { style: 'plain', tet: 'auto', left: 'clock', center: 'tv', top: 'none', lunar: false };

/** Kiểu tường, xếp theo chất liệu. Chỉ đổi nền tường; chữ trên tường có nền riêng nên vẫn đọc rõ. */
export const WALL_STYLE_GROUPS: { title: string; styles: WallOption<WallStyle>[] }[] = [
  { title: 'Sơn và vôi', styles: [
    { key: 'plain', name: 'Vôi kem', note: 'Mặc định' },
    { key: 'pastel', name: 'Pastel', note: 'Tím nhạt, dịu mắt' },
    { key: 'hoian', name: 'Vàng Hội An', note: 'Vôi vàng loang phố cổ' },
  ] },
  { title: 'Gạch và đá', styles: [
    { key: 'brick', name: 'Gạch trần', note: 'Gạch đỏ như quán cà phê' },
    { key: 'tile', name: 'Gạch bông', note: 'Hoa văn nhà phố' },
    { key: 'terrazzo', name: 'Đá mài', note: 'Lấm tấm hạt đá' },
  ] },
  { title: 'Gỗ và tre', styles: [
    { key: 'wood', name: 'Ốp gỗ', note: 'Thanh gỗ sẫm' },
    { key: 'bamboo', name: 'Tre', note: 'Nhà vườn miền Tây' },
  ] },
];
export const WALL_STYLES = WALL_STYLE_GROUPS.flatMap(group => group.styles);

export const WALL_TOP: WallOption<WallTop>[] = [
  { key: 'none', name: 'Không treo gì', note: 'Tường gọn như hiện tại' },
  { key: 'shelf', name: 'Kệ treo Bộ nhanh', note: 'Ứng dụng hay dùng lên đầu trang' },
  { key: 'chalk', name: 'Bảng phấn hôm nay ăn gì', note: 'Món nên dùng sớm, bữa hôm nay' },
];
export const WALL_LEFT: WallOption<WallLeft>[] = [
  { key: 'clock', name: 'Đồng hồ kim', note: 'Giờ hiện tại, lúc cập nhật' },
  { key: 'zodiac', name: 'Đồng hồ giờ Tý Sửu', note: '12 canh giờ, ngày can chi' },
  { key: 'radio', name: 'Đài nhỏ đọc tin', note: 'Chạm để nghe tóm tắt' },
  { key: 'tally', name: 'Bảng nhỏ đếm việc', note: 'Trễ, hôm nay, sắp tới' },
];
export const WALL_CENTER: WallOption<WallCenter>[] = [
  { key: 'tv', name: 'Tivi bản tin', note: 'Thời tiết, sọc màu khi tải' },
  { key: 'window', name: 'Cửa sổ dây phơi', note: 'Trời bên ngoài, phơi đồ được không' },
];
export const WALL_TET: WallOption<WallTet>[] = [
  { key: 'auto', name: 'Tự trang trí dịp Tết', note: 'Từ 23 tháng Chạp đến mùng 7 Tết' },
  { key: 'on', name: 'Trang trí ngay', note: 'Băng đỏ, cành mai, bao lì xì' },
  { key: 'off', name: 'Không trang trí', note: 'Giữ tường như ngày thường' },
];

const pick = <K extends string>(options: readonly WallOption<K>[], value: string, fallback: K): K =>
  options.some(option => option.key === value) ? value as K : fallback;

/** Cách bày bức tường đã lưu; lựa chọn app không biết thì dùng mặc định. */
export function readQuickWall(items: readonly LifeItem[]): QuickWallLook {
  const saved = items.find(item => item.id === 'wall' && item.kind === 'wall');
  const data = saved ? normalizeQuickWall(saved.id, saved.day, saved.data) : null;
  if (!data) return DEFAULT_WALL;
  return {
    style: pick(WALL_STYLES, data.style, DEFAULT_WALL.style), tet: pick(WALL_TET, data.tet, DEFAULT_WALL.tet),
    left: pick(WALL_LEFT, data.left, DEFAULT_WALL.left), center: pick(WALL_CENTER, data.center, DEFAULT_WALL.center),
    top: pick(WALL_TOP, data.top, DEFAULT_WALL.top), lunar: data.lunar,
  };
}
export const isDefaultWall = (look: QuickWallLook) =>
  (Object.keys(DEFAULT_WALL) as (keyof QuickWallLook)[]).every(key => look[key] === DEFAULT_WALL[key]);
/** Thay đổi để lưu; trở về mặc định thì xoá mục đã lưu. */
export function quickWallChange(look: QuickWallLook): LifeChange {
  return isDefaultWall(look) ? { id: 'wall', deleted: true } : { id: 'wall', kind: 'wall', day: null, data: { ...look } };
}

// Ngày giờ theo lối xưa, tính ngay trên máy (giờ Việt Nam).
export const CANH = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'] as const;
const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'] as const;
/** Canh giờ của một giờ trong ngày: 0 là giờ Tý (23 giờ đến 1 giờ), 6 là giờ Ngọ (11 giờ đến 13 giờ). */
export const canhOf = (hour: number) => Math.floor(((hour + 1) % 24) / 2);
/** Giờ bắt đầu của một canh: Tý 23, Sửu 1, Dần 3… */
export const canhStart = (canh: number) => (canh * 2 + 23) % 24;
const dayNumber = (day: string) => { const [y, m, d] = day.split('-').map(Number); return Math.floor(Date.UTC(y, m - 1, d) / 86400000) + 2440588; };
const nextDay = (day: string) => new Date(Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10) + 1)).toISOString().slice(0, 10);
/** Can chi của một ngày dương lịch YYYY-MM-DD, ví dụ Ất Sửu. */
export const dayCanChi = (day: string) => { const jd = dayNumber(day); return `${CAN[(jd + 9) % 10]} ${CANH[(jd + 1) % 12]}`; };
/** Ngày âm ngắn: 9/11, tháng nhuận ghi thêm chữ nhuận. */
export const lunarShort = (day: string) => { const lunar = solarToLunar(day); return `${lunar.day}/${lunar.month}${lunar.leap ? ' nhuận' : ''}`; };
/** Tên ngày trong dịp Tết (23 tháng Chạp đến mùng 7 Tết); ngoài dịp Tết là null. */
export function tetDayName(day: string): string | null {
  const lunar = solarToLunar(day);
  if (lunar.month === 12 && !lunar.leap && lunar.day >= 23) {
    const after = solarToLunar(nextDay(day));
    return after.month === 1 && after.day === 1 ? `${lunar.day} Tết` : `${lunar.day} tháng Chạp`;
  }
  return lunar.month === 1 && !lunar.leap && lunar.day <= 7 ? `Mùng ${lunar.day} Tết` : null;
}
/** Tết sắp tới (mùng 1 tháng Giêng): tên năm và ngày dương lịch YYYY-MM-DD. */
export function nextTet(day: string): { name: string; day: string } | null {
  const year = solarToLunar(day).year + 1, first = lunarToSolar(1, 1, year);
  return first ? { name: lunarYearName(year), day: first } : null;
}
// ---------------------------------------------------------------- Kênh thông tin trên tivi (bản thử 10 kênh)
const pad2 = (n: number) => String(n).padStart(2, '0');
/** Năm cũ sắp qua: còn mấy ngày nữa là hết năm (không tính hôm nay). */
export const yearLeft = (day: string) => ({ year: Number(day.slice(0, 4)), days: dayNumber(`${day.slice(0, 4)}-12-31`) - dayNumber(day) });

/** Các dịp đặc biệt trong năm (không phải ngày nghỉ lễ) kèm gợi ý quà ngắn; dịp âm lịch đổi sang dương lịch theo từng năm. */
const OCCASIONS: readonly ({ name: string; short: string; gift: string; motif: 'tree' | 'heart' | 'flower' | 'moon' | 'book' | 'balloon' } & ({ solar: readonly [number, number] } | { lunar: readonly [number, number] }))[] = [
  { name: 'Lễ Tình nhân', short: 'Lễ Tình nhân', solar: [2, 14], gift: 'hoa, sô-cô-la', motif: 'heart' },
  { name: 'Quốc tế Phụ nữ', short: 'Quốc tế Phụ nữ', solar: [3, 8], gift: 'hoa, bữa tối ấm', motif: 'flower' },
  { name: 'Quốc tế Thiếu nhi', short: 'Thiếu nhi', solar: [6, 1], gift: 'sách, đồ chơi', motif: 'balloon' },
  { name: 'Lễ Vu Lan', short: 'Lễ Vu Lan', lunar: [7, 15], gift: 'về thăm bố mẹ', motif: 'flower' },
  { name: 'Tết Trung thu', short: 'Trung thu', lunar: [8, 15], gift: 'bánh, đèn lồng', motif: 'moon' },
  { name: 'Phụ nữ Việt Nam', short: 'Phụ nữ VN', solar: [10, 20], gift: 'hoa, khăn choàng', motif: 'flower' },
  { name: 'Nhà giáo Việt Nam', short: 'Nhà giáo VN', solar: [11, 20], gift: 'thiệp, sách hay', motif: 'book' },
  { name: 'Giáng sinh', short: 'Giáng sinh', solar: [12, 25], gift: 'khăn len, thiệp', motif: 'tree' },
];
export type Occasion = { name: string; short: string; day: string; days: number; gift: string; motif: 'tree' | 'heart' | 'flower' | 'moon' | 'book' | 'balloon' };
export function nextOccasion(day: string): Occasion | null {
  const year = Number(day.slice(0, 4)), today = dayNumber(day);
  let best: Occasion | null = null;
  for (const y of [year, year + 1]) for (const o of OCCASIONS) {
    const date = 'solar' in o ? `${y}-${pad2(o.solar[0])}-${pad2(o.solar[1])}` : lunarToSolar(o.lunar[1], o.lunar[0], y);
    if (!date) continue;
    const days = dayNumber(date) - today;
    if (days >= 0 && (!best || days < best.days)) best = { name: o.name, short: o.short, day: date, days, gift: o.gift, motif: o.motif };
  }
  return best;
}

/** Giờ nên đi ngủ: theo giờ ngủ đã đặt trong Nhịp ngày; chưa đặt thì lùi 8 tiếng từ giờ dậy (chưa đặt giờ dậy thì lấy 6:30). */
export type Bedtime = { sleep: string; wake: string; hours: number; left: number | null; late: number | null; custom: boolean };
export function bedtime(settings: { wakeAt?: string; sleepAt?: string } | null | undefined, hour: number, minute: number): Bedtime {
  const valid = (t?: string): t is string => !!t && /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
  const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5)), fmt = (m: number) => `${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`;
  const wake = valid(settings?.wakeAt) ? settings.wakeAt : '06:30';
  const sleep = valid(settings?.sleepAt) ? settings.sleepAt : fmt((toMin(wake) - 480 + 1440) % 1440);
  const night = (toMin(wake) - toMin(sleep) + 1440) % 1440, since = (hour * 60 + minute - toMin(sleep) + 1440) % 1440;
  return { sleep, wake, hours: night / 60, left: since < night ? null : 1440 - since, late: since < night ? since : null, custom: valid(settings?.wakeAt) || valid(settings?.sleepAt) };
}

/** Phơi đồ hôm nay: dựa trên lời nhắc phơi đồ sẵn có, thêm mốc giờ nên phơi hoặc nên cất (mặc định 14 giờ và 17 giờ) và thời tiết ngày mai. */
export function dryingPlan(weather: { code: number; isDay: boolean; forecastDay: string; forecast: readonly { day: string; code: number }[] }, hour: number,
  hours: { dryBefore: number; takeInBefore: number } = { dryBefore: 14, takeInBefore: 17 }) {
  const hint = dryingHint(weather), tomorrow = weather.forecast.find(row => row.day === nextDay(weather.forecastDay))?.code;
  const small = tomorrow === undefined ? '' : wet(tomorrow) ? 'Ngày mai: có mưa' : 'Ngày mai: khô ráo';
  if (hint.tone === 'warn') { const [head, rest = ''] = hint.text.split(', '); return { headline: head, line: rest ? rest.charAt(0).toLocaleUpperCase('vi') + rest.slice(1) : '', small, tone: hint.tone }; }
  const line = hour < hours.dryBefore ? `Phơi trước ${hours.dryBefore} giờ` : hour < hours.takeInBefore ? `Cất đồ trước ${hours.takeInBefore} giờ` : 'Nên cất đồ vào';
  return { headline: weather.code <= 1 ? 'Nắng tốt' : 'Khô ráo', line, small, tone: hint.tone };
}

/** Mức chất lượng không khí theo thang VN_AQI (Quyết định 1459/QĐ-TCMT) và lời khuyên ngắn; mức tia UV theo thang của WHO. */
export const aqiLevel = (aqi: number) => aqi <= 50 ? { name: 'Tốt', color: '#00e400', advice: 'Không khí trong lành', short: 'Trong lành' }
  : aqi <= 100 ? { name: 'Trung bình', color: '#ffff00', advice: 'Người nhạy cảm chú ý', short: 'Nên chú ý' }
  : aqi <= 150 ? { name: 'Kém', color: '#ff7e00', advice: 'Nên đeo khẩu trang', short: 'Đeo khẩu trang' }
  : aqi <= 200 ? { name: 'Xấu', color: '#ff0000', advice: 'Giảm ra ngoài trời', short: 'Giảm ra ngoài' }
  : aqi <= 300 ? { name: 'Rất xấu', color: '#8f3f97', advice: 'Hạn chế ra ngoài', short: 'Hạn chế ra ngoài' }
  : { name: 'Nguy hại', color: '#7e0023', advice: 'Ở trong nhà, đóng cửa', short: 'Ở trong nhà' };
/** Vị trí trên thang VN_AQI (0 là đầu mức Tốt, 6 là hết mức Nguy hại) để vẽ vạch chỉ trên cột màu của kênh Không khí. */
export function aqiScale(aqi: number) {
  const edges = [0, 50, 100, 150, 200, 300, 500];
  for (let i = 0; i < 6; i++) if (aqi <= edges[i + 1]) return i + Math.max(0, aqi - edges[i]) / (edges[i + 1] - edges[i]);
  return 6;
}
/** Cảnh trời của kênh Phơi đồ: mưa, trời tối, nhiều mây hoặc sương, hay nắng. */
export const laundrySky = (code: number, isDay: boolean): 'sun' | 'cloud' | 'rain' | 'night' => wet(code) ? 'rain' : !isDay ? 'night' : code >= 3 ? 'cloud' : 'sun';
export const uvLevel = (uv: number) => uv < 3 ? 'thấp' : uv < 6 ? 'trung bình' : uv < 8 ? 'cao' : uv < 11 ? 'rất cao' : 'cực cao';

/** Kênh Đếm ngày Tết trên tivi: còn mấy ngày đến mùng 1 Tết sắp tới; từ mùng 1 đến mùng 7 Tết thì là lời chúc năm mới (festive). */
export type TetCount = { name: string; day: string; days: number; festive: string | null; year: string };
export function tetCountdown(day: string): TetCount | null {
  const next = nextTet(day);
  if (!next) return null;
  const today = tetDayName(day);
  return { name: next.name, day: next.day, days: dayNumber(next.day) - dayNumber(day), festive: today?.startsWith('Mùng') ? today : null, year: lunarYearName(solarToLunar(day).year) };
}
// Cảnh nền màn hình tivi: theo buổi trong ngày (giờ của app) và kiểu trời của bản tin thời tiết.
export type TvDaypart = 'sang' | 'trua' | 'chieu' | 'toi';
export type TvSky = 'clear' | 'cloud' | 'overcast' | 'fog' | 'rain' | 'snow' | 'storm';
/** Sáng từ 5 giờ, trưa từ 11 giờ, chiều từ 14 giờ, tối từ 18 giờ đến trước 5 giờ sáng hôm sau. */
export const tvDaypart = (hour: number): TvDaypart => hour >= 5 && hour < 11 ? 'sang' : hour >= 11 && hour < 14 ? 'trua' : hour >= 14 && hour < 18 ? 'chieu' : 'toi';
/** Cảnh của bản tin theo giờ, khớp với trời sáng hay tối trong bản tin (biểu tượng mặt trời hay mặt trăng): trời đã tối thì là cảnh tối,
 * sau 18 giờ mà trời còn sáng thì vẫn là cảnh chiều. */
export const tvScenePart = (hour: number, isDay: boolean): TvDaypart => { const part = tvDaypart(hour); return !isDay ? 'toi' : part === 'toi' ? (hour < 12 ? 'sang' : 'chieu') : part; };
/** Kiểu trời theo mã thời tiết WMO: quang, ít mây, nhiều mây, sương mù, mưa, tuyết, dông. */
export const tvSky = (code: number): TvSky => code <= 1 ? 'clear' : code === 2 ? 'cloud' : code === 3 ? 'overcast' : code <= 48 ? 'fog' : code <= 67 || (code >= 80 && code <= 82) ? 'rain' : code <= 86 ? 'snow' : 'storm';
/** Có trang trí Tết trên tường hôm nay không. */
export const tetShown = (look: QuickWallLook, day: string) => look.tet === 'on' || (look.tet === 'auto' && tetDayName(day) !== null);

// Cửa sổ dây phơi: lời nhắc phơi đồ theo thời tiết hiện tại và mã thời tiết cả ngày hôm nay.
export type DryingHint = { text: string; tone: 'good' | 'warn' };
const wet = (code: number) => code >= 51;
export function dryingHint(weather: { code: number; isDay: boolean; forecastDay: string; forecast: readonly { day: string; code: number }[] }): DryingHint {
  const today = weather.forecast.find(row => row.day === weather.forecastDay)?.code;
  if (wet(weather.code)) return { text: 'Đang mưa, nhớ cất đồ', tone: 'warn' };
  if (!weather.isDay) return { text: 'Trời tối, nên cất đồ', tone: 'warn' };
  if (today !== undefined && wet(today)) return { text: 'Có mưa, để ý cất đồ', tone: 'warn' };
  if (weather.code === 45 || weather.code === 48) return { text: 'Trời ẩm, đồ lâu khô', tone: 'warn' };
  return { text: 'Phơi đồ được', tone: 'good' };
}

// Bảng phấn: hai món trong tủ đồ ăn tới hạn sớm nhất (trong 2 ngày) và bữa hôm nay.
export type ChalkMenu = { soon: { title: string; note: string }[]; meal: string };
const SLOT: Record<string, string> = { sang: 'sáng', trua: 'trưa', toi: 'tối', phu: 'phụ' };
export function chalkMenu(pantry: { items: readonly { title: string; expiry: string; used: boolean }[]; meals: readonly { title: string; day: string; status: string; slot?: string }[] }, today: string): ChalkMenu {
  const tomorrow = nextDay(today), limit = nextDay(tomorrow);
  const soon = pantry.items.filter(item => !item.used && item.expiry && item.expiry <= limit)
    .sort((a, b) => a.expiry.localeCompare(b.expiry)).slice(0, 2)
    .map(item => ({ title: item.title, note: item.expiry < today ? 'đã quá hạn' : item.expiry === today ? 'dùng hôm nay' : item.expiry === tomorrow ? 'hạn ngày mai' : 'hạn ngày kia' }));
  const meals = pantry.meals.filter(meal => meal.day === today), planned = meals.find(meal => meal.status === 'planned');
  const meal = planned ? `Bữa ${planned.slot && SLOT[planned.slot] ? SLOT[planned.slot] : 'hôm nay'}: ${planned.title}` : meals.length ? `Đã ăn ${meals.length} bữa hôm nay` : 'Chưa lên lịch bữa, chạm để chọn';
  return { soon, meal };
}

// Đài nhỏ: lời tóm tắt hôm nay để máy đọc thành tiếng (khoảng nửa phút).
const spokenTime = (time: string) => { const [h, m] = time.split(':').map(Number); return m ? `${h} giờ ${m}` : `${h} giờ`; };
export function radioScript(input: { date: string; weather: { city: string; temp: number; name: string; max: number; min: number } | null; late: number; now: number; soon: number; next: { title: string; when: string } | null; timed: readonly { title: string; time: string }[] }): string {
  const parts = [`Hôm nay là ${input.date}.`];
  const w = input.weather;
  parts.push(w ? `Thời tiết ${w.city} ${w.temp} độ, ${w.name.toLowerCase()}, cao nhất ${w.max} độ, thấp nhất ${w.min} độ.` : 'Chưa có bản tin thời tiết.');
  const counts = [[input.late, 'việc trễ'], [input.now, 'việc hôm nay'], [input.soon, 'việc sắp tới']].filter(([n]) => (n as number) > 0).map(([n, label]) => `${n} ${label}`);
  parts.push(counts.length ? `Bạn có ${counts.length > 1 ? counts.slice(0, -1).join(', ') + ' và ' + counts.at(-1) : counts[0]}.` : 'Chưa có việc cần để ý.');
  if (input.next) parts.push(`Nên làm tiếp: ${input.next.title}, ${input.next.when.toLowerCase()}.`);
  if (input.timed.length) parts.push(`Việc có giờ hôm nay: ${input.timed.slice(0, 3).map(item => `${item.title} lúc ${spokenTime(item.time)}`).join(', ')}.`);
  return parts.join(' ');
}
