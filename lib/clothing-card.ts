// Mặc gì · Vẽ ảnh “Mặc bộ nào?”: hai bộ đặt cạnh nhau, đánh số 1 và 2, để gửi cho bạn bè hỏi ý.
// Ảnh vẽ ngay trên máy và chỉ rời máy khi người dùng tự bấm gửi. Mỗi món được vẽ đúng như trên trang: ảnh thật, dáng tô màu, hoặc ảnh tự chụp.
import type {ClothingPiece,ClothingSelection} from '../content/clothing-catalog';
import {clothingExtra,extraSrc,readExtras} from './clothing-extras.mjs';
import {fitLayout,garmentCut} from './clothing-fit.mjs';
import {opensUp} from './clothing-kinds.mjs';
import {effectiveClothing} from './clothing-os.mjs';

export const FRIEND_CARD=[1080,1350] as const;
const INK='#1b1812',DISPLAY="Bricolage, Geist, system-ui, sans-serif",TEXT='Geist, system-ui, sans-serif';
export type FriendCard={outfits:[FriendOutfit,FriendOutfit];/** Dòng nhỏ dưới tên ảnh, ví dụ “Thứ Bảy đi đám cưới, trời mưa 28°”. */when:string;site:string};
export type FriendOutfit={title:string;selection:ClothingSelection;/** Phụ kiện đeo kèm, xếp thành một hàng dưới bộ đồ. */extras?:string[]};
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
/** Hàng phụ kiện: mỗi món trong một ô tròn trắng để rõ hình trên nền màu nào cũng được. */
async function drawExtras(ctx:Ctx,ids:string[],x:number,y:number){
 const items=await Promise.all(ids.flatMap(id=>clothingExtra(id)||[]).map(extra=>load(extraSrc(extra))));
 for(const [index,image] of items.entries()){const at=x+(index-(items.length-1)/2)*106;ctx.beginPath();ctx.arc(at,y,48,0,Math.PI*2);ctx.fillStyle='#ffffff';ctx.fill();if(!image)continue;const scale=Math.min(72/image.width,66/image.height);ctx.drawImage(image,at-image.width*scale/2,y-image.height*scale/2,image.width*scale,image.height*scale);}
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
 // Một bên có phụ kiện thì cả hai bên cùng chừa hàng đó, để hai bộ vẫn cao ngang nhau.
 const row=outfits.some(outfit=>readExtras(outfit.extras).length)?118:0;
 for(const [index,[box,colour]] of panels.entries()){
  const outfit=outfits[index],tall=box.h-240-row;panel(ctx,box,58,colour);await drawOutfit(ctx,outfit.selection,catalog,{x:box.x+30,y:box.y+58,w:box.w-60,h:tall},photoOf);if(row)await drawExtras(ctx,readExtras(outfit.extras),box.x+box.w/2,box.y+58+tall+66);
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

// Ảnh “Hẹn màu”: mỗi người một ô với đúng bộ gợi ý, chấm màu và tên gọi, để cả nhóm nhìn một tấm là hiểu.
export const GROUP_CARD=[1080,1350] as const;
const HEAD=222,FOOT=66;
export type GroupCard={title:string;note:string;people:{name:string;shade:{name:string;hex:string};panel:string;selection:ClothingSelection}[];/** Số ô mỗi hàng. */rows:number[];site:string};
/** Chỗ của từng ô trên ảnh, tính theo phần trăm, để đặt vùng chạm đúng lên từng người. */
export function groupBoxes(rows:number[]){
 const [width,height]=GROUP_CARD,each=(height-HEAD-FOOT)/rows.length;return rows.flatMap((size,row)=>Array.from({length:size},(_,at)=>({x:width*at/size,y:HEAD+each*row,w:width/size,h:each})));
}
const fitText=(ctx:Ctx,text:string,width:number,weight:number,size:number,least:number,face:string)=>{let now=size;do ctx.font=weight+' '+now+'px '+face;while(ctx.measureText(text).width>width&&--now>least);return now;};
export async function drawGroupCard(ctx:Ctx,{title,note,people,rows,site}:GroupCard,catalog:ClothingPiece[],photoOf:PhotoOf){
 const [width,height]=GROUP_CARD,boxes=groupBoxes(rows);ctx.fillStyle='#ffffff';ctx.fillRect(0,0,width,height);ctx.fillStyle=INK;ctx.textBaseline='alphabetic';ctx.textAlign='left';
 spaced(ctx,-2.2);fitText(ctx,title,width-108,800,92,48,DISPLAY);ctx.fillText(title,52,116);spaced(ctx,-1.1);fitText(ctx,note,width-108,520,45,28,TEXT);ctx.fillText(note,56,182);
 for(const [index,person] of people.entries()){
  const {x,y,w,h}=boxes[index],tight=w<400,label=tight?122:92;ctx.fillStyle=person.panel;ctx.fillRect(x,y,Math.ceil(w),Math.ceil(h));
  await drawOutfit(ctx,person.selection,catalog,{x:x+20,y:y+26,w:w-40,h:h-label-34},photoOf);
  const line=y+h-(tight?74:40),dot=tight?18:23,left=x+(tight?20:34);ctx.beginPath();ctx.arc(left+dot,line-dot*.62,dot+4,0,Math.PI*2);ctx.fillStyle='#ffffff';ctx.fill();ctx.beginPath();ctx.arc(left+dot,line-dot*.62,dot-1,0,Math.PI*2);ctx.fillStyle=person.shade.hex;ctx.fill();
  ctx.fillStyle=INK;const at=left+dot*2+18,shade=person.shade.name.toLowerCase();
  if(tight){spaced(ctx,-1);fitText(ctx,person.name,x+w-at-12,740,44,24,TEXT);ctx.fillText(person.name,at,line);spaced(ctx,-.8);fitText(ctx,shade,w-34,540,38,22,TEXT);ctx.fillText(shade,left,line+48);}
  else{spaced(ctx,-.9);ctx.font='540 41px '+TEXT;const wide=ctx.measureText(shade).width;ctx.textAlign='right';ctx.fillText(shade,x+w-32,line);ctx.textAlign='left';spaced(ctx,-1.4);fitText(ctx,person.name,x+w-32-wide-22-at,740,51,26,TEXT);ctx.fillText(person.name,at,line);}
 }
 ctx.fillStyle=INK;spaced(ctx,-.6);ctx.font='560 31px '+TEXT;ctx.fillText('Hẹn màu bằng Tôi Tự Lập',56,height-22);ctx.textAlign='right';ctx.fillText(site,width-56,height-22);ctx.textAlign='left';
}
export async function groupCardFile(card:GroupCard,catalog:ClothingPiece[],photoOf:PhotoOf):Promise<File>{
 const text=[card.title,card.note,...card.people.map(person=>person.name+' '+person.shade.name.toLowerCase()),'Hẹn màu bằng Tôi Tự Lập '+card.site].join(' ');
 await Promise.all(['800 92px Bricolage','520 45px Geist','740 51px Geist','560 31px Geist'].map(font=>document.fonts?.load(font,text).catch(()=>[])));
 const canvas=sheet(...GROUP_CARD),ctx=canvas.getContext('2d');if(!ctx)throw new Error('canvas');await drawGroupCard(ctx,card,catalog,photoOf);
 const blob=await new Promise<Blob|null>(done=>canvas.toBlob(done,'image/jpeg',.92));if(!blob)throw new Error('canvas');return new File([blob],'hen-mau.jpg',{type:'image/jpeg'});
}

// Ảnh “Nhìn lại tháng”: ba từ gọi tên tháng, dải màu hay mặc, ba món chủ lực và tờ lịch những bộ đã mặc.
export const MONTH_CARD=[1080,1350] as const;
export type MonthCard={/** “Tháng 12 của tôi”. */name:string;title:string;colours:{hex:string;share:number}[];heroes:{piece:ClothingPiece;name:string;times:number}[];/** Từng tuần của tháng; ngày nào có bộ thì kèm bộ đó. */weeks:{date:number;selection:ClothingSelection|null}[][];site:string};
export async function drawMonthCard(ctx:Ctx,{name,title,colours,heroes,weeks,site}:MonthCard,catalog:ClothingPiece[],photoOf:PhotoOf){
 const [width,height]=MONTH_CARD,left=56,wide=width-112;ctx.fillStyle='#ddd0ff';ctx.fillRect(0,0,width,height);ctx.fillStyle=INK;ctx.textBaseline='alphabetic';ctx.textAlign='left';
 ctx.font='560 40px '+TEXT;spaced(ctx,-1);ctx.fillText(name,left+2,92);spaced(ctx,-2.8);fitText(ctx,title,wide,800,104,56,DISPLAY);ctx.fillText(title,left,196);
 ctx.save();ctx.beginPath();const round=28,bar={x:left,y:232,w:wide,h:56};ctx.moveTo(bar.x+round,bar.y);ctx.arcTo(bar.x+bar.w,bar.y,bar.x+bar.w,bar.y+bar.h,round);ctx.arcTo(bar.x+bar.w,bar.y+bar.h,bar.x,bar.y+bar.h,round);ctx.arcTo(bar.x,bar.y+bar.h,bar.x,bar.y,round);ctx.arcTo(bar.x,bar.y,bar.x+bar.w,bar.y,round);ctx.closePath();ctx.clip();let from=bar.x;for(const {hex,share} of colours){const size=bar.w*share/100;ctx.fillStyle=hex;ctx.fillRect(from,bar.y,size+1,bar.h);from+=size;}ctx.restore();
 const each=(wide-32)/3;for(const [index,hero] of heroes.entries()){
  const box={x:left+index*(each+16),y:312,w:each,h:304};panel(ctx,box,46,'#f6f2ff');const image=await art(hero.piece,false,photoOf);if(image){const ratio=Math.min((each-70)/image.width,170/image.height),w=image.width*ratio,h=image.height*ratio;ctx.save();ctx.shadowColor='#1b181230';ctx.shadowBlur=14;ctx.shadowOffsetY=8;ctx.drawImage(image,box.x+(each-w)/2,box.y+22+(170-h)/2,w,h);ctx.restore();}
  ctx.fillStyle=INK;ctx.textAlign='center';spaced(ctx,-1.2);fitText(ctx,hero.name,each-28,700,36,24,TEXT);ctx.fillText(hero.name,box.x+each/2,box.y+242);spaced(ctx,-.6);ctx.font='500 31px '+TEXT;ctx.fillText(hero.times+' lần',box.x+each/2,box.y+282);ctx.textAlign='left';
 }
 const board={x:36,y:640,w:width-72,h:632};panel(ctx,board,54,'#f1f4f9');const cell=(board.w-36)/7,tall=(board.h-82)/weeks.length;ctx.textAlign='center';
 ['T2','T3','T4','T5','T6','T7','CN'].forEach((day,index)=>{ctx.fillStyle='#5d5749';ctx.font='560 27px '+TEXT;spaced(ctx,-.4);ctx.fillText(day,board.x+18+cell*(index+.5),board.y+46);});
 for(const [row,week] of weeks.entries())for(const [column,{date,selection}] of week.entries()){
  if(!date)continue;const box={x:board.x+18+cell*column+4,y:board.y+64+tall*row+4,w:cell-8,h:tall-8};if(!selection){ctx.fillStyle='#8a8477';ctx.font='500 26px '+TEXT;ctx.fillText(String(date),box.x+box.w/2,box.y+box.h/2+9);continue;}
  panel(ctx,box,24,'#ffffff');await drawOutfit(ctx,{...selection,bag:'bag-none'},catalog,{x:box.x+30,y:box.y+10,w:box.w-38,h:box.h-18},photoOf);ctx.fillStyle='#5d5749';ctx.font='560 22px '+TEXT;ctx.textAlign='left';ctx.fillText(String(date),box.x+12,box.y+30);ctx.textAlign='center';
 }
 ctx.textAlign='left';ctx.fillStyle=INK;spaced(ctx,-.6);ctx.font='560 31px '+TEXT;ctx.fillText('Mặc gì, Tôi Tự Lập',left+2,height-32);ctx.textAlign='right';ctx.fillText(site,width-left-2,height-32);ctx.textAlign='left';
}
export async function monthCardFile(card:MonthCard,catalog:ClothingPiece[],photoOf:PhotoOf):Promise<File>{
 const text=[card.name,card.title,...card.heroes.map(hero=>hero.name),'0123456789 lần T2 CN Mặc gì, Tôi Tự Lập '+card.site].join(' ');
 await Promise.all(['800 104px Bricolage','560 40px Geist','700 36px Geist','500 31px Geist'].map(font=>document.fonts?.load(font,text).catch(()=>[])));
 const canvas=sheet(...MONTH_CARD),ctx=canvas.getContext('2d');if(!ctx)throw new Error('canvas');await drawMonthCard(ctx,card,catalog,photoOf);
 const blob=await new Promise<Blob|null>(done=>canvas.toBlob(done,'image/jpeg',.92));if(!blob)throw new Error('canvas');return new File([blob],'nhin-lai-thang.jpg',{type:'image/jpeg'});
}
