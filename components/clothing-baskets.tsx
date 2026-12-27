'use client';
import {useState} from 'react';
import {Check,Plus,RotateCcw} from 'lucide-react';
import type {ClothingPiece} from '../content/clothing-catalog';
import type {careBaskets} from '../lib/clothing-baskets.mjs';
import {GarmentPhoto,GarmentTile} from './clothing-fit';

export type CareBaskets=ReturnType<typeof careBaskets>;
export type CareBasketId=CareBaskets[number]['id'];
const NAMES:Record<string,string>={needsWash:'giặt',needsIron:'ủi',repair:'sửa'},FIRST=14;
const EMPTY:Record<CareBasketId,string>={wash:'Giỏ giặt đang trống.',iron:'Chưa có món nào chờ ủi.',mend:'Chưa có món nào cần sửa.'};
const worn=(days:number|null)=>days===null?'Chưa ghi lần mặc':days<=0?'Mặc hôm nay':days===1?'Mặc hôm qua':'Mặc '+days+' ngày trước';

/** Mặt trước của ba giỏ, nét phẳng: giỏ giặt có lỗ thoáng, bàn ủi có mặt bàn chấm bi, hộp kim chỉ có cúc và kim. */
function BasketFront({id}:{id:CareBasketId}){
 if(id==='wash')return <svg viewBox="0 0 100 56" aria-hidden="true"><path d="M7 7h86l-8 42a8 8 0 0 1-7.900 6.500H22.900A8 8 0 0 1 15 49Z" fill="#6d9cf0"/><rect x="2" width="96" height="13" rx="6.500" fill="#3c6fd0"/>{[24,38,52].map(y=>[0,1,2,3,4].map(column=><rect key={y+'-'+column} x={22+column*12.300+(y===38?0:0)} y={y-4} width="7" height="8" rx="3.200" fill="#dbe8ff" opacity={y===52?0:1}/>))}</svg>;
 if(id==='iron')return <svg viewBox="0 0 100 56" aria-hidden="true"><path d="M33 20 66 55M67 20 34 55" stroke="#8a4a1d" strokeWidth="4.500" strokeLinecap="round"/><path d="M2 12C2 5 7 2 13 2h52c15 0 27 5 33 14 1 2 0 5-3 5H12C6 21 2 18 2 12Z" fill="#f39246"/><g fill="#ffe3cb">{[[14,8],[27,14],[27,5],[40,9],[53,14],[53,5]].map(([x,y])=><circle key={x+'-'+y} cx={x} cy={y} r="1.900"/>)}</g><path d="M62 16.500c1-8 7-13 16-13h13l2.500 13Z" fill="#1b1812"/><path d="M73 3.500c0-6 14-7 15 0" fill="none" stroke="#1b1812" strokeWidth="3.600" strokeLinecap="round"/><path d="M60 16h35.500v3.600H60Z" fill="#fff"/></svg>;
 return <svg viewBox="0 0 100 56" aria-hidden="true"><rect x="8" y="6" width="84" height="50" rx="12" fill="#f07fa2"/><rect x="2" width="96" height="14" rx="7" fill="#d2517b"/><circle cx="33" cy="35" r="12.500" fill="#fff"/><g fill="#d2517b">{[[29,31],[37,31],[29,39],[37,39]].map(([x,y])=><circle key={x+'-'+y} cx={x} cy={y} r="2.100"/>)}</g><path d="M57 25.500h20a2.500 2.500 0 0 1 0 5H57a2.500 2.500 0 0 1 0-5Zm0 15h20a2.500 2.500 0 0 1 0 5H57a2.500 2.500 0 0 1 0-5Z" fill="#fff"/><path d="M58.500 30.500h17v10h-17Z" fill="#d2517b"/><path d="M58.500 33.800h17M58.500 37.200h17" stroke="#ffd3e0" strokeWidth="1.600"/></svg>;
}
function Basket({id,pieces}:{id:CareBasketId;pieces:ClothingPiece[]}){return <span className="cl-bin" data-kind={id} aria-hidden="true"><span data-count={Math.min(3,pieces.length)}>{pieces.slice(0,3).map(piece=><span key={piece.id}><GarmentPhoto piece={piece} eager/></span>)}</span><BasketFront id={id}/></span>;}

