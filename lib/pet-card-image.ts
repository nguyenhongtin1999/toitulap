import {PET_CARD_THEMES,PET_SEX,petIdentity,petCardDate,validPetPhoto,petEffectiveTheme,petThemeTier,petRemembrance} from './pet-identity.mjs';
import {petQrMatrix} from './pet-qr.mjs';
import {wallpaperCropGeometry,type WallpaperCrop} from './wallpaper-crop.mjs';
import type {PetProfile} from './pet-types';

export async function cropPetPhoto(image:HTMLImageElement,crop:WallpaperCrop):Promise<string>{
 const geometry=wallpaperCropGeometry(image.naturalWidth,image.naturalHeight,3/4,crop).source;
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');if(!ctx)throw new Error('Trình duyệt chưa tạo được ảnh. Hãy thử lại.');
 // A bounded portrait keeps offline, backup and account sync available for all five pets.
 for(const width of [240,180,144,108,72]){
  canvas.width=width;canvas.height=width*4/3;ctx.fillStyle='#fff7f8';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(image,geometry.x,geometry.y,geometry.width,geometry.height,0,0,canvas.width,canvas.height);
  for(const quality of [.84,.7,.55,.42]){const data=canvas.toDataURL('image/jpeg',quality);if(validPetPhoto(data))return data;}
 }
 throw new Error('Ảnh có nhiều chi tiết quá. Thử một ảnh chân dung rõ bé hơn.');
}
export const petCardFilename=(p:PetProfile)=>'can-cuoc-'+(p.name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').replace(/[^A-Za-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,50)||'thu-cung')+'.png';
type Paint=CanvasRenderingContext2D;
function box(c:Paint,x:number,y:number,w:number,h:number,r:number,fill:string){c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();}
function paw(c:Paint,x:number,y:number,s:number,color:string){c.save();c.translate(x,y);c.scale(s,s);c.fillStyle=color;for(const [a,b,r] of [[-16,-13,8],[0,-21,9],[16,-13,8],[-27,2,7],[27,2,7],[0,12,20]]){c.beginPath();c.arc(a,b,r,0,Math.PI*2);c.fill();}c.restore();}
/** Wrap arbitrary user text, including long unbroken names, without crossing field boundaries. */
export function petCardLines(c:Pick<Paint,'measureText'>,text:string,width:number,max:number){
 const lines:string[]=[];let line='';
 for(const word of text.replace(/\s+/g,' ').trim().split(' ')){
  const next=line?line+' '+word:word;if(c.measureText(next).width<=width){line=next;continue;}
  if(line){lines.push(line);line='';}
  const clusters=typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(word),s=>s.segment):Array.from(word);
  for(const char of clusters){if(line&&c.measureText(line+char).width>width){lines.push(line);line='';}line+=char;}
 }
 if(line)lines.push(line.trim());if(lines.length<=max)return lines;
 const clipped=lines.slice(0,max);let last=clipped[max-1];while(last&&c.measureText(last+'…').width>width)last=Array.from(last).slice(0,-1).join('');clipped[max-1]=last+'…';return clipped;
}
function text(c:Paint,value:string,x:number,y:number,w:number,size:number,color:string,weight=600,max=1){c.fillStyle=color;c.font=`${weight>=750?800:weight>=650?700:600} ${size}px "Geist", Arial, sans-serif`;const lines=petCardLines(c,value,w,max);lines.forEach((line,i)=>c.fillText(line,x,y+i*size*1.4));return lines.length;}
function field(c:Paint,label:string,value:string,x:number,y:number,w:number,ink:string,accent:string,max=1){text(c,label.toLocaleUpperCase('vi-VN'),x,y,w,19,accent,650);text(c,value||'Chưa ghi',x,y+36,w,28,ink,650,max);}
function imageFrom(src:string):Promise<HTMLImageElement>{return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('Chưa đọc được ảnh thẻ. Thử tải lại ảnh.'));img.src=src;});}
export function downloadPetBlob(blob:Blob,filename:string){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);}
export async function petCardBlob(p:PetProfile,contact=false,plan='free'):Promise<Blob>{
 const i=petIdentity(p),theme=petEffectiveTheme(i.theme,plan) as keyof typeof PET_CARD_THEMES,t=PET_CARD_THEMES[theme],d=p.details,tier=petThemeTier(theme),remember=petRemembrance(p);
 await document.fonts?.ready;
 if(document.fonts?.load)await Promise.all([document.fonts.load('600 28px "Geist"','CĂN CƯỚC THÚ CƯNG '+p.name),document.fonts.load('800 48px "Geist"','CĂN CƯỚC THÚ CƯNG '+p.name)]);
 const canvas=document.createElement('canvas');canvas.width=1600;canvas.height=860;const c=canvas.getContext('2d');if(!c)throw new Error('Trình duyệt chưa tạo được ảnh thẻ.');
 box(c,0,0,1600,860,42,t.paper);
 if(tier){
  c.save();c.beginPath();c.roundRect(0,0,1600,860,42);c.clip();const foil=c.createLinearGradient(0,0,1600,860);
  for(const [stop,color] of (theme==='platinum'?[[0,'#f5f4f9'],[.28,'#dddfe9'],[.5,'#fafaff'],[.75,'#d5d5e1'],[1,'#ececf2']]:[[0,'#242222'],[.5,'#302b29'],[1,'#1c1b1b']]) as [number,string][])foil.addColorStop(stop,color);
  c.fillStyle=foil;c.fillRect(0,0,1600,860);c.strokeStyle=t.accent;c.lineWidth=1.5;c.globalAlpha=.16;
  for(const r of [180,214]){c.beginPath();c.arc(1370,570,r,0,Math.PI*2);c.stroke();}
  c.beginPath();c.moveTo(1370,510);c.lineTo(1408,570);c.lineTo(1370,630);c.lineTo(1332,570);c.closePath();c.stroke();c.restore();
 }else{c.save();c.globalAlpha=.5;for(let x=30;x<1600;x+=100)for(let y=25;y<860;y+=100){c.fillStyle=t.decoration;c.beginPath();c.arc(x,y,2.5,0,Math.PI*2);c.fill();}c.restore();}
 c.strokeStyle=t.line;c.lineWidth=2;c.beginPath();c.roundRect(24,24,1552,812,28);c.stroke();
 if(tier){c.globalAlpha=.45;c.strokeStyle=t.accent;c.beginPath();c.roundRect(34,34,1532,792,22);c.stroke();c.globalAlpha=1;box(c,1450,37,82,29,7,t.accent);text(c,tier==='pro'?'Pro':'Plus',1467,58,58,18,t.paper,800);}
 box(c,65,65,58,58,tier?29:19,t.accent);paw(c,94,94,.6,t.soft);
 text(c,'TÔI TỰ LẬP',145,84,1030,23,t.accent,750);
 text(c,'CĂN CƯỚC THÚ CƯNG',145,132,1030,40,t.ink,800);
 const qr=petQrMatrix(p,contact),unit=Math.floor(180/(qr.size+8)),side=unit*(qr.size+8),qx=Math.round(1360+(180-side)/2),qy=Math.round(82+(180-side)/2);box(c,1352,74,196,196,12,'#ffffff');c.fillStyle='#17202d';
 for(let y=0;y<qr.size;y++)for(let x=0;x<qr.size;x++)if(qr.data[y*qr.size+x])c.fillRect(qx+(x+4)*unit,qy+(y+4)*unit,unit,unit);
 box(c,65,211,300,400,16,t.soft);
 if(i.photo){const img=await imageFrom(i.photo);c.save();c.beginPath();c.roundRect(65,211,300,400,16);c.clip();c.drawImage(img,65,211,300,400);c.restore();}
 else{paw(c,215,353,1.1,t.decoration);text(c,'CHÂN DUNG CỦA BÉ',88,462,254,18,t.accent,700,2);text(c,'Ảnh 3 × 4',155,520,135,19,t.accent,500);}
 text(c,'TÊN CỦA BÉ',417,235,850,18,t.accent,700);
 const nameLines=text(c,p.name,417,289,850,47,t.ink,800,2);
 if(i.nickname)text(c,i.nickname,417,330+(nameLines-1)*65.8,850,21,t.accent,600);
 field(c,'Giới tính',PET_SEX[d?.sex||'unknown'],417,430,400,t.ink,t.accent);
 field(c,'Ngày sinh',petCardDate(p.birthday),993,430,520,t.ink,t.accent);
 field(c,'Loài / giống',[{cat:'Mèo',dog:'Chó',other:'Bé khác'}[p.species],d?.breed].filter(Boolean).join(' · '),417,536,510,t.ink,t.accent,2);
 field(c,'Màu lông',i.fur,993,536,520,t.ink,t.accent,2);
 field(c,'Đặc điểm nhận dạng',i.features,417,662,1096,t.ink,t.accent,3);
 c.strokeStyle=t.line;c.beginPath();c.moveTo(65,803);c.lineTo(1535,803);c.stroke();
 text(c,contact&&p.ownerPhone?'LIÊN HỆ: '+p.ownerPhone:remember.active?remember.footer:t.note,65,829,1050,20,t.accent,650);
 text(c,'THẺ KỶ NIỆM',1370,829,175,17,t.accent,650);
 return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('Chưa xuất được ảnh thẻ. Hãy thử lại.')),'image/png'));
}
