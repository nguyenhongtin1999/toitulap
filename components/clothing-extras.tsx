'use client';
import {useEffect,useLayoutEffect,useRef,useState,type CSSProperties,type ReactNode} from 'react';
import {Check,Plus,Search} from 'lucide-react';
import {EXTRA_GROUPS,type ClothingExtra} from '../content/clothing-extras';
import {CLOTHING_SLOTS,type ClothingLook,type ClothingPiece,type ClothingSlot,type ClothingWearer} from '../content/clothing-catalog';
import {EXTRA_LIMIT,clothingExtra,extraGroups,extraSrc,suggestExtras,wearerExtras} from '../lib/clothing-extras.mjs';
import {wearerSlot} from '../lib/clothing-wearer.mjs';
import {OutfitFit,outfitTitle} from './clothing-fit';
import type {ClothingWardrobe} from './clothing-now';

export type ExtraRow=ReturnType<typeof suggestExtras>[number];
const TONES=['sun','pink','sky','lime','lilac','peach','mint'] as const;
const useMeasure=typeof window==='undefined'?useEffect:useLayoutEffect;
const ratio=(extra:ClothingExtra)=>extra.height/extra.width;

/** Ảnh một phụ kiện đã tách nền. */
export function ExtraPhoto({extra,alt='',eager=false}:{extra:ClothingExtra;alt?:string;eager?:boolean}){
 // eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh có sẵn trong app, không cần bộ xử lý ảnh
 return <img className="cl-cut" src={extraSrc(extra)} alt={alt} loading={eager?'eager':'lazy'} decoding="async" draggable={false} style={{aspectRatio:extra.width+' / '+extra.height}}/>;
}
/** Một phụ kiện đứng trong ô: tự co theo khung như món đồ. */
export function ExtraTile({extra,size=1}:{extra:ClothingExtra;size?:number}){
 return <span className="cl-tile-fit" data-tall={ratio(extra)>1.35||undefined} style={{'--fit':String(size)} as CSSProperties}><ExtraPhoto extra={extra}/></span>;
}
/** Phụ kiện bày cạnh bộ đồ, như xếp đồ ra giường trước khi mặc. Món dẹt thì rộng, món dài thì cao, để cỡ nhìn vào đều nhau. */
export function SideExtras({extras,eager=false}:{extras:ClothingExtra[];eager?:boolean}){
 return extras.length?<span className="cl-side-extras" data-count={extras.length} aria-hidden="true">{extras.map(extra=>{const r=ratio(extra);return <span key={extra.id} style={{'--wide':(r<.45?1.16:r<.8?1:r<1.35?.82:.92/r).toFixed(3)} as CSSProperties}><ExtraPhoto extra={extra} eager={eager}/></span>;})}</span>:null;
}

/** Danh sách phụ kiện cho một bộ: món đang chọn đứng trước, món nào cũng có lý do, chạm để đeo hoặc tháo. */
export function ExtraRows({rows,onToggle}:{rows:ExtraRow[];onToggle:(id:string)=>void}){
 return <div className="cl-extra-rows">{rows.map(({extra,text,owned,picked},index)=><button type="button" key={extra.id} aria-pressed={picked} aria-label={(picked?'Tháo ':'Thêm ')+extra.short} onClick={()=>onToggle(extra.id)}><span className="cl-tile" data-tone={TONES[index%TONES.length]}><ExtraTile extra={extra} size={1.06}/></span><span><strong>{extra.name}</strong><small>{text}{owned&&'. Bạn có món này'}</small></span><i aria-hidden="true">{picked?<Check size={18} strokeWidth={2.8}/>:<Plus size={18} strokeWidth={2.4}/>}</i></button>)}</div>;
}

