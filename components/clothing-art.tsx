import {createContext} from 'react';
import type {ClothingPiece,ClothingSelection} from '../content/clothing-catalog';
import {CLOTHING_PIECES,CLOTHING_LOOKS,CLOTHING_SLOTS} from '../content/clothing-catalog';
import {effectiveClothing} from '../lib/clothing-os.mjs';
import {GarmentPhoto,OutfitFit} from './clothing-fit';
import {useGarmentImage} from './garment-images';

/** Bật trong trang Mặc gì: mọi hình món đồ dùng ảnh thật đã tách nền thay cho nét vẽ. Trang khác giữ nét vẽ như cũ. */
export const GarmentPhotos=createContext(false);

/** Garment sketches reflect actual selections, never a virtual try-on. */
export function GarmentSketch({piece}:{piece:ClothingPiece}){
 return <GarmentPhotos.Consumer>{photos=>photos&&piece.kind!=='none'?<span className="clothing-garment cl-garment"><GarmentPhoto piece={piece} alt={piece.image||piece.photo?piece.name:''}/></span>:<DrawnGarment piece={piece}/>}</GarmentPhotos.Consumer>;
}
function DrawnGarment({piece}:{piece:ClothingPiece}){
 const own=useGarmentImage(piece.photo),photo=own.url||piece.image;
 if(photo)return <img className={'clothing-garment clothing-own-photo'+(own.url?' is-cut':'')} src={photo} alt={piece.name}/>;
 const long=piece.slot==='layer'||piece.id==='shirt-blue',skirt=piece.kind==='skirt'||piece.id.startsWith('skirt');
 return <svg viewBox="0 0 100 112" className="clothing-garment" aria-hidden="true" fill={piece.hex} stroke="#282c35" strokeOpacity=".24" strokeWidth="1" strokeLinejoin="round">
 {piece.kind==='none'?<><circle cx="50" cy="53" r="26" fill="none" strokeDasharray="3 4"/><path d="M33 53h34" fill="none"/></>:piece.kind==='dress'?<><path d="m34 10-13 11 8 14 7-4-3 23-15 47h64L67 54l-3-23 7 4 8-14-13-11c-9 8-23 8-32 0Z"/><path d="M34 10c3 17 29 17 32 0M34 54h32M38 64l-7 31m15-31-2 31m11-31 2 31m5-31 7 31" fill="none" strokeOpacity=".22"/></>:piece.slot==='top'||piece.slot==='layer'?<><path d={long?'m33 13-16 10-9 51 14 3 12-33-3 53h38l-3-53 12 33 14-3-9-51-16-10c-8 6-26 6-34 0Z':'m33 16-20 11-7 21 18 9 9-11-3 48h40l-3-48 9 11 18-9-7-21-20-11c-8 8-26 8-34 0Z'}/><path d="M33 16c1 19 33 19 34 0M31 90h38" fill="none" strokeOpacity=".25"/>{piece.slot==='layer'&&<path d="M50 22v71m-13-54h9v12h-9" fill="none" strokeOpacity=".4"/>}</>:piece.slot==='bottom'?<>{skirt?<><path d="M32 13h36l15 87H17Z"/><path d="M30 22h40M37 24l-8 70m17-70-3 70m12-70 2 70m6-70 9 70" fill="none" strokeOpacity=".3"/></>:<><path d="M27 13h46l5 87H55L50 49l-5 51H22Z"/><path d="M28 24h44M50 15v25M30 28l-3 11m43-11 3 11M24 95h20m12 0h20" fill="none" strokeOpacity=".35"/></>}</>:piece.slot==='shoes'?<><path d="m18 26 19-6 10 19 17 9c9 4 16 3 17 14v6H12V49Z"/><path d="m18 70 19-6 10 19 17 9c9 4 16 3 17 14v3H12V94Z"/><path d="M12 61h68M27 37l15-5m-12 13 16-5M12 102h68m-53-20 15-5m-12 13 16-5" fill="none" strokeOpacity=".5"/></>:<><path d="M22 36h56l5 64H17Z"/><path d="M35 38V26c0-22 30-22 30 0v12" fill="none" strokeWidth="4"/><path d="M23 43h54M34 48v42m32-42v42" fill="none" strokeOpacity=".2"/></>}
 </svg>;
}
type CanvasProps={selection:ClothingSelection;small?:boolean;catalog?:ClothingPiece[];composed?:boolean};
export function OutfitCanvas({selection,small=false,catalog=CLOTHING_PIECES,composed=false}:CanvasProps){
 return <GarmentPhotos.Consumer>{photos=>photos?<div className={'clothing-outfit-canvas cl-canvas'+(small?' is-small':'')}><OutfitFit selection={selection} catalog={catalog}/></div>:<DrawnOutfit selection={selection} small={small} catalog={catalog} composed={composed}/>}</GarmentPhotos.Consumer>;
}
function DrawnOutfit({selection,small,catalog,composed}:Required<CanvasProps>){
 const pieces=effectiveClothing(selection,catalog) as ClothingPiece[];
 // Bộ mẫu mới ghép từ từng món, không có ảnh cả bộ: vẽ các món như mọi bộ khác.
 const reference=CLOTHING_LOOKS.find(look=>(look.editorialImage||look.image)&&CLOTHING_SLOTS.every(slot=>look.selection[slot.id]===selection[slot.id]));
 if(reference&&!composed)return <div className={'clothing-outfit-canvas is-reference'+(small?' is-small':'')} role="img" aria-label={'Minh hoạ bản phối: '+pieces.map(piece=>piece.name).join(', ')}><img className="clothing-canvas-reference" src={reference.editorialImage||reference.image} alt={reference.alt}/></div>;
 return <div className={'clothing-outfit-canvas'+(small?' is-small':'')} role="img" aria-label={'Minh hoạ bản phối: '+pieces.map(p=>p.name).join(', ')}>{pieces.map(p=><div key={p.id} className={'clothing-canvas-piece slot-'+p.slot+(p.kind==='dress'?' is-dress':'')}><GarmentSketch piece={p}/>{!small&&<span title={p.name}>{p.name}</span>}</div>)}</div>;
}
