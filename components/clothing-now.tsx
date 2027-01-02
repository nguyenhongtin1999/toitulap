'use client';
import {Fragment,useEffect,useRef,useState,type CSSProperties,type ReactNode} from 'react';
import {ArrowLeftRight,BookOpen,Bookmark,CalendarDays,Check,ChevronRight,Heart,Palette,Shuffle,SlidersHorizontal,Undo2,WashingMachine,type LucideIcon} from 'lucide-react';
import type {ClothingExtra} from '../content/clothing-extras';
import type {ClothingEvent} from '../lib/clothing-events.mjs';
import {CLOTHING_EVENTS} from '../lib/clothing-events.mjs';
import {TET_EVENTS} from '../lib/clothing-tet.mjs';
import {CLOTHING_OCCASIONS,type ClothingOccasion,type ClothingPiece,type ClothingSelection,type ClothingSlot,type ClothingWearer} from '../content/clothing-catalog';
import type {ClothingBoard,ClothingOutfit,ClothingReason} from '../lib/clothing-types';
import {effectiveClothing} from '../lib/clothing-os.mjs';
import {sameClothingSelection} from '../lib/clothing-remix.mjs';
import {CLOTHING_WEAR,fitLayout,isVest,swapClothingPiece,toneGap} from '../lib/clothing-fit.mjs';
import {outfitName,outfitSource} from '../lib/clothing-match.mjs';
import {garmentCall} from '../lib/clothing-day.mjs';
import {wearerSwap} from '../lib/clothing-wearer.mjs';
import {useCareWord} from './clothing-care-word';
import {GarmentPhoto,GarmentTile,OutfitFit,outfitTitle} from './clothing-fit';
import type {ClothingDayNames} from './clothing-ask';
import {whenIcon} from './clothing-pick';
import type {ClothingIssue} from '../content/clothing-issues';
import {ClothingFix,ClothingWash,ClothingWhy} from './clothing-why';

export type ClothingWardrobe=Record<string,'ready'|'laundry'>;
const TONES=['sky','pink','lime'] as const;

/** Lựa chọn cho một phần: món sẵn sàng trong tủ đứng trước, món đang giặt đứng cuối. Có `fits` thì món hợp với phần còn lại của bộ đứng trước món kém hợp. */
export function clothingChoices(slot:ClothingSlot,catalog:ClothingPiece[],wardrobe:ClothingWardrobe,current:string,fits?:(piece:ClothingPiece)=>number){
 const rank=(piece:ClothingPiece)=>piece.id===current?0:wardrobe[piece.id]==='ready'?1:wardrobe[piece.id]==='laundry'?4:piece.id.startsWith('own-')?2:3;
 const rows=catalog.filter(piece=>piece.slot===slot&&(piece.kind!=='none'||slot==='layer'||slot==='bag')).map(piece=>({piece,rank:rank(piece),fit:fits?fits(piece):0}));
 return rows.sort((a,b)=>a.rank-b.rank||b.fit-a.fit).map(row=>row.piece);
}
export type ClothingCorner='palette'|'looks'|'care'|'guides';
const CORNERS:{id:ClothingCorner;title:string;note:string;Icon:LucideIcon;tone:string}[]=[
 {id:'looks',title:'Lookbook',note:'Quẹt để chọn gu',Icon:Heart,tone:'pink'},{id:'palette',title:'Tông màu',note:'Ghép theo màu',Icon:Palette,tone:'sky'},
 {id:'care',title:'Chăm đồ',note:'Giặt, ủi hay sửa',Icon:WashingMachine,tone:'mint'},{id:'guides',title:'Cẩm nang',note:'Làm theo từng hình',Icon:BookOpen,tone:'lilac'}
];
/** Bộ này ở đâu ra, đủ ngắn để nằm dưới hình nhỏ. */
export const outfitLabel=(outfit:ClothingOutfit)=>outfit.label||(outfit.mine?'Từ tủ của bạn':outfit.available?'Có '+outfit.available+' trên '+outfit.total+' món':'Bộ mẫu');
/** Nền của dịp; áo hay váy gần trùng màu nền thì đổi sang nền khác để bộ đồ vẫn nổi rõ. */
/** Hàng buổi trên trang chính: buổi quen, rồi những dịp cần để ý hơn. Từ 28 Chạp tới mùng 5 thì việc ngày Tết đứng đầu. */
const whens=(tet:boolean)=>[...(tet?[[...TET_EVENTS,...CLOTHING_EVENTS.filter(event=>event.id==='le-chua')]]:[]),CLOTHING_OCCASIONS.map(({id})=>({id:id as string,title:id as string,base:id})),CLOTHING_EVENTS.filter(event=>!tet||!['le-chua','tet'].includes(event.id))].map(group=>group.map(({id,title,base})=>({id,title,Icon:whenIcon(base,id)})));
const TONE_HEX:Record<string,string>={sky:'#bcd5ff',pink:'#ffbfd3',mint:'#b9e8d8',ash:'#d9dee8',peach:'#ffbf80',sun:'#ffd43a',lilac:'#ddd0ff'},TONE_SPARE:Record<string,string>={sky:'peach',pink:'lilac',mint:'sky',ash:'lilac',peach:'sun',sun:'sky',lilac:'mint'};
const eventTone=(event:ClothingEvent,pieces:ClothingPiece[])=>{const upper=pieces.find(piece=>piece.slot==='layer')||pieces.find(piece=>piece.slot==='top');return upper&&toneGap(upper.hex,TONE_HEX[event.tone])<8?TONE_SPARE[event.tone]:event.tone;};
/** Tên dài thì chữ nhỏ dần để vẫn gọn trong nửa bên trái của bộ lớn. */
export const titleSize=(title:string)=>{const parts=title.split(', '),half=parts.length>1?Math.max(...parts.map(part=>part.length)):0;return half>15?'4':half>12||title.length>30?'3':title.length>20||half>9?'2':title.length>14||half>7?'1':undefined;};

