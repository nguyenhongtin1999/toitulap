'use client';
import {Fragment,type CSSProperties} from 'react';
import {ArrowUpRight,Bookmark,BookOpen,Check,ChevronRight,Sparkles} from 'lucide-react';
import type {ClothingBranch,ClothingTrend} from '../content/clothing-trends';
import {EXTRA_SOURCE,HOT_EXTRAS,KPOP_NOTE} from '../content/clothing-trends';
import {CLOTHING_EXTRAS} from '../content/clothing-extras';
import {CLOTHING_HAIR,HOT_HAIR,clothingHair} from '../content/clothing-hair';
import type {ClothingGuide,ClothingLook,ClothingPiece,ClothingWearer} from '../content/clothing-catalog';
import {effectiveClothing} from '../lib/clothing-os.mjs';
import {clothingExtra,placeExtras} from '../lib/clothing-extras.mjs';
import {trendBranches,trendKeys,trendLooks,trendParts,trendSources,trendTone} from '../lib/clothing-trends.mjs';
import {ClothingBack} from './clothing-detail';
import {DrawBand} from './clothing-draw';
import {ExtraTile,SideExtras} from './clothing-extras';
import {GarmentTile,OutfitFit,outfitTitle} from './clothing-fit';
import {HairRail} from './clothing-hair-rail';
import type {ClothingWardrobe} from './clothing-now';

const CARDS=['sky','pink','lime','lilac','peach','mint'] as const,TILES=['sun','sky','pink','lime','lilac'] as const;
/** Bộ đại diện của gu: người mẫu là quần áo thật, phụ kiện bày ngay bên cạnh. */
function TrendFigure({look,catalog,eager=false}:{look:ClothingLook;catalog:ClothingPiece[];eager?:boolean}){
 const pieces=effectiveClothing(look.selection,catalog) as ClothingPiece[],{side}=placeExtras(look.extras||[],pieces);
 return <span className="cl-trend-figure"><SideExtras extras={side.slice(0,2)} eager={eager}/><OutfitFit selection={look.selection} catalog={catalog} bag={false} label={look.alt} extras={look.extras} eager={eager}/></span>;
}

type Branch=ClothingBranch&{looks:ClothingLook[]};
/** Gu đứng đầu trang: một tấm rộng, mỗi nhánh một bộ để thấy ngay gu này có những kiểu nào. */
function TrendLead({trend,who,looks,catalog,onOpen}:{trend:ClothingTrend;who:ClothingWearer;looks:ClothingLook[];catalog:ClothingPiece[];onOpen:(id:string)=>void}){
 const branches=(trendBranches(trend,looks,who) as Branch[]).filter(branch=>branch.looks.length);
 return <button type="button" className="cl-trend-lead" data-tone={trendTone(trend,who)} aria-label={'Đọc về gu '+trend.title} onClick={()=>onOpen(trend.id)}>
  <span className="cl-trend-lead-copy"><strong>{trend.title}</strong><small>{trend.say}</small></span>
  <span className="cl-trend-trio">{branches.map(({id,title,looks:[look]})=><span key={id}><OutfitFit selection={look.selection} catalog={catalog} bag={false} label={look.alt} extras={look.extras} eager/><b>{title}</b></span>)}</span>
 </button>;
}

