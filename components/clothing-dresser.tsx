'use client';
import {useEffect,useLayoutEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {RotateCw,WifiOff} from 'lucide-react';
import type {ClothingPiece,ClothingSelection,ClothingWearer} from '../content/clothing-catalog';
import {dressFigure,dyeOf,readSheet,type DresserLayer,type DresserSheet} from '../lib/clothing-dresser.mjs';
import {DRESSER_ANGLES,dresserLabel,dresserPlan} from '../lib/clothing-dresser-kit.mjs';
import {OutfitFit} from './clothing-fit';
import {useGarmentImage} from './garment-images';

/* Người mẫu mặc đồ của bạn. Máy tải đúng những lớp của bộ đang xem, tự nhuộm theo màu đã ghi rồi chồng lại trên một tấm canvas.
   Không gửi gì đi đâu, không lưu gì xuống máy; mất mạng thì bày hình phẳng như cũ và nói một câu. */
type Raw={data:Uint8ClampedArray;width:number;height:number};
type Plan=ReturnType<typeof dresserPlan>;
/** Hình đã ghép xong, gói trong một hàm vẽ: mảng điểm ảnh rất dài nên không đưa thẳng vào trạng thái của trang. */
type Figure=(board:HTMLCanvasElement)=>void;
const KEEP=44,raws=new Map<string,Promise<Raw>>();
async function pixels(src:string,width=0,height=0,tint=''):Promise<Raw>{
 const image=new Image();image.decoding='async';image.src=src;await image.decode();
 const canvas=document.createElement('canvas');canvas.width=width||image.naturalWidth;canvas.height=height||image.naturalHeight;
 const context=canvas.getContext('2d',{willReadFrequently:true});if(!context||!canvas.width)throw new Error('Máy này chưa vẽ được người mẫu.');
 context.imageSmoothingQuality='high';context.drawImage(image,0,0,canvas.width,canvas.height);
 // Túi của bạn: nhân màu đã ghi lên phôi trắng, giữ nguyên đường viền.
 if(tint){context.globalCompositeOperation='multiply';context.fillStyle=tint;context.fillRect(0,0,canvas.width,canvas.height);context.globalCompositeOperation='destination-in';context.drawImage(image,0,0,canvas.width,canvas.height);}
 const read=context.getImageData(0,0,canvas.width,canvas.height);canvas.width=canvas.height=0;return {data:read.data,width:read.width,height:read.height};
}
/** Vài trình duyệt chống theo dõi trả về điểm ảnh giả khi đọc canvas: thử một ô màu biết trước, không đúng thì dùng hình phẳng. */
let honest:boolean|undefined;
function readable(){
 if(honest===undefined){const canvas=document.createElement('canvas');canvas.width=canvas.height=2;const context=canvas.getContext('2d',{willReadFrequently:true});if(context){context.fillStyle='#2f8fcf';context.fillRect(0,0,2,2);const [r,g,b]=context.getImageData(0,0,1,1).data;honest=Math.abs(r-47)+Math.abs(g-143)+Math.abs(b-207)<24;}else honest=false;}
 return honest;
}
/** Mỗi tệp chỉ giải nén một lần; giữ lại chừng bốn mươi tệp vừa dùng để đổi món là thấy ngay. */
function raw(src:string){
 const known=raws.get(src);if(known){raws.delete(src);raws.set(src,known);return known;}
 const fresh=pixels(src);raws.set(src,fresh);fresh.catch(()=>raws.delete(src));while(raws.size>KEEP)raws.delete(raws.keys().next().value!);return fresh;
}
async function figureOf(plan:Plan,bag:string,step:number,ghost:boolean):Promise<Figure>{
 if(!readable())throw new Error('Máy này chưa vẽ được người mẫu.');
 const sheets=new Map<string,DresserSheet>();await Promise.all(plan.layers.map(async layer=>{sheets.set(layer.key,readSheet((await raw(layer.src)).data,layer));}));
 const layers:DresserLayer[]=plan.layers.map(layer=>({sheet:sheets.get(layer.key)!,role:layer.role,dye:layer.hex?dyeOf(ghost?'#ffffff':layer.hex,layer.middle as [number,number]):undefined,bare:layer.bare,under:(layer.under||[]).flatMap((key:string)=>sheets.get(key)||[]),open:layer.open,into:sheets.get(layer.into||''),reach:layer.reach,lift:layer.lift,over:sheets.get(layer.over||''),grip:layer.grip}));
 const held=plan.carried;
 if(held&&(held.src||bag)){const w=Math.round(held.width/2)*2,h=Math.round(held.width*held.ratio/2)*2,{data}=await pixels(held.src||bag,w,h,held.tint);layers.push({sheet:readSheet(data,{box:[Math.round(held.x-w/2),held.y-6,w,h],coloured:true}),role:'bag',front:held.free?undefined:held.front});}
 const {width,height,data}=dressFigure(layers,{step,ghost});
 return board=>{board.width=width;board.height=height;const context=board.getContext('2d');if(!context)return;const image=context.createImageData(width,height);image.data.set(data);context.putImageData(image,0,0);};
}

type Outfit={who:ClothingWearer;pieces:ClothingPiece[];tuck:boolean|null};
const keyOf=({who,pieces,tuck}:Outfit,angle:number)=>[who,angle,tuck,...pieces.map(piece=>[piece.id,piece.hex,piece.like,piece.make,piece.photo].join())].join('|');
/** Hình của một bộ ở một góc. Đổi món thì hình cũ đứng yên tới khi hình mới xong, không chớp. */
function useFigure(outfit:Outfit,{angle=0,step=1,ghost=false,wait=false}:{angle?:number;step?:number;ghost?:boolean;wait?:boolean}={}){
 const bag=outfit.pieces.find(piece=>piece.slot==='bag'),photo=useGarmentImage(bag?.photo),lost=!!bag?.photo&&photo.state==='missing';
 const key=keyOf(outfit,angle)+(lost?'|phoi':'')+'|'+(photo.url||'');
 // eslint-disable-next-line react-hooks/exhaustive-deps -- key đã gồm đủ món, màu, góc nhìn và ảnh túi
 const plan=useMemo(()=>dresserPlan({who:outfit.who,tuck:outfit.tuck,angle,pieces:lost?outfit.pieces.map(piece=>piece.slot==='bag'?{...piece,photo:undefined}:piece):outfit.pieces}),[key]);
 const [shown,setShown]=useState<{key:string;figure:Figure;angle:number}|null>(null),[missed,setMissed]=useState(''),[turn,setTurn]=useState(0),hold=wait||!!bag?.photo&&photo.state==='loading';
 useEffect(()=>{
  if(hold)return;let live=true;
  figureOf(plan,photo.url||'',step,ghost).then(figure=>{if(live){setShown({key,figure,angle});setMissed('');}},()=>{if(live)setMissed(key);});
  return()=>{live=false;};
 },[plan,hold,step,ghost,turn,key,angle,photo.url]);
 return {plan,figure:shown?.figure||null,side:shown?.angle===1,fresh:shown?.key===key,missed:missed===key,retry:()=>{setMissed('');setTurn(value=>value+1);}};
}
function Painted({figure}:{figure:Figure|null}){
 const canvas=useRef<HTMLCanvasElement>(null);
 // Vẽ trước khi trình duyệt hiện khung mới, để hình và chỗ đứng đổi cùng lúc.
 useLayoutEffect(()=>{if(canvas.current&&figure)figure(canvas.current);},[figure]);
 return <canvas ref={canvas} aria-hidden="true"/>;
}

/** Người mẫu đứng trên sân khấu của Phối đồ: vuốt ngang hoặc bấm nút tròn để xoay. `ghost`: bóng nhạt khi tủ còn trống. */
export function DresserStage({who,pieces,tuck,selection,catalog,ghost=false,children,onReady}:Outfit&{selection:ClothingSelection;catalog:ClothingPiece[];ghost?:boolean;children?:ReactNode;/** Hình đã hiện: lúc này mới tải tiếp những hình nhỏ. */onReady?:()=>void}){
 const [angle,setAngle]=useState(0),from=useRef<{x:number;y:number}|null>(null),outfit={who,pieces,tuck},{figure,side,fresh,missed,retry}=useFigure(outfit,{angle,ghost}),turn=(by:number)=>setAngle(value=>(value+by+DRESSER_ANGLES.length)%DRESSER_ANGLES.length);
 const key=keyOf(outfit,0),tell=useRef(onReady);
 useEffect(()=>{tell.current=onReady;});
 // Hình đầu xong rồi mới tải sẵn hai góc còn lại, để vuốt là xoay ngay.
 useEffect(()=>{if(!fresh||ghost)return;tell.current?.();const timer=window.setTimeout(()=>{for(const next of [0,1,2])for(const layer of dresserPlan({who,pieces,tuck,angle:next}).layers)void raw(layer.src).catch(()=>{});},350);return()=>window.clearTimeout(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- key thay cho danh sách món
 },[fresh,key,ghost]);
 if(missed&&!figure)return <><div className="cl-dress is-flat"><OutfitFit selection={selection} catalog={catalog} eager/></div><p className="cl-dress-lost" role="status"><WifiOff size={18} strokeWidth={2.2} aria-hidden="true"/><span>Chưa tải được người mẫu</span><button type="button" onClick={retry}>Thử lại</button></p>{children}</>;
 return <><div className="cl-dress" role="img" aria-label={ghost?'Dáng người mẫu, chưa mặc đồ của bạn':dresserLabel(pieces,angle)} data-ready={!!figure||undefined} data-busy={!fresh||undefined} data-ghost={ghost||undefined} data-side={side||undefined}
  onPointerDown={event=>{from.current={x:event.clientX,y:event.clientY};}} onPointerCancel={()=>{from.current=null;}} onPointerUp={event=>{const start=from.current;from.current=null;if(!start||ghost)return;const across=event.clientX-start.x,down=event.clientY-start.y;if(Math.abs(across)>32&&Math.abs(across)>Math.abs(down)*1.4)turn(across<0?1:-1);}}><Painted figure={figure}/></div>
  {!ghost&&<button type="button" className="cl-round cl-dress-turn" aria-label={'Xoay người mẫu, đang nhìn từ '+DRESSER_ANGLES[angle].toLowerCase()} onClick={()=>turn(1)}><RotateCw size={21} strokeWidth={2.2}/></button>}{children}</>;
}

/** Người mẫu trên bìa “Lựa chọn”: luôn nhìn thẳng và mặc đúng bộ đang gợi ý. Lướt qua nhiều bộ liền tay thì chờ dừng lại rồi mới vẽ; máy không vẽ được thì bày hình phẳng của đúng bộ đó. */
export function DresserFront({who,pieces,selection,catalog}:{who:ClothingWearer;pieces:ClothingPiece[];selection:ClothingSelection;catalog:ClothingPiece[]}){
 const next=keyOf({who,pieces,tuck:null},0),[calm,setCalm]=useState({key:next,who,pieces});
 useEffect(()=>{if(calm.key===next)return;const timer=window.setTimeout(()=>setCalm({key:next,who,pieces}),160);return()=>window.clearTimeout(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- khoá đã gồm bên nam hay nữ và danh sách món
 },[next,calm.key]);
 const {figure,missed}=useFigure({who:calm.who,pieces:calm.pieces,tuck:null});
 return <span className={'cl-front-figure'+(missed?' is-flat':'')} data-ready={missed||!!figure||undefined} aria-hidden="true">{missed?<OutfitFit selection={selection} catalog={catalog} bag={false} eager/>:<Painted figure={figure}/>}</span>;
}

/** Hình nhỏ của một bộ khác trong tủ; chờ hình lớn xong mới vẽ. */
export function DresserThumb({wait,...outfit}:Outfit&{wait:boolean}){const {figure}=useFigure(outfit,{step:4,wait});return <span data-ready={!!figure||undefined}><Painted figure={figure}/></span>;}
