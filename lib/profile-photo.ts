import {communityRequest} from './community-request.mjs';
/** Re-encode selected photos locally, removing EXIF and keeping uploads bounded. */
export async function prepareProfilePhoto(file:File,avatar=false):Promise<File>{
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||!file.size||file.size>8_000_000)throw new Error('Chọn ảnh JPG, PNG hoặc WebP tối đa 8 MB.');
 const url=URL.createObjectURL(file),img=new Image();
 try{
  await new Promise<void>((resolve,reject)=>{img.onload=()=>resolve();img.onerror=()=>reject(new Error('Ảnh chưa đọc được. Hãy thử ảnh khác.'));img.src=url;});
  if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>48_000_000)throw new Error('Ảnh quá lớn. Hãy chọn ảnh dưới 48 megapixel.');
  const ratio=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight)),canvas=document.createElement('canvas'),side=Math.min(img.naturalWidth,img.naturalHeight);
  canvas.width=avatar?Math.min(640,side):Math.max(1,Math.round(img.naturalWidth*ratio));canvas.height=avatar?canvas.width:Math.max(1,Math.round(img.naturalHeight*ratio));
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Trình duyệt chưa xử lý được ảnh.');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
  if(avatar)ctx.drawImage(img,(img.naturalWidth-side)/2,(img.naturalHeight-side)/2,side,side,0,0,canvas.width,canvas.height);else ctx.drawImage(img,0,0,canvas.width,canvas.height);
  for(const quality of [.88,.76,.6,.45]){const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));if(blob&&blob.size<=1_000_000)return new File([blob],'khoanh-khac.jpg',{type:'image/jpeg'});}
  throw new Error('Ảnh vẫn quá lớn sau khi xử lý. Hãy chọn ảnh khác.');
 }finally{URL.revokeObjectURL(url);img.src='';}
}
export async function uploadProfilePhoto(file:File,owner:string,avatar=false){const photo=await prepareProfilePhoto(file,avatar),form=new FormData();form.set('photo',photo);return (await communityRequest('/media',owner,{method:'POST',body:form})).id as string;}
export async function discardProfilePhoto(id:string,owner:string){try{await communityRequest('/media/'+id,owner,{method:'DELETE'});}catch{/* Attached photos are retained by the server. */}}
