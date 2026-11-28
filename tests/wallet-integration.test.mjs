import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';
import {emptyFinance} from '../lib/everyday.ts';
import {activeBudget,newBudgetDraft,applyBudgetCommand,budgetCycleSummary,billRemaining,budgetText} from '../lib/wallet-budget.mjs';
import {recordedExpenses,walletInsights} from '../lib/wallet-os.mjs';
import {walletSourceCatalog,walletImportCandidates,walletSourceState} from '../lib/wallet-sources.mjs';
import {walletPaymentLabel,refundedAmount,walletFinanceView} from '../lib/wallet-ledger.mjs';
import {validEverydayRecord} from '../lib/everyday-records.mjs';
import {normalizeRecords} from '../lib/account-data.mjs';
import {parseBackup} from '../lib/backup-records.mjs';
import {newCollection,newCollectionItem,emptyCollections,reduceCollections} from '../lib/collections-records.mjs';
import {collectionAcceptsSource} from '../lib/collection-presentation.mjs';
import {validTaskRecord} from '../lib/task-records.mjs';
const dir=await mkdtemp(new URL('../.sites-runtime/wallet-integration-',import.meta.url));after(()=>rm(dir,{recursive:true,force:true}));
await build({stdin:{contents:"export {collectTaskHub} from './lib/task-hub.ts'; export {resolveHubDestination} from './lib/task-hub-navigation.ts'; export {collectCollectionNative,nativeCollectionSource} from './lib/collection-native.ts'; export {writeLifeDeviceGroup,readLifeDeviceGroup} from './lib/life-device.ts'; export {findWalletTask,walletTaskStamp,upsertWalletTask} from './lib/wallet-linked-work.ts'; export {configureAppStorage,readLatestAppItem,writeAppItemGuarded,currentRecords} from './lib/app-storage.ts';",resolveDir:new URL('../',import.meta.url).pathname,loader:'ts',sourcefile:'wallet-integration.ts'},outfile:dir+'/integration.mjs',bundle:true,platform:'node',format:'esm',packages:'external',logLevel:'warning'});
const {collectTaskHub,resolveHubDestination,collectCollectionNative,nativeCollectionSource,writeLifeDeviceGroup,readLifeDeviceGroup,findWalletTask,walletTaskStamp,upsertWalletTask,configureAppStorage,readLatestAppItem,writeAppItemGuarded,currentRecords}=await import(pathToFileURL(dir+'/integration.mjs'));
const day='2026-10-27';let seq=0;
const run=(f,type,p={})=>applyBudgetCommand(f,{type,id:'test-'+(++seq),at:seq,expectedRevision:f.budget?.revision||0,...p});
function plan(){const old=emptyFinance(),d=newBudgetDraft(old,day,null,'cycle');d.sourceVnd=6000000;d.endDate='2026-11-25';d.envelopes.forEach((e,i)=>e.plannedVnd=[600000,2000000,850000,850000,850000,850000][i]);return run(old,'apply',{draft:d,excludesFund:true});}
const h=f=>activeBudget(f).envelopes[1].id;
function paidBill(){let f=plan();f=run(f,'line',{line:{id:'rent',title:'Tiền nhà',amountVnd:2000000,envelopeId:h(f),dueDate:day}});return run(f,'pay',{lineId:'rent',amountVnd:1000000,day});}
const blocked=Object.fromEntries(['shopping','pantry','packing','writing','home','guides','diary','papers','moving','clothing','pets'].map(k=>[k,true]));

