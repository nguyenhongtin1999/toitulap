'use client';
import {useState,type CSSProperties} from 'react';
import {ArrowRight,ArrowUpRight,Blend,BookOpen,Bookmark,Briefcase,CalendarDays,Check,ChevronDown,ChevronLeft,ChevronRight,ClipboardCheck,Flame,Layers,Luggage,MessagesSquare,Palette,Repeat2,RotateCcw,Shirt,SlidersHorizontal,WashingMachine,LifeBuoy,type LucideIcon} from 'lucide-react';
import {CLOTHING_SLOTS,CLOTHING_SOURCES,type ClothingWearer,type ClothingGuide,type ClothingLook,type ClothingPiece,type ClothingSelection,type ClothingSlot} from '../content/clothing-catalog';
import type {ClothingBoard} from '../lib/clothing-types';
import type {EditorialGuidePresentation} from '../lib/editorial-presentation';
import type {ClothingEvent} from '../lib/clothing-events.mjs';
import {extrasAdvice,placeExtras,suggestExtras,toggleExtra} from '../lib/clothing-extras.mjs';
import {effectiveClothing} from '../lib/clothing-os.mjs';
import {hairFor} from '../lib/clothing-hair.mjs';
import {posesFor} from '../lib/clothing-poses.mjs';
import {compareClothingLooks,findClothingRewear} from '../lib/clothing-discovery.mjs';
import {clothingRewearChoice} from '../lib/clothing-style-lab.mjs';
import {CLOTHING_WEAR,clothingLookTone,fitLayout} from '../lib/clothing-fit.mjs';
import {wearerSlot} from '../lib/clothing-wearer.mjs';
import {useCareWord} from './clothing-care-word';
import {ExtraRows,SideExtras} from './clothing-extras';
import {GarmentTile,OutfitFit,outfitTitle} from './clothing-fit';
import {GuideEditorialPicture} from './guide-editorial-picture';
import {ClothingHowtoBody,ClothingHowtoFacts,ClothingHowtoSources,guideHowto} from './clothing-howto';
import {CmsGuideContent,CmsGuideUnavailable} from './cms-guide-content';
import {HairRail} from './clothing-hair-rail';
import {PoseRail} from './clothing-pose-rail';
import {ShareTiles} from './clothing-share';
import {useWorn,WornPicture,WornSwitch} from './clothing-worn';
import {wornFigure} from '../content/clothing-worn';
import {titleSize,type ClothingWardrobe} from './clothing-now';

const TILES=['sun','sky','pink','lime','lilac'] as const;
const CARDS=['sky','pink','lime','lilac','peach','mint'] as const;
const stateText=(state:string|undefined,waiting='Đang giặt')=>state==='ready'?'Sẵn sàng':state==='laundry'?waiting:'Chưa ghi trong tủ';
const stateDot=(state:string|undefined)=>state==='ready'?'ready':state==='laundry'?'wash':undefined;
const dateText=(day:string)=>{const [y,m,d]=day.split('-').map(Number);return ['CN','Thứ 2','Thứ 3','Thứ 4','Thứ 5','Thứ 6','Thứ 7'][new Date(y,m-1,d).getDay()]+', '+d+'/'+m;};
export const ClothingBack=({onBack}:{onBack:()=>void})=><button type="button" className="cl-round cl-back" aria-label="Quay lại" onClick={onBack}><ChevronLeft size={23} strokeWidth={2.2}/></button>;

