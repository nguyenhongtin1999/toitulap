import {validTaskDate} from './task-records.mjs';

export const PET_PHOTO_MAX=18000;
export const PET_CARD_THEMES={
 rose:{label:'Dâu sữa',note:'Ngọt một chút, yêu thật nhiều.',paper:'#ffe6ec',soft:'#fff7f8',ink:'#4a2033',accent:'#a62c50',line:'#bf7e92',decoration:'#f9b9cd'},
 mint:{label:'Bơ non',note:'Một chiếc bé rất chill.',paper:'#e3efcf',soft:'#f7faee',ink:'#253e2a',accent:'#355e34',line:'#839b70',decoration:'#c6dda6'},
 sky:{label:'Mây xanh',note:'Bầu trời nhỏ của mình.',paper:'#dcecfb',soft:'#f5faff',ink:'#223c5d',accent:'#31598b',line:'#829dbb',decoration:'#b9d6f4'},
 lilac:{label:'Tím mơ',note:'Nhẹ như một giấc mơ.',paper:'#eae1fa',soft:'#fcf8ff',ink:'#432c5f',accent:'#6c438f',line:'#a58bbb',decoration:'#d2bff0'},
 sun:{label:'Nắng nhỏ',note:'Bé là một ngày có nắng.',paper:'#ffedbf',soft:'#fffbef',ink:'#573b1b',accent:'#815011',line:'#b29a61',decoration:'#f7d584'},
 night:{label:'Đêm sao',note:'Ngôi sao sáng nhất nhà.',paper:'#283450',soft:'#34415e',ink:'#fff4da',accent:'#ffe0a0',line:'#8d94aa',decoration:'#424f71'},
 platinum:{label:'Bạch kim',note:'Một dấu yêu, một nét tinh tế.',paper:'#e7e8ee',soft:'#fafaff',ink:'#25273e',accent:'#4d4675',line:'#9793ae',decoration:'#d0cfdf'},
 noir:{label:'Hắc kim',note:'Dành điều quý giá cho người bạn nhỏ.',paper:'#242222',soft:'#302b29',ink:'#fff2d4',accent:'#e9cf98',line:'#9c8358',decoration:'#514438'},
};
export const PET_CARD_TIERS={platinum:'plus',noir:'pro'};
export const petThemeTier=theme=>Object.hasOwn(PET_CARD_TIERS,theme)?PET_CARD_TIERS[theme]:'';
export function petThemeAllowed(theme,plan='free'){const tier=petThemeTier(theme);return Object.hasOwn(PET_CARD_THEMES,theme)&&(!tier||plan==='pro'||tier==='plus'&&plan==='plus');}
export const petEffectiveTheme=(theme,plan='free')=>petThemeAllowed(theme,plan)?theme:'rose';
/** Preserve an expired selection for later renewal, but reject newly applying a locked design on the server. */
export function petThemesAuthorized(next,previous,plan='free'){
 return next.pets.every(p=>petThemeAllowed(p.identity?.theme||'rose',plan)||previous?.pets?.some(old=>old.id===p.id&&old.identity?.theme===p.identity?.theme));
}
export function petCarouselIndex(left,positions){if(!positions.length)return 0;return positions.reduce((best,x,n)=>Math.abs(x-left)<Math.abs(positions[best]-left)?n:best,0);}
/** Legacy profiles receive a read-only default, without changing their saved data. @returns {import('./pet-types').PetIdentity} */
export const petIdentity=p=>({version:1,photo:'',theme:'rose',features:'',fur:'',nickname:'',guardian:'',hometown:'',adoptedOn:'',bio:'',status:'active',memorialDay:'',tribute:'',hidden:false,memorialReason:'',lastSeen:'',...p.identity});
export function petRemembrance(p){
 const i=petIdentity(p),missing=i.status==='memorial'&&i.memorialReason==='missing',passed=i.status==='memorial'&&i.memorialReason==='passed';
 return {active:i.status==='memorial',missing,passed,label:missing?'Đang tìm bé':passed?'Tưởng nhớ bé':'Góc tưởng nhớ',title:missing?'Vẫn đợi ngày bé trở về.':passed?'Luôn có bé trong tim.':'Một góc dành để nhớ bé.',dateLabel:missing?'Mất tích từ':passed?'Ngày bé rời xa':'Ngày muốn nhớ',footer:missing?'Mong ngày bé trở về.':passed?'Luôn ở trong tim':'Một góc để nhớ bé'};
}
export const PET_SEX={unknown:'Chưa ghi',female:'Cái',male:'Đực'};
export const petCardNumber=p=>'TTL-'+p.id.replace(/[^A-Za-z0-9]/g,'').slice(-12).toUpperCase();
export const petCardDate=d=>d?d.split('-').reverse().join('/'):'Chưa ghi';
/** Validate the bounded, local JPEG portrait. URLs and executable image formats are never accepted. */
export function validPetPhoto(value){
 if(value==='')return true;
 if(typeof value!=='string'||value.length>PET_PHOTO_MAX||!value.startsWith('data:image/jpeg;base64,'))return false;
 const raw=value.slice(23);if(!raw||raw.length%4||!/^[A-Za-z0-9+/]+={0,2}$/.test(raw))return false;
 try{
  const b=atob(raw),u=i=>b.charCodeAt(i);if(b.length<24||u(0)!==255||u(1)!==216||u(2)!==255||u(b.length-2)!==255||u(b.length-1)!==217)return false;
  let i=2;
  while(i+9<b.length){
   if(u(i++)!==255)return false;while(u(i)===255)i++;const marker=u(i++);
   if(marker===218||marker===217)return false;
   const n=(u(i)<<8)|u(i+1);if(n<2||i+n>b.length)return false;
   if([192,193,194].includes(marker)){const height=(u(i+3)<<8)|u(i+4),width=(u(i+5)<<8)|u(i+6);return n>=8&&width>=72&&width<=240&&height>=96&&height<=320&&width*4===height*3;}
   i+=n;
  }
 }catch{return false;}
 return false;
}
export function validPetIdentity(i,today,birthday=''){
 const sizes={features:240,fur:60,nickname:60,guardian:100,hometown:100,bio:500,tribute:500};
 const keys=['version','photo','theme','features','fur','nickname','guardian','hometown','adoptedOn','bio','status','memorialDay','tribute','hidden'];
 if(!i||typeof i!=='object'||Array.isArray(i)||!keys.every(k=>Object.hasOwn(i,k))||Object.keys(i).some(k=>!keys.includes(k)&&!['memorialReason','lastSeen'].includes(k)))return false;
 return i.version===1&&Object.hasOwn(PET_CARD_THEMES,i.theme)&&validPetPhoto(i.photo)&&typeof i.hidden==='boolean'&&Object.entries(sizes).every(([k,n])=>typeof i[k]==='string'&&i[k].length<=n)&&['active','memorial'].includes(i.status)&&(i.memorialReason===undefined||['','missing','passed'].includes(i.memorialReason))&&(i.lastSeen===undefined||typeof i.lastSeen==='string'&&i.lastSeen.length<=200&&(!i.lastSeen||i.memorialReason==='missing'))&&[i.adoptedOn,i.memorialDay].every(d=>d===''||typeof d==='string'&&validTaskDate(d)&&d<=today&&(!birthday||d>=birthday))&&(i.status==='memorial'||i.memorialDay===''&&i.tribute===''&&!i.memorialReason&&!i.lastSeen)&&(!i.memorialDay||!i.adoptedOn||i.memorialDay>=i.adoptedOn);
}
const species={cat:'Mèo',dog:'Chó',other:'Bé khác'};
/** Publicly shareable card facts only. Care notes, vet details, routines and expenses stay out. */
export function petCardText(p,contact=false){
 const i=petIdentity(p),d=p.details||{};
 return ['CĂN CƯỚC THÚ CƯNG · TÔI TỰ LẬP',petCardNumber(p),'Tên: '+p.name,i.nickname&&'Tên ở nhà: '+i.nickname,'Loài: '+species[p.species],d.breed&&'Giống: '+d.breed,'Giới tính: '+(PET_SEX[d.sex]||PET_SEX.unknown),'Ngày sinh: '+petCardDate(p.birthday),i.fur&&'Màu lông: '+i.fur,i.features&&'Dấu riêng: '+i.features,i.status==='memorial'&&petRemembrance(p).footer+(i.memorialDay?' · '+petCardDate(i.memorialDay):''),contact&&p.ownerPhone&&'Liên hệ: '+p.ownerPhone,'Thẻ kỷ niệm do người chăm tự tạo.'].filter(Boolean).join('\n');
}
/** A compact offline payload, without a private Site URL or hidden care information. */
export function petQrText(p,contact=false){
 const i=petIdentity(p);
 return ['THÚ CƯNG · '+petCardNumber(p),'Tên: '+p.name,'Loài: '+species[p.species],'Giới tính: '+(PET_SEX[p.details?.sex]||PET_SEX.unknown),p.birthday&&'Sinh: '+petCardDate(p.birthday),i.status==='memorial'&&petRemembrance(p).label,contact&&p.ownerPhone&&'Liên hệ: '+p.ownerPhone].filter(Boolean).join('\n');
}
