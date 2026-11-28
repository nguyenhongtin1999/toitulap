import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import jsQR from 'jsqr';
import {emptyPets,newPet,savePetProfile,savePetIdentity,removePetIdentity,removePet,validPets,savePetExtra,savePetDayNote} from '../lib/pet-care.mjs';
import {PET_CARD_THEMES,PET_PHOTO_MAX,petIdentity,petCardText,petQrText,petCardNumber,validPetPhoto} from '../lib/pet-identity.mjs';
import {petQrMatrix} from '../lib/pet-qr.mjs';
import {validLifeRecord,assertLifeConsent} from '../lib/life-records.mjs';
import {parseBackup} from '../lib/backup-records.mjs';
import {normalizeRecords} from '../lib/account-data.mjs';
import {buildAssistantContext} from '../lib/assistant-context.mjs';
const at=Date.parse('2026-10-15T08:00:00Z'),day='2026-10-15',key='ttl-life-pets-v1';
function fixture(){const a={...newPet(),name:'Mướp Đậu Đỏ 🐾',birthday:'2024-02-29',ownerPhone:'0901234567',care:'PRIVATE_CARE',food:'PRIVATE_FOOD',vetName:'PRIVATE_VET',vetPhone:'0999999999',details:{breed:'Mèo nhà',sex:'female',likes:'Ngắm mưa',avoid:'PRIVATE_AVOID'}},b={...newPet('dog'),name:'Bông'};return {a,b,s:savePetProfile(savePetProfile(emptyPets(),a,at),b,at)};}
const photo=async(w=180,h=240)=>'data:image/jpeg;base64,'+(await sharp({create:{width:w,height:h,channels:3,background:'#df8b9a'}}).jpeg({quality:72}).toBuffer()).toString('base64');

