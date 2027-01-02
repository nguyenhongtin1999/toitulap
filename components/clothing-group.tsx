'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {ArrowUpRight,ChevronRight,Download,Send,Shirt,Shuffle,Trash2,X} from 'lucide-react';
import type {ClothingPalette,ClothingPiece,ClothingSelection,ClothingWearer} from '../content/clothing-catalog';
import {GROUP_CARD,groupBoxes,groupCardFile,type FriendOutfit} from '../lib/clothing-card';
import {GROUP_KINDS,GROUP_PALETTES,GROUP_SOURCES,closetShades,dealShades,groupOutfits,groupPanels,groupPeople,groupRows,groupShades,shadeLine} from '../lib/clothing-group.mjs';
import {garmentShort} from '../lib/clothing-match.mjs';
import {siteName} from '../lib/explore-links';
import {loadGarmentPhoto} from '../lib/garment-photos';
import {ClothingBack} from './clothing-detail';
import {GarmentTile} from './clothing-fit';
import type {ClothingWardrobe} from './clothing-now';
import {ClothingPick,type ClothingChoice} from './clothing-pick';
import type {ClothingGroupNote} from './use-clothing-day';

type Person=ClothingGroupNote['p'][number];
type Drawn={key:string;url:string;file:File};
type Props={who:ClothingWearer;tet:boolean;note:ClothingGroupNote|undefined;/** Bảng màu đang xem ở Tông màu, dùng khi mở lần đầu. */start:string;palettes:ClothingPalette[];/** Mọi món, để vẽ được cả đồ nam lẫn đồ nữ. */catalog:ClothingPiece[];/** Món của bên người dùng. */closet:ClothingPiece[];wardrobe:ClothingWardrobe;owner:string;cloud:boolean;onNote:(note:ClothingGroupNote)=>void;/** Bộ từ tủ thật có đúng món này. */onMine:(piece:ClothingPiece)=>FriendOutfit|null;onLook:(outfit:FriendOutfit)=>void;onRoll:()=>void;onBack:()=>void};
const COUNTS:ClothingChoice[]=Array.from({length:7},(_,index)=>({id:String(index+2),title:index+2+' người'}));
const low=(text:string)=>text.replace(/^./,letter=>letter.toLowerCase());

