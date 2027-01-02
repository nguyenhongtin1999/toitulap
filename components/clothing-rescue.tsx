'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowUpRight,BookOpen,Check,ChevronRight,Shuffle,Timer} from 'lucide-react';
import type {ClothingGuide,ClothingPiece,ClothingWearer} from '../content/clothing-catalog';
import {CLOTHING_RESCUE,RESCUE_MINUTES,rescuePicture,rescueWay,type RescueMinutes,type RescueProblem,type RescueWay} from '../content/clothing-rescue';
import {garmentShort} from '../lib/clothing-match.mjs';
import {ClothingBack} from './clothing-detail';
import {GarmentTile} from './clothing-fit';

const clock=(seconds:number)=>Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'),low=(text:string)=>text.replace(/^./,letter=>letter.toLowerCase());
type Run={problem:RescueProblem;way:RescueWay;minutes:number;at:number};
type Props={/** Đang xem đồ nam hay đồ nữ: hình từng bước vẽ trên món của bên đó. */who:ClothingWearer;/** Sự cố mở sẵn, ví dụ khi tới từ ô Tìm hay từ Dọn tủ. */start:string;/** Món thay được cho bộ hôm nay, nếu đã chọn bộ. */swap:(slot:RescueProblem['slot'])=>{piece:ClothingPiece;other:ClothingPiece}|null;onSwap:(slot:RescueProblem['slot'],id:string)=>void;guide:(id:string)=>ClothingGuide|undefined;onGuide:(guide:ClothingGuide)=>void;onBack:()=>void};
/** Cứu nguy trước giờ đi: chọn sự cố và số phút còn lại, trang đưa đúng một cách kịp giờ rồi dẫn từng bước theo hình. */
export function ClothingRescuePage({who,start,swap,onSwap,guide,onGuide,onBack}:Props){
 const [picked,setPicked]=useState(CLOTHING_RESCUE.some(item=>item.id===start)?start:CLOTHING_RESCUE[0].id),[minutes,setMinutes]=useState<RescueMinutes>(5),[run,setRun]=useState<Run|null>(null);
 const problem=CLOTHING_RESCUE.find(item=>item.id===picked)!,way=rescueWay(problem,minutes),change=swap(problem.slot),more=problem.guide?guide(problem.guide):undefined;
 if(run)return <RescueRun who={who} run={run} onStep={at=>setRun({...run,at})} onLeave={()=>setRun(null)} onBack={onBack}/>;
 return <section className="cl-rescue">
  <header><ClothingBack onBack={onBack}/><h2 tabIndex={-1} data-page-title>Còn mấy phút nữa thì đi?</h2></header>
  <div className="cl-chips" role="group" aria-label="Số phút còn lại">{RESCUE_MINUTES.map(value=><button type="button" key={value} aria-pressed={minutes===value} onClick={()=>setMinutes(value)}>{value} phút</button>)}</div>
  <div className="cl-rescue-grid" role="group" aria-label="Chuyện gì đang xảy ra">{CLOTHING_RESCUE.map(item=><button type="button" key={item.id} data-tone={item.tone} aria-pressed={item.id===picked} onClick={()=>setPicked(item.id)}>
   {/* eslint-disable-next-line @next/next/no-img-element -- hình cắt nền nằm ngay trong app */}
   <img src={rescuePicture(item.id,who)} alt="" width={160} height={150} decoding="async" draggable={false}/><strong>{item.title}</strong></button>)}</div>
  <section className="cl-rescue-bar" aria-live="polite"><div><strong>{way.title}</strong><small>{way.steps.length} bước theo hình, {way.minutes} phút</small><small>Cần có: {low(way.need)}</small></div><button type="button" className="cl-button is-sun" onClick={()=>setRun({problem,way,minutes,at:0})}><Timer size={20} strokeWidth={2.2}/>Bắt đầu</button></section>
  {change&&<button type="button" className="cl-go cl-rescue-swap" onClick={()=>onSwap(problem.slot,change.other.id)}><span className="cl-tile" data-tone="lime"><GarmentTile piece={change.other}/></span><span>Không kịp thì đổi món khác<small>{(garmentShort(change.other) as string).replace(/^./,letter=>letter.toUpperCase())} đang sạch, hợp với bộ hôm nay</small></span><Shuffle size={19} strokeWidth={2.1}/></button>}
  {more&&<button type="button" className="cl-go" onClick={()=>onGuide(more)}><BookOpen size={20} strokeWidth={2.1}/><span>{more.title}<small>Cẩm nang, khi bạn rảnh hơn</small></span><ChevronRight size={19} strokeWidth={2.1}/></button>}
  <RescueNote problem={problem}/>
 </section>;
}
const RescueNote=({problem}:{problem:RescueProblem})=><p className="cl-note">{problem.after} Nhãn may trên món đồ ghi khác thì làm theo nhãn. Nguồn: {problem.sources.map((source,index)=><span key={source.url}>{index>0&&', '}<a href={source.url} target="_blank" rel="noopener noreferrer">{source.label.split(',')[0]}<ArrowUpRight size={13} strokeWidth={2.3} aria-hidden="true"/></a></span>)}</p>;

