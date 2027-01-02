// Đồ nam hay đồ nữ: người dùng chọn một lần khi mở Mặc gì, từ đó trang chỉ bày đúng bên đó.
// Lựa chọn nằm trong khóa “shape” có sẵn của dữ liệu Mặc gì (áo quần rời / váy) nên bản app cũ vẫn đọc được và máy khác của cùng tài khoản cũng nhớ.
import {CLOTHING_LOOKS,CLOTHING_PALETTES,CLOTHING_PIECES} from '../content/clothing-catalog.ts';
import {wornCatalog,wornPiece} from './clothing-fit.mjs';

const STORED={nam:'separates',nu:'dress'};
export const CLOTHING_WEARERS=[{id:'nam',title:'Đồ nam'},{id:'nu',title:'Đồ nữ'}];
/** @returns {'nam'|'nu'|null} null khi người dùng chưa chọn. */
export const clothingWearer=state=>state?.shape===STORED.nam?'nam':state?.shape===STORED.nu?'nu':null;
export const otherWearer=who=>who==='nam'?'nu':'nam';
/** Món hoặc bộ thuộc bên đang xem; món không ghi gì là đồ ai cũng mặc được, món người dùng tự thêm luôn là của họ. */
export const fitsWearer=(item,who)=>!item?.who||!who||item.who===who;

/** Món được bày ra để chọn, hình đúng dáng của bên đang xem. Món đang nằm trong bộ đang mở vẫn giữ lại để không mất dấu. */
export const wearerPieces=(catalog,who,keep=[])=>catalog.filter(piece=>fitsWearer(piece,who)||keep.includes(piece.id)).map(piece=>wornPiece(piece,who));
const SAMPLES={nam:wornCatalog(CLOTHING_PIECES,'nam'),nu:wornCatalog(CLOTHING_PIECES,'nu')};
/** Cả danh mục, kể cả món người dùng tự thêm, mang dáng của bên đang xem. Chưa chọn bên thì để nguyên. */
export const wearerCatalog=(who,personal=[])=>who?[...SAMPLES[who],...wornCatalog(personal,who)]:[...CLOTHING_PIECES,...personal];
/** Một món mẫu theo mã, đúng dáng của bên đang xem. */
export const wearerPiece=(id,who)=>(who?SAMPLES[who]:CLOTHING_PIECES).find(piece=>piece.id===id)||null;

// Bộ có người mặc đứng trước, rồi xen kẽ các gu để lật vài bộ đã thấy khác nhau.
const ORDER={nam:['denim','clean','nam-office','sporty','nam-preppy','utility','nam-date','nam-evening','nam-basic','nam-party'],nu:['soft','office','preppy','nu-denim','evening','nu-sporty','nu-clean','nu-pink','nu-rose','nu-utility']};
export function wearerLooks(who,looks=CLOTHING_LOOKS){
 if(!who)return looks;
 // Bộ theo gu đang được mặc đứng ngay sau những bộ có người mặc, trước các bộ của Số tuần này.
 const at=look=>{const index=ORDER[who].indexOf(look.id);return index<0?look.extras?50:99:index;};
 return looks.filter(look=>look.who===who).sort((a,b)=>at(a)-at(b));
}
export const wearerPalettes=(who,palettes=CLOTHING_PALETTES)=>palettes.filter(palette=>fitsWearer(palette,who));

/** Bộ đã lưu chỉ hiện khi mọi món trong đó thuộc bên đang xem; bộ còn lại vẫn nằm nguyên trong dữ liệu. */
export function wearerBoards(boards,who,catalog){
 return boards.filter(board=>Object.values(board.selection).every(id=>fitsWearer(catalog.find(piece=>piece.id===id),who)));
}

const START={nam:'denim',nu:'nu-denim'},selectionOf=id=>({...CLOTHING_LOOKS.find(look=>look.id===id).selection});
/** Đổi bên. Chưa phối bao giờ thì bảng phối mở sẵn một bộ của bên đó; đang phối dở mà có món không hợp thì đúng món đó về món cơ bản.
 * Món khác, tên, ghi chú, bộ đã lưu và tủ đồ giữ nguyên. */
export function chooseWearer(state,who,catalog){
 if(!state.mixEntered)return {shape:STORED[who],selection:selectionOf(START[who]),locked:[]};
 const basic=selectionOf('clean'),piece=id=>catalog.find(item=>item.id===id),next={...state.selection},changed=[];
 for(const slot of Object.keys(next))if(!fitsWearer(piece(next[slot]),who)){next[slot]=basic[slot];changed.push(slot);}
 if(piece(next.top)?.kind!=='dress'&&next.bottom==='bottom-none'){next.bottom=basic.bottom;changed.push('bottom');}
 return {shape:STORED[who],selection:next,locked:state.locked.filter(slot=>!changed.includes(slot))};
}

const SLOT={nam:{top:'Áo',bottom:'Quần',layer:'Khoác',shoes:'Giày',bag:'Túi'},nu:{top:'Áo, váy',bottom:'Phần dưới',layer:'Khoác',shoes:'Giày',bag:'Túi'}};
/** Tên nhóm đồ đọc đúng theo bên đang xem. */
export const wearerSlot=(slot,who)=>SLOT[who||'nu'][slot];
const SWAP={nam:{top:'Đổi áo',bottom:'Đổi quần',layer:'Đổi lớp ngoài',shoes:'Đổi giày',bag:'Đổi túi'},nu:{top:'Đổi áo, váy',bottom:'Đổi phần dưới',layer:'Đổi lớp ngoài',shoes:'Đổi giày',bag:'Đổi túi'}};
export const wearerSwap=(slot,who)=>SWAP[who||'nu'][slot];