/** Một bộ mẫu xem kỹ: người mặc hoặc bộ ghép ở trên, từng món và việc làm được với món đó ở dưới. */
export function ClothingLookPage({look,catalog,wardrobe,onlyOwned,pinned,worn,occasion,event=null,sky=null,trend='',formulas=[],wearLabel='Mặc bộ này',wearing,onWearing,onTrend,onFormula,onBack,onPin,onAsk,onPose,onHair,onCard,onPrompt,onWear,onUse,onHold,onCare,onPiece}:{look:ClothingLook;catalog:ClothingPiece[];wardrobe:ClothingWardrobe;onlyOwned:boolean;pinned:boolean;worn:boolean;/** Buổi, dịp và trời của ngày đang xem, để gợi ý phụ kiện. */occasion:string;event?:ClothingEvent|null;sky?:{t:number|null;rain?:boolean}|null;/** Tên trang của gu này, khi gu có trang riêng. */trend?:string;onTrend?:()=>void;/** Công thức phối mà bộ này đang theo. */formulas?:{id:string;title:string;short:string}[];onFormula?:(id:string)=>void;/** Chữ trên nút mặc, đúng với ngày đang xem. */wearLabel?:string;onBack:()=>void;onPin:()=>void;/** Đặt bộ này cạnh một bộ khác rồi hỏi bạn bè. */onAsk:(extras:string[])=>void;/** Mở một dáng chụp, kèm cả dải dáng của bộ để xem tiếp. */onPose:(ids:string[],id:string)=>void;/** Mở một kiểu tóc, kèm cả dải tóc của bộ. */onHair:(ids:string[],id:string)=>void;/** Làm thẻ để gửi bạn bè. */onCard:(extras:string[])=>void;/** Ghép câu lệnh để chép sang công cụ tạo ảnh. */onPrompt:(extras:string[])=>void;/** Phụ kiện đã chọn từ lần mở này, khi vừa lùi về từ một trang con. */wearing?:string[];onWearing?:(extras:string[])=>void;/** Kèm những phụ kiện đang đeo. */onWear:(extras:string[])=>void;onUse:(extras:string[])=>void;onHold:(piece:ClothingPiece,onUnavailable:(message:string)=>void)=>void;onCare:(piece:ClothingPiece)=>void;onPiece:(piece:ClothingPiece)=>void}){
 const careWord=useCareWord(),pieces=effectiveClothing(look.selection,catalog) as ClothingPiece[],[at,setAt]=useState(pieces[0]?.id||''),[message,setMessage]=useState(''),piece=pieces.find(item=>item.id===at)||pieces[0],state=piece?wardrobe[piece.id]:undefined,canHold=!onlyOwned||state==='ready',ready=pieces.filter(item=>wardrobe[item.id]==='ready').length;
 const wear=(CLOTHING_WEAR as Record<string,{src:string;width:number;height:number;spots:Partial<Record<ClothingSlot,number[]>>}>)[look.id],fit=fitLayout(pieces),choose=(id:string)=>{setAt(id);setMessage('');};
 // Bộ nào có người mẫu mặc thử thì xem được hai kiểu; ảnh người mặc thật (wear) thì giữ nguyên như trước.
 const figure=wear?null:wornFigure(look.id),model=useWorn(figure);
 // Phụ kiện: bộ mẫu có sẵn vài món, bộ khác thì để trống và chỉ gợi ý. Bỏ chọn món nào thì món đó vẫn nằm lại trong danh sách.
 const [extras,setExtras]=useState<string[]>(wearing||look.extras||[]),[seen]=useState(()=>new Set<string>([...(look.extras||[]),...(wearing||[])])),{side}=placeExtras(extras,pieces,fit),rows=suggestExtras({selection:look.selection,catalog,occasion,event,sky,who:look.who,style:look.style,wardrobe,picked:extras,limit:extras.length>2?4:Math.min(4,extras.length+3)}),dropped=[...seen].filter(id=>!rows.some(row=>row.extra.id===id)),again=dropped.length?suggestExtras({selection:look.selection,catalog,occasion,event,sky,who:look.who,style:look.style,wardrobe,picked:dropped,limit:dropped.length}).map(row=>({...row,picked:false})):[],advice=extrasAdvice(extras,{selection:look.selection,catalog,occasion,event,sky});
 const changed=extras.length!==(look.extras||[]).length||extras.some(id=>!(look.extras||[]).includes(id));
 const poses=posesFor({pieces,who:look.who,extras,event}),hairs=hairFor({pieces,who:look.who,extras,event,style:look.style,branch:look.branch||''});
 const flip=(id:string)=>{const next=toggleExtra(extras,id);if(next.ok){seen.add(id);setExtras(next.list);onWearing?.(next.list);}else setMessage('Đủ bốn phụ kiện rồi, tháo bớt một món trước nhé.');};
 return <section className="cl-look">
  <div className="cl-stage cl-look-stage" data-tone={clothingLookTone(look.id)} data-figure={wear?'wear':model.shown?'worn':'fit'} data-worn={figure?'':undefined}>
   {!wear&&!model.shown&&<SideExtras extras={side} eager/>}
   <div className="cl-look-top"><ClothingBack onBack={onBack}/><button type="button" className="cl-round" aria-label="Hỏi bạn bè nên mặc bộ nào" onClick={()=>onAsk(extras)}><MessagesSquare size={21} strokeWidth={2.1}/></button><button type="button" className="cl-round" aria-label={pinned?'Bỏ lưu bộ này':'Lưu bộ này'} aria-pressed={pinned} onClick={onPin}><Bookmark size={21} strokeWidth={2.1} fill={pinned?'currentColor':'none'}/></button></div>
   <div className="cl-look-copy"><h2 tabIndex={-1} data-page-title data-long={titleSize(look.title)}>{outfitTitle(look.title)}</h2><p>{outfitTitle(look.note.replaceAll(' · ',', '))}</p></div>
   <div className="cl-look-figure" style={{'--ratio':(fit.width/fit.height).toFixed(4)} as CSSProperties}>{wear?<>
    {/* eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh có sẵn trong app, trang này không cần bộ xử lý ảnh */}
    <img src={wear.src} alt={'Người mặc mẫu: '+look.alt} width={wear.width} height={wear.height} draggable={false}/>{Object.entries(wear.spots).map(([slot,spot])=>{const part=pieces.find(item=>item.slot===slot);return part&&spot?<button type="button" key={slot} className="cl-spot" style={{left:spot[0]*100+'%',top:spot[1]*100+'%'}} aria-label={'Xem món '+part.name} aria-pressed={part.id===piece?.id} onClick={()=>choose(part.id)}/>:null;})}</>:!model.shown&&<OutfitFit selection={look.selection} catalog={catalog} label={look.alt} extras={extras} eager/>}</div>
   {figure&&<>{model.asked&&<WornPicture figure={figure} worn={model} label={'Người mẫu mặc bộ '+look.title}/>}<WornSwitch figure={figure} worn={model}/></>}
  </div>
  {model.missed&&<p className="cl-note" role="status">Chưa tải được người mẫu. Kiểm tra mạng rồi thử lại.</p>}
  <div className="cl-bar"><button type="button" className="cl-button is-ink" data-done={worn||undefined} onClick={()=>onWear(extras)}>{worn&&<Check size={19} strokeWidth={2.6}/>}{worn&&wearLabel==='Mặc bộ này'?'Hôm nay mặc bộ này':wearLabel}</button><button type="button" className="cl-button is-card" aria-label="Phối từ bộ này" onClick={()=>onUse(extras)}><SlidersHorizontal size={20} strokeWidth={2.1}/>Phối lại</button></div>
  <PoseRail title="Chụp bộ này" count={poses.length+' dáng'} poses={poses} onOpen={id=>onPose(poses.map(item=>item.pose.id),id)}/>
  <HairRail title="Tóc hợp bộ này" count={hairs.length+' kiểu'} hairs={hairs} onOpen={id=>onHair(hairs.map(item=>item.hair.id),id)}/>
  <div className="cl-line"><h2>Bộ này có {pieces.length} món</h2>{ready>0&&<span>Có sẵn {ready}/{pieces.length}</span>}</div>
  <div className="cl-pairs is-pick" data-count={pieces.length} role="group" aria-label="Chọn một món trong bộ">{pieces.map((item,index)=><button type="button" key={item.id} aria-pressed={item.id===piece?.id} aria-label={item.name+', '+stateText(wardrobe[item.id],careWord(item.id)).toLowerCase()} onClick={()=>choose(item.id)}><span className="cl-tile" data-tone={TILES[index]}><GarmentTile piece={item}/></span></button>)}</div>
  {piece&&<section className="cl-piece" aria-live="polite"><h3>{piece.name}</h3><p className="cl-status"><i data-state={stateDot(state)}/>{stateText(state,careWord(piece.id))}<span>{piece.color}</span></p><div className="cl-bar"><button type="button" className="cl-button is-sun" disabled={!canHold} onClick={()=>onHold(piece,setMessage)}><Repeat2 size={20} strokeWidth={2.2}/>Giữ món, tự phối</button>{state==='laundry'?<button type="button" className="cl-button is-soft" onClick={()=>onCare(piece)}><WashingMachine size={20} strokeWidth={2.1}/>Chăm món</button>:<button type="button" className="cl-button is-soft" onClick={()=>onPiece(piece)}>{state?'Xem trong tủ':'Tôi có món này'}</button>}</div>{!canHold&&<p className="cl-piece-note">Đang bật chỉ lấy đồ sẵn sàng trong tủ, nên chưa giữ được món này.</p>}{message&&<p className="cl-say-back" role="status">{message}</p>}</section>}
  {rows.length+again.length>0&&<><div className="cl-line"><h2>Thêm phụ kiện</h2>{extras.length>0&&<span>Đang đeo {extras.length} món</span>}</div><ExtraRows rows={[...rows,...again].slice(0,5)} onToggle={flip}/>{advice&&<p className="cl-note" role="status">{advice}</p>}{model.shown&&changed&&<p className="cl-note">Người mẫu đeo sẵn phụ kiện của bộ này. Thêm hay bớt món nào thì xem ở hình Phẳng.</p>}</>}
  {poses.length>0&&hairs.length>0&&<ShareTiles onCard={()=>onCard(extras)} onPrompt={()=>onPrompt(extras)}/>}
  {onTrend&&trend&&<button type="button" className="cl-go cl-look-formula" onClick={onTrend}><Flame size={20} strokeWidth={2.1}/><span>Bộ này theo gu {trend}<small>Xem vì sao và bắt đầu từ đâu</small></span><ChevronRight size={19} strokeWidth={2.1}/></button>}
  {onFormula&&formulas[0]&&<button type="button" className="cl-go cl-look-formula" onClick={()=>onFormula(formulas[0].id)}><Blend size={20} strokeWidth={2.1}/><span>Đang theo công thức {formulas[0].title.replace(/^./,letter=>letter.toLowerCase())}<small>{formulas[0].short}</small></span><ChevronRight size={19} strokeWidth={2.1}/></button>}
  <div className="cl-line"><h2>Để bộ đồ hợp buổi đi</h2></div>
  <ul className="cl-tips"><li>Hợp để {look.go||look.occasions.join(', ').toLowerCase()}.</li>{look.tips.map(tip=><li key={tip}>{tip}</li>)}</ul>
  <p className="cl-note">Hình để tham khảo cách ghép. Chỉ ghi vào tủ khi bạn có món tương tự, không cần mua giống ảnh.{figure&&' Người mẫu là hình dựng, đồ thật có thể rủ khác một chút. Món nhỏ như nhẫn thì xem ở hình Phẳng.'}</p>
 </section>;
}