type Props={who:ClothingWearer;pick:ClothingOutfit;plan:ClothingBoard|null;names:ClothingDayNames;/** Đang xem một ngày sắp tới, không phải hôm nay. */ahead:boolean;/** Đang xem một ngày từ 28 Chạp tới mùng 5. */tet:boolean;event:ClothingEvent|null;total:number;matched:number;others:ClothingOutfit[];worn:boolean;saved:boolean;missing:string;occasion:ClothingOccasion;catalog:ClothingPiece[];closet:ClothingPiece[];wardrobe:ClothingWardrobe;/** Bìa “Lựa chọn”: người mẫu mặc đúng bộ bên dưới, kể cả lúc đang đổi thử món. */front:(wearing:ClothingSelection)=>ReactNode;tools:ReactNode;
 fix:{piece:ClothingPiece;other:ClothingPiece|null;rest:string}|null;tonight:{items:string[];checked:string[]}|null;/** Bộ của hôm nay, nhắc lại vào buổi tối: chưa ghi đã mặc, hoặc ghi rồi và còn món có thể cần giặt. */earlier:{board:ClothingBoard;wash:ClothingPiece[]|null}|null;mixing:{name:string;selection:ClothingSelection;count:number}|null;explain:(selection:ClothingSelection)=>ClothingReason[];/** Bộ này hợp buổi và trời tới đâu, để xếp món thay. */rate:(selection:ClothingSelection)=>number;/** Phụ kiện nên thêm cho bộ này; bộ đã chọn kèm phụ kiện thì là đúng những món đó. */extras:(selection:ClothingSelection,pick:ClothingOutfit|null)=>ClothingExtra[];
 /** Mã buổi hoặc mã dịp. */onOccasion:(when:string)=>void;onNext:()=>void;onPlan:()=>void;onOpen:(outfit:ClothingOutfit)=>void;onSave:()=>void;onWear:(title:string,selection:ClothingSelection)=>void;onWorn:(board:ClothingBoard)=>void;onWeek:()=>void;onSwap:(slot:ClothingSlot,id:string)=>void;onWash:(piece:ClothingPiece,wash:boolean)=>void;onTonight:(item:string)=>void;onClose:()=>void;onSkip:(board:ClothingBoard)=>void;
 onTune:(title:string,selection:ClothingSelection)=>void;onKeep:(title:string,selection:ClothingSelection)=>void;onMix:()=>void;onRoll:()=>void;onAll:()=>void;/** Số Lookbook của tuần này, cho ô Lookbook thấy có gì mới. */issue:ClothingIssue;onCorner:(corner:ClothingCorner)=>void;onWho:()=>void};

