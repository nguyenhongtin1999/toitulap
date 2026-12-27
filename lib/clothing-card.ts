// Mặc gì · Vẽ ảnh “Mặc bộ nào?”: hai bộ đặt cạnh nhau, đánh số 1 và 2, để gửi cho bạn bè hỏi ý.
// Ảnh vẽ ngay trên máy và chỉ rời máy khi người dùng tự bấm gửi. Mỗi món được vẽ đúng như trên trang: ảnh thật, dáng tô màu, hoặc ảnh tự chụp.
import type {ClothingPiece,ClothingSelection} from '../content/clothing-catalog';
import {fitLayout,garmentCut} from './clothing-fit.mjs';
import {opensUp} from './clothing-kinds.mjs';
import {effectiveClothing} from './clothing-os.mjs';

export const FRIEND_CARD=[1080,1350] as const;
const INK='#1b1812',DISPLAY="Bricolage, Geist, system-ui, sans-serif",TEXT='Geist, system-ui, sans-serif';
export type FriendCard={outfits:[FriendOutfit,FriendOutfit];/** Dòng nhỏ dưới tên ảnh, ví dụ “Thứ Bảy đi đám cưới, trời mưa 28°”. */when:string;site:string};
export type FriendOutfit={title:string;selection:ClothingSelection};
type Ctx=CanvasRenderingContext2D;
/** Hình của một món. `pad` là phần thừa mỗi bên, tính theo bề ngang, khi hình rộng hơn khung của món. */
type Art=CanvasImageSource&{width:number;height:number;pad?:number};
type Box={x:number;y:number;w:number;h:number};

