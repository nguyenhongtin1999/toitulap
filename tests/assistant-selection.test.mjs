import test from 'node:test';
import assert from 'node:assert/strict';
import {buildAssistantContext} from '../lib/assistant-context.mjs';
import {respondAssistant} from '../lib/assistant-engine.mjs';
import {assistantFollowUpKind,assistantMessageBranch,assistantRecordSelection,assistantThreadContext} from '../lib/assistant-conversation.mjs';
import {assistantRecordQuery} from '../lib/assistant-records.mjs';
import {createAssistantRequest} from '../lib/assistant-protocol.mjs';
import {appendCoachTurn,restoreCoachHistory,validCoachHistoryRecord} from '../lib/coach-history.mjs';
import {emptyDiary,emptyPantry,emptyFinance} from '../lib/everyday.ts';
import {emptyPacking} from '../lib/life-tools.ts';
import {emptyPapers} from '../lib/papers-os.mjs';

const at=Date.parse('2026-10-07T19:00:00+07:00');
const empty=()=>({diary:emptyDiary(),pantry:emptyPantry(),finance:emptyFinance(),packing:emptyPacking(),papers:emptyPapers()});
const meal=(id,extra={})=>({id,title:'Bánh bao',day:'2026-10-07',slot:'sang',status:'planned',...extra});
const input=()=>({values:{...empty(),pantry:{...emptyPantry(),meals:[meal('old',{day:'2026-10-06',status:'eaten'}),meal('chosen')]}}});
const snapshot=(query,data={},messages=[])=>{
 const thread=assistantThreadContext(messages),follow=assistantFollowUpKind(query);
 return buildAssistantContext({at,ready:true,...data,query:follow?thread?.topic:query,focusRecord:follow?thread?.record:undefined,focusTaskId:thread?.focus?.recordId});
};
const reply=(query,data={},messages=[])=>respondAssistant(query,snapshot(query,data,messages),{messages});
const dialogue=(query,data)=>[{id:2,role:'user',text:query},{id:3,role:'assistant',...reply(query,data)}];
function choose(messages,index,data,parent=3,id=4){
 const branch=assistantMessageBranch(messages,parent),selection=assistantRecordSelection(branch,parent,index);
 assert.ok(selection);
 const context=buildAssistantContext({at,ready:true,...data,query:selection.query,focusRecord:selection.record,focusTaskId:selection.record.recordKind==='task'?selection.record.recordId:undefined});
 const answer={id:id+1,role:'assistant',...respondAssistant(selection.query,context,{messages:branch})};
 return {context,answer,messages:[...messages,{id,role:'user',text:selection.query,replyTo:parent,selectedChoice:index},answer]};
}

test('choosing a duplicate reads its exact current record, including rename and changed ordering',()=>{
 const data=input(),messages=dialogue('Xem bữa bánh bao',data),before=JSON.stringify(data);
 assert.equal(assistantThreadContext(messages).record,undefined);
 const renamed={values:{...data.values,pantry:{...data.values.pantry,meals:[meal('chosen',{title:'Xôi mặn',status:'eaten'}),meal('other'),meal('old')]}}};
 const selected=choose(messages,1,renamed);
 assert.equal(selected.context.lookup.total,1);assert.equal(selected.answer.detail.choices[0].action.recordId,'chosen');
 assert.equal(selected.answer.detail.choices[0].title,'Xôi mặn');assert.match(selected.answer.detail.choices[0].note,/đã ăn/);
 assert.equal(selected.answer.quickRequest,undefined);assert.equal(JSON.stringify(data),before);
 assert.equal(reply('Cập nhật lại',renamed,selected.messages).detail.choices[0].action.recordId,'chosen');
 assert.equal(choose(messages,0,data).answer.detail.choices[0].action.recordId,'old');
});

