'use client';
// Chuyển động theo Motionary: đánh dấu nút bật/tắt vừa được chạm trong 1 giây (data-motion-tap) để CSS chỉ
// chạy hiệu ứng tích ngay sau thao tác của người dùng, không chạy lại mỗi lần mở màn hình. Không lưu gì.
import { useEffect } from 'react';

const TOGGLE = '[aria-pressed],[role="checkbox"],[role="switch"],[aria-checked]';

export function MotionTouch() {
  useEffect(() => {
    const timers = new WeakMap<Element, number>();
    const mark = (event: Event) => {
      const el = (event.target as Element | null)?.closest?.(TOGGLE);
      if (!(el instanceof HTMLElement)) return;
      el.removeAttribute('data-motion-tap');
      void el.offsetWidth; // chạm lần nữa thì hiệu ứng chạy lại từ đầu
      el.setAttribute('data-motion-tap', '');
      const old = timers.get(el);
      if (old) window.clearTimeout(old);
      timers.set(el, window.setTimeout(() => el.removeAttribute('data-motion-tap'), 1000));
    };
    document.addEventListener('click', mark, true);
    return () => document.removeEventListener('click', mark, true);
  }, []);
  return null;
}
