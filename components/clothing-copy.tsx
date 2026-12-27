'use client';
/* eslint-disable @next/next/no-img-element -- ảnh người dùng vừa chọn, chỉ nằm trong bộ nhớ của trang */
import {useEffect,useLayoutEffect,useMemo,useRef,useState,type CSSProperties,type KeyboardEvent,type PointerEvent as ReactPointerEvent} from 'react';
import {ChevronRight,Images,Maximize2,Pencil,ShoppingBag,Trash2} from 'lucide-react';
import {type ClothingPiece,type ClothingSelection,type ClothingWearer} from '../content/clothing-catalog';
import {colourAt,copyNote,copySelection,copyTitle,kindFor,matchOutfit,photoView,readOutfit} from '../lib/clothing-copy.mjs';
import {GARMENT_GROUPS,garmentKind,kindSure,rankKinds} from '../lib/clothing-kinds.mjs';
import {garmentShort} from '../lib/clothing-match.mjs';
import {ROLL_COLOURS,garmentTitle} from '../lib/clothing-roll.mjs';
import {clothColour} from '../lib/clothing-snap.mjs';
import {ClothingBack} from './clothing-detail';
import {OutfitFit} from './clothing-fit';
import type {ClothingWardrobe} from './clothing-now';
import {ClothingPick} from './clothing-pick';
import {COLOUR_CHOICES,colourDot,kindChoices} from './clothing-snap';

