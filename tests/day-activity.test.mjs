import test from 'node:test';
import assert from 'node:assert/strict';
import {withActivity,validActivityLog,activityRows,activityDays,deleteActivityEvent,ACTIVITY_LIMIT} from '../lib/day-activity.mjs';
import {emptyDayRhythm,recordRhythmReview,recordRhythmAnswer,reviewQuestions,validRhythmAnswer,rhythmStats} from '../lib/day-rhythm.mjs';
import {emptyDiary,emptyPantry,emptyShopping,emptyFinance} from '../lib/everyday.ts';
import {emptyHome,emptyPacking,emptyWriting,LIFE_KEYS,LIFE_CONSENT,resolvePacking} from '../lib/life-tools.ts';
import {emptyHouseOS} from '../lib/house-os.mjs';
import {defaultMealOS} from '../lib/meal-os.mjs';
import {validLifeRecord,assertLifeConsent} from '../lib/life-records.mjs';
import {normalizeRecords} from '../lib/account-data.mjs';
import {parseBackup,selectBackup} from '../lib/backup-records.mjs';
import {packingSnapshot,archivePacking,switchPacking,resetPacking,PACK_PRESETS} from '../lib/packing-trips.mjs';
import {writeLifeDeviceGroup,readLifeDevice,lifeDeviceKey} from '../lib/life-device.ts';

const at=(time,day='2026-10-06')=>Date.parse(day+'T'+time+':00+07:00');
const frozen=value=>{if(value&&typeof value==='object'){Object.freeze(value);Object.values(value).forEach(frozen);}return value;};
const values=()=>({diary:emptyDiary(),pantry:emptyPantry(),shopping:emptyShopping(),finance:emptyFinance(),home:emptyHome(),packing:emptyPacking(),writing:emptyWriting(),guides:{version:1,updatedAt:0,saved:[],checks:{},notes:{}},papers:{},moving:{}});
const meal=(patch={})=>({id:'breakfast',title:'Bánh mì trứng',day:'2026-10-06',status:'planned',slot:'sang',ingredients:'',note:'',...patch});
const shop=(patch={})=>({id:'rice',title:'Gạo',quantity:1,unit:'túi',price:'',need:'now',bought:false,source:'',...patch});
const expense=(patch={})=>({id:'rent',title:'Tiền phòng',amount:'1200000',day:'2026-10-10',kind:'expense',paid:false,...patch});
const reminder=(patch={})=>({id:'visit',title:'Lịch của mình',day:'2026-10-06',time:'10:00',repeat:'none',active:true,ack:'',...patch});

test('empty, open, settings and wish-only activity never become invented life achievements',()=>{
 const v=frozen(values());assert.deepEqual(activityRows(v,[],null,at('12:00')),[]);
 for(const group of ['pantry','shopping','packing','home','finance','diary']){const result=withActivity(group,v[group],v[group],at('12:00'));assert.deepEqual(result.value,v[group]);assert.equal(result.issue,'');}
 let rhythm=recordRhythmAnswer(emptyDayRhythm(),'evening','music',at('20:00'));rhythm=recordRhythmAnswer(rhythm,'night-intent','shift',at('03:00'));rhythm=recordRhythmAnswer(rhythm,'afternoon','continue',at('15:00'));assert.deepEqual(activityRows({...v,diary:{...v.diary,rhythm}},[],null,at('23:00')),[]);
});

test('eating and drinking are captured on source save, not on planning, and survive a reload without duplicate rows',()=>{
 const before=frozen({...emptyPantry(),meals:[meal()],os:defaultMealOS()}),planned=withActivity('pantry',before,before,at('08:00'));assert.equal(planned.value.activity,undefined);
 const changed=withActivity('pantry',before,{...before,meals:[meal({status:'eaten'})],os:{...before.os,water:[{id:'water',day:'2026-10-06',ml:250}]}},at('08:15')).value;
 assert.equal(validLifeRecord(LIFE_KEYS.pantry,changed),true);assert.equal(changed.activity.events.length,2);assert.equal(before.meals[0].status,'planned');
 const reloaded=JSON.parse(JSON.stringify(changed)),retried=withActivity('pantry',reloaded,reloaded,at('08:20')).value;assert.equal(retried.activity.events.length,2);
 const rows=activityRows({...values(),pantry:retried},[],null,at('12:00'));assert.equal(rows.length,2);assert.ok(rows.every(row=>row.at===at('08:15')));
});