/** Hai bộ đặt cạnh nhau, chỗ khác nhau nằm ngay bên dưới. */
export function ClothingComparePage({who,looks,catalog,wardrobe,onBack,onUse,onAsk}:{who:ClothingWearer;looks:ClothingLook[];catalog:ClothingPiece[];wardrobe:ClothingWardrobe;onBack:()=>void;onUse:(look:ClothingLook)=>void;onAsk:(looks:ClothingLook[])=>void}){
 const comparison=compareClothingLooks(looks,catalog,wardrobe);
 if(!comparison)return <section className="cl-compare"><div className="cl-look-top is-plain"><ClothingBack onBack={onBack}/></div><div className="cl-blank-state"><Layers size={26} strokeWidth={1.9}/><p>Chọn hai bộ khác nhau trong Lookbook để đặt cạnh nhau.</p><button type="button" className="cl-button is-sun" onClick={onBack}>Về Lookbook</button></div></section>;
 const {entries,common}=comparison,part=(index:number,slot:ClothingSlot)=>entries[index].pieces.find(piece=>piece.slot===slot)?.name;
 return <section className="cl-compare">
  <div className="cl-stage cl-versus"><div className="cl-look-top"><ClothingBack onBack={onBack}/></div><h2 tabIndex={-1} data-page-title>Mặc bộ nào?</h2><b aria-hidden="true">hay</b>{entries.map(({look},index)=><article key={look.id} data-tone={index?'pink':'sky'}><OutfitFit selection={look.selection} catalog={catalog} bag={false} label={look.alt} eager/><h3>{outfitTitle(look.title)}</h3><button type="button" className="cl-button is-ink" aria-label={'Phối outfit '+look.title} onClick={()=>onUse(look)}>Chọn bộ này</button></article>)}</div>
  <button type="button" className="cl-go" onClick={()=>onAsk(entries.map(entry=>entry.look))}><MessagesSquare size={20} strokeWidth={2.1}/><span>Hỏi bạn bè chọn giúp</span><ChevronRight size={19} strokeWidth={2.1}/></button>
  <div className="cl-line"><h2>Khác nhau ở đâu</h2></div>
  <table className="cl-diff" aria-label="So sánh các món trong hai bộ"><thead><tr><th scope="col">{outfitTitle(entries[0].look.title)}</th><td/><th scope="col">{outfitTitle(entries[1].look.title)}</th></tr></thead><tbody>{CLOTHING_SLOTS.filter(slot=>part(0,slot.id)!==part(1,slot.id)).map(slot=><tr key={slot.id}><td>{part(0,slot.id)||'Không có'}</td><th scope="row">{wearerSlot(slot.id,who)}</th><td>{part(1,slot.id)||'Không có'}</td></tr>)}<tr><td>{entries[0].ready.length}/{entries[0].pieces.length} món sẵn</td><th scope="row">Trong tủ</th><td>{entries[1].ready.length}/{entries[1].pieces.length} món sẵn</td></tr></tbody></table>
  {common.length>0&&<><div className="cl-line"><h2>Dùng chung {common.length} món</h2></div><div className="cl-pairs">{(common as ClothingPiece[]).map((piece,index)=><div key={piece.id}><span className="cl-tile" data-tone={TILES[index]}><GarmentTile piece={piece}/></span>{piece.name}</div>)}</div></>}
 </section>;
}

