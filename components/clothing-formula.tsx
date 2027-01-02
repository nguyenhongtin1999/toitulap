'use client';
import {useEffect,useMemo,useRef,useState,type CSSProperties,type KeyboardEvent,type PointerEvent as ReactPointerEvent} from 'react';
import {ArrowUpRight,BookOpen,ChevronRight,ChevronsLeftRight} from 'lucide-react';
import {type ClothingGuide,type ClothingPiece,type ClothingSelection,type ClothingWearer} from '../content/clothing-catalog';
import {CLOTHING_FORMULAS,formulaWords,type ClothingFormula} from '../content/clothing-formulas';
import {countColours,formulaLayout} from '../lib/clothing-formulas.mjs';
import {effectiveClothing} from '../lib/clothing-os.mjs';
import {wearerCatalog} from '../lib/clothing-wearer.mjs';
import {ClothingBack} from './clothing-detail';
import {GarmentPhoto,outfitTitle} from './clothing-fit';

type Layout=ReturnType<typeof formulaLayout>;
const pct=(value:number)=>value.toFixed(2)+'%';
/** Áo sơ vin được cắt ngang eo, hai bên hơi vát để vải phồng nhẹ trên cạp. */
const cutAt=(part:number)=>part>=1?undefined:'polygon(0 0,100% 0,100% '+pct(part*90)+',79% '+pct(part*100)+',21% '+pct(part*100)+',0 '+pct(part*90)+')';

/** Một bộ xếp theo khung chung của công thức. `height` cố định khung để hai bộ chồng khít nhau. */
function Doll({layout,height=layout.height,eager=false,label}:{layout:Layout;height?:number;eager?:boolean;label?:string}){
 return <span className="cl-fit cl-formula-doll" role={label?'img':undefined} aria-label={label} aria-hidden={label?undefined:true} style={{aspectRatio:layout.width+' / '+height.toFixed(1),'--fit-ratio':(layout.width/height).toFixed(4)} as CSSProperties}>{layout.items.map(item=><span key={item.piece.id} className="cl-fit-item" data-clip={item.clip||undefined} style={{left:pct(item.x/layout.width*100),top:pct(item.y/height*100),width:pct(item.w/layout.width*100),zIndex:Math.round(item.z*2),clipPath:cutAt(item.cutAt)}}><GarmentPhoto piece={item.piece} open={item.piece.slot==='layer'&&item.z===4} eager={eager}/></span>)}</span>;
}
const layoutsOf=(formula:ClothingFormula,who:ClothingWearer)=>{
 const pair=formula.pair[who],bag=pair.some(selection=>selection.bag!=='bag-none'),waist=!!formula.mark.waist;
 const catalog=wearerCatalog(who) as ClothingPiece[];return [formulaLayout(pair[0],catalog,{bag,loose:waist}),formulaLayout(pair[1],catalog,{bag,tuck:waist})] as const;
};
const WAIST=53;
/** Nét vẽ chỉ chỗ đáng nhìn trên bộ sau, cùng đơn vị cm với vị trí món đồ. */
function Marks({formula,layout,height}:{formula:ClothingFormula;layout:Layout;height:number}){
 const {ring=[],link,waist,column}=formula.mark,of=(slot:string)=>layout.items.find(item=>item.piece.slot===slot),rings=ring.flatMap(slot=>{const item=of(slot);if(!item)return [];const dress=item.piece.kind==='dress';return [{slot,x:item.x+item.w/2,y:item.y+item.h/2,rx:Math.min(item.w*.55,slot==='bottom'?30:43),ry:item.h*(slot==='bottom'||dress?.52:.57)}];}),[first,last]=[rings[0],rings.at(-1)],floor=of('bottom')?of('bottom')!.y+of('bottom')!.h:height,box=of('bottom');
 return <svg className="cl-formula-marks" viewBox={'0 0 '+layout.width+' '+height.toFixed(1)} fill="none" aria-hidden="true">
  {rings.map(item=><ellipse key={item.slot} cx={item.x} cy={item.y} rx={item.rx} ry={item.ry} strokeDasharray="4.200 3.400"/>)}
  {link&&first&&last&&<path d={'M'+(first.x+first.rx)+' '+(first.y+6)+'C'+(first.x+first.rx+13)+' '+(first.y+42)+' '+(first.x+first.rx+9)+' '+(last.y-26)+' '+(last.x+last.rx+1)+' '+(last.y-3)}/>}
  {column&&box&&<rect x={box.x-2} y="7" width={box.w+4} height={floor-5} rx="13" strokeDasharray="4.200 3.400"/>}
  {waist&&<><path d={'M8 '+WAIST+'H84'} strokeDasharray="4.200 3.400"/><path d={'M89 3V'+(WAIST-4)+'M89 '+(WAIST+4)+'V'+(floor-2)}/><path d={'M86.500 3h5M86.500 '+(WAIST-4)+'h5M86.500 '+(WAIST+4)+'h5M86.500 '+(floor-2)+'h5'}/></>}
 </svg>;
}