test('an undo or deletion removes today’s wrong marks and leaves older date evidence intact',()=>{
 let before={...emptyShopping(),items:[shop()]};const yesterday=withActivity('shopping',before,{...before,items:[shop({bought:true})]},at('18:00','2026-10-05')).value;
 before=withActivity('shopping',yesterday,{...yesterday,items:[shop()]},at('09:00')).value;assert.equal(before.activity.events.length,1);
 const today=withActivity('shopping',before,{...before,items:[shop({bought:true})]},at('17:00')).value;assert.equal(today.activity.events.length,2);
 const undone=withActivity('shopping',today,{...today,items:[shop()]},at('17:10')).value;assert.deepEqual(undone.activity.events,yesterday.activity.events);
 const deleted=withActivity('shopping',undone,{...undone,items:[shop({deletedAt:at('17:11')})]},at('17:11')).value;assert.equal(deleted.activity.events.length,0);
});

test('old undated shopping, packing, paid expenses and globally updated records are not assigned to today',()=>{
 const v=values();v.shopping={...v.shopping,updatedAt:at('09:00'),items:[shop({bought:true})]};v.finance={...v.finance,updatedAt:at('09:00'),lines:[expense({paid:true})]};v.packing={...v.packing,updatedAt:at('09:00'),ready:true,items:resolvePacking(v.packing.context).map(row=>({...row,state:'PACKED'}))};v.home={...v.home,updatedAt:at('09:00'),sessions:{desk:{checks:['old'],done:true}}};
 assert.deepEqual(activityRows(frozen(v),[],{runs:[{id:'old',title:'Old',templateId:'a',updatedAt:at('10:00'),items:[{done:true}]}]},at('20:00')),[]);
});

test('older dated meal/water records remain usable and explicitly have no guessed clock time',()=>{
 const v=values();v.pantry={...v.pantry,updatedAt:at('22:00'),meals:[meal({day:'2026-10-05',status:'eaten'})],os:{...defaultMealOS(),water:[{id:'water-old',day:'2026-10-05',ml:300}]}};
 const rows=activityRows(frozen(v),[],null,at('23:00'));assert.equal(rows.length,2);assert.ok(rows.every(row=>row.day==='2026-10-05'&&row.at===null));assert.equal(rows.find(row=>row.kind==='meal').part,'morning');
});

test('packing marks, ready confirmation and home steps are genuine saves; private text is not copied into log metadata',()=>{
 let packing={...emptyPacking(),items:resolvePacking(emptyPacking().context)};
 const changed=withActivity('packing',frozen(packing),{...packing,ready:true,items:packing.items.map((row,i)=>i===0?{...row,state:'PACKED'}:row)},at('07:00')).value;
 assert.deepEqual(new Set(changed.activity.events.map(row=>row.kind)),new Set(['packed','pack-ready']));assert.equal(validLifeRecord(LIFE_KEYS.packing,changed),true);
 const home={...emptyHome(),os:emptyHouseOS()},saved=withActivity('home',home,{...home,os:{...home.os,checks:{desk:['Nội dung bước kiểm tra']}}},at('18:00')).value;
 assert.equal(saved.activity.events[0].kind,'home-step');assert.equal(validLifeRecord(LIFE_KEYS.home,saved),true);assert.doesNotMatch(JSON.stringify(saved.activity),/Nội dung/);
 const again=withActivity('home',saved,saved,at('18:01')).value;assert.equal(again.activity.events.length,1);
 const undone=withActivity('packing',changed,packing,at('07:05')).value;assert.equal(undone.activity.events.length,0);
});

