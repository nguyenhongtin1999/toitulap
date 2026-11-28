'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {ArrowDownLeft,ArrowUpRight,BookOpen,Copy,FileText,House,Leaf,MessageCircle,PackageCheck,Plus,RotateCcw,Sparkles,UtensilsCrossed,WalletCards,X} from 'lucide-react';
import {DAY_RELIEF_STORIES,DAY_RELIEF_TOOLS} from '../content/day-relief';
import {DaySticker} from './day-card-art';
import {LifeDialog} from './life-dialog';
import type {DayAction} from './day-action-view';

type Props={mode:'browse'|'help';onMode:(mode:'browse'|'help')=>void;onOpen:(action:DayAction)=>void;onCapture:()=>void;notify:(message:string)=>void;children?:ReactNode;showTools?:boolean};
type Story=typeof DAY_RELIEF_STORIES[number];
const glyphs={meal:UtensilsCrossed,writing:MessageCircle,money:WalletCards,packing:PackageCheck};
const pageCount=Math.ceil(DAY_RELIEF_STORIES.length/2);
const reliefAction=(value:{id:string;title:string;app:string;view:string;label:string;value:string},origin:'story'|'tool'):DayAction=>({id:`relief:${origin}:${value.id}`,kind:'relief',title:value.title,appId:value.app,recordId:value.view,source:'Công cụ có sẵn',reason:value.value,label:value.label});

export function DayReliefTools({onOpen}:{onOpen:(action:DayAction)=>void}){
 return <section className="day-relief-tools" aria-label="Công cụ để bớt phải tự xoay xở">
  <div className="day-relief-heading"><div><span className="day-section-note">DÙNG KHI ĐANG VƯỚNG</span><h3>Bạn đang cần gì?</h3></div><ArrowDownLeft size={24} className="day-heading-doodle" aria-hidden="true"/></div>
  <div className="day-relief-tool-grid">{DAY_RELIEF_TOOLS.map(tool=>{const Icon=glyphs[tool.icon];return <button key={tool.id} className={`day-tool-card tone-${tool.tone}`} onClick={()=>onOpen(reliefAction(tool,'tool'))}>
   <span className="day-tool-tag"><Icon size={13}/>{tool.tag}</span><span className="day-tool-art"><DaySticker kind={tool.sticker}/></span><strong>{tool.title}</strong><p>{tool.value}</p><span className="day-tool-link">{tool.label}<ArrowUpRight size={16}/></span>
  </button>;})}</div>
 </section>;
}

function StoryArt({story}:{story:Story}){
 return <div className={`day-cover-art${story.image?' has-photo':' is-paper'}`}>
  {story.image?<div className="day-photo-print"><img src={story.image} alt={story.alt} width={600} height={400} loading="lazy" decoding="async"/></div>:<div className="day-paper-slip" aria-hidden="true"><span/><span/><span/><span/></div>}
  <DaySticker kind={story.sticker}/><span className="day-paper-tag">{story.tag}</span>
 </div>;
}

