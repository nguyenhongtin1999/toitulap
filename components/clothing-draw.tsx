'use client';
import {useEffect,useState,type ReactNode} from 'react';
import {Check,ChevronRight,PersonStanding,Scissors,Shirt,Shuffle} from 'lucide-react';
import type {ClothingPiece} from '../content/clothing-catalog';
import {poseFigure} from '../content/clothing-poses';
import {wornFigure} from '../content/clothing-worn';
import type {Drawn} from '../lib/clothing-draw.mjs';
import {styleWord} from '../lib/clothing-trends.mjs';
import {ClothingBack} from './clothing-detail';
import {OutfitFit} from './clothing-fit';
import {HairFace} from './clothing-hair-rail';

/* Rút một thẻ: một bộ, một dáng, một kiểu tóc đã khớp gu với nhau. Không đếm lượt, không điểm, rút bao nhiêu lần cũng được. */
/** Ba thẻ đã lật xong: mở một thẻ ra xem rồi lùi về thì ba thẻ nằm yên, không lật lại. */
let turned:Drawn|null=null;
const TILES=[['pink',Shirt],['sun',PersonStanding],['sky',Scissors]] as const;

/** Ô mời rút thẻ ở Khám phá. */
export const DrawBand=({onOpen}:{onOpen:()=>void})=><button type="button" className="cl-draw-band" data-tone="lilac" onClick={onOpen}><span><strong>Rút một thẻ</strong><small>Bí ý tưởng thì rút: một bộ, một dáng, một kiểu tóc.</small></span><span className="cl-draw-fan" aria-hidden="true">{TILES.map(([tone,Icon])=><i key={tone} data-tone={tone}><Icon size={23} strokeWidth={2.1}/></i>)}</span></button>;

function DrawCards({drawn,opens,children}:{drawn:Drawn;/** Mở bộ, dáng, tóc. */opens:(()=>void)[];children:ReactNode[]}){
 const [still]=useState(()=>turned===drawn);useEffect(()=>{turned=drawn;},[drawn]);
 const names=[drawn.look.title.split(', ')[0],drawn.pose.pose.title,drawn.hair.hair.title],full=['Xem bộ '+drawn.look.title,'Xem dáng '+drawn.pose.pose.title,'Xem kiểu tóc '+drawn.hair.hair.title];
 return <div className="cl-draw-cards" data-still={still||undefined} role="group" aria-label="Ba thẻ vừa rút">{TILES.map(([tone,Icon],index)=><button type="button" key={tone} data-tone={tone} aria-label={full[index]} onClick={opens[index]}><span>{children[index]}</span><b><Icon size={15} strokeWidth={2.2} aria-hidden="true"/><span>{names[index]}</span></b><i aria-hidden="true"><em><Icon size={27} strokeWidth={2}/></em></i></button>)}</div>;
}
export function ClothingDrawPage({drawn,turn,t,catalog,worn,wearLabel,onAgain,onWear,onLook,onPose,onHair,onBack}:{drawn:Drawn;/** Lượt rút thứ mấy: lượt mới thì ba thẻ lật lại. */turn:number;/** Trời của ngày đang xem; chưa rõ thì thôi không nhắc. */t:number|null;catalog:ClothingPiece[];worn:boolean;wearLabel:string;onAgain:()=>void;onWear:()=>void;onLook:()=>void;onPose:()=>void;onHair:()=>void;onBack:()=>void}){
 const {look,pose,hair}=drawn,figure=wornFigure(look.id),stand=poseFigure(pose.pose);
 return <section className="cl-draw"><div className="cl-stage" data-tone="lilac">
   <div className="cl-look-top"><ClothingBack onBack={onBack}/></div>
   <h2 tabIndex={-1} data-page-title>Rút một thẻ</h2>
   <p>Bí ý tưởng thì rút: một bộ, một dáng, một kiểu tóc đã khớp gu với nhau.</p>
   <DrawCards key={turn} drawn={drawn} opens={[onLook,onPose,onHair]}>
    {/* eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh có sẵn trong app, mở bộ ra là dùng lại đúng tệp này */}
    {figure?<img src={figure.src[0]} alt="" width={figure.width} height={figure.height} draggable={false}/>:<OutfitFit selection={look.selection} catalog={catalog} bag={false}/>}
    {/* eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh có sẵn trong app, mở dáng ra là dùng lại đúng tệp này */}
    <img src={stand.src[0]} alt="" data-body={pose.pose.body} width={stand.width} height={stand.height} draggable={false}/>
    <HairFace hair={hair.hair}/>
   </DrawCards>
   <div className="cl-bar"><button type="button" className="cl-button is-ink" data-done={worn||undefined} onClick={onWear}>{worn&&<Check size={19} strokeWidth={2.6}/>}{worn&&wearLabel==='Mặc bộ này'?'Hôm nay mặc bộ này':wearLabel}</button><button type="button" className="cl-button is-card" onClick={onAgain}><Shuffle size={20} strokeWidth={2.1}/>Rút lại</button></div>
  </div>
  <div className="cl-line"><h2>Vì sao ba thẻ này hợp nhau</h2></div>
  <div className="cl-rows cl-draw-rows" aria-live="polite">
   <button type="button" onClick={onLook}><span className="cl-tile" data-tone="pink"><Shirt size={23} strokeWidth={2}/></span><span><strong>{look.title}</strong><small>Gu {styleWord(look.style)}{t===null?'':', vừa trời '+t+'°'}</small></span><ChevronRight size={20} strokeWidth={2.1}/></button>
   <button type="button" onClick={onPose}><span className="cl-tile" data-tone="sun"><PersonStanding size={24} strokeWidth={2}/></span><span><strong>{pose.pose.title}</strong><small>{pose.why}</small></span><ChevronRight size={20} strokeWidth={2.1}/></button>
   <button type="button" onClick={onHair}><span className="cl-tile" data-tone="sky"><Scissors size={22} strokeWidth={2}/></span><span><strong>{hair.hair.title}</strong><small>{hair.why}</small></span><ChevronRight size={20} strokeWidth={2.1}/></button>
  </div>
 </section>;
}
