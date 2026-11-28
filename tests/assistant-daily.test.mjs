import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyDiary,emptyFinance,emptyPantry,emptyShopping} from '../lib/everyday.ts';
import {emptyPacking,emptyWriting,emptyHome,emptyReading} from '../lib/life-tools.ts';
import {emptyMoving} from '../lib/moving.ts';
import {emptyPapers} from '../lib/papers-os.mjs';
import {emptyDayRhythm,recordRhythmAnswer} from '../lib/day-rhythm.mjs';
import {buildAssistantContext,assistantSuggestions} from '../lib/assistant-context.mjs';
import {assistantDailyChoices} from '../lib/assistant-daily.mjs';
import {respondAssistant} from '../lib/assistant-engine.mjs';
import {createAssistantRequest,parseAssistantResponse} from '../lib/assistant-protocol.mjs';
import {restoreCoachHistory,appendCoachTurn} from '../lib/coach-history.mjs';
import {resolveAssistantLaunch} from '../lib/assistant-navigation.mjs';

const at=(time='06:30')=>Date.parse('2026-10-07T'+time+':00+07:00');
const empty=()=>({diary:emptyDiary(),finance:emptyFinance(),pantry:emptyPantry(),shopping:emptyShopping(),packing:emptyPacking(),writing:emptyWriting(),home:emptyHome(),guides:emptyReading(),moving:emptyMoving(),papers:emptyPapers()});
const context=(time='06:30',input={})=>buildAssistantContext({at:at(time),ready:true,values:empty(),...input});
const reply=snapshot=>respondAssistant('Lúc này nên chọn gì?',snapshot);

test('real time selects readable choices in each day phase without guessing a schedule or writing records',()=>{
 for(const [time,phase] of [['03:00','overnight'],['06:30','morning'],['12:00','noon'],['14:30','afternoon'],['17:30','homeward'],['20:00','evening'],['23:00','winddown']]){
  const values=empty(),before=JSON.stringify(values),snapshot=context(time,{values}),answer=reply(snapshot);
  assert.equal(snapshot.daily.phase,phase,time);assert.equal(snapshot.daily.countdown,undefined);
  assert.equal(answer.detail.choices.length,3);assert.ok(answer.detail.choices.every(choice=>choice.sourceIds.length===0));
  assert.equal(answer.quickRequest,undefined);assert.equal(JSON.stringify(values),before);
  for(const choice of answer.detail.choices)assert.doesNotThrow(()=>resolveAssistantLaunch(choice.action,{values}));
  if(snapshot.daily.quiet){assert.ok(!answer.detail.choices.some(choice=>['tasks','meal','pack'].includes(choice.action.appId)));assert.ok(!assistantSuggestions(snapshot).some(row=>row.id==='meal-choice'));}
 }
});

test('saved night shifts and personal wake time use the same rhythm as Hôm nay, including scope and conflict changes',()=>{
 const values=empty(),rhythm=emptyDayRhythm();
 rhythm.settings={...rhythm.settings,mode:'night',startAt:'22:00',endAt:'06:00',sleepAt:'08:00',wakeAt:'16:00',days:[2,3,4],commuteMinutes:20};
 values.diary={...values.diary,rhythm,updatedAt:at()};
 assert.equal(context('03:00',{values}).daily.phase,'nightshift');
 assert.equal(context('09:00',{values}).daily.phase,'dayrest');
 assert.equal(context('03:00',{values,preferences:{plans:false}}).daily.phase,'overnight');
 assert.equal(context('03:00',{values,conflicts:{diary:values.diary}}).daily.phase,'overnight');
 rhythm.settings={...emptyDayRhythm().settings,wakeAt:'11:30'};
 assert.equal(context('12:00',{values}).daily.phase,'morning');
 assert.ok(reply(context('12:00',{values})).detail.sourceIds.includes('today'));
});

