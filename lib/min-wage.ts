// Lương giờ tối thiểu theo vùng, dùng để nhắc trong Ca làm thêm. Áp dụng khi làm theo hợp đồng lao động;
// vùng xét theo nơi bên thuê hoạt động. Có nghị định mới thì thêm một dòng vào cuối bảng, giữ dòng cũ cho ca đã qua.
export type WageTable = { from: string; hourly: readonly [number, number, number, number]; decree: string };
export const WAGE_ZONES = ['I', 'II', 'III', 'IV'] as const;
export const MIN_HOURLY: readonly WageTable[] = [
  { from: '2026-01-01', hourly: [25_500, 22_700, 20_000, 17_800], decree: 'Nghị định 293/2025/NĐ-CP' },
  { from: '2027-01-01', hourly: [27_400, 24_400, 21_400, 19_400], decree: 'Nghị định 399/2026/NĐ-CP' },
];
/** Danh mục phường, xã theo từng vùng trên trang Xây dựng chính sách của Chính phủ. */
export const WAGE_ZONE_LIST = 'https://xaydungchinhsach.chinhphu.vn/danh-muc-dia-ban-ap-dung-muc-luong-toi-thieu-tu-01-01-2027-119261103153601628.htm';
/** Dưới mức này coi như đang gõ dở (25.000 đi qua 2, 25, 250, 2.500), chưa nhắc. */
const TYPING_BELOW = 5_000;

export type WageRow = { label: string; hourly: readonly number[]; below: boolean[] };
export type WageCheck = { level: 'all' | 'some' | 'soon'; title: string; rows: WageRow[] };

const viDate = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}/${day.slice(0, 4)}`;
const dayBefore = (day: string) => new Date(Date.parse(day + 'T00:00:00Z') - 86_400_000).toISOString().slice(0, 10);
/** Nhãn hàng ngắn cho vừa màn hẹp: mức đổi vào ngày 1/1 thì ghi theo năm ("Năm 2026", "Từ 2027"), không thì ghi đủ ngày. */
const rowLabel = (table: WageTable, next?: WageTable) => {
  const year = table.from.slice(0, 4), yearly = table.from.endsWith('-01-01');
  if (!next) return `Từ ${yearly ? year : viDate(table.from)}`;
  return yearly && next.from === `${Number(year) + 1}-01-01` ? `Năm ${year}` : `Đến ${viDate(dayBefore(next.from))}`;
};
const belowIn = (rate: number, table: WageTable) => table.hourly.map(min => rate < min);
const zonesText = (below: boolean[]) => below.every(Boolean) ? 'ở cả 4 vùng' : `ở vùng ${WAGE_ZONES.filter((_, i) => below[i]).join(', ')}`;

/** So lương giờ với mức tối thiểu có hiệu lực vào ngày `day`. `upcoming` xét thêm mức mới đã ban hành mà chưa tới ngày áp dụng. */
export function wageCheck(rate: number | null, day: string, upcoming = true): WageCheck | null {
  if (rate === null || rate < TYPING_BELOW) return null;
  const at = MIN_HOURLY.findLastIndex(table => table.from <= day);
  if (at < 0) return null;
  const current = MIN_HOURLY[at], next = MIN_HOURLY[at + 1];
  const now = belowIn(rate, current), later = upcoming && next ? belowIn(rate, next) : null;
  const short = now.some(Boolean), shortLater = !!later?.some(Boolean);
  if (!short && !shortLater) return null;
  const rows: WageRow[] = [{ label: rowLabel(current, next), hourly: current.hourly, below: now }];
  if (later) rows.push({ label: rowLabel(next, MIN_HOURLY[at + 2]), hourly: next.hourly, below: later });
  if (short) return { level: now.every(Boolean) ? 'all' : 'some', title: `Thấp hơn lương giờ tối thiểu ${zonesText(now)}`, rows };
  return { level: 'soon', title: `Từ ${viDate(next.from)} sẽ thấp hơn lương giờ tối thiểu ${zonesText(later!)}`, rows };
}
