import test from 'node:test';
import assert from 'node:assert/strict';

const memory=()=>{const map=new Map();return {get length(){return map.size;},key:i=>[...map.keys()][i]??null,getItem:k=>map.get(k)??null,setItem:(k,v)=>{map.set(k,String(v));},removeItem:k=>{map.delete(k);},clear:()=>map.clear()};};
globalThis.localStorage=memory();
const {LifeSpaceStore,lifeDeviceKey,copyGuestLifeSpace}=await import('../lib/life-sync.ts');
const {carryGuestDevice,hasGuestDeviceData,transferNote}=await import('../lib/guest-transfer.ts');
const {lifeDeviceKey:toolKey,readLifeDevice}=await import('../lib/life-device.ts');
const {LIFE_BOOKS}=await import('../lib/life-backup.ts');

const spend=(n,amount)=>({id:`x${String(n).padStart(10,'0')}`,kind:'expense',day:'2026-12-28',data:{amount,category:'Ăn uống',note:''}});
const wallet=(owner,member=false)=>new LifeSpaceStore('money',owner,member,async()=>{throw new Error('không gọi mạng');});
const rows=owner=>Object.entries(JSON.parse(localStorage.getItem(lifeDeviceKey('money',owner))||'{"items":{}}').items);
function put(owner,items){const store=wallet(owner,owner!=='guest');for(const item of items){const done=store.apply([item]);assert.deepEqual(done,{ok:true},JSON.stringify(done));}}

test('mang theo: khoản khách đã ghi sang đủ tài khoản mới, bản khách vẫn còn',async()=>{
 localStorage.clear();put('guest',[spend(1,45000),spend(2,20000)]);assert.equal(hasGuestDeviceData(),true);
 const before=localStorage.getItem(lifeDeviceKey('money','guest')),done=await carryGuestDevice('uid-1');
 assert.deepEqual(rows('uid-1').map(([,row])=>row.data.amount).sort(),[20000,45000]);assert.equal(localStorage.getItem(lifeDeviceKey('money','guest')),before);
 assert.deepEqual(done.failed,[]);assert.equal(done.books.length,1);assert.equal(transferNote(done),'Đã mang theo 2 mục trong 1 sổ: Ví tự lập.');
 assert.equal(transferNote(done,'Việc và ghi chú'),'Đã mang theo 2 mục trong 1 sổ: Ví tự lập. Cũng đã mang theo: Việc và ghi chú.');assert.equal(transferNote({books:[],failed:[]},'Lời nhắc'),'Đã mang theo: Lời nhắc.');
 // Lặp lại không nhân đôi.
 assert.deepEqual((await carryGuestDevice('uid-1')).books,[]);assert.equal(rows('uid-1').length,2);
 // Tài khoản mới vẫn hỏi máy chủ một lần để biết có đang lưu vào tài khoản không.
 assert.equal(JSON.parse(localStorage.getItem(lifeDeviceKey('money','uid-1'))).mode,'unknown');
});
test('tài khoản đã có dữ liệu trên máy: chỉ thêm khoản còn thiếu, không ghi đè',async()=>{
 localStorage.clear();put('guest',[spend(1,45000),spend(2,20000)]);put('uid-2',[spend(2,99000),spend(3,30000)]);
 await carryGuestDevice('uid-2');
 assert.deepEqual(Object.fromEntries(rows('uid-2').map(([id,row])=>[id,row.data.amount])),{'x0000000001':45000,'x0000000002':99000,'x0000000003':30000});
});
test('sổ đang lưu vào tài khoản: khoản mang theo được xếp hàng để gửi lên',()=>{
 localStorage.clear();put('guest',[spend(1,45000)]);put('uid-3',[spend(3,30000)]);
 const key=lifeDeviceKey('money','uid-3'),state=JSON.parse(localStorage.getItem(key));localStorage.setItem(key,JSON.stringify({...state,mode:'account'}));
 assert.equal(copyGuestLifeSpace('money','uid-3'),1);assert.deepEqual(Object.keys(JSON.parse(localStorage.getItem(key)).pending),['x0000000001']);
});
test('một sổ hỏng không chặn các phần khác và được báo tên',async()=>{
 localStorage.clear();put('guest',[spend(1,45000)]);localStorage.setItem(lifeDeviceKey('habits','guest'),'{hỏng');
 localStorage.setItem(toolKey('guest'),JSON.stringify({shopping:{v:'khách'},diary:{v:'khách'}}));localStorage.setItem(toolKey('uid-4'),JSON.stringify({shopping:{v:'tài khoản'}}));
 const done=await carryGuestDevice('uid-4');assert.deepEqual(done.failed,['Thói quen']);assert.equal(rows('uid-4').length,1);
 assert.deepEqual(readLifeDevice('uid-4'),{shopping:{v:'tài khoản'},diary:{v:'khách'}});assert.equal(localStorage.getItem(lifeDeviceKey('habits','guest')),'{hỏng');
});
test('mọi sổ đều nằm trong lượt chuyển',async()=>{
 localStorage.clear();for(const space of LIFE_BOOKS)localStorage.setItem(lifeDeviceKey(space,'guest'),'{hỏng');
 assert.equal((await carryGuestDevice('uid-5')).failed.length,LIFE_BOOKS.length);
 await assert.rejects(async()=>copyGuestLifeSpace('money','guest'));
});