test('choosing a task in a plan uses its exact step and refreshed saved progress',()=>{
 const plan={id:'plan',templateId:'work-deadline',category:'work',name:'Báo cáo thực tập',outcome:'Bản báo cáo đã nộp',total:3};
 const task=(id,step,text,extra={})=>({id,text,promoted:true,done:false,dueOn:'2026-11-01',plan:{...plan,step},...extra});
 const data={tasks:[task('earlier',1,'Rà nội dung'),task('chosen',2,'Nộp bài báo cáo'),task('last',3,'Lưu xác nhận'),{id:'other',text:'Nộp bài báo cáo khác',promoted:true,done:false,dueOn:'2026-10-07'}]};
 const first=dialogue('Tìm việc nộp bài báo cáo',data);assert.equal(first[1].detail.choices.length,2);
 const updated={tasks:data.tasks.map(row=>row.id==='chosen'?{...row,text:'Nộp bản đã rà'}:row.id==='earlier'?{...row,done:true}:row)};
 const chosenIndex=first[1].detail.choices.findIndex(choice=>choice.action.recordId==='chosen');
 const selected=choose(first,chosenIndex,updated);
 assert.equal(selected.answer.detail.actions[0].recordId,'chosen');assert.match(selected.answer.detail.steps[0],/Nộp bản đã rà/);
 assert.equal(selected.answer.detail.progress.done,1);assert.equal(selected.answer.detail.progress.total,3);
 assert.equal(reply('Ngắn hơn',updated,selected.messages).detail.actions[0].recordId,'chosen');
 const completed={tasks:updated.tasks.map(row=>row.id==='chosen'?{...row,done:true}:row)};
 assert.equal(reply('Bước tiếp theo là gì?',completed,selected.messages).detail.actions[0].recordId,'last');
 assert.equal(completed.tasks.find(row=>row.id==='last').done,false);
});

test('each supported record kind resolves to its own source; stale or invented indexes have no authority',()=>{
 const values=empty();
 values.diary.reminders=[{id:'r',title:'Một mục',day:'2026-10-08',time:'08:00',active:true}];
 values.pantry.meals=[meal('m',{title:'Một mục'})];values.pantry.items=[{id:'i',title:'Một mục',quantity:'1',used:false}];
 values.packing.items=[{id:'k',title:'Một mục',active:true,state:'NEEDS_PREP'}];
 values.papers.items=[{id:'p',title:'Một mục',state:'have',archived:false}];
 values.finance.lines=[{id:'e',title:'Một mục',kind:'expense',amount:'15000',paid:false}];
 const tasks=[{id:'t',text:'Một mục',dueOn:'2026-10-08',promoted:true,done:false}];
 for(const [noun,kind,id] of [['việc','task','t'],['lời nhắc','reminder','r'],['bữa','meal','m'],['nguyên liệu','pantry','i'],['món đồ','packing','k'],['giấy tờ','paper','p'],['khoản chi','payment','e']]){
  const action={label:'Mở mục',appId:{task:'tasks',reminder:'calendar',meal:'meal',pantry:'meal',packing:'pack',paper:'documents',payment:'money'}[kind],recordId:id,recordKind:kind};
  const messages=[{id:3,role:'assistant',text:'Chọn',detail:{title:'Chọn đúng mục',mode:'check',sourceIds:[action.appId],steps:[],followUps:[],actions:[],at,choices:[{title:'Hôm nay',note:'Một tên ngắn',sourceIds:[action.appId],action}]}}];
  const selected=assistantRecordSelection(messages,3,0);assert.ok(assistantRecordQuery(selected.query));assert.equal(assistantRecordQuery(selected.query).kind,kind);
  assert.equal(choose(messages,0,{values,tasks}).context.lookup.matches[0].action.recordId,id,noun);
  for(const index of [-1,3,0.5,'0',NaN])assert.equal(assistantRecordSelection(messages,3,index),null);
  assert.equal(assistantRecordSelection(messages,999,0),null);
  assert.equal(assistantRecordSelection([{...messages[0],role:'user'}],3,0),null);
  assert.equal(assistantRecordSelection([{...messages[0],detail:{...messages[0].detail,mode:'prepare'}}],3,0),null);
 }
});

test('the chosen record survives reload and old-answer branches without carrying into an explicit new topic',()=>{
 const data=input(),first=dialogue('Xem bữa bánh bao',data);
 const later=[...first,{id:4,role:'user',text:'Xem tiền và khoản chi cần chú ý'},{id:5,role:'assistant',...reply('Xem tiền và khoản chi cần chú ý',data)}];
 const selected=choose(later,1,data,3,6);
 assert.equal(assistantThreadContext(selected.messages).record.recordId,'chosen');
 let history={conversations:[],activeId:null,drafts:{}};
 for(let index=0;index<selected.messages.length;index+=2)history=appendCoachTurn(history,'chat',selected.messages[index],selected.messages[index+1],at);
 assert.ok(validCoachHistoryRecord(history));
 const restored=restoreCoachHistory(JSON.stringify(history)).conversations[0].messages;
 assert.equal(restored.find(message=>message.id===6).selectedChoice,1);
 assert.equal(reply('Ngắn hơn',data,restored).detail.choices[0].action.recordId,'chosen');
 const newQuery='Chọn giúp tôi món ăn sáng để mua',newTopic=[...restored,{id:8,role:'user',text:newQuery},{id:9,role:'assistant',...reply(newQuery,data,restored)}];
 assert.equal(assistantThreadContext(newTopic).record,undefined);
 assert.equal(reply('Cập nhật lại',data,assistantMessageBranch(newTopic,7)).detail.choices[0].action.recordId,'chosen');
});

