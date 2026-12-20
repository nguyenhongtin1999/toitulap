import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {emptyShopping,emptyFinance,emptyDiary,emptyPantry} from '../lib/everyday.ts';
import {emptyPacking,DEFAULT_CONTEXT,resolvePacking,LIFE_KEYS,LIFE_CONSENT} from '../lib/life-tools.ts';
import {validEverydayRecord} from '../lib/everyday-records.mjs';
import {shoppingTotal,budgetSummary,cashProjection,allocateMoney,calculateBill} from '../lib/everyday-math.mjs';
import {validLifeRecord,assertLifeConsent} from '../lib/life-records.mjs';
import {savePending,readPending,listPending,recoverPending,pendingTab} from '../lib/pending-records.mjs';
import {parseBackup,selectBackup} from '../lib/backup-records.mjs';
import {occurrenceOnOrBefore,dueReminders,quietNow,reminderCalendar,reminderWhen} from '../lib/everyday-reminders.mjs';
import {mealSuggestions} from '../lib/pantry-suggestions.mjs';
import {offlineKit} from '../lib/offline-kit.mjs';
const shop=(patch={})=>({id:'s1',title:'Trứng',quantity:2,unit:'vỉ',price:'15000',need:'now',bought:false,source:'Nhập tay',...patch});
const line=(patch={})=>({id:'l1',title:'Ăn uống',amount:'',day:'',kind:'reserve',paid:false,...patch});
const rem=(patch={})=>({id:'r1',title:'Nhớ mang đồ',day:'2026-09-28',time:'08:00',repeat:'none',active:true,ack:'',...patch});
function memory(){const m=new Map();return {get length(){return m.size;},key:i=>[...m.keys()][i]??null,getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};}

