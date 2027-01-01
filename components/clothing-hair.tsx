'use client';
import {useMemo} from 'react';
import {Bookmark,CalendarClock,Hand,Lightbulb,ListChecks,Scissors,Shuffle,Sunrise,type LucideIcon} from 'lucide-react';
import type {ClothingLook,ClothingPiece,ClothingWearer} from '../content/clothing-catalog';
import {CLOTHING_HAIR,HAIR_ANGLES,HAIR_FILTERS,hairFigure,type HairStyle} from '../content/clothing-hair';
import {KPOP_NOTE} from '../content/clothing-trends';
import {BARBER_CARD,barberCardFile} from '../lib/clothing-card';
import {ClothingCardPage} from './clothing-card-page';
import {ClothingBack} from './clothing-detail';
import {OutfitFit,outfitTitle} from './clothing-fit';
import {HairFace,hairTone} from './clothing-hair-rail';
import {titleSize} from './clothing-now';
import {useWornAngles,WornAngles,WornPicture} from './clothing-worn';

/* Kệ kiểu tóc, trang mở một kiểu và tấm thẻ đưa thợ. Dải ô để chọn nhanh nằm ở clothing-hair-rail.tsx. */
type Row=[key:'say'|'morning'|'keep',word:string,tone:string,Icon:LucideIcon];
const SALON:Row[]=[['say','Nói với thợ','sun',Scissors],['morning','Mỗi sáng','pink',Sunrise],['keep','Giữ nếp','lime',CalendarClock]],HOME:Row[]=[['say','Tự làm','sun',Hand],['morning','Mẹo nhỏ','pink',Lightbulb],['keep','Cần có','lime',ListChecks]];
const SHELF=['rose','lime','lilac','peach','sky','mint','sun','pink'] as const,DOLLS=['sky','pink','lime','lilac','peach','mint'] as const;

/** Kệ kiểu tóc: chỉ bày kiểu của bên đang xem, lọc theo gu hoặc theo độ dài. */
export function ClothingHairShelf({who,filter,onFilter,onOpen,onBack}:{who:ClothingWearer;/** Cách lọc đang chọn; giữ ở ngoài để xem một kiểu rồi lùi về vẫn đúng. */filter:string;onFilter:(id:string)=>void;onOpen:(ids:string[],id:string)=>void;onBack:()=>void}){
 const mine=CLOTHING_HAIR.filter(hair=>hair.who===who),filters=HAIR_FILTERS.flatMap(item=>{const count=mine.filter(item.test).length;return count>1&&count<mine.length?[item]:[];}),active=filters.find(item=>item.id===filter),shown=active?mine.filter(active.test):mine;
 return <section className="cl-hair">
  <header><ClothingBack onBack={onBack}/><h2 tabIndex={-1} data-page-title>Kiểu tóc hợp gu</h2></header>
  <p>Xem ba mặt, kèm câu nói với thợ.</p>
  <div className="cl-chips" role="group" aria-label="Lọc kiểu tóc"><button type="button" aria-pressed={!active} onClick={()=>onFilter('')}>Tất cả</button>{filters.map(item=><button type="button" key={item.id} aria-pressed={active===item} onClick={()=>onFilter(item.id)}>{item.title}</button>)}</div>
  <div className="cl-hair-grid">{shown.map((hair,index)=><button type="button" key={hair.id} data-tone={SHELF[index%SHELF.length]} aria-label={hair.title+', '+hair.wears} onClick={()=>onOpen(shown.map(item=>item.id),hair.id)}><HairFace hair={hair}/><strong>{hair.title}</strong></button>)}</div>
  <p className="cl-note">{KPOP_NOTE}</p>
 </section>;
}