/** Một bước một hình, đồng hồ đếm lùi tới giờ ra cửa. Hết giờ thì đồng hồ dừng, không kêu. */
function RescueRun({who,run,onStep,onLeave,onBack}:{who:ClothingWearer;run:Run;onStep:(at:number)=>void;onLeave:()=>void;onBack:()=>void}){
 const {problem,way,at,minutes}=run,[/** Giờ phải ra cửa, tính từ lúc bấm bắt đầu. */until]=useState(()=>Date.now()+minutes*60000),[left,setLeft]=useState(minutes*60),title=useRef<HTMLHeadingElement>(null),step=way.steps[at];
 useEffect(()=>{const tick=()=>setLeft(Math.max(0,Math.ceil((until-Date.now())/1000)));const timer=window.setInterval(tick,500);return()=>window.clearInterval(timer);},[until]);
 useEffect(()=>{title.current?.focus({preventScroll:true});title.current?.closest('.mini-app-scroll')?.scrollTo({top:0});},[at]);
 const time=<span className="cl-rescue-clock" role="timer" data-out={!left||undefined}><Timer size={18} strokeWidth={2.4} aria-hidden="true"/>{left?clock(left):'Tới giờ đi'}</span>;
 if(!step)return <section className="cl-rescue is-run"><section className="cl-stage" data-tone={problem.tone}><header><ClothingBack onBack={()=>onStep(at-1)}/>{time}</header><div className="cl-rescue-done"><i aria-hidden="true"><Check size={44} strokeWidth={3}/></i><h2 ref={title} tabIndex={-1}>{left?'Xong rồi, vẫn kịp giờ':'Xong rồi, đi thôi'}</h2></div></section><div className="cl-bar"><button type="button" className="cl-button is-sun" onClick={onBack}>Đi thôi</button><button type="button" className="cl-button is-card" onClick={onLeave}>Sự cố khác</button></div><RescueNote problem={problem}/></section>;
 return <section className="cl-rescue is-run">
  <section className="cl-stage" data-tone={problem.tone}><header><ClothingBack onBack={onLeave}/>{time}</header>
   {/* eslint-disable-next-line @next/next/no-img-element -- hình cắt nền nằm ngay trong app */}
   <img key={step.picture+at} src={rescuePicture(step.picture,who)} alt={step.alt} width={340} height={226} decoding="async" draggable={false}/>
   <div className="cl-rescue-dots" role="img" aria-label={'Bước '+(at+1)+' trên '+way.steps.length}>{way.steps.map((item,index)=><i key={item.title} data-on={index<=at||undefined}/>)}</div></section>
  <section className="cl-rescue-step"><b aria-hidden="true">{at+1}</b><div><h2 ref={title} tabIndex={-1}>{step.title}</h2><p>{step.text}</p></div></section>
  <div className="cl-bar">{at>0&&<button type="button" className="cl-round" aria-label="Bước trước" onClick={()=>onStep(at-1)}><ArrowLeft size={21} strokeWidth={2.2}/></button>}<button type="button" className="cl-button is-sun" onClick={()=>onStep(at+1)}><Check size={20} strokeWidth={2.5}/>{at===way.steps.length-1?'Xong cả rồi':'Xong bước này'}</button></div>
 </section>;
}