type Colour={name:string;hex:string};
export type CopyPin={kindId:string;colour:Colour;x:number;y:number};
type Pixels={data:Uint8ClampedArray;width:number;height:number};
/** Một tấm ảnh đang ghép: chỉ nằm trong bộ nhớ của trang, rời trang là mất. */
export type CopyShot={url:string;width:number;height:number;/** Khung người trong ảnh, theo phần của ảnh. */area:number[];pins:CopyPin[];/** Bản thu nhỏ để đọc màu ở chỗ chạm; ảnh mẫu của trang thì không cần. */pixels:Pixels|null};
const cutter=()=>import('../lib/garment-cutter'),MOST=5,named=(name:string)=>ROLL_COLOURS.find((item:Colour)=>item.name===name) as Colour;
/** Lúc mới mở, trang bày một tấm mẫu đã đặt dấu sẵn để thấy cách ghép. */
const SAMPLES:Record<ClothingWearer,CopyShot>={
 nam:{url:'/clothing-assets/denim-wear-v189.webp',width:720,height:900,area:[.29,.03,.68,.915],pixels:null,pins:[{kindId:'denim',colour:named('Xanh jean'),x:.585,y:.235},{kindId:'tee',colour:named('Trắng'),x:.485,y:.335},{kindId:'chino',colour:named('Kem'),x:.49,y:.62},{kindId:'sneaker',colour:named('Đen'),x:.592,y:.838}]},
 nu:{url:'/clothing-assets/office-wear-v189.webp',width:720,height:900,area:[.31,.03,.655,.95],pixels:null,pins:[{kindId:'shirt',colour:named('Xanh nhạt'),x:.505,y:.285},{kindId:'shoulder',colour:named('Đen'),x:.385,y:.42},{kindId:'trouser',colour:named('Navy'),x:.485,y:.62},{kindId:'loafer',colour:named('Đen'),x:.535,y:.855}]}
};
const kindOf=(id:string)=>garmentKind(id) as {id:string;word:string;slot:ClothingPiece['slot']},pinTitle=(pin:CopyPin)=>garmentTitle(kindOf(pin.kindId).word,pin.colour.name) as string;
function smallOf(source:HTMLCanvasElement,side:number):Pixels{
 const scale=Math.min(1,side/Math.max(source.width,source.height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(source.width*scale));canvas.height=Math.max(1,Math.round(source.height*scale));
 const pen=canvas.getContext('2d',{willReadFrequently:true})!;pen.imageSmoothingQuality='high';pen.drawImage(source,0,0,canvas.width,canvas.height);return {data:pen.getImageData(0,0,canvas.width,canvas.height).data,width:canvas.width,height:canvas.height};
}
/** Đọc một tấm ảnh ngay trên máy: tách người khỏi nền rồi đoán từng món. Không đoán được thì để người dùng tự đặt dấu. */
async function readShot(file:File,who:ClothingWearer):Promise<CopyShot>{
 const {openShot,cutWhole,canCut}=await cutter(),photo=await openShot(file),{width,height}=photo;let area=[0,0,1,1],pins:CopyPin[]=[];
 if(canCut())try{
  const cut=await cutWhole(photo);
  if(cut){
   const [x0,y0,x1,y1]=cut.box,view=smallOf(cut.cut,240);area=[x0/width,y0/height,x1/width,y1/height];const found=readOutfit(view.data,view.width,view.height,{who}) as {pins:CopyPin[];person:boolean};pins=found.pins;
   // Ảnh chỉ chụp một món, như hình trên trang bán hàng: gọi tên món đó, không coi như một người.
   if(!found.person&&kindSure(cut.guess,cut.labels)>.5&&cut.colour){const kind=rankKinds(cut.guess,{labels:cut.labels,who,colour:cut.colour.name,ratio:(y1-y0)/(x1-x0),twoPart:cut.twoPart})[0];pins=[{kindId:kind.id,colour:clothColour(cut.colour,kind.id)!,x:(area[0]+area[2])/2,y:area[1]+(area[3]-area[1])*.36}];}
  }
 }catch{/* máy không tách được nền: người dùng tự chạm vào từng món */}
 const blob=await new Promise<Blob|null>(resolve=>photo.canvas.toBlob(resolve,'image/jpeg',.86));if(!blob)throw new Error('canvas');
 return {url:URL.createObjectURL(blob),width,height,area,pins:pins.map(pin=>({...pin,colour:clothColour(pin.colour,pin.kindId)!})),pixels:smallOf(photo.canvas,320)};
}

const edge=(value:number,least=.02)=>Math.max(least,Math.min(1-least,value));
/** Nửa bên trái: tấm ảnh cắt vừa khung, giữ đủ người và đủ dấu. */
function ShotView({shot,label}:{shot:CopyShot;label:string}){
 const box=useRef<HTMLSpanElement>(null),[aspect,setAspect]=useState(.52);
 useLayoutEffect(()=>{const node=box.current;if(!node)return;const fit=()=>{if(node.clientHeight)setAspect(node.clientWidth/node.clientHeight);};fit();if(typeof ResizeObserver!=='function')return;const watch=new ResizeObserver(fit);watch.observe(node);return()=>watch.disconnect();},[]);
 const view=photoView({...shot,aspect});
 return <span className="cl-copy-view" ref={box}><img src={shot.url} alt={label} draggable={false} style={{width:100/view.w+'%',height:100/view.h+'%',left:-view.x/view.w*100+'%',top:-view.y/view.h*100+'%'}}/>{shot.pins.map((pin,index)=><i key={index} className="cl-copy-pin" aria-hidden="true" style={{left:edge((pin.x-view.x)/view.w,.09)*100+'%',top:edge((pin.y-view.y)/view.h,.05)*100+'%'}}>{index+1}</i>)}</span>;
}

/** Sửa dấu: kéo dấu tới đúng món, chạm chỗ khác để thêm, đổi loại hay màu nếu trang đoán sai. */
function CopyFix({shot,who,start,onChange,onDone}:{shot:CopyShot;who:ClothingWearer;start:number;onChange:(pins:CopyPin[])=>void;onDone:()=>void}){
 const {pins,pixels}=shot,[at,setAt]=useState(Math.min(start,Math.max(0,pins.length-1))),[live,setLive]=useState(false),from=useRef<{index:number;x:number;y:number;pin:CopyPin|null;id:number;moved:boolean}|null>(null),photo=useRef<HTMLDivElement>(null),[lost]=useState(()=>!pins.length),pin=pins[at],choices=useMemo(()=>kindChoices(who),[who]);
 const colour=(x:number,y:number,kindId:string,now:Colour)=>pixels?clothColour(colourAt(pixels.data,pixels.width,pixels.height,x,y),kindId)||now:now,change=(index:number,next:Partial<CopyPin>)=>onChange(pins.map((item,order)=>order===index?{...item,...next}:item)),shift=(index:number,x:number,y:number)=>change(index,{x:edge(x),y:edge(y),colour:colour(edge(x),edge(y),pins[index].kindId,pins[index].colour)});
 const down=(event:ReactPointerEvent,index:number)=>{if(!event.isPrimary)return;event.stopPropagation();from.current={index,x:event.clientX,y:event.clientY,pin:pins[index]||null,id:event.pointerId,moved:false};if(index>=0){setAt(index);event.currentTarget.setPointerCapture?.(event.pointerId);}};
 const move=(event:ReactPointerEvent)=>{const start=from.current,box=photo.current?.getBoundingClientRect();if(!start||start.id!==event.pointerId||!box?.width)return;const x=event.clientX-start.x,y=event.clientY-start.y;if(!start.moved&&Math.hypot(x,y)<5)return;start.moved=true;if(!start.pin)return;setLive(true);shift(start.index,start.pin.x+x/box.width,start.pin.y+y/box.height);};
 const add=(x:number,y:number)=>{const kindId=kindFor(pins,y,who) as string,next:CopyPin={kindId,x:edge(x),y:edge(y),colour:colour(x,y,kindId,named('Trắng'))};onChange([...pins,next]);setAt(pins.length);};
 const up=(event:ReactPointerEvent)=>{const start=from.current,box=photo.current?.getBoundingClientRect();from.current=null;setLive(false);if(!start||start.pin||start.moved||!box?.width||pins.length>=MOST)return;add((event.clientX-box.left)/box.width,(event.clientY-box.top)/box.height);};
 const keys=(event:KeyboardEvent,index:number)=>{const by:Record<string,[number,number]>={ArrowLeft:[-.015,0],ArrowRight:[.015,0],ArrowUp:[0,-.015],ArrowDown:[0,.015]},step=by[event.key];if(!step)return;event.preventDefault();setAt(index);shift(index,pins[index].x+step[0],pins[index].y+step[1]);};
 return <section className="cl-copy" data-fix>
  <section className="cl-stage cl-copy-fix"><header><ClothingBack onBack={onDone}/><span>{pins.length} trên {MOST} dấu</span></header>
   <div ref={photo} className="cl-copy-photo" style={{aspectRatio:shot.width+' / '+shot.height,'--shape':(shot.width/shot.height).toFixed(4)} as CSSProperties} onPointerDown={event=>down(event,-1)} onPointerMove={move} onPointerUp={up} onPointerCancel={()=>{from.current=null;setLive(false);}}><img src={shot.url} alt="Ảnh bạn chọn" draggable={false}/>
    {pins.map((item,index)=><button type="button" key={index} className="cl-copy-pin" data-on={index===at||undefined} data-live={live&&index===at||undefined} aria-pressed={index===at} aria-label={'Dấu '+(index+1)+', '+pinTitle(item).toLowerCase()+'. Kéo hoặc bấm phím mũi tên để dời'} style={{left:item.x*100+'%',top:item.y*100+'%'}} onPointerDown={event=>down(event,index)} onKeyDown={event=>keys(event,index)} onClick={()=>setAt(index)}>{index+1}{live&&index===at&&<em aria-hidden="true">{colourDot(item.colour.hex)}{item.colour.name}</em>}</button>)}</div></section>
  <div className="cl-formula-say"><h2 tabIndex={-1} data-page-title>{lost&&pins.length<2?'Chạm vào từng món':'Kéo dấu tới đúng món'}</h2><p>{lost&&!pins.length?'Trang chưa tự nhận ra món nào. Chạm vào áo, quần, giày trong ảnh để đặt dấu.':pins.length<MOST?'Chạm chỗ khác trên ảnh để thêm món.':'Đã đủ năm món.'}</p></div>
  {pin&&<div className="cl-copy-tune" role="group" aria-label={'Món '+(at+1)}><b aria-hidden="true">{at+1}</b><ClothingPick small label={'Loại của món '+(at+1)} value={pin.kindId} choices={choices} groups={GARMENT_GROUPS.filter(group=>choices.some(choice=>choice.group===group.id))} say={kindOf(pin.kindId).word} tone="card" onChange={kindId=>change(at,{kindId})}/><ClothingPick small columns label={'Màu của món '+(at+1)} value={pin.colour.name} choices={COLOUR_CHOICES} say={pin.colour.name} mark={colourDot(pin.colour.hex)} tone="card" onChange={name=>change(at,{colour:named(name)})}/><button type="button" className="cl-round" aria-label={'Bỏ món '+(at+1)} onClick={()=>{onChange(pins.filter((_,index)=>index!==at));setAt(Math.max(0,at-1));}}><Trash2 size={20} strokeWidth={2.1}/></button></div>}
  <div className="cl-bar"><button type="button" className="cl-button is-sun" disabled={!pins.length} onClick={onDone}>Tìm trong tủ của tôi</button></div>
 </section>;
}

type Props={who:ClothingWearer;/** Ảnh đang ghép; chưa chọn thì trang bày ảnh mẫu. */shot:CopyShot|null;closet:ClothingPiece[];wardrobe:ClothingWardrobe;/** Bộ trang tự ghép quanh một món, để thêm phần ảnh không chụp tới. */complete:(must:string)=>ClothingSelection|null;onShot:(shot:CopyShot)=>void;onLook:(selection:ClothingSelection)=>void;onBuy:(kindId:string,colour:Colour)=>void;onRoll:()=>void;onBack:()=>void};
/** Ghép lại từ ảnh bạn thích: ảnh một bên, đồ trong tủ của mình một bên, nói rõ món nào còn thiếu. */
export function ClothingCopyPage({who,shot,closet,wardrobe,complete,onShot,onLook,onBuy,onRoll,onBack}:Props){
 const library=useRef<HTMLInputElement>(null),run=useRef(0),[fix,setFix]=useState(-1),[quick,setQuick]=useState(''),[slow,setSlow]=useState(false),[error,setError]=useState(''),now=shot||SAMPLES[who],own=!!shot,owned=closet.some(piece=>piece.kind!=='none'&&wardrobe[piece.id]);
 useEffect(()=>{let live=true;void cutter().then(({canCut,warmCutter})=>{if(live&&canCut())void warmCutter();});return()=>{live=false;run.current=-1;void cutter().then(({closeCutter})=>closeCutter());};},[]);
 useEffect(()=>()=>{if(quick)URL.revokeObjectURL(quick);},[quick]);
 // Đổi ảnh hay ra vào chỗ sửa dấu thì về đầu trang.
 const page=useRef<HTMLDivElement>(null),fixing=fix>=0,first=useRef(true);
 useEffect(()=>{if(first.current){first.current=false;return;}page.current?.closest('.mini-app-scroll')?.scrollTo({top:0});},[fixing,shot?.url]);
 const key=JSON.stringify([now.pins.map(pin=>[pin.kindId,pin.colour.hex]),wardrobe,who,closet.length]),{rows,made}=useMemo(()=>{
  const samples=closet.filter(piece=>piece.kind!=='none'),rows=matchOutfit({pins:now.pins,closet:samples,wardrobe}),bare=copySelection({rows,samples}),full=bare.ready||!bare.selection.top?bare:copySelection({rows,samples,fill:complete(bare.selection.top)});return {rows,made:full};
  // eslint-disable-next-line react-hooks/exhaustive-deps -- key gom đủ những gì làm kết quả đổi
 },[key]);
 const choose=async(input:HTMLInputElement)=>{
  const file=input.files?.[0];input.value='';if(!file)return;const turn=++run.current;setError('');setSlow(false);setQuick(URL.createObjectURL(file));const late=window.setTimeout(()=>{if(run.current===turn)setSlow(true);},1800);
  try{const next=await readShot(file,who);if(run.current!==turn){URL.revokeObjectURL(next.url);return;}onShot(next);setFix(next.pins.length?-1:0);}
  catch{if(run.current===turn)setError('Chưa đọc được ảnh này. Chọn ảnh JPG, PNG, WebP hoặc HEIC dưới 40 MB.');}
  finally{window.clearTimeout(late);if(run.current===turn)setQuick('');}
 };
 const input=<input ref={library} type="file" accept="image/*" hidden aria-label="Chọn ảnh bạn thích" onChange={event=>void choose(event.currentTarget)}/>,pick=()=>library.current?.click();
 if(fixing&&shot&&!quick)return <div ref={page}>{input}<CopyFix key={shot.url} shot={shot} who={who} start={fix} onChange={pins=>onShot({...shot,pins})} onDone={()=>setFix(-1)}/></div>;
 const lack=rows.filter(row=>row.grade==='swap'||row.grade==='none'),want=lack.find(row=>row.pin.kindId&&row.slot!=='bag')||lack[0],extra=made.added.map(slot=>({top:'áo',bottom:who==='nam'?'quần':'phần dưới',shoes:'giày'}[slot]||'')).join(' và ');
 return <div ref={page}><section className="cl-copy">{input}
  <section className="cl-stage cl-copy-stage"><header><ClothingBack onBack={onBack}/></header>
   {quick?<div className="cl-copy-shot"><span className="cl-copy-view is-quick"><img src={quick} alt="Ảnh bạn vừa chọn"/></span></div>
    :own?<button type="button" className="cl-copy-shot" aria-label="Sửa dấu trên ảnh" onClick={()=>setFix(0)}><ShotView shot={now} label=""/><span className="cl-round" aria-hidden="true"><Maximize2 size={19} strokeWidth={2.3}/></span></button>
    :<div className="cl-copy-shot"><ShotView shot={now} label="Ảnh mẫu"/><em className="cl-copy-tag">Ảnh mẫu</em></div>}
   <div className="cl-copy-own" data-tone="sky">{quick?<span className="cl-copy-wait" role="status">{slow?'Lần đầu cần tải thêm khoảng 1 MB…':'Đang tìm món giống…'}</span>:made.selection.top||made.selection.shoes?<OutfitFit selection={made.selection as ClothingSelection} catalog={closet} label="Bộ ghép từ tủ của bạn"/>:<span className="cl-copy-wait">Đặt dấu lên áo để ghép cả bộ.</span>}<em className="cl-copy-tag" data-ink>{owned?'Tủ của bạn':'Đồ mẫu'}</em></div>
  </section>
  <div className="cl-formula-say"><h2 tabIndex={-1} data-page-title aria-live="polite">{quick?'Đang đọc ảnh':!own&&!owned?'Ghép lại từ ảnh bạn thích':owned?copyTitle(rows):'Ảnh có '+rows.length+' món'}</h2><p>{error||(quick?'Ảnh nằm nguyên trên máy của bạn.':!owned?'Ghi vài món đang có, trang sẽ tìm món giống trong tủ của bạn.':own?extra?'Ảnh không chụp tới '+extra+' nên trang chọn thêm cho đủ bộ.':'Món nào nhận nhầm, chạm vào đó để sửa.':'Đây là ảnh mẫu. Chọn tấm bạn đã lưu để ghép thật.')}</p></div>
  {!quick&&<ol className="cl-copy-rows">{rows.map((row,index)=>{const miss=owned&&(row.grade==='swap'||row.grade==='none'),body=<><b aria-hidden="true">{index+1}</b><span><strong>{pinTitle(row.pin)}</strong><small>{owned?copyNote(row,row.piece?garmentShort(row.piece).toLowerCase():''):'Chưa ghi trong tủ'}</small></span></>;return <li key={index} data-miss={miss||undefined} data-blank={!owned||undefined}>{own?<button type="button" aria-label={'Sửa món '+(index+1)+', '+pinTitle(row.pin).toLowerCase()} onClick={()=>setFix(index)}>{body}<Pencil size={18} strokeWidth={2.1} aria-hidden="true"/></button>:<div>{body}</div>}</li>;})}</ol>}
  {!quick&&owned&&own&&want&&<button type="button" className="cl-go" onClick={()=>onBuy(want.pin.kindId,want.pin.colour)}><ShoppingBag size={20} strokeWidth={2.1}/><span>Có nên mua {pinTitle(want.pin).toLowerCase()}?<small>Ghép thử với tủ đang có</small></span><ChevronRight size={19} strokeWidth={2.1}/></button>}
  <div className="cl-bar">{quick?<button type="button" className="cl-button is-card" onClick={()=>{run.current++;setQuick('');}}>Thôi, để sau</button>:own?<>{owned?made.ready&&<button type="button" className="cl-button is-sun" onClick={()=>onLook(made.selection as ClothingSelection)}>Xem kỹ bộ này</button>:<button type="button" className="cl-button is-sun" onClick={onRoll}>Điểm danh tủ đồ</button>}<button type="button" className="cl-button is-card" onClick={pick}><Images size={20} strokeWidth={2.1}/>Ảnh khác</button></>:<><button type="button" className="cl-button is-sun" onClick={pick}><Images size={20} strokeWidth={2.2}/>Chọn ảnh đã lưu</button>{!owned&&<button type="button" className="cl-button is-card" onClick={onRoll}>Điểm danh tủ đồ</button>}</>}</div>
  <p className="cl-note">Ảnh được đọc ngay trên máy của bạn, không gửi đi đâu và không lưu lại. Màu trong ảnh có thể lệch vì ánh sáng.</p>
 </section></div>;
}
