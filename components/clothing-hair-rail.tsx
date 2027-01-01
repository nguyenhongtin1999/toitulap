import {ChevronRight} from 'lucide-react';
import {hairFigure,type HairStyle} from '../content/clothing-hair';
import {outfitTitle} from './clothing-fit';

/* Tóc hợp bộ này: dải kiểu tóc dưới trang của một bộ, ở Khám phá và ở Đã lưu. Mỗi ô nói kiểu đó làm được gì cho bộ đang xem (lib/clothing-hair.mjs). */
const TONES=['peach','mint','pink','sky','lilac','lime','sun'] as const;
/** Màu nền đi theo chỗ đứng trong dải, để hai ô cạnh nhau không trùng màu và mở ra vẫn đúng màu vừa chạm. */
export const hairTone=(at:number)=>TONES[Math.max(0,at)%TONES.length];

/** Nửa người của một kiểu tóc, mặt lên bìa, vẽ kín bề ngang của ô. */
export function HairFace({hair}:{hair:HairStyle}){const figure=hairFigure(hair);
 // eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh có sẵn trong app, mở kiểu tóc ra là dùng lại đúng tệp này
 return <img className="cl-hair-face" data-who={hair.who} src={figure.src[hair.cover||0]} alt="" width={figure.width} height={figure.height} loading="lazy" decoding="async" draggable={false}/>;}

export function HairRail({title,count='',hairs,onOpen,onAll}:{title:string;count?:string;hairs:{hair:HairStyle;why:string}[];onOpen:(id:string)=>void;/** Mở cả kệ kiểu tóc; có thì số kiểu thành một nút. */onAll?:()=>void}){
 if(!hairs.length)return null;
 return <><div className="cl-line"><h2>{title}</h2>{onAll?<button type="button" className="cl-pill" onClick={onAll}>{count}<ChevronRight size={17} strokeWidth={2.2} aria-hidden="true"/></button>:<span>{count}</span>}</div>
  <div className="cl-hair-rail" role="group" aria-label={title}>{hairs.map(({hair,why},index)=><button type="button" key={hair.id} data-tone={hairTone(index)} onClick={()=>onOpen(hair.id)}><span className="cl-hair-tile"><HairFace hair={hair}/></span><strong>{outfitTitle(hair.title)}</strong><small>{why}</small></button>)}</div></>;
}