test('clearing a fully paid bill keeps its total unknown across Wallet and linked work',()=>{
 let f=paidBill();f=run(f,'pay',{lineId:'rent',amountVnd:1000000,day});f=run(f,'reconcile',{amountVnd:4000000,excludesFund:true});
 const edit=amountVnd=>({line:{id:'rent',title:'Tiền nhà',amountVnd,envelopeId:h(f),dueDate:day}});
 f=run(f,'line',edit(null));let line=f.lines.find(l=>l.id==='rent');
 assert.equal(line.paid,false);assert.equal(line.amount,'');assert.equal(billRemaining(f,line),null);assert.ok(budgetCycleSummary(f).unknown>0);assert.equal(budgetCycleSummary(f).remaining,null);
 const task={id:'linked',text:'Kiểm tra tiền nhà',createdAt:'18:00',done:false,promoted:true,wallet:{cycleId:activeBudget(f).id,lineId:'rent'}};
 const rows=collectTaskHub({items:[task],values:{finance:f},conflicts:blocked});assert.match(rows.find(r=>r.id==='task:linked').detail,/Chưa biết số tiền/);assert.match(rows.find(r=>r.id==='money:rent').detail,/Chưa biết số tiền/);
 assert.ok(validEverydayRecord('ttl-life-finance-v1',f));assert.ok(parseBackup(JSON.stringify({app:'Tôi Tự Lập',data:normalizeRecords({'ttl-life-finance-v1':JSON.stringify(f)})})).candidates.length);
 assert.throws(()=>run(f,'line',edit(1500000)),/không thấp hơn/);
 f=run(f,'line',edit(2500000));line=f.lines.find(l=>l.id==='rent');assert.equal(line.paid,false);assert.equal(billRemaining(f,line),500000);
 f=run(f,'line',edit(2000000));line=f.lines.find(l=>l.id==='rent');assert.equal(line.paid,true);assert.equal(billRemaining(f,line),0);
});

test('a fully refunded bill recomputes paid status when its expected total changes',()=>{
 let f=paidBill();const expense=f.lines.find(l=>l.paymentFor==='rent');f=run(f,'refund',{expenseId:expense.id,amountVnd:1000000,expectedVnd:0,day});
 const edit=amountVnd=>({line:{id:'rent',title:'Tiền nhà',amountVnd,envelopeId:h(f),dueDate:day}});
 assert.equal(f.lines.find(l=>l.id==='rent').paid,true);
 f=run(f,'line',edit(300000));assert.equal(f.lines.find(l=>l.id==='rent').paid,false);assert.equal(billRemaining(f,f.lines.find(l=>l.id==='rent')),300000);
 f=run(f,'line',edit(0));assert.equal(f.lines.find(l=>l.id==='rent').paid,true);assert.equal(billRemaining(f,f.lines.find(l=>l.id==='rent')),0);
 f=run(f,'line',edit(null));assert.equal(f.lines.find(l=>l.id==='rent').paid,false);assert.equal(billRemaining(f,f.lines.find(l=>l.id==='rent')),null);assert.equal(refundedAmount(f,expense.id),1000000);assert.ok(validEverydayRecord('ttl-life-finance-v1',f));
});

test('old inconsistent linked bills are projected safely without mutating payments or closed receipts',()=>{
 let f=paidBill();f=run(f,'pay',{lineId:'rent',amountVnd:1000000,day});f.lines.find(l=>l.id==='rent').amount='';
 const before=JSON.stringify(f),view=walletFinanceView(f);assert.equal(f.lines.find(l=>l.id==='rent').paid,true);assert.equal(view.lines.find(l=>l.id==='rent').paid,false);assert.equal(JSON.stringify(f),before);assert.equal(billRemaining(f,f.lines.find(l=>l.id==='rent')),null);assert.ok(budgetCycleSummary(f).unknown>0);
 f=run(f,'close');const closedId=f.budget.cycles[0].id,receipt=budgetText(f,f.budget.cycles[0]);f.lines.find(l=>l.id==='rent').paid=true;
 const d=newBudgetDraft(f,'2026-11-26',null,'cycle-next');d.sourceVnd=4000000;d.endDate='2026-12-25';d.envelopes.forEach(e=>e.plannedVnd=0);f=run(f,'apply',{draft:d,excludesFund:true});f=run(f,'carry',{lineIds:['rent']});
 const carried=f.lines.find(l=>l.carriedFrom==='rent');assert.equal(carried.amount,'');assert.equal(carried.paid,false);assert.equal(billRemaining(f,carried),null);assert.equal(f.lines.find(l=>l.id==='rent').carriedTo,activeBudget(f).id);assert.equal(budgetText(f,f.budget.cycles.find(c=>c.id===closedId)),receipt);assert.ok(validEverydayRecord('ttl-life-finance-v1',f));
});

