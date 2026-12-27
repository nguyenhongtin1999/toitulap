'use client';
import {ArrowRight,ArrowUpRight,BookOpen,Clock3,Lightbulb,ListOrdered,Tag} from 'lucide-react';
import {clothingHowto,howtoHeight,howtoPicture,howtoStep,type ClothingDressCode,type ClothingHowto} from '../content/clothing-howto';
import type {ClothingGuide,ClothingPiece,ClothingWearer} from '../content/clothing-catalog';
import type {EditorialGuidePresentation} from '../lib/editorial-presentation';
import {OutfitFit} from './clothing-fit';

type Guide=ClothingGuide&EditorialGuidePresentation;
/** Bài có hình của một hướng dẫn. Bài đã được sửa hoặc gỡ trong Quản trị nội dung thì theo bản đã sửa, không dùng hình có sẵn. */
export const guideHowto=(guide:Guide)=>guide.howto&&!guide.cmsDocument&&guide.cmsVisibility!=='withdrawn'?clothingHowto(guide.id):null;
const count=(howto:ClothingHowto)=>howto.codes?howto.codes.length+' kiểu':howto.steps.length+' '+(howto.unit||'bước');

function HowtoPicture({howto,step,who,eager=false,alt=''}:{howto:ClothingHowto;step:number;who:ClothingWearer;eager?:boolean;alt?:string}){
 // eslint-disable-next-line @next/next/no-img-element -- hình cắt nền nằm ngay trong app
 return <img src={howtoPicture(howto.id,step,who)} alt={alt} width={340} height={howtoHeight(howto,step)} loading={eager?'eager':'lazy'} decoding="async" draggable={false}/>;
}

/** Kệ các bài làm theo hình: lật ngang ở trang đầu, xếp hai cột khi đang lọc hoặc tìm. */
export function ClothingHowtoShelf({guides,who,onOpen,grid=false}:{guides:Guide[];who:ClothingWearer;onOpen:(guide:ClothingGuide)=>void;grid?:boolean}){
 return <div className={'cl-howto-shelf'+(grid?' is-grid':'')}>{guides.map((guide,index)=>{const howto=guideHowto(guide);return howto&&<button type="button" key={guide.id} aria-label={'Xem hướng dẫn '+guide.title} onClick={()=>onOpen(guide)}><span className="cl-howto-art" data-tone={howto.tone}><HowtoPicture who={who} howto={howto} step={howto.cover} eager={index<3}/></span><strong>{guide.title}</strong><small>{count(howto)}, {howto.time}</small></button>;})}</div>;
}

/** Hai nhãn nhỏ dưới tên bài: mất bao lâu và có mấy bước. */
export function ClothingHowtoFacts({howto}:{howto:ClothingHowto}){
 return <div className="cl-howto-facts"><span><Clock3 size={16} strokeWidth={2.3} aria-hidden="true"/>{howto.time}</span><span><ListOrdered size={16} strokeWidth={2.3} aria-hidden="true"/>{count(howto)}</span></div>;
}

function DressCodeRow({code,index,who,catalog,onTry}:{code:ClothingDressCode;index:number;who:ClothingWearer;catalog:ClothingPiece[];onTry:(title:string,selection:NonNullable<ClothingDressCode['nam']>)=>void}){
 const selection=code[who];
 return <article data-tone={['sky','peach','lime','pink','sun','mint'][index%6]}>
  <span className="cl-code-doll">{selection?<OutfitFit selection={selection} catalog={catalog} bag={false} label={'Bộ mẫu '+code.title}/>
   // eslint-disable-next-line @next/next/no-img-element -- hình vẽ nằm ngay trong app
   :code.drawn&&<img src={'/clothing-assets/cam-nang/'+code.drawn+'-'+who+'.webp'} alt={who==='nam'?'Bộ vest đen với nơ':'Đầm dạ hội dài'} width={150} height={260} loading="lazy" decoding="async" draggable={false}/>}</span>
  <div><h3>{code.title}</h3><small>{code.also}</small><p>{code.say[who]}</p>{selection&&<button type="button" className="cl-quiet" aria-label={'Phối thử bộ '+code.title} onClick={()=>onTry(code.title,selection)}>Phối thử<ArrowRight size={17} strokeWidth={2.2} aria-hidden="true"/></button>}</div>
 </article>;
}

/** Thân bài làm theo hình: mỗi việc một hình lớn, chữ ngắn nằm ngay dưới hình. */
export function ClothingHowtoBody({howto,who,catalog,onTry}:{howto:ClothingHowto;who:ClothingWearer;catalog:ClothingPiece[];onTry:(title:string,selection:NonNullable<ClothingDressCode['nam']>)=>void}){
 const several=howto.steps.length>1;
 return <>
  <ol className="cl-howto-steps">{howto.steps.map((row,index)=>{const step=howtoStep(howto,index,who);return <li key={row.title}><span className="cl-howto-art" data-tone={howto.tone}><HowtoPicture who={who} howto={howto} step={index} eager={index<2} alt={step.alt}/></span><div>{several&&<b aria-hidden="true">{index+1}</b>}<span><strong>{step.title}</strong><p>{step.text}</p></span></div></li>;})}</ol>
  {howto.codes&&<section className="cl-codes" aria-label="Các chữ hay gặp trên thiệp mời"><div className="cl-line"><h2>Sáu chữ hay gặp</h2></div>{howto.codes.map((code,index)=><DressCodeRow key={code.title} code={code} index={index} who={who} catalog={catalog} onTry={onTry}/>)}</section>}
  {(howto.tip||howto.care)&&<ul className="cl-howto-notes">{howto.tip&&<li><Lightbulb size={20} strokeWidth={2.1} aria-hidden="true"/>{howto.tip}</li>}{howto.care&&<li><Tag size={20} strokeWidth={2.1} aria-hidden="true"/>Nhãn may trên món đồ ghi khác thì làm theo nhãn.</li>}</ul>}
 </>;
}

export function ClothingHowtoSources({howto}:{howto:ClothingHowto}){
 return howto.sources.length?<div className="cl-howto-sources"><p><BookOpen size={18} strokeWidth={2.1} aria-hidden="true"/>Đối chiếu ngày 27/12/2026 với</p>{howto.sources.map(source=><a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer">{source.label}<ArrowUpRight size={16} strokeWidth={2.2} aria-hidden="true"/></a>)}</div>:null;
}
