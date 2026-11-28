'use client';
import type {ReactNode} from 'react';
import {ArrowUpRight,CalendarDays,ChevronRight,Clock3,ListChecks,Sparkles,SprayCan,Wallet} from 'lucide-react';
import {WidgetCarousel} from './widget-carousel';
import {HOME_CARD_CATALOG,HOME_MEAL_PICKS,HOME_DEPARTURE_TOOLS,HOME_INCIDENT_PICKS,type HomeCardId,type HomeCardAction,type HomeSourceApp} from '../lib/home-cards';

type CardProps={id:Exclude<HomeCardId,'calendar'>;onOpen:(action:HomeCardAction)=>void;renderAppIcon:(app:HomeSourceApp)=>ReactNode};
export function HomeMomentCard({id,onOpen,renderAppIcon}:CardProps){
 if(id==='tasks')return <article className="hero-widget home-moment moment-promo moment-tasks" data-home-moment="tasks">
  <span className="moment-kicker">TRANG VIỆC · TẤT CẢ NGUỒN</span>
  <div className="moment-task-content">
   <div className="moment-promo-copy"><h2>Một nơi.<br/>Đủ việc đang dở.</h2><p>Từ các ứng dụng, tiếp tục<br/>việc cần làm.</p><button type="button" className="moment-promo-cta" onClick={()=>onOpen({kind:'tasks'})}>Mở trang Việc<ArrowUpRight size={13} aria-hidden="true"/></button></div>
   <div className="moment-task-stack" aria-hidden="true"><div className="moment-task-preview"><strong>Đang chờ bạn</strong><span><ListChecks/>Checklist</span><span><CalendarDays/>Lịch nhỏ</span><span><Wallet/>Ví tự lập</span></div></div>
  </div>
 </article>;
 if(id==='pro')return <article className="hero-widget home-moment moment-promo moment-pro" data-home-moment="pro">
  <span className="moment-kicker">KHÁM PHÁ TRẢI NGHIỆM NÂNG CAO</span>
  <div className="moment-promo-copy"><h2>Tôi Tự Lập.<strong>PRO</strong></h2></div>
  <img className="moment-promo-art" src="/home-promos/pro-spark.webp" alt="" width={280} height={280} loading="lazy" decoding="async" draggable={false}/>
  <button type="button" className="moment-promo-cta" onClick={()=>onOpen({kind:'membership',plan:'Pro'})}>Khám phá Pro<ArrowUpRight size={13} aria-hidden="true"/></button>
 </article>;
 if(id==='bill')return <article className="hero-widget home-moment moment-promo moment-bill" data-home-moment="bill">
  <span className="moment-kicker">TIỀN CHUNG · KHÔNG KHÓ NÓI</span>
  <div className="moment-promo-copy"><h2>Một bữa chung.<br/>Chia phần rõ ràng.</h2><p>Ai dùng gì, góp phần đó.<br/>Chốt gọn sau cuộc vui.</p></div>
  <img className="moment-promo-art" src="/home-promos/shared-bill.webp" alt="" width={320} height={320} loading="lazy" decoding="async" draggable={false}/>
  <button type="button" className="moment-promo-cta" onClick={()=>onOpen({kind:'bill'})}>Chia hoá đơn<ArrowUpRight size={13} aria-hidden="true"/></button>
 </article>;
 if(id==='gift')return <article className="hero-widget home-moment moment-promo moment-gift" data-home-moment="gift">
  <span className="moment-kicker">QUÀ TẶNG · CHỌN THEO NGƯỜI NHẬN</span>
  <img className="moment-promo-art" src="/home-promos/gift-box.webp" alt="" width={300} height={300} loading="lazy" decoding="async" draggable={false}/>
  <div className="moment-promo-copy"><h2>Chọn quà,<br/>đúng người.</h2><p>Theo dịp, sở thích<br/>và khoản bạn muốn chi.</p></div>
  <button type="button" className="moment-promo-cta" onClick={()=>onOpen({kind:'tool',tool:'gift'})}>Tìm một món quà<ArrowUpRight size={13} aria-hidden="true"/></button>
 </article>;
 if(id==='repair')return <article className="hero-widget home-moment moment-promo moment-repair" data-home-moment="repair">
  <span className="moment-kicker">ĐỒ DÙNG · SỔ SỬA CHỮA</span>
  <div className="moment-promo-copy"><h2>Đồ đang hỏng?<br/>Biết hỏi tiệm gì.</h2><p>Ghi tình trạng, hỏi giá,<br/>giữ thông tin sửa chữa.</p></div>
  <img className="moment-promo-art" src="/home-promos/repair-kit.webp" alt="" width={300} height={300} loading="lazy" decoding="async" draggable={false}/>
  <button type="button" className="moment-promo-cta" onClick={()=>onOpen({kind:'tool',tool:'repair'})}>Mở sổ sửa chữa<ArrowUpRight size={13} aria-hidden="true"/></button>
 </article>;
 if(id==='meal')return <article className="hero-widget home-moment moment-meal" data-home-moment="meal">
  <header className="moment-top"><span className="moment-kicker">BỮA NHANH CỦA BẠN</span><button type="button" className="moment-browse" onClick={()=>onOpen({kind:'meal-library'})}>Tìm món<ArrowUpRight size={13} aria-hidden="true"/></button></header>
  <h2>Bữa này, <em>ăn gì?</em></h2>
  <div className="moment-meal-menu">{HOME_MEAL_PICKS.map(recipe=><button type="button" key={recipe.id} className="moment-meal-row" aria-label={'Xem công thức '+recipe.title+' · khoảng '+recipe.minutes+' phút'} onClick={()=>onOpen({kind:'recipe',id:recipe.id})}>
   <span className="moment-meal-thumb"><img src={recipe.image} alt="" width={768} height={768} loading="lazy" decoding="async" draggable={false}/></span>
   <span className="moment-meal-detail"><strong>{recipe.title}</strong><small><Clock3 size={10} aria-hidden="true"/>Khoảng {recipe.minutes} phút</small></span>
   <span className="moment-meal-arrow" aria-hidden="true"><ArrowUpRight size={15}/></span>
  </button>)}</div>
 </article>;
 if(id==='departure')return <article className="hero-widget home-moment moment-departure" data-home-moment="departure">
  <span className="moment-kicker">TRƯỚC KHI RA NGOÀI</span>
  <div className="moment-departure-copy"><h2>Ra ngoài,<br/><em>sẵn sàng.</em></h2><p>Đồ dùng, trang phục, giấy tờ.</p></div>
  <img className="moment-departure-art" src="/packing-art/weekender-v1.webp" alt="" width={1254} height={1254} loading="lazy" decoding="async" draggable={false}/>
  <div className="moment-tools" role="group" aria-label="Chuẩn bị trước khi đi">{HOME_DEPARTURE_TOOLS.map(tool=><button type="button" key={tool.id} onClick={()=>onOpen({kind:'app',app:tool.id})}><span className="moment-source-icon" aria-hidden="true">{renderAppIcon(tool.id)}</span><span>{tool.label}</span></button>)}</div>
 </article>;
 if(id==='space')return <article className="hero-widget home-moment moment-space" data-home-moment="space">
  <img className="moment-space-photo" src="/house-assets/desk.webp" alt="" width={1024} height={768} loading="lazy" decoding="async" draggable={false}/>
  <div className="moment-space-shade" aria-hidden="true"/>
  <span className="moment-kicker">GÓC SỐNG CỦA BẠN</span>
  <h2>Góc nhỏ.<br/><em>Dễ chịu hơn.</em></h2>
  <div className="moment-space-actions"><button type="button" onClick={()=>onOpen({kind:'house',view:'decor'})}><Sparkles size={14} aria-hidden="true"/>Thử decor<ArrowUpRight size={14} aria-hidden="true"/></button><button type="button" onClick={()=>onOpen({kind:'house',view:'clean'})}><SprayCan size={14} aria-hidden="true"/>Dọn một vùng</button></div>
 </article>;
 return <article className="hero-widget home-moment moment-situations" data-home-moment="situations">
  <header className="moment-top"><span className="moment-kicker">TRUNG TÂM SỰ CỐ</span><button type="button" className="moment-browse" onClick={()=>onOpen({kind:'incident-library'})}>Tất cả<ArrowUpRight size={13} aria-hidden="true"/></button></header>
  <h2>Chuyện phát sinh?</h2>
  <div className="moment-cases">{HOME_INCIDENT_PICKS.map(incident=><button type="button" key={incident.id} aria-label={'Mở Sự Cố · '+incident.title} onClick={()=>onOpen({kind:'incident',id:incident.id})}><img src={incident.image} alt="" width={320} height={320} loading="lazy" decoding="async" draggable={false}/><span>{incident.label}</span><ChevronRight size={12} aria-hidden="true"/></button>)}</div>
 </article>;
}

/** Each slide previews native content and routes only after an explicit tap. */
export function HomeHighlights({active,ids,index,onIndexChange,calendar,onOpen,renderAppIcon}:{active:boolean;ids:HomeCardId[];index:number;onIndexChange:(index:number)=>void;calendar:ReactNode;onOpen:(action:HomeCardAction)=>void;renderAppIcon:(app:HomeSourceApp)=>ReactNode}){
 return <WidgetCarousel active={active} index={index} onIndexChange={onIndexChange} items={ids.map(id=>({id,label:HOME_CARD_CATALOG.find(row=>row.id===id)!.title,content:id==='calendar'?calendar:<HomeMomentCard id={id} onOpen={onOpen} renderAppIcon={renderAppIcon}/>}))}/>;
}