test('legacy explicitly settled reserves retain their status on ordinary edits',()=>{
 let f=plan();f.lines.push({id:'legacy',title:'Khoản cũ',amount:'100000',day,kind:'reserve',paid:true,budget:{cycleId:activeBudget(f).id,envelopeId:h(f)}});
 f=run(f,'line',{line:{id:'legacy',title:'Khoản cũ đã sửa',amountVnd:100000,envelopeId:h(f),dueDate:day}});assert.equal(f.lines.find(l=>l.id==='legacy').paid,true);
 f=run(f,'line',{line:{id:'legacy',title:'Khoản cũ đã sửa',amountVnd:null,envelopeId:h(f),dueDate:day}});assert.equal(f.lines.find(l=>l.id==='legacy').paid,false);assert.equal(billRemaining(f,f.lines.find(l=>l.id==='legacy')),null);
});

test('editing a bill in the plan cannot reduce its total below linked payments',()=>{
 let f=paidBill();const d=newBudgetDraft(f,day,activeBudget(f).id,'edit-cycle');
 d.assignments=[{lineId:'rent',envelopeId:h(f),amountVnd:500000}];
 assert.throws(()=>run(f,'apply',{draft:d,excludesFund:true}),/không thấp hơn/);
 d.assignments[0].amountVnd=1000000;f=run(f,'apply',{draft:d,excludesFund:true});
 assert.equal(f.lines.find(l=>l.id==='rent').paid,true);assert.equal(billRemaining(f,f.lines.find(l=>l.id==='rent')),0);assert.ok(validEverydayRecord('ttl-life-finance-v1',f));
});

