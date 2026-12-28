import {LIFE_BOOKS,bookLabel} from './life-backup.ts';
import {copyGuestLifeSpace,guestLifeCount} from './life-sync.ts';
import {copyGuestLifeDevice,lifeDeviceKey} from './life-device.ts';
import {copyGuestIncidentActions} from './incident-action-repository.ts';
import {focusDeviceKey} from './focus-device.mjs';
import {clothingDayKeyFor} from './clothing-day.mjs';
import {modelDecorKey} from './profile-model-decor.ts';

// Dữ liệu xem thử nằm ở vài kho riêng trên máy, mỗi kho tách theo người dùng. Khi người dùng chọn mang theo thì chuyển đủ các kho này,
// bản khách vẫn còn nguyên trên máy. Mã khoá màn hình và nhạc tự tải lên không đi theo.
export type GuestTransfer={books:{space:string;label:string;count:number}[];failed:string[]};

/** Máy này có sổ, công cụ hay phiếu nào của khách không (ngoài phần cài đặt chung). */
export function hasGuestDeviceData():boolean{
 try{return localStorage.getItem(lifeDeviceKey('guest'))!==null||LIFE_BOOKS.some(space=>guestLifeCount(space)>0);}catch{return false;}
}
const copyText=(from:string,to:string)=>{const raw=localStorage.getItem(from);if(raw!==null&&localStorage.getItem(to)===null)localStorage.setItem(to,raw);};
/** Chuyển từng phần một: phần nào chưa chuyển được thì ghi lại tên để báo, các phần khác vẫn đi tiếp. */
export async function carryGuestDevice(owner:string):Promise<GuestTransfer>{
 const books:GuestTransfer['books']=[],failed:string[]=[];
 for(const space of LIFE_BOOKS){try{const count=copyGuestLifeSpace(space,owner);if(count)books.push({space,label:bookLabel(space),count});}catch{failed.push(bookLabel(space));}}
 try{copyGuestLifeDevice(owner);}catch{failed.push('Công cụ trên máy');}
 try{copyText(focusDeviceKey('guest'),focusDeviceKey(owner));copyText(clothingDayKeyFor('guest'),clothingDayKeyFor(owner));copyText(modelDecorKey('guest'),modelDecorKey(owner));}catch{failed.push('Đồng hồ và lịch mặc đồ');}
 try{await copyGuestIncidentActions(owner);}catch{failed.push('Tiến độ sự cố');}
 return {books,failed};
}
/** Lời báo sau khi tạo tài khoản. `others` là tên các nhóm khác cũng đã sang, như ghi chú và lời nhắc. */
export function transferNote({books}:GuestTransfer,others=''){
 if(!books.length)return others?`Đã mang theo: ${others}.`:'Đã mang theo dữ liệu xem thử.';
 const total=books.reduce((sum,book)=>sum+book.count,0),shown=books.slice(0,3).map(book=>book.label).join(', '),rest=books.length-3;
 return `Đã mang theo ${total.toLocaleString('vi-VN')} mục trong ${books.length} sổ: ${shown}${rest>0?` và ${rest} sổ khác`:''}.${others?` Cũng đã mang theo: ${others}.`:''}`;
}
