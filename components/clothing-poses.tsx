'use client';
import {useMemo} from 'react';
import {Bookmark,Footprints,Hand,Send,Shuffle,Smartphone,type LucideIcon} from 'lucide-react';
import {poseFigure,type ClothingPose} from '../content/clothing-poses';
import {SHOT_CARD,shotCardFile} from '../lib/clothing-card';
import {ClothingCardPage} from './clothing-card-page';
import {ClothingBack} from './clothing-detail';
import {titleSize} from './clothing-now';
import {poseTone} from './clothing-pose-rail';
import {useWornAngles,WornAngles,WornPicture} from './clothing-worn';

/* Trang mở một dáng và tấm thẻ gửi người cầm máy. Dải ô để chọn dáng nằm ở clothing-pose-rail.tsx. */
const ROWS:[key:'legs'|'hands'|'camera',word:string,tone:string,Icon:LucideIcon][]=[['legs','Chân','sun',Footprints],['hands','Tay','pink',Hand],['camera','Máy','lime',Smartphone]];
/** Một dáng: người mẫu hai góc nhìn và ba dòng ngắn. */
export function ClothingPosePage({pose,at,more,saved,onSave,onNext,onSend,onBack}:{pose:ClothingPose;/** Đứng thứ mấy trong dải vừa mở. */at:number;/** Dải còn dáng khác để xem tiếp. */more:boolean;saved:boolean;onSave:()=>void;onNext:()=>void;onSend:()=>void;onBack:()=>void}){
 const figure=useMemo(()=>poseFigure(pose),[pose]),view=useWornAngles(figure);
 return <section className="cl-pose">
  <div className="cl-stage cl-pose-stage" data-tone={poseTone(at)} data-body={pose.body}>
   <div className="cl-look-top"><ClothingBack onBack={onBack}/><button type="button" className="cl-round" aria-label={saved?'Bỏ lưu dáng này':'Lưu dáng này'} aria-pressed={saved} onClick={onSave}><Bookmark size={21} strokeWidth={2.1} fill={saved?'currentColor':'none'}/></button></div>
   <div className="cl-look-copy"><h2 tabIndex={-1} data-page-title data-long={titleSize(pose.title)}>{pose.title}</h2><p>{pose.wears}</p></div>
   <WornPicture figure={figure} worn={view} label={'Người mẫu tạo dáng '+pose.title.toLowerCase()} names={pose.angles}/>
   <div className="cl-worn-tools">{view.shown&&<WornAngles figure={figure} worn={view} names={pose.angles}/>}</div>
  </div>
  {view.missed&&<p className="cl-note" role="status">Chưa tải được hình của dáng này. Ba dòng dưới đây vẫn đủ để làm theo.</p>}
  <ul className="cl-pose-rows">{ROWS.map(([key,word,tone,Icon])=><li key={key}><span className="cl-tile" data-tone={tone} aria-hidden="true"><Icon size={23} strokeWidth={2}/></span><span><strong>{word}</strong>{pose[key]}</span></li>)}</ul>
  <div className="cl-bar">{pose.shot&&<button type="button" className="cl-button is-sun" onClick={onSend}><Send size={20} strokeWidth={2.1}/>Gửi bạn cầm máy</button>}{more&&<button type="button" className={'cl-button '+(pose.shot?'is-card':'is-sun')} onClick={onNext}><Shuffle size={20} strokeWidth={2.1}/>Dáng khác</button>}</div>
  {!pose.shot&&<p className="cl-note">Dáng này tự chụp trước gương, không cần nhờ ai cầm máy.</p>}
 </section>;
}

/** Thẻ gửi người cầm máy: một tấm ảnh nói đủ đứng đâu, cầm máy cao tới đâu và lấy những gì vào khung. */
export const ClothingShotPage=({pose,onBack}:{pose:ClothingPose;onBack:()=>void})=><ClothingCardPage title="Gửi bạn cầm máy" cardKey={pose.id} make={()=>shotCardFile(pose)} size={SHOT_CARD} file="chup-giup-minh.jpg" share="Chụp giúp mình kiểu này nhé" plain alt={'Chụp giúp mình kiểu này nhé: '+pose.title.toLowerCase()+'. '+(pose.shot?.lines.join(' ')||'')} note="Người chụp đứng ngay cạnh thì đưa màn hình này cho xem là được. Thẻ vẽ ngay trên máy của bạn, chỉ gửi đi khi bạn bấm gửi, không kèm tên hay tài khoản." onBack={onBack}/>;