test('a countdown comes only from a saved actual time and is recalculated on a fresh response',()=>{
 const values=empty(),rhythm=emptyDayRhythm();
 rhythm.settings={...rhythm.settings,mode:'worker',startAt:'07:30',commuteMinutes:20,days:[3]};values.diary={...values.diary,rhythm,updatedAt:at()};
 const first=context('06:30',{values});assert.equal(first.daily.countdown.minutes,60);assert.equal(first.daily.countdown.departure,'07:10');
 const old=respondAssistant('Trước khi ra ngoài cần nhớ gì?',first);
 const next=respondAssistant('Cập nhật lại',context('06:45',{values}),{messages:[{id:2,role:'user',text:'Trước khi ra ngoài cần nhớ gì?'},{id:3,role:'assistant',...old}]});
 assert.match(next.detail.choices[0].note,/45 phút/);assert.doesNotMatch(next.detail.choices[0].note,/60 phút/);
 assert.equal(context('06:30',{values,preferences:{plans:false}}).daily.countdown,undefined);
 assert.equal(context('06:30').daily.countdown,undefined);
 const appointment=empty();appointment.diary.reminders=[{id:'meeting',title:'Mốc hẹn mình đã chọn',day:'2026-10-07',time:'07:00',repeat:'none',active:true,ack:''}];
 const calendar=context('06:30',{values:appointment});
 assert.equal(calendar.daily.countdown.minutes,30);assert.equal(calendar.daily.countdown.action.recordId,'meeting');
 assert.equal(respondAssistant('Trước khi ra ngoài cần nhớ gì?',calendar).detail.choices[0].action.recordId,'meeting');
 assert.equal(createAssistantRequest('Trước khi ra ngoài cần nhớ gì?',calendar,[],['calendar']).context.daily.countdown.action.recordId,'meeting');
 assert.equal(createAssistantRequest('Xem tiền',calendar,[],['money']).context.daily.countdown,undefined);
});

test('today uses the saved meal for this slot, and a confirmed meal avoids another food suggestion',()=>{
 const values=empty();values.pantry={...values.pantry,updatedAt:at(),meals:[{id:'lunch',day:'2026-10-07',slot:'trua',title:'Bữa trưa riêng',status:'planned'},{id:'breakfast',day:'2026-10-07',slot:'sang',title:'Bánh bao đã chọn',status:'planned'}]};
 const snapshot=context('06:30',{values}),answer=reply(snapshot);
 assert.equal(answer.detail.choices[0].title,'Bánh bao đã chọn');assert.equal(answer.detail.choices[0].action.recordId,'breakfast');
 assert.equal(reply(context('12:00',{values})).detail.choices[0].action.recordId,'lunch');
 values.pantry.meals[1].status='eaten';
 assert.ok(!reply(context('06:30',{values})).detail.choices.some(choice=>choice.action.appId==='meal'));
 values.pantry.meals.unshift(...Array.from({length:12},(_,index)=>({id:'extra-'+index,day:'2026-10-07',slot:'phu',title:'Một bữa phụ dự kiến',status:'planned'})));
 assert.ok(!reply(context('06:30',{values})).detail.choices.some(choice=>choice.action.appId==='meal'),'Bounded facts still keep the main-slot meal already eaten');
 values.pantry=emptyPantry();values.diary.rhythm=recordRhythmAnswer(emptyDayRhythm(),'breakfast','eaten',at(),null);
 assert.ok(!reply(context('06:30',{values})).detail.choices.some(choice=>choice.action.appId==='meal'));
 assert.ok(reply(context('06:30',{values,historyEnabled:false})).detail.choices.some(choice=>choice.action.appId==='meal'));
});

