import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyMoving,newRoom} from '../lib/moving.ts';
import {emptyFinance} from '../lib/everyday.ts';
import {emptyPacking,resolvePacking,DEFAULT_CONTEXT,LIFE_KEYS,LIFE_CONSENT} from '../lib/life-tools.ts';
import {validMoving} from '../lib/moving-records.mjs';
import {roomMonthly,movingTotals,movingFinancePreview,applyMovingFinance,roomCostDraft} from '../lib/moving-math.mjs';
import {PACK_PRESETS,archivePacking,switchPacking,resetPacking} from '../lib/packing-trips.mjs';
import {validLifeRecord,assertLifeConsent} from '../lib/life-records.mjs';
import {parseBackup,selectBackup} from '../lib/backup-records.mjs';
import {routeAssistant} from '../lib/assistant-router.mjs';
const room=()=>({...newRoom(),name:'Phòng gần nơi làm'});
const cost=(id,amount,kind,settled=false)=>({id,title:id,amount,kind,settled,day:'2026-10-01'});
const packing=()=>({...emptyPacking(),title:'Về quê',items:resolvePacking(DEFAULT_CONTEXT)});

test('moving records retain unknown values and reject dangling room references and malformed fields',()=>{
 assert.ok(validMoving(emptyMoving()));const r=room(),m={...emptyMoving(),rooms:[r],selected:r.id};assert.ok(validMoving(m));
 for(const patch of [{selected:'missing'},{priorities:['noise','noise']},{day:'2026-02-30'},{rooms:[{...r,rent:'-20'}]},{rooms:[{...r,ratings:{}}]},{rooms:[r,r]},{costs:[cost('a','1.5','deposit')]}])assert.equal(validMoving({...m,...patch}),false);
 assert.equal(validMoving({...m,rooms:Array.from({length:7},room)}),false);
});
test('room comparison separates recurring total from deposit and never turns unknown into zero knowledge',()=>{
 assert.deepEqual(roomMonthly(room()),{known:0,unknown:3});
 assert.deepEqual(roomMonthly({...room(),rent:'3000000',utilities:'',travel:'0',deposit:'6000000'}),{known:3000000,unknown:1});
 assert.deepEqual(roomMonthly({...room(),rent:'0',utilities:'0',travel:'0'}),{known:0,unknown:0});
});
test('moving totals exclude settled costs and never deduct unreceived deposits from cash needed',()=>{
 const rows=[cost('truck','400000','expense'),cost('new-deposit','3000000','deposit'),cost('uncertain','','expense'),cost('old-deposit','9000000','refund'),cost('unknown-refund','','refund'),cost('paid','500000','expense',true)];
 assert.deepEqual(movingTotals(rows),{needed:3400000,unknown:1,deposit:3000000,refund:9000000,refundUnknown:1});
 assert.equal(movingTotals([...rows,cost('received','1000000','refund',true)]).refund,9000000);
});
test('room-to-cost drafts stay stable and do not invent prices or rental dates',()=>{
 const r=room(),first=roomCostDraft(r,''),second=roomCostDraft(r,'');assert.deepEqual(first,second);assert.equal(first.length,2);assert.ok(first.every(c=>c.amount===''&&c.day===''));
 assert.ok(validMoving({...emptyMoving(),costs:first}));
});
test('finance handoff is selection-only, idempotent, explicit about changed records and preserves balance',()=>{
 const m={...emptyMoving(),costs:[cost('truck','400000','expense'),cost('new','3000000','deposit'),cost('refund','2000000','refund'),cost('paid','1000','expense',true)]},f={...emptyFinance(),balance:'500000'};
 const preview=movingFinancePreview(m,f);assert.equal(preview.length,3);
 assert.deepEqual(applyMovingFinance(f,preview,[]).lines,[]);
 const selected=preview.map(r=>r.next.id),once=applyMovingFinance(f,preview,selected),twice=applyMovingFinance(once,movingFinancePreview(m,once),selected);
 assert.equal(once.balance,'500000');assert.equal(twice.lines.length,3);assert.equal(once.lines.find(l=>l.id==='moving:refund').kind,'income');assert.equal(once.lines.find(l=>l.id==='moving:new').kind,'reserve');
 const edited={...once,lines:once.lines.map(l=>l.id==='moving:truck'?{...l,amount:'500000',paid:true}:l)};const next=movingFinancePreview(m,edited);assert.ok(next.find(r=>r.next.id==='moving:truck').changed);assert.equal(applyMovingFinance(edited,next,[]).lines[0].paid,true);
 assert.ok(validLifeRecord(LIFE_KEYS.finance,twice));
});
test('housing needs its own consent, and a backup never silently imports that permission',()=>{
 const data=JSON.stringify(emptyMoving()),old={version:1,updatedAt:0,packing:true,writing:false,home:false,guides:false,finance:true};
 assert.throws(()=>assertLifeConsent({[LIFE_KEYS.moving]:data},{[LIFE_CONSENT]:JSON.stringify(old)}));
 assert.doesNotThrow(()=>assertLifeConsent({[LIFE_KEYS.moving]:data,[LIFE_CONSENT]:JSON.stringify({...old,moving:true})},{}));
 const parsed=parseBackup(JSON.stringify({app:'Tôi Tự Lập',data:{[LIFE_KEYS.moving]:data,[LIFE_CONSENT]:JSON.stringify({...old,moving:true})}}));assert.equal(parsed.candidates.length,1);assert.deepEqual(selectBackup(parsed.candidates,{},{}).tools,{});
 assert.deepEqual(selectBackup(parsed.candidates,{[LIFE_KEYS.moving]:'account:'+LIFE_KEYS.moving},{}).tools.moving,emptyMoving());
});
test('old packing data still loads and every context yields valid editable suggestions',()=>{
 assert.ok(validLifeRecord(LIFE_KEYS.packing,packing()));
 for(const t of PACK_PRESETS){const context={...DEFAULT_CONTEXT,days:t.days,purpose:t.id},p={...emptyPacking(),context,items:resolvePacking(context)};assert.ok(validLifeRecord(LIFE_KEYS.packing,p));assert.equal(p.ready,false);assert.ok(p.items.every(i=>i.state==='UNDECIDED'));}
 const daily=resolvePacking({...DEFAULT_CONTEXT,days:1,purpose:'everyday'});assert.ok(daily.some(i=>i.id==='daily_water'));assert.ok(!daily.some(i=>i.id==='travel_documents'));
 const move=resolvePacking({...DEFAULT_CONTEXT,days:1,purpose:'move'});assert.ok(move.some(i=>i.id==='move_first_night'));
});
test('archived trips are isolated snapshots and do not recursively copy other trips',()=>{
 const original=packing();original.items[0].state='PACKED';const stored=archivePacking(original,'a',100);original.items[0].note='Edited later';assert.equal(stored.trips[0].data.items[0].note,packing().items[0].note);
 const twice=archivePacking(stored,'b',101);assert.equal(twice.trips.length,2);assert.equal(twice.trips[0].data.trips,undefined);assert.ok(validLifeRecord(LIFE_KEYS.packing,twice));
});
test('switching trips preserves target progress and keeps current work only when chosen',()=>{
 const old=packing();old.items[0].state='PACKED';old.ready=true;const saved=archivePacking(old,'old',100);const current={...saved,title:'Đi công tác',items:resolvePacking({...DEFAULT_CONTEXT,purpose:'work'}),ready:false};
 const opened=switchPacking(current,'old',true,'current',200);assert.equal(opened.title,'Về quê');assert.equal(opened.items[0].state,'PACKED');assert.equal(opened.ready,true);assert.equal(opened.trips[0].name,'Đi công tác');assert.equal(opened.trips.length,1);
 const replaced=switchPacking(current,'old',false);assert.equal(replaced.trips.length,0);assert.throws(()=>switchPacking(current,'missing',true));
 assert.ok(validLifeRecord(LIFE_KEYS.packing,opened));
});
test('new trip starts empty and archive bounds fail without changing original data',()=>{
 const p=packing();p.items[0].state='PACKED';p.ready=true;const next=resetPacking(p,emptyPacking(),PACK_PRESETS.find(t=>t.id==='move'),true,'old',100);
 assert.equal(next.items.length,0);assert.equal(next.ready,false);assert.equal(next.context.purpose,'move');assert.equal(next.trips[0].data.items[0].state,'PACKED');
 let full=p;for(let i=0;i<8;i++)full=archivePacking(full,'t'+i,100+i);const before=JSON.stringify(full);assert.throws(()=>archivePacking(full,'ninth'));assert.equal(JSON.stringify(full),before);assert.ok(validLifeRecord(LIFE_KEYS.packing,full));
 assert.equal(validLifeRecord(LIFE_KEYS.packing,{...full,trips:[...full.trips,full.trips[0]]}),false);
 assert.equal(validLifeRecord(LIFE_KEYS.packing,{...full,trips:[{...full.trips[0],savedAt:1e20}]}),false);
});
test('a nested or oversized archive is rejected, and multi-trip exports round-trip',()=>{
 const p=archivePacking(packing(),'trip',100),broken=structuredClone(p);broken.trips[0].data.trips=[];assert.equal(validLifeRecord(LIFE_KEYS.packing,broken),false);
 const parsed=parseBackup(JSON.stringify({app:'Tôi Tự Lập',group:'packing',data:p}));assert.deepEqual(JSON.parse(parsed.candidates[0].value),p);
});
test('moving intent opens the journey while an explicit message request keeps the message tool',()=>{
 for(const q of ['Tìm trọ','So sánh phòng','Tôi muốn chuyển phòng','Ra riêng cần gì','Bàn giao phòng','chuyen nha'])assert.equal(routeAssistant(q).action.appId,'moving');
 assert.equal(routeAssistant('Tin nhắn báo chuyển phòng').action.appId,'message');
 assert.equal(routeAssistant('Cháy nhà phải chuyển phòng').kind,'urgent');
 assert.equal(routeAssistant('Hợp đồng thuê phòng').kind,'specialist');
});