test('a partially paid bill uses the same remaining debt in Wallet, Task Hub and linked tasks',()=>{
 const f=paidBill(),line=f.lines.find(l=>l.id==='rent'),remaining=billRemaining(f,line),wallet={cycleId:activeBudget(f).id,lineId:'rent'};
 const task={id:'linked',text:'Kiểm tra tiền nhà',createdAt:'18:00',done:false,promoted:true,wallet};assert.ok(validTaskRecord(task));
 const rows=collectTaskHub({items:[task],values:{finance:f},conflicts:blocked});
 assert.equal(remaining,1000000);for(const r of rows)assert.match(r.detail,/còn phải trả 1\.000\.000/);assert.match(walletPaymentLabel(f,line),/Đã trả 1\.000\.000/);
 assert.deepEqual(resolveHubDestination(rows.find(r=>r.id==='task:linked').link).launch,{paymentId:'rent'});
 assert.deepEqual(resolveHubDestination({app:'money',kind:'cycle',recordId:wallet.cycleId}).launch,{paymentId:'cycle:'+wallet.cycleId});
});
test('refunds reverse one expense, reopen the right debt, stay out of salary and preserve manual balance',()=>{
 let f=paidBill();const expense=f.lines.find(l=>l.paymentFor==='rent'),balance=f.balance;
 f=run(f,'refund',{expenseId:expense.id,amountVnd:200000,day,note:'Được giảm tiền nhà'});
 assert.equal(refundedAmount(f,expense.id),200000);assert.equal(billRemaining(f,f.lines.find(l=>l.id==='rent')),1200000);assert.equal(f.balance,balance);
 assert.equal(f.lines.filter(l=>l.kind==='income').length,0);assert.equal(budgetCycleSummary(f).envelopes[1].spent,800000);
 assert.equal(recordedExpenses(f,day).total,800000);assert.equal(walletInsights(f,day).spent,800000);
 assert.equal(recordedExpenses(f,day).groups[0].total,800000);assert.equal(budgetCycleSummary(f).remaining,null);assert.ok(validEverydayRecord('ttl-life-finance-v1',f));
 assert.throws(()=>run(f,'refund',{expenseId:expense.id,amountVnd:800001,day}),/vượt/);
 assert.throws(()=>run(f,'remove-payment',{lineId:expense.id}),/lần hoàn/);
});
test('a returned purchase can reduce its bill expectation explicitly, and duplicate refund commands do nothing',()=>{
 let f=paidBill();const expense=f.lines.find(l=>l.paymentFor),cmd={type:'refund',id:'once',at:10,expectedRevision:f.budget.revision,expenseId:expense.id,amountVnd:1000000,expectedVnd:0,day};f=applyBudgetCommand(f,cmd);
 assert.equal(applyBudgetCommand(f,cmd),f);assert.equal(billRemaining(f,f.lines.find(l=>l.id==='rent')),0);assert.equal(f.lines.find(l=>l.id==='rent').paid,true);
 const invalid=structuredClone(f);invalid.lines.find(l=>l.kind==='refund').refundFor='missing';assert.equal(validEverydayRecord('ttl-life-finance-v1',invalid),false);
});
test('legacy expenses support a refund without inventing a cycle or changing an old amount',()=>{
 let f=emptyFinance();f.balance='500000';f.lines=[{id:'old',title:'Áo',amount:'300000',day,kind:'expense',paid:true}];f=run(f,'refund',{expenseId:'old',amountVnd:100000,day});
 assert.equal(activeBudget(f),null);assert.equal(f.lines[0].amount,'300000');assert.equal(recordedExpenses(f,day,'all').total,200000);assert.ok(validEverydayRecord('ttl-life-finance-v1',f));
});
test('a refund after an aggregate usage cutoff reduces usage once; backdated reversals need a review',()=>{
 let f=paidBill();const expense=f.lines.find(l=>l.paymentFor),envelopeId=h(f);f=run(f,'usage',{envelopeId,amountVnd:1100000,day});
 f=run(f,'refund',{expenseId:expense.id,amountVnd:100000,day:'2026-10-28'});assert.equal(budgetCycleSummary(f).envelopes[1].used,1000000);
 f=run(f,'refund',{expenseId:expense.id,amountVnd:50000,day});assert.equal(budgetCycleSummary(f).needsReview,true);
 f=run(f,'usage',{envelopeId,amountVnd:950000,day:'2026-10-28'});assert.ok(validEverydayRecord('ttl-life-finance-v1',f));assert.equal(budgetCycleSummary(f).envelopes[1].used,950000);
});
test('all linked sources preserve unknown prices and separate refundable deposits and personal shares',()=>{
 const f=emptyFinance();f.bill.lines=[{id:'meal',title:'Bữa chung',amount:'100001',people:[]}];f.outing.lines=[{id:'trip',title:'Vé',amount:'50000',people:[]}];f.compare={...f.compare,title:'Sách',price:'120000'};
 const values={finance:f,shopping:{items:[{id:'soap',title:'Xà phòng',quantity:2,price:'',need:'now',bought:false}]},moving:{costs:[{id:'deposit',title:'Cọc',amount:'1000000',kind:'deposit',settled:false,day},{id:'moving',title:'Xe chuyển',amount:'200000',kind:'expense',settled:false,day}]},pantry:{meals:[{id:'rice',title:'Cơm',day,status:'planned'}]},home:{os:{project:{items:[{id:'bed',name:'Giường',price:'',quantity:1,owned:false}]}}}};
 const extras={laundry:{receipts:[{id:'receipt',shop:'Tiệm A',estimatedTotal:60000,pickupDate:day,status:'waiting'}]},tickets:{'phone-lost':{followup:{status:'todo'}}},incidentNames:{'phone-lost':'Mất điện thoại'}};
 const rows=walletImportCandidates(values,{},extras);assert.deepEqual(new Set(rows.map(r=>r.sourceRef.app)),new Set(['shopping','homecare','moving','meal','money','laundry','incident']));
 assert.equal(rows.find(r=>r.sourceRef.type==='bill-share').amountVnd,50001);assert.equal(rows.find(r=>r.sourceRef.type==='outing-share').amountVnd,25000);assert.equal(rows.some(r=>r.sourceRef.id==='deposit'),false);assert.equal(rows.find(r=>r.sourceRef.app==='meal').amountVnd,null);
 assert.equal(walletImportCandidates(values,{finance:true,laundry:true,incident:true},extras).some(r=>['money','laundry','incident'].includes(r.sourceRef.app)),false);
});
test('source revisions distinguish updated, completed, unavailable and removed originals without changing finance',()=>{
 const values={shopping:{items:[{id:'rice',title:'Gạo',quantity:1,price:'100000',bought:false,need:'now'}]}};
 const source=walletSourceCatalog(values)[0],line={sourceRef:source.sourceRef,amount:'100000',title:'Gạo'},before=JSON.stringify(line);
 assert.equal(walletSourceState(line,walletSourceCatalog(values)).status,'same');values.shopping.items[0].price='120000';assert.equal(walletSourceState(line,walletSourceCatalog(values)).status,'changed');values.shopping.items[0].bought=true;assert.equal(walletImportCandidates(values).length,0);assert.equal(walletSourceState(line,walletSourceCatalog(values)).status,'changed');
 assert.equal(walletSourceState(line,[],['shopping']).status,'unavailable');assert.equal(walletSourceState(line,[]).status,'removed');assert.equal(JSON.stringify(line),before);
});
test('PDF snapshots and review notes use their own semantic folders and survive backup without creating payments',()=>{
 let f=plan();const original=budgetText(f);f=run(f,'review',{text:'Giữ đủ tiền chợ.'});f=run(f,'document',{title:'Kế hoạch PDF',text:original});
 const records=collectCollectionNative({values:{finance:f}}),pdf=records.find(r=>r.refId==='wallet-document'),note=records.find(r=>r.refId==='wallet-review');assert.equal(pdf.body,original);assert.equal(note.body,'Giữ đủ tiền chợ.');
 for(const [record,presentation] of [[pdf,'files'],[note,'notes']]){const source=nativeCollectionSource(record),folder=newCollection({id:'folder',name:'Riêng tư',presentation});assert.equal(collectionAcceptsSource(folder,source),true);assert.equal(collectionAcceptsSource({...folder,presentation:'photos'},source),false);const saved=reduceCollections(emptyCollections(),{type:'create',folder:{...folder,items:[newCollectionItem({...source,id:'item'})]}});assert.equal(saved.folders[0].items.length,1);}
 assert.equal(f.lines.length,0);const raw=normalizeRecords({'ttl-life-finance-v1':JSON.stringify(f)});assert.equal(parseBackup(JSON.stringify({app:'Tôi Tự Lập',data:raw})).candidates.length,1);
 const doc=f.budget.documents[0];f=run(f,'transfer',{destinationId:activeBudget(f).envelopes[2].id,sources:[{id:activeBudget(f).envelopes[5].id,amountVnd:100000}]});assert.equal(f.budget.documents[0].text,doc.text);
});
test('two local clients reject stale writes, a quota failure preserves the saved record, and owners stay isolated',()=>{
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};globalThis.localStorage=storage;
 try{const original=plan();writeLifeDeviceGroup('one','finance',original);const a=readLifeDeviceGroup('one','finance',emptyFinance()).value,b=readLifeDeviceGroup('one','finance',emptyFinance()).value;const updated=run(a,'reconcile',{amountVnd:5000000,excludesFund:true});writeLifeDeviceGroup('one','finance',updated,{value:a});assert.throws(()=>writeLifeDeviceGroup('one','finance',run(b,'reconcile',{amountVnd:1,excludesFund:true}),{value:b}),/cửa sổ khác/);assert.deepEqual(readLifeDeviceGroup('two','finance',emptyFinance()).value,emptyFinance());const before=new Map(data);storage.setItem=()=>{throw new Error('QuotaExceededError');};assert.throws(()=>writeLifeDeviceGroup('one','finance',original,{value:updated}),/Quota/);assert.deepEqual(data,before);}finally{delete globalThis.localStorage;}
});


