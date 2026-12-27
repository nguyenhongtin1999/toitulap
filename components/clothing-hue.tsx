'use client';
/* eslint-disable @next/next/no-img-element -- ảnh người dùng vừa chụp, chỉ nằm trong bộ nhớ của trang */
import {useEffect,useRef,useState,type CSSProperties,type KeyboardEvent,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {ArrowUpRight,Camera,Check,Glasses,Images,Move,RefreshCw,Sun,SunDim,Undo2} from 'lucide-react';
import {type ClothingPiece,type ClothingWearer} from '../content/clothing-catalog';
import {faceSpot,headKept} from '../lib/clothing-copy.mjs';
import {HUE_ROUNDS,hueOf,huePieces,hueSay} from '../lib/clothing-hue.mjs';
import {ClothingBack} from './clothing-detail';
import {GarmentTile} from './clothing-fit';
import type {ClothingWardrobe} from './clothing-now';
import type {ClothingHue} from './use-clothing-day';

type Colour={name:string;hex:string};
type Spot={x:number;chin:number;w:number};
type Face={url:string;/** Cao chia ngang của ảnh. */ratio:number;spot:Spot;found:boolean;/** Mặt trong ảnh hơi tối. */dim:boolean};
const cutter=()=>import('../lib/garment-cutter');
const SAMPLE:Record<ClothingWearer,Face>={nu:{url:'/clothing-assets/guong-mat-nu.webp',ratio:498/560,spot:{x:.535,chin:.625,w:.33},found:true,dim:false},nam:{url:'/clothing-assets/guong-mat-nam.webp',ratio:498/560,spot:{x:.46,chin:.59,w:.32},found:true,dim:false}};
/** Khung chân dung: ngang chia cao, mặt rộng chừng này phần khung, cằm nằm ở độ cao này. */
const ASPECT=.62,FACE=.43,CHIN=.5,Y=100/ASPECT;
/** Nếp vải đậm hơn hoặc sáng hơn màu vải một chút. */
function fold(hex:string){const part=[1,3,5].map(at=>parseInt(hex.slice(at,at+2),16)),dark=part[0]*.3+part[1]*.59+part[2]*.11<70;return 'rgb('+part.map(value=>Math.round(dark?value+(255-value)*.16:value*.86)).join(' ')+')';}
/** Mảnh vải phẳng che kín áo đang mặc, để chỉ còn màu đang thử nằm cạnh mặt. */
const Drape=({hex}:{hex:string})=><svg viewBox={'0 0 100 '+Y.toFixed(2)} fill="none" aria-hidden="true"><path d={'M-1 93C12 87 24 83 32 76C38 89 62 89 68 76C76 83 88 87 101 93V'+(Y+1).toFixed(1)+'H-1Z'} fill={hex}/><path d={'M50 93V'+Y.toFixed(1)+'M31 86C27 112 28 138 25 '+Y.toFixed(1)+'M69 86C73 112 72 138 75 '+Y.toFixed(1)} stroke={fold(hex)} strokeWidth="1.300" strokeLinecap="round"/></svg>;
function Portrait({face,hex,children}:{face:Face;hex:string;children?:ReactNode}){
 const w=FACE/face.spot.w,h=w*face.ratio*ASPECT;
 return <span className="cl-hue-face"><img src={face.url} alt="" draggable={false} style={{width:w*100+'%',left:(.5-face.spot.x*w)*100+'%',top:(CHIN-face.spot.chin*h)*100+'%'}}/><Drape hex={hex}/>{children}</span>;
}
/** Khi bộ tách nền cắt mất tóc: giữ nguyên ảnh gốc quanh khuôn mặt rồi cho mờ dần ra nền trung tính, còn hơn một mái tóc bị xén. */
function softPortrait(photo:HTMLCanvasElement,spot:Spot){
 const canvas=document.createElement('canvas'),{width,height}=photo,face=spot.w*width,edge=face*.3;canvas.width=width;canvas.height=height;const pen=canvas.getContext('2d')!,fade=pen.createRadialGradient(0,0,.6,0,0,1);fade.addColorStop(0,'#000');fade.addColorStop(1,'#0000');
 pen.drawImage(photo,0,0);pen.globalCompositeOperation='destination-in';pen.save();pen.translate(spot.x*width,spot.chin*height-face*.72);pen.scale(face*1.3,face*1.5);pen.fillStyle=fade;pen.fillRect(-60,-60,120,120);pen.restore();
 // Mặt nằm sát mép ảnh thì mép đó cũng mờ đi, không để lộ một đường cắt thẳng.
 pen.globalCompositeOperation='destination-out';for(const [x0,y0,x1,y1] of [[0,0,edge,0],[width,0,width-edge,0],[0,0,0,edge]]){const line=pen.createLinearGradient(x0,y0,x1,y1);line.addColorStop(0,'#000');line.addColorStop(1,'#0000');pen.fillStyle=line;pen.fillRect(0,0,width,height);}
 return canvas;
}
/** Đọc ảnh ngay trên máy, bỏ nền rồi tìm khuôn mặt để đặt sẵn vào khung. */
async function readFace(file:File):Promise<Face>{
 const {openShot,cutWhole,canCut}=await cutter(),photo=await openShot(file),{width,height}=photo;let canvas=photo.canvas,spot:ReturnType<typeof faceSpot>=null;
 if(canCut())try{
  const shot=await cutWhole(photo);
  if(shot){
   const scale=240/Math.max(width,height),small=document.createElement('canvas');small.width=Math.max(1,Math.round(width*scale));small.height=Math.max(1,Math.round(height*scale));const pen=small.getContext('2d',{willReadFrequently:true})!;pen.imageSmoothingQuality='high';pen.drawImage(shot.cut,0,0,small.width,small.height);
   const {data}=pen.getImageData(0,0,small.width,small.height);spot=faceSpot(data,small.width,small.height);if(spot)canvas=headKept(data,small.width,small.height,spot)>.8?shot.cut:softPortrait(photo.canvas,spot);
  }
 }catch{/* không tìm được mặt: giữ ảnh gốc, người dùng tự đặt vào khung */}
 const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,canvas===photo.canvas?'image/jpeg':'image/webp',.9));if(!blob)throw new Error('canvas');
 return {url:URL.createObjectURL(blob),ratio:height/width,spot:spot||{x:.5,chin:.6,w:.36},found:!!spot,dim:!!spot&&spot.light<47};
}