/** Thẻ “Đang hot” trong Lookbook: Douyin trên cùng, rồi idol K-pop, phụ kiện dễ bắt đầu nhất và những gu khác. */
export function ClothingTrends({who,looks,catalog,wardrobe,onOpen,onExtra,onHair,onHairs,onDraw}:{who:ClothingWearer;looks:ClothingLook[];catalog:ClothingPiece[];wardrobe:ClothingWardrobe;onOpen:(id:string)=>void;onExtra:(id:string)=>void;/** Mở một kiểu tóc, kèm cả kệ để xem tiếp. */onHair:(ids:string[],id:string)=>void;onHairs:()=>void;onDraw:()=>void}){
 const hairs=CLOTHING_HAIR.filter(hair=>hair.who===who),{douyin,kpop,other}=trendParts(who) as {douyin:ClothingTrend|null;kpop:ClothingTrend[];other:ClothingTrend[]};
 const grid=(trends:ClothingTrend[])=><div className="cl-trend-grid">{trends.map(trend=>{const look=trendLooks(trend,looks)[0] as ClothingLook|undefined;return look&&<button type="button" key={trend.id} className="cl-trend-card" data-tone={trend.tone} aria-label={'Đọc về gu '+trend.title} onClick={()=>onOpen(trend.id)}><TrendFigure look={look} catalog={catalog}/><strong>{trend.title}</strong><small>{trend.say}</small></button>;})}</div>;
 return <section className="cl-trends" aria-label="Những gu đang được mặc">
  {douyin&&<TrendLead trend={douyin} who={who} looks={looks} catalog={catalog} onOpen={onOpen}/>}
  <DrawBand onOpen={onDraw}/>
  {kpop.length>0&&<><div className="cl-line"><h2>Theo idol K-pop</h2></div>{grid(kpop)}<p className="cl-trend-fine">{KPOP_NOTE}</p></>}
  <HairRail title="Kiểu tóc hợp gu" count={'Cả '+hairs.length+' kiểu'} hairs={HOT_HAIR[who].flatMap(id=>{const hair=clothingHair(id);return hair?[{hair,why:hair.wears}]:[];})} onOpen={id=>onHair(hairs.map(hair=>hair.id),id)} onAll={onHairs}/>
  <div className="cl-line"><h2>Phụ kiện đang hot</h2></div>
  <div className="cl-shelf is-extras">{HOT_EXTRAS[who].flatMap(id=>clothingExtra(id)||[]).map((extra,index)=><button type="button" key={extra.id} data-tone={TILES[index%5]} aria-label={'Xem '+extra.short} onClick={()=>onExtra(extra.id)}><span><ExtraTile extra={extra} size={1.12}/>{wardrobe[extra.id]&&<em aria-hidden="true"><Check size={15} strokeWidth={3}/></em>}</span><strong>{extra.name}</strong></button>)}</div>
  <div className="cl-trend-say is-note"><p>Quần áo để đơn giản, mỗi ngày đổi một món nhỏ là thành bộ khác.</p><a href={EXTRA_SOURCE.url} target="_blank" rel="noopener noreferrer">{EXTRA_SOURCE.label}<ArrowUpRight size={15} strokeWidth={2.2} aria-hidden="true"/></a></div>
  <div className="cl-line"><h2>Gu khác đang được mặc</h2></div>{grid(other)}
 </section>;
}

