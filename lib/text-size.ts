/** Cỡ chữ cho toàn app (Đợt 3, mục 3.1). Lưu theo tài khoản; máy giữ một bản gợi ý để áp dụng ngay khi mở. */
export const TEXT_SIZE_KEY = 'ttl-os-text-size';
export const TEXT_SIZES = [
  { id: 'default', label: 'Vừa', badge: '' },
  { id: 'large', label: 'Lớn', badge: 'Chữ lớn' },
  { id: 'xlarge', label: 'Rất lớn', badge: 'Chữ rất lớn' },
] as const;
export type TextSize = typeof TEXT_SIZES[number]['id'];
/** Gợi ý trên máy, đọc bởi đoạn mã khởi động trước khi app tải dữ liệu. */
export const DEVICE_TEXT_SIZE_KEY = 'ttl-device-text-size';
export const DEVICE_REDUCE_MOTION_KEY = 'ttl-device-reduce-motion';

/** Đọc cỡ chữ đã lưu. Cài đặt cũ "Chữ lớn trong phần cài đặt" chuyển thành Lớn. */
export function textSize(saved: string | null, legacyLarge: string | null = null): TextSize {
  if (saved === 'default' || saved === 'large' || saved === 'xlarge') return saved;
  return legacyLarge === 'true' ? 'large' : 'default';
}

/** Áp cỡ chữ và Giảm chuyển động cho cả trang, đồng thời ghi gợi ý cho lần mở sau. */
export function applyDisplayPrefs(size: TextSize, reduceMotion: boolean) {
  const root = document.documentElement;
  root.dataset.textSize = size;
  root.dataset.reduceMotion = String(reduceMotion);
  try { localStorage.setItem(DEVICE_TEXT_SIZE_KEY, size); localStorage.setItem(DEVICE_REDUCE_MOTION_KEY, String(reduceMotion)); } catch { /* Chỉ là gợi ý. */ }
}
