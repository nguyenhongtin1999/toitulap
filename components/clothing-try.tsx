'use client';
import {useMemo,type CSSProperties} from 'react';
import {ArrowUpRight,BookOpen,Camera,Check,ChevronRight,Clock3,ListPlus,Palette,Ruler,Shirt} from 'lucide-react';
import {CLOTHING_PIECES,type ClothingLook,type ClothingPiece,type ClothingSelection,type ClothingWearer} from '../content/clothing-catalog';
import {garmentShort} from '../lib/clothing-match.mjs';
import {wornPiece} from '../lib/clothing-fit.mjs';
import {effectiveClothing} from '../lib/clothing-os.mjs';
import {GARMENT_GROUPS,garmentKind,garmentKinds} from '../lib/clothing-kinds.mjs';
import {hueFit,nearFace} from '../lib/clothing-hue.mjs';
import {kinderColours,tryPurchase} from '../lib/clothing-plan.mjs';
import {ROLL_COLOURS,garmentTitle,rollColour,trialPiece} from '../lib/clothing-roll.mjs';
import {wearerPieces} from '../lib/clothing-wearer.mjs';
import {ClothingBack} from './clothing-detail';
import {GarmentPhoto,GarmentTile,OutfitFit,outfitTitle} from './clothing-fit';
import type {ClothingWardrobe} from './clothing-now';
import {ClothingPick} from './clothing-pick';
import {HueSwatch} from './clothing-hue';
import {COLOUR_CHOICES,colourDot,kindChoices} from './clothing-snap';
import type {ClothingHue} from './use-clothing-day';

type Kind=ReturnType<typeof garmentKinds>[number];
type Colour={name:string;hex:string};
type Trial=ReturnType<typeof tryPurchase>;
/** Món đang cân nhắc: loại, màu, và ảnh vừa chụp ở cửa hàng nếu có. */
export type ClothingTrial={kindId:string;colour:Colour;photo?:ClothingPiece|null};
/** Lúc mới mở, trang bày sẵn một món có ảnh thật để thấy cách xem; chạm hai ô là đổi sang món mình đang ngắm. */
export const firstTrial=(who:ClothingWearer):ClothingTrial=>({kindId:who==='nam'?'overshirt':'skirt',colour:ROLL_COLOURS.find((item:Colour)=>item.name===(who==='nam'?'Xanh rêu':'Kem'))!});
/** Dựng món đang cân nhắc thành một món như trong tủ. */
export function trialGarment(trial:ClothingTrial,who:ClothingWearer,id='own-thu'):ClothingPiece{
 if(trial.photo)return trial.photo;const kind=garmentKind(trial.kindId) as Kind;
 return wornPiece(trialPiece({kind,colour:trial.colour,who,pieces:wearerPieces(CLOTHING_PIECES,who) as ClothingPiece[],id}),who) as ClothingPiece;
}
const MATE:Record<string,string>={top:'áo',bottom:'quần',shoes:'đôi giày'},small=(items:string[])=>items.map(item=>item.toLowerCase()).join(', ').replace(/, ([^,]*)$/,' và $1');

