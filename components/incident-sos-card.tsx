'use client';
import {ArrowUpRight,PhoneCall,ShieldAlert} from 'lucide-react';

export function IncidentSOSCard({onHelp}:{onHelp:()=>void}){
 return <section className="incident-safety-card" aria-labelledby="incident-safety-heading">
  <div className="incident-safety-hero">
   <div className="incident-safety-copy">
    <span className="incident-safety-eyebrow"><ShieldAlert size={12} aria-hidden="true" focusable="false"/>ƯU TIÊN AN TOÀN</span>
    <h2 id="incident-safety-heading">Có gì nguy hiểm ngay lúc này?</h2>
    <p>Rời khỏi vùng nguy hiểm và gọi người hỗ trợ tại chỗ trước.</p>
   </div>
   <div className="incident-safety-sticker" aria-hidden="true"><img src="/incident-art/safety-sticker-v1.webp" alt="" width={1254} height={1254} decoding="async" draggable={false}/></div>
  </div>
  <button type="button" className="incident-safety-help" aria-haspopup="dialog" onClick={onHelp}>
   <span className="incident-safety-phone" aria-hidden="true"><PhoneCall size={18} focusable="false"/></span>
   <span className="incident-safety-help-label">Danh bạ trợ giúp</span>
   <ArrowUpRight size={19} aria-hidden="true" focusable="false"/>
  </button>
 </section>;
}