export function ClothingNow({who,pick,plan,names,ahead,tet,event,total,matched,others,worn,saved,missing,occasion,catalog,closet,wardrobe,front,tools,fix,tonight,earlier,mixing,explain,rate,extras,onOccasion,onNext,onPlan,onOpen,onSave,onWear,onWorn,onWeek,onSwap,onWash,onTonight,onClose,onSkip,onTune,onKeep,onMix,onRoll,onAll,issue,onCorner,onWho}:Props){
 const cover=[...issue.art[who]].sort((a,b)=>b[3]-a[3])[0][0],fresh=catalog.find(piece=>piece.id===cover),waiting=closet.filter(piece=>wardrobe[piece.id]==='laundry').length;
 // Phần đang đổi thử gắn với đúng bộ đang xem: sang bộ khác là tự về mặc định.
 const [work,setWork]=useState<{pick:string;trial:ClothingSelection|null;open:ClothingSlot|null;kept:boolean}>({pick:'',trial:null,open:null,kept:false}),live=work.pick===pick.key?work:{pick:pick.key,trial:null,open:null,kept:false},{trial,open,kept}=live;
 const setTrial=(next:ClothingSelection|null)=>setWork({...live,trial:next}),setOpen=(next:ClothingSlot|null)=>setWork({...live,open:next});
 const selection=trial||pick.selection,changed=!!trial&&!sameClothingSelection(trial,pick.selection),pieces=effectiveClothing(selection,catalog) as ClothingPiece[],planned=!!pick.board&&!changed;
 const known=changed?undefined:(CLOTHING_WEAR as Record<string,{src:string;width:number;height:number;spots:Partial<Record<ClothingSlot,number[]>>}>)[pick.look.id],wear=known&&sameClothingSelection(pick.look.selection,selection)?known:undefined;
 const fit=fitLayout(pieces,{bag:false}),bag=pieces.find(piece=>piece.slot==='bag');
 const spots:{slot:ClothingSlot;x:number;y:number}[]=wear?Object.entries(wear.spots).filter(([slot])=>pieces.some(piece=>piece.slot===slot)).map(([slot,[x,y]=[0,0]])=>({slot:slot as ClothingSlot,x,y})):fit.items.map(item=>{const vest=isVest(item.piece),inside=item.piece.slot==='top'&&fit.items.some(other=>other.piece.slot==='layer');return {slot:item.piece.slot,x:item.piece.slot==='layer'&&!vest?(item.x+item.w*.2)/fit.width:.5,y:(item.y+item.h*(inside?.12:item.piece.slot==='shoes'?.6:vest?.6:.5))/fit.height};});
 // Thứ tự tính theo bộ gốc nên danh sách đứng yên khi thử món này món kia.
 const careWord=useCareWord(),choices=open?clothingChoices(open,closet,wardrobe,pick.selection[open],piece=>rate(swapClothingPiece(pick.selection,open,piece.id,catalog) as ClothingSelection)):[],title=changed?outfitName(selection,catalog):pick.title;
 const note=planned?!worn&&pick.board?.week===1?'Bộ đã xếp sẵn cho '+names.low+'.':ahead?'Bạn đã chọn bộ này cho '+names.low+'.':worn?'Hôm nay bạn mặc bộ này.':'Bạn đã chọn bộ này cho hôm nay.':outfitSource(selection,catalog,wardrobe);
 const washing=(piece:ClothingPiece|undefined)=>!!piece&&planned&&wardrobe[piece.id]==='laundry';
 const spot=(slot:ClothingSlot,x:number,y:number)=>{const piece=pieces.find(item=>item.slot===slot),wet=washing(piece)&&!worn;return <button type="button" key={slot} className="cl-spot" data-wash={wet||undefined} style={{left:x*100+'%',top:y*100+'%'}} aria-label={wearerSwap(slot,who)+': '+(piece?.name||'')+(wet&&piece?', '+careWord(piece.id).toLowerCase():'')} aria-expanded={open===slot} aria-controls="cl-now-card" onClick={()=>setOpen(open===slot?null:slot)}>{wet&&<WashingMachine size={20} strokeWidth={2.2} aria-hidden="true"/>}</button>;};
 // Mặc xong mới hỏi chuyện giặt; món vừa đưa đi giặt vẫn ở lại trong thẻ để chạm lại được.
 const washable=planned&&worn?pieces.filter(piece=>['top','bottom','layer'].includes(piece.slot)&&wardrobe[piece.id]):[],reasons=changed?explain(selection):pick.reasons;
 const card=open?'swap':planned&&!worn&&fix&&!kept?'fix':washable.length?'wash':reasons.length?'why':null;
 const main=planned?ahead?{label:names.wear,done:true,act:onWeek}:{label:worn?'Đã mặc hôm nay':'Đã mặc bộ này',done:worn,act:()=>onWorn(pick.board!)}:{label:names.wear,done:false,act:()=>onWear(title,selection)};
 // Buổi đang chọn luôn nằm trong tầm mắt, kể cả khi nó ở cuối hàng.
 const chips=useRef<HTMLDivElement>(null);
 useEffect(()=>{const box=chips.current,on=box?.querySelector<HTMLElement>('[aria-pressed="true"]');if(box&&on&&(on.offsetLeft+on.offsetWidth>box.scrollLeft+box.clientWidth-20||on.offsetLeft<box.scrollLeft))box.scrollLeft=on.offsetLeft-16;},[occasion,event]);
 const empty=!Object.keys(wardrobe).length,start=(empty||missing)&&<section className="cl-start"><div aria-hidden="true">{['tee-white',who==='nu'?'skirt-charcoal':'trouser-navy','sneaker-white'].map(id=>{const piece=catalog.find(item=>item.id===id);return piece?<GarmentPhoto key={id} piece={piece}/>:null;})}</div><h2>{empty?'Trong tủ chưa có món nào':'Còn thiếu '+missing+' để thành một bộ'}</h2><p>{empty?'Chạm những món giống đồ của bạn, trang sẽ ghép bộ từ đúng tủ đó.':'Điểm danh thêm '+missing+', trang sẽ ghép từ đồ của bạn thay cho bộ mẫu.'}</p><button type="button" className="cl-button is-sun" onClick={onRoll}>Điểm danh tủ đồ</button></section>;
 return <div className="cl-home">
  {front(selection)}
  {!matched&&!planned&&<p className="cl-near" role="status">Chưa có bộ khớp hết các lựa chọn. Đây là bộ gần nhất.</p>}
  <section className="cl-stage cl-now" data-tone={event?eventTone(event,pieces):ahead?'lilac':'sun'} data-figure={wear?'wear':'fit'} aria-label={'Bộ gợi ý '+names.low}>
   <div className="cl-now-copy" aria-live="polite"><h2 data-long={titleSize(title)}>{outfitTitle(title)}</h2><p>{note}</p>{changed?<button type="button" className="cl-quiet" onClick={()=>setTrial(null)}><Undo2 size={17} strokeWidth={2.2}/>Về bộ gốc</button>:plan&&!pick.board&&<button type="button" className="cl-quiet" onClick={onPlan}><Undo2 size={17} strokeWidth={2.2}/>Về bộ đã chọn</button>}</div>
   <div className="cl-now-figure" style={{'--ratio':(fit.width/fit.height).toFixed(4)} as CSSProperties}><button type="button" className="cl-now-open" aria-label={'Xem bộ '+pick.title} onClick={()=>onOpen(pick)}>{wear?
    // eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh có sẵn trong app, trang này không cần bộ xử lý ảnh
    <img src={wear.src} alt={'Người mặc mẫu: '+pick.look.alt} width={wear.width} height={wear.height} draggable={false} fetchPriority="high"/>:<OutfitFit selection={selection} catalog={catalog} bag={false} eager/>}</button>{spots.map(({slot,x,y})=>spot(slot,x,y))}{!wear&&bag&&<span className="cl-now-bag"><GarmentPhoto piece={bag}/>{spot('bag',.5,.68)}</span>}</div>
   <div className="cl-now-swap" id="cl-now-card" data-card={card||undefined} data-for={open||undefined} hidden={!card}>{card==='swap'&&open?<><h3>{wearerSwap(open,who)}</h3><div role="group" aria-label={wearerSwap(open,who)}>{choices.map((piece,index)=><button type="button" key={piece.id} aria-pressed={selection[open]===piece.id} onClick={()=>setTrial(swapClothingPiece(selection,open,piece.id,catalog) as ClothingSelection)}><span className="cl-tile" data-tone={(['sun','sky','pink','lime'] as const)[index%4]}>{piece.kind==='none'?<i aria-hidden="true">–</i>:<GarmentTile piece={piece}/>}</span><span>{piece.kind==='none'?'Không dùng':piece.name}{wardrobe[piece.id]==='laundry'&&<small>{careWord(piece.id)}</small>}</span>{selection[open]===piece.id&&<Check size={18} strokeWidth={2.8} aria-hidden="true"/>}</button>)}</div></>
    :card==='fix'&&fix?<ClothingFix {...fix} onSwap={()=>fix.other&&onSwap(fix.piece.slot,fix.other.id)} onKeep={()=>setWork({...live,kept:true})}/>:card==='wash'?<ClothingWash pieces={washable} wardrobe={wardrobe} onWash={onWash}/>:card==='why'?<ClothingWhy reasons={reasons} occasion={occasion} event={event} changed={changed} extras={extras(selection,changed?null:pick)} worn={planned&&!!pick.board?.extras?.length}/>:null}</div>
  </section>
  <div className="cl-bar"><button type="button" className="cl-button is-ink" data-done={main.done||undefined} onClick={main.act}>{main.done&&<Check size={19} strokeWidth={2.6}/>}{main.label}</button>{changed?<button type="button" className="cl-round" aria-label="Chỉnh bộ này trong Phối đồ" onClick={()=>onTune(title,selection)}><SlidersHorizontal size={21} strokeWidth={2.1}/></button>:<button type="button" className="cl-round" aria-label="Xem bộ khác" disabled={total<2} onClick={onNext}><Shuffle size={21} strokeWidth={2.1}/></button>}{changed?<button type="button" className="cl-round" aria-label="Lưu bộ vừa đổi" onClick={()=>onKeep(title,selection)}><Bookmark size={21} strokeWidth={2.1}/></button>:planned?<button type="button" className="cl-round" aria-label="Xem bảy ngày tới" onClick={onWeek}><CalendarDays size={21} strokeWidth={2.1}/></button>:<button type="button" className="cl-round" aria-label={(saved?'Bỏ lưu':'Lưu')+' bộ '+pick.title} aria-pressed={saved} onClick={onSave}><Bookmark size={21} strokeWidth={2.1} fill={saved?'currentColor':'none'}/></button>}</div>
  {tonight&&planned&&<><div className="cl-line"><h2>Để sẵn tối nay</h2></div><section className="cl-checks">{tonight.items.map(item=><label key={item}><input type="checkbox" checked={tonight.checked.includes(item)} onChange={()=>onTonight(item)}/><span>{item}</span></label>)}</section></>}
  {earlier&&<section className="cl-after" aria-label="Bộ hôm nay"><span className="cl-tile" data-tone="sun"><OutfitFit selection={earlier.board.selection} catalog={catalog} bag={false}/></span>{earlier.wash?<div><strong>Hôm nay món nào cần giặt?</strong><div role="group" aria-label="Món cần giặt sau khi mặc">{earlier.wash.map(piece=>{const wash=wardrobe[piece.id]==='laundry';return <button type="button" key={piece.id} className="cl-pill" aria-pressed={wash} onClick={()=>onWash(piece,!wash)}>{wash?<Check size={17} strokeWidth={2.5}/>:<WashingMachine size={17} strokeWidth={2.1}/>}{garmentCall(piece) as string}</button>;})}<button type="button" className="cl-pill is-plain" onClick={onClose}>Xong</button></div></div>
   :<div><strong>Hôm nay bạn mặc bộ này?</strong><small>{outfitTitle(earlier.board.name)}</small><div><button type="button" className="cl-pill" aria-label={'Đã mặc '+earlier.board.name+' hôm nay'} onClick={()=>onWorn(earlier.board)}><Check size={17} strokeWidth={2.5}/>Đã mặc</button><button type="button" className="cl-pill is-plain" aria-label={'Hôm nay không mặc '+earlier.board.name} onClick={()=>onSkip(earlier.board)}>Không mặc</button></div></div>}</section>}
  {start}
  {mixing&&<button type="button" className="cl-resume" onClick={onMix}><span className="cl-tile" data-tone="pink"><OutfitFit selection={mixing.selection} catalog={catalog} bag={false}/></span><span><strong>{outfitTitle(mixing.name)}</strong><small>Đang phối dở, {mixing.count} món</small></span><ChevronRight size={20} strokeWidth={2.1}/></button>}
  <div className="cl-line"><h2>Mặc cho buổi nào?</h2><div className="cl-tools">{tools}</div></div>
  <div className="cl-chips" ref={chips} role="group" aria-label="Chọn buổi">{whens(tet).map((group,at)=><Fragment key={at}>{at>0&&<span className="cl-chips-split" aria-hidden="true"/>}{group.map(({id,title,Icon})=><button type="button" key={id} aria-pressed={(event?.id||occasion)===id} onClick={()=>onOccasion(id)}><Icon size={18} strokeWidth={2.1}/>{title}</button>)}</Fragment>)}</div>
  {others.length>0&&<><div className="cl-trio" data-count={others.length}>{others.map((entry,index)=><button type="button" key={entry.key} data-tone={TONES[index]} aria-label={'Xem outfit '+entry.title} onClick={()=>onOpen(entry)}><OutfitFit selection={entry.selection} catalog={catalog} bag={false} label={entry.look.alt}/><strong>{outfitTitle(entry.title)}</strong><small>{outfitLabel(entry)}</small></button>)}</div>
  <button type="button" className="cl-go" onClick={onAll}>{matched>1?'Xem cả '+matched+' bộ để ':'Xem thêm gợi ý để '}{event?.go||occasion.toLowerCase()}<ChevronRight size={20} strokeWidth={2.1}/></button></>}
  <div className="cl-line"><h2>Góc khác của trang</h2></div>
  <div className="cl-corners">{CORNERS.map(({id,title:name,note:hint,Icon,tone})=><button type="button" key={id} data-tone={tone} onClick={()=>onCorner(id)}>{id==='looks'&&fresh?<span className="cl-corner-art" aria-hidden="true"><GarmentPhoto piece={fresh}/></span>:<Icon size={22} strokeWidth={2}/>}<strong>{name}</strong><small>{id==='looks'?'Tuần này: '+issue.short:id==='care'&&waiting?waiting+' món đang chờ':hint}</small></button>)}</div>
  <button type="button" className="cl-side" onClick={onWho}><ArrowLeftRight size={18} strokeWidth={2.1}/><span>{who==='nam'?'Đang xem đồ nam':'Đang xem đồ nữ'}</span><b>{who==='nam'?'Đổi sang đồ nữ':'Đổi sang đồ nam'}</b></button>
  <p className="cl-note">Hình ghép để hình dung cách phối, không phải ảnh sản phẩm hay thử đồ trên người bạn. Dự báo thời tiết: <a href="https://open-meteo.com/en/terms" target="_blank" rel="noopener noreferrer">Open-Meteo</a>.</p>
 </div>;
}