/** Một kiểu tóc: nửa người ba mặt, ba dòng ngắn, thẻ đưa thợ, rồi những bộ hợp với kiểu đó. */
export function ClothingHairPage({hair,at,more,saved,looks,catalog,onSave,onNext,onBarber,onLook,onBack}:{hair:HairStyle;/** Đứng thứ mấy trong dải vừa mở. */at:number;/** Dải còn kiểu khác để xem tiếp. */more:boolean;saved:boolean;looks:ClothingLook[];catalog:ClothingPiece[];onSave:()=>void;onNext:()=>void;onBarber:()=>void;onLook:(look:ClothingLook)=>void;onBack:()=>void}){
 const figure=useMemo(()=>hairFigure(hair),[hair]),view=useWornAngles(figure,hair.cover||0);
 return <section className="cl-pose cl-hair-page">
  <div className="cl-stage cl-pose-stage cl-hair-stage" data-tone={hairTone(at)} data-who={hair.who}>
   <div className="cl-look-top"><ClothingBack onBack={onBack}/><button type="button" className="cl-round" aria-label={saved?'Bỏ lưu kiểu tóc này':'Lưu kiểu tóc này'} aria-pressed={saved} onClick={onSave}><Bookmark size={21} strokeWidth={2.1} fill={saved?'currentColor':'none'}/></button></div>
   <div className="cl-look-copy"><h2 tabIndex={-1} data-page-title data-long={titleSize(hair.title)}>{outfitTitle(hair.title)}</h2><p>{outfitTitle(hair.wears)}</p></div>
   <WornPicture figure={figure} worn={view} label={'Kiểu tóc '+hair.title} names={HAIR_ANGLES}/>
   <div className="cl-worn-tools">{view.shown&&<WornAngles figure={figure} worn={view} names={HAIR_ANGLES}/>}</div>
  </div>
  {view.missed&&<p className="cl-note" role="status">Chưa tải được hình của kiểu tóc này. Ba dòng dưới đây vẫn đủ để nói với thợ.</p>}
  <ul className="cl-pose-rows">{(hair.cut?SALON:HOME).map(([key,word,tone,Icon])=><li key={key}><span className="cl-tile" data-tone={tone} aria-hidden="true"><Icon size={23} strokeWidth={2}/></span><span><strong>{word}</strong>{hair[key]}</span></li>)}</ul>
  {(hair.cut||more)&&<div className="cl-bar">{hair.cut&&<button type="button" className="cl-button is-sun" onClick={onBarber}><Scissors size={20} strokeWidth={2.1}/>Đưa thợ xem</button>}{more&&<button type="button" className={'cl-button '+(hair.cut?'is-card':'is-sun')} onClick={onNext}><Shuffle size={20} strokeWidth={2.1}/>Kiểu khác</button>}</div>}
  {looks.length>0&&<><div className="cl-line"><h2>Mặc gì với kiểu này</h2></div><div className="cl-shelf">{looks.map((look,index)=><button type="button" key={look.id} data-tone={DOLLS[index%DOLLS.length]} aria-label={'Xem outfit '+look.title} onClick={()=>onLook(look)}><OutfitFit selection={look.selection} catalog={catalog} bag={false}/><strong>{outfitTitle(look.title)}</strong></button>)}</div></>}
  <p className="cl-note">{hair.cut?'Hình dựng để tham khảo. Tóc mỗi người dày mỏng khác nhau, thợ sẽ chỉnh cho hợp với bạn.':'Hình dựng để tham khảo. Kiểu này tự làm ở nhà được, không cần ra tiệm.'}</p>
 </section>;
}

/** Thẻ đưa thợ: ba mặt của kiểu tóc và ba dòng để thợ đọc. */
export const ClothingBarberPage=({hair,onBack}:{hair:HairStyle;onBack:()=>void})=><ClothingCardPage title="Đưa thợ xem" cardKey={hair.id} make={()=>barberCardFile(hair)} size={BARBER_CARD} file="kieu-toc.jpg" share="Cắt giúp mình kiểu này nhé" plain alt={'Cắt giúp mình kiểu này nhé: '+hair.title+'. '+(hair.cut?.join(' ')||'')} note="Tới tiệm thì đưa màn hình này cho thợ xem, hoặc gửi trước cho thợ quen. Thẻ vẽ ngay trên máy của bạn, chỉ gửi đi khi bạn bấm gửi, không kèm tên hay tài khoản." onBack={onBack}/>;
