import test from 'node:test';
import assert from 'node:assert/strict';
import {quickSummary} from '../lib/quick-summary.ts';
import {emptyPacking,emptyWriting,emptyHome,emptyReading} from '../lib/life-tools.ts';
import {emptyShopping,emptyFinance,emptyDiary,emptyPantry} from '../lib/everyday.ts';
import {emptyMoving} from '../lib/moving.ts';
import {emptyPapers} from '../lib/papers-os.mjs';
const at=Date.parse('2026-10-05T03:30:00Z');
const empty=()=>({packing:emptyPacking(),writing:emptyWriting(),home:emptyHome(),guides:emptyReading(),shopping:emptyShopping(),finance:emptyFinance(),diary:emptyDiary(),pantry:emptyPantry(),moving:emptyMoving(),papers:emptyPapers()});

test('empty spaces do not invent progress, active moving plans or water readings',()=>{
 const v=empty(),before=JSON.stringify(v),s=quickSummary(v,[],at);
 assert.equal(s.alerts.length,0);assert.equal(s.pending,0);assert.equal(s.stats.moving.active,false);assert.equal(s.stats.pack.value,'—');assert.equal(s.stats.health.value,'—');assert.equal(s.stats.money.value,'0');assert.equal(JSON.stringify(v),before);
});

test('summary preserves unknown prices, real zero and payment dates',()=>{
 const v=empty();v.finance.lines=[
  {id:'zero',title:'Miễn phí',amount:'0',day:'2026-10-05',kind:'expense',paid:true},
  {id:'unknown',title:'Chưa ghi tiền',amount:'',day:'2026-10-04',kind:'expense',paid:true},
  {id:'due',title:'Tiền trọ',amount:'1000000',day:'2026-10-05',kind:'expense',paid:false},
  {id:'future',title:'Khoản sau',amount:'500000',day:'2026-10-06',kind:'expense',paid:false},
  {id:'income',title:'Thu',amount:'100000',day:'2026-10-05',kind:'income',paid:false},
 ];
 const s=quickSummary(v,[],at);assert.equal(s.stats.money.value,'2');assert.match(s.stats.money.detail,/1 khoản chưa có số tiền/);assert.match(s.alerts.find(a=>a.id==='payments').title,/^1 /);
 v.finance.lines=v.finance.lines.filter(l=>l.id!=='unknown');assert.match(quickSummary(v,[],at).stats.money.detail,/0/);
});

test('paper dates and pantry alerts exclude archives and already used items',()=>{
 const v=empty();v.papers.items=[
  {id:'soon',title:'Ngày mình ghi',expiry:'2026-10-12',archived:false},
  {id:'later',title:'Xa hơn',expiry:'2026-10-13',archived:false},
  {id:'old',title:'Đã lưu trữ',expiry:'2026-10-01',archived:true},
  {id:'undated',title:'Không ngày',expiry:'',archived:false},
 ];
 v.papers.dossiers={active:{saved:true,checks:[],applies:[],tracking:{stage:'submitted',followUp:'2026-10-06'}},done:{saved:true,checks:[],applies:[],tracking:{stage:'received',followUp:'2026-10-01'}}};
 v.pantry.items=[{id:'today',expiry:'2026-10-05',used:false},{id:'used',expiry:'2026-10-01',used:true},{id:'later',expiry:'2026-10-06',used:false}];
 const s=quickSummary(v,[],at);assert.equal(s.stats.documents.value,'3');assert.match(s.alerts.find(a=>a.id==='papers').title,/^2 /);assert.match(s.alerts.find(a=>a.id==='pantry').title,/^1 /);
});

test('packing counts decisions without treating a hidden item as progress',()=>{
 const v=empty();v.packing.items=[
  {id:'packed',active:true,state:'PACKED'},
  {id:'there',active:true,state:'AVAILABLE_THERE'},
  {id:'skip',active:true,state:'NOT_TAKING'},
  {id:'wait',active:true,state:'WAITING'},
  {id:'hidden',active:false,state:'PACKED'},
 ];
 const s=quickSummary(v,[],at);assert.deepEqual(s.stats.pack.progress,{done:3,total:4});assert.equal(s.stats.pack.active,true);
});

test('Vietnam day boundaries and record flags determine the summaries',()=>{
 const v=empty();v.diary.entries=[{id:'today',day:'2026-10-05',mood:'Vừa sức',text:'Một dòng'}];
 v.pantry.meals=[{id:'today',day:'2026-10-05',status:'planned'},{id:'done',day:'2026-10-05',status:'eaten'},{id:'tomorrow',day:'2026-10-06',status:'planned'}];
 const items=[{id:'pending',promoted:true,done:false},{id:'later',promoted:true,done:false,dueOn:'2026-10-06'},{id:'done',promoted:true,done:true},{id:'archived',promoted:true,done:false,archivedAt:at},{id:'note',promoted:false,done:false}];
 const s=quickSummary(v,items,at);assert.equal(s.pending,2);assert.equal(s.stats.notes.value,'1');assert.equal(s.stats.today.value,'1');assert.equal(s.stats.meal.value,'1');assert.equal(s.stats.mood.value,'Đã ghi');
 assert.equal(quickSummary(v,items,Date.parse('2026-10-04T16:59:59Z')).stats.meal.value,'0');
});
