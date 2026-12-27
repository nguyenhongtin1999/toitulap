'use client';
// Khám phá · Bản “Túi mù”: mỗi loại nội dung là một chiếc túi giấy bạc. Túi Hôm nay xé ra một món bất kỳ, các túi còn lại chọn sẵn.
// Phần xử lý (lọc, lưu, bài đăng, bảng) nằm ở home-explore.tsx, dùng chung với bản “Năm cánh cửa”. Kiểu dáng ở app/explore-bags.css.
import {useEffect,useLayoutEffect,useRef,useState,type PointerEvent,type RefObject} from 'react';
import {Bookmark,CalendarDays,ChevronRight,Hourglass,LockKeyhole,Scissors,Users,type LucideIcon} from 'lucide-react';
import {topicChips} from '../lib/explore-topics';
import {TET} from '../lib/explore-season';
import {BAG_LOOKS,type BagItem,type BagLook} from '../lib/explore-bags';
import {tagText,type TagIcon,type TagParts} from '../lib/explore-tag';

export const bagArt=(name:string)=>`/explore-bags/${name}.webp`;
// Giữ luôn thẻ ảnh đã tải để trình duyệt lấy lại từ bộ nhớ, không hỏi máy chủ lần nữa.
const bagImages=new Map<BagLook,{image:HTMLImageElement;ready:Promise<BagLook>}>();
/** Tải trước ảnh một màu của túi Hôm nay, rồi trả về màu nên hiện: chính màu đó, hoặc màu đầu tiên (đã có sẵn) khi mất mạng. Mạng chậm thì chỉ chờ một nhịp. */
export function loadBag(look:BagLook):Promise<BagLook>{
 const kept=bagImages.get(look);if(kept)return kept.ready;
 if(typeof Image==='undefined')return Promise.resolve(look);
 const image=new Image(),ready=new Promise<BagLook>(done=>{const late=setTimeout(()=>done(look),900);image.onload=()=>{clearTimeout(late);done(look);};image.onerror=()=>{clearTimeout(late);bagImages.delete(look);done(BAG_LOOKS[0]);};});
 bagImages.set(look,{image,ready});image.src=bagArt(look);return ready;
}
const still=()=>typeof window==='undefined'||document.documentElement.dataset.reduceMotion==='true'||!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Đường xé răng cưa ngang miệng túi: cùng một đường chia ảnh túi thành thân và mép. Mép phủ xuống thân một chút để chỗ giáp nhau không hở ra một đường mảnh.
const teeth=(lap:number)=>Array.from({length:23},(_,i)=>`${(i/22*100).toFixed(1)}% ${((i%2?15.4:17.2)+(i%3)*.35+lap).toFixed(1)}%`);
const BODY=`polygon(${teeth(0).join(',')},100% 101%,0 101%)`,STRIP=`polygon(0 -2%,100% -2%,${teeth(.4).reverse().join(',')})`;
/** Kéo quá phần này của bề ngang thì túi rách hẳn, chưa tới thì mép túi khép lại. */
const ENOUGH=.42;

