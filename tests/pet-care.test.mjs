import test from 'node:test';
import assert from 'node:assert/strict';
import {APP_LIBRARY_GROUPS} from '../lib/app-library.ts';
import {readFileSync} from 'node:fs';
import {emptyPets,newPet,validPets,savePetProfile,selectPet,removePet,petDay,togglePetCare,savePetDayNote,deletePetDay,petRoutineFromText,savePetRow,deletePetRow,emptyPetAway,savePetAway,petMonthlyCosts,petHandoffText,petHistoryText,petPhoneHref} from '../lib/pet-care.mjs';
import {validLifeRecord,assertLifeConsent,LIFE_RECORD_GROUPS} from '../lib/life-records.mjs';
import {parseBackup,selectBackup} from '../lib/backup-records.mjs';
import {normalizeRecords} from '../lib/account-data.mjs';
import {writeLifeDeviceGroup,readLifeDevice} from '../lib/life-device.ts';
import {DEFAULT_HOME_APPS,restoreHomeApps,addHomeApp,removeHomeApp} from '../lib/home-apps.mjs';
import {createAppNavigation,openAppNavigation,backAppNavigation} from '../lib/app-navigation.ts';
import {routeAssistant} from '../lib/assistant-router.mjs';
import {buildAssistantContext} from '../lib/assistant-context.mjs';
import {respondAssistant} from '../lib/assistant-engine.mjs';
import {validAssistantAction} from '../lib/assistant-protocol.mjs';
const at=Date.parse('2026-10-15T06:00:00Z'),day='2026-10-15',key='ttl-life-pets-v1';
const pet=(name='Mướp',species='cat')=>({...newPet(species),name,food:'Bữa quen của '+name,ownerPhone:'0901234567',vetName:'Phòng khám đã hỏi',vetPhone:'+84 901 234 567'});
function fixture(){const a=pet(),b=pet('Bông','dog');let s=savePetProfile(emptyPets(),a,at);s=savePetProfile(s,b,at);return {s,a,b};}
const cost=(petId,id,amount,day='2026-10-15')=>({id,petId,title:id,day,amount,category:'food'});

