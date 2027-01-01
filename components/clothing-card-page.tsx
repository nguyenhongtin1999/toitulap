'use client';
import {useEffect,useState,type CSSProperties,type ReactNode} from 'react';
import {Download,Send} from 'lucide-react';
import {ClothingBack} from './clothing-detail';

type Drawn={key:string;url:string;file:File};
const canSend=(file:File)=>typeof navigator!=='undefined'&&!!navigator.canShare?.({files:[file]});
/** Trang của một tấm thẻ: thẻ vẽ ngay trên máy lúc mở trang, chỉ rời máy khi người dùng bấm gửi hay lưu. */
export function ClothingCardPage({title,cardKey,make,size,file,share,alt,send='Gửi thẻ này',plain,note,children,onBack}:{title:string;/** Đổi khoá thì vẽ lại thẻ. */cardKey:string;make:()=>Promise<File>;size:readonly [number,number];/** Tên tệp khi lưu về máy. */file:string;share:string;alt:string;send?:string;/** Thẻ nền trắng thì thêm một đường viền mảnh. */plain?:boolean;note:string;/** Phần chỉnh thẻ, đứng ngay dưới tấm thẻ. */children?:ReactNode;onBack:()=>void}){
 const [drawn,setDrawn]=useState<Drawn|null>(null),[failed,setFailed]=useState(''),[said,setSaid]=useState('');
 // Hỏi máy bằng một tệp rỗng ngay lúc mở trang, để hai nút đứng yên trong lúc thẻ còn đang vẽ.
 const [able]=useState(()=>canSend(new File([],file,{type:'image/jpeg'})));
 // Vẽ sẵn ngay khi mở: iPhone chỉ cho gửi ảnh trong đúng cú chạm, không chờ vẽ xong được.
 useEffect(()=>{let live=true,url='';make().then(made=>{if(!live)return;url=URL.createObjectURL(made);setFailed('');setDrawn({key:cardKey,url,file:made});}).catch(()=>{if(live)setFailed(cardKey);});return()=>{live=false;if(url)window.setTimeout(()=>URL.revokeObjectURL(url),400);};
  // eslint-disable-next-line react-hooks/exhaustive-deps -- cardKey gom đủ những gì nằm trên thẻ; make là hàm mới ở mỗi lần vẽ
 },[cardKey]);
 // Đổi màu nền thì tấm cũ đứng yên cho tới khi tấm mới vẽ xong, không nháy về khung trống.
 const card=drawn?.key===cardKey?drawn:null,shown=failed===cardKey?null:drawn,sends=card?canSend(card.file):able;
 const give=async()=>{if(!card)return;setSaid('');try{await navigator.share({files:[card.file],title:share});}catch(error){if((error as Error)?.name!=='AbortError')setSaid('Máy chưa mở được bảng gửi. Bạn lưu ảnh rồi gửi nhé.');}};
 const save=(main:boolean)=><a className={'cl-button '+(main?'is-sun':'is-card')} href={card?.url} download={file} aria-disabled={!card||undefined} onClick={event=>{if(!card)event.preventDefault();else setSaid('Ảnh nằm trong mục Tải về của máy.');}}><Download size={20} strokeWidth={2.1}/>Lưu ảnh</a>;
 return <section className="cl-friends"><header><ClothingBack onBack={onBack}/><h2 tabIndex={-1} data-page-title>{title}</h2></header>
  <div className={'cl-friends-card'+(plain?' is-shot':'')} style={{aspectRatio:size.join('/')} as CSSProperties}>{shown?
   // eslint-disable-next-line @next/next/no-img-element -- ảnh vừa vẽ trên máy, dùng địa chỉ tạm
   <img src={shown.url} width={size[0]} height={size[1]} alt={alt}/>:<p role="status">{failed===cardKey?'Máy chưa vẽ được thẻ. Quay lại rồi mở lần nữa nhé.':'Đang vẽ thẻ…'}</p>}</div>
  {children}
  <div className="cl-bar">{sends?<><button type="button" className="cl-button is-sun" disabled={!card} onClick={()=>void give()}><Send size={20} strokeWidth={2.1}/>{send}</button>{save(false)}</>:save(true)}</div>
  <p className="cl-trip-said" role="status">{said}</p>
  <p className="cl-note">{note}{sends&&' Muốn cất vào Ảnh trên iPhone thì bấm gửi rồi chọn Lưu hình ảnh.'}</p>
 </section>;
}