/** Túi còn kín: vuốt ngang miệng túi để xé, hoặc chạm một cái (hay bấm Enter) để túi tự xé. Phần mép đã cắt bật lên quanh lưỡi kéo, phần chưa cắt còn dính. */
function SealedBag({look,onTorn}:{look:BagLook;onTorn:(byKeyboard:boolean)=>void}){
 const bag=useRef<HTMLButtonElement>(null),drag=useRef<{x:number;p:number;moved:boolean}|null>(null),skipClick=useRef(false),frame=useRef(0),timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const [state,setState]=useState<'sealed'|'back'|'torn'>('sealed');
 const place=(p:number)=>bag.current?.style.setProperty('--tear',String(p));
 useEffect(()=>()=>{cancelAnimationFrame(frame.current);if(timer.current)clearTimeout(timer.current);},[]);
 const done=(byKeyboard:boolean)=>{setState('torn');timer.current=setTimeout(()=>onTorn(byKeyboard),still()?0:300);};
 // Cắt nốt từ chỗ đang dở cho tới hết miệng túi rồi mép túi bay đi.
 const finish=(from:number,byKeyboard=false)=>{
  if(timer.current||frame.current)return;
  if(still()){done(byKeyboard);return;}
  const start=performance.now(),time=70+(1-from)*300,step=(now:number)=>{const part=Math.min(1,Math.max(0,(now-start)/time));place(from+(1-from)*part);if(part<1)frame.current=requestAnimationFrame(step);else done(byKeyboard);};
  setState('sealed');frame.current=requestAnimationFrame(step);
 };
 const down=(event:PointerEvent)=>{if(event.button||timer.current||frame.current)return;drag.current={x:event.clientX,p:0,moved:false};skipClick.current=false;setState('sealed');try{bag.current?.setPointerCapture(event.pointerId);}catch{/* Con trỏ đã nhả. */}};
 const move=(event:PointerEvent)=>{const held=drag.current,width=bag.current?.clientWidth;if(!held||!width)return;const far=event.clientX-held.x;if(Math.abs(far)>6)held.moved=true;if(held.moved){held.p=Math.min(1,Math.max(0,far/(width*.9)));place(held.p);}};
 const up=(cancelled:boolean)=>{const held=drag.current;drag.current=null;if(!held?.moved)return;skipClick.current=true;if(!cancelled&&held.p>ENOUGH)finish(held.p);else{setState('back');place(0);}};
 const strip=<img src={bagArt(look)} alt="" width={640} height={949} draggable={false} style={{clipPath:STRIP}}/>;
 return <button ref={bag} type="button" className="eb-bag" data-look={look} data-state={state} aria-label="Xé túi Hôm nay để nhận một món" onPointerDown={down} onPointerMove={move} onPointerUp={()=>up(false)} onPointerCancel={()=>up(true)}
  onClick={event=>{if(skipClick.current){skipClick.current=false;return;}finish(0,event.detail===0);}}>
  <span className="eb-bag-body"><img src={bagArt(look)} alt="" width={640} height={949} draggable={false} style={{clipPath:BODY}}/></span>
  <span className="eb-bag-held">{strip}</span><span className="eb-bag-off">{strip}</span>
  <span className="eb-bag-line" aria-hidden="true"/><i className="eb-bag-cut" aria-hidden="true"><Scissors size={21} strokeWidth={2.2}/></i>
 </button>;
}

/** Phần đầu Bảng tin: túi Hôm nay với màu `look`, và món vừa nhận được sau khi xé. */
export function BagHome({pick,look,open,onTorn,onOpen,onNext}:{pick:BagItem;look:BagLook;open:boolean;onTorn:()=>void;onOpen:(item:BagItem)=>void;onNext:()=>void}){
 const main=useRef<HTMLButtonElement>(null),focusNext=useRef(false);
 // Tải sẵn nhân vật của món đang nằm trong túi, để túi vừa rách là nó ló ra ngay, không trễ một nhịp.
 useEffect(()=>{if(typeof Image!=='undefined')new Image().src=pick.art;},[pick.art]);
 useEffect(()=>{if(open&&focusNext.current){focusNext.current=false;main.current?.focus({preventScroll:true});}},[open]);
 return <div className="eb-top" data-open={open||undefined}>
  <span className="eb-rays" aria-hidden="true"/>
  <h2>{open?'Mở được rồi nè!':<>Hôm nay <br/>mở được gì?</>}</h2>
  {open?<><div className="eb-bag is-open" data-look={look} aria-hidden="true"><span className="eb-bag-mouth"/><img className="eb-bag-friend" src={pick.art} alt="" width={158} height={158}/><span className="eb-bag-body"><img src={bagArt(look)} alt="" width={640} height={949} draggable={false} style={{clipPath:BODY}}/></span></div>
   <div className="eb-found"><p>Bạn mở trúng {pick.found}</p><strong>{pick.title}</strong><div><button ref={main} type="button" className="ex-primary" aria-label={pick.now+': '+pick.title} onClick={()=>onOpen(pick)}>{pick.now}</button><button type="button" className="ex-secondary" onClick={onNext}>Xé túi khác</button></div></div></>
  :<><SealedBag key={pick.id} look={look} onTorn={byKeyboard=>{focusNext.current=byKeyboard;onTorn();}}/><p className="eb-hint" aria-hidden="true">Vuốt ngang miệng túi để xé</p></>}
  <p className="ex-sr-only" role="status">{open?`Bạn mở trúng ${pick.found}: ${pick.title}`:''}</p>
 </div>;
}

