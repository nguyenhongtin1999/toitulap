'use client';
import {useEffect,useRef,useState} from 'react';
import {Check,Copy,Image as ImageIcon,PersonStanding,Scissors,Sparkles,WalletCards} from 'lucide-react';
import type {ClothingLook,ClothingPiece} from '../content/clothing-catalog';
import type {HairStyle} from '../content/clothing-hair';
import type {ClothingPose} from '../content/clothing-poses';
import {wornFigure} from '../content/clothing-worn';
import {LOOK_CARD,lookCardFile} from '../lib/clothing-card';
import {clothingLookTone} from '../lib/clothing-fit.mjs';
import {isAoDai} from '../lib/clothing-kinds.mjs';
import {effectiveClothing} from '../lib/clothing-os.mjs';
import {GROUND,lookPrompt,promptBackdrops,promptText} from '../lib/clothing-prompt.mjs';
import {loadGarmentPhoto} from '../lib/garment-photos';
import {ClothingCardPage} from './clothing-card-page';
import {ClothingBack} from './clothing-detail';

/* Khoe bộ này: tấm thẻ có tên từng món để gửi bạn bè, và câu lệnh để dán vào công cụ tạo ảnh. Cả hai đều làm ngay trên máy. */
/** Hai ô dưới phần phụ kiện của trang một bộ. */
export const ShareTiles=({onCard,onPrompt}:{onCard:()=>void;onPrompt:()=>void})=><><div className="cl-line"><h2>Khoe bộ này</h2></div><div className="cl-corners" role="group" aria-label="Khoe bộ này"><button type="button" data-tone="pink" onClick={onCard}><WalletCards size={22} strokeWidth={2} aria-hidden="true"/><strong>Thẻ outfit</strong><small>Lưu ảnh, gửi bạn bè</small></button><button type="button" data-tone="sky" onClick={onPrompt}><Sparkles size={22} strokeWidth={2} aria-hidden="true"/><strong>Câu lệnh cho AI</strong><small>Chép để tạo ảnh</small></button></div></>;

const PAPERS:Record<string,string>={pink:'#ffbfd3',rose:'#ff9fbf',sky:'#bcd5ff',lime:'#dcebad',lilac:'#ddd0ff',peach:'#ffbf80',mint:'#b9e8d8',sun:'#ffd43a'},WORDS=GROUND as Record<string,string>;
/** Thẻ outfit: nền theo màu của bộ, đổi được. Người mẫu chỉ lên thẻ khi vẫn đeo đủ những phụ kiện đang có trên hình. */
export function ClothingLookCardPage({look,extras,catalog,owner,cloud,onBack}:{look:ClothingLook;extras:string[];catalog:ClothingPiece[];owner:string;cloud:boolean;onBack:()=>void}){
 const own=clothingLookTone(look.id) as string,papers=['rose','sky','lime','lilac','peach','mint','sun'].map(tone=>tone==='rose'&&own==='pink'?'pink':tone),[tone,setTone]=useState(papers.includes(own)?own:'sky');
 const figure=(look.extras||[]).every(id=>extras.includes(id))?wornFigure(look.id):null,names=(effectiveClothing(look.selection,catalog) as ClothingPiece[]).map(piece=>piece.name).join(', ').toLowerCase();
 return <ClothingCardPage title="Thẻ outfit" cardKey={JSON.stringify([look.id,look.title,look.selection,extras,tone])} make={()=>lookCardFile({title:look.title,who:look.who||'nu',panel:PAPERS[tone],figure,selection:look.selection,extras},catalog,id=>loadGarmentPhoto(owner,id,cloud))} size={LOOK_CARD} file="the-outfit.jpg" share={look.title} alt={'Thẻ outfit '+look.title+': '+names} note="Thẻ vẽ ngay trên máy của bạn, chỉ gửi đi khi bạn bấm gửi, không kèm tên hay tài khoản." onBack={onBack}>
  <div className="cl-card-papers" role="group" aria-label="Màu nền của thẻ">{papers.map(id=><button type="button" key={id} aria-label={'Nền '+WORDS[id]} aria-pressed={id===tone} onClick={()=>setTone(id)}><i style={{background:PAPERS[id]}}/></button>)}</div>
 </ClothingCardPage>;
}