test('refunds of carried bills preserve closed receipts and require one explicit current debt review',()=>{
 let f=paidBill();const expense=f.lines.find(l=>l.paymentFor),oldId=activeBudget(f).id;f=run(f,'close');const receipt=budgetText(f,f.budget.cycles.find(c=>c.id===oldId));
 const d=newBudgetDraft(f,'2026-11-26',null,'next-cycle');d.sourceVnd=5000000;d.endDate='2026-12-25';d.envelopes.forEach(e=>e.plannedVnd=0);f=run(f,'apply',{draft:d,excludesFund:true});f=run(f,'carry',{lineIds:['rent']});
 const carriedId=f.lines.find(l=>l.carriedFrom==='rent').id;f=run(f,'refund',{expenseId:expense.id,amountVnd:200000,day:'2026-11-27'});
 assert.equal(f.lines.find(l=>l.id==='rent').paid,true);assert.equal(f.lines.find(l=>l.id===carriedId).refundReview,true);assert.equal(billRemaining(f,f.lines.find(l=>l.id===carriedId)),null);assert.equal(budgetCycleSummary(f).remaining,null);assert.equal(budgetText(f,f.budget.cycles.find(c=>c.id===oldId)),receipt);
 assert.throws(()=>run(f,'pay',{lineId:carriedId,amountVnd:100000,day:'2026-11-27'}),/Đối chiếu/);
 f=run(f,'line',{line:{id:carriedId,title:'Tiền nhà',amountVnd:1200000,envelopeId:null,dueDate:'2026-11-28'}});
 assert.equal(billRemaining(f,f.lines.find(l=>l.id===carriedId)),1200000);assert.equal(f.lines.find(l=>l.id===carriedId).refundReview,undefined);assert.ok(validEverydayRecord('ttl-life-finance-v1',f));
 f=run(f,'remove-refund',{lineId:f.lines.find(l=>l.kind==='refund').id});assert.equal(f.lines.find(l=>l.id===carriedId).refundReview,true);assert.equal(budgetText(f,f.budget.cycles.find(c=>c.id===oldId)),receipt);
});

