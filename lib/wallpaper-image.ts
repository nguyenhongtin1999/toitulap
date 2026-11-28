import { wallpaperCropGeometry, type WallpaperCrop } from './wallpaper-crop.mjs';

export type HomeWallpaperState = { preset:string; photo:string|null };
export type LoadedWallpaperImage = { image:HTMLImageElement; url:string; dispose:()=>void };

export async function uploadWallpaperImage(dataUrl:string,accountId?:string):Promise<string> {
  if(!accountId)return dataUrl;
  const blob=await (await fetch(dataUrl)).blob(),form=new FormData();form.append('file',blob,'wallpaper');
  const response=await fetch('/api/account/wallpaper',{method:'POST',credentials:'same-origin',signal:AbortSignal.timeout(15000),headers:{'X-TTL-Request':'1','X-TTL-Account':accountId},body:form});
  const result=await response.json().catch(()=>({error:'Chưa nhận được phản hồi. Hãy thử lại.'}));
  if(!response.ok)throw new Error(result.error||'Chưa lưu được hình nền. Hãy thử lại.');
  return result.url;
}

export async function loadWallpaperImage(file:File):Promise<LoadedWallpaperImage> {
  if (!/^image\/(jpeg|png|webp|avif|heic|heif)$/.test(file.type)) throw new Error('Hãy chọn ảnh JPG, PNG, WebP hoặc ảnh từ thư viện ảnh.');
  if (!file.size || file.size>24*1024*1024) throw new Error('Hãy chọn ảnh nhỏ hơn 24 MB.');
  const url=URL.createObjectURL(file),image=new Image();
  try {
    image.src=url;
    try { await image.decode(); } catch { throw new Error('Chưa đọc được ảnh này. Hãy thử ảnh JPG, PNG hoặc WebP.'); }
    if (!image.naturalWidth||!image.naturalHeight||image.naturalWidth*image.naturalHeight>60_000_000) throw new Error('Ảnh quá lớn để xử lý. Hãy chọn một ảnh nhỏ hơn.');
    return {image,url,dispose:()=>URL.revokeObjectURL(url)};
  } catch(error) { URL.revokeObjectURL(url);throw error; }
}

export async function cropWallpaperImage(image:HTMLImageElement,aspect:number,crop:WallpaperCrop):Promise<string> {
  const {source}=wallpaperCropGeometry(image.naturalWidth,image.naturalHeight,aspect,crop);
  const scale=Math.min(1,1600/Math.max(source.width,source.height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(source.width*scale));canvas.height=Math.max(1,Math.round(source.height*scale));
  const context=canvas.getContext('2d');
  if(!context)throw new Error('Thiết bị chưa xử lý được ảnh. Hãy thử lại.');
  context.fillStyle='#e7ecf2';context.fillRect(0,0,canvas.width,canvas.height);
  context.drawImage(image,source.x,source.y,source.width,source.height,0,0,canvas.width,canvas.height);
  let blob:Blob|null=null;
  for(const quality of [.86,.74,.6]) {
    blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/webp',quality));
    if(blob&&blob.size<=900_000)break;
  }
  if(!blob||blob.size>900_000)throw new Error('Ảnh còn quá nặng. Hãy chọn ảnh nhẹ hơn.');
  return await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error('Chưa đọc được ảnh. Hãy thử lại.'));reader.readAsDataURL(blob);});
}
