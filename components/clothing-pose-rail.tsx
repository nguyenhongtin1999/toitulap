import {poseFigure,type ClothingPose} from '../content/clothing-poses';

/* Chụp bộ này: dải dáng chụp dưới trang của một bộ, trang mở một dáng, và tấm thẻ gửi người cầm máy.
   Mỗi bộ chỉ bày những dáng hợp với đồ trong bộ, mỗi dáng kèm điều nó khoe được (lib/clothing-poses.mjs). */
const TONES=['sky','lime','lilac','pink','peach','mint','sun'] as const;
/** Màu nền đi theo chỗ đứng trong dải, để hai ô cạnh nhau không trùng màu và mở ra vẫn đúng màu vừa chạm. */
export const poseTone=(at:number)=>TONES[Math.max(0,at)%TONES.length];

/** Dải ô dáng chụp, vuốt ngang. `why` là điều dáng đó khoe được ở bộ đang xem. */
export function PoseRail({title,count,poses,onOpen}:{title:string;count:string;poses:{pose:ClothingPose;why:string}[];onOpen:(id:string)=>void}){
 if(!poses.length)return null;
 return <><div className="cl-line"><h2>{title}</h2><span>{count}</span></div>
  <div className="cl-pose-rail" role="group" aria-label={title}>{poses.map(({pose,why},index)=>{const figure=poseFigure(pose);return <button type="button" key={pose.id} data-tone={poseTone(index)} onClick={()=>onOpen(pose.id)}>
   <span className="cl-pose-tile" data-body={pose.body}>
    {/* eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh có sẵn trong app, mở dáng ra là dùng lại đúng tệp này */}
    <img src={figure.src[0]} alt="" width={figure.width} height={figure.height} loading="lazy" decoding="async" draggable={false}/></span>
   <strong>{pose.title}</strong><small>{why}</small></button>;})}</div></>;
}
