'use client';
import {useEffect,useMemo,useState} from 'react';
import {Download,RefreshCw,Send} from 'lucide-react';
import type {ClothingPiece} from '../content/clothing-catalog';
import {FRIEND_CARD,friendCardFile,type FriendOutfit} from '../lib/clothing-card';
import {outfitKey} from '../lib/clothing-match.mjs';
import {siteName} from '../lib/explore-links';
import {loadGarmentPhoto} from '../lib/garment-photos';
import {ClothingBack} from './clothing-detail';

type Props={/** Bộ đang xem, và bộ thứ hai nếu đã chọn sẵn. */first:FriendOutfit;second?:FriendOutfit|null;options:FriendOutfit[];catalog:ClothingPiece[];when:string;owner:string;cloud:boolean;onBack:()=>void};
type Drawn={key:string;url:string;file:File};
/** Hỏi bạn bè: hai bộ trên một tấm ảnh có đánh số, người nhận chỉ cần trả lời 1 hoặc 2. */
export function ClothingFriendsPage({first,second=null,options,catalog,when,owner,cloud,onBack}:Props){
 const list=useMemo(()=>[first,...(second?[second]:[]),...options].filter((item,index,all)=>all.findIndex(other=>outfitKey(other.selection)===outfitKey(item.selection))===index),[first,second,options]);
 const [pair,setPair]=useState<[number,number]>([0,1]),[drawn,setDrawn]=useState<Drawn|null>(null),[failed,setFailed]=useState(''),[said,setSaid]=useState(''),a=list[pair[0]],b=list[Math.min(pair[1],list.length-1)],key=JSON.stringify([a?.selection,a?.extras,b?.selection,b?.extras,when]);
 // Vẽ sẵn ngay khi mở: iPhone chỉ cho gửi ảnh trong đúng cú chạm, không chờ vẽ xong được.
 useEffect(()=>{if(!a||!b)return;let live=true,url='';friendCardFile({outfits:[a,b],when,site:siteName()},catalog,id=>loadGarmentPhoto(owner,id,cloud)).then(file=>{if(!live)return;url=URL.createObjectURL(file);setFailed('');setDrawn({key,url,file});}).catch(()=>{if(live)setFailed(key);});return()=>{live=false;if(url)window.setTimeout(()=>URL.revokeObjectURL(url),400);};
  // eslint-disable-next-line react-hooks/exhaustive-deps -- key gom đủ hai bộ và dòng chữ trên ảnh
 },[key,owner,cloud]);
 const card=drawn?.key===key?drawn:null,sends=!!card&&typeof navigator!=='undefined'&&!!navigator.canShare?.({files:[card.file]});
 const next=(side:0|1)=>{setSaid('');setPair(now=>{const other=now[side?0:1];let at=now[side];do at=(at+1)%list.length;while(at===other);return side?[now[0],at]:[at,now[1]];});};
 const send=async()=>{if(!card)return;setSaid('');try{await navigator.share({files:[card.file],title:'Mặc bộ nào?'});}catch(error){if((error as Error)?.name!=='AbortError')setSaid('Máy chưa mở được bảng gửi. Bạn lưu ảnh rồi gửi nhé.');}};
 const save=(main:boolean)=><a className={'cl-button '+(main?'is-sun':'is-card')} href={card?.url} download="mac-bo-nao.jpg" aria-disabled={!card||undefined} onClick={event=>{if(!card)event.preventDefault();else setSaid('Ảnh nằm trong mục Tải về của máy.');}}><Download size={20} strokeWidth={2.1}/>Lưu ảnh</a>;
 if(!a||!b||a===b)return <section className="cl-friends"><div className="cl-look-top is-plain"><ClothingBack onBack={onBack}/></div><div className="cl-blank-state"><p>Cần ít nhất hai bộ để hỏi. Phối thêm một bộ nữa nhé.</p></div></section>;
 return <section className="cl-friends"><header><ClothingBack onBack={onBack}/><h2 tabIndex={-1} data-page-title>Hỏi bạn bè</h2></header>
  <div className="cl-friends-card" style={{aspectRatio:FRIEND_CARD.join('/')}}>{card?
   // eslint-disable-next-line @next/next/no-img-element -- ảnh vừa vẽ trên máy, dùng địa chỉ tạm
   <img src={card.url} width={FRIEND_CARD[0]} height={FRIEND_CARD[1]} alt={'Mặc bộ nào? Bộ 1: '+a.title+'. Bộ 2: '+b.title}/>:<p role="status">{failed===key?'Máy chưa vẽ được ảnh. Thử đổi một bộ khác nhé.':'Đang vẽ ảnh…'}</p>}</div>
  {list.length>2&&<div className="cl-friends-swap">{([0,1] as const).map(side=><button type="button" key={side} className="cl-pill" onClick={()=>next(side)}><RefreshCw size={17} strokeWidth={2.2}/>Đổi bộ {side+1}</button>)}</div>}
  <div className="cl-bar">{sends?<><button type="button" className="cl-button is-sun" onClick={()=>void send()}><Send size={20} strokeWidth={2.1}/>Gửi cho bạn bè</button>{save(false)}</>:save(true)}</div>
  <p className="cl-trip-said" role="status">{said}</p>
  <p className="cl-note">Ảnh vẽ ngay trên máy của bạn, chỉ gửi đi khi bạn bấm gửi, không kèm tên hay tài khoản.{sends&&' Muốn cất vào Ảnh trên iPhone thì bấm gửi rồi chọn Lưu hình ảnh.'}</p>
 </section>;
}