export type BagOnShelf={art:string;name:string;note:string;/** Túi mở ra còn trống: có ổ khoá nhỏ bên trái dòng chữ. */locked?:boolean;onPick:()=>void};
export function BagShelf({bags,season}:{bags:BagOnShelf[];/** Túi chỉ bày trong một mùa, nằm hết bề ngang phía trên. */season?:BagOnShelf|null}){
 return <div className="eb-shelf">{season&&<button type="button" className="eb-season eb-tint" data-tone={season.art} aria-label={`${season.name}, ${season.note}`} onClick={season.onPick}><img src={bagArt(season.art)} alt="" width={400} height={593}/><span><strong>{season.name}</strong><small>{season.note}</small></span><ChevronRight size={22} strokeWidth={2.6} aria-hidden="true"/></button>}{bags.map(({art,name,note,locked,onPick})=><button key={art} type="button" className="eb-item" aria-label={`${name}, ${note}`} onClick={onPick}><img src={bagArt(art)} alt="" width={400} height={593} loading="lazy"/><small>{locked&&<LockKeyhole size={13} strokeWidth={2.4} aria-hidden="true"/>}{note}</small></button>)}</div>;
}
/** Các chủ đề ở trang chính. Túi Tết đã nằm trên kệ nên không có thêm nút ở đây. */
export function BagTopics({onPick}:{onPick:(name:string)=>void}){
 return <section className="eb-topics" aria-label="Chọn theo chủ đề"><h3>Theo chủ đề</h3><div>{topicChips().filter(topic=>topic.name!==TET).map(topic=><button key={topic.name} type="button" onClick={()=>onPick(topic.name)}><img src={topic.art} alt="" width={32} height={32} loading="lazy"/>{topic.name}</button>)}</div></section>;
}

/** Túi vừa bấm bay từ chỗ của nó trên kệ lên đầu trang. Tắt khi người dùng giảm chuyển động. */
function useBagFlight(bag:RefObject<HTMLImageElement|null>,from:(()=>DOMRect|null)|undefined,key:string){
 useLayoutEffect(()=>{
  const start=from?.(),el=bag.current;
  if(!start?.width||!el||typeof el.animate!=='function'||still())return;
  const frame=requestAnimationFrame(()=>{
   const end=el.getBoundingClientRect(),sheet=el.closest('.eb')?.querySelector<HTMLElement>('.eb-sheet');if(!end.width)return;
   const x=start.left+start.width/2-end.left-end.width/2,y=start.top+start.height/2-end.top-end.height/2,rest=getComputedStyle(el).transform,settled=rest==='none'?'rotate(0deg)':rest;
   el.animate([{transform:`translate(${x}px,${y}px) scale(${start.width/end.width})`},{transform:settled}],{duration:460,easing:'cubic-bezier(.2,1.15,.32,1)'});
   for(const part of [sheet,...Array.from(el.parentElement?.children||[]).filter(item=>item!==el)])part?.animate([{opacity:0},{opacity:1}],{duration:300,easing:'ease-out'});
  });
  return()=>cancelAnimationFrame(frame);
 },[bag,from,key]);
}
const TAG_ICONS:Record<TagIcon,LucideIcon>={lock:LockKeyhole,soon:Hourglass,saved:Bookmark,tet:CalendarDays,friends:Users};
/** Nhãn dính mép trái ở đầu trang của túi, chỉ để đọc: con số lớn rồi chữ hai dòng, hoặc hình nhỏ và chữ khi chưa có gì để đếm. Trình đọc màn hình nghe trọn một câu. */
export function BagTag({tag}:{tag:TagParts}){
 const Icon='icon' in tag&&TAG_ICONS[tag.icon],[first,second]=tag.lines;
 return <p className="eb-tag"><span className="ex-sr-only">{tagText(tag)}</span>{Icon?<Icon size={26} strokeWidth={2.3} aria-hidden="true"/>:<strong aria-hidden="true">{'count' in tag&&tag.count}</strong>}<span aria-hidden="true" data-one={!second||undefined}>{first}{second&&<><br/>{second}</>}</span></p>;
}
/** Đầu trang của một túi: nhãn dính mép trái (có bao nhiêu món, hay chưa mở), tên, một dòng mô tả và chính chiếc túi vừa bấm. Nút quay lại nằm ở thanh tiêu đề. */
export function BagRoom({tone,title,tag,note,from}:{tone:string;title:string;tag:TagParts;note:string;from?:()=>DOMRect|null}){
 const bag=useRef<HTMLImageElement>(null);useBagFlight(bag,from,title);
 // Tên từ ba chữ trở lên thì hai chữ cuối đi cùng nhau: “Góc / cộng đồng”, “Chuyện / tự lập”.
 const words=title.split(' '),name=words.length>2?words.slice(0,-1).join(' ')+'\u00a0'+words.at(-1):title;
 return <header className="eb-room"><BagTag tag={tag}/><div><h2 data-long={title.length>9||undefined}>{name}</h2><p>{note}</p></div><img ref={bag} className="eb-room-bag" src={bagArt(tone)} alt="" width={400} height={593}/></header>;
}