const step=(value:number)=>Math.max(4,Math.min(96,value));
/** Trước và sau chồng lên nhau: kéo vạch giữa để thấy đúng món nào vừa đổi. */
export function FormulaWipe({formula,who,still}:{formula:ClothingFormula;who:ClothingWearer;still:boolean}){
 const [before,after]=useMemo(()=>layoutsOf(formula,who),[formula,who]),height=Math.max(before.height,after.height),[at,setAt]=useState(50),[live,setLive]=useState(false),from=useRef<{x:number;y:number;at:number;id:number;on:boolean}|null>(null),stage=useRef<HTMLDivElement>(null);
 const pieces=formula.pair[who].map(selection=>effectiveClothing(selection,wearerCatalog(who)) as ClothingPiece[]),colours=formula.mark.count||formula.mark.shades?pieces.map(items=>countColours(items.filter(piece=>formula.mark.count||piece.slot!=='shoes').map(piece=>piece.hex)) as string[]):null,names=pieces.map(items=>items.map(piece=>piece.name.toLowerCase()).join(', '));
 const move=(event:ReactPointerEvent)=>{const start=from.current;if(!start||start.id!==event.pointerId)return;const x=event.clientX-start.x;if(!start.on){if(Math.abs(x)<6||Math.abs(event.clientY-start.y)>Math.abs(x))return;start.on=true;setLive(true);stage.current?.setPointerCapture?.(event.pointerId);}const wide=stage.current?.clientWidth||1;setAt(step(start.at+x/wide*100));};
 const end=()=>{from.current=null;setLive(false);};
 const keys=(event:KeyboardEvent)=>{const by:Record<string,number>={ArrowLeft:-10,ArrowDown:-10,ArrowRight:10,ArrowUp:10};if(event.key==='Home'||event.key==='End'||by[event.key]){event.preventDefault();setAt(event.key==='Home'?4:event.key==='End'?96:step(at+by[event.key]));}};
 const side=(index:0|1)=><span className="cl-formula-side" data-side={index?'after':'before'}>{colours&&<i aria-hidden="true">{colours[index].map(hex=><b key={hex} style={{background:hex}}/>)}</i>}<em>{index?'Sau':'Trước'}{colours&&formula.mark.count&&', '+colours[index].length+' màu'}</em></span>;
 return <div ref={stage} className="cl-formula-wipe" data-live={live||undefined} data-lone={at<30?'after':at>70?'before':undefined} data-still={still||undefined} style={{'--at':at+'%'} as CSSProperties} onPointerDown={event=>{if(event.isPrimary)from.current={x:event.clientX,y:event.clientY,at,id:event.pointerId,on:false};}} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
  <div data-tone={formula.tones[0]}><Doll layout={before} height={height} eager label={'Trước: '+names[0]}/>{side(0)}</div>
  <div data-tone={formula.tones[1]}><span className="cl-formula-stack" style={{aspectRatio:after.width+' / '+height.toFixed(1)}}><Doll layout={after} height={height} eager label={'Sau: '+names[1]}/><Marks formula={formula} layout={after} height={height}/></span>{side(1)}</div>
  <button type="button" className="cl-formula-grip" role="slider" aria-label="Kéo để so trước và sau" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(100-at)} aria-valuetext={at>70?'Đang xem bộ trước':at<30?'Đang xem bộ sau':'Nửa trước, nửa sau'} onKeyDown={keys}><ChevronsLeftRight size={21} strokeWidth={2.5}/></button>
 </div>;
}

/** Trước và sau đứng cạnh nhau, dùng ở chỗ không kéo được như trang tạp chí vuốt ngang. */
export function FormulaPair({formula,who}:{formula:ClothingFormula;who:ClothingWearer}){
 const [before,after]=layoutsOf(formula,who),height=Math.max(before.height,after.height),colours=formula.mark.count?formula.pair[who].map(selection=>(countColours((effectiveClothing(selection,wearerCatalog(who)) as ClothingPiece[]).map(piece=>piece.hex)) as string[]).length):null,shape=(layout:Layout)=>({aspectRatio:layout.width+' / '+height.toFixed(1),'--fit-ratio':(layout.width/height).toFixed(4)} as CSSProperties);
 return <div className="cl-formula-pair"><div data-tone={formula.tones[0]}><span className="cl-formula-stack" style={shape(before)}><Doll layout={before} height={height}/></span><em>Trước{colours&&', '+colours[0]+' màu'}</em></div><div data-tone={formula.tones[1]}><span className="cl-formula-stack" style={shape(after)}><Doll layout={after} height={height}/><Marks formula={formula} layout={after} height={height}/></span><em>Sau{colours&&', '+colours[1]+' màu'}</em></div></div>;
}