test('new record groups accept empty drafts, reject malformed rows and retain backwards-compatible consent',()=>{
 for(const [g,v] of Object.entries({shopping:emptyShopping(),finance:emptyFinance(),diary:emptyDiary(),pantry:emptyPantry()}))assert.ok(validEverydayRecord(LIFE_KEYS[g],v),g);
 assert.ok(validLifeRecord(LIFE_CONSENT,{version:1,updatedAt:0,packing:false,writing:false,home:false,guides:false}));
 for(const patch of [{quantity:0},{quantity:1.1},{price:'-5'},{price:'1e8'},{priceDay:'2026-02-30'},{title:''}])assert.equal(validEverydayRecord(LIFE_KEYS.shopping,{...emptyShopping(),items:[shop(patch)]}),false);
 assert.equal(validEverydayRecord(LIFE_KEYS.shopping,{...emptyShopping(),items:[shop(),shop()]}),false);
 assert.equal(validEverydayRecord(LIFE_KEYS.diary,{...emptyDiary(),reminders:[rem({time:'24:00'})]}),false);
 assert.equal(validEverydayRecord(LIFE_KEYS.finance,{...emptyFinance(),bill:{...emptyFinance().bill,paid:[]}}),false);
});
test('each sensitive tool needs its own opt-in, including after legacy consent',()=>{
 const pref={version:1,updatedAt:1,packing:true,writing:true,home:true,guides:true};
 for(const [g,v] of Object.entries({shopping:emptyShopping(),finance:emptyFinance(),diary:emptyDiary(),pantry:emptyPantry()})){
  assert.throws(()=>assertLifeConsent({[LIFE_KEYS[g]]:JSON.stringify(v)},{[LIFE_CONSENT]:JSON.stringify(pref)}));
  assert.doesNotThrow(()=>assertLifeConsent({[LIFE_KEYS[g]]:JSON.stringify(v),[LIFE_CONSENT]:JSON.stringify({...pref,[g]:true})},{}));
 }
});
test('shopping preserves zero versus unknown, quantities, and ignores bought/deleted items',()=>{
 assert.deepEqual(shoppingTotal([shop(),shop({price:''}),shop({price:'0'}),shop({price:'999',bought:true}),shop({price:'999',deletedAt:1})]),{total:30000,unknown:1});
});
test('budget can be negative and does not spend uncertain, paid or projected income',()=>{
 const f={...emptyFinance(),balance:'100',lines:[line({amount:'150'}),line({id:'unknown'}),line({id:'paid',amount:'50',paid:true}),line({id:'income',kind:'income',amount:'900'})]};
 assert.deepEqual(budgetSummary(f),{balance:100,reserved:150,unknown:1,remaining:-50});
 assert.equal(budgetSummary({...f,balance:''}).remaining,null);
});
test('cash projection sorts real dates, respects end date and keeps paid records out',()=>{
 const f={...emptyFinance(),balance:'100',end:'2026-09-30',lines:[line({id:'b',day:'2026-09-30',kind:'income',amount:'200'}),line({id:'a',day:'2026-09-29',kind:'expense',amount:'150'}),line({id:'x',day:'2026-10-01',kind:'income',amount:'999'}),line({id:'p',kind:'expense',day:'2026-09-28',amount:'50',paid:true})]};
 assert.deepEqual(cashProjection(f).map(r=>[r.id,r.balance]),[['a',-50],['b',150]]);
 assert.equal(f.balance,'100');
});
test('integer allocation conserves every đồng over unequal and large weighted bills',()=>{
 for(const total of [0,1,2,100,99999999999,7999999999920])for(const weights of [[1],[1,1,1],[0,3,7],[100000000000,100000000001,3]]){
  const result=allocateMoney(total,weights);assert.equal(result.reduce((a,b)=>a+b,0),total);assert.ok(result.every(Number.isSafeInteger));
 }
 assert.deepEqual(allocateMoney(10,[1,1,1]),[4,3,3]);assert.throws(()=>allocateMoney(100,[0,0]));
});
test('bill allocation checks prices, participants, percentages, discounts and paid balances',()=>{
 const b={...emptyFinance().bill,lines:[{id:'a',title:'Món riêng',amount:'100',people:['0']},{id:'b',title:'Món chung',amount:'101',people:['0','1']}]};
 assert.deepEqual(calculateBill(b).shares,[101,100]);
 assert.deepEqual(calculateBill({...b,method:'items'}).shares,[151,50]);
 const ratio=calculateBill({...b,method:'weights',weights:['25','75'],fee:'19',discount:'20',paid:['60','0']});assert.equal(ratio.total,200);assert.deepEqual(ratio.shares,[50,150]);assert.deepEqual(ratio.balance,[-10,150]);
 for(const patch of [{discount:'999'},{method:'weights',weights:['50','49.9']},{method:'items',lines:[{...b.lines[0],people:[]}]},{lines:[{...b.lines[0],amount:''}]}])assert.ok(calculateBill({...b,...patch}).error);
});
test('pending edits survive reload storage, remain owner-scoped and clear only when acknowledged',()=>{
 const s=memory(),key='ttl-os-quick-captures',before='[]',after=JSON.stringify([{id:'n1',text:'Nhớ mua đồ',createdAt:'08:00',promoted:false,done:false,kind:'idea'}]);
 savePending(s,'A','tab1',2,{[key]:before},{[key]:after});assert.equal(readPending(s,'A','tab1').changes[key],after);assert.equal(listPending(s,'B').length,0);
 assert.deepEqual(recoverPending({[key]:before,'ttl-os-appearance':'dark'},readPending(s,'A','tab1')).conflicts,[]);
 assert.equal(recoverPending({[key]:before,'ttl-os-appearance':'dark'},readPending(s,'A','tab1')).data['ttl-os-appearance'],'dark');
 assert.deepEqual(recoverPending({[key]:after},readPending(s,'A','tab1')).changes,{});
 assert.equal(recoverPending({[key]:'[{"different":true}]'},readPending(s,'A','tab1')).conflicts.length,1);
 savePending(s,'A','tab1',3,{},{});assert.equal(readPending(s,'A','tab1'),null);
});
test('pending deletion and noncanonical profile JSON remain recoverable; invalid keys do not',()=>{
 const s=memory();savePending(s,'A','t',0,{'ttl-os-appearance':'dark'},{'ttl-os-appearance':null});assert.equal(recoverPending({'ttl-os-appearance':'dark'},readPending(s,'A','t')).data['ttl-os-appearance'],undefined);
 savePending(s,'A','t',0,{}, {'ttl-os-user-profile':JSON.stringify({name:'An'},null,2)});assert.ok(readPending(s,'A','t'));
 assert.throws(()=>savePending(s,'A','bad',0,{}, {'firebase:auth':'secret'}));assert.throws(()=>savePending({...s,setItem(){throw Error('QuotaExceeded');}},'A','t',0,{}, {'ttl-os-appearance':'light'}));
});
test('a duplicated browser session cannot reuse another page pending queue',async()=>{
 const a=memory(),first=pendingTab(a);assert.equal(pendingTab(a),first);
 const b=memory();b.setItem('ttl-pending-tab',first);const other=await import('../lib/pending-records.mjs?page=second');assert.notEqual(other.pendingTab(b),first);
});
test('backup import requires selection, keeps current photo and does not import consent',()=>{
 const key=LIFE_KEYS.shopping;const parsed=parseBackup(JSON.stringify({app:'Tôi Tự Lập',data:{[key]:JSON.stringify(emptyShopping()),[LIFE_CONSENT]:JSON.stringify({}),unknown:'bad','ttl-os-user-profile':JSON.stringify({name:'Tên cũ',avatar:'data:image/png;base64,abc'})},deviceTools:{shopping:{...emptyShopping(),items:[shop()]}}}));
 assert.equal(parsed.candidates.length,3);assert.ok(parsed.warnings.length);assert.equal(parsed.candidates.some(c=>c.key===LIFE_CONSENT),false);
 const current={'ttl-os-appearance':'dark','ttl-os-user-profile':JSON.stringify({name:'Tên mới',avatar:'data:image/png;base64,existing'})};
 assert.deepEqual(selectBackup(parsed.candidates,{},current).records,current);
 const selected=selectBackup(parsed.candidates,{[key]:'device:'+key,'ttl-os-user-profile':'account:ttl-os-user-profile'},current);assert.equal(selected.tools.shopping.items.length,1);assert.equal(JSON.parse(selected.records['ttl-os-user-profile']).avatar,'data:image/png;base64,existing');assert.equal(selected.records['ttl-os-appearance'],'dark');
 assert.throws(()=>parseBackup('{'));assert.throws(()=>parseBackup(JSON.stringify({app:'Other',data:{}})));
});
test('reminders recur without duplicate acknowledgements and use Vietnam wall time',()=>{
 assert.equal(occurrenceOnOrBefore(rem({repeat:'monthly',day:'2026-01-31'}),'2026-02-28'),'2026-01-31');
 assert.equal(occurrenceOnOrBefore(rem({repeat:'monthly',day:'2026-01-31'}),'2026-03-31'),'2026-03-31');
 assert.equal(occurrenceOnOrBefore(rem({repeat:'weekly'}),'2026-10-04'),'2026-09-28');
 assert.equal(dueReminders([rem()],new Date('2026-09-28T00:59:00Z')).length,0);assert.equal(dueReminders([rem()],new Date('2026-09-28T01:00:00Z')).length,1);
 assert.equal(dueReminders([rem({ack:'2026-09-28'})],new Date('2026-09-28T01:00:00Z')).length,0);
 assert.equal(dueReminders([rem({repeat:'daily',ack:'2026-09-28'})],new Date('2026-09-29T01:00:00Z')).length,1);
 assert.deepEqual(reminderWhen('2026-12-17','19:30','2026-12-20'),{label:'Thứ Năm 17/12 · 19:30',late:3});
 assert.deepEqual(reminderWhen('2026-03-05','07:05','2026-03-06'),{label:'Thứ Năm 5/3 · 07:05',late:1});
 assert.deepEqual(reminderWhen('2026-12-20','08:00','2026-12-20'),{label:'Hôm nay · 08:00',late:0});
 assert.equal(quietNow({from:'22:00',to:'08:00'},'23:00'),true);assert.equal(quietNow({from:'22:00',to:'08:00'},'08:00'),false);
});
test('ICS uses stable identities, escaped text, valid folding and recurrence matching app',()=>{
 const r=rem({title:'Nhớ, đồ; riêng\nKhông bỏ quên '+ 'ế'.repeat(70),repeat:'weekly'}),ics=reminderCalendar([r,rem({id:'inactive',active:false})],new Date('2026-09-28T00:00:00Z'));
 assert.match(ics,/UID:r1@toitulap.local/);assert.match(ics,/DTSTART:20260928T010000Z/);assert.match(ics,/RRULE:FREQ=WEEKLY/);assert.doesNotMatch(ics,/inactive/);
 assert.match(ics.replace(/\r\n /g,''),/Nhớ\\, đồ\\; riêng\\nKhông/);assert.ok(ics.split('\r\n').every(l=>Buffer.byteLength(l)<=75));
});
test('meal suggestions keep check dates separate from food safety and do not confuse bread with noodles',()=>{
 const item=title=>({id:title,title,quantity:'1',place:'Bếp',expiry:'',used:false});
 const p={...emptyPantry(),items:[item('Bánh mì'),item('Trứng')],avoid:'trứng'};
 assert.equal(mealSuggestions(p,'2026-09-28','2026-09-27').length,0);
 const choices=mealSuggestions({...p,avoid:''},'2026-09-28','2026-09-27');assert.ok(choices.some(m=>m.title==='Bánh mì cùng trứng'));assert.ok(!choices.some(m=>m.title==='Mì với rau và đậu hũ'));
 const due=mealSuggestions({...p,items:[{...item('Trứng'),expiry:'2026-09-27'}],avoid:''},'2026-09-28','2026-09-27');assert.ok(due.length);assert.ok(due.every(m=>m.needsCheck.includes('trứng')));
 const repeated={...p,avoid:'',meals:[{title:'Bánh mì cùng trứng',day:'2026-09-27'}]};assert.ok(mealSuggestions(repeated,'2026-09-28','2026-09-27').some(m=>m.title==='Bánh mì cùng trứng'&&!m.recentlyEaten));
});
test('offline kit is self-contained, escapes user markup, edits checklists and exports a restorable backup',()=>{
 const shopping={...emptyShopping(),items:[shop({title:'</script><img src=x onerror=alert(1)>'})]},packing={...emptyPacking(),items:resolvePacking(DEFAULT_CONTEXT)};
 const html=offlineKit({shopping,packing,finance:emptyFinance()});assert.doesNotMatch(html,/<img src=x/);assert.match(html,/connect-src 'none'/);
 const payload=html.match(/<script id="ttl-data" type="application\/json">(.*?)<\/script>/s)[1];assert.equal(JSON.parse(payload).finance,undefined);
 const runtime=html.match(/<script>(.*?)<\/script>/s)[1];
 const elements=[];const el=tag=>{const n={tag,children:[],textContent:'',append(...nodes){this.children.push(...nodes);},click(){this.clicked=true;}};elements.push(n);return n;};
 const selectors={'#ttl-data':{textContent:payload},'#tools':el('div'),'#message':el('p'),'#export':el('button')};let exported;
 vm.runInNewContext(runtime, {document:{querySelector:s=>selectors[s],createElement:el},Date,JSON,Number,Blob,URL:{createObjectURL(blob){exported=blob;return 'blob:test';},revokeObjectURL(){}},setTimeout(){}});
 const checks=elements.filter(e=>e.tag==='input'&&e.type==='checkbox');checks[0].checked=true;checks[0].onchange();checks[1].checked=true;checks[1].onchange();selectors['#export'].onclick();
 return exported.text().then(text=>{const restored=parseBackup(text);const sh=JSON.parse(restored.candidates.find(c=>c.group==='shopping').value),pack=JSON.parse(restored.candidates.find(c=>c.group==='packing').value);assert.equal(sh.items[0].bought,true);assert.equal(pack.items[0].state,'PACKED');assert.equal(pack.ready,false);});
});

test('large shopping totals retain integer precision instead of rounding away đồng',()=>{
 const items=Array.from({length:300},(_,i)=>shop({id:String(i),price:'99999999999',quantity:999}));
 assert.equal(shoppingTotal(items).total,99999999999n*999n*300n);
});