test('money paid and reminder seen use the actual mark time, never the due date or evidence of physical attendance',()=>{
 let v=values();const finance={...v.finance,lines:[expense()]};v.finance=withActivity('finance',finance,{...finance,lines:[expense({paid:true})]},at('09:00')).value;
 const diary={...v.diary,reminders:[reminder({day:'2026-10-01'})]};v.diary=withActivity('diary',diary,{...diary,reminders:[reminder({day:'2026-10-01',ack:'2026-10-01'})]},at('11:00')).value;
 const rows=activityRows(v,[],null,at('12:00'));assert.equal(rows.length,2);assert.ok(rows.every(row=>row.day==='2026-10-06'));assert.equal(rows.find(row=>row.kind==='payment').at,at('09:00'));assert.match(rows.find(row=>row.kind==='reminder').detail,/không xác nhận/);
});

test('task and Checklist confirmations use their real timestamps, including archived runs and midnight in Vietnam',()=>{
 const tasks=[{id:'task',text:'Nộp bài',promoted:true,done:true,completedAt:at('23:59','2026-10-05')},{id:'undated',text:'Cũ',promoted:true,done:true},{id:'due-only',text:'Chưa làm',promoted:true,done:false,dueOn:'2026-10-06'},{id:'deleted',text:'Đã xoá',promoted:true,done:true,completedAt:at('08:00'),deletedAt:at('08:01')}];
 const runs=[{id:'done',templateId:'t',title:'Ra cửa',archived:true,confirmedAt:Date.parse('2026-10-05T17:00:00Z'),updatedAt:at('23:00'),items:[{done:true}]},{id:'undone',templateId:'t',title:'Chưa đủ',confirmedAt:at('08:00'),items:[{done:false}]}];
 const rows=activityRows(values(),tasks,{runs},at('23:00'));assert.equal(rows.length,2);assert.equal(rows.find(row=>row.kind==='task').day,'2026-10-05');assert.equal(rows.find(row=>row.kind==='checklist').day,'2026-10-06');
});

test('retrospective survey answers keep the activity day and later confirmation time separate, with stale-baseline protection',()=>{
 const old=frozen(emptyDayRhythm()),saved=recordRhythmReview(old,'2026-10-05','breakfast','eaten',at('14:00'),null,'  xôi  '),row=saved.answers[0];
 assert.equal(row.day,'2026-10-05');assert.equal(row.at,at('14:00'));assert.equal(row.origin,'review');assert.equal(row.food,'xôi');assert.equal(validRhythmAnswer(row),true);assert.equal(old.answers.length,0);
 assert.throws(()=>recordRhythmReview(saved,row.day,row.question,'skipped',at('14:02')),/thay đổi/);
 const corrected=recordRhythmReview(saved,row.day,row.question,'skipped',at('14:02'),JSON.stringify(row));assert.equal(corrected.answers.length,1);assert.equal(corrected.answers[0].food,undefined);
 assert.equal(validRhythmAnswer({...row,origin:undefined}),false);assert.equal(validRhythmAnswer({...row,day:'2026-10-07'}),false);
});

test('future and not-yet-reached surveys do not assign pretend activity, while existing explicit answers can be corrected',()=>{
 assert.equal(reviewQuestions('2026-10-07',at('14:00')).length,0);assert.equal(reviewQuestions('2026-02-30',at('14:00')).length,0);
 assert.equal(reviewQuestions('2026-10-06',at('03:00')).some(q=>q.id==='breakfast'),false);assert.equal(reviewQuestions('2026-10-06',at('14:00')).some(q=>q.id==='dinner'),false);
 assert.ok(reviewQuestions('2026-10-05',at('03:00')).some(q=>q.id==='evening-actual'));
 assert.throws(()=>recordRhythmReview(emptyDayRhythm(),'2026-10-07','breakfast','eaten',at('14:00')),/phù hợp/);
 assert.throws(()=>recordRhythmReview(emptyDayRhythm(),'2026-10-06','dinner','eaten',at('14:00')),/phù hợp/);
 const earlyDinner=recordRhythmAnswer(emptyDayRhythm(),'dinner','eaten',at('18:00'));assert.equal(recordRhythmReview(earlyDinner,'2026-10-06','dinner','skipped',at('18:05'),JSON.stringify(earlyDinner.answers[0])).answers[0].answer,'skipped');
});

