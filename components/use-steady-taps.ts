'use client';
// Ví · Nhiều người quen chạm đúp. Lần chạm thứ hai trong chớp mắt được bỏ qua khi nó không còn trúng việc người dùng nhắm tới:
// chạm “Lưu” hai lần thì vé đã đóng, lần sau rơi vào thanh dưới cùng và sang trang khác; chạm mở bảng hai lần thì lần sau rơi ra nền, bảng vừa mở đã đóng; chạm “Đóng kỳ 2” hai lần thì nút đã thành “Đóng kỳ 3”.
// Nút ghi tiền bằng một chạm (ô khoản hay ghi, “Đã gia hạn”) đánh dấu `data-once`: trong nửa giây chỉ ghi một lần. Nút cộng, trừ, sang tháng bấm nhanh bao nhiêu lần vẫn tính đủ.
import { useEffect } from 'react';

/** `on`: nút được chạm. `sign`: chữ và trạng thái của nút ngay trước khi chạm. */
type Tap = { x: number; y: number; at: number; on: unknown; sign?: string; once?: boolean };
/** `last` là lần chạm được tính gần nhất, `now` là lần vừa chạm. */
export const isStrayTap = (last: Tap | null, now: Tap) => !!last && now.at - last.at < 500 && (now.on === last.on ? !!now.once || now.sign !== last.sign : Math.hypot(now.x - last.x, now.y - last.y) < 28);

export function useSteadyTaps() {
  useEffect(() => {
    let last: Tap | null = null;
    const tap = (e: MouseEvent) => {
      // Bàn phím, trình đọc màn hình và lệnh click() trong mã có `detail` bằng 0: không phải ngón tay.
      if (!e.detail || !(e.target instanceof Element)) return;
      const on = e.target.closest('button,a,label,input,textarea,[role="button"]') ?? e.target, button = on.matches('button,[role="button"]');
      const now = { x: e.clientX, y: e.clientY, at: e.timeStamp, on, once: button && on.hasAttribute('data-once'), sign: button ? [on.getAttribute('aria-label') ?? on.textContent, on.getAttribute('aria-pressed'), on.getAttribute('aria-checked')].join('|') : '' };
      if (isStrayTap(last, now)) { e.preventDefault(); e.stopPropagation(); return; }
      last = on.closest('.wallet-os,.life-card-backdrop') ? now : null;
    };
    window.addEventListener('click', tap, true);
    return () => window.removeEventListener('click', tap, true);
  }, []);
}
