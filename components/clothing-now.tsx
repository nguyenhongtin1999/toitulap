'use client';
import {useEffect,useRef,useState,type CSSProperties,type ReactNode} from 'react';
import {ArrowLeftRight,BookOpen,Bookmark,Briefcase,Camera,Check,ChevronRight,ClipboardCheck,Coffee,Columns2,GraduationCap,Heart,Palette,PartyPopper,Repeat2,Shuffle,SlidersHorizontal,TrainFront,TreePalm,Undo2,WashingMachine,type LucideIcon} from 'lucide-react';
import {CLOTHING_OCCASIONS,type ClothingLook,type ClothingOccasion,type ClothingPiece,type ClothingSelection,type ClothingSlot,type ClothingWearer} from '../content/clothing-catalog';
import {effectiveClothing} from '../lib/clothing-os.mjs';
import {sameClothingSelection} from '../lib/clothing-remix.mjs';
import {CLOTHING_WEAR,fitLayout,isVest,swapClothingPiece} from '../lib/clothing-fit.mjs';
import {wearerSwap} from '../lib/clothing-wearer.mjs';
import {GarmentPhoto,GarmentTile,OutfitFit,outfitTitle} from './clothing-fit';

export type ClothingWardrobe=Record<string,'ready'|'laundry'>;
const TONES=['sky','pink','lime'] as const;
const OCCASION_ICONS:Record<ClothingOccasion,LucideIcon>={'Đi học':GraduationCap,'Đi làm':Briefcase,'Đi chơi':TreePalm,'Hẹn gặp':Coffee,'Dự tiệc':PartyPopper,'Di chuyển':TrainFront};

/** Lựa chọn cho một phần: món sẵn sàng trong tủ đứng trước, món đang giặt đứng cuối. */
export function clothingChoices(slot:ClothingSlot,catalog:ClothingPiece[],wardrobe:ClothingWardrobe,current:string){
 const rank=(piece:ClothingPiece)=>piece.id===current?0:wardrobe[piece.id]==='ready'?1:wardrobe[piece.id]==='laundry'?4:piece.id.startsWith('own-')?2:3;
 return catalog.filter(piece=>piece.slot===slot&&(piece.kind!=='none'||slot==='layer'||slot==='bag')).sort((a,b)=>rank(a)-rank(b));
}
export type ClothingCorner='occasion'|'palette'|'looks'|'rewear'|'compare'|'care'|'prepare'|'guides';
const CORNERS:{id:ClothingCorner;title:string;note:string;Icon:LucideIcon;tone:string}[]=[
 {id:'palette',title:'Tông màu',note:'Ghép theo thang màu',Icon:Palette,tone:'sky'},
 {id:'looks',title:'Lookbook',note:'Quẹt để chọn gu',Icon:Heart,tone:'pink'},{id:'rewear',title:'Mặc lại',note:'Một món, nhiều bộ',Icon:Repeat2,tone:'lime'},
 {id:'compare',title:'So sánh',note:'Đặt hai bộ cạnh nhau',Icon:Columns2,tone:'peach'},{id:'care',title:'Chăm đồ',note:'Nhãn, giặt, ủi, cất',Icon:WashingMachine,tone:'mint'},
 {id:'prepare',title:'Chuẩn bị',note:'Một lượt trước cửa',Icon:ClipboardCheck,tone:'sun'},{id:'guides',title:'Cẩm nang',note:'Đọc một phút',Icon:BookOpen,tone:'lilac'}
];

type Props={who:ClothingWearer;look:ClothingLook;matched:number;more:boolean;occasion:ClothingOccasion;catalog:ClothingPiece[];closet:ClothingPiece[];wardrobe:ClothingWardrobe;pinned:boolean;suggestions:{look:ClothingLook;available:number;total:number}[];sentence:ReactNode;mixing:{name:string;selection:ClothingSelection;count:number}|null;tools:ReactNode;
 onOccasion:(occasion:ClothingOccasion)=>void;onNext:()=>void;onOpen:(look:ClothingLook)=>void;onPin:()=>void;onWear:(title:string,selection:ClothingSelection)=>void;onTune:(title:string,selection:ClothingSelection)=>void;onKeep:(title:string,selection:ClothingSelection)=>void;onMix:()=>void;onAdd:()=>void;onCorner:(corner:ClothingCorner)=>void;onWho:()=>void;isWorn:(selection:ClothingSelection)=>boolean};