export function DayReliefView({mode,onMode,onOpen,onCapture,notify,children,showTools=true}:Props){
 const [page,setPage]=useState(0),[storyId,setStoryId]=useState<string|null>(null),[closing,setClosing]=useState(false);
 const closeTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const visible=DAY_RELIEF_STORIES.slice(page*2,page*2+2),story=DAY_RELIEF_STORIES.find(item=>item.id===storyId);
 useEffect(()=>()=>{if(closeTimer.current)clearTimeout(closeTimer.current);},[]);
 const closeStory=(after?:()=>void)=>{
  if(closeTimer.current)return;
  const finish=()=>{setStoryId(null);setClosing(false);closeTimer.current=null;after?.();};
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.reduceMotion==='true')finish();
  else{setClosing(true);closeTimer.current=setTimeout(finish,180);}
 };
 const open=(value:Story)=>onOpen(reliefAction(value,'story'));
 return <>
  <div className="day-intent-switch" role="group" aria-label="Bạn muốn xem theo cách nào">
   <button aria-pressed={mode==='browse'} onClick={()=>onMode('browse')}><BookOpen size={18}/>Khám phá nhẹ</button><button aria-pressed={mode==='help'} onClick={()=>onMode('help')}><Sparkles size={18}/>Gỡ rối nhanh</button>
  </div>
  {children}
  {mode==='help'?(showTools&&<DayReliefTools onOpen={onOpen}/>):<section className="day-relief-reading" aria-label="Những điều ngắn, có ích để khám phá">
   <div className="day-relief-heading"><div><span className="day-section-note">MỘT GÓC ĐỜI SỐNG</span><h3>Ý hay, dùng khi cần</h3></div><button aria-label="Đổi hai nội dung khám phá" onClick={()=>setPage(current=>(current+1)%pageCount)}><RotateCcw key={page} size={16}/>Đổi góc xem</button></div>
   <div className="day-relief-story-list" key={page}>{visible.map((item,index)=><article className={`day-relief-story tone-${item.tone} ${index===0?'is-featured':'is-note'}`} key={item.id}>
    <div className="day-story-topline"><span className="day-relief-topic"><Leaf size={13}/>{item.topic}</span><span className="day-cover-index" aria-hidden="true">0{page*2+index+1}</span></div><StoryArt story={item}/>
    <div className="day-relief-story-copy"><h3>{item.title}</h3><p className="day-relief-value">{item.value}</p><div className="day-story-actions"><button className="day-story-tool" onClick={()=>open(item)}>{item.label}<ArrowUpRight size={17}/></button><button onClick={()=>{setClosing(false);setStoryId(item.id);}}><BookOpen size={16}/>Đọc gợi ý</button></div></div>
   </article>)}</div>
   <div className="day-discovery-position"><span>Góc {page+1} / {pageCount}</span><span aria-hidden="true">{Array.from({length:pageCount},(_,index)=><i key={index} data-current={page===index||undefined}/>)}</span></div><span className="day-visually-hidden" role="status">{visible.map(item=>item.title).join('. ')}</span>
   <div className="day-quiet-grid">
    <button className="day-relief-capture" onClick={onCapture}><span className="day-quiet-icon"><FileText size={21}/></span><strong>Cất điều muốn nhớ</strong><small>Ghi một dòng, xem lại sau.</small><span className="day-quiet-link">Mở Ghi nhanh<Plus size={17}/></span></button>
    <button className="day-relief-rest" onClick={()=>onOpen({id:'relief:rest',kind:'relief',title:'Một góc để nghỉ',appId:'mood',recordId:'atmosphere',source:'Tâm trạng',reason:'Chọn không khí hoặc âm thanh theo ý mình.',label:'Mở góc nghỉ'})}><span className="day-rest-photo"><img src="/assets/mood-corner.webp" alt="" width={300} height={200} loading="lazy" decoding="async"/></span><strong>Một góc để nghỉ</strong><small>Chọn không khí mình thích.</small><span className="day-quiet-link">Mở góc nghỉ<ArrowUpRight size={17}/></span></button>
   </div>
  </section>}
  {story&&<LifeDialog title={story.title} onClose={()=>closeStory()} closing={closing} presentation="card" initialFocus="panel" className={`day-relief-detail tone-${story.tone}`}>
   <header><span><Leaf size={15}/>{story.topic}</span><button aria-label="Đóng nội dung" onClick={()=>closeStory()}><X size={20}/></button></header><div className="day-detail-scroll"><StoryArt story={story}/><h2>{story.title}</h2><p className="day-relief-detail-value">{story.value}</p>
   <div className="day-guide-note"><span className="day-section-note">MỘT CÁCH ĐỂ THỬ</span><p>{story.peek}</p></div><ul className="day-guide-points">{story.guideContent.summary.map(line=><li key={line}>{line}</li>)}</ul><p className="day-relief-source">Cẩm nang Tôi Tự Lập · {story.guideContent.category}</p></div>
   <div className="life-actions day-detail-actions"><button className="life-primary" onClick={()=>closeStory(()=>open(story))}>{story.app==='homecare'?<House size={17}/>:<ArrowUpRight size={17}/>} {story.label}</button><button className="life-secondary" onClick={async()=>{try{await navigator.clipboard.writeText([story.title,story.peek,...story.guideContent.summary].join('\n\n'));notify('Đã sao chép phần này.');}catch{notify('Chưa sao chép được. Bạn có thể chạm giữ để chọn nội dung.');}}}><Copy size={17}/>Sao chép</button></div>
  </LifeDialog>}
 </>;
}
