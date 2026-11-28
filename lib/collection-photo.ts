export async function collectionThumbnail(file:File):Promise<string>{
  if(!['image/jpeg','image/png','image/webp','image/heic','image/heif'].includes(file.type)||file.size>8*1024*1024)throw new Error('Chọn ảnh JPG, PNG, WebP hoặc HEIC dưới 8 MB.');
  const url=URL.createObjectURL(file),image=new Image();
  try{
    image.src=url;await image.decode();
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');if(!ctx)throw new Error();
    for(const size of [420,360,280,200]){
      const scale=Math.min(1,size/Math.max(image.naturalWidth,image.naturalHeight));canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
      ctx.fillStyle='#f7f6f1';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
      for(const quality of [.78,.62,.46]){const value=canvas.toDataURL('image/jpeg',quality);if(value.length<=18000)return value;}
    }
    throw new Error();
  }catch{throw new Error('Chưa tạo được ảnh thu nhỏ. Thử ảnh khác hoặc chuyển HEIC sang JPG.');}
  finally{URL.revokeObjectURL(url);}
}
