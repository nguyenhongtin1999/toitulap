/** Local, deterministic thumbnail preparation; no background removal or upload. */
export async function garmentThumbnail(file:File):Promise<string>{
 if(!['image/jpeg','image/png','image/webp','image/heic','image/heif'].includes(file.type))throw new Error('Chọn ảnh JPG, PNG, WebP hoặc ảnh HEIC mà trình duyệt đọc được.');
 if(file.size>8*1024*1024)throw new Error('Chọn ảnh nhỏ hơn 8 MB.');
 const url=URL.createObjectURL(file),image=new Image();
 try{
  image.src=url;await image.decode();if(!image.naturalWidth||!image.naturalHeight)throw new Error();
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');if(!ctx)throw new Error();
  for(const size of [240,192,160,128]){
   const ratio=Math.min(1,size/Math.max(image.naturalWidth,image.naturalHeight));canvas.width=Math.max(1,Math.round(image.naturalWidth*ratio));canvas.height=Math.max(1,Math.round(image.naturalHeight*ratio));
   ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
   for(const quality of [.8,.6,.4]){const result=canvas.toDataURL('image/jpeg',quality);if(result.length<=6000)return result;}
  }
  throw new Error('Ảnh này chưa tạo được bản thu nhỏ phù hợp. Thử chụp món đồ trên nền đơn giản.');
 }catch(error){throw error instanceof Error&&error.message.startsWith('Ảnh này')?error:new Error('Chưa đọc được ảnh. Nếu ảnh HEIC chưa được hỗ trợ trên máy này, thử bản JPG, PNG hoặc WebP.');}
 finally{URL.revokeObjectURL(url);}
}