/** Hàng phụ kiện trong Phối đồ: nhóm “Hợp bộ này” mở sẵn, các nhóm khác để tự chọn. Mỗi chỗ một món, cả bộ tối đa bốn. */
export function ExtraTray({who,picked,rows,wardrobe,advice,onToggle}:{who:ClothingWearer;picked:string[];rows:ExtraRow[];wardrobe:ClothingWardrobe;/** Nói thẳng khi cách chọn chưa ổn. */advice:string;onToggle:(id:string)=>void}){
 const [group,setGroup]=useState('hop'),all=wearerExtras(who),shown:ClothingExtra[]=group==='hop'?rows.map(row=>row.extra):[...all.filter(extra=>EXTRA_GROUPS.find(item=>item.id===group)?.places.includes(extra.place))].sort((a,b)=>Number(!!wardrobe[b.id])-Number(!!wardrobe[a.id])||Number(b.who===who)-Number(a.who===who)),row=rows.find(item=>item.extra.id===picked.at(-1))||null,last=clothingExtra(picked.at(-1)||'',who);
 return <div className="cl-extra-tray">
  <div className="cl-chips is-small" role="group" aria-label="Nhóm phụ kiện"><button type="button" aria-pressed={group==='hop'} onClick={()=>setGroup('hop')}>Hợp bộ này</button>{extraGroups(who).map(item=><button type="button" key={item.id} aria-pressed={group===item.id} onClick={()=>setGroup(item.id)}>{item.title}</button>)}</div>
  {shown.length?<div className="cl-tray" role="group" aria-label="Chọn phụ kiện">{shown.map(extra=><button type="button" key={extra.id} aria-label={(picked.includes(extra.id)?'Tháo ':'Đeo ')+extra.short} aria-pressed={picked.includes(extra.id)} onClick={()=>onToggle(extra.id)}><span><ExtraTile extra={extra} size={1.08}/></span>{wardrobe[extra.id]&&<small>Bạn có</small>}</button>)}</div>:<p className="cl-tray-note">Bộ này để nguyên là đẹp nhất. Muốn thử thì chọn một nhóm ở trên.</p>}
  <p className="cl-extra-say" role="status">{advice?<><strong>Nhắc nhỏ.</strong> {advice}</>:last?<><strong>{last.name}.</strong> {row?.text?row.text+'. ':''}{last.tip}</>:'Chạm để đeo thử, chạm lần nữa để tháo. Mỗi bộ tối đa '+EXTRA_LIMIT+' món.'}</p>
 </div>;
}

