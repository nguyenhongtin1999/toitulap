import {Phone,LifeBuoy,ExternalLink} from 'lucide-react';
import {MOOD_HELPLINES,MOOD_HELPLINES_CHECKED} from '../content/mood-catalog';

/** Thẻ "Cần hỗ trợ ngay" của Tâm trạng: số gọi trực tiếp, không gửi gì thay người dùng. */
export function MoodHelpLines({onHealth,compact=false,heading=true}:{onHealth?:()=>void;compact?:boolean;heading?:boolean}){
 return <section className={'mood-help'+(compact?' is-compact':'')} aria-label="Cần hỗ trợ ngay">
  <div className="mood-help-head"><LifeBuoy size={20} aria-hidden="true"/><div>{heading&&<h3>Cần hỗ trợ ngay?</h3>}<p>Nếu bạn có ý nghĩ làm hại bản thân, không thể giữ an toàn cho mình hoặc ai đó đang gặp nguy hiểm, hãy gọi ngay hoặc nhờ người ở gần giúp.</p></div></div>
  <ul className="mood-help-list">{MOOD_HELPLINES.map(h=><li key={h.id} data-line={h.id}>
   <a className="mood-help-call" href={`tel:${h.tel}`} aria-label={`Gọi ${h.name} ${h.display}`}><Phone size={17} aria-hidden="true"/><span><strong>{h.display}</strong><small>{h.name}</small></span></a>
   <p><b>{h.when}</b> · {h.note}</p>
   {h.source&&!compact&&<a className="mood-help-source" href={h.source} target="_blank" rel="noreferrer">Nguồn thông tin<ExternalLink size={12} aria-hidden="true"/></a>}
  </li>)}</ul>
  <p className="mood-help-note">Bạn tự thực hiện cuộc gọi trên thiết bị; app không biết cuộc gọi đã kết nối và không gửi nội dung bạn viết cho tổng đài. Số và giờ trực đối chiếu ngày {MOOD_HELPLINES_CHECKED}, có thể thay đổi. Đang ở ngoài Việt Nam, hãy dùng số khẩn cấp tại nơi bạn ở.</p>
  {onHealth&&<button type="button" className="mood-inline-action" onClick={onHealth}>Xem hướng dẫn cấp cứu trong Sức khoẻ</button>}
 </section>;
}
