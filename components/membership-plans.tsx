'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,Check,Crown,Gem,Sparkles} from 'lucide-react';
import {useAccount} from './account-provider';
import {useSystemBack} from './use-system-back';

export function MembershipPlans(){
 const account=useAccount(),root=useRef<HTMLElement>(null),[plan,setPlan]=useState<'Plus'|'Pro'>(account.membershipPlan||'Plus');
 useSystemBack(root,account.closeAccount);
 useEffect(()=>{root.current?.focus({preventScroll:true});},[]);
 return <section ref={root} tabIndex={-1} className="account-panel membership-page" role="dialog" aria-modal="true" aria-labelledby="membership-title" onPointerDown={event=>event.stopPropagation()} onPointerUp={event=>event.stopPropagation()} onKeyDown={event=>{
  if(event.key==='Escape'){event.preventDefault();event.stopPropagation();account.closeAccount();}
  if(event.key==='Tab'){
   const controls=[...(root.current?.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input:not(:disabled)')||[])];
   if(event.shiftKey&&(document.activeElement===controls[0]||document.activeElement===root.current)){event.preventDefault();controls.at(-1)?.focus();}
   else if(!event.shiftKey&&(document.activeElement===controls.at(-1)||document.activeElement===root.current)){event.preventDefault();controls[0]?.focus();}
  }
 }}>
  <header className="membership-header"><button type="button" aria-label="Quay lại ứng dụng" title="Quay lại" onClick={account.closeAccount}><ArrowLeft size={21}/></button><h1 id="membership-title">Gói thành viên</h1><Sparkles size={21} aria-hidden="true"/></header>
  <div className="membership-body">
   <div className="membership-intro"><span className="membership-eyebrow">TÔI TỰ LẬP · PLUS / PRO</span><h2>Thêm nét riêng.<br/>Thêm trợ giúp.</h2><p>Xem quyền phân tích checklist cùng Cò Vàng và các mẫu căn cước thú cưng đặc biệt.</p></div>
   <div className="membership-choices" role="group" aria-label="Chọn gói thành viên">{(['Plus','Pro'] as const).map(value=><button type="button" key={value} aria-pressed={plan===value} onClick={()=>setPlan(value)}>{value==='Plus'?<Sparkles size={23}/>:<Crown size={23}/>}<strong>{value}</strong><span>{plan===value?'Đang xem':'Xem gói'}</span></button>)}</div>
   <section className="membership-details" aria-labelledby="membership-plan"><div><span>GÓI ĐANG XEM</span><h3 id="membership-plan">{plan}</h3></div><ul><li><Check size={18}/><span>Phân tích câu trả lời, trạng thái và ghi chú của checklist phù hợp.</span></li><li><Check size={18}/><span>Nhận nhận xét và gợi ý bước tiếp theo dựa trên lượt của bạn.</span></li><li><Check size={18}/><span>Xem căn cứ của từng gợi ý, đánh giá và phân tích lại.</span></li><li><Gem size={18}/><span>{plan==='Pro'?'Dùng cả mẫu căn cước Bạch kim (Plus) và Hắc kim (Pro) cho thú cưng.':'Dùng mẫu căn cước Bạch kim (Plus) cho thú cưng.'}</span></li></ul><p>Quyền sử dụng áp dụng trong thời gian gói còn hiệu lực.</p></section>
   <div className="membership-availability" role="status"><strong>Đăng ký gói sắp mở</strong><p>Dịch vụ AI và thanh toán sẽ được kết nối sau. Giá và thời hạn gói sẽ được hiển thị trước khi đăng ký.</p></div>
   <button type="button" className="account-primary account-wide" disabled>Đăng ký {plan} · Sắp mở</button>
   {!account.isMember&&<button type="button" className="account-link" onClick={()=>void account.navigate('login')}>Đăng nhập tài khoản</button>}
  </div>
 </section>;
}
