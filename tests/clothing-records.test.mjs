import test from 'node:test';
import assert from 'node:assert/strict';
import {CLOTHING_LOOKS as looks,CLOTHING_PIECES as pieces,CLOTHING_OCCASIONS as occasions} from '../content/clothing-catalog.ts';
import {emptyClothing,validClothing,CLOTHING_BOARD_LIMIT} from '../lib/clothing-records.mjs';
import {recommendClothing,shuffleOwnedClothing,effectiveClothing,clothingReady,clothingExport} from '../lib/clothing-os.mjs';
import {validLifeRecord,assertLifeConsent} from '../lib/life-records.mjs';
import {ACCOUNT_KEYS,normalizeRecords} from '../lib/account-data.mjs';
import {readAppData,clearAppData} from '../lib/personal-library.mjs';
import {lifeDeviceKey,readLifeDevice,writeLifeDeviceGroup,acceptRemoteLifeDevice} from '../lib/life-device.ts';
import {parseBackup,selectBackup} from '../lib/backup-records.mjs';

test('clothing records validate defaults, complete saved boards, and prior consent without opting in',()=>{
 const s=emptyClothing();assert.ok(validClothing(s));assert.ok(validLifeRecord('ttl-life-clothing-v1',s));assert.ok(ACCOUNT_KEYS.has('ttl-life-clothing-v1'));
 s.name='N'.repeat(60);s.note='G'.repeat(500);s.planDay='2026-10-14';s.wardrobe={'tee-white':'ready','denim-indigo':'laundry'};s.pins=['denim'];
 s.boards=[{id:'mine',name:s.name,note:s.note,occasion:s.occasion,selection:{...s.selection},day:s.planDay}];
 assert.ok(validClothing(s));assert.deepEqual(JSON.parse(normalizeRecords({'ttl-life-clothing-v1':JSON.stringify(s)})['ttl-life-clothing-v1']),s);
 const oldConsent={version:1,updatedAt:0,packing:false,writing:false,home:false,guides:false};
 assert.ok(validLifeRecord('ttl-life-consent-v1',oldConsent));
 const change={'ttl-life-clothing-v1':JSON.stringify(s)};
 assert.throws(()=>assertLifeConsent(change,{'ttl-life-consent-v1':JSON.stringify(oldConsent)}),/xác nhận đồng bộ/);
 assert.doesNotThrow(()=>assertLifeConsent(change,{'ttl-life-consent-v1':JSON.stringify({...oldConsent,clothing:true})}));
});

test('malformed selections, dates, inventory, checklists and excessive collections are rejected',()=>{
 const s=emptyClothing();const b={id:'one',name:'Đi học',note:'',occasion:'Đi học',selection:s.selection,day:''};
 for(const bad of [
  {...s,selection:{...s.selection,shoes:'tee-white'}},{...s,pins:['clean','clean']},{...s,pins:['unknown']},
  {...s,wardrobe:{'layer-none':'ready'}},{...s,wardrobe:{'tee-white':'unknown'}},{...s,name:'x'.repeat(61)},
  {...s,note:'x'.repeat(501)},{...s,planDay:'2026-02-30'},{...s,boards:[{...b,day:'2026-02-30'}]},
  {...s,boards:[b,b]},{...s,boards:Array.from({length:CLOTHING_BOARD_LIMIT+1},(_,i)=>({...b,id:String(i)}))},
  {...s,checks:{prepare:['a made-up step']}},{...s,locked:['shoes','shoes']},{...s,weather:'live weather'},
 ])assert.equal(validClothing(bad),false,JSON.stringify(bad).slice(0,140));
});

test('recommendations remain occasion-specific, disclose unrecorded pieces, and respond to readiness and environment',()=>{
 for(const o of occasions){const before=structuredClone(looks);const results=recommendClothing(looks,pieces,{occasion:o.id});assert.ok(results.length>0);assert.ok(results.every(r=>r.look.occasions.includes(o.id)));assert.ok(results.every(r=>r.available===0&&r.unrecorded.length===r.total));assert.deepEqual(looks,before);}
 const closet=Object.fromEntries(effectiveClothing(looks.find(l=>l.id==='utility').selection,pieces).map(p=>[p.id,'ready']));
 assert.equal(recommendClothing(looks,pieces,{occasion:'Di chuyển',wardrobe:closet})[0].look.id,'utility');
 const hot=recommendClothing(looks,pieces,{occasion:'Đi chơi',weather:'Nóng'});assert.equal(hot[0].look.selection.layer,'layer-none');
 const ac=recommendClothing(looks,pieces,{occasion:'Đi chơi',weather:'Phòng máy lạnh'});assert.notEqual(ac[0].look.selection.layer,'layer-none');
 const laundry=recommendClothing(looks,pieces,{occasion:'Đi chơi',wardrobe:{'tee-cream':'laundry'}}).find(r=>r.look.id==='clean');assert.deepEqual(laundry.laundry,['tee-cream']);assert.equal(laundry.available,0);
});

