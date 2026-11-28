// Loaded only when the user creates a document. All content stays in-browser.
export async function createWalletPdf(title,text,fontBytes){
 const [{PDFDocument,rgb},{default:fontkit}]=await Promise.all([import('pdf-lib'),import('@pdf-lib/fontkit')]);
 if(!fontBytes){const response=await fetch('/fonts/wallet-document.ttf');if(!response.ok)throw new Error('Chưa tải được phông PDF. Giữ bản đang mở và thử lại khi có mạng.');fontBytes=new Uint8Array(await response.arrayBuffer());}
 const doc=await PDFDocument.create();doc.registerFontkit(fontkit);
 const font=await doc.embedFont(fontBytes,{subset:true}),ink=rgb(.08,.09,.11),muted=rgb(.39,.4,.44),paper=rgb(.975,.973,.955);
 doc.setTitle(title);doc.setAuthor('Tôi Tự Lập');doc.setSubject('Kế hoạch và ghi chép cá nhân');
 const pages=[];let page,y;
 const add=()=>{page=doc.addPage([595.28,841.89]);pages.push(page);page.drawRectangle({x:0,y:0,width:595.28,height:841.89,color:paper});page.drawText('TÔI TỰ LẬP',{x:44,y:796,size:11,font,color:ink});page.drawText('VÍ TỰ LẬP / BẢN GIỮ RIÊNG',{x:309,y:796,size:9,font,color:muted});y=755;};
 const wrap=(value,size,width)=>{const result=[];let current='';for(const word of value.split(/\s+/)){if(font.widthOfTextAtSize(word,size)>width){if(current){result.push(current);current='';}let part='';for(const char of word){if(part&&font.widthOfTextAtSize(part+char,size)>width){result.push(part);part='';}part+=char;}current=part;}else if(current&&font.widthOfTextAtSize(current+' '+word,size)>width){result.push(current);current=word;}else current+=(current?' ':'')+word;}if(current)result.push(current);return result;};
 add();for(const line of wrap(title.normalize('NFC'),23,507)){if(y<75)add();page.drawText(line,{x:44,y,size:23,font,color:ink});y-=32;}y-=13;
 for(const paragraph of text.normalize('NFC').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').split('\n')){
  if(!paragraph.trim()){y-=9;continue;}
  for(const line of wrap(paragraph,11,507)){if(y<68)add();page.drawText(line,{x:44,y,size:11,font,color:ink});y-=18;}y-=6;
 }
 pages.forEach((p,i)=>{p.drawText('Ghi chép của bạn. Không xác nhận số dư hoặc giao dịch ngân hàng.',{x:44,y:36,size:8,font,color:muted});p.drawText((i+1)+' / '+pages.length,{x:515,y:36,size:8,font,color:muted});});
 return doc.save();
}
export function walletPdfUrl(bytes){return URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));}