/** Mặc lại: giữ một món quen, xem ngay những bộ có đúng món đó. */
export function ClothingRewearPage({who,looks,catalog,wardrobe,boards,slot,selectedId,tab,onlyOwned,message,onBack,onSlot,onPick,onTab,onUsePiece,onUseLook,onOpenBoard,onCare}:{who:ClothingWearer;looks:ClothingLook[];catalog:ClothingPiece[];wardrobe:ClothingWardrobe;boards:ClothingBoard[];slot:ClothingSlot;selectedId:string;tab:'looks'|'boards';onlyOwned:boolean;message?:string;onBack:()=>void;onSlot:(slot:ClothingSlot)=>void;onPick:(id:string)=>void;onTab:(tab:'looks'|'boards')=>void;onUsePiece:(piece:ClothingPiece)=>void;onUseLook:(look:ClothingLook)=>void;onOpenBoard:(board:ClothingBoard)=>void;onCare:(piece:ClothingPiece)=>void}){
 const {choices,selected}=clothingRewearChoice(catalog,slot,selectedId) as {choices:ClothingPiece[];selected:ClothingPiece|null},found=findClothingRewear(selected?.id,looks,boards,catalog) as {looks:ClothingLook[];boards:ClothingBoard[]},state=selected?wardrobe[selected.id]:undefined,blocked=onlyOwned&&state!=='ready';
 return <section className="cl-rewear">
  <div className="cl-stage cl-rewear-stage" data-tone="lime"><div className="cl-look-top"><ClothingBack onBack={onBack}/></div><h2 tabIndex={-1} data-page-title>Một món, nhiều lần mặc</h2>
   <div className="cl-chips" role="group" aria-label="Chọn nhóm món để mặc lại">{CLOTHING_SLOTS.map(item=><button type="button" key={item.id} aria-pressed={item.id===slot} onClick={()=>onSlot(item.id)}>{wearerSlot(item.id,who)}</button>)}</div>
   {selected&&<div className="cl-rewear-pick"><span><strong>{selected.name}</strong><small>{stateText(state)}</small></span><GarmentTile piece={selected}/></div>}</div>
  <div className="cl-tray" role="group" aria-label="Chọn món để tìm cách mặc lại">{choices.map(piece=><button type="button" key={piece.id} aria-label={'Chọn '+piece.name.toLowerCase()} aria-pressed={piece.id===selected?.id} onClick={()=>onPick(piece.id)}><span><GarmentTile piece={piece}/></span></button>)}</div>
  {selected&&<><div className="cl-bar"><button type="button" className="cl-button is-sun" disabled={blocked} onClick={()=>onUsePiece(selected)}><Repeat2 size={20} strokeWidth={2.2}/>Giữ món này, tự phối</button>{state==='laundry'&&<button type="button" className="cl-button is-card" onClick={()=>onCare(selected)}><WashingMachine size={20} strokeWidth={2.1}/>Chăm món</button>}</div>
  {blocked&&<p className="cl-note">Đang bật chỉ lấy đồ sẵn sàng trong tủ. Chọn món sẵn sàng, hoặc tắt trong Phối đồ.</p>}{message&&<p className="cl-say-back" role="status">{message}</p>}
  <div className="cl-line"><h2>Những bộ có món này</h2></div>
  <div className="cl-switcher" role="group" aria-label="Chọn nguồn bộ đồ"><button type="button" aria-pressed={tab==='looks'} onClick={()=>onTab('looks')}>Bộ mẫu <span>{found.looks.length}</span></button><button type="button" aria-pressed={tab==='boards'} onClick={()=>onTab('boards')}>Bộ đã lưu <span>{found.boards.length}</span></button></div>
  {tab==='looks'?found.looks.length?<div className="cl-cards">{found.looks.map((look,index)=><article key={look.id} data-tone={CARDS[index%6]}><button type="button" className="cl-card-open" aria-label={'Phối theo '+look.title} onClick={()=>onUseLook(look)}><OutfitFit selection={look.selection} catalog={catalog} label={look.alt}/></button><h3>{outfitTitle(look.title)}</h3><p>{look.style}</p></article>)}</div>:<div className="cl-blank-state"><Shirt size={26} strokeWidth={1.8}/><p>Chưa có bộ mẫu dùng món này. Giữ món để tự ghép một cách mới.</p></div>
   :found.boards.length?<div className="cl-cards">{found.boards.map((board,index)=><article key={board.id} data-tone={CARDS[index%6]}><button type="button" className="cl-card-open" aria-label={'Mở bản phối '+board.name} onClick={()=>onOpenBoard(board)}><OutfitFit selection={board.selection} catalog={catalog}/></button><h3>{outfitTitle(board.name)}</h3><p>{board.occasion}</p></article>)}</div>:<div className="cl-blank-state"><Bookmark size={26} strokeWidth={1.8}/><p>Bạn chưa lưu bộ nào có món này. Phối thử rồi lưu, lần sau bộ đó nằm ở đây.</p></div>}</>}
 </section>;
}