test('wardrobe-only shuffle never invents ownership or reuses laundry and keeps locked parts',()=>{
 const wardrobe=Object.fromEntries(pieces.filter(p=>p.kind!=='none'&&!['dress-black','heel-black'].includes(p.id)).map(p=>[p.id,'ready']));
 wardrobe['shirt-blue']='laundry';
 for(const look of looks)for(const locked of [[],['shoes'],['bottom'],['top','bag']])for(const r of [0,.2,.8,.999]){
  const s=structuredClone(look.selection),result=shuffleOwnedClothing(s,locked,pieces,wardrobe,()=>r);assert.deepEqual(s,look.selection);
  if(!result.ok){assert.ok(locked.some(slot=>pieces.find(p=>p.id===s[slot]).kind!=='none'&&wardrobe[s[slot]]!=='ready'));continue;}
  assert.ok(clothingReady(result.selection,pieces));for(const p of effectiveClothing(result.selection,pieces))assert.equal(wardrobe[p.id],'ready',p.id);
  for(const slot of locked)assert.equal(result.selection[slot],s[slot]);
 }
 const empty=shuffleOwnedClothing(looks[0].selection,[],pieces,{});assert.equal(empty.ok,false);assert.deepEqual(empty.selection,looks[0].selection);
 const dress=shuffleOwnedClothing(looks[0].selection,[],pieces,{'dress-blue':'ready','sneaker-white':'ready'});assert.equal(dress.ok,true);assert.equal(dress.selection.bottom,'bottom-none');assert.equal(dress.selection.bag,'bag-none');
 const separate=shuffleOwnedClothing(looks[0].selection,[],pieces,{'tee-white':'ready','trouser-navy':'ready','sneaker-grey':'ready'});assert.equal(separate.ok,true);assert.equal(separate.selection.top,'tee-white');assert.equal(separate.selection.bottom,'trouser-navy');
});

test('clothing survives device reopen and explicit account conflict choices without overwriting another tool',()=>{
 const data=new Map();const storage={get length(){return data.size},key:i=>[...data.keys()][i],getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)};
 globalThis.localStorage=storage;
 try{
  const s=emptyClothing();s.name='Cà phê của mình';s.wardrobe={'tee-white':'ready'};
  storage.setItem(lifeDeviceKey('A'),JSON.stringify({home:{private:'keep'}}));
  writeLifeDeviceGroup('A','clothing',s,{value:undefined});assert.deepEqual(readLifeDevice('A').clothing,s);assert.deepEqual(readLifeDevice('A').home,{private:'keep'});assert.equal(readLifeDevice('B').clothing,undefined);
  assert.throws(()=>writeLifeDeviceGroup('A','clothing',emptyClothing(),{value:undefined}),/cửa sổ khác/);
  acceptRemoteLifeDevice('A',{},{});assert.deepEqual(readLifeDevice('A').clothing,s,'unsynced clothing is private and kept');
  storage.setItem('ttl-life-clothing-v1',JSON.stringify(s));storage.setItem('another-app','keep');assert.ok(readAppData(storage)['ttl-life-clothing-v1']);clearAppData(storage);assert.equal(storage.getItem('ttl-life-clothing-v1'),null);assert.equal(storage.getItem('another-app'),'keep');
 }finally{delete globalThis.localStorage;}
});

test('export and backup retain notes, planned days and real garment statuses',()=>{
 const s=emptyClothing();s.mixEntered=true;s.name='B'.repeat(60);s.note='C'.repeat(500);s.pins=['denim'];s.wardrobe={'tee-white':'ready','shirt-blue':'laundry'};s.boards=[{id:'one',name:s.name,note:s.note,occasion:s.occasion,selection:s.selection,day:'2026-10-14'}];
 const text=clothingExport(s,looks,pieces);for(const value of [s.name,s.note,'2026-10-14','Sẵn sàng','Đang giặt','Denim dạo phố'])assert.ok(text.includes(value));
 const backup=parseBackup(JSON.stringify({app:'Tôi Tự Lập',group:'clothing',data:s}));assert.equal(backup.candidates.length,1);const c=backup.candidates[0],restore=selectBackup(backup.candidates,{[c.key]:c.id},{ });assert.deepEqual(restore.tools.clothing,s);
});
