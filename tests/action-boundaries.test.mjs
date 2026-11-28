import test from 'node:test';
import assert from 'node:assert/strict';
import {routeAssistant} from '../lib/assistant-router.mjs';
import {incidentEvidence} from '../lib/action-boundaries.mjs';
import {checklistText,incidentText} from '../lib/tool-exports.mjs';
import {writeLifeDeviceGroup,lifeDeviceKey} from '../lib/life-device.ts';
import {appStorage,configureAppStorage,currentRecords} from '../lib/app-storage.ts';
import {mealSuggestions} from '../lib/pantry-suggestions.mjs';
import {emptyPantry} from '../lib/everyday.ts';

const requests=[
 ['Dọn phòng giúp tôi','homecare','boundary-home'],
 ['Xếp hành lý hộ tôi','pack','boundary-packing'],
 ['Nấu cơm cho tôi','meal','boundary-meal'],
 ['Chuyển khoản giúp tôi','money','boundary-money'],
 ['Gửi tin cho tôi','message','boundary-message'],
 ['Gọi thợ giúp tôi','incident','boundary-service'],
 ['Nộp hồ sơ hộ tôi','documents','boundary-paperwork'],
 ['Tắt bếp giúp tôi','incident','boundary-safety'],
 ['Giúp tôi hết cô đơn','journal','boundary-wellbeing'],
];
for(const [text,target,kind] of requests)test(`real-world boundary: ${text}`,()=>{
 const answer=routeAssistant(text);assert.equal(answer.action.appId,target);assert.equal(answer.kind,kind);
 assert.doesNotMatch(answer.text,/đã (gửi|gọi|chuyển tiền|đặt thợ|nộp hồ sơ|dọn sạch)/i);
});
test('physical danger takes priority but cháy ví is a budget question',()=>{
 assert.equal(routeAssistant('Tôi cháy ví rồi').kind,'money');
 assert.equal(routeAssistant('Giúp tôi, bếp đang cháy').kind,'urgent');
 assert.equal(routeAssistant('Tôi cháy ví, bếp đang cháy nữa').kind,'urgent');
 assert.equal(routeAssistant('Tìm kênh trợ giúp').kind,'help');
 assert.equal(routeAssistant('Soạn tin xin nghỉ giúp tôi').kind,'leave');
});
test('user-reported safety never becomes a service-verified result',()=>{
 assert.equal(incidentEvidence({safe:true}),'Bạn ghi nhận đang an toàn');
 assert.equal(incidentEvidence({safe:false,completedSteps:['all steps']}),'Phiếu đang mở');
});
test('downloaded snapshots contain actual selected items and preserve who supplied the checks',()=>{
 const text=checklistText('Giấy tờ',['Vé','Thẻ'],['Thẻ'],'Tự đối chiếu nơi tiếp nhận');
 assert.match(text,/\[ \] Vé/);assert.match(text,/\[x\] Thẻ/);assert.match(text,/do bạn ghi nhận/);
 const guide=incidentText({title:'Tình huống',first:'Bước đầu',steps:['Liên hệ'],avoid:'Link lạ'});
 assert.match(guide,/1\. Liên hệ/);assert.match(guide,/không đồng nghĩa sự cố đã được giải quyết/);
});
function environment(run){
 const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage'),windowOld=Object.getOwnPropertyDescriptor(globalThis,'window');
 const map=new Map();let fails=false;
 const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>{if(fails)throw new Error('Quota exceeded');map.set(k,v);},removeItem:k=>map.delete(k)};
 Object.defineProperty(globalThis,'localStorage',{value:storage,configurable:true});
 Object.defineProperty(globalThis,'window',{value:{dispatchEvent(){}},configurable:true});
 try{run({storage,map,setFailure:v=>fails=v});}finally{if(old)Object.defineProperty(globalThis,'localStorage',old);else delete globalThis.localStorage;if(windowOld)Object.defineProperty(globalThis,'window',windowOld);else delete globalThis.window;}
}
test('two tabs changing different tools preserve each other; stale same-tool saves are refused',()=>environment(({storage})=>{
 const owner='guest',first={draft:'first'};
 writeLifeDeviceGroup(owner,'writing',first,{value:undefined});
 writeLifeDeviceGroup(owner,'packing',{items:['phone']},{value:undefined});
 writeLifeDeviceGroup(owner,'writing',{draft:'second'},{value:first});
 assert.deepEqual(JSON.parse(storage.getItem(lifeDeviceKey(owner))).packing,{items:['phone']});
 assert.throws(()=>writeLifeDeviceGroup(owner,'writing',{draft:'stale'},{value:first}),/cửa sổ khác/);
 assert.equal(JSON.parse(storage.getItem(lifeDeviceKey(owner))).writing.draft,'second');
}));
test('a damaged vault is not overwritten by a new empty/default snapshot',()=>environment(({storage})=>{
 storage.setItem(lifeDeviceKey('guest'),'{broken');
 assert.throws(()=>writeLifeDeviceGroup('guest','packing',{}),/Bản gốc được giữ/);
 assert.equal(storage.getItem(lifeDeviceKey('guest')),'{broken');
}));
test('guest save reports failure and retries identical content after storage recovers',()=>environment(({storage,setFailure})=>{
 configureAppStorage('guest',{});setFailure(true);
 assert.equal(appStorage.setItem('ttl-os-saved-weekly-insight','one useful thought'),false);
 assert.equal(currentRecords()['ttl-os-saved-weekly-insight'],'one useful thought','In-memory draft remains available');
 setFailure(false);assert.equal(appStorage.setItem('ttl-os-saved-weekly-insight','one useful thought'),true);
 assert.equal(JSON.parse(storage.getItem('ttl-guest-data-v1'))['ttl-os-saved-weekly-insight'],'one useful thought');
 assert.equal(appStorage.setItem('unrecognized-key','value'),false);
}));
test('planned meals are not eaten meals; preference to vary never bans the only matching meal',()=>{
 const pantry={...emptyPantry(),items:[{title:'Khoai',used:false,expiry:''}],meals:[{title:'Khoai cùng trứng',day:'2026-09-28',status:'planned'}]};
 const planned=mealSuggestions(pantry,'2026-09-29','2026-09-28');assert.equal(planned[0].recentlyEaten,false);
 pantry.meals[0].status='eaten';const eaten=mealSuggestions(pantry,'2026-09-29','2026-09-28');
 assert.equal(eaten[0].title,'Khoai cùng trứng');assert.equal(eaten[0].recentlyEaten,true);
});
