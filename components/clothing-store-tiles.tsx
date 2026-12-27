'use client';
import {MapPin,Plus} from 'lucide-react';
import type {ClothingPiece} from '../content/clothing-catalog';
import type {ClothingLocation,ClothingStorageKind} from '../lib/clothing-types';
import {GarmentPhoto,GarmentTile} from './clothing-fit';

/** Mỗi kiểu chỗ cất một màu và một hình: thanh treo, kệ, ngăn kéo, hộp mở, hộp có nắp. */
const LOOK:Record<ClothingStorageKind,{tone:string;hold:number}>={rail:{tone:'sky',hold:6},shelf:{tone:'pink',hold:3},drawer:{tone:'sun',hold:3},'open-box':{tone:'peach',hold:3},'closed-box':{tone:'lilac',hold:3},other:{tone:'lime',hold:3}};
const Hook=()=><svg width="18" height="20" viewBox="0 0 18 20" fill="none" aria-hidden="true"><path d="M4 6.500C4 3.600 6.200 2 9 2s5 1.700 5 4.200-2 3.400-3.500 4.500C9.400 11.500 9 12.300 9 13.800V20" stroke="#1b1812" strokeWidth="2.600" strokeLinecap="round"/></svg>;
const Hanger=()=><svg className="is-hanger" width="62" height="50" viewBox="0 0 62 50" fill="none" aria-hidden="true"><path d="M26 6.500C26 3.600 28.200 2 31 2s5 1.700 5 4.200-2 3.400-3.500 4.500C31.400 11.500 31 12.300 31 13.800V22m0 0L5 41.500c-2 1.600-1.200 4.500 1.400 4.500h49.200c2.600 0 3.400-2.900 1.400-4.500L31 22Z" stroke="currentColor" strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round"/></svg>;
function StoreArt({kind,pieces,photo=''}:{kind:ClothingStorageKind;pieces:ClothingPiece[];photo?:string}){
 // eslint-disable-next-line @next/next/no-img-element -- ảnh chụp nơi cất nằm trong dữ liệu của người dùng, không có địa chỉ mạng
 if(photo)return <span className="cl-store-art" data-kind="photo" aria-hidden="true"><img src={photo} alt=""/></span>;
 const shown=pieces.slice(0,LOOK[kind].hold);
 return <span className="cl-store-art" data-kind={kind} aria-hidden="true">{kind==='closed-box'&&<i className="is-lid" data-shut={!shown.length||undefined}/>}<span data-count={shown.length}>{kind==='rail'&&!shown.length&&[0,1,2].map(at=><Hanger key={at}/>)}{shown.map(piece=><span key={piece.id} data-slot={piece.slot}>{kind==='rail'&&<Hook/>}<GarmentPhoto piece={piece}/></span>)}</span><i className="is-front"/></span>;
}
/** Một chỗ cất: thấy ngay món nào đang nằm ở đâu, chạm vào để mở. */
export function StoreTile({location,pieces,groups,inside,onOpen}:{location:ClothingLocation;pieces:ClothingPiece[];groups:number;/** Nơi lớn đang chứa chỗ này. */inside:string;onOpen:()=>void}){
 const note=[pieces.length?pieces.length+' món':groups?'':'Chưa có món nào',groups?groups+' nhóm đồ':''].filter(Boolean).join(', ')+(inside?', trong '+inside:'');
 return <button type="button" data-tone={LOOK[location.kind].tone} data-kind={location.kind} aria-label={'Mở nơi cất '+location.name+', '+note} onClick={onOpen}><StoreArt kind={location.kind} pieces={pieces} photo={location.photo}/><strong>{location.name}</strong><small>{note}</small>{location.reviewOn&&<small>Xem lại {location.reviewOn.split('-').reverse().slice(0,2).map(Number).join('/')}</small>}</button>;
}
/** Chưa ghi chỗ nào: đúng những khung ấy để trống, chạm là đặt tên. */
export function StoreInvite({name,kind,disabled,onAdd}:{name:string;kind:ClothingStorageKind;disabled:boolean;onAdd:()=>void}){
 return <button type="button" data-empty data-kind={kind} disabled={disabled} onClick={onAdd}><StoreArt kind={kind} pieces={[]}/><strong>{name}</strong><Plus size={20} strokeWidth={2.6}/></button>;
}
/** Những món chưa ghi chỗ cất, chạm món nào là chọn chỗ cho món đó. */
export function StoreHomeless({pieces,disabled,onPick}:{pieces:ClothingPiece[];disabled:boolean;onPick:(piece:ClothingPiece)=>void}){
 return <div className="cl-bin-rail is-page">{pieces.map(piece=><button type="button" key={piece.id} disabled={disabled} aria-label={'Chọn chỗ cất cho '+piece.name.toLowerCase()} onClick={()=>onPick(piece)}><span className="cl-tile" data-tone="card"><GarmentTile piece={piece}/><i><MapPin size={15} strokeWidth={2.6}/></i></span><strong>{piece.name}</strong></button>)}</div>;
}
