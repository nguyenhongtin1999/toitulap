'use client';
// Khám phá · Kệ của bạn: nhân vật của những bài đã đọc đứng trên kệ, bốn bạn một tấm ván. Bạn nào chưa về thì chỉ thấy cái bóng.
// Dữ liệu ở lib/explore-shelf.ts, tên ở content/explore-friends.ts, kiểu dáng ở app/explore-shelf.css.
import {useContext,useEffect,useState,useSyncExternalStore,type CSSProperties} from 'react';
import {ArrowLeft,ChevronRight} from 'lucide-react';
import {FINDS} from '../content/explore-finds';
import {FRIENDS,FRIEND_DROP} from '../content/explore-friends';
import type {ExploreEditorial} from '../content/explore-catalog';
import {meetFriend,readShelf,shelfCount,shelfFriends,watchShelf,type Shelf} from '../lib/explore-shelf';
import {ExploreDesignPin} from '../lib/explore-design-live';
import {dayKey} from '../lib/habits';

const EMPTY:Shelf={},PER_ROW=4;
const useShelf=()=>useSyncExternalStore(watchShelf,readShelf,()=>EMPTY);
const artOf=(item:ExploreEditorial)=>FINDS[item.id]?.art||item.image;
const standing=(item:ExploreEditorial)=>({'--drop':(FRIEND_DROP[item.id]||1)+'%'}) as CSSProperties;
const rowsOf=<T,>(list:readonly T[])=>Array.from({length:Math.ceil(list.length/PER_ROW)},(_,row)=>list.slice(row*PER_ROW,(row+1)*PER_ROW));

/** Đưa nhân vật của bài đang mở về kệ. Trả về true ở lần đầu, để báo một câu nhỏ. Trang xem thử của người quản trị thì không ghi gì. */
export function useMeetFriend(id:string){
 const pinned=!!useContext(ExploreDesignPin),[met,setMet]=useState('');
 useEffect(()=>{if(!pinned&&meetFriend(id,dayKey(new Date())))setMet(id);},[id,pinned]);
 return met===id;
}
/** Câu báo hiện ngay trên chân bảng khi một bạn vừa về kệ, rồi tự lui. */
export function FriendCame({id,art,onShelf}:{id:string;art:string;onShelf?:()=>void}){
 const [gone,setGone]=useState(false);
 useEffect(()=>{const timer=setTimeout(()=>setGone(true),5200);return()=>clearTimeout(timer);},[]);
 const words=<><img src={art} alt="" width={64} height={64}/><span><strong>{FRIENDS[id]}</strong> vừa về kệ của{'\u00a0'}bạn</span></>;
 return <div className="ke-came" role="status">{!gone&&(onShelf?<button type="button" onClick={onShelf}>{words}<ChevronRight size={18} strokeWidth={2.6} aria-hidden="true"/></button>:<p>{words}</p>)}</div>;
}

/** Dải Kệ của bạn ở trang chính: bốn bạn mới về đứng trên ván. */
export function ShelfStrip({today,onPick}:{today:string;onPick:()=>void}){
 const {home,away}=shelfFriends(useShelf(),today),count=shelfCount(home.length,away.length);
 return <section aria-label="Kệ của bạn"><h3>Kệ của bạn</h3><button type="button" className="ke-strip" aria-label={`Kệ của bạn, ${count}`} onClick={onPick}><span className="ke-peek" aria-hidden="true">{[...home,...away].slice(0,4).map((item,index)=><img key={item.id} src={artOf(item)} style={standing(item)} alt="" width={120} height={120} loading="lazy" data-away={index>=home.length||undefined}/>)}</span><span className="ke-words"><strong>{count}</strong><small>Đọc bài nào thì bạn của bài đó về{'\u00a0'}đây</small></span><ChevronRight size={21} strokeWidth={2.4} aria-hidden="true"/></button></section>;
}

/** Đầu trang của kệ, cùng dáng với đầu trang của một túi, ba bạn đứng thay chỗ chiếc túi. */
export function ShelfHead({today,onBack}:{today:string;onBack:()=>void}){
 const {home,away}=shelfFriends(useShelf(),today);
 return <header className="eb-room"><button type="button" className="eb-back" onClick={onBack}><ArrowLeft size={19} strokeWidth={2.4} aria-hidden="true"/>Quay lại</button><div><h2>Kệ của{'\u00a0'}bạn</h2><p>{shelfCount(home.length,away.length)}</p></div><span className="ke-front" aria-hidden="true">{[...home,...away].slice(0,3).map((item,index)=><img key={item.id} src={artOf(item)} alt="" width={200} height={200} data-away={index>=home.length||undefined}/>)}</span></header>;
}
export function ShelfBoard({today,onOpen}:{today:string;onOpen:(id:string)=>void}){
 const {home,away,total}=shelfFriends(useShelf(),today),shown=home.length;
 return <section className="ke" aria-label="Các bạn trên kệ">
  <div className="ke-bar"><span><i style={{width:`${shown/total*100}%`}}/></span><b aria-label={`${shown} trên ${total} bạn đã về`}>{shown}/{total}</b></div>
  {!shown&&<p className="ke-hello">Kệ còn trống. Chạm một cái bóng để mở bài, bạn ấy sẽ về đứng ở{'\u00a0'}đây.</p>}
  {rowsOf([...home,...away]).map((row,line)=><ul key={line} className="ke-row">{row.map((item,at)=>{const came=line*PER_ROW+at<shown;return <li key={item.id}><button type="button" data-away={!came||undefined} aria-label={came?`${FRIENDS[item.id]}, đọc lại ${item.title}`:`Chưa về, mở bài ${item.title}`} onClick={()=>onOpen(item.id)}><img src={artOf(item)} style={standing(item)} alt="" width={160} height={160} loading="lazy"/><span aria-hidden="true">{came?FRIENDS[item.id]:'?'}</span></button></li>;})}</ul>)}
  <p className="ke-foot">Mỗi bài đọc có một bạn. Kệ chỉ nằm trên máy này, không gửi đi{'\u00a0'}đâu.</p>
 </section>;
}
