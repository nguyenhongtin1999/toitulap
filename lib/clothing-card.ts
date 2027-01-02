// Mặc gì · Vẽ ảnh “Mặc bộ nào?”: hai bộ đặt cạnh nhau, đánh số 1 và 2, để gửi cho bạn bè hỏi ý.
// Ảnh vẽ ngay trên máy và chỉ rời máy khi người dùng tự bấm gửi. Mỗi món được vẽ đúng như trên trang: ảnh thật, dáng tô màu, hoặc ảnh tự chụp.
import type {ClothingPiece,ClothingSelection} from '../content/clothing-catalog';
import {HAIR_ANGLES,hairFigure,type HairStyle} from '../content/clothing-hair';
import {LEVEL_WORDS,poseFigure,STEP_WORDS,type ClothingPose,type PoseLevel,type PoseLook,type PoseShot} from '../content/clothing-poses';
import type {WornFigure} from '../content/clothing-worn';
import {clothingExtra,extraSrc,readExtras} from './clothing-extras.mjs';
import {fitLayout,garmentCut,wornCatalog,wornSide} from './clothing-fit.mjs';
import {opensUp} from './clothing-kinds.mjs';
import {garmentShort} from './clothing-match.mjs';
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
async function drawExtras(ctx:Ctx,ids:string[],who:'nam'|'nu'|null,x:number,y:number){
 const items=await Promise.all(ids.flatMap(id=>clothingExtra(id,who)||[]).map(extra=>load(extraSrc(extra))));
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
  const outfit=outfits[index],tall=box.h-240-row;panel(ctx,box,58,colour);await drawOutfit(ctx,outfit.selection,catalog,{x:box.x+30,y:box.y+58,w:box.w-60,h:tall},photoOf);if(row)await drawExtras(ctx,readExtras(outfit.extras),wornSide(catalog),box.x+box.w/2,box.y+58+tall+66);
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
export type GroupCard={title:string;note:string;people:{name:string;/** Mỗi người một bên, nên hình đồ theo đúng dáng của người đó. */who:'nam'|'nu';shade:{name:string;hex:string};panel:string;selection:ClothingSelection}[];/** Số ô mỗi hàng. */rows:number[];site:string};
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
  await drawOutfit(ctx,person.selection,wornCatalog(catalog,person.who),{x:x+20,y:y+26,w:w-40,h:h-label-34},photoOf);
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

// Thẻ “Chụp giúp mình kiểu này nhé”: khung ngắm có người mẫu đúng dáng, hình nhìn từ bên cạnh cho biết máy cao và xa tới đâu, rồi ba dòng dặn.
export const SHOT_CARD=[1080,1350] as const;
const FRAME:Box={x:52,y:256,w:570,h:692},SIDE:Box={x:651,y:256,w:377,h:692};
// Nét biểu tượng của lucide (ISC), cùng bộ với các nút trong app.
const SHOT_ICONS:Record<'phone'|'height'|PoseLook,string[]>={
 phone:['M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z','M12 18h.01'],
 height:['M3 7V5a2 2 0 0 1 2-2h2','M17 3h2a2 2 0 0 1 2 2v2','M21 17v2a2 2 0 0 1-2 2h-2','M7 21H5a2 2 0 0 1-2-2v-2','M7 12h10'],
 feet:['M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z','M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z','M16 17h4','M4 13h4'],
 crop:['M6 2v14a2 2 0 0 0 2 2h14','M18 22V8a2 2 0 0 0-2-2H2'],
 wait:['M10 2h4','M12 14l3-3','M4 14a8 8 0 1 0 16 0a8 8 0 1 0-16 0'],
 space:['M18 8l4 4-4 4','M2 12h20','M6 8l-4 4 4 4'],
};
/** Chỗ máy cao tới đâu trên hình bên cạnh (khung 300 × 330, mặt đất ở 312). */
const PHONE_AT:Record<PoseLevel,number>={mat:88,co:103,vai:112,nguc:133,bung:158,hong:186},SEAT_AT:Partial<Record<PoseLevel,number>>={nguc:186,mat:172};
/** Người và máy nhìn từ bên cạnh. Người ngồi thì vẽ người ngồi, để đúng chỗ hạ máy. */
function sideView(ctx:Ctx,body:ClothingPose['body'],{steps,level}:PoseShot){
 const seat=body==='sit'||body==='low',y=seat?SEAT_AT[level]??PHONE_AT[level]:PHONE_AT[level],x=steps===2?206:251,limb=(path:string,width:number)=>{ctx.lineWidth=width;ctx.stroke(new Path2D(path));},dot=(cx:number,cy:number)=>{ctx.beginPath();ctx.arc(cx,cy,22,0,Math.PI*2);ctx.fill();};
 ctx.strokeStyle=ctx.fillStyle=INK;ctx.lineCap='round';ctx.lineJoin='round';
 if(body==='lean'){ctx.fillStyle='#e6cf84';ctx.fillRect(12,120,16,192);ctx.fillStyle=INK;}
 if(seat){const top=body==='sit'?246:268;ctx.fillStyle='#e6cf84';ctx.beginPath();ctx.rect(16,top,76,312-top);ctx.fill();ctx.fillStyle=INK;}
 if(body==='sit'){dot(52,146);ctx.fill(new Path2D('M35 178 q17 -12 34 0 l5 62 h-42 z'));limb('M54 236 H110',22);limb('M112 238 V300',17);}
 else if(body==='low'){dot(80,176);limb('M56 254 L67 212',33);limb('M58 258 L114 240',20);limb('M115 242 L118 301',17);}
 else{dot(54,84);ctx.fill(new Path2D(body==='walk'?'M36 116 q18 -12 36 0 l6 92 l-48 0 z':'M36 116 q18 -12 36 0 l6 92 l-10 0 l-4 102 l-22 0 l-4 -102 l-10 0 z'));if(body==='walk'){limb('M46 206 L30 301',19);limb('M62 206 L84 301',19);}}
 ctx.lineCap='butt';limb('M10 312 H290',3);ctx.setLineDash([9,9]);limb('M'+(x-19)+' '+y+' H'+(body==='low'?110:86),3);ctx.setLineDash([4,8]);limb('M'+x+' '+(y+30)+' V308',3);ctx.setLineDash([]);
 const from=seat?134:body==='walk'?110:96;if(x-23-from>30){limb('M'+from+' 284 H'+(x-23),3);limb('M'+(from+8)+' 276 l-9 8 l9 8 M'+(x-31)+' 276 l9 8 l-9 8',3);}
 ctx.beginPath();ctx.moveTo(x-6,y-26);ctx.arcTo(x+13,y-26,x+13,y+26,7);ctx.arcTo(x+13,y+26,x-13,y+26,7);ctx.arcTo(x-13,y+26,x-13,y-26,7);ctx.arcTo(x-13,y-26,x+13,y-26,7);ctx.closePath();ctx.fillStyle='#ffd43a';ctx.fill();ctx.lineWidth=4;ctx.stroke();
}
export async function drawShotCard(ctx:Ctx,pose:ClothingPose){
 const shot=pose.shot;if(!shot)throw new Error('solo');
 const [width,height]=SHOT_CARD,figure=poseFigure(pose),image=await load(figure.src[0]);if(!image)throw new Error('picture');
 ctx.fillStyle='#ffffff';ctx.fillRect(0,0,width,height);ctx.fillStyle=INK;ctx.textBaseline='alphabetic';ctx.textAlign='left';ctx.font='800 78px '+DISPLAY;spaced(ctx,-1.9);ctx.fillText('Chụp giúp mình',FRAME.x,122);ctx.fillText('kiểu này nhé',FRAME.x,205);
 // Khung ngắm: lưới chia ba, người mẫu đúng cỡ cần lấy, bốn góc của máy ảnh.
 panel(ctx,FRAME,52,'#dfe7f5');ctx.save();ctx.clip();ctx.fillStyle='#ffffffb8';for(const part of [1/3,2/3]){ctx.fillRect(FRAME.x+FRAME.w*part-2,FRAME.y,4,FRAME.h);ctx.fillRect(FRAME.x,FRAME.y+FRAME.h*part-2,FRAME.w,4);}
 const tall=pose.feet-pose.top,air=shot.air?112:76,scale=shot.frame==='half'?Math.min((FRAME.h-66)/(tall*.6),(FRAME.w-36)/figure.width):Math.min((FRAME.h-air-18)/tall,(FRAME.w-24)/figure.width),w=figure.width*scale,h=figure.height*scale;
 ctx.drawImage(image,FRAME.x+(FRAME.w-w)/2+(shot.shift||0)*FRAME.w,shot.frame==='half'?FRAME.y+66-pose.top*scale:FRAME.y+FRAME.h-18-pose.feet*scale,w,h);ctx.restore();
 ctx.strokeStyle=INK;ctx.lineWidth=9;ctx.lineCap='butt';for(const [cx,cy,sx,sy] of [[FRAME.x,FRAME.y,1,1],[FRAME.x+FRAME.w,FRAME.y,-1,1],[FRAME.x,FRAME.y+FRAME.h,1,-1],[FRAME.x+FRAME.w,FRAME.y+FRAME.h,-1,-1]]){ctx.beginPath();ctx.moveTo(cx+sx*33,cy+sy*99);ctx.arcTo(cx+sx*33,cy+sy*33,cx+sx*99,cy+sy*33,20);ctx.lineTo(cx+sx*99,cy+sy*33);ctx.stroke();}
 // Nhìn từ bên cạnh.
 panel(ctx,SIDE,52,'#fff3cd');ctx.save();ctx.translate(SIDE.x+21,SIDE.y+49);ctx.scale(1.117,1.117);sideView(ctx,pose.body,shot);ctx.restore();
 ctx.fillStyle=INK;ctx.textAlign='center';spaced(ctx,-1.2);ctx.font='700 47px '+TEXT;ctx.fillText(STEP_WORDS[shot.steps],SIDE.x+SIDE.w/2,857);spaced(ctx,-.7);ctx.font='450 38px '+TEXT;ctx.fillText(LEVEL_WORDS[shot.level],SIDE.x+SIDE.w/2,909);ctx.textAlign='left';
 for(const [index,line] of shot.lines.entries()){
  told(ctx,line,SHOT_ICONS[index===0?'phone':index===1?'height':shot.look||(shot.frame==='half'?'crop':'feet')],982+index*110,width-104);
 }
}
export async function shotCardFile(pose:ClothingPose):Promise<File>{
 const text='Chụp giúp mình kiểu này nhé '+(pose.shot?STEP_WORDS[pose.shot.steps]+' '+LEVEL_WORDS[pose.shot.level]+' '+pose.shot.lines.join(' '):'');
 await Promise.all(['800 78px Bricolage','700 47px Geist','450 38px Geist','540 44px Geist'].map(font=>document.fonts?.load(font,text).catch(()=>[])));
 const canvas=sheet(...SHOT_CARD),ctx=canvas.getContext('2d');if(!ctx)throw new Error('canvas');await drawShotCard(ctx,pose);
 const blob=await new Promise<Blob|null>(done=>canvas.toBlob(done,'image/jpeg',.92));if(!blob)throw new Error('canvas');return new File([blob],'chup-giup-minh.jpg',{type:'image/jpeg'});
}

/** Hình người mẫu trong một khung bo góc: canh giữa theo bề ngang, đứng sát mép dưới, phần thừa thì cắt. */
function bust(ctx:Ctx,image:Art,box:Box,colour:string,fill=.98){
 panel(ctx,box,box.w>450?52:44,colour);ctx.save();ctx.clip();const h=box.h*fill,w=h*image.width/image.height;ctx.drawImage(image,box.x+(box.w-w)/2,box.y+box.h-h,w,h);ctx.restore();
}
/** Một dòng có biểu tượng trên nền xanh nhạt, dùng cho những thẻ có ba dòng dặn. */
function told(ctx:Ctx,line:string,icon:string[],y:number,wide:number){
 panel(ctx,{x:FRAME.x,y,w:wide,h:94},47,'#eef2f9');ctx.save();ctx.translate(FRAME.x+31,y+23.5);ctx.scale(47/24,47/24);ctx.lineWidth=2;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=INK;for(const path of icon)ctx.stroke(new Path2D(path));ctx.restore();
 ctx.fillStyle=INK;spaced(ctx,-.9);fitText(ctx,line,wide-104-34,540,44,32,TEXT);ctx.fillText(line,FRAME.x+104,y+62);
}

// Thẻ “Cắt giúp mình kiểu này nhé”: ba mặt của kiểu tóc và ba dòng cho thợ, lần lượt là độ dài, cách cắt và phần mái.
export const BARBER_CARD=[1080,1350] as const;
const CUT_ICONS=[
 ['M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z','m14.5 12.5 2-2','m11.5 9.5 2-2','m8.5 6.5 2-2','m17.5 15.5 2-2'],
 ['M3 6a3 3 0 1 0 6 0a3 3 0 1 0-6 0','M8.12 8.12 12 12','M20 4 8.12 15.88','M3 18a3 3 0 1 0 6 0a3 3 0 1 0-6 0','M14.8 14.8 20 20'],
 ['M3 7V5a2 2 0 0 1 2-2h2','M17 3h2a2 2 0 0 1 2 2v2','M21 17v2a2 2 0 0 1-2 2h-2','M7 21H5a2 2 0 0 1-2-2v-2','M8 14s1.5 2 4 2 4-2 4-2','M9 9h.01','M15 9h.01'],
];
export async function drawBarberCard(ctx:Ctx,hair:HairStyle){
 if(!hair.cut)throw new Error('solo');const [width,height]=BARBER_CARD,images=await Promise.all(hairFigure(hair).src.map(load)),[front,side,back]=images;if(!front||!side||!back)throw new Error('picture');
 ctx.fillStyle='#ffffff';ctx.fillRect(0,0,width,height);ctx.fillStyle=INK;ctx.textBaseline='alphabetic';ctx.textAlign='left';ctx.font='800 78px '+DISPLAY;spaced(ctx,-1.9);ctx.fillText('Cắt giúp mình',FRAME.x,122);ctx.fillText('kiểu này nhé',FRAME.x,205);
 const small=(SIDE.h-22)/2,boxes:[Art,Box,string][]=[[front,FRAME,'#dfe7f5'],[side,{...SIDE,h:small},'#ffe3ea'],[back,{...SIDE,y:SIDE.y+small+22,h:small},'#fff3cd']];
 for(const [index,[image,box,colour]] of boxes.entries()){
  bust(ctx,image,box,colour,index?1.02:.97);const word=index?HAIR_ANGLES[index]:hair.title;ctx.font=(index?'600 32px ':'700 46px ')+TEXT;spaced(ctx,index?-.7:-1.3);
  const wide=ctx.measureText(word).width+(index?44:64),tall=index?56:80;ctx.save();ctx.shadowColor='#1b181224';ctx.shadowBlur=18;ctx.shadowOffsetY=4;panel(ctx,{x:box.x+(index?16:24),y:box.y+box.h-tall-(index?16:24),w:wide,h:tall},tall/2,'#ffffff');ctx.restore();ctx.fillStyle=INK;ctx.fillText(word,box.x+(index?16+22:24+32),box.y+box.h-(index?16+17:24+25));
 }
 for(const [index,line] of hair.cut.entries())told(ctx,line,CUT_ICONS[index],982+index*110,width-104);
}
export async function barberCardFile(hair:HairStyle):Promise<File>{
 const text='Cắt giúp mình kiểu này nhé '+[hair.title,...HAIR_ANGLES,...(hair.cut||[])].join(' ');
 await Promise.all(['800 78px Bricolage','700 46px Geist','600 32px Geist','540 44px Geist'].map(font=>document.fonts?.load(font,text).catch(()=>[])));
 const canvas=sheet(...BARBER_CARD),ctx=canvas.getContext('2d');if(!ctx)throw new Error('canvas');await drawBarberCard(ctx,hair);
 const blob=await new Promise<Blob|null>(done=>canvas.toBlob(done,'image/jpeg',.92));if(!blob)throw new Error('canvas');return new File([blob],'kieu-toc.jpg',{type:'image/jpeg'});
}

// Thẻ outfit: tên bộ, người mẫu ba góc (hoặc bộ ghép phẳng khi chưa có người mẫu), từng món có tên, và những màu làm nên bộ đồ.
export const LOOK_CARD=[1080,1350] as const;
export type LookCard={title:string;who:'nam'|'nu';/** Màu nền của thẻ. */panel:string;figure:WornFigure|null;selection:ClothingSelection;extras:string[]};
const TILE_HUES=['#bcd5ff','#ffd43a','#dcebad','#ddd0ff','#b9e8d8','#ffbfd3','#ffbf80','#bcd5ff','#dcebad'],ORDER_ON_CARD=['layer','top','bottom','shoes','bag'];
/** Những màu của bộ, bỏ trùng, theo thứ tự món. */
export function lookColours(pieces:ClothingPiece[]){const seen=new Set<string>();return pieces.flatMap(piece=>{const name=piece.color.trim().replace(/^Màu kem$/,'Kem');if(!name||name==='Không màu'||seen.has(name))return [];seen.add(name);return [{name,hex:piece.hex}];});}
/** Các món theo đúng thứ tự nhìn thấy khi mặc: lớp ngoài trước, túi sau cùng. */
export const cardPieces=(selection:ClothingSelection,catalog:ClothingPiece[])=>(effectiveClothing(selection,catalog) as ClothingPiece[]).slice().sort((a,b)=>ORDER_ON_CARD.indexOf(a.slot)-ORDER_ON_CARD.indexOf(b.slot));
/** Tên bộ trên thẻ: hai vế thì mỗi vế một dòng, nhiều vế thì dồn vế ngắn chung dòng, vế nào quá dài mới ngắt theo chữ. */
function titleRows(ctx:Ctx,title:string,wide:number){
 const fits=(text:string)=>ctx.measureText(text).width<=wide,parts=title.split(/(?<=,) /);if(parts.length===2&&parts.every(fits))return parts;
 const rows:string[]=[];let row='';for(const bit of parts.every(fits)?parts:title.split(' ')){const next=row?row+' '+bit:bit;if(row&&!fits(next)){rows.push(row);row=bit;}else row=next;}
 rows.push(row);return rows;
}
export async function drawLookCard(ctx:Ctx,{title,who,panel:ground,figure,selection,extras}:LookCard,catalog:ClothingPiece[],photoOf:PhotoOf){
 const [width,height]=LOOK_CARD,left=52,wide=width-104,pieces=cardPieces(selection,catalog),worn=readExtras(extras).flatMap(id=>clothingExtra(id,who)||[]);
 ctx.fillStyle=ground;ctx.fillRect(0,0,width,height);ctx.fillStyle=INK;ctx.textBaseline='alphabetic';ctx.textAlign='left';
 let size=84,rows:string[]=[];for(;;size-=2){ctx.font='800 '+size+'px '+DISPLAY;spaced(ctx,-size*.025);rows=titleRows(ctx,title,wide);if(size<=58||rows.length<3&&rows.every(row=>ctx.measureText(row).width<=wide))break;}
 if(rows.length>2){let rest=rows.slice(1).join(' ');while(rest.includes(' ')&&ctx.measureText(rest+'…').width>wide)rest=rest.slice(0,rest.lastIndexOf(' '));rows=[rows[0],rest.replace(/,$/,'')+'…'];}
 rows.forEach((row,at)=>ctx.fillText(row,left,44+size+at*size*1.05));
 const head=44+size+(rows.length-1)*size*1.05+30;
 // Từng món một ô nhỏ có tên; nhiều hơn năm món thì xếp hai hàng.
 const items:{art:Promise<Art|null>;name:string}[]=[...pieces.map(piece=>({art:art(piece,false,photoOf),name:(garmentShort(piece) as string).replace(/^./,letter=>letter.toUpperCase())})),...worn.map(extra=>({art:load(extraSrc(extra)),name:extra.short.replace(/^./,letter=>letter.toUpperCase())}))].slice(0,9);
 const row=items.length>5?Math.ceil(items.length/2):items.length,two=items.length>5,tall=two?118:152,label=two?40:66,step=tall+label+(two?6:0),pad=22,gap=14,boxH=pad*2+(two?step*2-6:tall+label),box={x:left-8,y:height-104-boxH,w:wide+16,h:boxH},cell=Math.min(214,(box.w-pad*2-gap*(row-1))/row),pictures=await Promise.all(items.map(item=>item.art));
 // Người mẫu: hình thẳng lớn bên trái, góc nghiêng và phía sau nhỏ hơn bên phải.
 const area={y:head,h:box.y-head-10};
 if(figure){
  const figures=await Promise.all(figure.src.map(load));if(figures.some(image=>!image))throw new Error('picture');const top=who==='nu'?72:10,full=area.h/(1032-top),spots=[[.262,1,0],[.655,.89,-26],[.872,.85,0]];
  for(const [index,image] of figures.entries()){const [at,part,up]=spots[index],scale=Math.min(full*part,(index?330:470)/figure.width),w=figure.width*scale,h=figure.height*scale;ctx.drawImage(image!,width*at-w/2,area.y+area.h-1032*scale+up,w,h);}
 }else await drawOutfit(ctx,selection,catalog,{x:left+90,y:area.y+4,w:wide-180,h:area.h-30},photoOf);
 panel(ctx,box,52,'#ffffffd1');
 for(const [index,item] of items.entries()){
  const line=Math.floor(index/row),count=line?items.length-row:row,x=box.x+(box.w-count*cell-(count-1)*gap)/2+(index-line*row)*(cell+gap),y=box.y+pad+line*step,image=pictures[index];panel(ctx,{x,y,w:cell,h:tall},36,TILE_HUES[index]);
  if(image){const ratio=Math.min((cell-34)/image.width,(tall-22)/image.height),w=image.width*ratio,h=image.height*ratio;ctx.save();ctx.shadowColor='#1b181230';ctx.shadowBlur=10;ctx.shadowOffsetY=5;ctx.drawImage(image,x+(cell-w)/2,y+(tall-h)/2,w,h);ctx.restore();}
  ctx.fillStyle=INK;ctx.textAlign='center';spaced(ctx,-.7);ctx.font='560 27px '+TEXT;
  if(two){fitText(ctx,item.name,cell+8,560,26,18,TEXT);ctx.fillText(item.name,x+cell/2,y+tall+30);}
  else{const said=lines(ctx,item.name,cell+4).slice(0,2);said.forEach((word,at)=>ctx.fillText(word,x+cell/2,y+tall+(said.length>1?28:36)+at*29));}
  ctx.textAlign='left';
 }
 // Dòng cuối: màu của bộ, và tên app.
 const base=height-38;spaced(ctx,-.7);ctx.font='680 31px '+TEXT;ctx.textAlign='right';ctx.fillText('Tôi Tự Lập',width-left,base);const end=width-left-ctx.measureText('Tôi Tự Lập').width-30;ctx.textAlign='left';ctx.font='560 30px '+TEXT;let x=left;
 for(const {name,hex} of lookColours(pieces)){const need=56+ctx.measureText(name).width;if(x+need>end)break;ctx.beginPath();ctx.arc(x+22,base-11,23,0,Math.PI*2);ctx.fillStyle='#ffffffc8';ctx.fill();ctx.beginPath();ctx.arc(x+22,base-11,18,0,Math.PI*2);ctx.fillStyle=hex;ctx.fill();ctx.fillStyle=INK;ctx.fillText(name,x+54,base);x+=need+28;}
}
export async function lookCardFile(card:LookCard,catalog:ClothingPiece[],photoOf:PhotoOf):Promise<File>{
 const text=[card.title,...cardPieces(card.selection,catalog).map(piece=>piece.name+' '+garmentShort(piece)+' '+piece.color),...readExtras(card.extras).flatMap(id=>clothingExtra(id)?.short||[]),'Tôi Tự Lập ĐÁSƠ'].join(' ');
 await Promise.all(['800 84px Bricolage','560 27px Geist','680 31px Geist'].map(font=>document.fonts?.load(font,text).catch(()=>[])));
 const canvas=sheet(...LOOK_CARD),ctx=canvas.getContext('2d');if(!ctx)throw new Error('canvas');await drawLookCard(ctx,card,catalog,photoOf);
 const blob=await new Promise<Blob|null>(done=>canvas.toBlob(done,'image/jpeg',.92));if(!blob)throw new Error('canvas');return new File([blob],'the-outfit.jpg',{type:'image/jpeg'});
}
