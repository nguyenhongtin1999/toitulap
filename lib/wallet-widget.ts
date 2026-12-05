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

// Bento Sống · Ví: cột dự tính từng ngày (kiểu cột viên thuốc của ScreenBench · Soft Wallet).
// Mỗi cột là số dư dự tính cuối ngày, theo đúng lịch thu chi đã nhập; cột cao nhất sáng màu, cột âm báo đỏ.
export type ForecastBar = { day: string; value: number; label: string; height: number; tone: 'ink' | 'high' | 'neg' };
export function shortMoney(v: number) {
  const a = Math.abs(v), sign = v < 0 ? '−' : '';
  if (a >= 1_000_000) return sign + (Math.round(a / 100_000) / 10).toLocaleString('vi-VN');
  if (a >= 1_000) return sign + Math.round(a / 1_000).toLocaleString('vi-VN') + 'k';
  return sign + a.toLocaleString('vi-VN');
}
export function forecastBars(balance: number, projection: readonly ProjectionPoint[], today: string, days = 7, min = 34, max = 100) {
  const series = balanceSeries(balance, projection, today, days);
  const pts = series.points.slice(1), values = pts.map(p => p.value);
  const hi = Math.max(...values, 0), lo = Math.min(...values, hi > 0 ? hi * 0.35 : 0), span = hi - lo;
  const top = Math.max(...values);
  const bars: ForecastBar[] = pts.map(p => ({
    day: p.day, value: p.value, label: shortMoney(p.value),
    height: Math.round(span > 0 ? min + ((p.value - lo) / span) * (max - min) : (min + max) / 2),
    tone: p.value < 0 ? 'neg' : series.moves && p.value === top && top > balance ? 'high' : 'ink',
  }));
  const low = pts.reduce((a, p) => (p.value < a.value ? p : a), pts[0]!);
  return { bars, moves: series.moves, end: series.end, last: series.last, percent: series.percent, diff: series.diff, lowest: series.moves && low.value < balance ? low : null };
}
export const daysUntil = (today: string, end: string) => gap(today, end);
