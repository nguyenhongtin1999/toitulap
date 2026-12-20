'use client';

/** Báo ở Dynamic Island (mẫu 2.6.B): lời nhắc vừa tới giờ hoặc thẻ vừa hết hoãn, khi app đang mở. Tự đóng sau 8 giây. */
export function NoticeIslandAlert({ eyebrow, title, note, onOpen, onLater }: { eyebrow: string; title: string; note: string; onOpen: () => void; onLater: () => void }) {
  return <div className="notice-island-alert" role="alert">
    <div className="notice-island-row">
      {/* eslint-disable-next-line @next/next/no-img-element -- ảnh Cò nhỏ có sẵn trong app, giống ô Dynamic Island */}
      <img className="notice-island-mascot" src="/island-co-vang.webp" alt="" width={44} height={44} decoding="async" />
      <div><small>{eyebrow}</small><strong>{title}</strong><span>{note}</span></div>
    </div>
    <div className="notice-island-actions">
      <button type="button" className="notice-island-later" onClick={onLater}>Để sau</button>
      <button type="button" className="notice-island-open" onClick={onOpen}>Mở</button>
    </div>
  </div>;
}