type Props={who:ClothingWearer;trial:ClothingTrial;catalog:ClothingPiece[];wardrobe:ClothingWardrobe;wears:{pieceId:string;day:string}[];looks:ClothingLook[];/** Đã ghi vào đâu trong lần xem này. */kept:''|'later'|'soon';onTrial:(trial:ClothingTrial)=>void;onBack:()=>void;onSnap:()=>void;onRoll:()=>void;onKeep:(title:string,need:'later'|'soon')=>void;onBought:(piece:ClothingPiece)=>void;onTwin:(piece:ClothingPiece)=>void;/** Bài đọc ngắn đi kèm, nếu đang được đăng. */guide:string;onGuide:()=>void;/** Bảng màu người dùng tự chọn; chưa có thì trang mời làm. */hue:ClothingHue|null;onHue:()=>void;/** So bảng size của shop với món đang vừa. */onSize:(type:'ao'|'quan'|'giay')=>void};
/** Có nên mua món này: ghép thử với đúng tủ đang có, nói thẳng khi trùng món hay ít bộ. Trang không mời mua gì. */
export function ClothingTryPage({who,trial,catalog,wardrobe,wears,looks,kept,onTrial,onBack,onSnap,onRoll,onKeep,onBought,onTwin,guide,onGuide,hue,onHue,onSize}:Props){
 const kind=garmentKind(trial.photo?.make||trial.kindId) as Kind,colour=trial.photo?{name:trial.photo.color,hex:trial.photo.hex}:trial.colour,choices=useMemo(()=>kindChoices(who),[who]),piece=trialGarment(trial,who),title=garmentTitle(kind.word,colour.name),owned=catalog.filter(item=>wardrobe[item.id]).length;
 const key=JSON.stringify([kind.id,colour.hex,wardrobe,who]),[result,better]=useMemo(()=>{
  const base={catalog,wardrobe,looks,who},found=tryPurchase({...base,piece,wears}) as Trial;
  return [found,trial.photo||!owned?[]:kinderColours({...base,now:colour.name,colours:ROLL_COLOURS,total:found.total,build:(next:Colour)=>trialGarment({kindId:kind.id,colour:next},who)})] as const;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- key gom đủ những gì làm kết quả đổi; các mảng kia là đối tượng mới ở mỗi lần vẽ
 },[key,wears]);
 const [twin,second]=result.twins as {piece:ClothingPiece;wears:number}[],all=[...catalog.filter(item=>item.id!==piece.id),piece],withMates=(selection:ClothingSelection)=>(effectiveClothing(selection,all) as ClothingPiece[]).filter(item=>item.id!==piece.id&&item.slot!=='bag').slice(0,2).map((item,index)=>index?garmentShort(item).toLowerCase():garmentShort(item).replace(/^./,(letter:string)=>letter.toUpperCase())).join(', '),mate=who==='nu'&&result.mates.slot==='bottom'?'phần dưới':MATE[result.mates.slot]||'món';
 const fit=nearFace(piece)?hueFit(piece.hex,hue):null,size=piece.slot==='bag'?null:piece.slot==='bottom'?'quan':piece.slot==='shoes'?'giay':'ao';
 return <section className="cl-try">
  <div className="cl-stage cl-try-stage" data-tone="lilac"><div className="cl-look-top"><ClothingBack onBack={onBack}/></div><h2 tabIndex={-1} data-page-title>Có nên mua món này?</h2>
   <div className="cl-try-item"><div><ClothingPick small label="Loại món định mua" value={kind.id} choices={choices} groups={GARMENT_GROUPS.filter(group=>choices.some(choice=>choice.group===group.id))} say={kind.word} tone="white" onChange={kindId=>onTrial({kindId,colour:rollColour(colour.hex)||ROLL_COLOURS[0]})}/><ClothingPick small columns label="Màu món định mua" value={colour.name} choices={COLOUR_CHOICES} say={colour.name} mark={colourDot(colour.hex)} tone="white" onChange={name=>onTrial({kindId:kind.id,colour:ROLL_COLOURS.find((item:Colour)=>item.name===name)!})}/><button type="button" className="cl-try-snap" onClick={onSnap}><Camera size={19} strokeWidth={2.2}/>{trial.photo?'Chụp lại':'Chụp món đó'}</button></div><span className="cl-garment" data-slot={piece.slot}><GarmentPhoto piece={piece} alt={title} eager/></span></div></div>
  {!owned?<div className="cl-blank-state"><Shirt size={26} strokeWidth={1.8}/><p>Ghi vài món đang có, trang sẽ cho biết {title.toLowerCase()} ghép được mấy bộ với đúng tủ của bạn.</p><button type="button" className="cl-button is-sun" onClick={onRoll}>Điểm danh tủ đồ</button></div>
  :<><div className="cl-verdict" aria-live="polite"><h3>{result.total?<>Ghép được <b>{result.total>200?'hơn 200':result.total} bộ</b> với tủ của bạn</>:'Chưa ghép được bộ nào với tủ của bạn'}</h3><p>{result.total?(piece.slot==='bag'?'Hợp để '+small(result.whens):'Đi được với '+result.mates.fit+' trên '+result.mates.all+' '+mate+' đang có, hợp để '+small(result.whens))+'.':!result.mates.all?'Tủ chưa có '+mate+' để đi cùng món này.':'Màu hoặc kiểu này khó đi với những món đang có.'}</p></div>
   {result.outfits.length>0&&<div className="cl-trio is-still" data-count={result.outfits.length}>{result.outfits.map((outfit,index)=><div key={outfit.occasion} data-tone={(['sky','pink','lime'] as const)[index]}><OutfitFit selection={outfit.selection} catalog={all} bag={piece.slot==='bag'} label={outfit.occasion+': '+outfit.title}/><strong>{outfit.occasion}</strong><small>{outfitTitle(withMates(outfit.selection))}</small></div>)}</div>}
   <div className="cl-rows cl-try-rows">{fit&&<button type="button" onClick={onHue}><span className="cl-tile" data-tone={fit.ok?'mint':'lilac'}><HueSwatch colours={[fit.pick]}/></span><span><strong>{fit.ok?'Đúng bảng màu của bạn':'Không có trong bảng màu của bạn'}</strong><small>{fit.ok?'Cùng tông '+fit.pick.name.toLowerCase()+' bạn đã chọn':'Ở tông này bạn thấy '+fit.pick.name.toLowerCase()+' tươi hơn'}</small></span><ChevronRight size={20} strokeWidth={2.1}/></button>}
    {twin&&<button type="button" onClick={()=>onTwin(twin.piece)}><span className="cl-tile" data-tone="peach"><GarmentTile piece={twin.piece}/></span><span><strong>{second?'Bạn đã có hai chiếc gần giống':'Bạn đã có một chiếc gần giống'}</strong><small>{twin.piece.name}, {twin.wears?'đã mặc '+twin.wears+' lần':'chưa ghi lần mặc nào'}</small></span><ChevronRight size={20} strokeWidth={2.1}/></button>}
    {better.length>0&&<div className="cl-try-better"><strong>Cùng loại này, màu dễ mặc hơn với tủ bạn</strong><div>{better.map(item=><button type="button" key={item.colour.name} onClick={()=>onTrial({kindId:kind.id,colour:item.colour})}><b className="cl-dot" style={{'--dot':item.colour.hex} as CSSProperties}/>{item.colour.name}{item.total<=200&&<small>{item.total} bộ</small>}</button>)}</div></div>}</div>
   <div className="cl-bar"><button type="button" className="cl-button is-ink" data-done={kept==='later'||undefined} disabled={!!kept} onClick={()=>onKeep(title,'later')}>{kept==='later'?<Check size={19} strokeWidth={2.6}/>:<Clock3 size={19} strokeWidth={2.2}/>}{kept==='later'?'Đã để đó':'Để mai tính'}</button><button type="button" className="cl-button is-card" data-done={kept==='soon'||undefined} disabled={!!kept} onClick={()=>onKeep(title,'soon')}>{kept==='soon'?<Check size={19} strokeWidth={2.6}/>:<ListPlus size={19} strokeWidth={2.1}/>}{kept==='soon'?'Đã ghi':'Ghi vào danh sách'}</button></div>
   <button type="button" className="cl-more" onClick={()=>onBought(piece)}>Đã mua rồi, cất vào tủ</button></>}
  {size&&<button type="button" className="cl-go" onClick={()=>onSize(size)}><Ruler size={20} strokeWidth={2.1}/><span>Nên lấy size nào?<small>So bảng size của shop với món bạn mặc vừa</small></span><ChevronRight size={19} strokeWidth={2.1}/></button>}
  {!hue&&nearFace(piece)&&<button type="button" className="cl-go" onClick={onHue}><Palette size={20} strokeWidth={2.1}/><span>Màu này có hợp với bạn?<small>Tám lượt chọn là có bảng màu riêng</small></span><ChevronRight size={19} strokeWidth={2.1}/></button>}
  {guide&&<button type="button" className="cl-go" onClick={onGuide}><BookOpen size={20} strokeWidth={2.1}/><span>{guide}</span><ArrowUpRight size={19} strokeWidth={2.1}/></button>}
  <p className="cl-note">Chỉ đếm những bộ mặc được thật với đồ đã ghi trong tủ. Trang không bán hàng và không gửi ảnh của bạn đi đâu.</p>
 </section>;
}
