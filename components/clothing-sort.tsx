'use client';
import {useEffect,useMemo,useRef,useState,type CSSProperties,type PointerEvent as ReactPointerEvent,type Ref} from 'react';
import {ArrowUpRight,CalendarPlus,Check,ChevronRight,HandHeart,Repeat2,Scissors,Shirt,Undo2,X} from 'lucide-react';
import type {ClothingLook,ClothingPiece,ClothingSelection,ClothingWearer} from '../content/clothing-catalog';
import type {ClothingBoard,ClothingState} from '../lib/clothing-types';
import {garmentCut} from '../lib/clothing-fit.mjs';
import {garmentShort as shortName} from '../lib/clothing-match.mjs';
import {SORT_FRESH,SORT_ROUND,fixNote,sortFacts,sortFixes,sortQueue,type SortRow} from '../lib/clothing-sort.mjs';
import {ClothingBack} from './clothing-detail';
import {GarmentPhoto,GarmentTile,OutfitFit,outfitTitle} from './clothing-fit';
import type {ClothingWardrobe} from './clothing-now';
import type {ClothingSortNote} from './use-clothing-day';

/** Một bộ và một ngày để mặc lại món vừa giữ. */
export type SortOffer={piece:string;day:string;label:string;selection:ClothingSelection;title:string};
/** Dữ liệu trước khi đổi và dấu của bản sau khi đổi, để hoàn tác được chừng nào chưa có thay đổi khác. */
export type SortUndo={before:Partial<ClothingState>;after:string};
type Way='keep'|'fix'|'give';
type Step={row:SortRow;way:Way;offer:SortOffer|null};
const BINS=[{id:'keep',title:'Mặc tiếp',Icon:Repeat2,tone:'sun',empty:'Ghép một bộ'},{id:'fix',title:'Sửa',Icon:Scissors,tone:'sky',empty:'Ghi một việc'},{id:'give',title:'Cho đi',Icon:HandHeart,tone:'pink',empty:'Gom một túi'}] as const;
const low=(text:string)=>text.replace(/^./,letter=>letter.toLowerCase()),garmentShort=(piece:ClothingPiece)=>(shortName(piece) as string).replace(/^./,letter=>letter.toUpperCase()),EMPTY:ClothingSortNote={day:'',n:0,k:[],f:[],g:[]};
const RE_UNIQLO='https://www.uniqlo.com/vn/vi/special-feature/sustainability/re-uniqlo';

type Props={who:ClothingWearer;/** Mùa Tết thì trang gọi là dọn tủ đón Tết. */tet:boolean;today:string;note:ClothingSortNote|undefined;catalog:ClothingPiece[];wardrobe:ClothingWardrobe;entries?:Record<string,{updatedAt:number}>;boards:ClothingBoard[];wears:{pieceId:string;day:string}[];looks:ClothingLook[];t:number|null;dayLabel:(day:string)=>string;
 onNote:(change:(note:ClothingSortNote)=>ClothingSortNote)=>void;/** Ghi món cần sửa vào việc chăm đồ, hoặc trả lại như cũ. */onRepair:(piece:ClothingPiece,on:boolean)=>boolean;/** Tìm một bộ và một ngày trống để mặc lại món này, tránh những món sắp cho đi hay đem sửa. */onOffer:(piece:ClothingPiece,taken:string[],without:string[])=>SortOffer|null;onBook:(offers:SortOffer[])=>SortUndo|null;/** Bỏ hẳn khỏi tủ. */onGive:(pieces:ClothingPiece[])=>Promise<SortUndo|null>;onUndo:(undo:SortUndo)=>boolean;/** Số bộ đã lưu sẽ mất theo khi bỏ những món này. */lost:(pieces:ClothingPiece[])=>number;onFix:(fix:string,piece:ClothingPiece)=>void;canFix:(fix:string)=>boolean;onLook:(offer:SortOffer)=>void;onRoll:()=>void;onBack:()=>void};
