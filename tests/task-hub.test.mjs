import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';
import {emptyPacking,emptyWriting,emptyHome,emptyReading} from '../lib/life-tools.ts';
import {emptyShopping,emptyFinance,emptyDiary,emptyPantry} from '../lib/everyday.ts';
import {emptyMoving} from '../lib/moving.ts';
import {housingLedger,housingOutstanding} from '../lib/housing-domain.mjs';
import {emptyPapers} from '../lib/papers-os.mjs';
import {emptyClothing} from '../lib/clothing-records.mjs';
import {emptyPets,newPet} from '../lib/pet-care.mjs';
import {emptyChecklists,checklistPeriod} from '../lib/checklists.mjs';
import {emptyLaundryReceipts,addLaundryReceipt,reviewLaundryReceipt} from '../lib/laundry-records.mjs';
import {normalizeRecords} from '../lib/account-data.mjs';
import {validTaskRecord} from '../lib/task-records.mjs';
import {applyTaskAction,undoTaskAction} from '../lib/task-board.ts';
import {emptyHouseOS} from '../lib/house-os.mjs';

const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});
const dir=await mkdtemp(new URL('task-hub-',runtime)),outfile=dir+'/hub.mjs';
await build({stdin:{contents:"export * from './lib/task-hub.ts'; export * from './lib/task-hub-navigation.ts'; export {HOUSE_CLEAN,HOUSE_ESSENTIALS} from './content/house-catalog.ts';",resolveDir:new URL('../',import.meta.url).pathname,sourcefile:'hub-test-exports.ts',loader:'ts'},outfile,bundle:true,platform:'node',format:'esm',packages:'external',logLevel:'warning'});
const {collectTaskHub,selectHubEntries,recommendHubEntries,hubCounts,hubFilterCounts,hubDateLabel,resolveHubDestination,HOUSE_CLEAN,HOUSE_ESSENTIALS}=await import(pathToFileURL(outfile).href);
after(()=>rm(dir,{recursive:true,force:true}));
const at=Date.parse('2026-10-18T03:00:00Z'),today='2026-10-18';
const task=(id='t-1',extra={})=>({id,text:'Việc đang giữ',createdAt:'10:00',promoted:true,done:false,...extra});
const initial=()=>({packing:emptyPacking(),writing:emptyWriting(),home:emptyHome(),guides:emptyReading(),shopping:emptyShopping(),finance:emptyFinance(),diary:emptyDiary(),pantry:emptyPantry(),moving:emptyMoving(),papers:emptyPapers(),clothing:emptyClothing(),pets:emptyPets()});
const collect=(values=initial(),extra={})=>collectTaskHub({items:[],values,at,...extra});
const select=(entries,options={})=>selectHubEntries(entries,{filter:'all',app:'all',query:'',sort:'smart',today,...options});

test('state counts match source and accented search across pending, completed, parked and deleted work',()=>{
 const stages=['doing','intention','waiting','done','parked','trash'],items=stages.flatMap(stage=>['health','money'].map(app=>task(app+'-'+stage,{text:app==='health'?'Chuẩn bị hồ sơ':'Khoản chi đang giữ',hub:{stage:['doing','intention','waiting'].includes(stage)?stage:'doing',app,waitingFor:'',updatedAt:at},...(stage==='done'?{done:true}:stage==='parked'?{archivedAt:at}:stage==='trash'?{deletedAt:at}:{})}))),entries=collect(initial(),{items}),before=JSON.stringify(entries);
 assert.deepEqual(hubFilterCounts(entries,{app:'health',query:''}),{all:3,doing:1,intention:1,waiting:1,done:1,parked:1,trash:1});
 assert.equal(hubFilterCounts(entries,{app:'all',query:''}).all,6);
 for(const app of ['all','health','money','meal'])for(const query of ['','CHUAN BI','chi','khong co']){
  const counts=hubFilterCounts(entries,{app,query});for(const filter of ['all',...stages])assert.equal(counts[filter],select(entries,{app,query,filter}).length,app+' / '+query+' / '+filter);
 }
 const plan={id:'count-plan',templateId:'saved',category:'work',name:'Hồ sơ đang chuẩn bị',outcome:'Bản đã giữ',step:1,total:2},group=collect(initial(),{items:[task('p-first',{plan}),task('p-last',{plan:{...plan,step:2},notes:'Phụ lục cần đối chiếu'})]});
 assert.equal(hubFilterCounts(group,{app:'all',query:'phu luc'}).doing,1,'a later matching step counts its plan once');assert.equal(JSON.stringify(entries),before);
});