/** Kệ công thức trong Cẩm nang: mỗi ô là bộ sau, có dấu khoanh đúng chỗ cần nhìn. */
export function ClothingFormulaShelf({who,onOpen,grid=false,items=CLOTHING_FORMULAS}:{who:ClothingWearer;onOpen:(id:string)=>void;grid?:boolean;items?:ClothingFormula[]}){
 return <div className={'cl-formulas'+(grid?' is-grid':'')}>{items.map(formula=>{const [,after]=layoutsOf(formula,who);return <button type="button" key={formula.id} data-tone={formula.tones[1]} aria-label={'Công thức '+formula.title+'. '+formula.say} onClick={()=>onOpen(formula.id)}><span className="cl-formula-stack" style={{aspectRatio:after.width+' / '+after.height.toFixed(1)}}><Doll layout={after}/><Marks formula={formula} layout={after} height={after.height}/></span><strong>{formula.title}</strong><small>{formula.short}</small></button>;})}</div>;
}

export type FormulaOutfit={selection:ClothingSelection;title:string;occasion:string};
type Props={formula:ClothingFormula;who:ClothingWearer;catalog:ClothingPiece[];/** Bộ trong tủ đang đúng công thức này; tủ chưa đủ thì là bộ mẫu. */outfits:FormulaOutfit[];sample:boolean;/** Tủ còn trống hẳn. */empty:boolean;still:boolean;guide?:ClothingGuide;onGuide:(guide:ClothingGuide)=>void;onLook:(outfit:FormulaOutfit)=>void;onNext:(id:string)=>void;onBack:()=>void};
const COUNT=['','Một','Hai','Ba'],TRIO=['sky','pink','lime'] as const;
/** Một công thức: một hình kéo được, một câu, rồi thử ngay bằng đồ của mình. */
export function ClothingFormulaPage({formula,who,catalog,outfits,sample,empty,still,guide,onGuide,onLook,onNext,onBack}:Props){
 const at=CLOTHING_FORMULAS.indexOf(formula),next=CLOTHING_FORMULAS[(at+1)%CLOTHING_FORMULAS.length],title=useRef<HTMLHeadingElement>(null),first=useRef(true),nextLayout=useMemo(()=>layoutsOf(next,who)[1],[next,who]),tuck=!!formula.mark.waist,words=formulaWords(formula,who);
 useEffect(()=>{if(first.current){first.current=false;return;}title.current?.focus({preventScroll:true});title.current?.closest('.mini-app-scroll')?.scrollTo({top:0});},[formula.id]);
 return <section className="cl-formula">
  <section className="cl-stage cl-formula-stage"><header><ClothingBack onBack={onBack}/><span>{at+1} trên {CLOTHING_FORMULAS.length}</span></header><FormulaWipe key={formula.id+who} {...{formula,who,still}}/></section>
  <div className="cl-formula-say"><h2 ref={title} tabIndex={-1} data-page-title>{formula.title}</h2><p>{words.say}</p></div>
  <div className="cl-line"><h2>{sample?'Bộ mẫu để xem cách ghép':'Thử với tủ của bạn'}</h2></div>
  <p className="cl-formula-found">{!sample?COUNT[outfits.length]+' bộ trong tủ bạn đang đúng công thức này.':empty?'Ghi vài món đang có, trang sẽ tìm bộ đúng công thức trong tủ của bạn.':'Tủ bạn chưa ghép được công thức này. '+words.need}</p>
  <div className="cl-trio cl-formula-trio" data-count={outfits.length}>{outfits.map((outfit,index)=><button type="button" key={Object.values(outfit.selection).join('.')} data-tone={TRIO[index]} aria-label={outfit.occasion+', xem bộ '+outfit.title} onClick={()=>onLook(outfit)}><Doll layout={formulaLayout(outfit.selection,catalog,{tuck,bag:formula.mark.count||formula.id==='mot-mon-noi'})}/><strong>{outfit.occasion}</strong><small>{outfitTitle(outfit.title)}</small></button>)}</div>
  <div className="cl-line"><h2>Làm thế nào</h2></div>
  <ol className="cl-formula-how">{words.how.map((line,index)=><li key={line}><b aria-hidden="true">{index+1}</b><span>{line}</span></li>)}</ol>
  <p className="cl-note">{words.why} {words.stop} Nguồn: {formula.sources.map((source,index)=><span key={source.url}>{index>0&&', '}<a href={source.url} target="_blank" rel="noopener noreferrer">{source.label}<ArrowUpRight size={13} strokeWidth={2.3} aria-hidden="true"/></a></span>)}</p>
  {guide&&<button type="button" className="cl-go" onClick={()=>onGuide(guide)}><BookOpen size={20} strokeWidth={2.1}/><span>{guide.title}<small>Làm theo hình</small></span><ChevronRight size={19} strokeWidth={2.1}/></button>}
  <button type="button" className="cl-go cl-formula-next" onClick={()=>onNext(next.id)}><span className="cl-tile" data-tone={next.tones[1]}><Doll layout={nextLayout}/></span><span>{next.title}<small>Công thức kế tiếp</small></span><ChevronRight size={19} strokeWidth={2.1}/></button>
 </section>;
}