/** Một lượt trước khi ra cửa: bộ định mặc, trạng thái từng món, rồi những việc cần kiểm tra. */
export function ClothingReadyPage({selection,catalog,wardrobe,mixEntered,name,occasion,day,items,checked,onMix,onReplace,onCare,onCheck,onReset,onRescue,onTrip,onPack,onCalendar}:{selection:ClothingSelection;catalog:ClothingPiece[];wardrobe:ClothingWardrobe;mixEntered:boolean;name:string;occasion:string;day:string;items:string[];checked:string[];onMix:()=>void;onReplace:(slot:ClothingSlot)=>void;onCare:(piece:ClothingPiece)=>void;onCheck:(item:string)=>void;onReset:()=>void;onRescue:()=>void;onTrip:()=>void;onPack:()=>void;onCalendar:()=>void}){
 const careWord=useCareWord(),pieces=effectiveClothing(selection,catalog) as ClothingPiece[],wash=pieces.filter(piece=>wardrobe[piece.id]==='laundry').length,done=items.filter(item=>checked.includes(item)).length;
 return <section className="cl-ready">
  <div className="cl-stage cl-today" data-tone="sun"><h2>Một lượt trước khi đi</h2><div><div className="cl-today-copy"><p>{occasion}{day?', '+dateText(day):''}</p><h3>{mixEntered?name.trim()||'Bộ của mình':'Đang xem bộ mẫu'}</h3><p>{!mixEntered?'Chọn hoặc chỉnh bộ của bạn để kiểm tra đúng món định mặc.':wash?wash+' món đang chờ chăm. Chăm món hoặc đổi trước khi đi.':'Xem từng món, rồi đi một lượt sáu việc bên dưới.'}</p></div><button type="button" className="cl-today-figure" aria-label="Mở bộ này trong Phối đồ" onClick={onMix}><OutfitFit selection={selection} catalog={catalog} eager/></button><div className="cl-today-actions"><button type="button" className="cl-button is-ink" onClick={onMix}>{mixEntered?'Chỉnh bộ này':'Chọn bộ của mình'}</button></div></div></div>
  <div className="cl-rows is-ready">{pieces.map((piece,index)=>{const state=wardrobe[piece.id];return <div key={piece.id}><span className="cl-tile" data-tone={TILES[index]}><GarmentTile piece={piece}/></span><span><strong>{piece.name}</strong><small><i data-state={stateDot(state)}/>{stateText(state,careWord(piece.id))}</small></span>{state==='laundry'&&<button type="button" className="cl-pill" aria-label={'Chăm món '+piece.name} onClick={()=>onCare(piece)}>Chăm</button>}<button type="button" className="cl-pill" aria-label={'Đổi món '+piece.name} onClick={()=>onReplace(piece.slot)}>Đổi</button></div>;})}</div>
  <div className="cl-line"><h2>Trước khi ra cửa</h2><span>{done} trên {items.length}</span></div>
  <section className="cl-checks">{items.map(item=><label key={item}><input type="checkbox" checked={checked.includes(item)} onChange={()=>onCheck(item)}/><span>{item}</span></label>)}{done>0&&<button type="button" onClick={onReset}><span>Bắt đầu lượt mới</span><RotateCcw size={18} strokeWidth={2.1}/></button>}</section>
  <button type="button" className="cl-go" onClick={onRescue}><LifeBuoy size={20} strokeWidth={2.1}/><span>Cứu nguy trước giờ đi<small>Áo nhăn, dính bẩn, đứt cúc, kẹt khoá</small></span><ChevronRight size={19} strokeWidth={2.1}/></button>
  <button type="button" className="cl-go" onClick={onTrip}><Luggage size={20} strokeWidth={2.1}/><span>Vali gọn<small>Ít món, ngày nào cũng có bộ</small></span><ChevronRight size={19} strokeWidth={2.1}/></button>
  <button type="button" className="cl-go" onClick={onPack}><ClipboardCheck size={20} strokeWidth={2.1}/>Soạn đồ nhanh cho chuyến đi<ArrowUpRight size={19} strokeWidth={2.1}/></button><button type="button" className="cl-go" onClick={onCalendar}><CalendarDays size={20} strokeWidth={2.1}/>Xem lịch của mình<ArrowUpRight size={19} strokeWidth={2.1}/></button>
 </section>;
}

