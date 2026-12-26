'use client';
import type {ClothingWearer} from '../content/clothing-catalog';
import {CLOTHING_WEAR} from '../lib/clothing-fit.mjs';
import {CLOTHING_WEARERS} from '../lib/clothing-wearer.mjs';

// Mỗi bên một người mặc mẫu, đứng đúng trên màu mà trang chính sẽ dùng tiếp.
const SHOW:Record<ClothingWearer,{wear:keyof typeof CLOTHING_WEAR;tone:string;alt:string}>={
 nam:{wear:'denim',tone:'sun',alt:'Bạn nam mặc sơ mi denim khoác ngoài áo trắng, quần sáng màu'},
 nu:{wear:'soft',tone:'lilac',alt:'Bạn nữ mặc váy midi xanh nhạt, đeo túi canvas'}
};

/** Câu hỏi đầu tiên của Mặc gì. Chưa chọn thì trang chưa bày món nào, để đồ nam và đồ nữ không bao giờ lẫn vào nhau. */
export function ClothingWho({onPick}:{onPick:(who:ClothingWearer)=>void}){
 return <section className="cl-who"><h2 tabIndex={-1} data-page-title>Bạn mặc đồ nam<br/>hay đồ nữ?</h2><p>Trang sẽ chỉ hiện quần áo, người mẫu và cách phối đúng bên bạn chọn.</p>
  <div role="group" aria-label="Chọn đồ nam hoặc đồ nữ">{CLOTHING_WEARERS.map(({id,title})=>{const {wear,tone,alt}=SHOW[id as ClothingWearer],photo=CLOTHING_WEAR[wear];return <button type="button" key={id} data-tone={tone} onClick={()=>onPick(id as ClothingWearer)}>
   {/* eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh có sẵn trong app, trang này không cần bộ xử lý ảnh */}
   <img src={photo.src} alt={alt} width={photo.width} height={photo.height} draggable={false} fetchPriority="high"/><strong>{title}</strong></button>;})}</div>
  <p className="cl-note">Chỉ hỏi một lần. Chọn nhầm thì đổi lại ở cuối trang chính, lúc nào cũng được.</p></section>;
}

/** Hai nút đổi bên trong bảng Chuyển hướng trang. */
export function ClothingWhoSwitch({who,onPick}:{who:ClothingWearer;onPick:(who:ClothingWearer)=>void}){
 return <div className="cl-switcher is-sheet" role="group" aria-label="Đồ đang xem">{CLOTHING_WEARERS.map(({id,title})=><button type="button" key={id} aria-pressed={who===id} onClick={()=>onPick(id as ClothingWearer)}>{title}</button>)}</div>;
}
