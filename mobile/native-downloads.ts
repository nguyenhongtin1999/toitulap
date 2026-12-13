// Bản web tải tệp (bản sao dữ liệu, PDF, lịch .ics, ảnh) bằng thẻ <a download> với địa chỉ blob:/data:.
// WebView Android không tự lưu những tệp này, nên app ghi tệp vào thư mục riêng của app rồi mở bảng chia sẻ
// để người dùng tự chọn nơi giữ (Drive, Tệp, Zalo…). App không tự gửi tệp đi đâu.
import {Capacitor} from '@capacitor/core';
import {Directory,Filesystem} from '@capacitor/filesystem';
import {Share} from '@capacitor/share';

export function safeFileName(name:string|null|undefined,type=''){
 const ext=type.includes('pdf')?'.pdf':type.includes('calendar')?'.ics':type.includes('json')?'.json':type.includes('csv')?'.csv':type.startsWith('image/')?'.'+type.slice(6).replace('jpeg','jpg'):type.startsWith('text/')?'.txt':'';
 const base=(name||'').normalize('NFC').replace(/[\\/:*?"<>|\u0000-\u001f]+/g,' ').replace(/\s+/g,' ').trim().slice(0,90)||'toi-tu-lap';
 return /\.[a-z0-9]{2,5}$/i.test(base)?base:base+ext;
}
const toBase64=(blob:Blob)=>new Promise<string>((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(',')[1]||'');r.onerror=()=>reject(r.error);r.readAsDataURL(blob);});
async function shareDownload(href:string,name:string){
 const blob=await (await fetch(href)).blob();
 const path='exports/'+Date.now()+'-'+safeFileName(name,blob.type);
 await Filesystem.writeFile({path,directory:Directory.Data,data:await toBase64(blob),recursive:true});
 const {uri}=await Filesystem.getUri({path,directory:Directory.Data});
 try{await Share.share({title:safeFileName(name,blob.type),files:[uri]});}
 catch(error){if(!/cancel/i.test(String((error as {message?:string})?.message||'')))throw error;}
}
const downloadable=(a:HTMLAnchorElement)=>a.hasAttribute('download')&&/^(blob|data):/.test(a.href);
export function installNativeDownloads(){
 if(!Capacitor.isNativePlatform())return;
 const handle=(a:HTMLAnchorElement)=>{void shareDownload(a.href,a.getAttribute('download')||'').catch(()=>window.dispatchEvent(new CustomEvent('ttl-download-failed')));};
 const click=HTMLAnchorElement.prototype.click;
 HTMLAnchorElement.prototype.click=function(this:HTMLAnchorElement){if(downloadable(this)){handle(this);return;}click.call(this);};
 document.addEventListener('click',event=>{const a=(event.target as Element|null)?.closest?.('a[download]') as HTMLAnchorElement|null;if(a&&downloadable(a)){event.preventDefault();handle(a);}},true);
}