test('leaving combines only current permitted records and never confirms completion or exposes private paper fields',()=>{
 const values=empty();values.packing={...values.packing,updatedAt:at(),items:[{id:'key',title:'Chìa khoá của tôi',note:'',quantity:'1',round:0,state:'NEEDS_PREP',core:true,custom:true,edited:true,active:true}]};
 values.papers={...values.papers,updatedAt:at(),items:[{id:'p',title:'Giấy tờ muốn xem',expiry:'2026-10-08',archived:false,number:'SECRET NUMBER',note:'SECRET NOTE'}]};
 const before=JSON.stringify(values),answer=respondAssistant('Trước khi ra ngoài cần nhớ gì?',context('06:30',{values}));
 assert.ok(answer.detail.choices.some(choice=>choice.action.recordId==='key'));assert.ok(answer.detail.choices.some(choice=>choice.action.recordId==='p'));
 assert.doesNotMatch(JSON.stringify(answer),/SECRET/);assert.equal(JSON.stringify(values),before);
 const hidden=respondAssistant('Tôi sắp ra ngoài',context('06:30',{values,preferences:{life:false}}));
 assert.doesNotMatch(JSON.stringify(hidden),/Chìa khoá của tôi|Giấy tờ muốn xem/);assert.equal(hidden.detail.sourceIds.length,0);
 const gone=resolveAssistantLaunch(answer.detail.choices.find(choice=>choice.action.recordId==='p').action,{values:{...values,papers:emptyPapers()}});
 assert.equal(gone.launch.paper,undefined);
});

test('evening follows an explicit choice but drops it when history or wellbeing is disabled',()=>{
 const values=empty();values.diary.rhythm=recordRhythmAnswer(emptyDayRhythm(),'evening','connect',at('20:00'),null);values.diary.updatedAt=at('20:00');
 assert.equal(reply(context('20:00',{values})).detail.choices[0].action.appId,'message');
 assert.equal(context('20:00',{values}).counts.activities,0,'An intention is not a completed activity');
 assert.match(respondAssistant('Hôm nay tôi đã làm gì?',context('20:00',{values})).text,/Chưa có hoạt động đã diễn ra/);
 assert.equal(reply(context('20:00',{values,historyEnabled:false})).detail.choices[0].action.destination,'music');
 assert.equal(reply(context('20:00',{values,preferences:{wellbeing:false}})).detail.choices[0].action.destination,'music');
 assert.equal(reply(context('19:00',{values})).detail.choices[0].action.destination,'music','A confirmation from a later time is not yet used');
});

test('daily context is bounded for a future provider and sources omitted by its caller cannot leak into it',()=>{
 const values=empty(),rhythm=emptyDayRhythm();rhythm.settings={...rhythm.settings,wakeAt:'11:30'};values.diary={...values.diary,rhythm,updatedAt:at()};
 const snapshot=context('12:00',{values});
 assert.equal(createAssistantRequest('Lúc này nên chọn gì?',snapshot,[],['today']).context.daily.phase,'morning');
 assert.equal(createAssistantRequest('Xem tiền',snapshot,[],['money']).context.daily,undefined);
 values.diary.entries=[{id:'private',day:'2026-10-07',text:'SECRET DIARY'}];
 assert.doesNotMatch(JSON.stringify(context('12:00',{values})),/SECRET DIARY|wakeAt|commuteMinutes/);
 const loading=context('12:00',{values,ready:false});assert.deepEqual(assistantDailyChoices(loading),[]);assert.equal(reply(loading).detail.choices,undefined);
});

test('choices persist in existing history and unsafe or unsourced options are rejected',()=>{
 const answer={id:3,role:'assistant',...reply(context())};
 const history=appendCoachTurn({conversations:[],activeId:null,drafts:{}},'chat',{id:2,role:'user',text:'Lúc này nên chọn gì?'},answer,at());
 assert.deepEqual(restoreCoachHistory(JSON.stringify(history)).conversations[0].messages.at(-1).detail.choices,answer.detail.choices);
 const base={text:answer.text,detail:answer.detail},choice=answer.detail.choices[0];
 for(const bad of [{...choice,action:{label:'X',appId:'unknown'}},{...choice,sourceIds:['money']},{...choice,note:'x'.repeat(241)}])assert.throws(()=>parseAssistantResponse({...base,detail:{...base.detail,choices:[bad]}}));
 assert.throws(()=>parseAssistantResponse({...base,detail:{...base.detail,choices:Array(4).fill(choice)}}));
});