/** Dọn tủ: một món treo trên thanh, ba chiếc giỏ bên dưới. Chạm giỏ hoặc kéo món về phía giỏ, món kế tiếp tới ngay. */
export function ClothingSortPage(props:Props){
 const {who,tet,today,catalog,wardrobe,boards,wears,entries,looks,t,dayLabel,onNote,onRepair,onOffer,onBook,onGive,onUndo,lost,onFix,canFix,onLook,onRoll,onBack}=props;
 const old=props.note,stale=!old||Date.parse(today)-Date.parse(old.day)>SORT_FRESH*86400000,note=stale?{...EMPTY,day:today,g:(old?.g||[]).filter(id=>wardrobe[id])}:old,write=(change:(note:ClothingSortNote)=>ClothingSortNote)=>onNote(now=>change(!now||stale?note:now));
 const byId=(id:string)=>catalog.find(piece=>piece.id===id),fixed=note.f.map(fixNote),given=note.g.flatMap(id=>wardrobe[id]&&byId(id)||[]),fixing=fixed.flatMap(({id,fix})=>{const piece=wardrobe[id]&&byId(id);return piece?[{piece,fix}]:[];}),kept=note.k.flatMap(id=>wardrobe[id]&&byId(id)||[]);
 const queue=sortQueue({catalog,wardrobe,entries,boards,wears,day:today,done:[...note.k,...fixed.map(item=>item.id),...note.g]}) as SortRow[],row=queue[0],total=Math.min(SORT_ROUND,note.n+queue.length),owned=Object.keys(wardrobe).some(id=>byId(id));
 const [steps,setSteps]=useState<Step[]>([]),[/** Đang hỏi món trên thanh cần sửa gì. */asking,setAsking]=useState(false),[ended,setEnded]=useState(false),[drag,setDrag]=useState(0),[flown,setFlown]=useState<{piece:ClothingPiece;way:Way}|null>(null),from=useRef<{x:number;id:number}|null>(null),ask=useRef<HTMLHeadingElement>(null),bins=useRef<HTMLDivElement>(null),asked=useRef(false),last=steps.at(-1);
 useEffect(()=>{if(asking){ask.current?.focus({preventScroll:true});ask.current?.parentElement?.scrollIntoView?.({block:'nearest'});}else if(asked.current)bins.current?.querySelector('button')?.focus({preventScroll:true});asked.current=asking;},[asking]);
 const facts=useMemo(()=>row?sortFacts({row,catalog,wardrobe,boards,wears,day:today,t,looks,who,label:dayLabel}):null,
  // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ tính lại khi đổi món hoặc đổi tủ; phần còn lại là đối tượng mới ở mỗi lần vẽ
  [row?.piece.id,row?.days,wardrobe,today,who]);
 const over=!row||note.n>=SORT_ROUND||ended;
 const decide=(way:Way,fix='')=>{
  if(!row)return;const {piece}=row;if(way==='fix'&&!onRepair(piece,true))return;
  const offer=way==='keep'&&!row.planned?onOffer(piece,steps.flatMap(step=>step.offer?[step.offer.day]:[]),[...note.g,...fixed.map(item=>item.id)]):null;
  write(now=>({...now,n:now.n+1,...(way==='keep'?{k:[...now.k,piece.id]}:way==='fix'?{f:[...now.f,piece.id+(fix&&'|'+fix)]}:{g:[...now.g,piece.id]})}));
  setSteps([...steps,{row,way,offer}]);setAsking(false);setFlown({piece,way});
 };
 const back=()=>{
  if(!last)return;const {piece}=last.row;if(last.way==='fix'&&!onRepair(piece,false))return;
  write(now=>({...now,n:Math.max(0,now.n-1),k:now.k.filter(id=>id!==piece.id),f:now.f.filter(text=>fixNote(text).id!==piece.id),g:now.g.filter(id=>id!==piece.id)}));setSteps(steps.slice(0,-1));setAsking(false);setFlown(null);setEnded(false);
 };
 const drop=(keep:boolean)=>{if(!from.current)return;from.current=null;const x=drag;setDrag(0);if(keep&&Math.abs(x)>84)decide(x<0?'keep':'give');};
 if(!owned||!row&&!note.n&&!given.length&&!fixing.length)return <section className="cl-sort">
  <section className="cl-stage cl-sort-stage" data-tone="mint" data-kind="hang"><header><ClothingBack onBack={onBack}/><h2 tabIndex={-1} data-page-title>Giữ, sửa hay cho?</h2></header><div className="cl-sort-rail"><div className="cl-sort-piece is-empty" aria-hidden="true"><Hanger/><span><GarmentPhoto piece={{id:'tee-white',slot:'top',name:'',color:'',hex:'#ffffff'} as ClothingPiece} eager/></span></div></div><p className="cl-sort-fact"><span>{owned?'Món nào cũng mới mặc hoặc đang chờ chăm. Tủ của bạn đang gọn.':'Ghi vài món đang có, trang sẽ hỏi từng món một.'}</span></p></section>
  <Bins note={EMPTY} fix="" day="" catalog={catalog}/>{!owned&&<div className="cl-bar"><button type="button" className="cl-button is-sun" onClick={onRoll}>Điểm danh tủ đồ</button></div>}
 </section>;
 if(over)return <SortDone {...{tet,note,given,fixing,kept,steps,catalog,wardrobe,left:queue.length,onOffer,onBook,onGive,onUndo,lost,onFix,canFix,onLook,onBack}} onUnplan={id=>write(now=>({...now,g:now.g.filter(item=>item!==id)}))} onGiven={()=>write(now=>({...now,g:[]}))} onRegive={ids=>write(now=>({...now,g:ids}))} onBackOne={last?back:null} onMore={()=>{write(now=>({...now,n:0}));setSteps([]);setEnded(false);}}/>;
 const {piece,days,never}=row,cut=garmentCut(piece),stand=piece.slot==='shoes'||piece.slot==='bag',lean=drag<-30?'keep':drag>30?'give':'';
 return <section className="cl-sort">
  <section className="cl-stage cl-sort-stage" data-tone="mint" data-kind={stand?'stand':'hang'}>
   <header><ClothingBack onBack={onBack}/><h2 tabIndex={-1} data-page-title>Giữ, sửa hay cho?</h2><span aria-label={'Món '+(note.n+1)+' trên '+total}>{note.n+1} trên {total}</span></header>
   <div className="cl-sort-rail">
    <div key={piece.id} className="cl-sort-piece" data-slot={piece.slot} data-kind={piece.kind||undefined} data-drag={!!drag||undefined} style={{'--tall':cut?.ratio||1,...(drag?{transform:'translateX('+drag+'px) rotate('+(drag/28).toFixed(2)+'deg)'}:{})} as CSSProperties}
     onPointerDown={(event:ReactPointerEvent)=>{if(event.isPrimary)from.current={x:event.clientX,id:event.pointerId};}} onPointerMove={(event:ReactPointerEvent<HTMLElement>)=>{const start=from.current;if(!start||start.id!==event.pointerId)return;const x=event.clientX-start.x;if(!drag&&Math.abs(x)<9)return;if(!drag)event.currentTarget.setPointerCapture?.(event.pointerId);setDrag(Math.max(-190,Math.min(190,x)));}} onPointerUp={()=>drop(true)} onPointerCancel={()=>drop(false)}>{!stand&&<Hanger/>}<span><GarmentPhoto piece={piece} alt={piece.name} eager/></span></div>
    {flown&&flown.piece.id!==piece.id&&<div key={'bay-'+flown.piece.id} className="cl-sort-piece is-flown" aria-hidden="true" data-way={flown.way} data-slot={flown.piece.slot} data-kind={flown.piece.kind||undefined} style={{'--tall':garmentCut(flown.piece)?.ratio||1} as CSSProperties} onAnimationEnd={()=>setFlown(null)}><span><GarmentPhoto piece={flown.piece} eager/></span></div>}
   </div>
   <p className="cl-sort-fact" aria-live="polite"><b>{garmentShort(piece)}, {never?'chưa ghi lần mặc nào':days+' ngày chưa mặc'}</b><span>{facts?.say}</span></p>
  </section>
  {asking?<section className="cl-sort-ask" data-tone="sky"><h3 ref={ask} tabIndex={-1}>Cần sửa gì?</h3><button type="button" className="cl-round" aria-label="Thôi, chọn lại" onClick={()=>setAsking(false)}><X size={20} strokeWidth={2.4}/></button><div>{(sortFixes(piece) as string[]).map(fix=><button type="button" key={fix} onClick={()=>decide('fix',fix)}>{fix}</button>)}<button type="button" onClick={()=>decide('fix')}>Việc khác</button></div></section>:<>
  <Bins box={bins} note={note} fix={fixed.at(-1)?.fix||''} day={steps.findLast(step=>step.offer)?.offer?.label||''} catalog={catalog} lean={lean} onPick={way=>way==='fix'?setAsking(true):decide(way)}/>
  <div className="cl-sort-said" role="status">{last?<><span className="cl-tile" data-tone={BINS.find(bin=>bin.id===last.way)!.tone}>{last.offer?<OutfitFit selection={last.offer.selection} catalog={catalog} bag={false}/>:<GarmentTile piece={last.row.piece}/>}</span>
   <p><strong>{last.way==='keep'?last.offer?last.offer.label+' mặc lại '+low(garmentShort(last.row.piece)):'Giữ '+low(garmentShort(last.row.piece)):last.way==='fix'?garmentShort(last.row.piece)+': '+low(fixNote(note.f.at(-1)||'').fix||'cần sửa'):'Đã bỏ '+low(garmentShort(last.row.piece))+' vào túi'}</strong><small>{last.way==='keep'?last.offer?'Hẹn cả lượt ở bước cuối':'Lần tới trang sẽ ghép món này trước':last.way==='fix'?'Đã ghi vào việc chăm đồ':'Vẫn còn trong tủ tới khi bạn xác nhận'}</small></p>
   <button type="button" className="cl-round" aria-label={'Lùi một món, xem lại '+low(garmentShort(last.row.piece))} onClick={back}><Undo2 size={20} strokeWidth={2.2}/></button></>
   :<p><small>Chạm một giỏ, hoặc kéo món đồ sang trái để giữ, sang phải để cho.</small></p>}</div>
  {note.n>0&&<button type="button" className="cl-go" onClick={()=>setEnded(true)}><Check size={20} strokeWidth={2.2}/><span>Nghỉ ở đây<small>Xem lại những món đã chọn</small></span><ChevronRight size={19} strokeWidth={2.1}/></button>}</>}
 </section>;
}

