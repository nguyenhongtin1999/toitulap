/** Màu nền lúc mở app, trùng --launch-base trong app/launch-screen.css, ảnh mở app của iPhone (public/launch) và màu nền mở app của Android. */
export const LAUNCH_BASE = { light: '#FFC71A', dark: '#0D1329' } as const;
/** Giao diện đang dùng, ghi trên máy để lần mở sau màn hình khởi động lên đúng sáng hoặc tối ngay khung hình đầu. Cài đặt của thành viên nằm trong tài khoản nên lúc đó chưa đọc được. */
export const DEVICE_APPEARANCE_KEY = 'ttl-device-appearance';
/** Các cỡ màn hình iPhone (điểm rộng, điểm cao, độ nét) có ảnh mở app khi chạy từ Màn hình chính của điện thoại. */
export const LAUNCH_SCREENS = [[320, 568, 2], [375, 667, 2], [414, 736, 3], [375, 812, 3], [414, 896, 2], [414, 896, 3], [390, 844, 3], [393, 852, 3], [402, 874, 3], [420, 912, 3], [428, 926, 3], [430, 932, 3], [440, 956, 3]] as const;
export const launchImages = () => LAUNCH_SCREENS.map(([width, height, ratio]) => ({ url: `/launch/light-${width * ratio}x${height * ratio}.png`, media: `(device-width: ${width}px) and (device-height: ${height}px) and (-webkit-device-pixel-ratio: ${ratio}) and (orientation: portrait)` }));

/** Ghi giao diện cho lần mở sau, và đổi ảnh mở app theo để khi thêm vào Màn hình chính thì iPhone lấy đúng ảnh. */
export function rememberAppearance(mode: string, dark: boolean) {
  try { localStorage.setItem(DEVICE_APPEARANCE_KEY, mode); } catch { /* Chỉ là gợi ý. */ }
  for (const link of document.querySelectorAll<HTMLLinkElement>('link[rel="apple-touch-startup-image"]')) { const next = link.href.replace(/\/(?:light|dark)-(\d+x\d+\.png)$/, `/${dark ? 'dark' : 'light'}-$1`); if (next !== link.href) link.href = next; }
}

/** Mã của app đã chạy: cho đoạn mã canh lúc mở app (lib/launch-guard.ts) nghỉ. Trả về true nếu bảng báo của nó đang hiện và vừa bắt đầu lùi xuống. */
export function wakeLaunchGuard() { return !!(window as { __ttlLaunchWake?: () => boolean }).__ttlLaunchWake?.(); }

/** Trả thanh trạng thái của trình duyệt về màu của app khi màn hình khởi động rút đi. */
export function endLaunchTint() { document.getElementById('launch-tint')?.remove(); }

const SHOWN = 'ttl-app-shown';
/** Màn hình khởi động đã rút hết. */
export function announceAppShown() { window.dispatchEvent(new Event(SHOWN)); }
/** Làm một việc khi người dùng thật sự nhìn thấy app: màn hình khởi động còn phủ thì đợi nó rút hết. Trả về hàm huỷ. */
export function whenAppShown(run: () => void) {
  if (!document.querySelector('.launch')) { run(); return () => {}; }
  window.addEventListener(SHOWN, run, { once: true }); return () => window.removeEventListener(SHOWN, run);
}
