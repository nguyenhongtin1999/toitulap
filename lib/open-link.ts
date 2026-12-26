// Link mở thẳng một món của Khám phá trong app: /?mo=<tên>. Danh sách tên ở content/explore-links.ts, chỉ tải khi có link cần mở.
export const OPEN_PARAM='mo';
let asked:string|null|undefined;
/** Tên món trong link vừa mở app; không có thì null. Đọc một lần rồi gỡ khỏi thanh địa chỉ, để tải lại trang không mở lại món đó. */
export function openAsked():string|null{
 if(asked!==undefined)return asked;
 if(typeof window==='undefined')return null;
 const url=new URL(window.location.href),name=url.searchParams.get(OPEN_PARAM);asked=name&&/^[a-z0-9][a-z0-9-]{2,80}$/.test(name)?name:null;
 if(name!==null){url.searchParams.delete(OPEN_PARAM);try{window.history.replaceState(window.history.state,'',url.pathname+url.search+url.hash);}catch{/* Khung nhúng không cho đổi địa chỉ: cứ để nguyên. */}}
 return asked;
}
/** Món đã mở xong. */
export const openDone=()=>{asked=null;};