const Hanger=()=><svg className="cl-sort-hook" width="30" height="34" viewBox="0 0 30 34" fill="none" aria-hidden="true"><path d="M7 10.500C7 5.500 10.600 3 15 3s8 2.800 8 7-3.200 5.600-5.600 7.400C15.700 18.700 15 20 15 22.500V33"/></svg>;
/** Ba giỏ. Chưa có `onPick` thì chỉ là khung, dùng cho lúc tủ còn trống. */
function Bins({box,note,fix,day,catalog,lean='',onPick}:{box?:Ref<HTMLDivElement>;note:ClothingSortNote;fix:string;day:string;catalog:ClothingPiece[];lean?:string;onPick?:(way:Way)=>void}){
 const ids:Record<Way,string[]>={keep:note.k,fix:note.f.map(text=>fixNote(text).id),give:note.g},say:Record<Way,string>={keep:day,fix,give:note.g.length?note.g.length+' món trong túi':''};
 return <div ref={box} className="cl-sort-bins" role="group" aria-label="Chọn cho món này">{BINS.map(({id,title,Icon,tone,empty})=>{const pieces=ids[id].slice(-2).flatMap(item=>catalog.find(piece=>piece.id===item)||[]);return <button type="button" key={id} data-tone={tone} data-lean={lean===id||undefined} disabled={!onPick} aria-label={title} onClick={()=>onPick?.(id)}><strong>{title}</strong><small>{say[id]||empty}</small><span aria-hidden="true">{pieces.length?pieces.map(piece=><GarmentTile key={piece.id} piece={piece}/>):<Icon size={24} strokeWidth={2}/>}</span></button>;})}</div>;
}

