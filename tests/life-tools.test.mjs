import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_CONTEXT,resolvePacking,emptyPacking,patchPacking,packCounts,emptyWriting,composeMessage,emptyHome,emptyReading,LIFE_KEYS,LIFE_CONSENT} from '../lib/life-tools.ts';
import {validLifeRecord,assertLifeConsent} from '../lib/life-records.mjs';
import {lifeDeviceKey,readLifeDevice,copyGuestLifeDevice,clearLifeDevice,acceptRemoteLifeDevice,acknowledgeLifeConsent} from '../lib/life-device.ts';
import {readAppData,clearAppData} from '../lib/personal-library.mjs';
const consent=(changes={})=>({version:1,updatedAt:1,packing:false,writing:false,home:false,guides:false,...changes});
const packed=()=>({...emptyPacking(),items:resolvePacking(DEFAULT_CONTEXT)});

test('packing context changes update suggestions but retain deliberate edits, removals and custom items',()=>{
 let p=packed();
 p=patchPacking(p,'phone',{active:false});
 p=patchPacking(p,'underwear',{quantity:9,note:'Số lượng của tôi',state:'NEEDS_PREP'});
 p.items.push({id:'custom-1',title:'Sách',note:'',quantity:1,round:1,state:'WAITING',core:false,custom:true,edited:true,active:true});
 const next=resolvePacking({...DEFAULT_CONTEXT,days:7,purpose:'work',weather:'rain'},p.items);
 assert.equal(next.find(i=>i.id==='phone').active,false);
 assert.equal(next.find(i=>i.id==='underwear').quantity,9);
 assert.equal(next.find(i=>i.id==='underwear').note,'Số lượng của tôi');
 assert.equal(next.find(i=>i.id==='tops').quantity,4);
 assert.equal(next.find(i=>i.id==='custom-1').state,'WAITING');
 assert.equal(next.filter(i=>i.id==='phone').length,1);
 assert.ok(next.some(i=>i.id==='rain_cover'));
});

test('switching away from an overlay keeps edited items and hides untouched suggestions reversibly',()=>{
 const context={...DEFAULT_CONTEXT,weather:'rain'};
 const original=resolvePacking(context),edited=patchPacking({...emptyPacking(),items:original},'rain_cover',{state:'AVAILABLE_THERE'}).items;
 assert.equal(resolvePacking(DEFAULT_CONTEXT,original).find(i=>i.id==='rain_cover').active,false);
 assert.equal(resolvePacking(context,resolvePacking(DEFAULT_CONTEXT,original)).find(i=>i.id==='rain_cover').active,true);
 assert.equal(resolvePacking(DEFAULT_CONTEXT,edited).find(i=>i.id==='rain_cover').active,true);
});

test('long trips start from seven-day suggestions; ready is never inferred from checked items',()=>{
 const p={...packed(),context:{...DEFAULT_CONTEXT,days:30},ready:true};
 assert.ok(resolvePacking(p.context).some(i=>i.id==='laundry_plan'));
 const after=patchPacking(p,'phone',{state:'PACKED'});
 assert.equal(after.ready,false);
 assert.equal(packCounts(after).packed,1);
 assert.ok(packCounts(after).corePending>0);
});

test('message scenarios generate editable content with different tones and sensible missing-field fallbacks',()=>{
 for(const scenario of ['roommate','landlord','work','decline','support','reschedule']){
  const gentle=composeMessage({...emptyWriting(),scenario}),direct=composeMessage({...emptyWriting(),scenario,tone:'direct'});
  assert.notEqual(gentle,direct);assert.doesNotMatch(gentle,/giúp mình Mình|undefined|null/);
 }
 const draft=composeMessage({...emptyWriting(),scenario:'work',subject:'bản tổng hợp',when:'chiều mai'});
 assert.match(draft,/bản tổng hợp/);assert.match(draft,/chiều mai/);
 // Đổi lịch hẹn (GĐ11.4, N038): có giờ thay thế thì đưa ra để người kia chọn; chưa có thì hỏi mở, không ép.
 const move=composeMessage({...emptyWriting(),scenario:'reschedule',subject:'buổi gặp chiều thứ Bảy',impact:'mình bị trùng lịch làm',when:'9h Chủ nhật hoặc 19h thứ Hai'});
 assert.match(move,/^Mình xin lỗi vì cần đổi lịch buổi gặp chiều thứ Bảy\. Mình bị trùng lịch làm\. Mình có thể vào 9h Chủ nhật hoặc 19h thứ Hai; bạn thấy giờ nào tiện hơn\?/);
 const open=composeMessage({...emptyWriting(),scenario:'reschedule',tone:'direct'});
 assert.match(open,/^Mình cần đổi lịch buổi hẹn của mình\. Bạn thấy khi nào tiện thì báo mình nhé\.$/);
 assert.doesNotMatch(move+open,/phải chọn/);
});