const GUIDE_GOES:Record<string,string>={prepare:'Mở Chuẩn bị',occasion:'Mở Đi đâu',mix:'Mở Phối đồ',capsule:'Mở Tủ đồ',palette:'Mở Tông màu',care:'Mở Chăm đồ',looks:'Mở Lookbook',saved:'Mở Đã lưu'};
const GUIDE_LOOK:Record<string,{Icon:LucideIcon;tone:string}>={'Chăm đồ':{Icon:WashingMachine,tone:'mint'},'Tủ đồ':{Icon:Layers,tone:'sky'},'Theo dịp':{Icon:Briefcase,tone:'peach'},'Phối đồ':{Icon:Palette,tone:'pink'}};
export function ClothingGuideRows({guides,onOpen}:{guides:(ClothingGuide&EditorialGuidePresentation)[];onOpen:(guide:ClothingGuide)=>void}){
 return <div className="cl-rows is-guides">{guides.map(guide=>{const {Icon,tone}=GUIDE_LOOK[guide.category]||{Icon:Shirt,tone:'sun'};return <button type="button" key={guide.id} aria-label={'Xem hướng dẫn '+guide.title} onClick={()=>onOpen(guide)}><span className="cl-tile" data-tone={tone}><GuideEditorialPicture src={guide.editorialImage} size={56} fallback={<Icon size={23} strokeWidth={1.9}/>}/></span><span><strong>{guide.title}</strong><small>{guide.editorialHint||guide.note}</small></span><ChevronRight size={20} strokeWidth={2.1}/></button>;})}</div>;
}

