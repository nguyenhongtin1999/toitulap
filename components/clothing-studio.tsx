'use client';
import {useEffect,useRef,useState,type CSSProperties,type KeyboardEvent,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {Bookmark,CalendarPlus,Check,ChevronDown,ChevronRight,GalleryVertical,Images,LayoutDashboard,ListChecks,LockKeyhole,PersonStanding,Plus,Scaling,Shuffle,Sticker,Type,Undo2,UnlockKeyhole,WalletCards} from 'lucide-react';
import {CLOTHING_OCCASIONS,CLOTHING_SLOTS,type ClothingLook,type ClothingOccasion,type ClothingPiece,type ClothingSelection,type ClothingSlot,type ClothingWearer} from '../content/clothing-catalog';
import type {ClothingLayout,ClothingPlace} from '../lib/clothing-types';
import {clothingExtra,extraSpot,extraWidth} from '../lib/clothing-extras.mjs';
import {effectiveClothing} from '../lib/clothing-os.mjs';
import {isAoDai} from '../lib/clothing-kinds.mjs';
import {canTuck,dresserHint,usualTuck} from '../lib/clothing-dresser-kit.mjs';
import {CLOTHING_TONES,clampPlace,clothingPlace,garmentCut,swapClothingPiece} from '../lib/clothing-fit.mjs';
import {wearerSlot} from '../lib/clothing-wearer.mjs';
import {useCareWord} from './clothing-care-word';
import {DresserStage,DresserThumb} from './clothing-dresser';
import {ExtraPhoto,ExtraTray,type ExtraRow} from './clothing-extras';
import {GarmentPhoto,GarmentTile,OutfitFit} from './clothing-fit';
import {clothingChoices,type ClothingWardrobe} from './clothing-now';
import {CLOTHING_STICKERS,ClothingSticker,type ClothingStickerId} from './clothing-stickers';

type Laid=ClothingSlot|'sticker';
type Key=Laid|`pk-${string}`;
export type ClothingStudioTab=ClothingSlot|'extra'|'sticker';
type Tab=ClothingStudioTab;
const TABS:Tab[]=['top','bottom','layer','shoes','bag','extra','sticker'],tabTitle=(tab:Tab,who:ClothingWearer)=>tab==='sticker'?'Nhãn dán':tab==='extra'?'Phụ kiện':wearerSlot(tab,who) as string;
/** Phụ kiện đang đeo và chỗ dán của từng món (thiếu thì về chỗ ban đầu). */
export type ClothingMixExtras={list:string[];at:Record<string,ClothingPlace>};

const TONE_NAMES:Record<ClothingLayout['tone'],string>={grass:'Xanh lá',sun:'Vàng nắng',pink:'Hồng',sky:'Xanh trời',white:'Trắng'};
const ORDER:Laid[]=['bottom','shoes','top','layer','bag','sticker'];
const TILES=['sun','sky','pink','lime'] as const;
export const emptyClothingLayout=():ClothingLayout=>({tone:'grass',items:{}});
const weekday=(day:string)=>{const [y,m,d]=day.split('-').map(Number),date=new Date(y,m-1,d);return ['CN','Thứ 2','Thứ 3','Thứ 4','Thứ 5','Thứ 6','Thứ 7'][date.getDay()]+', '+d+'/'+m;};

/** Bề ngang của một món trên bảng, tính theo phần trăm bề ngang bảng. */
// Món liền thân dài hay ngắn đều cao ngang nhau trên bảng, để cổ áo không chui xuống dưới ô tên.
const boardWidth=(piece:ClothingPiece)=>{if(piece.image)return piece.slot==='shoes'||piece.slot==='bag'?26:36;const cut=garmentCut(piece);return cut?Math.max(20,Math.min(cut.cm*(piece.slot==='shoes'?.9:.665),piece.kind==='dress'?88/cut.ratio:99)):30;};

/** Một món trên bảng: chạm để chọn, kéo để dời, kéo góc (hoặc hai ngón) để xoay và phóng. */
function Placed({id,label,place,width,ratio,z,selected,children,onSelect,onPlace}:{id:Key;label:string;place:ClothingPlace;width:number;ratio:number;z:number;selected:boolean;children:ReactNode;onSelect:()=>void;onPlace:(place:ClothingPlace)=>void}){
 const [live,setLive]=useState<ClothingPlace|null>(null),box=useRef<HTMLDivElement>(null),points=useRef(new Map<number,{x:number;y:number}>()),from=useRef<{place:ClothingPlace;points:{x:number;y:number}[];turn:boolean}|null>(null),now=live||place;
 const rect=()=>box.current!.parentElement!.getBoundingClientRect();
 const begin=(event:ReactPointerEvent,turn:boolean)=>{if(!selected)return;event.preventDefault();event.stopPropagation();event.currentTarget.setPointerCapture(event.pointerId);points.current.set(event.pointerId,{x:event.clientX,y:event.clientY});from.current={place:now,points:[...points.current.values()],turn};};
 const move=(event:ReactPointerEvent)=>{
  const start=from.current;if(!start||!points.current.has(event.pointerId))return;
  points.current.set(event.pointerId,{x:event.clientX,y:event.clientY});
  const area=rect(),[x,y,s,r]=start.place,at=[...points.current.values()],angle=(a:{x:number;y:number},b:{x:number;y:number})=>Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI,gap=(a:{x:number;y:number},b:{x:number;y:number})=>Math.hypot(b.x-a.x,b.y-a.y)||1;
  if(start.turn){const center={x:area.left+x/1000*area.width,y:area.top+y/1000*area.height};setLive(clampPlace([x,y,s*gap(center,at[0])/gap(center,start.points[0]),r+angle(center,at[0])-angle(center,start.points[0])]) as ClothingPlace);return;}
  if(at.length>1&&start.points.length>1){const [a,b]=start.points,[c,d]=at;setLive(clampPlace([x+((c.x+d.x-a.x-b.x)/2)/area.width*1000,y+((c.y+d.y-a.y-b.y)/2)/area.height*1000,s*gap(c,d)/gap(a,b),r+angle(c,d)-angle(a,b)]) as ClothingPlace);return;}
  setLive(clampPlace([x+(at[0].x-start.points[0].x)/area.width*1000,y+(at[0].y-start.points[0].y)/area.height*1000,s,r]) as ClothingPlace);
 };
 const end=(event:ReactPointerEvent)=>{
  if(!points.current.delete(event.pointerId))return;
  if(points.current.size){from.current={place:now,points:[...points.current.values()],turn:false};return;}
  from.current=null;if(live){onPlace(live);setLive(null);}
 };
 const keys=(event:KeyboardEvent)=>{const [x,y,s,r]=place,step:Record<string,ClothingPlace>={ArrowLeft:[x-20,y,s,r],ArrowRight:[x+20,y,s,r],ArrowUp:[x,y-20,s,r],ArrowDown:[x,y+20,s,r],'+':[x,y,s+6,r],'=':[x,y,s+6,r],'-':[x,y,s-6,r],'[':[x,y,s,r-5],']':[x,y,s,r+5]},next=step[event.key];if(!next)return;event.preventDefault();onSelect();onPlace(clampPlace(next) as ClothingPlace);};
 const spot={left:now[0]/10+'%',top:now[1]/10+'%',width:width+'%',transform:'translate(-50%,-50%) rotate('+now[3]+'deg) scale('+now[2]/100+')'};
 return <><div ref={box} className="cl-placed" data-on={selected||undefined} data-key={id} style={{...spot,zIndex:live?19:z}}>
  <button type="button" className="cl-placed-body" aria-pressed={selected} aria-label={label+(selected?'. Đang chọn: kéo để dời, phím mũi tên để nhích.':'. Chạm để chọn.')} onClick={onSelect} onKeyDown={keys} onPointerDown={event=>begin(event,false)} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>{children}</button>
  </div>{selected&&<div className="cl-placed cl-placed-frame" style={{...spot,aspectRatio:String(1/ratio),'--keep':String(100/now[2])} as CSSProperties}><span className="cl-placed-turn" aria-hidden="true" onPointerDown={event=>begin(event,true)} onPointerMove={move} onPointerUp={end} onPointerCancel={end}><Scaling size={17} strokeWidth={2.4}/></span></div>}</>;
}

/** Hàng món để chọn; dùng chung cho bảng dán và cho phần thêm lớp ngoài, túi. */
function Tray({who,slot,selection,catalog,wardrobe,onlyOwned,onPick}:{who:ClothingWearer;slot:ClothingSlot;selection:ClothingSelection;catalog:ClothingPiece[];wardrobe:ClothingWardrobe;onlyOwned:boolean;onPick:(slot:ClothingSlot,id:string)=>void}){
 const careWord=useCareWord(),choices=clothingChoices(slot,catalog,wardrobe,'').filter(piece=>!onlyOwned||piece.kind==='none'||wardrobe[piece.id]==='ready'||piece.id===selection[slot]);
 const top=catalog.find(piece=>piece.id===selection.top);
 if(slot==='bottom'&&top?.kind==='dress')return <p className="cl-tray-note">{isAoDai(top)?'Áo dài đã kèm quần nên không cần chọn thêm.':'Bộ này đang mặc váy liền nên không cần phần dưới.'} Chọn một chiếc áo khác để ghép {who==='nam'?'quần':'quần hoặc chân váy'}.</p>;
 return <div className="cl-tray" role="group" aria-label={'Chọn '+tabTitle(slot,who).toLowerCase()}>{choices.map(piece=><button type="button" key={piece.id} aria-label={'Chọn '+piece.name.toLowerCase()} aria-pressed={selection[slot]===piece.id} onClick={()=>onPick(slot,piece.id)}><span>{piece.kind==='none'?<i aria-hidden="true">Không dùng</i>:<GarmentTile piece={piece}/>}</span>{wardrobe[piece.id]==='laundry'&&<small>{careWord(piece.id)}</small>}</button>)}{onlyOwned&&choices.filter(piece=>piece.kind!=='none').length<2&&<p className="cl-tray-note">Nhóm này chưa có món sẵn sàng nào khác trong tủ.</p>}</div>;
}

/** Một hàng để vuốt: món nằm giữa là món đang chọn. */
function SwipeRow({who,slot,tone,selection,catalog,wardrobe,onlyOwned,locked,still,onPick,onLock}:{who:ClothingWearer;slot:'top'|'bottom'|'shoes';tone:string;selection:ClothingSelection;catalog:ClothingPiece[];wardrobe:ClothingWardrobe;onlyOwned:boolean;locked:boolean;still:boolean;onPick:(slot:ClothingSlot,id:string)=>void;onLock:(slot:ClothingSlot)=>void}){
 const row=useRef<HTMLDivElement>(null),timer=useRef(0),moving=useRef(false),first=useRef(true),current=selection[slot];
 const items=catalog.filter(piece=>piece.slot===slot&&piece.kind!=='none'&&(!onlyOwned||wardrobe[piece.id]==='ready'||piece.id===current)),name=items.find(piece=>piece.id===current)?.name||'';
 useEffect(()=>{const box=row.current,child=box?.querySelector<HTMLElement>('[data-piece="'+current+'"]');if(!box||!child)return;const left=child.offsetLeft+child.offsetWidth/2-box.clientWidth/2;if(Math.abs(left-box.scrollLeft)<3)return;moving.current=true;box.scrollTo({left,behavior:first.current||still?'auto':'smooth'});first.current=false;window.clearTimeout(timer.current);timer.current=window.setTimeout(()=>{moving.current=false;},still?60:520);},[current,items.length,still]);
 useEffect(()=>()=>window.clearTimeout(timer.current),[]);
 const settle=()=>{if(moving.current)return;window.clearTimeout(timer.current);timer.current=window.setTimeout(()=>{const box=row.current;if(!box)return;const middle=box.scrollLeft+box.clientWidth/2,near=[...box.querySelectorAll<HTMLElement>('[data-piece]')].sort((a,b)=>Math.abs(a.offsetLeft+a.offsetWidth/2-middle)-Math.abs(b.offsetLeft+b.offsetWidth/2-middle))[0];if(near?.dataset.piece&&near.dataset.piece!==current)onPick(slot,near.dataset.piece);},140);};
 const worn=slot==='top'?items.find(piece=>piece.id===current):undefined,dress=worn?.kind==='dress',title=slot==='top'?dress?isAoDai(worn)?'Áo dài':'Váy liền':'Áo':wearerSlot(slot,who) as string;
 return <section className="cl-row" data-slot={slot} data-tone={tone} data-dress={dress||undefined}>
  <button type="button" className="cl-hold-button" aria-pressed={locked} aria-label={(locked?'Bỏ giữ ':'Giữ ')+name.toLowerCase()} onClick={()=>onLock(slot)}>{locked?<LockKeyhole size={17} strokeWidth={2.3}/>:<UnlockKeyhole size={17} strokeWidth={2.3}/>}{title}</button>
  <div className="cl-row-scroll" ref={row} data-locked={locked||undefined} onScroll={settle} role="group" aria-label={'Vuốt để đổi '+title.toLowerCase()}>{items.map(piece=><button type="button" key={piece.id} data-piece={piece.id} data-kind={piece.kind||undefined} aria-pressed={piece.id===current} aria-label={'Chọn '+piece.name.toLowerCase()} disabled={locked&&piece.id!==current} onClick={()=>{if(piece.id!==current)onPick(slot,piece.id);}}><GarmentPhoto piece={piece} eager={piece.id===current}/></button>)}</div>
 </section>;
}

const same=(a:ClothingSelection,b:ClothingSelection)=>CLOTHING_SLOTS.every(item=>a[item.id]===b[item.id]);
type Step={kind:'mix';before:ClothingSelection;after:ClothingSelection}|{kind:'place';before:ClothingLayout}|{kind:'extra';before:ClothingMixExtras};
/** Ba cách xem cùng một bản phối: người mẫu mặc, bảng dán hình, hàng để vuốt. */
export type ClothingStudioMode='figure'|'board'|'rows';
/** Tủ chưa đủ để mặc cho người mẫu: câu mời, và vài bộ mẫu thử được ngay. */
export type ClothingStudioStart={title:string;text:string;looks:ClothingLook[]};
export function ClothingStudio({who,mode,open,ideas,start,tuck,onTuck,onRoll,onTry,extras,extraRows,extraSay,onExtras,slot,selection,catalog,closet,wardrobe,locked,onlyOwned,still,name,occasion,day,note,layout,message,kept,full,onMode,onSlot,onPick,onLock,onShuffle,onRestore,onOwned,onName,onOccasion,onDay,onNote,onLayout,onKeep,onSaved,onPhoto,onCard}:{who:ClothingWearer;mode:ClothingStudioMode;/** Mở sẵn nhóm Phụ kiện, khi người dùng tới từ một phụ kiện. */open?:boolean;/** Những bộ ghép từ chính đồ trong tủ, bộ hợp nhất đứng đầu. */ideas:ClothingSelection[];start:ClothingStudioStart|null;/** null: để trang tự chọn nhét gấu áo vào cạp hay thả ngoài. */tuck:boolean|null;onTuck:(value:boolean)=>void;/** Mở Điểm danh tủ đồ. */onRoll:()=>void;onTry:(look:ClothingLook)=>void;extras:ClothingMixExtras;extraRows:ExtraRow[];/** Lời nhắc khi cách đeo chưa ổn. */extraSay:string;/** Trả về false khi đã đủ bốn món. */onExtras:(next:ClothingMixExtras|string)=>boolean;slot:ClothingSlot;selection:ClothingSelection;catalog:ClothingPiece[];closet:ClothingPiece[];wardrobe:ClothingWardrobe;locked:ClothingSlot[];onlyOwned:boolean;still:boolean;name:string;occasion:ClothingOccasion;day:string;note:string;layout:ClothingLayout;message:string;kept:boolean;full:boolean;
 onMode:(mode:ClothingStudioMode)=>void;onSlot:(slot:ClothingSlot)=>void;onPick:(slot:ClothingSlot,id:string)=>void;onLock:(slot:ClothingSlot)=>void;onShuffle:()=>ClothingSelection|null;onRestore:(before:ClothingSelection,after:ClothingSelection)=>boolean;onOwned:(value:boolean)=>void;onName:(value:string)=>void;onOccasion:(value:ClothingOccasion)=>void;onDay:(value:string)=>void;onNote:(value:string)=>void;onLayout:(layout:ClothingLayout)=>void;onKeep:()=>void;onSaved:()=>void;/** Ghép lại từ một tấm ảnh đã lưu. */onPhoto:()=>void;/** Làm thẻ outfit từ bản đang phối; chưa đủ áo, phần dưới và giày thì chưa có. */onCard?:()=>void}){
 const [tab,setTab]=useState<Tab>(open?'extra':slot),[picked,setPicked]=useState<Key|null>(open?null:slot),[steps,setSteps]=useState<Step[]>([]),title=useRef<HTMLInputElement>(null),[swap,setSwap]=useState<ClothingSlot|null>(null),[dressed,setDressed]=useState(false),careWord=useCareWord();
 const pieces=effectiveClothing(selection,catalog) as ClothingPiece[],dress=pieces.some(piece=>piece.kind==='dress'),layered=pieces.some(piece=>piece.slot==='layer'),ready=pieces.filter(piece=>wardrobe[piece.id]==='ready').length,wash=pieces.filter(piece=>wardrobe[piece.id]==='laundry').length;
 const sticker=CLOTHING_STICKERS.find(item=>item.id===layout.sticker),keys:Laid[]=[...pieces.map(piece=>piece.slot as Laid),...(sticker?['sticker' as const]:[])],saved=Object.keys(layout.items) as Laid[],stack=[...ORDER.filter(key=>!saved.includes(key)),...saved].filter(key=>keys.includes(key)),worn=extras.list.flatMap(id=>clothingExtra(id)||[]);
 const wear=(id:string)=>{const before=extras;if(!onExtras(id))return;push({kind:'extra',before});const on=!before.list.includes(id);setPicked(on?`pk-${id}`:null);},shift=(id:string,place:ClothingPlace)=>{push({kind:'extra',before:extras});onExtras({list:extras.list,at:{...extras.at,[id]:place}});};
 const push=(step:Step)=>setSteps(items=>[...items.slice(-19),step]);
 const pick=(target:ClothingSlot,id:string)=>{if(selection[target]===id)return;push({kind:'mix',before:{...selection},after:swapClothingPiece(selection,target,id,catalog) as ClothingSelection});setPicked(target);if(mode==='board')setTab(target);onSlot(target);onPick(target,id);};
 const shuffle=()=>{const before={...selection},after=onShuffle();if(after)push({kind:'mix',before,after});};
 const arrange=(key:Laid,place:ClothingPlace)=>{push({kind:'place',before:layout});const items={...layout.items};delete items[key];onLayout({...layout,items:{...items,[key]:place}});};
 const stamp=(id:string|undefined)=>{push({kind:'place',before:layout});const next:ClothingLayout={...layout,items:{...layout.items}};if(id)next.sticker=id;else{delete next.sticker;delete next.items.sticker;}onLayout(next);if(id)setPicked('sticker');};
 const undo=()=>{const last=steps.at(-1);if(!last)return;if(last.kind==='place'){onLayout(last.before);setSteps(items=>items.slice(0,-1));}else if(last.kind==='extra'){onExtras(last.before);setSteps(items=>items.slice(0,-1));}else setSteps(onRestore(last.before,last.after)?steps.slice(0,-1):[]);};
 // Những bộ vừa trộn qua, mới nhất đứng trước; chạm là lấy lại được.
 const recent=steps.flatMap(step=>step.kind==='mix'?[step.before]:[]).reverse().filter((item,index,all)=>!same(item,selection)&&all.findIndex(other=>same(other,item))===index).slice(0,6);
 const bringBack=(item:ClothingSelection)=>{const before={...selection};if(onRestore(item,selection))push({kind:'mix',before,after:{...item}});};
 const status=wash?wash+' món đang giặt':ready===pieces.length?'Cả '+pieces.length+' món đều sẵn sàng':ready?ready+' trên '+pieces.length+' món sẵn sàng':'Đang phối bằng đồ mẫu';
 const date=<label className="cl-button is-card cl-date"><CalendarPlus size={20} strokeWidth={2.1}/><span>{day?weekday(day):'Chọn ngày'}</span><input type="date" aria-label="Ngày dự định mặc" value={day} onClick={event=>{try{event.currentTarget.showPicker?.();}catch{/* máy tự mở bảng chọn ngày */}}} onChange={event=>onDay(event.target.value)}/></label>;
 const keep=<button type="button" className="cl-button is-sun" onClick={onKeep}>{kept?<Check size={20} strokeWidth={2.6}/>:<Bookmark size={20} strokeWidth={2.2}/>}{kept?'Đã lưu bộ này':mode==='board'?'Lưu bảng này':'Lưu bộ này'}</button>;
 const more=<details className="cl-fold"><summary><span>Dịp và ghi chú<small>{occasion}{note.trim()?', có ghi chú':''}</small></span><ChevronDown size={20} strokeWidth={2.1}/></summary><div><div className="cl-chips is-wrap" role="group" aria-label="Chọn dịp mặc">{CLOTHING_OCCASIONS.map(item=><button type="button" key={item.id} aria-pressed={occasion===item.id} onClick={()=>onOccasion(item.id)}>{item.id}</button>)}</div>{mode==='rows'&&<label>Tên bộ này<input maxLength={60} placeholder="Ví dụ: cà phê cuối tuần" value={name} onChange={event=>onName(event.target.value)}/></label>}<label>Ghi chú<textarea rows={3} maxLength={500} placeholder="Ví dụ: mang thêm áo mỏng" value={note} onChange={event=>onNote(event.target.value)}/></label><p>Ngày mặc chỉ lưu trong Mặc gì, không tự tạo sự kiện hay thông báo.</p></div></details>;
 const photo=<button type="button" className="cl-go" onClick={onPhoto}><Images size={20} strokeWidth={2.1}/><span>Ghép lại từ ảnh bạn thích<small>Tìm món giống nhất trong tủ của bạn</small></span><ChevronRight size={19} strokeWidth={2.1}/></button>,share=onCard&&<button type="button" className="cl-go" onClick={onCard}><WalletCards size={20} strokeWidth={2.1}/><span>Làm thẻ từ bộ này<small>Có tên từng món, lưu ảnh hoặc gửi bạn bè</small></span><ChevronRight size={19} strokeWidth={2.1}/></button>;
 const owned=<label className="cl-switch"><span>Chỉ lấy đồ sẵn sàng trong tủ<small>Bỏ qua món đang giặt và món mẫu chưa ghi</small></span><input type="checkbox" role="switch" checked={onlyOwned} onChange={event=>onOwned(event.target.checked)}/></label>;
 const label=<label className="cl-board-name"><input ref={title} aria-label="Tên bản phối" maxLength={60} size={Math.max(12,Math.min(20,name.length+1))} placeholder="Đặt tên bộ này" value={name} onChange={event=>onName(event.target.value)}/></label>,toFigure=<button type="button" className="cl-round" aria-label="Xem trên người mẫu" onClick={()=>onMode('figure')}><PersonStanding size={21} strokeWidth={2.2}/></button>;
 const mixBar=<div className="cl-bar"><button type="button" className="cl-button is-sun" onClick={shuffle}><Shuffle size={21} strokeWidth={2.3}/>Trộn bộ khác</button><button type="button" className="cl-round" aria-label="Quay lại một bước" disabled={!steps.length} onClick={undo}><Undo2 size={21} strokeWidth={2.2}/></button><button type="button" className="cl-round" aria-label={kept?'Đã lưu bộ này':'Lưu bộ này'} aria-pressed={kept} onClick={onKeep}><Bookmark size={21} strokeWidth={2.2} fill={kept?'currentColor':'none'}/></button></div>;
 if(mode==='figure'&&start)return <div className="cl-studio" data-mode="figure">
  <section className="cl-stage cl-board cl-dress-stage" data-tone={layout.tone} aria-label="Người mẫu chờ mặc đồ của bạn"><div className="cl-board-top">{label}<div className="cl-modes"><button type="button" className="cl-mode" onClick={()=>onMode('board')}><LayoutDashboard size={18} strokeWidth={2.2}/>Bảng dán</button></div></div>
   <DresserStage who={who} pieces={pieces} tuck={null} selection={selection} catalog={catalog} ghost/><div className="cl-dress-start"><h2>{start.title}</h2><p>{start.text}</p></div></section>
  <div className="cl-bar"><button type="button" className="cl-button is-sun" onClick={onRoll}><ListChecks size={21} strokeWidth={2.3}/>Điểm danh tủ đồ</button></div>
  <div className="cl-line"><h2>Hoặc thử đồ mẫu</h2><span>không cần có sẵn</span></div>
  <ul className="cl-dress-list">{start.looks.map((look,index)=>{const parts=effectiveClothing(look.selection,catalog) as ClothingPiece[],/* Hình nhỏ là món đứng đầu tên bộ. */first=parts.find(piece=>look.title.toLowerCase().startsWith(piece.name.toLowerCase().split(' ')[0]))||parts[0];return <li key={look.id}><div><span className="cl-tile" data-tone={TILES[index%4]}>{first&&<GarmentTile piece={first}/>}</span><p><strong>{look.title}</strong><small>{look.style}</small></p><button type="button" className="cl-pill" aria-label={'Mặc thử '+look.title.toLowerCase()} onClick={()=>onTry(look)}>Mặc thử</button></div></li>;})}</ul>
  {photo}
 </div>;
 if(mode==='figure'){
  const mine=pieces.filter(piece=>wardrobe[piece.id]||piece.id.startsWith('own-')).length,tuckable=canTuck(pieces,who) as boolean,inside=tuckable&&(tuck??(usualTuck(pieces,who) as boolean)),row=ideas.slice(0,3),thumbs=row.some(item=>same(item,selection))?row:[selection,...row.slice(0,2)],spare=(['layer','bag'] as const).filter(item=>!pieces.some(piece=>piece.slot===item));
  const where=(piece:ClothingPiece)=>wardrobe[piece.id]==='laundry'?careWord(piece.id).toLowerCase():piece.id.startsWith('own-')?'đồ của bạn':wardrobe[piece.id]?'có trong tủ':'đồ mẫu',tray=(target:ClothingSlot)=><Tray slot={target} {...{who,selection,catalog:closet,wardrobe,onlyOwned}} onPick={pick}/>,hint=dresserHint(pieces,who) as string;
  return <div className="cl-studio" data-mode="figure">
   <section className="cl-stage cl-board cl-dress-stage" data-tone={layout.tone} aria-label="Người mẫu mặc bản phối"><div className="cl-board-top">{label}<div className="cl-modes"><button type="button" className="cl-mode" onClick={()=>onMode('board')}><LayoutDashboard size={18} strokeWidth={2.2}/>Bảng dán</button></div></div>
    <DresserStage who={who} pieces={pieces} tuck={tuckable?inside:null} selection={selection} catalog={catalog} onReady={()=>setDressed(true)}>{thumbs.length>1&&<div className="cl-dress-ideas" role="group" aria-label="Bộ khác từ tủ của bạn">{thumbs.map(item=>{const parts=effectiveClothing(item,catalog) as ClothingPiece[];return <button type="button" key={CLOTHING_SLOTS.map(part=>item[part.id]).join('|')} aria-pressed={same(item,selection)} aria-label={parts.slice(0,2).map(piece=>piece.name).join(', ')} onClick={()=>{if(!same(item,selection))bringBack(item);}}><DresserThumb who={who} pieces={parts} tuck={null} wait={!dressed}/></button>;})}</div>}</DresserStage></section>
   <div className="cl-line"><h2>{mine===pieces.length?'Người mẫu mặc đồ của bạn':mine?'Người mẫu đang mặc':'Người mẫu mặc đồ mẫu'}</h2><span>{mine&&mine<pieces.length?mine+' trên '+pieces.length+' món của bạn':pieces.length+' món'}</span></div>
   <ul className="cl-dress-list">{pieces.map((piece,index)=><li key={piece.slot} data-open={swap===piece.slot||undefined}><div><span className="cl-tile" data-tone={TILES[index%4]}><GarmentTile piece={piece}/></span><p><strong>{piece.name}</strong><small><i style={{backgroundColor:piece.hex}} aria-hidden="true"/>{piece.color}, {where(piece)}</small></p><button type="button" className="cl-pill" aria-label={'Đổi '+piece.name.toLowerCase()} aria-expanded={swap===piece.slot} onClick={()=>setSwap(value=>value===piece.slot?null:piece.slot)}>{swap===piece.slot?'Xong':'Đổi'}</button></div>{swap===piece.slot&&tray(piece.slot)}</li>)}
    {spare.length>0&&<li className="cl-dress-more" data-open={swap&&spare.includes(swap as 'layer'|'bag')||undefined}><div>{spare.map(target=><button type="button" key={target} aria-expanded={swap===target} onClick={()=>setSwap(value=>value===target?null:target)}><Plus size={19} strokeWidth={2.4}/>{target==='layer'?'Áo khoác':'Túi'}</button>)}</div>{spare.map(target=>swap===target?<div key={target}>{tray(target)}</div>:null)}</li>}
   </ul>
   {tuckable&&<div className="cl-switches"><label className="cl-switch"><span>Sơ vin<small>{inside?'Gấu áo nhét vào cạp':'Gấu áo thả ngoài cạp'}</small></span><input type="checkbox" role="switch" checked={inside} onChange={event=>onTuck(event.target.checked)}/></label></div>}
   {hint&&<p className="cl-tray-note">{hint}</p>}
   {mixBar}
   {message&&<p className="cl-say-back" role="status">{message}</p>}
   {extras.list.length>0&&<p className="cl-tray-note">{extras.list.length} phụ kiện của bộ này xem ở Bảng dán.</p>}
   {photo}{share}{owned}<div className="cl-bar">{date}<button type="button" className="cl-button is-card" onClick={onSaved}>Xem đã lưu</button></div>{more}
  </div>;
 }
 if(mode==='rows')return <div className="cl-studio" data-mode="rows">
  <div className="cl-stage cl-rowstage"><div className="cl-modes">{toFigure}<button type="button" className="cl-mode" onClick={()=>onMode('board')}><Sticker size={18} strokeWidth={2.2}/>Dán hình</button></div>
   <SwipeRow slot="top" tone="sky" {...{who,selection,catalog:closet,wardrobe,onlyOwned,still}} locked={locked.includes('top')} onPick={pick} onLock={onLock}/>{!dress&&<SwipeRow slot="bottom" tone="sun" {...{who,selection,catalog:closet,wardrobe,onlyOwned,still}} locked={locked.includes('bottom')} onPick={pick} onLock={onLock}/>}<SwipeRow slot="shoes" tone="pink" {...{who,selection,catalog:closet,wardrobe,onlyOwned,still}} locked={locked.includes('shoes')} onPick={pick} onLock={onLock}/></div>
  <section className="cl-sheet"><h2>{name.trim()||pieces.filter(piece=>['top','bottom'].includes(piece.slot)).map(piece=>piece.name).join(', ').replace(/, (.)/,(_,letter)=>', '+letter.toLowerCase())}</h2><p className="cl-status"><i data-state={wash?'wash':ready===pieces.length?'ready':undefined}/>{status}</p>
   {mixBar}
   {message&&<p className="cl-say-back" role="status">{message}</p>}
   <div className="cl-line"><h2>Thêm lớp ngoài</h2></div><Tray slot="layer" {...{who,selection,catalog:closet,wardrobe,onlyOwned}} onPick={pick}/><div className="cl-line"><h2>Thêm túi</h2></div><Tray slot="bag" {...{who,selection,catalog:closet,wardrobe,onlyOwned}} onPick={pick}/><div className="cl-line"><h2>Thêm phụ kiện</h2></div><ExtraTray who={who} picked={extras.list} rows={extraRows} wardrobe={wardrobe} advice={extraSay} onToggle={wear}/>
   {recent.length>0&&<><div className="cl-line"><h2>Vừa trộn xong</h2></div><div className="cl-shelf is-dolls">{recent.map((item,index)=><button type="button" key={CLOTHING_SLOTS.map(part=>item[part.id]).join('|')} data-tone={TILES[(index+1)%4]} aria-label={'Lấy lại bộ '+(effectiveClothing(item,catalog) as ClothingPiece[]).slice(0,2).map(piece=>piece.name.toLowerCase()).join(', ')} onClick={()=>bringBack(item)}><OutfitFit selection={item} catalog={catalog} bag={false}/></button>)}</div></>}
   {photo}{share}{owned}<div className="cl-bar">{date}<button type="button" className="cl-button is-card" onClick={onSaved}>Xem đã lưu</button></div>{more}</section>
 </div>;
 return <div className="cl-studio" data-mode="board">
  <section className="cl-stage cl-board" data-tone={layout.tone} aria-label="Bảng dán hình">
   <div className="cl-board-top">{label}<div className="cl-modes">{toFigure}<button type="button" className="cl-mode" onClick={()=>onMode('rows')}><GalleryVertical size={18} strokeWidth={2.2}/>Vuốt hàng</button></div></div>
   <div className="cl-board-field" onPointerDown={event=>{if(event.target===event.currentTarget)setPicked(null);}}>{stack.map((key,index)=>{const piece=pieces.find(item=>item.slot===key),place=layout.items[key]||clothingPlace(key,dress,layered) as ClothingPlace;return <Placed key={key} id={key} label={piece?piece.name:'Nhãn dán '+sticker!.label} place={place} width={piece?boardWidth(piece):30} ratio={piece?garmentCut(piece)?.ratio||1:112/144} z={index+1} selected={picked===key} onSelect={()=>{setPicked(key);setTab(key);if(key!=='sticker')onSlot(key);}} onPlace={next=>arrange(key,next)}>{piece?<span className="cl-cutout"><GarmentPhoto piece={piece} eager/></span>:<ClothingSticker id={sticker!.id as ClothingStickerId}/>}</Placed>;})}{worn.map((extra,index)=>{const key=`pk-${extra.id}` as const;return <Placed key={key} id={key} label={extra.name} place={extras.at[extra.id]||extraSpot(extra) as ClothingPlace} width={extraWidth(extra)} ratio={extra.height/extra.width} z={stack.length+index+1} selected={picked===key} onSelect={()=>{setPicked(key);setTab('extra');}} onPlace={next=>shift(extra.id,next)}><span className="cl-cutout"><ExtraPhoto extra={extra} eager/></span></Placed>;})}</div>
   <div className="cl-board-tools"><div role="group" aria-label="Màu nền bảng">{(CLOTHING_TONES as ClothingLayout['tone'][]).map(tone=><button type="button" key={tone} data-tone={tone} aria-label={'Nền '+TONE_NAMES[tone].toLowerCase()} aria-pressed={layout.tone===tone} onClick={()=>{if(layout.tone===tone)return;push({kind:'place',before:layout});onLayout({...layout,tone});}}/>)}</div><button type="button" className="cl-round" aria-label="Đặt tên bộ này" onClick={()=>title.current?.focus()}><Type size={21} strokeWidth={2.3}/></button><button type="button" className="cl-round" aria-label="Quay lại một bước" disabled={!steps.length} onClick={undo}><Undo2 size={21} strokeWidth={2.2}/></button></div>
  </section>
  <div className="cl-line"><h2>Dán thêm từ tủ đồ</h2><button type="button" className="cl-pill" onClick={shuffle}><Shuffle size={18} strokeWidth={2.2}/>Trộn</button></div>
  <div className="cl-chips" role="group" aria-label="Nhóm món để dán">{TABS.map(item=><button type="button" key={item} aria-pressed={tab===item} onClick={()=>{setTab(item);if(item==='extra')setPicked(null);else if(item!=='sticker'){onSlot(item);setPicked(item);}}}>{item!=='sticker'&&item!=='extra'&&locked.includes(item)&&<LockKeyhole size={15} strokeWidth={2.4} aria-label="Đang giữ"/>}{tabTitle(item,who)}</button>)}</div>
  {tab==='sticker'?<div className="cl-tray is-stickers" role="group" aria-label="Chọn nhãn dán"><button type="button" aria-label="Không dùng nhãn dán" aria-pressed={!sticker} onClick={()=>stamp(undefined)}><span><i aria-hidden="true">Không dùng</i></span></button>{CLOTHING_STICKERS.map(item=><button type="button" key={item.id} aria-label={'Dán nhãn '+item.label} aria-pressed={layout.sticker===item.id} onClick={()=>stamp(item.id)}><span><ClothingSticker id={item.id}/></span></button>)}</div>:tab==='extra'?<ExtraTray who={who} picked={extras.list} rows={extraRows} wardrobe={wardrobe} advice={extraSay} onToggle={wear}/>:<Tray slot={tab} {...{who,selection,catalog:closet,wardrobe,onlyOwned}} onPick={pick}/>}
  {message&&<p className="cl-say-back" role="status">{message}</p>}
  <div className="cl-bar">{keep}{date}</div>{full&&<p className="cl-note">Album đã đầy. Bỏ bớt một bộ trong Đã lưu trước khi lưu thêm.</p>}
  <p className="cl-status is-line"><i data-state={wash?'wash':ready===pieces.length?'ready':undefined}/>{status}<button type="button" onClick={onSaved}>Xem đã lưu</button></p>
  {photo}{share}
  <section className="cl-switches">{tab!=='sticker'&&tab!=='extra'&&!(tab==='bottom'&&dress)&&<label className="cl-switch"><span>Giữ món này khi trộn<small>{catalog.find(piece=>piece.id===selection[tab])?.name}</small></span><input type="checkbox" role="switch" checked={locked.includes(tab)} onChange={()=>onLock(tab)}/></label>}{owned}</section>{more}
 </div>;
}
