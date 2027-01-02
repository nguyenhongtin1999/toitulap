'use client';
/* eslint-disable @next/next/no-img-element -- ảnh người dùng vừa chọn và ảnh tĩnh có sẵn trong app */
import {useEffect,useRef,useState,type CSSProperties,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {ArrowRight,Brush,Camera,Check,ChevronDown,Images,Shirt,Sun} from 'lucide-react';
import {useBackStep} from './clothing-trail';
import {CLOTHING_OCCASIONS,type ClothingPiece,type ClothingWearer} from '../content/clothing-catalog';
import {GARMENT_GROUPS,garmentKind,garmentKinds,rankKinds} from '../lib/clothing-kinds.mjs';
import {ROLL_COLOURS} from '../lib/clothing-roll.mjs';
import {clothColour,snapName,snapPiece} from '../lib/clothing-snap.mjs';
import {wearerPiece} from '../lib/clothing-wearer.mjs';
import type {CutShot} from '../lib/garment-cutter';
import {GarmentPhoto} from './clothing-fit';
import {ClothingPick,type ClothingChoice} from './clothing-pick';
import {ClothingSnapFix,type SnapStroke} from './clothing-snap-fix';
import {useGarmentImage} from './garment-images';

type Kind=ReturnType<typeof garmentKinds>[number];
type Made={shot:CutShot;before:string;after:string;blob:Blob;ratio:number;strokes:SnapStroke[]};
const cutter=()=>import('../lib/garment-cutter');
export const colourDot=(hex:string)=><b className="cl-dot" style={{'--dot':hex} as CSSProperties}/>;
export const COLOUR_CHOICES:ClothingChoice[]=ROLL_COLOURS.map(({name,hex}:{name:string;hex:string})=>({id:name,title:name,mark:colourDot(hex)}));
/** Bóng một chiếc áo trong lúc chờ tách nền. */
const WAIT={WebkitMask:'url(/clothing-assets/cut/shape-top.webp) center/contain no-repeat',mask:'url(/clothing-assets/cut/shape-top.webp) center/contain no-repeat'};
/** Hình của một loại đồ trong bảng chọn: món mẫu cùng kiểu, chưa có món mẫu thì dáng chung tô màu nhạt. */
const kindMark=(kind:Kind,who:ClothingWearer)=><GarmentPhoto piece={wearerPiece(kind.like[who]||'',who) as ClothingPiece|null||{id:'own-mau',slot:kind.slot,name:kind.word,color:'',hex:'#b9b3a6',note:'',...(kind.kind?{kind:kind.kind}:{})}} eager/>;
export const kindChoices=(who:ClothingWearer):ClothingChoice[]=>garmentKinds(who).map(kind=>({id:kind.id,title:kind.word,group:kind.group,mark:kindMark(kind,who)}));
const list=(items:string[])=>items.length===CLOTHING_OCCASIONS.length?'Buổi nào cũng được':items.length?items.map((item,index)=>index?item.toLowerCase():item).slice(0,2).join(', ')+(items.length>2?' và '+(items.length-2)+' buổi nữa':''):'Chưa chọn';

async function finish(shot:CutShot){const {trimmed,packShot}=await cutter(),canvas=trimmed(shot),blob=await packShot(canvas);return {after:URL.createObjectURL(blob),blob,ratio:canvas.height/canvas.width};}
const beforeOf=(shot:CutShot)=>new Promise<string>(resolve=>shot.photo.canvas.toBlob(blob=>resolve(blob?URL.createObjectURL(blob):''),'image/jpeg',.8));
async function make(file:File):Promise<Made|null>{
 const {openShot,cutShot}=await cutter(),shot=await cutShot(await openShot(file));if(!shot)return null;
 const [before,done]=await Promise.all([beforeOf(shot),finish(shot)]);return {shot,before,strokes:[],...done};
}

/** Món đang treo trên thanh; giày và túi thì đứng trên kệ. */
function Stand({kind,children}:{kind:Kind|null;children:ReactNode}){
 const stand=kind?.slot==='shoes'||kind?.slot==='bag',clip=kind?.slot==='bottom';
 return <div className="cl-snap-after" data-kind={stand?'stand':clip?'clip':'hang'}>
  {!stand&&<svg viewBox={clip?'0 0 96 40':'0 0 30 34'} width={clip?96:30} height={clip?40:34} fill="none" aria-hidden="true">{clip?<path d="M40 10.500C40 5.500 43.600 3 48 3s8 2.800 8 7-3.200 5.600-5.600 7.400C48.700 18.700 48 20 48 22.500V27M6 27H90M14 27V39M82 27V39"/>:<path d="M7 10.500C7 5.500 10.600 3 15 3s8 2.800 8 7-3.200 5.600-5.600 7.400C15.700 18.700 15 20 15 22.500V33"/>}</svg>}
  {children}</div>;
}

type Props={who:ClothingWearer;group:string;/** Ảnh có đi theo tài khoản không, để nói đúng với người dùng. */cloud:boolean;left:number;host:Element|null;/** Món đang sửa; bỏ trống là thêm món mới. */edit?:ClothingPiece|null;/** Món đang nằm trong một bộ đã lưu: chỉ đổi được sang loại cùng nhóm. */fixed?:boolean;/** Chụp một món định mua: chỉ xem thử, chưa cất vào tủ. */trial?:boolean;onSave:(piece:ClothingPiece,photo:Blob|null)=>Promise<boolean>;onDone:(piece:ClothingPiece|null,count:number)=>void;onPlain:()=>void};
/** Chụp một món: nền tự biến mất, loại đồ và màu được điền sẵn, người dùng chỉ sửa chỗ chưa đúng. */
export function ClothingSnap({who,group,cloud,left,host,edit=null,fixed=false,trial=false,onSave,onDone,onPlain}:Props){
 const camera=useRef<HTMLInputElement>(null),library=useRef<HTMLInputElement>(null),run=useRef(0),jobs=useRef(new Map<File,Promise<Made|null>>()),urls=useRef(new Set<string>()),added=useRef<{last:ClothingPiece|null;count:number}>({last:null,count:0});
 const [files,setFiles]=useState<File[]>([]),[at,setAt]=useState(0),[step,setStep]=useState<'start'|'work'|'ready'|'lost'|'fix'>(edit?.photo?'ready':'start'),[made,setMade]=useState<Made|null>(null),[quick,setQuick]=useState(''),[error,setError]=useState(''),[slow,setSlow]=useState(false),[busy,setBusy]=useState(false);
 const [kindId,setKindId]=useState(edit?.make||''),[colour,setColour]=useState(edit?{name:edit.color,hex:edit.hex}:{name:'Trắng',hex:'#fafafa'}),[when,setWhen]=useState<string[]>(edit?.for||[]),[touched,setTouched]=useState(!!edit?.for),[days,setDays]=useState(false),[name,setName]=useState(edit?.name||'');
 const saved=useGarmentImage(edit?.photo),kind=garmentKind(kindId) as Kind|null,choices=kindChoices(who).filter(choice=>{const other=garmentKind(choice.id) as Kind;return !fixed||other.slot===edit?.slot&&(other.kind==='dress')===(edit?.kind==='dress');}),queue=files.length>1;
 const keepUrl=(url:string)=>{if(url)urls.current.add(url);return url;};
 useEffect(()=>{const mine=urls.current;let live=true;void cutter().then(({canCut,warmCutter})=>{if(live&&canCut())void warmCutter();});return()=>{live=false;run.current=-1;for(const url of mine)URL.revokeObjectURL(url);void cutter().then(({closeCutter})=>closeCutter());};},[]);
 const job=(file:File)=>{const known=jobs.current.get(file);if(known)return known;const next=make(file).then(item=>{if(item){keepUrl(item.before);keepUrl(item.after);}return item;});jobs.current.set(file,next);return next;};
 const fill=(item:Made)=>{
  const ranked=rankKinds(item.shot.guess,{labels:item.shot.labels,who,group,colour:item.shot.colour?.name,ratio:item.ratio,twoPart:item.shot.twoPart}) as Kind[],first=ranked.find(option=>choices.some(choice=>choice.id===option.id))||ranked[0];
  // Món đã có tên và loại thì giữ như người dùng đã ghi; món cũ chưa ghi loại thì đoán trong đúng nhóm của nó.
  if(!edit||!garmentKind(kindId)){setKindId(first.id);if(!touched)setWhen(first.for);}const seen=clothColour(item.shot.colour,edit&&garmentKind(kindId)?kindId:first.id);if(seen)setColour(seen);setMade(item);setDays(false);
 };
 const show=async(queued:File[],index:number)=>{
  const turn=++run.current,file=queued[index];setFiles(queued);setAt(index);setMade(null);setError('');setSlow(false);setStep('work');setQuick(keepUrl(URL.createObjectURL(file)));
  const late=window.setTimeout(()=>{if(run.current===turn)setSlow(true);},1800);
  try{const item=await job(file);if(run.current!==turn)return;if(item){fill(item);setStep('ready');}else setStep('lost');if(queued[index+1])void job(queued[index+1]).catch(()=>{});}
  catch(reason){if(run.current!==turn)return;setError(reason instanceof Error&&/[ăâđêôơưàáạảãèéẹẻẽìíịỉĩòóọỏõùúụủũỳýỵỷỹ]/i.test(reason.message)?reason.message:'');setStep('lost');}
  finally{window.clearTimeout(late);}
 };
 const pick=(input:HTMLInputElement)=>{const one=!!edit||trial,picked=[...input.files||[]].slice(0,Math.max(1,Math.min(one?1:20,one?1:left)));input.value='';if(picked.length)void show(picked,0);};
 const next=()=>{if(files[at+1])void show(files,at+1);else onDone(added.current.last,added.current.count);};
 const save=async(more:boolean)=>{
  if(!kind||busy||!made&&!edit?.photo)return;setBusy(true);
  const photo=made?crypto.randomUUID():edit!.photo!,piece=snapPiece({id:edit?.id||'own-'+crypto.randomUUID(),kindId:kind.id,who,colour,occasions:CLOTHING_OCCASIONS.map(item=>item.id).filter(item=>when.includes(item)),photo,ratio:made?made.ratio:edit!.ratio||1,name:edit&&name!==snapName(garmentKind(edit.make)||kind,edit.color)?name:''}) as ClothingPiece;
  const kept=await onSave(piece,made?.blob||null);if(run.current===-1)return;setBusy(false);if(!kept)return;added.current={last:piece,count:added.current.count+1};
  if(edit||trial){onDone(piece,1);return;}if(!more)next();
 };
 // Bảng chọn ảnh của máy chỉ mở được ngay trong cú chạm, nên mở trước rồi món vừa xong được cất song song.
 const again=()=>{camera.current?.click();void save(true).then(()=>setStep(now=>now==='ready'?'start':now));};
 const mended=async(shot:CutShot,strokes:SnapStroke[])=>{const turn=++run.current;try{const done=await finish(shot),before=await beforeOf(shot);if(run.current!==turn)return;keepUrl(done.after);keepUrl(before);setMade({shot,before,strokes,...done});const seen=clothColour(shot.colour,kindId);if(seen&&shot.colour?.name!==made?.shot.colour?.name)setColour(seen);}catch{/* giữ bản đang có */}setStep('ready');};
 const inputs=<><input ref={camera} type="file" accept="image/*" capture="environment" hidden aria-label="Chụp món đồ" onChange={event=>pick(event.currentTarget)}/><input ref={library} type="file" accept="image/*" multiple={!edit&&!trial} hidden aria-label="Chọn ảnh món đồ" onChange={event=>pick(event.currentTarget)}/></>;
 // Nút trở về trên thanh tiêu đề: đang sửa nét cắt thì về món vừa tách, còn lại thì đóng trang chụp, món nào đã thêm vẫn được tính.
 useBackStep(true,()=>{if(step==='fix')setStep('ready');else onDone(added.current.last,added.current.count);});
 if(step==='fix'&&made)return <ClothingSnapFix shot={made.shot} strokes={made.strokes} onDone={mended} onCancel={()=>setStep('ready')}/>;
 const /** Áo mẫu trong hình minh hoạ là áo của bên đang xem. */demo=(step:'truoc'|'sau')=>'/clothing-assets/chup-'+step+(who==='nam'?'-nam':'')+'.webp',picture=made?.after||saved.url,left0=made?.before||(step==='work'?quick:'');
 return <section className="cl-snap" data-step={step}>{inputs}
  <header><h2 tabIndex={-1} data-page-title>{edit?.photo?'Sửa món đồ':trial?'Chụp món định mua':'Chụp một tấm là xong'}</h2><p>{queue&&step!=='start'?'Món '+(at+1)+' trên '+files.length+'. Xem lại rồi thêm vào tủ.':edit?.photo?'Đổi loại, màu hay chụp lại tấm khác.':edit?'Ảnh mới sẽ thay hình của “'+edit.name+'”.':trial?'Chụp ở cửa hàng hay lưu ảnh trên mạng đều được. Món này chưa vào tủ.':'Nền tự biến mất, loại đồ và màu được điền sẵn.'}</p></header>
  {step==='start'?<>
   <div className="cl-snap-pair is-demo" aria-hidden="true"><div className="cl-snap-before"><img src={demo('truoc')} alt=""/></div><Stand kind={garmentKind('polo') as Kind}><img src={demo('sau')} alt=""/></Stand><i><ArrowRight size={24} strokeWidth={2.4}/></i></div>
   {left>0?<div className="cl-snap-go"><button type="button" className="cl-button is-sun" onClick={()=>camera.current?.click()}><Camera size={21} strokeWidth={2.2}/>Chụp ảnh</button><button type="button" className="cl-button is-card" onClick={()=>library.current?.click()}><Images size={20} strokeWidth={2.2}/>Chọn từ thư viện</button></div>:<p className="cl-snap-full">Tủ đã đủ 60 món tự thêm. Bỏ bớt món không còn mặc trong Tủ đồ rồi chụp tiếp.</p>}
   <ul className="cl-snap-tips"><li><Shirt size={20} strokeWidth={2.1}/>Trải phẳng hoặc treo lên, thấy trọn món</li><li><Sun size={20} strokeWidth={2.1}/>Đủ sáng, nền khác màu món đồ</li>{!edit&&!trial&&<li><Images size={20} strokeWidth={2.1}/>Chọn nhiều ảnh một lúc cũng được</li>}</ul>
   {!edit&&!trial&&<button type="button" className="cl-snap-plain" onClick={onPlain}>Thêm món không cần ảnh</button>}</>
  :<>
   <div className="cl-snap-pair" data-solo={!left0||undefined}>
    {left0&&<div className="cl-snap-before"><img src={left0} alt="Ảnh bạn vừa chọn"/>{step!=='work'&&<button type="button" className="cl-round" aria-label="Chụp lại tấm khác" onClick={()=>camera.current?.click()}><Camera size={20} strokeWidth={2.2}/></button>}</div>}
    <Stand kind={step==='lost'?garmentKind('tote') as Kind:kind}>{step==='work'?<span className="cl-snap-wait" role="status"><b style={WAIT} aria-hidden="true"/>{slow?'Lần đầu cần tải thêm khoảng 1 MB…':'Đang tách nền…'}</span>:step==='lost'?<span className="cl-snap-lost" role="status"><strong>{error?'Chưa đọc được ảnh':'Chưa thấy rõ món đồ'}</strong>{error||'Thử chụp gần hơn, đủ sáng, trên nền khác màu.'}</span>:picture?<img src={picture} alt={'Món đã tách nền: '+(kind?snapName(kind,colour.name):'')} style={{aspectRatio:String(1/(made?.ratio||edit?.ratio||1))}} data-tall={(made?.ratio||edit?.ratio||1)>1.2||undefined}/>:edit?<GarmentPhoto piece={edit} eager/>:null}
     {step==='ready'&&(made?<button type="button" className="cl-round" aria-label="Sửa nét cắt" onClick={()=>setStep('fix')}><Brush size={20} strokeWidth={2.2}/></button>:<button type="button" className="cl-round" aria-label="Chụp lại món này" onClick={()=>camera.current?.click()}><Camera size={20} strokeWidth={2.2}/></button>)}</Stand>
    {left0&&<i aria-hidden="true"><ArrowRight size={24} strokeWidth={2.4}/></i>}
   </div>
   {step==='ready'&&made&&made.shot.edge>.22&&<p className="cl-snap-edge">Món chạm mép ảnh nên có thể thiếu một góc. Bạn vẫn dùng được, hoặc chụp lại xa hơn một chút.</p>}
   {step==='ready'&&kind&&<div className="cl-snap-card">
    {edit&&<label><em>Tên</em><input value={name} maxLength={80} aria-label="Tên món đồ" onChange={event=>setName(event.target.value)}/></label>}
    <ClothingPick lead="Món này là" label="Loại đồ" value={kindId} choices={choices} groups={GARMENT_GROUPS.filter(item=>choices.some(choice=>choice.group===item.id))} say={kind.word} tone="sun" onChange={id=>{const chosen=garmentKind(id) as Kind;if(edit&&name===snapName(kind,colour.name))setName(snapName(chosen,colour.name));setKindId(id);if(!touched)setWhen(chosen.for);}}/>
    <ClothingPick columns lead="Màu" label="Màu món đồ" value={colour.name} choices={COLOUR_CHOICES} say={colour.name} mark={colourDot(colour.hex)} tone="sun" onChange={id=>{if(edit&&name===snapName(kind,colour.name))setName(snapName(kind,id));setColour(ROLL_COLOURS.find((item:{name:string})=>item.name===id)!);}}/>
    {!trial&&<button type="button" className="cl-blank is-row" aria-expanded={days} aria-label={'Hay mặc khi: '+list(when)} onClick={()=>setDays(!days)}><span>{list(when)}<ChevronDown size={18} strokeWidth={2.3} aria-hidden="true"/></span><em aria-hidden="true">Hay mặc khi</em></button>}
    {days&&<div className="cl-snap-days" role="group" aria-label="Những buổi hay mặc món này">{CLOTHING_OCCASIONS.map(({id})=><button type="button" key={id} aria-pressed={when.includes(id)} onClick={()=>{setTouched(true);setWhen(when.includes(id)?when.filter(item=>item!==id):[...when,id]);}}>{when.includes(id)&&<Check size={16} strokeWidth={3} aria-hidden="true"/>}{id}</button>)}</div>}
   </div>}
  </>}
  {step!=='start'&&host&&createPortal(<footer className="cl-snap-bar">{step==='ready'?<><button type="button" className="cl-button is-sun" disabled={busy} onClick={()=>void save(false)}>{edit?'Lưu thay đổi':busy?'Đang cất…':trial?'Xem với tủ của mình':'Thêm vào tủ'}</button>{!edit&&!trial&&(queue?<button type="button" className="cl-button is-card" disabled={busy} onClick={next}>Bỏ qua tấm này</button>:left>1&&<button type="button" className="cl-button is-card" disabled={busy} onClick={again}>Thêm và chụp tiếp</button>)}</>:step==='lost'?<><button type="button" className="cl-button is-sun" onClick={()=>camera.current?.click()}>Chụp lại</button>{queue&&files[at+1]?<button type="button" className="cl-button is-card" onClick={next}>Sang món kế</button>:<button type="button" className="cl-button is-card" onClick={()=>library.current?.click()}>Chọn ảnh khác</button>}</>:<button type="button" className="cl-button is-card" onClick={()=>onDone(added.current.last,added.current.count)}>Thôi, để sau</button>}</footer>,host)}
  <p className="cl-snap-note">{trial?'Tách nền ngay trên máy của bạn. Ảnh chỉ để xem thử, chưa cất ở đâu.':cloud?'Tách nền ngay trên máy của bạn. Bạn đang lưu Mặc gì vào tài khoản nên ảnh đã tách nền được cất riêng trong tài khoản đó.':'Tách nền ngay trên máy của bạn, ảnh không gửi đi đâu.'}</p>
 </section>;
}