type Props={baskets:CareBaskets;active:CareBasketId;owned:number;disabled:boolean;/** Câu báo sau cú chạm vừa rồi. */said:string;canUndo:boolean;onBasket:(id:CareBasketId)=>void;onAdd:(piece:ClothingPiece)=>void;onDone:(pieces:ClothingPiece[])=>void;onPiece:(piece:ClothingPiece)=>void;onUndo:()=>void;onRoll:()=>void};
/** Một câu hỏi, ba giỏ. Chạm giỏ để xem món bên trong; chạm một món bên dưới là món ấy vào giỏ. */
export function ClothingCareDesk({baskets,active,owned,disabled,said,canUndo,onBasket,onAdd,onDone,onPiece,onUndo,onRoll}:Props){
 const [open,setOpen]=useState<CareBasketId|''>(''),basket=baskets.find(item=>item.id===active)||baskets[0],{items,rest}=basket,all=open===basket.id,shown=all?rest:rest.slice(0,FIRST);
 const waits=(tasks:string[],stage:string)=>{const more=tasks.filter(task=>task!==basket.task).map(task=>NAMES[task]);return stage==='washing'?'Đang giặt':stage==='drying'?'Đang phơi':more.length?(basket.id==='wash'?'Giặt xong còn chờ ':'Còn chờ ')+more.join(' và '):'Cần '+NAMES[basket.task];};
 return <section className="cl-care-desk" data-tone="sky">
  <h2 tabIndex={-1} data-page-title>Món nào cần giặt, ủi hay sửa?</h2>
  <div className="cl-bins" role="group" aria-label="Ba giỏ chăm đồ">{baskets.map(item=><button type="button" key={item.id} aria-pressed={item.id===basket.id} aria-label={item.title+(item.items.length?', '+item.items.length+' món':', đang trống')} onClick={()=>onBasket(item.id)}><Basket id={item.id} pieces={item.items.map(row=>row.piece)}/><strong>{item.title}</strong><small>{item.items.length?item.items.length+' món':'Trống'}</small></button>)}</div>
  <div className="cl-bin-sheet" data-first={basket.id===baskets[0].id||undefined} data-last={basket.id===baskets.at(-1)!.id||undefined}>
   <div className="cl-bin-said" role="status" aria-live="polite">{said&&<><span>{said}</span>{canUndo&&<button type="button" onClick={onUndo}><RotateCcw size={16} strokeWidth={2.3}/>Hoàn tác</button>}</>}</div>
   {!owned?<><p className="cl-bin-empty">Tủ còn trống. Điểm danh vài món đang có, rồi trang này giữ giúp món nào chờ giặt, ủi hay sửa.</p><button type="button" className="cl-button is-sun" disabled={disabled} onClick={onRoll}>Điểm danh tủ đồ</button></>:<>
    {items.length?<><ul>{items.map(({piece,tasks,stage})=><li key={piece.id}><button type="button" onClick={()=>onPiece(piece)} aria-label={'Mở '+piece.name}><span className="cl-tile" data-tone="soft"><GarmentTile piece={piece}/></span><span><strong>{piece.name}</strong><small>{waits(tasks,stage)}</small></span></button>{items.length>1&&<button type="button" className="cl-pill" disabled={disabled} aria-label={basket.done+' '+piece.name.toLowerCase()} onClick={()=>onDone([piece])}><Check size={18} strokeWidth={2.5}/>Xong</button>}</li>)}</ul>
     <button type="button" className="cl-button is-sun" disabled={disabled} onClick={()=>onDone(items.map(row=>row.piece))}><Check size={20} strokeWidth={2.5}/>{items.length>1?basket.done+' cả '+items.length+' món':basket.done}</button></>:<p className="cl-bin-empty">{EMPTY[basket.id]}</p>}
    {rest.length>0&&<><h3>{items.length?'Bỏ thêm vào giỏ':'Chạm một món để bỏ vào giỏ'}</h3><div className="cl-bin-rail" key={basket.id}>{shown.map(({piece,worn:days})=><button type="button" key={piece.id} disabled={disabled} aria-label={'Bỏ '+piece.name.toLowerCase()+' vào giỏ '+basket.title.toLowerCase()} onClick={()=>onAdd(piece)}><span className="cl-tile" data-tone="soft"><GarmentTile piece={piece}/><i><Plus size={16} strokeWidth={2.8}/></i></span><strong>{piece.name}</strong><small>{worn(days)}</small></button>)}{rest.length>shown.length&&<button type="button" className="is-more" onClick={()=>setOpen(basket.id)}><span className="cl-tile" data-tone="soft">+{rest.length-shown.length}</span><strong>Xem cả tủ</strong></button>}</div></>}
   </>}
  </div>
 </section>;
}
