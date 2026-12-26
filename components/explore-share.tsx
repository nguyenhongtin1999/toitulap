'use client';
// Khám phá · Chia sẻ một món: xem trước tấm thẻ, chọn khổ để đăng story hay gửi tin nhắn, rồi gửi thẻ, lưu ảnh, gửi link hoặc chép link.
// Thẻ vẽ ngay trên máy (lib/explore-card.ts) và chỉ rời máy khi người dùng tự bấm gửi. Kiểu dáng ở app/explore-shelf.css.
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {Copy,Download,Link2,Send,Share2} from 'lucide-react';
import {ExplorePanel,type ExploreTone} from './explore-panel';
import {CARD_DISPLAY,CARD_SIZES,CARD_TEXT,drawShareCard,type CardShape,type ShareSpec} from '../lib/explore-card';
import {shareLink,siteName,slugOf} from '../lib/explore-links';

type Drawn={url:string;file:File};
const SHAPES:readonly (readonly [Exclude<CardShape,'link'>,string])[]=[['story','Đăng story'],['post','Gửi tin nhắn']];
/** Chữ và hình phải tải xong rồi mới vẽ, không thì canvas dùng phông của máy. */
async function draw(spec:ShareSpec,shape:CardShape):Promise<Drawn>{
 const text=JSON.stringify(spec)+' Tôi Tự Lập…';
 await Promise.all([`400 90px ${CARD_DISPLAY}`,...[600,700,800].map(weight=>`${weight} 60px ${CARD_TEXT}`)].map(font=>document.fonts?.load(font,text).catch(()=>[])));
 const art=new Image();art.src=spec.art;const ready=await art.decode().then(()=>true,()=>false);
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');[canvas.width,canvas.height]=CARD_SIZES[shape];if(!ctx)throw new Error('canvas');
 drawShareCard(ctx,spec,shape,ready?art:null,siteName());
 const blob=await new Promise<Blob|null>(done=>canvas.toBlob(done,'image/jpeg',.92));if(!blob)throw new Error('canvas');
 const file=new File([blob],`${slugOf(spec.id)}${shape==='story'?'-story':''}.jpg`,{type:'image/jpeg'});
 return {url:URL.createObjectURL(blob),file};
}
export function ShareSheet({spec,onClose}:{spec:ShareSpec;onClose:()=>void}){
 const [shape,setShape]=useState<'story'|'post'>('story'),[cards,setCards]=useState<Partial<Record<CardShape,Drawn>>>({}),[failed,setFailed]=useState(false),[said,setSaid]=useState(''),made=useRef<Drawn[]>([]),card=cards[shape],link=shareLink(spec.id);
 // Vẽ sẵn cả hai khổ: iPhone chỉ cho gửi ảnh ngay trong cú chạm, không chờ vẽ xong được.
 useEffect(()=>{let live=true;const drawn=made.current;void (async()=>{try{for(const [each] of SHAPES){const next=await draw(spec,each);drawn.push(next);if(!live){URL.revokeObjectURL(next.url);return;}setCards(now=>({...now,[each]:next}));}}catch{if(live)setFailed(true);}})();return()=>{live=false;for(const {url} of drawn)URL.revokeObjectURL(url);};},[spec.id]);
 const files=card&&typeof navigator!=='undefined'&&navigator.canShare?.({files:[card.file]}),sends=typeof navigator!=='undefined'&&typeof navigator.share==='function';
 const hand=async(data:ShareData)=>{setSaid('');try{await navigator.share(data);}catch(error){if((error as Error)?.name!=='AbortError')setSaid('Máy chưa mở được bảng gửi. Bạn lưu ảnh hoặc chép link nhé.');}};
 const copy=async()=>{try{await navigator.clipboard.writeText(link);setSaid('Đã chép link.');}catch{setSaid('Chưa chép được. Nhấn giữ link bên dưới để chép.');}};
 const save=(main:boolean,label:string)=><a className={main?'ex-primary':''} href={card?.url} download={card?.file.name} aria-disabled={!card||undefined} onClick={event=>{if(!card)event.preventDefault();else setSaid('Ảnh sẽ nằm trong mục Tải về của máy.');}}><Download size={19} strokeWidth={2.2} aria-hidden="true"/>{label}</a>;
 return <ExplorePanel className="kt-panel" tone={spec.tone as ExploreTone} title="Chia sẻ món này" note={spec.title} onClose={onClose} footer={files?<button type="button" className="ex-primary" onClick={()=>void hand({files:[card!.file],title:spec.title})}><Send size={19} strokeWidth={2.2} aria-hidden="true"/>Gửi thẻ</button>:save(true,'Lưu ảnh')}>
  <div className="kt">
   <div className="kt-shapes" role="group" aria-label="Khổ của thẻ">{SHAPES.map(([id,name])=><button key={id} type="button" aria-pressed={shape===id} onClick={()=>setShape(id)}>{name}</button>)}</div>
   <div className="kt-view" data-shape={shape}>{card?<img key={shape} src={card.url} alt={`Thẻ chia sẻ: ${spec.title}`} width={CARD_SIZES[shape][0]} height={CARD_SIZES[shape][1]}/>:<p role="status">{failed?'Máy chưa vẽ được thẻ. Bạn vẫn gửi được link.':'Đang vẽ thẻ…'}</p>}</div>
   <div className="kt-more">{files&&save(false,'Lưu ảnh')}{sends&&<button type="button" onClick={()=>void hand({title:spec.title,url:link})}><Link2 size={19} strokeWidth={2.2} aria-hidden="true"/>Gửi link</button>}<button type="button" onClick={()=>void copy()}><Copy size={18} strokeWidth={2.2} aria-hidden="true"/>Chép link</button></div>
   <p className="kt-said" role="status">{said}</p>
   <p className="kt-link"><span>Người nhận bấm vào link là đọc được ngay, không cần cài hay đăng{'\u00a0'}nhập.</span><b>{link.replace('https://','')}</b></p>
  </div>
 </ExplorePanel>;
}
/** Nút tròn Chia sẻ và bảng của nó. `spec` chỉ tính khi bấm. */
export function ShareButton({spec,className='ex-save',size=20,children}:{spec:()=>ShareSpec|null;className?:string;size?:number;children?:ReactNode}){
 const [open,setOpen]=useState<ShareSpec|null>(null);
 return <><button type="button" className={className} aria-label="Chia sẻ" onClick={()=>setOpen(spec())}><Share2 size={size} aria-hidden="true"/>{children}</button>{open&&<ShareSheet spec={open} onClose={()=>setOpen(null)}/>}</>;
}
