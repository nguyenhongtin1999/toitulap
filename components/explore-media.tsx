'use client';
// Khám phá · Video và podcast: thẻ và dòng trong túi, trang túi Xem và túi Nghe, khung phát nhảy được tới từng đoạn, câu để tự hỏi sau khi nghe.
// Nội dung ở content/explore-media.ts, phép tính ở lib/explore-media.ts, kiểu dáng ở app/explore-finds.css.
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {ChevronRight,Headphones,MessageCircle,Play} from 'lucide-react';
import {MEDIA} from '../content/explore-media';
import {FINDS} from '../content/explore-finds';
import {EXPLORE_EDITORIAL,type ExploreVideo} from '../content/explore-catalog';
import {bagsOf,type BagItem} from '../lib/explore-bags';
import {formOf,tidy} from '../lib/explore-finds';
import {MEDIA_SPANS,isWide,lasting,momentAt,secondsOf,spanOf,spokenTime} from '../lib/explore-media';
import {findExploreTopic} from '../lib/explore-topics';

type Shared={onOpen:(item:BagItem)=>void;action:(item:BagItem)=>ReactNode};
const openName=(item:BagItem)=>(item.kind==='watch'?'Mở video ':'Mở podcast ')+item.title;
const PlayMark=({item}:{item:BagItem})=>item.kind==='watch'?<i className="ef-play"><Play size={16} strokeWidth={2.5} fill="currentColor"/></i>:<i className="ef-play"><Headphones size={17} strokeWidth={2.5}/></i>;

/** Thẻ của một video hay podcast: dài bao nhiêu phút, vì sao nên mở, và nhân vật riêng của món đó. */
export function MediaCard({item,wide,onOpen,action}:{item:BagItem;wide?:boolean}&Shared){
 const {hook,look}=MEDIA[item.id];
 return <article className="ef-card eb-tint" data-tone={findExploreTopic(item.topic)?.tone} data-look={look} data-cover="mins" data-kind={item.kind} data-wide={wide||undefined}><button type="button" className="ef-card-open" aria-label={`${openName(item)}, ${item.minutes} phút`} onClick={()=>onOpen(item)}><span className="ef-cover" aria-hidden="true"><span><b className="ef-big">{item.minutes}<i>phút</i></b><em>{tidy(hook)}</em></span><img src={item.art} alt="" width={200} height={200} loading="lazy"/><PlayMark item={item}/></span><strong>{tidy(item.title)}</strong><small>{tidy(item.meta).replace('Việt Nam','Việt\u00a0Nam')}</small></button>{action(item)}</article>;
}
/** Một dòng trong túi chủ đề: nhân vật bên trái, tên và độ dài bên phải. */
export function MediaRow({item,onOpen,action}:{item:BagItem}&Shared){
 return <article className="ef-media" data-kind={item.kind}><button type="button" aria-label={openName(item)} onClick={()=>onOpen(item)}><span className="ef-shot" aria-hidden="true"><img src={item.art} alt="" width={200} height={200} loading="lazy"/><PlayMark item={item}/></span><span><strong>{tidy(item.title)}</strong><small>{item.meta}, {lasting(item.minutes!)}</small></span></button>{action(item)}</article>;
}
/** Trang túi Xem và túi Nghe: chọn theo số phút đang rảnh hoặc theo việc đang làm tay, rồi tới các món vừa đủ dài. */
export function BagMedia({kind,onOpen,action}:{kind:'watch'|'listen'}&Shared){
 const [span,setSpan]=useState(-1),{ask,all,unit,spans}=MEDIA_SPANS[kind],items=bagsOf(kind),list=span<0?items:items.filter(item=>spanOf(kind,item.minutes!)===span);
 return <section aria-label={ask}><h3>{ask}</h3>
  <div className="ef ef-spans"><div className="ef-chips" role="group" aria-label={ask}>{['Tất cả',...spans.map(item=>item.name)].map((name,index)=><button key={name} type="button" aria-pressed={span===index-1} onClick={()=>setSpan(index-1)}>{name}</button>)}</div><p role="status">{span<0?all:`${list.length} ${unit}, ${spans[span].note}.`}</p></div>
  <div className="ef-grid">{list.map((item,index)=><MediaCard key={item.id} item={item} wide={isWide(index,list.length)} onOpen={onOpen} action={action}/>)}</div></section>;
}

/** Nút lớn cuối bảng, dẫn sang một bài khác trong Khám phá. */
export function NextUp({id,label,onNext}:{id:string;label:string;onNext:(id:string)=>void}){
 const item=EXPLORE_EDITORIAL.find(entry=>entry.id===id),find=FINDS[id];if(!item||!find)return null;
 return <button type="button" className="ef-next" onClick={()=>onNext(id)}><img src={find.art||item.image} alt="" width={72} height={72} loading="lazy"/><span><small>{label}</small><strong>{tidy(item.title)}</strong><em>{formOf(find).use}</em></span><ChevronRight size={21} strokeWidth={2.4} aria-hidden="true"/></button>;
}