const load=(src:string)=>new Promise<HTMLImageElement|null>(resolve=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>resolve(null);image.src=src;});
const sheet=(width:number,height:number)=>{const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(width));canvas.height=Math.max(1,Math.round(height));return canvas;};
/** Dáng tô màu: nền là màu người dùng chọn, nếp vải nhân lên trên, rồi cắt theo đúng dáng món. */
function tinted(shape:Art,over:Art|null,hex:string){
 const canvas=sheet(shape.width,shape.height),pen=canvas.getContext('2d')!;
 pen.fillStyle=hex;pen.fillRect(0,0,canvas.width,canvas.height);pen.globalCompositeOperation='multiply';pen.drawImage(shape,0,0);
 pen.globalCompositeOperation='destination-in';pen.drawImage(shape,0,0);pen.globalCompositeOperation='source-over';if(over)pen.drawImage(over,0,0,canvas.width,canvas.height);
 return canvas;
}
/** Áo khoác tự chụp được mở vạt đúng như trên trang (.cl-split): hai nửa nghiêng nhẹ ra hai bên để thấy áo bên trong. */
function split(photo:Art):Art{
 const {width:w,height:h}=photo,pad=.12,canvas=sheet(w*(1+2*pad),h+2*pad*w),pen=canvas.getContext('2d')!;
 for(const side of [-1,1]){const ox=w*(side<0?.3:.7),oy=h*.06;pen.save();pen.translate(pad*w+side*.05*w+ox,pad*w+oy);pen.rotate(-side*3.4*Math.PI/180);pen.translate(-ox,-oy);pen.beginPath();pen.rect(side<0?0:w/2,0,w/2,h);pen.clip();pen.drawImage(photo,0,0);pen.restore();}
 return Object.assign(canvas,{pad});
}
type PhotoOf=(id:string)=>Promise<Blob|null>;
async function art(piece:ClothingPiece,open:boolean,photoOf:PhotoOf):Promise<Art|null>{
 const cut=garmentCut(piece,open);if(!cut)return null;
 if(cut.photo){const blob=await photoOf(cut.photo).catch(()=>null),url=blob&&URL.createObjectURL(blob),image=url?await load(url):null;if(url)URL.revokeObjectURL(url);if(image)return open&&opensUp(piece)?split(image):image;const still={...piece};delete still.photo;return art(still,open,photoOf);}
 const image=await load(cut.src);if(!image)return null;return cut.kind==='shape'?tinted(image,cut.over?await load(cut.over):null,cut.tint!):image;
}
async function drawOutfit(ctx:Ctx,selection:ClothingSelection,catalog:ClothingPiece[],box:Box,photoOf:PhotoOf){
 const fit=fitLayout(effectiveClothing(selection,catalog) as ClothingPiece[]),scale=Math.min(box.w/fit.width,box.h/fit.height),left=box.x+(box.w-fit.width*scale)/2,top=box.y+(box.h-fit.height*scale)/2;
 const items=await Promise.all(fit.items.map(async item=>({item,image:await art(item.piece as ClothingPiece,item.piece.slot==='layer'&&item.z===4,photoOf)})));
 for(const {item,image} of items.sort((a,b)=>a.item.z-b.item.z)){if(!image)continue;const x=left+item.x*scale,y=top+item.y*scale,w=item.w*scale,h=item.h*scale;
  ctx.save();if(item.clip){ctx.beginPath();ctx.rect(x+w*.27,y,w*.46,h);ctx.clip();}else{ctx.shadowColor='#1b181238';ctx.shadowBlur=16;ctx.shadowOffsetY=9;}const pad=(image.pad||0)*w;ctx.drawImage(image,x-pad,y-pad,w+2*pad,h+2*pad);ctx.restore();}
}
function panel(ctx:Ctx,{x,y,w,h}:Box,radius:number,colour:string){ctx.beginPath();ctx.moveTo(x+radius,y);ctx.arcTo(x+w,y,x+w,y+h,radius);ctx.arcTo(x+w,y+h,x,y+h,radius);ctx.arcTo(x,y+h,x,y,radius);ctx.arcTo(x,y,x+w,y,radius);ctx.closePath();ctx.fillStyle=colour;ctx.fill();}
const spaced=(ctx:Ctx,value:number)=>{if('letterSpacing' in ctx)(ctx as Ctx&{letterSpacing:string}).letterSpacing=value+'px';};
/** Tên bộ ngắt ở dấu phẩy trước, còn dài thì ngắt theo chữ, tối đa ba dòng. */
function lines(ctx:Ctx,text:string,width:number){
 const out:string[]=[];for(const part of text.split(/(?<=,) /)){let line='';for(const word of part.split(' ')){const next=line?line+' '+word:word;if(line&&ctx.measureText(next).width>width){out.push(line);line=word;}else line=next;}out.push(line);}
 return out.slice(0,3);
}
export async function drawFriendCard(ctx:Ctx,{outfits,when,site}:FriendCard,catalog:ClothingPiece[],photoOf:PhotoOf){
 const [width,height]=FRIEND_CARD;ctx.fillStyle='#ffd43a';ctx.fillRect(0,0,width,height);ctx.fillStyle=INK;ctx.textBaseline='alphabetic';ctx.textAlign='left';
 ctx.font='800 124px '+DISPLAY;spaced(ctx,-3.4);ctx.fillText('Mặc bộ nào?',56,166);
 ctx.font='560 41px '+TEXT;spaced(ctx,-1);let size=41;while(ctx.measureText(when).width>width-116&&size>28)ctx.font='560 '+(--size)+'px '+TEXT;ctx.fillText(when,60,241);
 const panels:[Box,string][]=[[{x:36,y:286,w:494,h:934},'#bcd5ff'],[{x:550,y:286,w:494,h:934},'#ffbfd3']];
 for(const [index,[box,colour]] of panels.entries()){
  const outfit=outfits[index];panel(ctx,box,58,colour);await drawOutfit(ctx,outfit.selection,catalog,{x:box.x+30,y:box.y+58,w:box.w-60,h:box.h-240},photoOf);
  ctx.beginPath();ctx.arc(box.x+64,box.y+64,42,0,Math.PI*2);ctx.fillStyle='#ffffff';ctx.fill();ctx.fillStyle=INK;ctx.textAlign='center';ctx.font='800 52px '+DISPLAY;spaced(ctx,0);ctx.fillText(String(index+1),box.x+64,box.y+82);
  ctx.font='700 38px '+TEXT;spaced(ctx,-1.2);const rows=lines(ctx,outfit.title,box.w-56);rows.forEach((row,at)=>ctx.fillText(row,box.x+box.w/2,box.y+box.h-38-(rows.length-1-at)*46));ctx.textAlign='left';
 }
 ctx.font='620 37px '+TEXT;spaced(ctx,-.9);ctx.fillText('Trả lời 1 hoặc 2 giúp mình nhé',58,1293);ctx.textAlign='right';ctx.font='560 30px '+TEXT;ctx.fillText(site,width-58,1292);ctx.textAlign='left';
}
export async function friendCardFile(card:FriendCard,catalog:ClothingPiece[],photoOf:PhotoOf):Promise<File>{
 const text=[card.when,...card.outfits.map(outfit=>outfit.title),'Mặc bộ nào? 1 2 Trả lời hoặc giúp mình nhé '+card.site].join(' ');
 await Promise.all(['800 124px Bricolage','560 41px Geist','620 37px Geist','700 38px Geist'].map(font=>document.fonts?.load(font,text).catch(()=>[])));
 const canvas=sheet(...FRIEND_CARD),ctx=canvas.getContext('2d');if(!ctx)throw new Error('canvas');await drawFriendCard(ctx,card,catalog,photoOf);
 const blob=await new Promise<Blob|null>(done=>canvas.toBlob(done,'image/jpeg',.92));if(!blob)throw new Error('canvas');return new File([blob],'mac-bo-nao.jpg',{type:'image/jpeg'});
}