/** Một ô màu trong bảng; lượt “như nhau” thì ô chia đôi. */
export const HueSwatch=({colours}:{colours:Colour[]})=><i className="cl-hue-dot" aria-hidden="true" style={{background:colours.length>1?'linear-gradient(135deg,'+colours[0].hex+' 50%,'+colours[1].hex+' 50%)':colours[0]?.hex} as CSSProperties}/>;
const low=(text:string)=>text.replace(/^./,letter=>letter.toLowerCase());

type Props={who:ClothingWearer;hue:ClothingHue|null;closet:ClothingPiece[];wardrobe:ClothingWardrobe;still:boolean;onSave:(choices:number[])=>void;onUse:(use:boolean)=>void;onClear:()=>void;onPiece:(piece:ClothingPiece)=>void;onBack:()=>void};
/** Màu hợp với bạn: tám lượt chọn giữa hai màu đặt cạnh chính khuôn mặt mình. Không chấm điểm, không xếp loại da. */
export function ClothingHuePage({who,hue,closet,wardrobe,still,onSave,onUse,onClear,onPiece,onBack}:Props){
 const camera=useRef<HTMLInputElement>(null),library=useRef<HTMLInputElement>(null),run=useRef(0),timer=useRef(0),from=useRef<{x:number;y:number;spot:Spot;id:number}|null>(null),frame=useRef<HTMLDivElement>(null);
 const [face,setFace]=useState<Face|null>(null),[step,setStep]=useState<'start'|'work'|'place'|'play'|'done'>(hue?'done':'start'),[picks,setPicks]=useState<number[]>([]),[picked,setPicked]=useState(-1),[error,setError]=useState(''),[slow,setSlow]=useState(false),[fresh,setFresh]=useState(false);
 useEffect(()=>{let live=true;void cutter().then(({canCut,warmCutter})=>{if(live&&canCut())void warmCutter();});return()=>{live=false;run.current=-1;window.clearTimeout(timer.current);void cutter().then(({closeCutter})=>closeCutter());};},[]);
 useEffect(()=>{const url=face?.url;return()=>{if(url)URL.revokeObjectURL(url);};},[face?.url]);
 // Sang bước mới thì về đầu trang và đọc tên bước, để không phải tự cuộn lên tìm.
 const page=useRef<HTMLDivElement>(null),first=useRef(true);
 useEffect(()=>{if(first.current){first.current=false;return;}const title=page.current?.querySelector<HTMLElement>('[data-page-title]');title?.focus({preventScroll:true});page.current?.closest('.mini-app-scroll')?.scrollTo({top:0});},[step]);
 const choose=async(input:HTMLInputElement)=>{
  const file=input.files?.[0];input.value='';if(!file)return;const turn=++run.current;setError('');setSlow(false);setStep('work');const late=window.setTimeout(()=>{if(run.current===turn)setSlow(true);},1800);
  try{const next=await readFace(file);if(run.current!==turn){URL.revokeObjectURL(next.url);return;}setFace(next);setPicks([]);setPicked(-1);setStep(next.found?'play':'place');}
  catch{if(run.current===turn){setStep('start');setError('Chưa đọc được ảnh này. Chụp lại hoặc chọn ảnh khác nhé.');}}
  finally{window.clearTimeout(late);}
 };
 const inputs=<><input ref={camera} type="file" accept="image/*" capture="user" hidden aria-label="Chụp chân dung" onChange={event=>void choose(event.currentTarget)}/><input ref={library} type="file" accept="image/*" hidden aria-label="Chọn ảnh chân dung" onChange={event=>void choose(event.currentTarget)}/></>;
 const round=picks.length,pair=HUE_ROUNDS[Math.min(round,HUE_ROUNDS.length-1)],sides=round%2?[1,0]:[0,1];
 const settle=(choice:number)=>{const next=[...picks,choice];setPicked(-1);setPicks(next);if(next.length===HUE_ROUNDS.length){setFace(null);setFresh(true);setStep('done');onSave(next);}};
 // Viền sáng lên một nhịp ở bên vừa chọn rồi mới sang lượt sau, để biết mình đã chạm trúng bên nào.
 const pick=(choice:number)=>{if(picked>=0)return;if(still){settle(choice);return;}setPicked(choice);window.clearTimeout(timer.current);timer.current=window.setTimeout(()=>settle(choice),240);};
 const move=(spot:Spot)=>setFace(now=>now&&{...now,spot:{x:Math.max(0,Math.min(1,spot.x)),chin:Math.max(.05,Math.min(1.05,spot.chin)),w:Math.max(.06,Math.min(.95,spot.w))}});
 const drag=(event:ReactPointerEvent)=>{const start=from.current,box=frame.current?.getBoundingClientRect();if(!start||start.id!==event.pointerId||!face||!box?.width)return;const w=FACE/start.spot.w;move({...start.spot,x:start.spot.x-(event.clientX-start.x)/(box.width*w),chin:start.spot.chin-(event.clientY-start.y)/(box.width*w*face.ratio)});};
 const keys=(event:KeyboardEvent)=>{const by:Record<string,[number,number]>={ArrowLeft:[.01,0],ArrowRight:[-.01,0],ArrowUp:[0,.01],ArrowDown:[0,-.01]},go=by[event.key];if(!go||!face)return;event.preventDefault();move({...face.spot,x:face.spot.x+go[0],chin:face.spot.chin+go[1]});};
 const board=(choices:number[],names=false)=><ol className="cl-hue-board" data-names={names||undefined}>{HUE_ROUNDS.map((_,index)=>{const colours=index<choices.length?hueOf(index,choices[index]):[];return <li key={index} data-empty={!colours.length||undefined}><HueSwatch colours={colours}/>{names&&<span>{colours.map((colour,order)=>order?low(colour.name):colour.name).join(', ')}</span>}{!names&&<span className="cl-hue-hidden">{colours.length?colours.map(colour=>colour.name).join(' và '):'Chưa chọn'}</span>}</li>;})}</ol>;
 if(step==='done'&&hue){
  const mine=huePieces(closet,wardrobe,hue) as ClothingPiece[],owned=closet.some(piece=>(piece.slot==='top'||piece.slot==='layer')&&piece.kind!=='none'&&wardrobe[piece.id]);
  return <section className="cl-hue" ref={page}>{inputs}
   <section className="cl-stage cl-hue-stage" data-tone="lilac"><header><ClothingBack onBack={onBack}/></header><h2 tabIndex={-1} data-page-title>Bảng màu của bạn</h2><p>{hueSay(hue.c)} Áo, khăn và lớp khoác nằm gần mặt thì ưu tiên những màu này.</p>{board(hue.c,true)}</section>
   {fresh&&<p className="cl-hue-gone" role="status"><Check size={18} strokeWidth={2.6}/>Đã lưu bảng màu trên máy này. Ảnh vừa chụp đã xoá.</p>}
   {owned&&<><div className="cl-line"><h2>Trong tủ của bạn</h2>{mine.length>0&&<span>{mine.length} món đúng màu</span>}</div>{mine.length?<div className="cl-hue-closet">{mine.map(piece=><button type="button" key={piece.id} aria-label={'Xem '+low(piece.name)+' trong Tủ đồ'} onClick={()=>onPiece(piece)}><span className="cl-tile" style={{'--tone':'var(--cl-card)'} as CSSProperties}><GarmentTile piece={piece}/></span></button>)}</div>:<p className="cl-formula-found">Tủ chưa có áo nào thuộc bảng màu này. Lần tới định mua, trang sẽ nhắc bạn.</p>}</>}
   <section className="cl-switches"><label className="cl-switch"><span>Ưu tiên khi gợi ý bộ mặc<small>Bộ đúng màu được đứng trước</small></span><input type="checkbox" role="switch" checked={!hue.off} onChange={event=>onUse(event.target.checked)}/></label></section>
   <div className="cl-bar"><button type="button" className="cl-button is-card" onClick={()=>{setFresh(false);setPicks([]);setStep('start');}}><RefreshCw size={19} strokeWidth={2.2}/>Làm lại</button><button type="button" className="cl-button is-card" onClick={()=>{setFresh(false);setPicks([]);setStep('start');onClear();}}>Xoá bảng màu</button></div>
   <p className="cl-note">Hai nghiên cứu của Đại học St Andrews ra hai kết quả khác nhau: <Source url="https://news.st-andrews.ac.uk/archive/not-always-back-in-black/">năm 2021</Source> cho rằng tông da quyết định màu áo hợp, <Source url="https://news.st-andrews.ac.uk/archive/the-eyes-have-it-2/">năm 2023</Source> lại thấy màu mắt mới quan trọng. Vì vậy trang không xếp loại da, chỉ giữ màu bạn tự thấy tươi hơn.</p>
  </section>;
 }
 if(step==='place'&&face)return <section className="cl-hue" ref={page}>{inputs}
  <section className="cl-stage cl-hue-stage" data-tone="lilac"><header><ClothingBack onBack={()=>setStep(face.found||picks.length?'play':'start')}/></header><h2 tabIndex={-1} data-page-title>Đặt mặt vào khung</h2>
   <div ref={frame} className="cl-hue-place" role="group" aria-label="Kéo ảnh hoặc bấm phím mũi tên để dời khuôn mặt" tabIndex={0} onKeyDown={keys} onPointerDown={event=>{if(!event.isPrimary)return;from.current={x:event.clientX,y:event.clientY,spot:face.spot,id:event.pointerId};event.currentTarget.setPointerCapture?.(event.pointerId);}} onPointerMove={drag} onPointerUp={()=>{from.current=null;}} onPointerCancel={()=>{from.current=null;}}><Portrait face={face} hex={HUE_ROUNDS[0][0].hex}><svg className="cl-hue-oval" viewBox={'0 0 100 '+Y.toFixed(2)} fill="none" aria-hidden="true"><ellipse cx="50" cy={CHIN*Y-29} rx="22.500" ry="29.500" strokeDasharray="4.200 3.600"/></svg></Portrait></div>
   <label className="cl-hue-zoom"><span>Phóng to</span><input type="range" min="1" max="12" step=".05" value={1/face.spot.w} aria-label="Phóng to khuôn mặt" onChange={event=>move({...face.spot,w:1/Number(event.target.value)})}/></label></section>
  <div className="cl-bar"><button type="button" className="cl-button is-sun" onClick={()=>{setFace({...face,found:true});setStep('play');}}>Khớp rồi, bắt đầu</button><button type="button" className="cl-button is-card" onClick={()=>camera.current?.click()}>Chụp lại</button></div>
  <p className="cl-note">Kéo ảnh cho cằm chạm mép vải, mặt vừa vòng nét đứt.</p></section>;
 if(step==='play'&&face)return <section className="cl-hue" ref={page}>{inputs}
  <section className="cl-stage cl-hue-stage" data-tone="lilac"><header><ClothingBack onBack={()=>{if(picks.length)setPicks(picks.slice(0,-1));else setStep('start');}}/><button type="button" className="cl-round" aria-label="Chỉnh khung mặt" onClick={()=>setStep('place')}><Move size={20} strokeWidth={2.2}/></button></header><h2 tabIndex={-1} data-page-title>Bên nào nhìn tươi hơn?</h2>
   <div className="cl-hue-pair" key={round}>{sides.map(side=><button type="button" key={side} data-picked={picked===side||undefined} data-dimmed={picked>=0&&picked<2&&picked!==side||undefined} aria-label={'Chọn '+low(pair[side].name)} onClick={()=>pick(side)}><Portrait face={face} hex={pair[side].hex}/><strong>{pair[side].name}</strong></button>)}</div>
   <div className="cl-hue-turn"><i role="progressbar" aria-label="Số lượt đã chọn" aria-valuemin={0} aria-valuemax={8} aria-valuenow={round}><b style={{width:round/HUE_ROUNDS.length*100+'%'}}/></i><p aria-live="polite">Lượt {Math.min(round+1,8)} trên 8. Khó chọn thì bấm</p><button type="button" onClick={()=>pick(2)}>Như nhau</button></div></section>
  {face.dim&&!round&&<p className="cl-hue-gone"><SunDim size={18} strokeWidth={2.3}/>Ảnh hơi tối. Đứng gần cửa sổ hơn rồi chụp lại sẽ dễ nhìn hơn.</p>}
  <section className="cl-hue-card"><h2>Bảng màu của bạn đang hiện dần</h2>{board(picks)}{round>0&&<button type="button" className="cl-pill" onClick={()=>setPicks(picks.slice(0,-1))}><Undo2 size={17} strokeWidth={2.2}/>Lượt trước</button>}</section>
 </section>;
 return <section className="cl-hue" ref={page}>{inputs}
  <section className="cl-stage cl-hue-stage" data-tone="lilac"><header><ClothingBack onBack={onBack}/></header><h2 tabIndex={-1} data-page-title>Màu hợp với bạn</h2><p>{step==='work'?slow?'Lần đầu cần tải thêm khoảng 1 MB…':'Đang đặt mặt bạn vào khung…':'Tám lượt, mỗi lượt hai màu đặt cạnh mặt. Bạn chọn bên nào nhìn tươi hơn.'}</p>
   <div className="cl-hue-pair is-demo" aria-hidden="true">{[HUE_ROUNDS[0][0],HUE_ROUNDS[7][1]].map(colour=><span key={colour.hex}><Portrait face={SAMPLE[who]} hex={colour.hex}/></span>)}</div></section>
  {error&&<p className="cl-hue-gone" role="alert">{error}</p>}
  <div className="cl-bar">{step==='work'?<button type="button" className="cl-button is-card" onClick={()=>{run.current++;setStep('start');}}>Thôi, để sau</button>:<><button type="button" className="cl-button is-sun" onClick={()=>camera.current?.click()}><Camera size={20} strokeWidth={2.2}/>Chụp một tấm</button><button type="button" className="cl-button is-card" onClick={()=>library.current?.click()}><Images size={20} strokeWidth={2.1}/>Ảnh có sẵn</button></>}</div>
  <ul className="cl-snap-tips"><li><Sun size={20} strokeWidth={2.1}/>Đứng cạnh cửa sổ ban ngày, tắt đèn vàng</li><li><Glasses size={20} strokeWidth={2.1}/>Bỏ kính râm và khẩu trang, vén tóc khỏi mặt</li><li><Camera size={20} strokeWidth={2.1}/>Tắt bộ lọc làm đẹp, nhìn thẳng</li></ul>
  <p className="cl-note">Ảnh nằm nguyên trên máy của bạn và bị xoá ngay khi xem xong. Trang không chấm điểm và không xếp loại da.</p>
 </section>;
}
const Source=({url,children}:{url:string;children:ReactNode})=><a href={url} target="_blank" rel="noopener noreferrer">{children}<ArrowUpRight size={13} strokeWidth={2.3} aria-hidden="true"/></a>;