const YOUTUBE='https://www.youtube-nocookie.com';
/** Khung phát YouTube. Video đang chạy thì tua thẳng tới giây đó. Chưa chạy thì nạp lại khung từ giây đó, vì iPhone chỉ cho phát tiếng sau khi người xem tự bấm vào khung;
    cách này dùng được cả khi khung không trả lời. Khung nào có báo giờ đang phát thì đoạn đó sáng lên theo. */
export function useVideo(item:ExploreVideo,/** Mỗi lần khung báo đang phát tới giây nào. */onTime?:(seconds:number)=>void){
 const frame=useRef<HTMLIFrameElement>(null),heard=useRef(false),played=useRef(false),[start,setStart]=useState<{at:number;turn:number}|null>(null),told=useRef(onTime);
 useEffect(()=>{told.current=onTime;});
 const tell=(message:object)=>frame.current?.contentWindow?.postMessage(JSON.stringify(message),YOUTUBE);
 useEffect(()=>{
  const hear=(event:MessageEvent)=>{
   if(event.origin!==YOUTUBE||typeof event.data!=='string'||event.source!==frame.current?.contentWindow)return;
   let data;try{data=JSON.parse(event.data);}catch{return;}
   heard.current=true;const info=data?.info,state=data?.event==='onStateChange'?info:info?.playerState;if(state===1)played.current=true;
   if(played.current&&typeof info?.currentTime==='number')told.current?.(info.currentTime);
  };
  window.addEventListener('message',hear);return()=>window.removeEventListener('message',hear);
 },[item.id]);
 // Khung vừa nạp xong thì gõ cửa vài lần, để nó bắt đầu báo đang phát tới đâu.
 const meet=()=>{heard.current=played.current=false;let left=12;const knock=()=>{if(heard.current||!left--||!frame.current)return;tell({event:'listening',id:1,channel:'widget'});setTimeout(knock,400);};knock();};
 const jump=(at:number)=>{if(played.current){tell({event:'command',func:'seekTo',args:[at,true]});tell({event:'command',func:'playVideo',args:[]});}else setStart(old=>({at,turn:(old?.turn||0)+1}));};
 const home=typeof location==='undefined'||!location.protocol?.startsWith('http')?'':'&origin='+encodeURIComponent(location.origin);
 return {frame,jump,view:<iframe key={start?.turn||0} ref={frame} title={item.title} onLoad={meet} src={`https://www.youtube-nocookie.com/embed/${item.youtube}?rel=0&playsinline=1&enablejsapi=1${home}${start?`&start=${start.at}&autoplay=1`:''}`} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>};
}
/** Khung phát, lời giới thiệu, và danh sách đoạn: khung nào có báo giờ đang phát thì đoạn đó sáng lên theo. */
export function VideoStage({item,children}:{item:ExploreVideo;/** Lời giới thiệu, nằm giữa khung phát và danh sách đoạn. */children?:ReactNode}){
 const {moments=[],points}=MEDIA[item.id],[now,setNow]=useState(-1),{frame,jump:seek,view}=useVideo(item,seconds=>setNow(momentAt(moments,seconds)));
 const jump=(index:number)=>{
  setNow(index);seek(secondsOf(moments[index][0]));
  frame.current?.closest<HTMLElement>('.life-editor-scroll-body')?.scrollTo?.({top:0,behavior:document.documentElement.dataset.reduceMotion==='true'?'auto':'smooth'});
 };
 return <>
  <div className="ex-video-player">{view}</div>
  {children}
  {!!moments.length&&<section className="ef ef-marks" aria-label="Các đoạn trong video"><h4 className="ef-head">Nhảy tới đoạn cần xem</h4><ol>{moments.map(([at,name],index)=><li key={at}><button type="button" aria-label={`Phát từ ${spokenTime(at)}: ${name}`} aria-current={now===index?'true':undefined} onClick={()=>jump(index)}><b>{at}</b><span>{tidy(name)}</span><Play size={15} strokeWidth={2.5} fill="currentColor" aria-hidden="true"/></button></li>)}</ol></section>}
  {points&&<section className="ef ef-points" aria-label="Ý chính"><h4 className="ef-head">Ý chính trong video</h4><ul className="ef-list">{points.map(point=><li key={point}>{tidy(point)}</li>)}</ul></section>}
 </>;
}
/** Hai câu để tự hỏi sau khi nghe một tập podcast. */
export function MediaAsks({id}:{id:string}){
 const asks=MEDIA[id].asks;if(!asks)return null;
 return <section className="ef-keep" aria-label="Nghe xong, tự hỏi"><h4 className="ef-head">Nghe xong, tự hỏi</h4><ul>{asks.map(ask=><li key={ask}><MessageCircle size={16} strokeWidth={2.6} aria-hidden="true"/><span>{tidy(ask)}</span></li>)}</ul></section>;
}