test('a closed fully paid bill with a later refund can be carried for review without an invented amount',()=>{
 let f=paidBill();f=run(f,'pay',{lineId:'rent',amountVnd:1000000,day});const expense=f.lines.find(l=>l.paymentFor);f=run(f,'close');f=run(f,'refund',{expenseId:expense.id,amountVnd:200000,day:'2026-11-27'});
 assert.equal(f.lines.find(l=>l.id==='rent').refundReview,true);assert.equal(f.lines.find(l=>l.id==='rent').paid,false);
 const d=newBudgetDraft(f,'2026-11-26',null,'next-cycle');d.sourceVnd=5000000;d.endDate='2026-12-25';d.envelopes.forEach(e=>e.plannedVnd=0);f=run(f,'apply',{draft:d,excludesFund:true});f=run(f,'carry',{lineIds:['rent']});
 const target=f.lines.find(l=>l.carriedFrom==='rent');assert.equal(target.amount,'');assert.equal(target.refundReview,true);assert.equal(f.lines.find(l=>l.id==='rent').paid,true);assert.ok(validEverydayRecord('ttl-life-finance-v1',f));
});

test('moving a refunded bill between jars moves its payments and refunds together',()=>{
 let f=paidBill();const expense=f.lines.find(l=>l.paymentFor);f=run(f,'refund',{expenseId:expense.id,amountVnd:200000,day});const destination=activeBudget(f).envelopes[5].id;
 f=run(f,'assign',{lineId:'rent',envelopeId:destination});assert.ok(validEverydayRecord('ttl-life-finance-v1',f));assert.equal(f.lines.find(l=>l.kind==='refund').budget.envelopeId,destination);assert.equal(budgetCycleSummary(f).envelopes.find(e=>e.id===destination).spent,800000);
});


test('editing linked work updates one task and preserves its note, waiting stage and original identity',()=>{
 const link={cycleId:'cycle',lineId:'rent'},original={id:'kept',text:'Kiểm tra tiền nhà',createdAt:'18:00',promoted:true,done:false,notes:'Gọi chủ nhà trước',dueOn:day,wallet:link,hub:{app:'money',stage:'waiting',waitingFor:'Chủ nhà xác nhận',updatedAt:1}},items=[original,{id:'unrelated',text:'Mua gạo',createdAt:'17:00',promoted:true,done:false}];
 const request={...link,title:'Đối chiếu tiền nhà',day:'2026-10-30',expectedTask:walletTaskStamp(original)},meta={id:'new-unused',at:10,createdAt:'18:01'};
 const updated=upsertWalletTask(items,request,meta);assert.equal(updated.status,'updated');assert.equal(updated.items.length,2);const row=updated.items.find(t=>t.id==='kept');assert.equal(row.text,request.title);assert.equal(row.dueOn,request.day);assert.equal(row.notes,original.notes);assert.equal(row.hub.stage,'waiting');assert.deepEqual(row.wallet,link);assert.equal(row.createdAt,original.createdAt);assert.deepEqual(updated.items[1],items[1]);assert.equal(items[0],original);
 const repeated=upsertWalletTask(updated.items,{...request,expectedTask:walletTaskStamp(row)},meta);assert.equal(repeated.status,'unchanged');assert.equal(repeated.items,updated.items);
 assert.throws(()=>upsertWalletTask(updated.items,request,meta),/đã thay đổi/);
 const history={...original,done:true};const created=upsertWalletTask([history],{...request,expectedTask:null},meta);assert.equal(created.status,'created');assert.equal(created.items.length,2);assert.equal(created.items[1],history);assert.equal(findWalletTask(created.items,link).id,meta.id);
 const notesOnly=[{...original,notes:'Ghi chú mới từ trang Việc'}];assert.equal(upsertWalletTask(notesOnly,request,meta).items[0].notes,notesOnly[0].notes);
});