test('strict pet schema rejects unknown fields, dangling references, bad dates and malformed selection',()=>{
 assert.ok(validPets(emptyPets()));const {s,a}=fixture();assert.ok(validPets(s));
 for(const value of [{...s,secret:1},{...s,selected:'missing'},{...s,pets:[{...a,birthday:'2026-02-30'}]},{...s,pets:[{...a,birthday:'2027-01-01'}]},{...s,pets:[{...a,routine:[a.routine[0],a.routine[0]]}]},{...s,days:[{petId:'missing',day,items:[],note:''}]},{...s,version:2}])assert.equal(validPets(value),false);
});
test('profiles and explicit selection are immutable and isolated',()=>{
 const {s,a,b}=fixture(),raw=JSON.stringify(s),next=selectPet(s,b.id,at);assert.equal(next.selected,b.id);assert.equal(JSON.stringify(s),raw);
 const edited=savePetProfile(next,{...a,name:'Tên mới'},at);assert.equal(edited.pets.find(p=>p.id===b.id).name,'Bông');assert.equal(edited.pets.length,2);
 assert.throws(()=>selectPet(s,'missing',at));
});
test('opening a day is read-only and manual checks can be undone without rewriting another pet',()=>{
 const {s,a,b}=fixture(),raw=JSON.stringify(s),row=petDay(s,a.id,day);row.items[0].title='Không sửa bản gốc';assert.equal(JSON.stringify(s),raw);
 const next=togglePetCare(s,a.id,day,a.routine[0].id,at);assert.equal(next.days[0].items[0].at,at);assert.equal(petDay(next,b.id,day).items[0].done,false);
 const undo=togglePetCare(next,a.id,day,a.routine[0].id,at+1);assert.equal(undo.days[0].items[0].at,0);assert.equal(undo.days[0].items[0].done,false);
});
test('daily records use Vietnam midnight and reject stale day actions',()=>{
 const {s,a}=fixture(),before=Date.parse('2026-10-15T16:59:59Z'),after=before+1000;
 let next=togglePetCare(s,a.id,day,a.routine[0].id,before);assert.throws(()=>togglePetCare(next,a.id,day,a.routine[0].id,after),/ngày mới/);
 next=togglePetCare(next,a.id,'2026-10-16',a.routine[0].id,after);assert.equal(next.days.length,2);assert.ok(validPets(next));
 const forged=structuredClone(next);forged.days[0].items[0].at=after;assert.equal(validPets(forged),false);
});
test('editing a routine preserves previously saved day snapshots and retained item IDs',()=>{
 const {s,a}=fixture();const recorded=togglePetCare(s,a.id,day,a.routine[0].id,at);
 const routine=petRoutineFromText(a.routine[0].title+'\nNếp mới',a.routine);assert.equal(routine[0].id,a.routine[0].id);
 const next=savePetProfile(recorded,{...a,routine},at);assert.deepEqual(petDay(next,a.id,day),recorded.days[0]);assert.equal(petDay(next,a.id,'2026-10-16').items.length,2);
 assert.throws(()=>petRoutineFromText('Trùng\ntrùng'));assert.throws(()=>petRoutineFromText(Array.from({length:11},(_,i)=>'Bước '+i).join('\n')));
});
test('daily notes update only their own record and history deletion is explicit',()=>{
 const {s,a,b}=fixture();let next=savePetDayNote(s,a.id,day,'Góc ngủ mới',at);next=savePetDayNote(next,b.id,day,'Đi dạo',at);
 assert.match(petHistoryText(next,a.id),/Góc ngủ mới/);assert.doesNotMatch(petHistoryText(next,a.id),/Đi dạo/);
 const removed=deletePetDay(next,a.id,day,at);assert.equal(removed.days.length,1);assert.equal(removed.days[0].petId,b.id);
});
test('monthly cost totals separate unknown, zero, other pets and other months',()=>{
 const {s,a,b}=fixture();let next=s;
 for(const row of [cost(a.id,'known','125000'),cost(a.id,'unknown',''),cost(a.id,'zero','0'),cost(b.id,'other-pet','900000'),cost(a.id,'old','800000','2026-09-01')])next=savePetRow(next,'costs',row,at);
 const total=petMonthlyCosts(next,a.id,'2026-10');assert.equal(total.known,125000);assert.equal(total.unknown,1);assert.equal(total.rows.length,3);
 for(const amount of ['-1','1.2','1e3','12\n','999999999999'])assert.throws(()=>savePetRow(next,'costs',cost(a.id,'bad',amount),at));
 assert.throws(()=>petMonthlyCosts(next,a.id,'2026-10\n'));
});
test('milestone and supply IDs cannot be moved between pets or deleted by another pet',()=>{
 const {s,a,b}=fixture(),row={id:'milestone',petId:a.id,title:'Lịch đã hẹn',day,time:'09:30',note:'Hỏi lại giờ',done:false};let next=savePetRow(s,'milestones',row,at);
 next=savePetRow(next,'milestones',{...row,done:true},at);assert.equal(next.milestones.length,1);assert.equal(next.milestones[0].done,true);
 assert.throws(()=>savePetRow(next,'milestones',{...row,petId:b.id},at));assert.equal(deletePetRow(next,'milestones',b.id,row.id,at).milestones.length,1);
 assert.throws(()=>savePetRow(next,'milestones',{...row,time:'25:00'},at));
 const supplies=savePetRow(next,'supplies',{id:'supply',petId:a.id,title:'Đồ vệ sinh',needed:false},at);assert.equal(supplies.supplies[0].needed,false);
});
test('away packet only contains the selected pets real profile and does not claim sitter acceptance',()=>{
 const {s,a,b}=fixture();let next=savePetAway(s,{...emptyPetAway(a.id),title:'Về quê',from:day,until:'2026-10-17',carer:'Người đã hỏi',note:'Đồ ở ngăn dưới',checks:['person']},at);
 next=savePetAway(next,{...emptyPetAway(b.id),carer:'Người trông Bông'},at);
 const text=petHandoffText(next,a.id);assert.match(text,/Bữa quen của Mướp/);assert.match(text,/0901234567/);assert.match(text,/chưa xác nhận/);assert.doesNotMatch(text,/Người trông Bông|Bữa quen của Bông/);
 assert.throws(()=>savePetAway(next,{...emptyPetAway(a.id),from:'2026-10-17',until:day},at));assert.throws(()=>savePetAway(next,{...emptyPetAway(a.id),checks:['invented']},at));
});
test('deleting a profile cascades only that pets data',()=>{
 const {s,a,b}=fixture();let next=s;
 for(const p of [a,b]){next=savePetDayNote(next,p.id,day,p.name,at);next=savePetRow(next,'costs',cost(p.id,'cost-'+p.id,'1'),at);next=savePetRow(next,'supplies',{id:'s-'+p.id,petId:p.id,title:'Đồ',needed:true},at);next=savePetAway(next,emptyPetAway(p.id),at);}
 const removed=removePet(next,a.id,at);assert.equal(removed.selected,b.id);for(const k of ['days','costs','supplies','away'])assert.ok(removed[k].every(r=>r.petId===b.id));assert.equal(next.pets.length,2);
 assert.deepEqual(removePet(removed,b.id,at),{...emptyPets(),updatedAt:at});
});
test('full collections and oversized notes fail without silently truncating old records',()=>{
 let s=emptyPets();for(let i=0;i<5;i++)s=savePetProfile(s,pet('Bé '+i),at);const raw=JSON.stringify(s);assert.throws(()=>savePetProfile(s,pet('Bé 6'),at));assert.equal(JSON.stringify(s),raw);
 for(let i=0;i<60;i++)s=savePetRow(s,'supplies',{id:'s'+i,petId:s.selected,title:'Món '+i,needed:false},at);
 assert.throws(()=>savePetRow(s,'supplies',{id:'overflow',petId:s.selected,title:'Món nữa',needed:false},at));assert.equal(s.supplies.length,60);
 assert.throws(()=>savePetDayNote(s,s.selected,day,'x'.repeat(2001),at));
});
test('phone actions only accept explicit, safe numeric contacts',()=>{
 assert.equal(petPhoneHref('+84 (901) 234-567'),'tel:+84901234567');assert.equal(petPhoneHref('0901234567'),'tel:0901234567');
 for(const raw of ['', 'javascript:alert(1)','112','0901234567\n','+84901234567;ext=1','09abc12345'])assert.equal(petPhoneHref(raw),'');
});
test('pet records need separate consent and a selected backup import preserves other tools',()=>{
 const {s}=fixture(),records={[key]:JSON.stringify(s)},pref={version:1,updatedAt:at,packing:false,writing:false,home:false,guides:false,finance:true};
 assert.equal(LIFE_RECORD_GROUPS[key],'pets');assert.ok(validLifeRecord(key,s));assert.deepEqual(normalizeRecords(records),records);assert.throws(()=>assertLifeConsent(records,{'ttl-life-consent-v1':JSON.stringify(pref)}));
 assert.doesNotThrow(()=>assertLifeConsent(records,{'ttl-life-consent-v1':JSON.stringify({...pref,pets:true})}));
 const parsed=parseBackup(JSON.stringify({app:'Tôi Tự Lập',group:'pets',data:s}));const chosen=selectBackup(parsed.candidates,{[key]:parsed.candidates[0].id},{'ttl-os-appearance':'dark'});assert.deepEqual(chosen.tools.pets,s);assert.equal(chosen.records['ttl-os-appearance'],'dark');
});
test('device vaults isolate owners and reject stale same-tool writes while merging other tools',()=>{
 const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage'),data=new Map();Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}});
 try{const {s,a}=fixture();writeLifeDeviceGroup('A','pets',s,{value:undefined});writeLifeDeviceGroup('A','moving',{kept:true});assert.deepEqual(readLifeDevice('B'),{});const newer=savePetDayNote(s,a.id,day,'Mới',at);writeLifeDeviceGroup('A','pets',newer,{value:s});assert.throws(()=>writeLifeDeviceGroup('A','pets',s,{value:s}),/cửa sổ khác/);assert.deepEqual(readLifeDevice('A').moving,{kept:true});assert.equal(readLifeDevice('A').pets.days[0].note,'Mới');}finally{if(old)Object.defineProperty(globalThis,'localStorage',old);else delete globalThis.localStorage;}
});
test('pets starts in the app library and is only pinned through an explicit choice',()=>{
 const allowed=[...DEFAULT_HOME_APPS,'pets'];assert.equal(restoreHomeApps(null,allowed).includes('pets'),false);
 const pinned=addHomeApp(DEFAULT_HOME_APPS,'pets',allowed);assert.equal(pinned.at(-1),'pets');assert.deepEqual(addHomeApp(pinned,'pets',allowed),pinned);assert.deepEqual(restoreHomeApps(JSON.stringify(pinned),allowed),pinned);assert.deepEqual(removeHomeApp(pinned,'pets'),DEFAULT_HOME_APPS);assert.equal(restoreHomeApps(null,allowed).includes('pets'),false);
 const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8');assert.equal(APP_LIBRARY_GROUPS.flatMap(group=>group.ids).filter(id=>id==='pets').length,1);assert.match(page,/apps=\{miniApps\}/);
});
test('linked Calendar returns to pets and assistant routes preserve human danger and private contacts',()=>{
 let nav=createAppNavigation('A');nav=openAppNavigation(nav,nav.current,{app:'pets',homePage:0,scrollTop:20});nav=openAppNavigation(nav,nav.current,{app:'calendar',homePage:0,scrollTop:0});assert.equal(backAppNavigation(nav).current.app,'pets');
 for(const input of ['Tôi muốn nuôi mèo','Chăm thú cưng','Thu cung cua toi','Chó khó thở','Mèo của tôi bất tỉnh']){const r=routeAssistant(input);assert.equal(r.action.appId,'pets',input);assert.ok(validAssistantAction(r.action));}
 for(const input of ['Chó cắn tôi không thở được','Mèo bất tỉnh và tôi không thở được','Mèo bất tỉnh, nhà đang cháy','Tôi muốn tự hại'])assert.equal(routeAssistant(input).action.appId,'incident',input);
 const {s}=fixture(),ctx=buildAssistantContext({at,ready:true,values:{pets:s},tasks:[]});assert.doesNotMatch(JSON.stringify(ctx),/0901234567|Phòng khám đã hỏi|Bữa quen của Mướp/);
 const reply=respondAssistant('Tôi muốn nuôi mèo',ctx);assert.equal(reply.detail.actions[0].appId,'pets');assert.deepEqual(reply.detail.sourceIds,[]);
});