test('record validation allows the published shopping flow but rejects malformed or oversized input',()=>{
 for(const [key,value] of [[LIFE_KEYS.packing,packed()],[LIFE_KEYS.writing,emptyWriting()],[LIFE_KEYS.home,emptyHome()],[LIFE_KEYS.guides,emptyReading()]])assert.equal(validLifeRecord(key,value),true);
 assert.equal(validLifeRecord(LIFE_KEYS.guides,{...emptyReading(),checks:{shopping:Array.from({length:34},(_,i)=>String(i))}}),true);
 assert.equal(validLifeRecord(LIFE_KEYS.packing,{...packed(),context:{...DEFAULT_CONTEXT,days:1.5}}),false);
 assert.equal(validLifeRecord(LIFE_KEYS.packing,{...packed(),items:[...packed().items,packed().items[0]]}),false);
 assert.equal(validLifeRecord(LIFE_KEYS.writing,{...emptyWriting(),draft:'x'.repeat(3001)}),false);
});

test('tool opt-in is explicit, scoped and can be revoked while deleting its server record',()=>{
 const record=JSON.stringify(emptyWriting());
 assert.throws(()=>assertLifeConsent({[LIFE_KEYS.writing]:record},{}));
 assert.throws(()=>assertLifeConsent({[LIFE_KEYS.writing]:record},{[LIFE_CONSENT]:JSON.stringify(consent({packing:true}))}));
 assert.doesNotThrow(()=>assertLifeConsent({[LIFE_KEYS.writing]:record,[LIFE_CONSENT]:JSON.stringify(consent({writing:true}))},{}));
 assert.doesNotThrow(()=>assertLifeConsent({[LIFE_KEYS.writing]:null,[LIFE_CONSENT]:JSON.stringify(consent())},{}));
});

function memoryStorage(){const map=new Map();return {get length(){return map.size;},key:i=>[...map.keys()][i]??null,getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};}
test('owner device vaults isolate guests and accounts; explicit remote choice keeps unsynced private tools',()=>{
 const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');const storage=memoryStorage();Object.defineProperty(globalThis,'localStorage',{value:storage,configurable:true});
 try{
  const local={writing:{...emptyWriting(),draft:'Bản đang viết',updatedAt:20},packing:packed()};
  storage.setItem(lifeDeviceKey('guest'),JSON.stringify(local));
  assert.deepEqual(readLifeDevice('member-b'),{});
  copyGuestLifeDevice('member-a');assert.equal(readLifeDevice('member-a').writing.draft,'Bản đang viết');
  const remote={[LIFE_KEYS.writing]:JSON.stringify({...emptyWriting(),draft:'Bản tài khoản',updatedAt:1}),[LIFE_CONSENT]:JSON.stringify(consent({writing:true}))};
  acceptRemoteLifeDevice('member-a',remote,remote);
  assert.equal(readLifeDevice('member-a').writing.draft,'Bản tài khoản','Explicit remote selection wins even over a newer timestamp');
  assert.deepEqual(readLifeDevice('member-a').packing,local.packing);
  clearLifeDevice('member-a');assert.deepEqual(readLifeDevice('member-a'),{});
  assert.equal(readLifeDevice('guest').writing.draft,'Bản đang viết');
 }finally{if(previous)Object.defineProperty(globalThis,'localStorage',previous);else delete globalThis.localStorage;}
});

test('pending consent survives until the exact preference is acknowledged',()=>{
 const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');const storage=memoryStorage();Object.defineProperty(globalThis,'localStorage',{value:storage,configurable:true});
 try{
  const pref=consent({writing:false,updatedAt:2});storage.setItem(lifeDeviceKey('a'),JSON.stringify({_consent:pref,writing:emptyWriting()}));
  acknowledgeLifeConsent('a',{[LIFE_CONSENT]:JSON.stringify(consent({writing:true}))});assert.ok(readLifeDevice('a')._consent);
  acknowledgeLifeConsent('a',{[LIFE_CONSENT]:JSON.stringify(pref)});assert.equal(readLifeDevice('a')._consent,undefined);assert.ok(readLifeDevice('a').writing);
 }finally{if(previous)Object.defineProperty(globalThis,'localStorage',previous);else delete globalThis.localStorage;}
});

test('personal export/delete includes new server keys without touching other account vaults',()=>{
 const storage=memoryStorage();storage.setItem(LIFE_KEYS.writing,'{}');storage.setItem(LIFE_CONSENT,'{}');storage.setItem(lifeDeviceKey('other'),'keep');storage.setItem('firebase:auth','keep');
 assert.deepEqual(Object.keys(readAppData(storage)),[LIFE_KEYS.writing,LIFE_CONSENT]);clearAppData(storage);
 assert.equal(storage.getItem(LIFE_KEYS.writing),null);assert.equal(storage.getItem(lifeDeviceKey('other')),'keep');assert.equal(storage.getItem('firebase:auth'),'keep');
});