type DoneProps=Pick<Props,'tet'|'catalog'|'wardrobe'|'onOffer'|'onBook'|'onGive'|'onUndo'|'lost'|'onFix'|'canFix'|'onLook'|'onBack'>&{note:ClothingSortNote;given:ClothingPiece[];fixing:{piece:ClothingPiece;fix:string}[];kept:ClothingPiece[];steps:Step[];left:number;onUnplan:(id:string)=>void;onGiven:()=>void;onRegive:(ids:string[])=>void;onBackOne:(()=>void)|null;onMore:()=>void};
/** Xong một lượt: hẹn ngày cho món lâu chưa mặc, việc cần sửa, và túi cho đi chờ xác nhận. */
function SortDone({tet,note,given,fixing,kept,steps,catalog,left,onOffer,onBook,onGive,onUndo,lost,onFix,canFix,onLook,onBack,onUnplan,onGiven,onRegive,onBackOne,onMore}:DoneProps){
 // Bộ gợi lúc giữa lượt có thể dùng món mà sau đó người dùng cho đi, nên soát lại rồi mới bày ra.
 const [offers]=useState<SortOffer[]>(()=>{const without=[...given.map(piece=>piece.id),...fixing.map(item=>item.piece.id)],out:SortOffer[]=[];for(const piece of kept.slice(-SORT_ROUND)){if(out.length>=3)break;const taken=out.map(item=>item.day),old=steps.find(step=>step.row.piece.id===piece.id)?.offer,offer=old&&!taken.includes(old.day)&&!Object.values(old.selection).some(id=>without.includes(id))?old:onOffer(piece,taken,without);if(offer)out.push(offer);}return out.sort((a,b)=>a.day.localeCompare(b.day));});
 const [booked,setBooked]=useState<SortUndo|null>(null),[gone,setGone]=useState<{ids:string[];count:number;undo:SortUndo}|null>(null),[busy,setBusy]=useState(false),count=[kept.length?kept.length+' mặc tiếp':'',fixing.length?fixing.length+' đem sửa':'',given.length?given.length+' cho đi':gone?gone.count+' đã cho':''].filter(Boolean).join(', ').replace(/, ([^,]*)$/,' và $1'),boards=lost(given);
 const give=async()=>{setBusy(true);const ids=given.map(piece=>piece.id),undo=await onGive(given);setBusy(false);if(!undo)return;onGiven();setGone({ids,count:ids.length,undo});};
 return <section className="cl-sort is-done">
  <section className="cl-stage cl-sort-stage" data-tone="mint"><header><ClothingBack onBack={onBack}/><h2 tabIndex={-1} data-page-title>{left?'Xong một lượt':'Dọn xong cả tủ'}</h2>{onBackOne&&!gone&&<button type="button" className="cl-round" aria-label="Lùi một món" onClick={onBackOne}><Undo2 size={20} strokeWidth={2.2}/></button>}</header><p>{count?count.replace(/^./,letter=>letter.toUpperCase())+'.':'Chưa chọn món nào.'}</p></section>
  {offers.length>0&&<><div className="cl-line"><h2>Mặc lại sớm</h2></div><div className="cl-trio cl-sort-offers" data-count={offers.length}>{offers.map((offer,index)=><button type="button" key={offer.piece} data-tone={(['sun','peach','lime'] as const)[index]} aria-label={offer.label+', xem bộ '+offer.title} onClick={()=>onLook(offer)}><OutfitFit selection={offer.selection} catalog={catalog} bag={false}/><strong>{offer.label}</strong><small>{outfitTitle(offer.title)}</small></button>)}</div>
   <div className="cl-bar">{booked?<p className="cl-sort-ok" role="status"><Check size={19} strokeWidth={2.6}/>Đã hẹn vào lịch.<button type="button" onClick={()=>{if(onUndo(booked))setBooked(null);}}><Undo2 size={16} strokeWidth={2.2}/>Hoàn tác</button></p>:<button type="button" className="cl-button is-sun" onClick={()=>{const undo=onBook(offers);if(undo)setBooked(undo);}}><CalendarPlus size={20} strokeWidth={2.2}/>{offers.length>1?'Hẹn cả '+(offers.length===2?'hai':'ba')+' bộ':'Hẹn bộ này'}</button>}</div></>}
  {fixing.length>0&&<><div className="cl-line"><h2>Đem sửa</h2><span>{fixing.length} món</span></div><div className="cl-rows">{fixing.map(({piece,fix})=><button type="button" key={piece.id} onClick={()=>onFix(fix,piece)}><span className="cl-tile" data-tone="sky"><GarmentTile piece={piece}/></span><span><strong>{garmentShort(piece)}</strong><small>{fix||'Cần sửa'}{canFix(fix)?', xem cách làm':', mở việc chăm đồ'}</small></span><ChevronRight size={20} strokeWidth={2.1}/></button>)}</div></>}
  {(given.length>0||gone)&&<><div className="cl-line"><h2>Túi cho đi</h2>{given.length>0&&<span>{given.length} món</span>}</div><section className="cl-sort-bag" data-tone="pink">
   {gone&&!given.length?<p role="status"><strong>Đã bỏ {gone.count} món khỏi tủ.</strong> Cảm ơn bạn đã cho đồ thêm một vòng mới.<button type="button" onClick={()=>{if(!onUndo(gone.undo))return;onRegive(gone.ids);setGone(null);}}><Undo2 size={16} strokeWidth={2.2}/>Hoàn tác</button></p>:<>
   <ul>{given.map(piece=><li key={piece.id}><GarmentTile piece={piece}/><span>{garmentShort(piece)}</span><button type="button" aria-label={'Giữ lại '+low(garmentShort(piece))} onClick={()=>onUnplan(piece.id)}><X size={16} strokeWidth={2.6}/></button></li>)}</ul>
   <p>Món vẫn nằm trong tủ tới khi bạn đưa đi thật.{boards>0&&' '+boards+' bộ đã lưu có món này cũng sẽ được bỏ.'}</p><button type="button" className="cl-button is-ink" disabled={busy} onClick={()=>void give()}><Check size={20} strokeWidth={2.4}/>Đã đưa đi, bỏ khỏi tủ</button></>}
   </section>{given.length>0&&<p className="cl-note">Nơi nhận: người quen, nhóm cho đồ gần nhà. Đồ UNIQLO và GU thì cửa hàng UNIQLO có <a href={RE_UNIQLO} target="_blank" rel="noopener noreferrer">thùng RE.UNIQLO<ArrowUpRight size={13} strokeWidth={2.3} aria-hidden="true"/></a></p>}</>}
  {left>0?<button type="button" className="cl-go" onClick={onMore}><Shirt size={20} strokeWidth={2.1}/><span>Dọn tiếp {Math.min(SORT_ROUND,left)} món nữa<small>{note.n>=SORT_ROUND?'Hôm khác cũng được, trang nhớ chỗ đang dừng':'Trang nhớ chỗ đang dừng'}</small></span><ChevronRight size={19} strokeWidth={2.1}/></button>:tet&&<p className="cl-note">Tủ đã sẵn sàng đón Tết.</p>}
 </section>;
}
