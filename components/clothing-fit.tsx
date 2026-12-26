'use client';
import {Fragment,type CSSProperties,type ReactNode} from 'react';
import type {ClothingPiece,ClothingSelection} from '../content/clothing-catalog';
import {effectiveClothing} from '../lib/clothing-os.mjs';
import {fitLayout,garmentCut} from '../lib/clothing-fit.mjs';

// Ảnh món đồ của trang Mặc gì: món mẫu dùng ảnh thật đã tách nền; món người dùng tự thêm thì dùng ảnh họ chụp,
// chưa có ảnh thì lấy đúng dáng món rồi tô bằng màu họ chọn.
export function GarmentPhoto({piece,open=false,alt='',eager=false}:{piece:ClothingPiece;open?:boolean;alt?:string;eager?:boolean}){
 const cut=garmentCut(piece,open);
 if(!cut)return null;
 const load=eager?'eager':'lazy' as const;
 if(cut.kind==='shape')return <span className="cl-tint" role={alt?'img':undefined} aria-label={alt||undefined} aria-hidden={alt?undefined:true} style={{backgroundColor:cut.tint,WebkitMaskImage:'url("'+cut.src+'")',maskImage:'url("'+cut.src+'")',aspectRatio:String(1/cut.ratio),'--ratio':String(cut.ratio)} as CSSProperties}>
  {/* eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh có sẵn trong app, chỉ là lớp nếp vải của món */}
  <img src={cut.src} alt="" loading={load} decoding="async" draggable={false}/></span>;
 // eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh có sẵn trong app hoặc ảnh nhỏ lưu trong máy, không cần bộ xử lý ảnh
 return <img className={cut.kind==='photo'?'cl-own':'cl-cut'} src={cut.src} alt={alt} loading={load} decoding="async" draggable={false} style={{aspectRatio:String(1/cut.ratio)}}/>;
}

// Tên bộ đặt cỡ chữ lớn nên từ ghép phải đi liền nhau khi xuống dòng.
const PAIRS=/sơ mi|cà phê|chân váy|áo đấu|túi đen|quần be|quần navy|hồng dịu|mặc đen|đi tiệc|đi làm|đi học|cả ngày|cuối tuần|ngày nắng|màu xanh|dạo phố|có gu|ngày dài|nhịp riêng|nổi bật|ngoài sân|gile đỏ|thun đen|váy hồng|váy kem|trắng kem|buổi hẹn/gi;
const joined=(text:string)=>text.replace(PAIRS,words=>words.replace(' ','\u00a0'));
/** Tên ghép kiểu “sơ mi xanh, quần xám”: mỗi nửa là một khối, xuống dòng thì xuống cả nửa; nửa nào dài hơn chỗ đang hiện mới ngắt ở khoảng trắng. */
export const outfitTitle=(title:string):ReactNode=>{const parts=title.split(', ');return parts.length===1?joined(title):parts.map((part,index)=><Fragment key={index}>{index>0&&' '}<span className="cl-half">{joined(part)}{index<parts.length-1&&','}</span></Fragment>);};

/** Một món đứng trong ô: tự co theo khung, không méo. */
export function GarmentTile({piece,size=1}:{piece:ClothingPiece;size?:number}){
 const cut=garmentCut(piece);
 if(!cut)return null;
 return <span className="cl-tile-fit" data-tall={cut.ratio>1.35||undefined} style={{'--fit':String(size)} as CSSProperties}><GarmentPhoto piece={piece}/></span>;
}

/** Cả bộ xếp như đang mặc. Hình minh hoạ cách ghép, không phải thử đồ trên cơ thể. */
export function OutfitFit({selection,catalog,bag=true,className='',label,eager=false}:{selection:ClothingSelection;catalog:ClothingPiece[];bag?:boolean;className?:string;label?:string;eager?:boolean}){
 const pieces=effectiveClothing(selection,catalog) as ClothingPiece[],fit=fitLayout(pieces,{bag});
 return <span className={'cl-fit'+(className?' '+className:'')} role="img" aria-label={label||'Minh hoạ bản phối: '+pieces.map(piece=>piece.name).join(', ')} style={{aspectRatio:fit.width+' / '+fit.height.toFixed(1),'--fit-ratio':(fit.width/fit.height).toFixed(4)} as CSSProperties}>
  {fit.items.map(item=><span key={item.piece.id} className="cl-fit-item" data-clip={item.clip||undefined} style={{left:(item.x/fit.width*100).toFixed(2)+'%',top:(item.y/fit.height*100).toFixed(2)+'%',width:(item.w/fit.width*100).toFixed(2)+'%',zIndex:item.z}}><GarmentPhoto piece={item.piece} open={item.piece.slot==='layer'&&item.z===4} eager={eager}/></span>)}
 </span>;
}