/** Hẹn màu chụp ảnh: chọn bảng màu và số người, trang chia sẵn ai mặc màu gì trên một tấm ảnh để gửi vào nhóm. */
export function ClothingGroupPage({who,tet,note,start,palettes,catalog,closet,wardrobe,owner,cloud,onNote,onMine,onLook,onRoll,onBack}:Props){
 const all=useMemo(()=>[...GROUP_PALETTES,...palettes.map(item=>({id:item.id,title:item.title.replaceAll(' · ',', '),colors:item.colors as string[][]}))],[palettes]);
 const paletteOf=(id:string)=>all.find(item=>item.id===id)||all[0],mineOf=(id:string)=>closetShades({shades:groupShades(paletteOf(id)),closet,wardrobe}) as (ClothingPiece|null)[],able=(id:string)=>mineOf(id).flatMap((piece,index)=>piece?[index]:[]);
 const make=(t:string,c:string,count:number,old:Person[]=[],turn=0):ClothingGroupNote=>({t,c,p:dealShades({people:groupPeople(t,count,who,old) as Person[],shades:groupShades(paletteOf(c)),mine:able(c),turn}) as Person[]});
 // Mở từ Tông màu thì theo bảng màu đang xem ở đó, tên từng người vẫn giữ như lần trước.
 const [group,setGroup]=useState<ClothingGroupNote>(()=>{const old=note&&GROUP_KINDS.some(item=>item.id===note.t)?note:null,c=start||(old&&all.some(item=>item.id===old.c)?old.c:'do-kem');return old&&old.c===c?{...old,p:old.p.map(person=>({...person,s:Math.min(person.s,groupShades(paletteOf(c)).length-1)}))}:make(old?.t||'nha',c,old?.p.length||4,old?.p||[]);}),[turn,setTurn]=useState(0),kind=GROUP_KINDS.find(item=>item.id===group.t)||GROUP_KINDS[0],palette=paletteOf(group.c),shades=groupShades(palette);
 const mine=useMemo(()=>mineOf(group.c),
  // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ đổi khi đổi bảng màu hoặc đổi tủ
  [group.c,wardrobe,closet]),me=group.p.findIndex(person=>person.m),myPiece=me<0?null:mine[group.p[me].s]||null;
 const myOutfit=useMemo(()=>myPiece?onMine(myPiece):null,
  // eslint-disable-next-line react-hooks/exhaustive-deps -- ghép lại khi đổi món hoặc đổi tủ
  [myPiece?.id,wardrobe]);
 const people=JSON.stringify(group.p),outfits=useMemo(()=>(groupOutfits({people:group.p,shades,tet:tet&&group.t==='nha'}) as {selection:ClothingSelection;main:ClothingPiece}[]).map((outfit,index)=>index===me&&myOutfit?{...outfit,selection:{...myOutfit.selection,bag:'bag-none'}}:outfit),
  // eslint-disable-next-line react-hooks/exhaustive-deps -- shades suy ra từ group.c
  [people,group.c,group.t,tet,me,myOutfit]);
 const list=useRef<HTMLDivElement>(null);
 useEffect(()=>{const box=list.current,on=box?.querySelector<HTMLElement>('[aria-pressed="true"]');if(box&&on)box.scrollLeft=on.offsetLeft-16;},[]);
 const [open,setOpen]=useState(-1),[drawn,setDrawn]=useState<Drawn|null>(null),[failed,setFailed]=useState(''),[said,setSaid]=useState(''),title=tet?kind.tet:kind.head,line=shadeLine(group.p,shades)+'. '+kind.each,key=JSON.stringify([group,title,outfits.map(outfit=>outfit.selection)]),rows=groupRows(group.p.length),boxes=groupBoxes(rows);
 // Vẽ sẵn sau mỗi lần đổi: iPhone chỉ cho gửi ảnh trong đúng cú chạm. Ảnh cũ đứng yên tới khi ảnh mới vẽ xong.
 useEffect(()=>{let live=true;const timer=window.setTimeout(()=>{const panels=groupPanels(group.p.map(person=>shades[person.s].hex)) as string[];groupCardFile({title,note:line,rows,site:siteName(),people:group.p.map((person,index)=>({name:person.n.trim()||'Người '+(index+1),who:person.w,shade:shades[person.s],panel:panels[index],selection:outfits[index].selection}))},[...catalog,...outfits.map(outfit=>outfit.main)],id=>loadGarmentPhoto(owner,id,cloud)).then(file=>{if(live){setFailed('');setDrawn({key,url:URL.createObjectURL(file),file});}}).catch(()=>{if(live)setFailed(key);});},drawn?160:0);return()=>{live=false;window.clearTimeout(timer);};
  // eslint-disable-next-line react-hooks/exhaustive-deps -- key gom đủ người, màu, bộ đồ và chữ trên ảnh
 },[key,owner,cloud]);
 useEffect(()=>{const url=drawn?.url;return url?()=>{window.setTimeout(()=>URL.revokeObjectURL(url),400);}:undefined;},[drawn?.url]);
 const ready=drawn?.key===key?drawn:null,sends=!!ready&&typeof navigator!=='undefined'&&!!navigator.canShare?.({files:[ready.file]});
 const write=(next:ClothingGroupNote)=>{setSaid('');setGroup(next);onNote(next);},setPerson=(index:number,change:Partial<Person>)=>write({...group,p:group.p.map((person,at)=>at===index?{...person,...change}:person)});
 const send=async()=>{if(!ready)return;setSaid('');try{await navigator.share({files:[ready.file],title});}catch(error){if((error as Error)?.name!=='AbortError')setSaid('Máy chưa mở được bảng gửi. Bạn lưu ảnh rồi gửi nhé.');}};
 const save=(main:boolean)=><a className={'cl-button '+(main?'is-sun':'is-card')} href={ready?.url} download="hen-mau.jpg" aria-disabled={!ready||undefined} onClick={event=>{if(!ready)event.preventDefault();else setSaid('Ảnh nằm trong mục Tải về của máy.');}}><Download size={20} strokeWidth={2.1}/>Lưu ảnh</a>;
 const person=group.p[open],top=boxes[open]&&boxes[open].y>GROUP_CARD[1]/2,wants=me>=0?shades[group.p[me].s].name.toLowerCase():'',better=mine.findIndex(Boolean),owned=Object.keys(wardrobe).length>0;
 return <section className="cl-group">
  <section className="cl-stage cl-say cl-trip-say"><div className="cl-look-top"><ClothingBack onBack={onBack}/><h2 tabIndex={-1} data-page-title>Hẹn màu chụp ảnh</h2></div>
   <p>Ảnh <span className="cl-hold"><ClothingPick label="Chụp cùng ai" value={kind.id} choices={GROUP_KINDS.map(({id,title:name})=>({id,title:name.replace(/^./,letter=>letter.toUpperCase())}))} say={kind.title} tone="sun" onChange={id=>{setOpen(-1);const next=GROUP_KINDS.find(item=>item.id===id)!;write(make(id,group.c,next.count));}}/>{kind.max>kind.min&&','}</span>{kind.max>kind.min&&<> <ClothingPick columns label="Mấy người" value={String(group.p.length)} choices={kind.id==='lop'?COUNTS.map(item=>({...item,title:item.id+' tổ'})):COUNTS} say={group.p.length+(kind.id==='lop'?' tổ':' người')} tone="peach" onChange={value=>{setOpen(-1);write(make(group.t,group.c,Number(value),group.p));}}/></>}</p></section>
  <div className="cl-chips is-colors" ref={list} role="group" aria-label="Chọn bảng màu">{all.map(item=><button type="button" key={item.id} aria-pressed={item.id===palette.id} onClick={()=>{setOpen(-1);write(make(group.t,item.id,group.p.length,group.p));}}><span aria-hidden="true">{item.colors.slice(0,4).map(([name,hex])=><i key={name} style={{background:hex}}/>)}</span>{item.title}</button>)}</div>
  <div className="cl-group-card" style={{aspectRatio:GROUP_CARD.join('/')}} data-old={!!drawn&&!ready||undefined}>{drawn?
   // eslint-disable-next-line @next/next/no-img-element -- ảnh vừa vẽ trên máy, dùng địa chỉ tạm
   <img src={drawn.url} width={GROUP_CARD[0]} height={GROUP_CARD[1]} alt={title+'. '+group.p.map(item=>item.n+' mặc '+shades[item.s].name.toLowerCase()).join(', ')}/>:<p role="status">{failed===key?'Máy chưa vẽ được ảnh. Thử đổi bảng màu khác nhé.':'Đang vẽ ảnh…'}</p>}
   {drawn&&group.p.map((item,index)=>{const box=boxes[index];return <button type="button" key={index} aria-label={'Sửa '+(item.n||'người '+(index+1))+', đang mặc '+shades[item.s].name.toLowerCase()} aria-expanded={open===index} data-on={open===index||undefined} style={{left:box.x/GROUP_CARD[0]*100+'%',top:box.y/GROUP_CARD[1]*100+'%',width:box.w/GROUP_CARD[0]*100+'%',height:box.h/GROUP_CARD[1]*100+'%'}} onClick={()=>setOpen(open===index?-1:index)}/>;})}
   {person&&<div className="cl-group-edit" data-at={top?'top':'bottom'} role="group" aria-label={'Sửa '+person.n}>
    <div><input aria-label="Tên gọi" maxLength={14} value={person.n} placeholder="Tên gọi" onChange={event=>setPerson(open,{n:event.target.value})}/><button type="button" className="cl-round" aria-label="Xong" onClick={()=>setOpen(-1)}><X size={20} strokeWidth={2.4}/></button></div>
    <div role="group" aria-label="Màu của người này">{shades.map((shade,index)=><button type="button" key={shade.name} aria-pressed={person.s===index} onClick={()=>setPerson(open,{s:index})}><i style={{background:shade.hex}} aria-hidden="true"/>{shade.name}</button>)}</div>
    <div><button type="button" aria-pressed={person.w==='nam'} onClick={()=>setPerson(open,{w:'nam'})}>Đồ nam</button><button type="button" aria-pressed={person.w==='nu'} onClick={()=>setPerson(open,{w:'nu'})}>Đồ nữ</button>{group.p.length>kind.min&&<button type="button" className="is-out" onClick={()=>{setOpen(-1);write({...group,p:group.p.filter((_,index)=>index!==open)});}}><Trash2 size={17} strokeWidth={2.1}/>Bớt</button>}</div>
   </div>}</div>
  <div className="cl-bar">{sends?<button type="button" className="cl-button is-sun" onClick={()=>void send()}><Send size={20} strokeWidth={2.1}/>{kind.send}</button>:save(true)}{sends&&<a className="cl-round" href={ready?.url} download="hen-mau.jpg" aria-label="Lưu ảnh" onClick={()=>setSaid('Ảnh nằm trong mục Tải về của máy.')}><Download size={21} strokeWidth={2.1}/></a>}<button type="button" className="cl-round" aria-label="Chia lại màu" onClick={()=>{setOpen(-1);setTurn(turn+1);write(make(group.t,group.c,group.p.length,group.p,turn+1));}}><Shuffle size={21} strokeWidth={2.1}/></button></div>
  <p className="cl-trip-said" role="status">{said||'Chạm một người để đổi tên, đổi màu.'}</p>
  {me>=0&&(myPiece&&myOutfit?<button type="button" className="cl-go cl-group-mine" onClick={()=>onLook(myOutfit)}><span className="cl-tile" data-tone="lime"><GarmentTile piece={myPiece}/></span><span>Phần của bạn: {wants}<small>Tủ có sẵn {low(garmentShort(myPiece))}, xem cả bộ</small></span><ChevronRight size={19} strokeWidth={2.1}/></button>
   :owned?<button type="button" className="cl-go" onClick={()=>better>=0?setPerson(me,{s:better}):onRoll()}><Shirt size={20} strokeWidth={2.1}/><span>Tủ chưa có món màu {wants}<small>{better>=0?'Đổi sang '+shades[better].name.toLowerCase()+', tủ bạn đang có':'Mượn một món, hoặc ghi thêm đồ vào tủ'}</small></span><ChevronRight size={19} strokeWidth={2.1}/></button>
   :<button type="button" className="cl-go" onClick={onRoll}><Shirt size={20} strokeWidth={2.1}/><span>Tủ của bạn có màu này không?<small>Ghi vài món, trang chọn sẵn phần của bạn</small></span><ChevronRight size={19} strokeWidth={2.1}/></button>)}
  <p className="cl-note">Cứ ba người thì một người mặc màu nổi, hoạ tiết để một người mặc thôi, theo {GROUP_SOURCES.map((source,index)=><span key={source.url}>{index>0&&' và '}<a href={source.url} target="_blank" rel="noopener noreferrer">{source.label}<ArrowUpRight size={13} strokeWidth={2.3} aria-hidden="true"/></a></span>)}. Ảnh vẽ ngay trên máy của bạn, chỉ gửi đi khi bạn bấm gửi.</p>
 </section>;
}
