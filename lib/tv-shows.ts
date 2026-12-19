// Kiểu dữ liệu chung của các kênh thông tin trên tivi Xem nhanh: dùng cho tivi trong app (components/quick-tv-shows.tsx)
// và cho mục Kênh tivi ở trang Quản trị nội dung (lib/tv-channel-cms.ts). Chỉ có kiểu và bảng tra, không có giao diện.

export type TvMotif = 'tree' | 'heart' | 'flower' | 'moon' | 'book' | 'balloon';
/** Chữ có bản ngắn cho màn hình hẹp (điện thoại nhỏ): {long,short}; chuỗi thường thì dùng chung. */
export type Txt = string | { long: string; short: string };

/** Cờ các đội tuyển hay gặp (Đông Nam Á và châu Á); đội khác dùng biểu tượng chung. */
export const TV_FLAGS = [
  { id: 'vn', name: 'Việt Nam', code: 'VIE' }, { id: 'th', name: 'Thái Lan', code: 'THA' }, { id: 'id', name: 'Indonesia', code: 'IDN' },
  { id: 'my', name: 'Malaysia', code: 'MAS' }, { id: 'ph', name: 'Philippines', code: 'PHI' }, { id: 'sg', name: 'Singapore', code: 'SIN' },
  { id: 'la', name: 'Lào', code: 'LAO' }, { id: 'kh', name: 'Campuchia', code: 'CAM' }, { id: 'mm', name: 'Myanmar', code: 'MYA' },
  { id: 'jp', name: 'Nhật Bản', code: 'JPN' }, { id: 'kr', name: 'Hàn Quốc', code: 'KOR' }, { id: 'cn', name: 'Trung Quốc', code: 'CHN' },
  { id: 'uae', name: 'UAE', code: 'UAE' }, { id: 'ye', name: 'Yemen', code: 'YEM' }, { id: 'qa', name: 'Qatar', code: 'QAT' },
  { id: 'other', name: 'Đội khác', code: '' },
] as const;
export type TvFlag = typeof TV_FLAGS[number]['id'];
export const isTvFlag = (value: unknown): value is TvFlag => TV_FLAGS.some(flag => flag.id === value);

export type TvShow =
  | { kind: 'air'; aqi: number; level: string; advice: Txt; sub: string; scale: number }
  | { kind: 'laundry'; headline: string; line: string; small: string; sky: 'sun' | 'cloud' | 'rain' | 'night' }
  | { kind: 'fuel'; rows: readonly { name: Txt; price: string }[]; foot: Txt }
  | { kind: 'sleep'; sleep: string; when: string; note: string; wake: string }
  | { kind: 'year'; days: number; line: Txt; prompt: string; day: number; month: number; weekday: string }
  | { kind: 'payday'; days: number; line: Txt; small: string }
  | { kind: 'pretet'; items: readonly { text: string; done?: boolean }[]; foot: string }
  | { kind: 'occasion'; days: number; line: string; small: string; motif: TvMotif }
  | { kind: 'football'; home: { name: Txt; flag: TvFlag }; away: { name: Txt; flag: TvFlag }; days: number; small: string }
  | { kind: 'gold'; rows: readonly { name: string; buy: string; sell: string }[]; foot: Txt };
/** Một kênh thông tin: nhãn vàng (tag), nhãn viền trắng tuỳ chọn (badge, ví dụ "Tham khảo" khi giá chưa cập nhật được),
 * nội dung theo từng chương trình (show), nhãn đọc cho trình đọc màn hình (label) và mục mở ra khi chạm (onOpen). */
export type TvInfo = { id: string; name: string; tag: Txt; badge?: string; label: string; show: TvShow; onOpen: () => void };