test('blank app, bookmarks, stock and untouched default handover do not invent tasks',()=>{
 const values=initial();values.guides.saved=['cnt_home_reset_one_zone_v1'];values.pantry.items=[{id:'food',title:'Gạo',quantity:'1 kg',place:'Tủ',expiry:'',used:false}];
 assert.deepEqual(collect(values,{extras:{checklists:emptyChecklists(),laundry:emptyLaundryReceipts()}}),[]);
});
test('moving payment summaries use remaining amounts and preserve unknown, partial and legacy states',()=>{
 const scenarios=[
  {name:'unknown',amount:'',payments:[],settled:false,pending:true},
  {name:'confirmed zero',amount:'0',payments:[],settled:false,pending:false},
  {name:'partly paid',amount:'3000000',payments:[1000000],settled:false,pending:true},
  {name:'fully paid in two parts',amount:'3000000',payments:[1000000,2000000],settled:false,pending:false},
  {name:'over original estimate',amount:'3000000',payments:[3200000],settled:false,pending:false},
  {name:'legacy completed',amount:'3000000',payments:[],settled:true,pending:false},
 ];
 for(const kind of ['expense','deposit','refund'])for(const scenario of scenarios){
  const v=initial(),cost={id:'payment-summary',title:'Khoản thử',kind,amount:scenario.amount,day:today,settled:scenario.settled};
  const ledger={...housingLedger(cost),payments:scenario.payments.map((amountVnd,i)=>({id:'receipt-'+i,day:today,amountVnd,note:''}))};
  v.moving={...v.moving,handover:v.moving.handover.map(item=>({...item,done:true})),costs:[{...cost,ledger}]};
  const before=JSON.stringify(v),rows=collect(v).filter(row=>row.app==='moving');
  assert.equal(rows.length,Number(scenario.pending),kind+' / '+scenario.name);
  if(scenario.pending){assert.equal(rows[0].detail,'1 khoản cần đối chiếu');assert.equal(rows[0].link.view,'plan');}
  else assert.equal(housingOutstanding(v.moving.costs[0]).remaining,0);
  assert.equal(JSON.stringify(v),before,'derived task summaries must not rewrite payments or legacy flags');
 }
});
test('core intentions, existing task plans, notes, archived and trashed records stay distinct',()=>{
 const plan={id:'plan-1',templateId:'saved',category:'work',name:'Một dự án',outcome:'Bản đã gửi',step:1,total:2};
 const items=[task('one',{plan}),task('two',{plan:{...plan,step:2},done:true}),task('note',{promoted:false,kind:'note'}),task('idea',{promoted:false,kind:'idea'}),task('archive',{archivedAt:10}),task('trash',{deletedAt:10}),task('done',{done:true})];
 const rows=collect(initial(),{items});assert.equal(rows.length,5);assert.equal(rows.filter(r=>r.id.startsWith('plan:')).length,1);assert.equal(rows.find(r=>r.id.startsWith('plan:')).done,1);assert.equal(rows.some(r=>r.id==='task:note'),false);assert.equal(hubCounts(rows).intention,1);assert.equal(select(rows).length,2);
 assert.deepEqual(select(rows,{filter:'parked'}).map(r=>r.id),['task:archive']);assert.deepEqual(select(rows,{filter:'trash'}).map(r=>r.id),['task:trash']);
});
test('native pending work is projected once with stable source links and no mutation',()=>{
 const v=initial();v.shopping.items=[{id:'s',title:'Trứng',quantity:1,unit:'hộp',price:'',need:'now',bought:false,source:''}];v.pantry.meals=[{id:'m',title:'Bún rau',day:today,slot:'trua',status:'planned',ingredients:'',note:''}];v.finance.lines=[{id:'pay',title:'Tiền phòng',amount:'3000000',day:today,kind:'expense',paid:false},{id:'paid',title:'Đã trả',amount:'10',day:today,kind:'expense',paid:true}];v.writing.subject='Hỏi giờ bàn giao';v.moving.day='2026-10-20';v.papers.items=[{id:'paper',title:'Phiếu hẹn',category:'health',format:'original',state:'prepare',place:'',expiry:'',note:'',archived:false}];
 const before=JSON.stringify(v),rows=collect(v);assert.equal(rows.length,6);assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);assert.deepEqual(rows.find(r=>r.app==='meal').link,{app:'meal',kind:'meal',recordId:'m',view:'plan'});assert.equal(rows.find(r=>r.app==='money').link.recordId,'pay');assert.equal(rows.find(r=>r.app==='documents').link.kind,'paper');assert.equal(JSON.stringify(v),before);
 v.shopping.items[0].bought=true;v.pantry.meals[0].status='eaten';v.finance.lines[0].paid=true;assert.equal(collect(v).length,3,'updating native source updates derived hub without a copy');
});
test('conflicting groups are withheld without suppressing independent sources',()=>{
 const v=initial();v.writing.subject='Lời nhắn riêng';v.finance.compare.title='Máy mới';
 assert.deepEqual(collect(v,{conflicts:{writing:v.writing}}).map(r=>r.app),['pausebuy']);assert.equal(v.writing.subject,'Lời nhắn riêng');
});
test('legacy source matching uses words rather than matching vi inside việc',()=>{
 const rows=collect(initial(),{items:[task('general',{source:'Việc cá nhân'}),task('money',{source:'Ví'}),task('laundry',{source:'Giặt đồ'})]});assert.deepEqual(rows.map(r=>r.app),['tasks','money','laundry']);
});
test('saved packing progress is actual status, and a waiting item remains at source',()=>{
 const v=initial();v.packing={...v.packing,updatedAt:at,title:'Về quê',items:[{id:'key',title:'Chìa khoá',state:'PACKED',active:true},{id:'ticket',title:'Vé xe',state:'WAITING',active:true}]};
 const [row]=collect(v);assert.equal(row.stage,'waiting');assert.equal(row.done,1);assert.equal(row.total,2);assert.equal(row.link.recordId,'ticket');v.packing.ready=true;assert.deepEqual(collect(v),[]);
});
test('reminder acknowledgement is never interpreted as completion; recurring next occurrence is shown',()=>{
 const v=initial();v.diary.reminders=[{id:'daily',title:'Hẹn xem lại',day:'2026-10-17',time:'08:00',repeat:'daily',active:true,ack:today},{id:'old',title:'Đã xem thông báo',day:'2026-10-17',time:'08:00',repeat:'none',active:true,ack:'2026-10-17'},{id:'future',title:'Lịch tháng',day:'2026-10-31',time:'08:00',repeat:'monthly',active:true,ack:''}];
 const rows=collect(v);assert.equal(rows.length,2);assert.equal(rows.find(r=>r.id==='calendar:daily').dueOn,'2026-10-19');assert.ok(rows.every(r=>r.stage==='intention'));assert.equal(hubCounts(rows).done,0);
});
test('an unfinished checklist run is work only while its period lasts',()=>{
 const run=(cadence,period,items=[{id:'one',label:'Một',done:true,state:'checked'},{id:'two',label:'Hai',done:false}])=>({id:'run-a',templateId:'custom-a',title:'Lượt dở',cadence,period,archived:false,updatedAt:at,items}),rows=value=>collect(initial(),{extras:{checklists:{runs:[value]},laundry:null}});
 for(const [cadence,period,dueOn] of [['day','d:2026-10-18','2026-10-18'],['week','w:2026-10-12','2026-10-18'],['month','m:2026-10','2026-10-31'],['once','once','']]){const [row]=rows(run(cadence,period));assert.equal(row.stage,'doing');assert.equal(row.dueOn,dueOn,cadence);assert.equal(row.done,1);assert.equal(row.total,2);}
 for(const [cadence,period] of [['day','d:2026-10-17'],['week','w:2026-10-05'],['month','m:2026-09']])assert.deepEqual(rows(run(cadence,period)),[],cadence+' run from an ended period leaves the board');
});
test('an ended checklist run keeps only what the person marked as pending, without a due date',()=>{
 const run={id:'run-a',templateId:'custom-a',title:'Lượt dở',cadence:'day',period:'d:2026-10-17',archived:false,updatedAt:at,items:[{id:'one',label:'Một',done:false,state:'waiting'}]},rows=()=>collect(initial(),{extras:{checklists:{runs:[run]},laundry:null}});
 let [row]=rows();assert.equal(row.stage,'waiting');assert.equal(row.detail,'1 mục đang chờ');assert.equal(row.dueOn,'');assert.equal(row.link.runId,'run-a');
 run.items=[{id:'one',label:'Một',done:false,state:'needs_action'},{id:'two',label:'Hai',done:false}];[row]=rows();assert.equal(row.stage,'doing');assert.equal(row.detail,'1 mục cần xử lý từ lượt trước');assert.equal(row.dueOn,'');
 run.items=[{id:'one',label:'Một',done:false,state:'waiting',outcome:{summary:'Đã thêm vào Đi chợ'}}];assert.deepEqual(rows(),[],'work already handed to another tool is followed there');
 run.items=[{id:'one',label:'Một',done:false,state:'waiting'}];run.archived=true;assert.deepEqual(rows(),[]);
});
test('a checked action without its required saved outcome stays unfinished',()=>{
 const run={id:'run-a',templateId:'custom-a',title:'Lượt dở',cadence:'day',period:'d:2026-10-18',archived:false,updatedAt:at,items:[{id:'one',label:'Một',done:true,state:'checked',action:'task'}]};
 const rows=collect(initial(),{extras:{checklists:{runs:[run]},laundry:null}});assert.equal(rows.length,1);assert.equal(rows[0].stage,'doing');
});
test('receipts stay waiting until counts and quality are confirmed in native record',()=>{
 let book=addLaundryReceipt(emptyLaundryReceipts(),{shop:'Tiệm góc phố',note:'',pickupDate:'2026-10-19',estimatedTotal:null,items:[{id:'shirts',count:2}]},'receipt-0001','2026-10-18T03:00:00.000Z');
 let rows=collect(initial(),{extras:{checklists:null,laundry:book}});assert.equal(rows[0].stage,'waiting');assert.equal(rows[0].link.recordId,'receipt-0001');assert.equal(reviewLaundryReceipt(book,'receipt-0001',{shirts:1},true,'',true),null);
 book=reviewLaundryReceipt(book,'receipt-0001',{shirts:2},true,'',true);rows=collect(initial(),{extras:{checklists:null,laundry:book}});assert.equal(rows[0].stage,'done');assert.equal(select(rows).length,0);
});
test('pet work excludes memorial and hidden profiles, and carries exact pet IDs',()=>{
 const v=initial(),pet=newPet();pet.name='Miu';v.pets.pets=[pet];v.pets.milestones=[{id:'vet',petId:pet.id,title:'Lịch cho Miu',day:today,time:'09:00',note:'',done:false}];let rows=collect(v);assert.equal(rows[0].link.petId,pet.id);assert.equal(rows[0].dueOn,today);pet.identity={...pet.identity,status:'memorial'};assert.deepEqual(collect(v),[]);
});
test('guide bookmarks are distinct from started projects and working checklists',()=>{
 const v=initial();v.guides.notes.cnt_home_reset_one_zone_v1='';v.guides.checks.cnt_home_reset_one_zone_v1=['0'];
 const [row]=collect(v);assert.equal(row.app,'explore');assert.equal(row.done,1);assert.equal(row.link.recordId,'cnt_home_reset_one_zone_v1');assert.equal(row.link.kind,'guide');
});
test('search ignores accent differences; smart order, source filters and counts cover all rows',()=>{
 const items=[task('late',{text:'Chuẩn bị giấy tờ',dueOn:'2026-10-17'}),task('now',{text:'Cần làm hôm nay',dueOn:today}),task('soon',{dueOn:'2026-10-20'}),task('no-day',{hub:{stage:'waiting',app:'health',waitingFor:'Kết quả khám',updatedAt:at}}),...Array.from({length:40},(_,i)=>task('more-'+i))];
 const rows=collect(initial(),{items});assert.deepEqual(select(rows).slice(0,3).map(r=>r.id),['task:late','task:now','task:soon']);assert.equal(select(rows,{query:'chuan bi giay to'}).length,1);assert.equal(select(rows,{app:'health',query:'ket qua'}).length,1);assert.equal(select(rows).length,44);assert.equal(hubDateLabel(today,today),'Hôm nay');assert.equal(hubDateLabel('2026-10-19',today),'Ngày mai');
});
test('recommendations include undated work and intentions while leaving inactive, blocked and distant work out',()=>{
 const rows=collect(initial(),{items:[task('working'),task('idea',{promoted:false,kind:'idea'}),task('wait',{hub:{stage:'waiting',app:'health',waitingFor:'Chờ phản hồi',updatedAt:at}}),task('done',{done:true}),task('parked',{archivedAt:at}),task('trash',{deletedAt:at}),task('distant',{promoted:false,kind:'idea',dueOn:'2026-11-18'})]}),before=JSON.stringify(rows);
 const picks=recommendHubEntries(rows,today);
 assert.deepEqual(picks.map(p=>p.entry.id),['task:working','task:idea']);
 assert.deepEqual(picks.map(p=>p.reason),['Tiếp tục việc đang dở','Thử bắt đầu một dự định']);
 assert.equal(JSON.stringify(rows),before);assert.deepEqual(recommendHubEntries([],today),[]);
});
test('recommendations prioritize recorded dates, explain waiting as review, stay unique and never complete work',()=>{
 const rows=collect(initial(),{items:[task('working'),task('week',{promoted:false,kind:'idea',dueOn:'2026-10-21'}),task('tomorrow',{dueOn:'2026-10-19'}),task('today',{dueOn:today}),task('review',{dueOn:'2026-10-17',hub:{stage:'waiting',app:'laundry',waitingFor:'Chờ tiệm',updatedAt:at}}),task('later',{promoted:false,kind:'idea'})]}),before=JSON.stringify(rows);
 const picks=recommendHubEntries([...rows,...rows],today);
 assert.deepEqual(picks.map(p=>p.entry.id),['task:review','task:today','task:tomorrow','task:working','task:week']);
 assert.deepEqual(picks.map(p=>p.reason),['Xem lại mốc đã qua','Có mốc hôm nay','Chuẩn bị cho ngày mai','Tiếp tục việc đang dở','Chuẩn bị mốc 21/10']);
 assert.equal(picks[0].entry.stage,'waiting');assert.equal(new Set(picks.map(p=>p.entry.id)).size,5);assert.equal(JSON.stringify(rows),before);
});
test('waiting suggestions only appear at their review date and upcoming plans use a seven-day window',()=>{
 const rows=collect(initial(),{items:[task('wait-future',{dueOn:'2026-10-19',hub:{stage:'waiting',app:'health',waitingFor:'Chờ lịch',updatedAt:at}}),task('week',{promoted:false,kind:'idea',dueOn:'2026-10-25'}),task('later',{promoted:false,kind:'idea',dueOn:'2026-10-26'})]});
 assert.deepEqual(recommendHubEntries(rows,today).map(p=>p.entry.id),['task:week']);
 assert.equal(recommendHubEntries(rows,'2026-10-19')[0].reason,'Mốc xem lại hôm nay');
 const yearEnd=collect(initial(),{items:[task('new-year',{dueOn:'2027-01-01'})]});assert.equal(recommendHubEntries(yearEnd,'2026-12-31')[0].reason,'Chuẩn bị cho ngày mai');
});
test('new task metadata survives normalization, edits, reload, archive, restore and undo',()=>{
 const value=task('persist',{hub:{stage:'waiting',app:'health',waitingFor:'Lịch trả kết quả',updatedAt:at}});assert.equal(validTaskRecord(value),true);
 const key='ttl-os-quick-captures',normalized=normalizeRecords({[key]:JSON.stringify([value])},true);assert.deepEqual(JSON.parse(normalized[key]),[value]);
 const saved=applyTaskAction([],{type:'save',item:value});const parked=applyTaskAction(saved.items,{type:'park',id:value.id,at});assert.equal(collect(initial(),{items:parked.items})[0].stage,'parked');assert.deepEqual(undoTaskAction(parked.items,parked.undo),saved.items);
 const changed=applyTaskAction(parked.items,{type:'save',item:{...parked.items[0],text:'Nội dung mới'}});assert.throws(()=>undoTaskAction(changed.items,parked.undo));assert.equal(validTaskRecord({...value,hub:{...value.hub,app:'unknown'}}),false);assert.equal(validTaskRecord({...value,hub:{...value.hub,waitingFor:'x'.repeat(161)}}),false);
});
test('Vietnam midnight advances the due grouping instead of using the server timezone',()=>{
 const items=[task('day',{dueOn:'2026-10-19'})],rows=collectTaskHub({items,values:initial(),at:Date.parse('2026-10-18T17:01:00Z')});assert.equal(rows[0].dueOn,'2026-10-19');assert.equal(hubDateLabel(rows[0].dueOn,'2026-10-19'),'Hôm nay');assert.equal(checklistPeriod('day',Date.parse('2026-10-18T17:01:00Z')),'d:2026-10-19');
});

