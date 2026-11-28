/** Decorative stationery; no purchase or completion status is conveyed. */
export function ShoppingPaperSticker(){
 return <span className="shopping-paper-sticker" aria-hidden="true"><svg viewBox="0 0 144 112" fill="none" focusable="false"><path d="M21 16H111L133 56L111 96H21Q13 96 13 88V24Q13 16 21 16Z" fill="#ffd51e" stroke="var(--sp-cut)" strokeWidth="8" strokeLinejoin="round"/><path d="M21 16H111L133 56L111 96H21Q13 96 13 88V24Q13 16 21 16Z" stroke="#20222766" strokeWidth="1.2"/><circle cx="112" cy="56" r="4" fill="#202227"/></svg><span>CẦN<br/>TRƯỚC</span></span>;
}

export function ShoppingPaperCover({pending,urgent}:{pending:number|null;urgent:number|null}){
 return <header className="shopping-cover">
  <span className="shopping-kicker">DANH SÁCH CỦA BẠN</span>
  <div className="shopping-cover-main"><div><h2>Cần mua gì?</h2><p>Chọn món cần trước.<br/>Phần còn lại có thể chờ.</p></div><img className="shopping-cover-art" src="/shopping-art/essentials-paper-v1.webp" width={400} height={400} alt="" aria-hidden="true" decoding="async" draggable={false}/></div>
  <div className="shopping-cover-bottom"><div><span><b>{pending??'—'}</b> món chưa mua</span><span><b>{urgent??'—'}</b> cần ngay</span></div><ShoppingPaperSticker/></div>
 </header>;
}