/** Trang của một gu: trông thế nào, vì sao, bắt đầu từ đâu, hay sai ở đâu, rồi tới những bộ xem được ngay. */
export function ClothingTrendPage({trend,who,looks,catalog,wardrobe,personal,pins,onPin,onLook,onPiece,onExtra,onStyle,guide=null,onGuide,onNext,onBack}:{trend:ClothingTrend;who:ClothingWearer;looks:ClothingLook[];catalog:ClothingPiece[];wardrobe:ClothingWardrobe;personal:ClothingPiece[];pins:string[];onPin:(id:string)=>void;onLook:(look:ClothingLook)=>void;onPiece:(piece:ClothingPiece)=>void;onExtra:(id:string)=>void;/** Xem trang chính ghép theo gu này từ tủ của mình. */onStyle:()=>void;/** Bài cẩm nang đọc kèm gu này. */guide?:ClothingGuide|null;onGuide?:(guide:ClothingGuide)=>void;onNext:(id:string)=>void;onBack:()=>void}){
 const set=trendLooks(trend,looks) as ClothingLook[],keys=trendKeys(trend,who,{pieces:catalog,extras:CLOTHING_EXTRAS,wardrobe,personal}) as {id:string;piece:ClothingPiece|null;extra:NonNullable<ReturnType<typeof clothingExtra>>|null;owned:boolean}[],have=keys.filter(item=>item.owned).length,parts=trendParts(who) as {douyin:ClothingTrend|null;kpop:ClothingTrend[];other:ClothingTrend[]},all=[...(parts.douyin?[parts.douyin]:[]),...parts.kpop,...parts.other],next=all[(all.findIndex(item=>item.id===trend.id)+1)%all.length],sources=trendSources(trend,who) as ClothingTrend['sources'],branches=(trendBranches(trend,looks,who) as Branch[]).filter(branch=>branch.looks.length);
 const card=(look:ClothingLook,index:number)=><article key={look.id} data-tone={CARDS[index%6]}><button type="button" className="cl-card-open" aria-label={'Xem outfit '+look.title} onClick={()=>onLook(look)}><OutfitFit selection={look.selection} catalog={catalog} label={look.alt} extras={look.extras}/></button><button type="button" className="cl-card-pin" aria-label={(pins.includes(look.id)?'Bỏ ghim ':'Ghim ')+look.title} aria-pressed={pins.includes(look.id)} onClick={()=>onPin(look.id)}><Bookmark size={19} strokeWidth={2.1} fill={pins.includes(look.id)?'currentColor':'none'}/></button><h3>{outfitTitle(look.title)}</h3></article>;
 return <section className="cl-trend">
  <div className="cl-stage cl-trend-stage" data-tone={trendTone(trend,who)} data-wide={trend.part==='kpop'&&trend.title.length>7||undefined}><div className="cl-look-top"><ClothingBack onBack={onBack}/></div><div className="cl-trend-copy"><h2 tabIndex={-1} data-page-title data-long={trend.title.length>18?'2':trend.title.length>12?'1':undefined}>{trend.title}</h2><p>{trend.say}</p></div>{set[0]&&<TrendFigure look={set[0]} catalog={catalog} eager/>}</div>
  <div className="cl-trend-say"><p>{trend.why}</p>{sources.map(source=><a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer">{source.label}<ArrowUpRight size={15} strokeWidth={2.2} aria-hidden="true"/></a>)}</div>
  <div className="cl-line"><h2>Món làm nên gu này</h2><span>{have?'Bạn có '+have+' trên '+keys.length:''}</span></div>
  <div className="cl-pairs cl-trend-keys" style={{'--n':keys.length} as CSSProperties}>{keys.map(({id,piece,extra,owned},index)=><button type="button" key={id} aria-label={(piece?.name||extra!.name)+(owned?', bạn có':'')} onClick={()=>piece?onPiece(piece):onExtra(id)}><span className="cl-tile" data-tone={TILES[index%5]}>{piece?<GarmentTile piece={piece}/>:<ExtraTile extra={extra!} size={1.1}/>}{owned&&<em aria-hidden="true"><Check size={14} strokeWidth={3}/></em>}</span>{piece?.name||extra!.name}</button>)}</div>
  <ul className="cl-tips cl-trend-tips"><li><span><strong>Bắt đầu từ đồ đang có. </strong>{trend.start[who]}</span></li><li><span><strong>Hay sai ở đây. </strong>{trend.avoid}</span></li></ul>
  <div className="cl-bar"><button type="button" className="cl-button is-sun" onClick={onStyle}><Sparkles size={20} strokeWidth={2.1}/>Ghép gu này cho hôm nay</button></div>
  {guide&&onGuide&&<button type="button" className="cl-go" onClick={()=>onGuide(guide)}><BookOpen size={20} strokeWidth={2.1}/><span>{guide.title}<small>{guide.note}</small></span><ChevronRight size={19} strokeWidth={2.1}/></button>}
  <div className="cl-line"><h2>{set.length} bộ để xem</h2></div>
  {branches.map(branch=><Fragment key={branch.id}>{branch.title&&<div className="cl-trend-branch"><h3>{branch.title}</h3><p>{branch.say}</p></div>}<div className="cl-cards">{branch.looks.map((look,index)=>card(look,index+branch.id.length))}</div></Fragment>)}
  {trend.part==='kpop'&&<p className="cl-trend-fine">{KPOP_NOTE}</p>}
  <button type="button" className="cl-go" onClick={()=>onNext(next.id)}><span>Gu tiếp theo: {next.title}<small>{next.say}</small></span><ChevronRight size={19} strokeWidth={2.1}/></button>
 </section>;
}