test('unnamed decor and explicitly needed essentials are included, while defaults remain empty',()=>{
 const v=initial();v.home.os=emptyHouseOS();assert.deepEqual(collect(v),[]);
 v.home.os.project.items=[{id:'lamp',name:'Đèn bàn đang chọn',quantity:1,price:'',owned:false}];
 v.home.os.essentials={[HOUSE_ESSENTIALS[0].id]:'need',[HOUSE_ESSENTIALS[1].id]:'later',[HOUSE_ESSENTIALS[2].id]:'have'};
 const before=JSON.stringify(v),rows=collect(v),project=rows.find(r=>r.id==='homecare:project'),essentials=rows.find(r=>r.id==='homecare:essentials');
 assert.equal(rows.length,2);assert.equal(project.title,'Dự tính cho góc sống');assert.equal(essentials.title,'2 đồ thiết yếu cần chuẩn bị');assert.equal(essentials.stage,'doing');
 assert.deepEqual(resolveHubDestination(project.link).launch,{houseView:'objects',houseTask:{kind:'project'}});assert.equal(resolveHubDestination(essentials.link).launch.houseView,'essentials');assert.equal(JSON.stringify(v),before,'aggregation and navigation do not write source records');
 v.home.os.essentials[HOUSE_ESSENTIALS[0].id]='have';assert.equal(collect(v).find(r=>r.id==='homecare:essentials').stage,'intention');v.home.os.essentials[HOUSE_ESSENTIALS[1].id]='have';assert.equal(collect(v).some(r=>r.id==='homecare:essentials'),false);
});
test('house continuation carries exact plan and room context even when another room is selected',()=>{
 const v=initial(),plan=HOUSE_CLEAN.find(p=>p.id==='clean-sink');v.home.os=emptyHouseOS();v.home.os.room='bedroom';v.home.os.checks[plan.id]=[plan.steps[0],'A removed old step','Another removed old step','Old step four'];
 const [row]=collect(v);assert.equal(row.done,1);assert.equal(row.total,4);assert.deepEqual(resolveHubDestination(row.link).launch,{houseView:'clean',houseTask:{kind:'plan',id:'clean-sink'}});assert.equal(v.home.os.room,'bedroom');
 v.home.os.checks[plan.id]=[...plan.steps];assert.deepEqual(collect(v),[]);v.home.os.checks[plan.id]=['Only a stale step'];assert.deepEqual(collect(v),[]);
});
test('a bill with nonblank partial payments stays waiting until each person matches their share',()=>{
 const v=initial();v.finance.bill.lines=[{id:'meal',title:'Bữa chung',amount:'100',people:[]}];v.finance.bill.paid=['20','50'];
 let [row]=collect(v);assert.equal(row.stage,'waiting');assert.match(row.detail,/chưa khớp/);assert.equal(resolveHubDestination(row.link).walletView,'bill');
 v.finance.bill.paid=['100','0'];assert.equal(collect(v)[0].stage,'waiting','a matching total does not mean each person is reconciled');v.finance.bill.paid=['50','50'];assert.deepEqual(collect(v),[]);
 v.finance.bill.paid=['','50'];assert.match(collect(v)[0].detail,/Chưa ghi đủ/);v.finance.bill.lines[0].amount='';assert.equal(collect(v)[0].stage,'doing');
});
test('an unnamed dated outfit and a laundry queue open their actual workspaces',()=>{
 const v=initial();v.clothing.mixEntered=true;v.clothing.planDay=today;v.clothing.wardrobe[Object.values(v.clothing.selection).find(Boolean)]='laundry';
 const rows=collect(v),outfit=rows.find(r=>r.id==='clothing:outfit'),care=rows.find(r=>r.id==='clothing:laundry');assert.equal(rows.length,2);assert.equal(outfit.title,'Bản phối đang chuẩn bị');assert.equal(resolveHubDestination(outfit.link).launch.clothingView,'mix');assert.equal(resolveHubDestination(care.link).launch.clothingView,'care');
});
test('search finds a later plan step and its note, without splitting the plan into duplicate cards',()=>{
 const plan={id:'search-plan',templateId:'saved',category:'work',name:'Một dự án',outcome:'Đầu ra',step:1,total:2};
 const rows=collect(initial(),{items:[task('first',{text:'Mở tài liệu',plan}),task('last',{text:'Gửi bản vẽ ban công',notes:'Hỏi số đo cửa sổ',plan:{...plan,step:2}})]});assert.equal(rows.length,1);assert.equal(select(rows,{query:'ban ve ban cong'}).length,1);assert.equal(select(rows,{query:'so do cua so'}).length,1);
});
test('source resolution preserves record identities and rejects unknown destinations',()=>{
 assert.deepEqual(resolveHubDestination({app:'checklist',recordId:'custom-id',runId:'run-id'}),{kind:'checklist',id:'custom-id',runId:'run-id'});
 assert.deepEqual(resolveHubDestination({app:'documents',kind:'dossier',recordId:'doc-1'}).launch.paper,{kind:'dossier',id:'doc-1'});
 assert.equal(resolveHubDestination({app:'laundry',recordId:'receipt-1'}).launch.laundryReceiptId,'receipt-1');assert.equal(resolveHubDestination({app:'not-an-app',recordId:'x'}),null);
 assert.equal(resolveHubDestination({app:'homecare',view:'invalid'}).launch.houseView,'home');
});