test('review confirmations share real rhythm statistics and never duplicate a physical meal or create tasks',()=>{
 const v=values();v.diary={...v.diary,rhythm:recordRhythmReview(emptyDayRhythm(),'2026-10-05','lunch','eaten',at('14:00'))};
 const rows=activityRows(v,[],null,at('14:01'));assert.equal(rows.length,1);assert.equal(rows[0].origin,'confirmed');assert.equal(rows[0].part,'noon');assert.equal(rows[0].day,'2026-10-05');assert.equal(v.pantry.meals.length,0);assert.equal(rhythmStats(v.diary.rhythm,'2026-10-06').meals[1].eaten,1);
 const skipped=recordRhythmReview(v.diary.rhythm,'2026-10-05','rest','skip',at('14:01'));assert.equal(activityRows({...v,diary:{...v.diary,rhythm:skipped}},[],null,at('14:02')).length,1);
});

test('all six source groups round-trip with independent account consent, device backup and no raw text copied into Diary',()=>{
 const v=values();const before={...v.shopping,items:[shop()]};v.shopping=withActivity('shopping',before,{...before,items:[shop({bought:true})]},at('17:00')).value;
 assert.equal(v.diary.activity,undefined);const records=normalizeRecords({[LIFE_KEYS.shopping]:JSON.stringify(v.shopping)});assert.throws(()=>assertLifeConsent(records,{[LIFE_CONSENT]:JSON.stringify({...Object.fromEntries(Object.keys(LIFE_KEYS).map(key=>[key,false])),version:1,updatedAt:0,diary:true})}));
 assert.doesNotThrow(()=>assertLifeConsent(records,{[LIFE_CONSENT]:JSON.stringify({version:1,updatedAt:0,shopping:true})}));
 for(const data of [{app:'Tôi Tự Lập',group:'shopping',data:v.shopping},{app:'Tôi Tự Lập',data:{},deviceTools:{shopping:v.shopping}},{app:'Tôi Tự Lập',data:records}]){const backup=parseBackup(JSON.stringify(data)),selected=selectBackup(backup.candidates,{[LIFE_KEYS.shopping]:backup.candidates[0].id},{});assert.deepEqual(selected.tools.shopping,v.shopping);assert.equal(selected.records[LIFE_CONSENT],undefined);}
});

test('conflicted sources and future timestamps are excluded from recap and calendar marks',()=>{
 const v=values();v.pantry={...v.pantry,meals:[meal({status:'eaten'})]};v.diary={...v.diary,entries:[{id:'note',day:'2026-10-05',text:'Riêng',mood:''}],rhythm:recordRhythmReview(emptyDayRhythm(),'2026-10-05','rest','quiet',at('14:00'))};
 assert.equal(activityRows(v,[],null,at('15:00'),{pantry:true}).length,1);assert.equal(activityRows(v,[],null,at('15:00'),{diary:true}).length,1);
 const rows=activityRows(v,[],null,at('13:00'),{pantry:true});assert.equal(rows.length,0);assert.deepEqual([...activityDays(rows,v.diary.entries)],['2026-10-05']);
});

