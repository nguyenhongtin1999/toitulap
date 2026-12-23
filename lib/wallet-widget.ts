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

// Ví · Dự tính 7 ngày tới: số dư cuối mỗi ngày, kèm đúng những khoản theo lịch làm số dư ngày đó thay đổi.
// Cột đo từ mốc 0 nên cao thấp đúng tỉ lệ; ngày dự tính âm thì cột mọc xuống dưới mốc 0.
export type WeekLine = { id: string; title: string; day: string; amount: number | null };
export type WeekDay = { day: string; value: number; size: number; low: boolean; lines: WeekLine[] };
export function weekForecast(balance: number, projection: readonly ProjectionPoint[], lines: readonly WeekLine[], today: string, days = 7) {
  const series = balanceSeries(balance, projection, today, days), points = series.points.slice(1);
  const values = points.map(p => p.value), top = Math.max(0, ...values), bottom = Math.min(0, ...values), span = top - bottom || 1;
  const lowest = points.reduce((a, p) => (p.value < a.value ? p : a), points[0]!), dips = series.moves && lowest.value < balance;
  const first = points[0]!.day;
  const list: WeekDay[] = points.map(p => ({
    day: p.day, value: p.value, size: Math.abs(p.value) / span, low: dips && p.day === lowest.day,
    // Khoản đến hạn hôm nay hoặc đã qua ngày cũng được tính ngay, nên nằm trong ngày đầu tiên.
    lines: lines.filter(l => l.day === p.day || (p.day === first && l.day < first)),
  }));
  // Mở sẵn ngày đáng xem nhất: ngày đầu tiên bị thiếu, rồi ngày thấp nhất, rồi ngày gần nhất có khoản theo lịch.
  const pick = [list.findIndex(d => d.value < 0), list.findIndex(d => d.low), list.findIndex(d => d.lines.length > 0)].find(i => i >= 0) ?? list.length - 1;
  return { days: list, zero: top / span, moves: series.moves, end: series.end, last: series.last, percent: series.percent, diff: series.diff, lowest: dips ? { day: lowest.day, value: lowest.value } : null, pick };
}
/** Tên thứ: ngắn (T2 … CN) cho lịch, dài (Thứ Hai … Chủ Nhật) cho câu chữ. */
const WEEKDAYS = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'] as const;
const weekday = (day: string) => new Date(day + 'T00:00:00Z').getUTCDay();
export const weekdayShort = (day: string) => weekday(day) ? `T${weekday(day) + 1}` : 'CN';
export const dayMonth = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
export const dayName = (day: string) => `${WEEKDAYS[weekday(day)]} ${dayMonth(day)}`;
export const daysUntil = (today: string, end: string) => gap(today, end);