/** Phụ kiện trong Tủ đồ: vuốt qua từng món, món đứng giữa thì hiện cách đeo và những bộ đang dùng. */
export function ClothingExtraRail({who,start='',looks,catalog,wardrobe,still,onSlot,onSearch,onState,onLook,onTry,children}:{who:ClothingWearer;start?:string;looks:ClothingLook[];catalog:ClothingPiece[];wardrobe:ClothingWardrobe;still:boolean;onSlot:(slot:ClothingSlot)=>void;onSearch:()=>void;onState:(id:string,own:boolean)=>void;onLook:(look:ClothingLook)=>void;onTry:(extra:ClothingExtra)=>void;children?:ReactNode}){
 const rail=useRef<HTMLDivElement>(null),chips=useRef<HTMLDivElement>(null),[group,setGroup]=useState(()=>EXTRA_GROUPS.find(item=>item.places.includes(clothingExtra(start)?.place as never))?.id||EXTRA_GROUPS[0].id),places=EXTRA_GROUPS.find(item=>item.id===group)!.places,/** Món riêng của bên đang xem đứng trước, món hai bên cùng có theo sau. */items=(wearerExtras(who).filter(extra=>places.includes(extra.place)) as ClothingExtra[]).sort((a,b)=>Number(b.who===who)-Number(a.who===who)),[focus,setFocus]=useState(start),extra=items.find(item=>item.id===focus)||items[0],own=!!wardrobe[extra?.id];
 const center=(id:string,smooth:boolean)=>{const box=rail.current,child=box?.querySelector<HTMLElement>('[data-piece-id="'+id+'"]');if(box&&child)box.scrollTo({left:child.offsetLeft+child.offsetWidth/2-box.clientWidth/2,behavior:smooth&&!still?'smooth':'auto'});};
 useMeasure(()=>{if(chips.current)chips.current.scrollLeft=chips.current.scrollWidth;},[]);
 useMeasure(()=>{const first=items.find(item=>item.id===focus)?.id||items[0]?.id;if(first){setFocus(first);center(first,false);}},[group,who]);
 const track=()=>{const box=rail.current;if(!box)return;const middle=box.scrollLeft+box.clientWidth/2;let best='',gap=Infinity;for(const child of box.querySelectorAll<HTMLElement>('[data-piece-id]')){const away=Math.abs(child.offsetLeft+child.offsetWidth/2-middle);if(away<gap){gap=away;best=child.dataset.pieceId!;}}if(best&&best!==focus)setFocus(best);};
 const uses=looks.filter(look=>look.extras?.includes(extra?.id)),count=wearerExtras(who).filter(item=>wardrobe[item.id]).length;
 return <div className="cl-closet">
  <section className="cl-stage cl-hang" data-tone="mint" data-slot="extra" data-kind="stand">
   <div className="cl-chips" ref={chips} role="group" aria-label="Nhóm đồ">{CLOTHING_SLOTS.map(item=><button type="button" key={item.id} aria-pressed={false} onClick={()=>onSlot(item.id)}>{wearerSlot(item.id,who)}</button>)}<button type="button" aria-pressed>Phụ kiện</button><button type="button" className="is-icon" aria-label="Tìm món, outfit và cẩm nang" onClick={onSearch}><Search size={19} strokeWidth={2.3}/></button></div>
   <div className="cl-hang-rail" ref={rail} onScroll={track}>{items.map(item=><button type="button" key={item.id} data-piece-id={item.id} data-on={item.id===extra?.id||undefined} style={{'--tall':ratio(item).toFixed(3)} as CSSProperties} aria-pressed={item.id===extra?.id} aria-label={item.name+(wardrobe[item.id]?', bạn có':'')} onClick={()=>{setFocus(item.id);center(item.id,true);}}><span><ExtraPhoto extra={item} eager={item.id===extra?.id}/></span></button>)}</div>
  </section>
  <section className="cl-sheet">
   <div className="cl-chips is-small" role="group" aria-label="Nhóm phụ kiện">{extraGroups(who).map(item=><button type="button" key={item.id} aria-pressed={group===item.id} onClick={()=>setGroup(item.id)}>{item.title}</button>)}</div>
   {extra&&<><h2>{extra.name}</h2><p className="cl-status"><i data-state={own?'ready':undefined}/>{own?'Bạn có món này':'Món mẫu'}<span>{extra.color}</span></p>
   <div className="cl-bar">{own?<button type="button" className="cl-button is-sun" onClick={()=>onTry(extra)}>Phối với món này</button>:<button type="button" className="cl-button is-sun" onClick={()=>onState(extra.id,true)}><Check size={20} strokeWidth={2.4}/>Tôi có món này</button>}{own?<button type="button" className="cl-button is-soft" onClick={()=>onState(extra.id,false)}>Bỏ ghi</button>:<button type="button" className="cl-button is-soft" onClick={()=>onTry(extra)}>Phối thử</button>}</div>
   <ul className="cl-tips"><li>{extra.note}</li><li>{extra.tip}</li></ul>
   {uses.length>0&&<><div className="cl-line"><h2>Bộ đang có món này</h2></div><div className="cl-shelf">{uses.map((look,index)=><button type="button" key={look.id} data-tone={TONES[index%4]} aria-label={'Xem outfit '+look.title} onClick={()=>onLook(look)}><OutfitFit selection={look.selection} catalog={catalog} bag={false} label={look.alt} extras={look.extras}/><strong>{outfitTitle(look.title)}</strong></button>)}</div></>}</>}
   <p className="cl-note">{count?'Bạn đã ghi '+count+' phụ kiện. Khi phối, món bạn có luôn đứng trước.':'Ghi những món bạn có, khi phối chúng sẽ đứng trước món mẫu.'}</p>
   {children}
  </section>
 </div>;
}
