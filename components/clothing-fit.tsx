'use client';
import {Fragment,type CSSProperties,type ReactNode} from 'react';
import type {ClothingPiece,ClothingSelection} from '../content/clothing-catalog';
import {effectiveClothing} from '../lib/clothing-os.mjs';
import {extraSrc,placeExtras} from '../lib/clothing-extras.mjs';
import {fitLayout,garmentCut} from '../lib/clothing-fit.mjs';
import {opensUp} from '../lib/clothing-kinds.mjs';
import {useGarmentImage} from './garment-images';

type PhotoProps={piece:ClothingPiece;open?:boolean;alt?:string;eager?:boolean};
type Cut=NonNullable<ReturnType<typeof garmentCut>>;
// Ảnh món đồ của trang Mặc gì: món mẫu dùng ảnh thật đã tách nền; món người dùng tự thêm thì dùng ảnh họ chụp,
// chưa có ảnh thì lấy đúng dáng món rồi tô bằng màu họ chọn.
export function GarmentPhoto({piece,open=false,alt='',eager=false}:PhotoProps){
 const cut=garmentCut(piece,open);
 return !cut?null:cut.photo?<OwnGarment {...{piece,open,alt,eager,cut}}/>:<StillGarment {...{alt,eager,cut}}/>;
}
function StillGarment({cut,alt,eager}:{cut:Cut;alt:string;eager:boolean}){
 const load=eager?'eager':'lazy' as const;
 if(cut.kind==='shape')return <span className="cl-tint" role={alt?'img':undefined} aria-label={alt||undefined} aria-hidden={alt?undefined:true} style={{backgroundColor:cut.tint,WebkitMaskImage:'url("'+cut.src+'")',maskImage:'url("'+cut.src+'")',aspectRatio:String(1/cut.ratio),'--ratio':String(cut.ratio)} as CSSProperties}>
  {/* eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh có sẵn trong app, chỉ là lớp nếp vải của món */}
  <img src={cut.src} alt="" loading={load} decoding="async" draggable={false}/>
  {/* eslint-disable-next-line @next/next/no-img-element -- phần giữ nguyên màu, ví dụ quần trắng đi kèm áo dài */}
  {cut.over&&<img className="cl-tint-over" src={cut.over} alt="" loading={load} decoding="async" draggable={false}/>}</span>;
 // eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh có sẵn trong app hoặc ảnh nhỏ lưu trong máy, không cần bộ xử lý ảnh
 return <img className={cut.kind==='photo'?'cl-own':'cl-cut'} src={cut.src} alt={alt} loading={load} decoding="async" draggable={false} style={{aspectRatio:String(1/cut.ratio)}}/>;
}
/** Món tự chụp. Ảnh đang đọc thì chừa đúng chỗ; máy này không có ảnh thì hiện dáng món tô màu. Áo khoác được mở vạt để thấy áo bên trong. */
function OwnGarment({cut,piece,open,alt,eager}:Required<PhotoProps>&{cut:Cut}){
 const image=useGarmentImage(cut.photo),shape={aspectRatio:String(1/cut.ratio),'--ratio':String(cut.ratio)} as CSSProperties;
 if(image.state==='missing'){const still={...piece};delete still.photo;const spare=garmentCut(still,open);return spare?<StillGarment {...{alt,eager}} cut={spare}/>:null;}
 if(!image.url)return <span className="cl-tint is-waiting" aria-hidden="true" style={shape}/>;
 /* eslint-disable @next/next/no-img-element -- ảnh người dùng tự chụp, đọc từ kho ảnh trên máy */
 return open&&opensUp(piece)?<span className="cl-split" style={shape}><img src={image.url} alt={alt} decoding="async" draggable={false}/><img src={image.url} alt="" decoding="async" draggable={false}/></span>:<img className="cl-cut" src={image.url} alt={alt} decoding="async" draggable={false} style={{aspectRatio:String(1/cut.ratio)}}/>;
 /* eslint-enable @next/next/no-img-element */
}

