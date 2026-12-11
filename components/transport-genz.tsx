import {ArrowRight,ArrowUpRight} from 'lucide-react';
import {TRANSPORT_APPS,type TransportTool,type TransportView} from '../content/transport-catalog';

/** Decorative objects extend the app's existing white-cut vector illustration system. */
export function TransportToolArt({id}:{id:TransportTool}){
 return <img className="transport-genz-tool-art transport-photo-art" data-transport-art={id} src={'/transport-art/'+id+'-v2.webp'} alt="" aria-hidden="true" draggable={false} decoding="async"/>;
}

/** Previous vector set, kept as a fallback reference. */
export function TransportToolVector({id}:{id:TransportTool}){
 const body=id==='fuel'?<><path d="M29 24H77V97H23V88H29Z" fill="#fffdf7"/><path d="M35 31H70V56H35Z" fill="#345bdd"/><path d="M77 40H85Q94 40 94 51V77Q94 86 102 86Q109 86 109 78V44L96 26" stroke="#345bdd" strokeWidth="7" strokeLinecap="round"/><path d="M98 23L110 40L104 46L92 30Z" fill="#ffd51e"/><path d="M43 67H61M43 75H61" stroke="#263a9d" strokeWidth="3" strokeLinecap="round"/><path d="M24 97H81" stroke="#263a9d" strokeWidth="5" strokeLinecap="round"/></>:
 id==='trip'?<><path d="M14 33L44 21L82 31L111 17V88L82 102L45 91L14 104Z" fill="#fffdf7"/><path d="M44 22V91M82 31V101" stroke="#bcb7c7" strokeWidth="2"/><path d="M25 84Q30 45 58 69T97 57" stroke="#345bdd" strokeWidth="4" strokeLinecap="round" strokeDasharray="5 6"/><path d="M76 31C76 10 106 10 106 31C106 43 91 57 91 57S76 43 76 31Z" fill="#ffd51e" stroke="#263a9d" strokeWidth="2"/><circle cx="91" cy="30" r="5" fill="#fffdf7"/></>:
 id==='repair'?<><circle cx="50" cy="70" r="29" fill="#202227"/><circle cx="50" cy="70" r="18" fill="#fffdf7"/><circle cx="50" cy="70" r="8" fill="#345bdd"/><path d="M83 14C66 12 57 29 64 42L35 81Q30 89 38 95Q44 100 50 93L81 52C99 57 114 42 109 25L96 38L83 30L85 15Z" fill="#bedcff" stroke="#263a9d" strokeWidth="2"/><circle cx="43" cy="88" r="4" fill="#263a9d"/></>:
 id==='incident'?<><path d="M24 21L64 9L104 21V57C104 83 80 102 64 109C48 102 24 83 24 57Z" fill="#f6d4ce" stroke="#263a9d" strokeWidth="2"/><path d="M64 29L91 77H37Z" fill="#ffd51e" stroke="#263a9d" strokeWidth="2" strokeLinejoin="round"/><path d="M64 45V59M64 68V69" stroke="#263a9d" strokeWidth="5" strokeLinecap="round"/></>:
 id==='garage'?<><path d="M13 47L63 11L114 47" stroke="#345bdd" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round"/><path d="M24 45V101H102V45L63 20Z" fill="#fffdf7"/><path d="M38 54H88V101H38Z" fill="#ddd1fc"/><path d="M43 62H83M43 71H83" stroke="#263a9d" strokeWidth="2"/><circle cx="64" cy="87" r="16" fill="#202227"/><circle cx="64" cy="87" r="8" fill="#ffd51e"/></>:
 id==='transit'?<><rect x="25" y="12" width="79" height="91" rx="16" fill="#fffdf7"/><path d="M29 39H100V75H29Z" fill="#345bdd"/><path d="M64 39V74" stroke="#fffdf7" strokeWidth="3"/><path d="M43 25H84" stroke="#263a9d" strokeWidth="4" strokeLinecap="round"/><circle cx="42" cy="89" r="5" fill="#ffd51e"/><circle cx="88" cy="89" r="5" fill="#ffd51e"/><path d="M36 103V109M93 103V109" stroke="#202227" strokeWidth="8" strokeLinecap="round"/><path d="M54 91H75" stroke="#263a9d" strokeWidth="2"/></>:
 id==='prepare'?<><path d="M27 21H95V106H27Z" fill="#dbe6ad" stroke="#263a9d" strokeWidth="2"/><rect x="44" y="10" width="34" height="21" rx="5" fill="#fffdf7" stroke="#263a9d" strokeWidth="2"/><path d="M43 48H77M43 62H77M43 76H66" stroke="#263a9d" strokeWidth="3" strokeLinecap="round"/><path d="M82 57L98 61L87 101L78 108L75 97Z" fill="#345bdd" stroke="#fffdf7" strokeWidth="3"/></>:
 <><path d="M20 24Q40 15 62 26Q84 15 108 24V99Q83 90 62 102Q41 90 20 99Z" fill="#fffdf7"/><path d="M62 26V102M32 39L51 41M32 52L51 54M32 65L51 67M74 41L95 39M74 54L95 52M74 67L95 65" stroke="#263a9d" strokeWidth="2" strokeLinecap="round"/><path d="M79 20L94 21V51L86 46L79 52Z" fill="#ffd51e"/></>;
 return <svg className="transport-genz-tool-art" viewBox="0 0 128 120" fill="none" aria-hidden="true" focusable="false"><ellipse cx="65" cy="111" rx="44" ry="5" fill="#202227" fillOpacity=".12"/><g stroke="#fffdf7" strokeWidth="7" strokeLinejoin="round" paintOrder="stroke">{body}</g></svg>;
}