test('legacy identity defaults are read only, and new fields retain every previous pet record',()=>{
 const {s,a,b}=fixture(),raw=JSON.stringify(s);assert.ok(validPets(s));const i=petIdentity(a);i.bio='No mutation';assert.equal(JSON.stringify(s),raw);assert.equal(a.identity,undefined);
 const next=savePetIdentity(s,a.id,{theme:'night',features:'Tai trái có đốm nâu',bio:'Chiếc mèo ở cùng mình',adoptedOn:'2024-03-15'},at);
 assert.ok(validPets(next));assert.equal(next.pets[0].care,a.care);assert.deepEqual(next.pets[1],b);assert.deepEqual(next.days,s.days);assert.equal(JSON.stringify(s),raw);assert.equal(petCardNumber(next.pets[0]),petCardNumber(a));
});
test('eight card themes have valid stored designs and invalid, extra or oversized card facts fail closed',()=>{
 const {s,a}=fixture();assert.equal(Object.keys(PET_CARD_THEMES).length,8);
 for(const theme of Object.keys(PET_CARD_THEMES))assert.equal(savePetIdentity(s,a.id,{theme},at).pets[0].identity.theme,theme);
 for(const patch of [{theme:'made-up'},{secret:1},{features:'a'.repeat(241)},{bio:'a'.repeat(501)},{hidden:'yes'},{photo:'https://evil.test/image.jpg'},{photo:'data:image/svg+xml,<svg onload=alert(1)>'},{version:2},{status:'deceased-automatic'}])assert.throws(()=>savePetIdentity(s,a.id,patch,at));
 assert.throws(()=>savePetIdentity(s,'missing',{theme:'rose'},at));
});
test('portrait validator accepts real bounded JPEG 3x4 data and rejects wrong shapes, forged headers, oversized and corrupt payloads',async()=>{
 const good=await photo();assert.ok(validPetPhoto(good));assert.ok(good.length<PET_PHOTO_MAX);
 for(const [w,h] of [[240,320],[144,192],[72,96]])assert.ok(validPetPhoto(await photo(w,h)));
 for(const [w,h] of [[180,180],[300,400],[71,96],[180,241]])assert.equal(validPetPhoto(await photo(w,h)),false);
 for(const bad of [good.slice(0,-4),good+'AAAA',good.replace('/9j/','/AAA'),good.replace('image/jpeg','image/png'),'data:image/jpeg;base64,'+'A'.repeat(PET_PHOTO_MAX),null,5,'data:image/jpeg;base64,/9j/AAAA/9k='])assert.equal(validPetPhoto(bad),false);
 const {s,a}=fixture();const saved=savePetIdentity(s,a.id,{photo:good},at);assert.ok(validPets(saved));assert.equal(saved.pets[0].identity.photo,good);
});
test('five portrait records remain within the existing group budget and oversized groups never discard old history',async()=>{
 let s=emptyPets();const data=await photo(240,320);for(let n=0;n<5;n++){const p={...newPet(),name:'Bé '+n};s=savePetIdentity(savePetProfile(s,p,at),p.id,{photo:data},at);}assert.ok(validPets(s));assert.ok(JSON.stringify(s).length<140000);
 let full=fixture().s;for(let n=0;n<66;n++)full.days.push({petId:full.selected,day:'2026-08-'+String(n%28+1).padStart(2,'0'),items:[],note:'x'.repeat(2000)});
 // Build valid, distinct dates rather than relying on automatic pruning.
 full.days=full.days.map((r,n)=>({...r,day:new Date(Date.UTC(2026,0,1+n)).toISOString().slice(0,10)}));assert.ok(validPets(full));const before=JSON.stringify(full);
 assert.throws(()=>savePetIdentity(full,full.selected,{bio:'a'.repeat(500),tribute:'a'.repeat(500),status:'memorial',photo:data},at));assert.equal(JSON.stringify(full),before);
});
test('memorial is explicit and reversible; date relationships and future days are checked',()=>{
 const {s,a}=fixture();const next=savePetIdentity(s,a.id,{status:'memorial',memorialDay:day,tribute:'Cảm ơn bé',adoptedOn:'2024-03-01'},at);assert.ok(validPets(next));assert.match(petCardText(next.pets[0]),/Một góc để nhớ bé/);
 const restored=savePetIdentity(next,a.id,{status:'active',memorialDay:'',tribute:''},at);assert.equal(restored.pets[0].identity.status,'active');assert.deepEqual(restored.days,s.days);
 for(const patch of [{adoptedOn:'2024-02-28'},{adoptedOn:'2026-10-16'},{status:'memorial',memorialDay:'2026-02-30'},{status:'memorial',memorialDay:'2024-03-01',adoptedOn:'2024-03-02'},{tribute:'Not a memorial'},{memorialDay:day}])assert.throws(()=>savePetIdentity(s,a.id,patch,at));
});
test('deleting a card clears its photo and visibility while keeping its pet, history, identity facts and memories',async()=>{
 const {s,a,b}=fixture();let next=savePetIdentity(s,a.id,{photo:await photo(),theme:'sky',bio:'Mình là Mướp'},at);next=savePetDayNote(next,a.id,day,'Ngày vui',at);next=savePetExtra(next,'memories',{id:'memory',petId:a.id,day,title:'Bé về nhà',note:'Câu chuyện',kind:'first',sticker:'heart'},at);
 const removed=removePetIdentity(next,a.id,at);assert.equal(removed.pets.length,2);assert.equal(removed.pets[0].identity.hidden,true);assert.equal(removed.pets[0].identity.photo,'');assert.equal(removed.pets[0].identity.bio,'Mình là Mướp');assert.deepEqual(removed.days,next.days);assert.deepEqual(removed.extras,next.extras);assert.deepEqual(removed.pets[1],b);
 assert.equal(savePetIdentity(removed,a.id,{hidden:false},at).pets[0].identity.hidden,false);assert.equal(removePet(removed,a.id,at).pets[0].id,b.id);
});
test('share and QR defaults exclude private care, phone and guardian data; contact is opt in',()=>{
 const {s,a}=fixture();const p=savePetIdentity(s,a.id,{guardian:'PRIVATE_GUARDIAN',hometown:'PRIVATE_CITY',bio:'PRIVATE_BIO',features:'Đuôi cong'},at).pets[0];
 for(const value of [petCardText(p),petQrText(p)]){assert.match(value,/Mướp Đậu Đỏ 🐾/);assert.doesNotMatch(value,/PRIVATE_|0901234567|0999999999|chatgpt\.site/);}
 assert.match(petCardText(p,true),/0901234567/);assert.match(petQrText(p,true),/0901234567/);assert.doesNotMatch(petCardText(p,true),/PRIVATE_/);
});
test('actual QR codes independently decode Unicode pet facts with quiet zones, optional contacts and maximum length names',async()=>{
 const {a}=fixture();for(const p of [a,{...a,name:'Đ'.repeat(58)+'🐾',identity:{...petIdentity(a),status:'memorial',memorialDay:day}}])for(const contact of [false,true]){
  const qr=petQrMatrix(p,contact),scale=6,width=(qr.size+8)*scale,raw=new Uint8ClampedArray(width*width*4);raw.fill(255);
  for(let y=0;y<qr.size;y++)for(let x=0;x<qr.size;x++)if(qr.data[y*qr.size+x])for(let dy=0;dy<scale;dy++)for(let dx=0;dx<scale;dx++){const off=(((y+4)*scale+dy)*width+(x+4)*scale+dx)*4;raw[off]=raw[off+1]=raw[off+2]=0;}
  const decoded=jsQR(raw,width,width);assert.ok(decoded,'Independent decoder reads QR');assert.equal(decoded.data,petQrText(p,contact));
 }
});
test('identity photos and memorials round-trip through backups and account normalization under existing consent',async()=>{
 const {s,a}=fixture();const next=savePetIdentity(s,a.id,{photo:await photo(),status:'memorial',memorialDay:day,tribute:'Một góc riêng'},at);
 assert.ok(validLifeRecord(key,next));const parsed=parseBackup(JSON.stringify({app:'Tôi Tự Lập',group:'pets',data:next}));assert.deepEqual(JSON.parse(parsed.candidates[0].value),next);
 assert.deepEqual(JSON.parse(normalizeRecords({[key]:JSON.stringify(next)})[key]),next);assert.throws(()=>assertLifeConsent({[key]:JSON.stringify(next)},{}));
 const context=buildAssistantContext({at,ready:true,values:{pets:next},tasks:[]});assert.deepEqual(context.facts,[]);assert.doesNotMatch(JSON.stringify(context),/PRIVATE_|base64|Một góc riêng/);
});