// Tên bộ đặt cỡ chữ lớn nên từ ghép phải đi liền nhau khi xuống dòng.
const PAIRS=/sơ mi|cà phê|chân váy|áo đấu|túi đen|quần be|quần navy|hồng dịu|mặc đen|đi tiệc|đi làm|đi học|cả ngày|cuối tuần|ngày nắng|màu xanh|dạo phố|có gu|ngày dài|nhịp riêng|nổi bật|ngoài sân|gile đỏ|thun đen|váy hồng|váy kem|trắng kem|buổi hẹn|ngang cằm|dấu phẩy|ngựa cao|hush cut|wolf cut|ngang vai|ôm mặt|hất đuôi|uốn rối|mái bay|mái thưa|nửa đầu|cài nơ|búi thấp|uốn phồng|một bên|side part|dựng mái|tỷ tỷ/gi;
const joined=(text:string)=>text.replace(PAIRS,words=>words.replace(' ','\u00a0'));
/** Tên ghép kiểu “sơ mi xanh, quần xám”: mỗi nửa là một khối, xuống dòng thì xuống cả nửa; nửa nào dài hơn chỗ đang hiện mới ngắt ở khoảng trắng. */
export const outfitTitle=(title:string):ReactNode=>{const parts=title.split(', ');return parts.length===1?joined(title):parts.map((part,index)=><Fragment key={index}>{index>0&&' '}<span className="cl-half">{joined(part)}{index<parts.length-1&&','}</span></Fragment>);};

/** Một món đứng trong ô: tự co theo khung, không méo. */
export function GarmentTile({piece,size=1}:{piece:ClothingPiece;size?:number}){
 const cut=garmentCut(piece);
 if(!cut)return null;
 return <span className="cl-tile-fit" data-tall={cut.ratio>1.35||undefined} style={{'--fit':String(size)} as CSSProperties}><GarmentPhoto piece={piece}/></span>;
}

/** Cả bộ xếp như đang mặc. Hình minh hoạ cách ghép, không phải thử đồ trên cơ thể. `extras`: dây chuyền, cà vạt, trâm được đeo ngay trên hình; món khác do trang bày bên cạnh. */
export function OutfitFit({selection,catalog,bag=true,className='',label,eager=false,extras}:{selection:ClothingSelection;catalog:ClothingPiece[];bag?:boolean;className?:string;label?:string;eager?:boolean;extras?:string[]}){
 const pieces=effectiveClothing(selection,catalog) as ClothingPiece[],fit=fitLayout(pieces,{bag}),{worn}=placeExtras(extras||[],pieces,fit);
 return <span className={'cl-fit'+(className?' '+className:'')} role="img" aria-label={label||'Minh hoạ bản phối: '+pieces.map(piece=>piece.name).join(', ')} style={{aspectRatio:fit.width+' / '+fit.height.toFixed(1),'--fit-ratio':(fit.width/fit.height).toFixed(4)} as CSSProperties}>
  {fit.items.map(item=><span key={item.piece.id} className="cl-fit-item" data-clip={item.clip||undefined} style={{left:(item.x/fit.width*100).toFixed(2)+'%',top:(item.y/fit.height*100).toFixed(2)+'%',width:(item.w/fit.width*100).toFixed(2)+'%',zIndex:item.z}}><GarmentPhoto piece={item.piece} open={item.piece.slot==='layer'&&item.z===4} eager={eager}/></span>)}
  {worn.map(({extra,x,y,w,z,crop})=><span key={extra.id} className="cl-fit-item cl-fit-extra" style={{left:(x/fit.width*100).toFixed(2)+'%',top:(y/fit.height*100).toFixed(2)+'%',width:(w/fit.width*100).toFixed(2)+'%',zIndex:z,...(crop?{clipPath:'inset('+crop+'% 0 0 0)'}:{})}}>
   {/* eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh có sẵn trong app */}
   <img className="cl-cut" src={extraSrc(extra)} alt="" loading={eager?'eager':'lazy'} decoding="async" draggable={false} style={{aspectRatio:extra.width+' / '+extra.height}}/></span>)}
 </span>;
}