test('automatic history is strictly bounded and capacity never silently deletes old events or blocks the core change',()=>{
 const before={...emptyShopping(),items:[shop()],activity:{version:1,events:Array.from({length:ACTIVITY_LIMIT},(_,i)=>({id:'old-'+i,kind:'bought',ref:'rice',day:'2026-10-05',at:at('17:00','2026-10-05')}))}};
 assert.equal(validLifeRecord(LIFE_KEYS.shopping,before),true);const result=withActivity('shopping',frozen(before),{...before,items:[shop({bought:true})]},at('17:00'));
 assert.equal(result.value.items[0].bought,true);assert.equal(result.value.activity.events.length,ACTIVITY_LIMIT);assert.deepEqual(result.value.activity.events,before.activity.events);assert.match(result.issue,/đầy/);assert.equal(validLifeRecord(LIFE_KEYS.shopping,result.value),true);
 const removed=deleteActivityEvent(result.value.activity,'shopping','old-0',JSON.stringify(before.activity.events[0]));assert.equal(removed.events.length,ACTIVITY_LIMIT-1);assert.throws(()=>deleteActivityEvent(removed,'shopping','old-1','stale'),/thay đổi/);
});

test('malformed logs are rejected by source validators and server normalization, including wrong group or secret extra fields',()=>{
 const event={id:'one',kind:'bought',ref:'rice',day:'2026-10-06',at:at('17:00')},log={version:1,events:[event]};assert.equal(validActivityLog(log,'shopping'),true);
 for(const bad of [{...log,events:[event,event]},{...log,token:'secret'},{...log,events:[{...event,day:'2026-10-07'}]},{...log,events:[{...event,title:'Private snapshot'}]},{...log,events:[{...event,at:NaN}]}]){assert.equal(validActivityLog(bad,'shopping'),false);const value={...emptyShopping(),activity:bad};assert.equal(validLifeRecord(LIFE_KEYS.shopping,value),false);assert.equal(normalizeRecords({[LIFE_KEYS.shopping]:JSON.stringify(value)})[LIFE_KEYS.shopping],undefined);}
 assert.equal(validLifeRecord(LIFE_KEYS.diary,{...emptyDiary(),activity:log}),false);
});

test('owner-scoped atomic source writes retain unrelated tools; stale same-tool saves do not store an activity event',()=>{
 const previousStorage=globalThis.localStorage,store=new Map();globalThis.localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)};
 try{const before={...emptyShopping(),items:[shop()]},value=withActivity('shopping',before,{...before,items:[shop({bought:true})]},at('17:00')).value;store.set(lifeDeviceKey('owner-a'),JSON.stringify({shopping:before,diary:emptyDiary()}));store.set(lifeDeviceKey('owner-b'),JSON.stringify({shopping:before}));
  writeLifeDeviceGroup('owner-a','shopping',value,{value:before});assert.equal(readLifeDevice('owner-a').shopping.activity.events.length,1);assert.equal(readLifeDevice('owner-b').shopping.activity,undefined);assert.deepEqual(readLifeDevice('owner-a').diary,emptyDiary());
  assert.throws(()=>writeLifeDeviceGroup('owner-a','shopping',before,{value:before}),/cửa sổ khác/);assert.deepEqual(readLifeDevice('owner-a').shopping,value);
 }finally{globalThis.localStorage=previousStorage;}
});

test('packing archive/switch/reset preserve the source history without embedding it in every saved trip or replaying marks',()=>{
 const base={...emptyPacking(),items:resolvePacking(emptyPacking().context)},p=withActivity('packing',base,{...base,items:base.items.map((row,i)=>i?row:{...row,state:'PACKED'})},at('07:00')).value;
 const snapshot=packingSnapshot(frozen(p));assert.equal(snapshot.activity,undefined);const archived=archivePacking(p,'trip',at('09:00')),reset=resetPacking(archived,emptyPacking(),PACK_PRESETS[0],false,'new',at('10:00'));assert.deepEqual(reset.activity,p.activity);
 const switched=switchPacking(reset,'trip',false,'current',at('11:00'));assert.deepEqual(switched.activity,p.activity);assert.equal(switched.trips.length,0);assert.equal(validLifeRecord(LIFE_KEYS.packing,switched),true);
});