export function ClothingNow({who,look,matched,more,occasion,catalog,closet,wardrobe,pinned,suggestions,sentence,mixing,tools,onOccasion,onNext,onOpen,onPin,onWear,onTune,onKeep,onMix,onAdd,onCorner,onWho,isWorn}:Props){
 // Phần đang đổi thử gắn với đúng bộ đang xem: sang bộ khác là tự về mặc định.
 const [work,setWork]=useState<{look:string;trial:ClothingSelection|null;open:ClothingSlot|null}>({look:'',trial:null,open:null}),live=work.look===look.id?work:{look:look.id,trial:null,open:(look.selection.bag==='bag-none'?'shoes':'bag') as ClothingSlot},{trial,open}=live;
 const setTrial=(next:ClothingSelection|null)=>setWork({...live,trial:next}),setOpen=(next:ClothingSlot|null)=>setWork({...live,open:next});
 const selection=trial||look.selection,changed=!!trial&&!sameClothingSelection(trial,look.selection),pieces=effectiveClothing(selection,catalog) as ClothingPiece[];
 const wear=changed?undefined:(CLOTHING_WEAR as Record<string,{src:string;width:number;height:number;spots:Partial<Record<ClothingSlot,number[]>>}>)[look.id];
 const fit=fitLayout(pieces,{bag:false}),bag=pieces.find(piece=>piece.slot==='bag'),worn=isWorn(selection);
 const spots:{slot:ClothingSlot;x:number;y:number}[]=wear?Object.entries(wear.spots).filter(([slot])=>pieces.some(piece=>piece.slot===slot)).map(([slot,[x,y]=[0,0]])=>({slot:slot as ClothingSlot,x,y})):fit.items.map(item=>{const vest=isVest(item.piece),inside=item.piece.slot==='top'&&fit.items.some(other=>other.piece.slot==='layer');return {slot:item.piece.slot,x:item.piece.slot==='layer'&&!vest?(item.x+item.w*.2)/fit.width:.5,y:(item.y+item.h*(inside?.12:item.piece.slot==='shoes'?.6:vest?.6:.5))/fit.height};});
 const choices=open?clothingChoices(open,closet,wardrobe,selection[open]):[],title=changed?'Bộ bạn vừa đổi':look.title,note=changed?pieces.map((piece,index)=>index?piece.name.replace(/^./,letter=>letter.toLowerCase()):piece.name).join(', ')+'.':look.note.split(' · ').map(part=>part.replaceAll(' ','\u00a0')).join(', ').replace(/^./,letter=>letter.toUpperCase())+'.';
 const spot=(slot:ClothingSlot,x:number,y:number)=><button type="button" key={slot} className="cl-spot" style={{left:x*100+'%',top:y*100+'%'}} aria-label={wearerSwap(slot,who)+': '+(pieces.find(piece=>piece.slot===slot)?.name||'')} aria-expanded={open===slot} aria-controls="cl-now-swap" onClick={()=>setOpen(open===slot?null:slot)}/>;
 const known=Object.keys(wardrobe).length>0,label=(entry:{look:ClothingLook;available:number;total:number})=>known&&entry.available?'Có sẵn '+entry.available+'/'+entry.total+' món':entry.look.style;
 // Buổi đang chọn luôn nằm trong tầm mắt, kể cả khi nó ở cuối hàng.
 const chips=useRef<HTMLDivElement>(null);
 useEffect(()=>{const box=chips.current,on=box?.querySelector<HTMLElement>('[aria-pressed="true"]');if(box&&on&&(on.offsetLeft+on.offsetWidth>box.scrollLeft+box.clientWidth-20||on.offsetLeft<box.scrollLeft))box.scrollLeft=on.offsetLeft-16;},[occasion]);
 const start=!known&&<section className="cl-start"><div aria-hidden="true">{['tee-white','trouser-navy','sneaker-white'].map(id=>{const piece=catalog.find(item=>item.id===id);return piece?<GarmentPhoto key={id} piece={piece}/>:null;})}</div><h2>Trong tủ chưa có món nào</h2><p>Chụp hoặc chọn ba món bạn hay mặc, trang sẽ phối từ đúng đồ của bạn.</p><button type="button" className="cl-button is-sun" onClick={onAdd}><Camera size={21} strokeWidth={2.1}/>Thêm món đầu tiên</button></section>;
 return <div className="cl-home">
  {sentence}
  {!matched&&<p className="cl-near" role="status">Chưa có bộ khớp cả câu. Đây là bộ gần nhất.</p>}
  <section className="cl-stage cl-now" data-tone="sun" data-figure={wear?'wear':'fit'} aria-label="Bộ gợi ý hôm nay">
   <div className="cl-now-copy" aria-live="polite"><h2 data-long={title.length>20?'2':title.length>14?'1':undefined}>{outfitTitle(title)}</h2><p>{note}</p>{changed&&<button type="button" className="cl-quiet" onClick={()=>setTrial(null)}><Undo2 size={17} strokeWidth={2.2}/>Về bộ gốc</button>}</div>
   <div className="cl-now-figure" style={{'--ratio':(fit.width/fit.height).toFixed(4)} as CSSProperties}><button type="button" className="cl-now-open" aria-label={'Xem bộ '+look.title} onClick={()=>onOpen(look)}>{wear?
    // eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh có sẵn trong app, trang này không cần bộ xử lý ảnh
    <img src={wear.src} alt={'Người mặc mẫu: '+look.alt} width={wear.width} height={wear.height} draggable={false} fetchPriority="high"/>:<OutfitFit selection={selection} catalog={catalog} bag={false} eager/>}</button>{spots.map(({slot,x,y})=>spot(slot,x,y))}{!wear&&bag&&<span className="cl-now-bag"><GarmentPhoto piece={bag}/>{spot('bag',.5,.68)}</span>}</div>
   <div className="cl-now-swap" id="cl-now-swap" data-for={open||undefined} hidden={!open}>{open&&<><h3>{wearerSwap(open,who)}</h3><div role="group" aria-label={wearerSwap(open,who)}>{choices.map((piece,index)=><button type="button" key={piece.id} aria-pressed={selection[open]===piece.id} onClick={()=>setTrial(swapClothingPiece(selection,open,piece.id,catalog) as ClothingSelection)}><span className="cl-tile" data-tone={(['sun','sky','pink','lime'] as const)[index%4]}>{piece.kind==='none'?<i aria-hidden="true">–</i>:<GarmentTile piece={piece}/>}</span><span>{piece.kind==='none'?'Không dùng':piece.name}{wardrobe[piece.id]==='laundry'&&<small>Đang giặt</small>}</span>{selection[open]===piece.id&&<Check size={18} strokeWidth={2.8} aria-hidden="true"/>}</button>)}</div></>}</div>
  </section>
  <div className="cl-bar"><button type="button" className="cl-button is-ink" data-done={worn||undefined} onClick={()=>onWear(changed?'':look.title,selection)}>{worn&&<Check size={19} strokeWidth={2.6}/>}{worn?'Hôm nay mặc bộ này':'Mặc bộ này'}</button>{changed?<button type="button" className="cl-round" aria-label="Chỉnh bộ này trong Phối đồ" onClick={()=>onTune('',selection)}><SlidersHorizontal size={21} strokeWidth={2.1}/></button>:<button type="button" className="cl-round" aria-label="Xem bộ khác" disabled={!more} onClick={onNext}><Shuffle size={21} strokeWidth={2.1}/></button>}{changed?<button type="button" className="cl-round" aria-label="Lưu bộ vừa đổi" onClick={()=>onKeep('',selection)}><Bookmark size={21} strokeWidth={2.1}/></button>:<button type="button" className="cl-round" aria-label={(pinned?'Bỏ ghim':'Ghim')+' outfit '+look.title} aria-pressed={pinned} onClick={onPin}><Bookmark size={21} strokeWidth={2.1} fill={pinned?'currentColor':'none'}/></button>}</div>
  {mixing&&<button type="button" className="cl-resume" onClick={onMix}><span className="cl-tile" data-tone="pink"><OutfitFit selection={mixing.selection} catalog={catalog} bag={false}/></span><span><strong>{outfitTitle(mixing.name)}</strong><small>Đang phối dở, {mixing.count} món</small></span><ChevronRight size={20} strokeWidth={2.1}/></button>}
  <div className="cl-line"><h2>Mặc cho buổi nào?</h2><div className="cl-tools">{tools}</div></div>
  <div className="cl-chips" ref={chips} role="group" aria-label="Chọn buổi">{CLOTHING_OCCASIONS.map(({id})=>{const Icon=OCCASION_ICONS[id];return <button type="button" key={id} aria-pressed={occasion===id} onClick={()=>onOccasion(id)}><Icon size={18} strokeWidth={2.1}/>{id}</button>;})}</div>
  {suggestions.length>0&&<><div className="cl-trio" data-count={suggestions.length}>{suggestions.map((entry,index)=><button type="button" key={entry.look.id} data-tone={TONES[index]} aria-label={'Xem outfit '+entry.look.title} onClick={()=>onOpen(entry.look)}><OutfitFit selection={entry.look.selection} catalog={catalog} bag={false} label={entry.look.alt}/><strong>{outfitTitle(entry.look.title)}</strong><small>{label(entry)}</small></button>)}</div>
  <button type="button" className="cl-go" onClick={()=>onCorner('occasion')}>{matched>1?'Xem cả '+matched+' bộ để ':'Xem thêm gợi ý để '}{occasion.toLowerCase()}<ChevronRight size={20} strokeWidth={2.1}/></button></>}
  {start}
  <div className="cl-line"><h2>Góc khác của trang</h2></div>
  <div className="cl-corners">{CORNERS.map(({id,title:name,note:hint,Icon,tone})=><button type="button" key={id} data-tone={tone} onClick={()=>onCorner(id)}><Icon size={22} strokeWidth={2}/><strong>{name}</strong><small>{hint}</small></button>)}<button type="button" data-tone="card" onClick={onWho}><ArrowLeftRight size={22} strokeWidth={2}/><strong>{who==='nam'?'Đang xem đồ nam':'Đang xem đồ nữ'}</strong><small>{who==='nam'?'Đổi sang đồ nữ':'Đổi sang đồ nam'}</small></button></div>
  <p className="cl-note">Hình ghép để hình dung cách phối, không phải ảnh sản phẩm hay thử đồ trên người bạn.</p>
 </div>;
}
