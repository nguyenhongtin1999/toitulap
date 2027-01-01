// Thẻ số dư kiểu Live Balance Card (Motionary): đường số dư dự tính theo lịch thu chi đã nhập trong Ví.
// Chỉ đọc số liệu người dùng đã ghi; không có giá trị thì không vẽ đường giả.
export type ProjectionPoint = { day: string; balance: number };
export type BalanceRange = { id: string; label: string; days: number };

export const addDay = (day: string, n: number) => new Date(Date.parse(day + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
const gap = (from: string, to: string) => Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86400000);

// Các mốc xem: 7, 14, 30 ngày và "Cả kỳ" khi đã chọn ngày cuối kỳ sau hôm nay.
export function balanceRanges(today: string, end: string | null): BalanceRange[] {
  const out: BalanceRange[] = [{ id: '7', label: '7 ngày', days: 7 }, { id: '14', label: '14 ngày', days: 14 }, { id: '30', label: '30 ngày', days: 30 }];
  if (end && end > today) out.push({ id: 'end', label: 'Cả kỳ', days: Math.min(120, Math.max(1, gap(today, end))) });
  return out;
}

// Số dư cuối mỗi ngày từ hôm nay tới hết khoảng xem: lấy số dư sau khoản theo lịch gần nhất đã tới ngày đó.
export function balanceSeries(balance: number, projection: readonly ProjectionPoint[], today: string, days: number) {
  const points = projection.slice().sort((a, b) => a.day.localeCompare(b.day));
  const out: { day: string; value: number }[] = [];
  for (let k = 0; k <= days; k++) {
    const day = addDay(today, k);
    let value = balance;
    for (const p of points) if (p.day <= day) value = p.balance; else break;
    out.push({ day, value });
  }
  const last = out[out.length - 1]!.value, diff = last - balance;
  return { points: out, end: out[out.length - 1]!.day, last, diff, percent: balance > 0 ? Math.round((diff / balance) * 1000) / 10 : null, moves: points.some(p => p.day <= out[out.length - 1]!.day) };
}

// Đường cong mượt (trung điểm bậc hai) trong khung w×h, chừa 10% trên dưới như bản gốc.
export function sparkPath(values: readonly number[], w: number, h: number) {
  const lo = Math.min(...values), hi = Math.max(...values), span = Math.max(hi - lo, 1);
  const pts = values.map((v, i) => ({ x: values.length > 1 ? (w * i) / (values.length - 1) : w, y: hi === lo ? h / 2 : h * (0.1 + 0.8 * (1 - (v - lo) / span)) }));
  let d = `M${pts[0]!.x.toFixed(1)},${pts[0]!.y.toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) {
    const c = pts[i - 1]!, m = { x: (c.x + pts[i]!.x) / 2, y: (c.y + pts[i]!.y) / 2 };
    d += ` Q${c.x.toFixed(1)},${c.y.toFixed(1)} ${m.x.toFixed(1)},${m.y.toFixed(1)}`;
  }
  const tip = pts[pts.length - 1]!;
  d += ` L${tip.x.toFixed(1)},${tip.y.toFixed(1)}`;
  return { line: d, area: `${d} L${w},${h} L0,${h} Z`, tip };
}

// Ví · Dự tính 7 ngày: số dư cuối mỗi ngày, kèm đúng những khoản theo lịch làm số dư ngày đó thay đổi.
export type WeekLine = { id: string; title: string; day: string; amount: number | null; income: boolean };
export type WeekDay = { day: string; value: number; lines: WeekLine[] };
export function weekForecast(balance: number, projection: readonly ProjectionPoint[], lines: readonly WeekLine[], today: string, days = 7) {
  const series = balanceSeries(balance, projection, today, days), points = series.points.slice(1), first = points[0]!.day;
  const lowest = points.reduce((a, p) => (p.value < a.value ? p : a), points[0]!), short = points.find(p => p.value < 0);
  return {
    // Khoản đến hạn hôm nay hoặc đã qua ngày cũng được tính ngay, nên nằm trong ngày đầu tiên.
    days: points.map((p): WeekDay => ({ ...p, lines: lines.filter(l => l.day === p.day || (p.day === first && l.day < first)) })),
    // Ngày cần để ý: ngày đầu tiên bị thiếu tiền; không thiếu thì là ngày thấp nhất, khi nó thấp hơn cả hôm nay lẫn cuối tuần.
    watch: short ?? (series.moves && lowest.value < Math.min(balance, series.last) ? lowest : null),
    moves: series.moves, end: series.end, last: series.last, percent: series.percent, diff: series.diff,
  };
}

/** Dòng dự tính ngay dưới số dư. Số dư là 0 thì không chia ra phần trăm được, nên nói thẳng số tiền tăng hay giảm (qua `amount`, đang ẩn số thì vẫn che); có khoản mà
    thu chi bằng nhau thì nói là không đổi. */
export function balanceAhead(balance: number | null, forecast: ReturnType<typeof weekForecast> | null, amount: (n: number | null) => string): { text: string; way: 'up' | 'down' | null } {
  if (balance === null || !forecast) return { text: 'Nhập để xem dự tính', way: null };
  const { moves, diff, percent } = forecast, end = dayMonth(forecast.end);
  if (!moves) return { text: '7 ngày tới chưa có khoản nào', way: null };
  if (diff === 0) return { text: `Không đổi đến ${end}`, way: null };
  return { text: `${diff > 0 ? 'Tăng' : 'Giảm'} ${percent === null ? amount(Math.abs(diff)) : `${Math.abs(percent).toLocaleString('vi-VN')}%`} đến ${end}`, way: diff > 0 ? 'up' : 'down' };
}

/** Tên thứ: ngắn (T2 … CN) cho lịch, dài (Thứ Hai … Chủ Nhật) cho câu chữ. */
const WEEKDAYS = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'] as const;
const weekday = (day: string) => new Date(day + 'T00:00:00Z').getUTCDay();
export const weekdayShort = (day: string) => weekday(day) ? `T${weekday(day) + 1}` : 'CN';
export const dayMonth = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
export const weekdayName = (day: string) => WEEKDAYS[weekday(day)]!;
export const dayName = (day: string) => `${weekdayName(day)} ${dayMonth(day)}`;
export const daysUntil = (today: string, end: string) => gap(today, end);
/** Cách gọi một ngày trong 7 ngày tới. Ngày thứ bảy cùng thứ với hôm nay nên phải nói “tới”. */
export const dayPhrase = (day: string, today: string) => gap(today, day) === 1 ? 'Ngày mai' : `${weekdayName(day)}${gap(today, day) >= 7 ? ' tới' : ''}`;

/** Số tiền viết gọn cho ô lịch hẹp, tách [số, đơn vị]: 120K, 3,2tr, 188tr, 1,2 tỷ. Bỏ dấu; nơi gọi tự viết +, −. */
export function compactMoney(value: number): [string, string] {
  const a = Math.abs(value), one = (n: number) => (n >= 99.95 ? Math.round(n) : Math.round(n * 10) / 10).toLocaleString('vi-VN');
  if (a >= 999_500_000) return [one(a / 1_000_000_000), 'tỷ'];
  if (a >= 999_500) return [one(a / 1_000_000), 'tr'];
  if (a >= 1_000) return [Math.round(a / 1_000).toLocaleString('vi-VN'), 'K'];
  return [a.toLocaleString('vi-VN'), a ? 'đ' : ''];
}
/** Số tiền viết gọn khi đứng riêng: từ một triệu thì đọc theo triệu, tỷ (4,39 triệu, 187,5 triệu, 1,25 tỷ); dưới một triệu viết đủ. Bỏ dấu. */
export function roundMoney(value: number) {
  const a = Math.abs(value), digits = (n: number) => (n >= 100 ? Math.round(n * 10) / 10 : Math.round(n * 100) / 100).toLocaleString('vi-VN');
  if (a >= 999_950_000) return `${digits(a / 1_000_000_000)} tỷ`;
  if (a >= 1_000_000) return `${digits(a / 1_000_000)} triệu`;
  return `${a.toLocaleString('vi-VN')}\u00a0₫`;
}
