// Ảnh của tài khoản (ảnh đại diện, hình nền, ảnh kỷ niệm, ảnh món đồ, ảnh cộng đồng) nằm sau /api và cần token.
// Thẻ <img> và background-image không tự gửi token, nên ở app native ta tải ảnh qua fetch (đã kèm token)
// rồi thay bằng địa chỉ blob trên máy. Bản web không dùng tệp này.
import { nativeApiOrigin } from '../lib/native-session';
const cache=new Map<string,Promise<string|null>>();
const API_URL=/^(?:https:\/\/localhost)?\/api\/[^\s"')]+/;
function blobUrl(src:string){
 let hit=cache.get(src);
 if(!hit){hit=fetch(src,{cache:'no-store'}).then(r=>r.ok?r.blob():null).then(b=>b?URL.createObjectURL(b):null).catch(()=>null);cache.set(src,hit);hit.then(v=>{if(!v)cache.delete(src);});}
 return hit;
}
function fixImage(img:HTMLImageElement){
 const src=img.getAttribute('src')||'';const match=API_URL.exec(src);
 if(!match||img.dataset.nativeSrc===src)return;
 img.dataset.nativeSrc=src;
 void blobUrl(match[0]).then(url=>{if(url&&img.getAttribute('src')===src)img.setAttribute('src',url);});
}
function fixBackground(el:HTMLElement){
 const style=el.getAttribute('style')||'';const m=/url\(["']?((?:https:\/\/localhost)?\/api\/[^"')]+)["']?\)/.exec(style);
 if(!m||el.dataset.nativeBg===m[1])return;
 el.dataset.nativeBg=m[1];
 void blobUrl(m[1]).then(url=>{if(url&&(el.getAttribute('style')||'').includes(m[1]))el.style.backgroundImage=(el.style.backgroundImage||'').split(m[1]).join(url);});
}
function scan(root:ParentNode){
 root.querySelectorAll?.('img[src*="/api/"]').forEach(n=>fixImage(n as HTMLImageElement));
 root.querySelectorAll?.('[style*="/api/"]').forEach(n=>fixBackground(n as HTMLElement));
}
export function installNativeMedia(){
 if(!nativeApiOrigin()||typeof MutationObserver==='undefined')return;
 scan(document);
 new MutationObserver(list=>{for(const m of list){
  if(m.type==='attributes'){const t=m.target as HTMLElement;if(t instanceof HTMLImageElement)fixImage(t);else fixBackground(t);}
  else m.addedNodes.forEach(n=>{if(n instanceof HTMLElement){if(n instanceof HTMLImageElement)fixImage(n);else if(n.getAttribute('style')?.includes('/api/'))fixBackground(n);scan(n);}});
 }}).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['src','style']});
}