/** Cách chăm theo nhóm đồ: mở nhóm nào đọc nhóm đó. */
export function ClothingCareFolds({entries,selectedId,guides,onGroup,onGuide}:{entries:{id:string;title:string;note:string;steps:string[]}[];selectedId:string;guides:ClothingGuide[];onGroup:(id:string)=>void;onGuide:(guide:ClothingGuide)=>void}){
 return <section className="cl-care"><div className="cl-line"><h2>Chăm từng loại</h2></div>{entries.map(entry=>{const guide=guides.find(item=>item.id===entry.id)||guides.find(item=>item.id==='label');return <details key={entry.id} className="cl-fold" open={entry.id===selectedId} onToggle={event=>{if(event.currentTarget.open&&entry.id!==selectedId)onGroup(entry.id);}}><summary><span>{entry.title}<small>{entry.note}</small></span><ChevronDown size={20} strokeWidth={2.1}/></summary><div><ul className="cl-steps">{entry.steps.map(step=><li key={step}>{step}</li>)}</ul>{guide&&<button type="button" className="cl-quiet" onClick={()=>onGuide(guide)}>Đọc {guide.title.toLowerCase()}<ArrowRight size={17} strokeWidth={2.2}/></button>}</div></details>;})}</section>;
}

/** Một bài cẩm nang: tên bài trên nền màu của nhóm, các bước đọc liền một mạch, rồi tới đúng chỗ để làm thử. */
export function ClothingGuidePage({guide,goes,who,catalog,onBack,onUse,onTry}:{guide:ClothingGuide&EditorialGuidePresentation;/** Chữ trên nút làm thử khi bài dẫn tới một việc riêng. */goes?:string;who:ClothingWearer;catalog:ClothingPiece[];onBack:()=>void;onUse:()=>void;onTry:(title:string,selection:ClothingSelection)=>void}){
 const {Icon,tone}=GUIDE_LOOK[guide.category]||{Icon:Shirt,tone:'sun'},source=!guide.cmsDocument&&guide.source?CLOTHING_SOURCES[guide.source]:null,howto=guideHowto(guide);
 if(howto)return <article className="cl-guide is-howto">
  <header className="cl-stage cl-guide-top" data-tone={howto.tone}><div className="cl-look-top"><ClothingBack onBack={onBack}/></div><h2 tabIndex={-1} data-page-title>{guide.title}</h2><p>{guide.editorialHint||guide.note}</p><ClothingHowtoFacts howto={howto}/></header>
  <ClothingHowtoBody howto={howto} who={who} catalog={catalog} onTry={onTry}/>
  <div className="cl-bar"><button type="button" className="cl-button is-sun" onClick={onUse}>{goes||GUIDE_GOES[guide.target]||'Thử ngay'}<ArrowRight size={19} strokeWidth={2.2}/></button></div>
  <ClothingHowtoSources howto={howto}/>
 </article>;
 return <article className="cl-guide">
  <header className="cl-stage cl-guide-top" data-tone={tone}><div className="cl-look-top"><ClothingBack onBack={onBack}/></div><span className="cl-guide-mark"><GuideEditorialPicture src={guide.editorialImage} size={64} fallback={<Icon size={30} strokeWidth={1.8}/>}/></span><h2 tabIndex={-1} data-page-title>{guide.title}</h2>{guide.cmsVisibility!=='withdrawn'&&<p>{guide.editorialHint||guide.note}</p>}</header>
  {guide.cmsVisibility==='withdrawn'?<div className="cl-pad"><CmsGuideUnavailable/></div>:<>
   {guide.cmsDocument?<div className="cl-pad"><CmsGuideContent document={guide.cmsDocument}/></div>:<ol className="cl-guide-steps">{guide.steps.map((step,index)=><li key={step}><b aria-hidden="true">{index+1}</b><p>{step}</p></li>)}</ol>}
   {!guide.id.startsWith('cms_')&&<div className="cl-bar"><button type="button" className="cl-button is-sun" onClick={onUse}>{goes||GUIDE_GOES[guide.target]||'Thử ngay'}<ArrowRight size={19} strokeWidth={2.2}/></button></div>}
   {source&&<a className="cl-go" href={source.url} target="_blank" rel="noopener noreferrer"><BookOpen size={20} strokeWidth={2.1}/><span>Nguồn: {source.label}<small>Đọc ngày 03/10/2026</small></span><ArrowUpRight size={19} strokeWidth={2.1}/></a>}</>}
 </article>;
}
export const clothingGuideTone=(category:string)=>GUIDE_LOOK[category]?.tone||'sun';