test('a removed selection remains missing across repeated refreshes instead of switching to an identical name',()=>{
 const data=input(),selected=choose(dialogue('Xem bữa bánh bao',data),1,data);
 const removed={values:{...data.values,pantry:{...data.values.pantry,meals:[meal('replacement')]}}};
 const missing=reply('Cập nhật lại',removed,selected.messages);assert.match(missing.text,/không còn/);assert.equal(missing.detail.choices,undefined);
 const continued=[...selected.messages,{id:6,role:'user',text:'Cập nhật lại',replyTo:5},{id:7,role:'assistant',...missing}];
 assert.equal(assistantThreadContext(continued).record.recordId,'chosen');
 assert.match(reply('Cập nhật lại',removed,continued).text,/không còn/);
 const malformed=structuredClone(selected.messages);malformed[2].selectedChoice=99;
 assert.equal(assistantThreadContext(malformed),null);
 assert.equal(assistantThreadContext(selected.messages.slice(2)),null,'An absent parent cannot be reconstructed from a title');
});

test('scope changes, conflicts and account loading re-check the current owner before answering',()=>{
 const data=input(),messages=dialogue('Xem bữa bánh bao',data);
 for(const extra of [{preferences:{life:false}},{conflicts:{pantry:data.values.pantry}},{ready:false},{values:empty()}]){
  const selected=choose(messages,1,{...data,...extra});
  assert.equal(selected.context.lookup.total,0);assert.doesNotMatch(JSON.stringify(selected.answer),/Bánh bao/);
  assert.equal(selected.answer.quickRequest,undefined);
 }
});

test('mixed-source matches select one source, and future API context names only the allowed observed fact',()=>{
 const values=empty();values.finance.lines=[{id:'money',title:'Tiền trọ',kind:'expense',amount:'1500000',paid:false}];
 values.diary.reminders=[{id:'reminder',title:'Tiền trọ',day:'2026-10-08',time:'08:00',active:true}];
 const data={values,tasks:[{id:'task',text:'Tiền trọ',dueOn:'2026-10-08',promoted:true,done:false}]},first=dialogue('Mở “Tiền trọ”',data);
 const index=first[1].detail.choices.findIndex(choice=>choice.action.recordId==='money');
 const selected=choose(first,index,{...data,preferences:{plans:false}});
 assert.deepEqual(selected.answer.detail.sourceIds,['money']);assert.equal(selected.context.lookup.matches[0].action.recordId,'money');
 const request=createAssistantRequest('Cập nhật lại',selected.context,selected.messages,['money']);
 assert.equal(request.context.focusFactId,'lookup:money:money');assert.ok(request.context.facts.some(fact=>fact.id===request.context.focusFactId));
 const omitted=createAssistantRequest('Cập nhật lại',selected.context,selected.messages,['calendar']);
 assert.equal(omitted.context.focusFactId,undefined);
 assert.ok(!omitted.conversation.some(message=>message.text===selected.messages.at(-2).text),'Generated selected-title messages respect the requested source');
 const noSelection=snapshot('Mở “Tiền trọ”',data);assert.equal(createAssistantRequest('Mở “Tiền trọ”',noSelection).context.focusFactId,undefined);
});

test('history retains only bounded user selections with a parent while preserving legacy messages',()=>{
 const data=input(),selected=choose(dialogue('Xem bữa bánh bao',data),1,data);
 let history=appendCoachTurn({conversations:[],activeId:null,drafts:{}},'chat',selected.messages[0],selected.messages[1],at);
 history=appendCoachTurn(history,'chat',selected.messages[2],selected.messages[3],at);
 for(const patch of [{selectedChoice:-1},{selectedChoice:3},{selectedChoice:0.2},{selectedChoice:1,replyTo:undefined},{selectedChoice:1,role:'assistant'}]){
  const bad=structuredClone(history);Object.assign(bad.conversations[0].messages[3],patch);
  assert.equal(validCoachHistoryRecord(bad),false);
 }
 const unsafe=structuredClone(history);unsafe.conversations[0].messages[3].selectedChoice=99;
 const recovered=restoreCoachHistory(JSON.stringify(unsafe));assert.ok(validCoachHistoryRecord(recovered));
 assert.equal(recovered.conversations[0].messages[3].selectedChoice,undefined);
 assert.equal(recovered.conversations[0].messages[3].replyTo,3);
 assert.ok(validCoachHistoryRecord(restoreCoachHistory(JSON.stringify(appendCoachTurn({conversations:[],activeId:null,drafts:{}},'old',selected.messages[0],selected.messages[1],at)))));
});