const PARTS=[['dang','Dáng'],['do','Đồ'],['toc','Tóc'],['may','Máy']] as const;
/** Câu lệnh cho AI: đoạn chữ ghép sẵn từ bộ đang xem, đổi được dáng, tóc và nền. App không gửi gì đi, người dùng tự chép và tự dán. */
export function ClothingPromptPage({look,extras,catalog,poses,hairs,onBack}:{look:ClothingLook;extras:string[];catalog:ClothingPiece[];/** Những dáng và kiểu tóc hợp với bộ, hợp nhất đứng trước. */poses:ClothingPose[];hairs:HairStyle[];onBack:()=>void}){
 const [turn,setTurn]=useState({pose:0,hair:0,place:0}),[said,setSaid]=useState(''),[done,setDone]=useState(false),text=useRef<HTMLParagraphElement>(null),timer=useRef(0);
 const pieces=effectiveClothing(look.selection,catalog) as ClothingPiece[],pose=poses[turn.pose%poses.length],hair=hairs[turn.hair%hairs.length],places=promptBackdrops({tone:clothingLookTone(look.id),aodai:pieces.some(isAoDai),mirror:!pose.shot}),place=places[turn.place%places.length],bits=lookPrompt({pieces,extras,who:look.who||'nu',pose,hair,backdrop:place});
 useEffect(()=>()=>window.clearTimeout(timer.current),[]);
 const swap=(key:'pose'|'hair'|'place',word:string)=>{setDone(false);setSaid(word);setTurn(now=>({...now,[key]:now[key]+1,...(key==='pose'?{place:0}:{})}));};
 // Máy không cho chép thì chọn sẵn cả đoạn, người dùng chỉ còn chạm “Sao chép”.
 const copy=async()=>{try{if(!navigator.clipboard?.writeText)throw new Error('no clipboard');await navigator.clipboard.writeText(promptText(bits));setDone(true);setSaid('Đã chép. Mở công cụ tạo ảnh của bạn rồi dán vào.');window.clearTimeout(timer.current);timer.current=window.setTimeout(()=>setDone(false),2600);}
  catch{setDone(false);const range=text.current&&document.createRange?.();if(range&&text.current){range.selectNodeContents(text.current);const selection=window.getSelection?.();selection?.removeAllRanges();selection?.addRange(range);}setSaid('Máy chưa cho chép. Đoạn chữ đã được chọn sẵn, bạn chạm Sao chép nhé.');}};
 const next=<T,>(list:readonly T[],at:number)=>list[(at+1)%list.length];
 return <section className="cl-prompt"><div className="cl-stage" data-tone="sky">
  <div className="cl-look-top"><ClothingBack onBack={onBack}/></div>
  <h2 tabIndex={-1} data-page-title>Câu lệnh cho AI</h2>
  <p>Chép rồi dán vào công cụ tạo ảnh bạn đang dùng. App chỉ ghép chữ, không gửi ảnh hay dữ liệu của bạn đi đâu.</p>
  <p className="cl-prompt-text" ref={text}>{bits.map((bit,index)=>bit.part?<mark key={index} data-part={bit.part}>{bit.text}</mark>:<span key={index}>{bit.text}</span>)}</p>
  <ul aria-hidden="true">{PARTS.map(([id,word])=><li key={id} data-part={id}>{word}</li>)}</ul>
  <div className="cl-prompt-swap" role="group" aria-label="Đổi câu lệnh">
   {poses.length>1&&<button type="button" onClick={()=>swap('pose','Đổi sang dáng '+next(poses,turn.pose).title.toLowerCase()+'.')}><PersonStanding size={18} strokeWidth={2.1} aria-hidden="true"/>Đổi dáng</button>}
   {hairs.length>1&&<button type="button" onClick={()=>swap('hair','Đổi sang tóc '+next(hairs,turn.hair).title.toLowerCase()+'.')}><Scissors size={17} strokeWidth={2.1} aria-hidden="true"/>Đổi tóc</button>}
   {places.length>1&&<button type="button" onClick={()=>swap('place','Đổi sang nền '+next(places,turn.place).title.toLowerCase().replace(/^nền /,'')+'.')}><ImageIcon size={18} strokeWidth={2.1} aria-hidden="true"/>Đổi nền</button>}
  </div>
  <button type="button" className="cl-button is-sun" data-done={done||undefined} onClick={()=>void copy()}>{done?<Check size={20} strokeWidth={2.5}/>:<Copy size={20} strokeWidth={2.1}/>}{done?'Đã chép':'Chép câu lệnh'}</button>
 </div>
 <p className="cl-trip-said" role="status">{said}</p>
 <p className="cl-note">Ảnh do công cụ kia vẽ nên có thể lệch vài chi tiết so với đồ thật. Mỗi công cụ có quy định riêng, bạn đọc trước khi tải ảnh có mặt mình hay người khác lên.</p></section>;
}