test('guarded wallet task saves read the newest guest vault and merge only their selected record',()=>{
 const key='ttl-os-quick-captures',vault='ttl-guest-data-v1',data=new Map(),oldWindow=globalThis.window,oldStorage=globalThis.localStorage;let fail=false;
 globalThis.window={dispatchEvent:()=>{}};globalThis.localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>{if(fail)throw new Error('QuotaExceededError');data.set(k,v);}};
 try{
  const old=[{id:'linked',text:'Việc cũ',createdAt:'18:00',promoted:true,done:false,dueOn:day,wallet:{cycleId:'cycle',lineId:'rent'}}],initial=JSON.stringify(old);data.set(vault,JSON.stringify({[key]:initial,'ttl-os-custom-reminders':'["Một mục"]'}));configureAppStorage('guest',{[key]:initial});
  const latest=[{...old[0],text:'Bản mới ở cửa sổ khác'}],raw=JSON.stringify(latest);data.set(vault,JSON.stringify({[key]:raw,'ttl-os-custom-reminders':'["Một mục","Thêm từ cửa sổ khác"]'}));assert.equal(readLatestAppItem(key),raw);
  const request={cycleId:'cycle',lineId:'rent',title:'Tên đã xem lại',day:'2026-10-30',expectedTask:walletTaskStamp(old[0])};assert.throws(()=>upsertWalletTask(latest,request,{id:'unused',at:10,createdAt:'18:01'}),/đã thay đổi/);
  const next=upsertWalletTask(latest,{...request,expectedTask:walletTaskStamp(latest[0])},{id:'unused',at:10,createdAt:'18:01'});const before=data.get(vault);assert.throws(()=>writeAppItemGuarded(key,JSON.stringify(next.items),initial),/cửa sổ khác/);assert.equal(data.get(vault),before);
  fail=true;assert.equal(writeAppItemGuarded(key,JSON.stringify(next.items),raw),false);assert.equal(data.get(vault),before);fail=false;assert.equal(writeAppItemGuarded(key,JSON.stringify(next.items),raw),true);assert.equal(JSON.parse(data.get(vault))['ttl-os-custom-reminders'],'["Một mục","Thêm từ cửa sổ khác"]');assert.equal(JSON.parse(JSON.parse(data.get(vault))[key]).length,1);
  const guestSnapshot=data.get(vault);configureAppStorage('member',{[key]:initial});assert.equal(readLatestAppItem(key),initial);assert.equal(writeAppItemGuarded(key,JSON.stringify(next.items),initial),true);assert.equal(currentRecords()[key],JSON.stringify(next.items));assert.equal(data.get(vault),guestSnapshot);
  const filler=JSON.stringify(Array.from({length:100},()=> 'x'.repeat(1000))),largeBase={...Object.fromEntries(['ttl-os-custom-reminders','ttl-os-notification-read','ttl-os-saved-items','ttl-os-quick-favorites'].map(k=>[k,filler])),[key]:initial};normalizeRecords(largeBase);configureAppStorage('member',largeBase);
  const tooLarge=JSON.stringify(Array.from({length:100},(_,i)=>({id:'large-'+i,text:'t'.repeat(500),notes:'n'.repeat(200),createdAt:'18:00',promoted:true,done:false})));assert.ok(normalizeRecords({[key]:tooLarge})[key]);assert.throws(()=>writeAppItemGuarded(key,tooLarge,initial),/vượt/);assert.equal(currentRecords()[key],initial);assert.equal(data.get(vault),guestSnapshot);
  configureAppStorage('guest',{});data.set(vault,'broken-json');assert.throws(()=>readLatestAppItem(key),/Chưa đọc/);assert.equal(data.get(vault),'broken-json');
 }finally{configureAppStorage('guest',{});if(oldWindow===undefined)delete globalThis.window;else globalThis.window=oldWindow;if(oldStorage===undefined)delete globalThis.localStorage;else globalThis.localStorage=oldStorage;}
});