function TransportStamp(){
 return <span className="transport-genz-stamp" aria-hidden="true"><svg viewBox="0 0 112 92" fill="none" focusable="false"><path d="M20 15H91Q98 15 98 23V33C82 33 82 59 98 59V69Q98 77 91 77H20Q13 77 13 69V59C29 59 29 33 13 33V23Q13 15 20 15Z" fill="#ffd51e" stroke="#fffdf7" strokeWidth="7" strokeLinejoin="round"/><path d="M32 25H78M32 67H78" stroke="#202227" strokeOpacity=".4" strokeDasharray="3 3"/></svg><span><strong>ĐI CHO</strong><strong>CHỦ ĐỘNG</strong></span></span>;
}

export function TransportGenzCover({onOpen}:{onOpen:(view:TransportView)=>void}){
 return <section className="transport-genz-cover"><span className="transport-genz-tag">CHỦ ĐỘNG MỖI CHUYẾN ĐI</span><div className="transport-genz-cover-focus"><div><h2>Ra ngoài.<br/><span>Nhẹ đầu.</span></h2><p>Ước tính khoản chi, xem mốc chăm xe và chuẩn bị trước khi đi.</p></div><div className="transport-genz-cover-art" aria-hidden="true"><img src="/transport-art/ready-to-go-v1.webp" alt="" width={1254} height={1254} decoding="async"/><TransportStamp/></div></div><button type="button" className="transport-genz-start" onClick={()=>onOpen('trip')}><span>Tính chuyến đi</span><ArrowUpRight size={20} aria-hidden="true"/></button><button type="button" className="transport-genz-prepare-link" onClick={()=>onOpen('prepare')}>Xem những điều cần trước khi đi<ArrowRight size={16} aria-hidden="true"/></button></section>;
}

export function TransportGenzQuick({onOpen}:{onOpen:(view:TransportView)=>void}){
 return <section className="transport-genz-quick" aria-label="Khi cần xử lý nhanh"><button type="button" onClick={()=>onOpen('repair')}><TransportToolArt id="repair"/><span><strong>Sửa xe rõ giá</strong><small>Phụ tùng + công + phát sinh</small></span><ArrowUpRight size={17} aria-hidden="true"/></button><button type="button" onClick={()=>onOpen('incident')}><TransportToolArt id="incident"/><span><strong>Khi xe gặp sự cố</strong><small>Ưu tiên an toàn của bạn</small></span><ArrowUpRight size={17} aria-hidden="true"/></button></section>;
}

export function TransportGenzShelf({onOpen}:{onOpen:(view:TransportView)=>void}){
 return <section className="transport-genz-shelf" aria-labelledby="transport-genz-tools-heading"><header className="transport-genz-section-heading"><span>8 TIỆN ÍCH · CHỌN THEO NHU CẦU</span><h3 id="transport-genz-tools-heading">Chuyến này cần gì?</h3></header><div className="transport-genz-tool-grid">{TRANSPORT_APPS.map(app=><button type="button" key={app.id} data-tool={app.id} onClick={()=>onOpen(app.id)}><TransportToolArt id={app.id}/><strong>{app.title}</strong><small>{app.note}</small><ArrowUpRight size={16} className="transport-genz-card-arrow" aria-hidden="true"/></button>)}</div></section>;
}

export function TransportGenzQuote({onRead}:{onRead:()=>void}){
 return <section className="transport-genz-quote"><div className="transport-genz-quote-top"><div><span>TRƯỚC KHI ĐỒNG Ý SỬA</span><h3>Một lần hỏi rõ,<br/>bớt khoản bất ngờ.</h3></div><TransportToolArt id="learn"/></div><div className="transport-genz-quote-parts" aria-label="Những khoản trong báo giá"><span>Phụ tùng</span><span>Tiền công</span><span>Phát sinh</span></div><button type="button" onClick={onRead}>Xem cách hỏi báo giá<ArrowRight size={17} aria-hidden="true"/></button></section>;
}

export function TransportGenzRepairCover(){
 return <section className="transport-genz-repair-cover"><div><span>BÁO GIÁ, KHÔNG PHỎNG ĐOÁN</span><h3>Biết rõ từng khoản<br/>trước khi đồng ý.</h3></div><TransportToolArt id="repair"/></section>;
}
