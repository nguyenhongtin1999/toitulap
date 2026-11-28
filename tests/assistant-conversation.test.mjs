import test from 'node:test';
import assert from 'node:assert/strict';
import {TASK_TEMPLATES} from '../content/task-templates.ts';
import {taskTemplateDraft,importTaskTemplate} from '../lib/task-template-import.ts';
import {buildAssistantContext} from '../lib/assistant-context.mjs';
import {respondAssistant} from '../lib/assistant-engine.mjs';
import {assistantMessageBranch,assistantThreadContext,assistantFollowUpKind} from '../lib/assistant-conversation.mjs';
import {parseAssistantResponse,createAssistantRequest} from '../lib/assistant-protocol.mjs';
import {appendCoachTurn,restoreCoachHistory,validCoachHistoryRecord} from '../lib/coach-history.mjs';

const at=Date.parse('2026-10-07T06:30:00+07:00'),template=TASK_TEMPLATES.find(t=>t.id==='work-deadline');
function plan(name='Bài nộp của tôi'){
 let id=0;const draft=taskTemplateDraft(template,[]);draft.name=name;
 return importTaskTemplate([],template,draft,{id:()=>name.replace(/\W/g,'')+(++id),at:new Date(at)}).items;
}
const context=(tasks=[],extra={})=>buildAssistantContext({at,ready:true,tasks,...extra});
const dialogue=(prompt,snapshot)=>[{id:2,role:'user',text:prompt},{id:3,role:'assistant',...respondAssistant(prompt,snapshot)}];
const continuation=(prompt,tasks,messages,extra={})=>respondAssistant(prompt,context(tasks,{focusTaskId:assistantThreadContext(messages)?.focus?.recordId,...extra}),{messages});

test('plan guidance uses actual imported steps, kept progress and custom titles without exposing private notes',()=>{
 const tasks=plan();tasks[0]={...tasks[0],done:true,notes:'SECRET STEP NOTE'};tasks[1]={...tasks[1],text:'Rà số liệu mình vừa sửa'};tasks[3]={...tasks[3],deletedAt:at};
 const before=JSON.stringify(tasks),snapshot=context(tasks),reply=respondAssistant('Việc nào nên làm trước?',snapshot);
 assert.deepEqual(reply.detail.progress,{label:'Bài nộp của tôi',done:1,total:3,parked:0});
 assert.equal(reply.detail.actions[0].recordId,tasks[1].id);
 assert.match(reply.detail.steps[0],/Rà số liệu mình vừa sửa/);
 assert.doesNotMatch(JSON.stringify(snapshot)+JSON.stringify(reply),/SECRET STEP NOTE/);
 assert.equal(JSON.stringify(tasks),before);
});

test('separate saved runs do not merge just because they use the same template',()=>{
 const first=plan('Kế hoạch A'),second=plan('Kế hoạch B');
 const snapshot=context([...first,...second]);
 assert.equal(snapshot.facts.filter(f=>f.sourceId==='tasks').length,2);
 assert.equal(snapshot.facts[0].task.plan.total,first.length);
 assert.equal(snapshot.facts[1].task.plan.total,second.length);
});

test('a follow-up moves to the next real step after completion instead of reusing old progress',()=>{
 const tasks=plan(),messages=dialogue('Việc nào nên làm trước?',context(tasks));
 const changed=tasks.map((t,index)=>index===0?{...t,done:true,completedAt:at+1}:t);
 const reply=continuation('Bước tiếp theo là gì?',changed,messages);
 assert.equal(reply.detail.actions[0].recordId,changed[1].id);
 assert.equal(reply.detail.progress.done,1);
 assert.match(reply.detail.steps[0],new RegExp(changed[1].text.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
 assert.equal(changed[1].done,false);
});

test('completed, parked and deleted targets are described honestly without reopening or silently choosing another task',()=>{
 const tasks=plan(),messages=dialogue('Việc nào nên làm trước?',context(tasks));
 const done=tasks.map(t=>({...t,done:true,completedAt:at+1}));
 const finished=continuation('Bước tiếp theo là gì?',done,messages);
 assert.equal(finished.detail.progress.done,tasks.length);assert.match(finished.text,/không tự thêm việc/);
 const parked=tasks.map(t=>({...t,archivedAt:at+1}));
 assert.match(continuation('Cập nhật lại',parked,messages).text,/tạm cất/);
 assert.ok(parked.every(t=>t.archivedAt));
 const deleted=tasks.map(t=>({...t,deletedAt:at+1}));
 const missing=continuation('Bước tiếp theo là gì?',deleted,messages);
 assert.match(missing.text,/Không tìm thấy/);assert.equal(missing.detail.progress,undefined);
 assert.equal(missing.detail.actions[0].recordId,undefined);
});

test('old answer buttons use that answer branch after the conversation moves to a different topic',()=>{
 const tasks=plan(),old=dialogue('Việc nào nên làm trước?',context(tasks));
 const later=[...old,{id:4,role:'user',text:'Chọn giúp tôi món ăn sáng để mua'},{id:5,role:'assistant',...respondAssistant('Chọn giúp tôi món ăn sáng để mua',context(tasks))}];
 assert.equal(assistantThreadContext(later).focus,undefined);
 const branch=assistantMessageBranch(later,3);
 assert.equal(assistantThreadContext(branch).focus.recordId,tasks[0].id);
 assert.equal(continuation('Bước tiếp theo là gì?',tasks,branch).detail.actions[0].recordId,tasks[0].id);
 const changed=tasks.map((task,index)=>index===0?{...task,done:true,completedAt:at+1}:task),before=JSON.stringify(changed);
 const refreshed=continuation('Cập nhật lại',changed,branch,{at:at+60000});
 assert.equal(refreshed.detail.progress.done,1);assert.equal(refreshed.detail.at,at+60000);
 assert.equal(refreshed.detail.actions[0].appId,'tasks');assert.equal(refreshed.detail.actions[0].recordId,tasks[1].id);
 assert.equal(JSON.stringify(changed),before);
 assert.deepEqual(assistantMessageBranch(later,999),[]);
});

test('scope opt-out and account loading prevent reuse of earlier personalised steps',()=>{
 const tasks=plan('PRIVATE PLAN NAME'),messages=dialogue('Việc nào nên làm trước?',context(tasks));
 for(const extra of [{preferences:{plans:false}},{ready:false}]){
  const reply=continuation('Bước tiếp theo là gì?',tasks,messages,extra);
  assert.doesNotMatch(JSON.stringify(reply),/PRIVATE PLAN NAME/);
  assert.equal(reply.detail.progress,undefined);
  assert.deepEqual(reply.detail.sourceIds,[]);
 }
});

test('short meal follow-ups retain breakfast context and explicit new topics replace old ones',()=>{
 const messages=dialogue('Chọn giúp tôi món ăn sáng để mua',context());
 const reply=respondAssistant('Mang đi',context(),{messages});
 assert.match(reply.text,/bánh mì|xôi/);assert.equal(reply.detail.actions[0].appId,'meal');
 const next=respondAssistant('Xem tiền và khoản chi cần chú ý',context(),{messages});
 assert.equal(next.detail.actions[0].appId,'money');assert.doesNotMatch(next.text,/bánh mì|xôi/);
 assert.equal(assistantFollowUpKind('Tôi muốn xem việc khác'),null);
 assert.equal(assistantFollowUpKind('Bước tiếp theo là gì?'),'next');
});

test('a persisted follow-up branch stays on its original topic through further replies and reload',()=>{
 const first=dialogue('Chọn giúp tôi món ăn sáng để mua',context());
 const later=[...first,{id:4,role:'user',text:'Xem tiền và khoản chi cần chú ý'},{id:5,role:'assistant',...respondAssistant('Xem tiền và khoản chi cần chú ý',context())}];
 const carry=respondAssistant('Mang đi',context(),{messages:assistantMessageBranch(later,3)});
 const branched=[...later,{id:6,role:'user',text:'Mang đi',replyTo:3},{id:7,role:'assistant',...carry}];
 const history={conversations:[{id:'chat',updatedAt:at,messages:branched}],activeId:'chat',drafts:{}};
 assert.ok(validCoachHistoryRecord(history));
 const restored=restoreCoachHistory(JSON.stringify(history)).conversations[0].messages;
 assert.equal(restored.find(message=>message.id===6).replyTo,3);
 const current=assistantThreadContext(restored);
 assert.equal(current.topic,'Chọn giúp tôi món ăn sáng để mua');assert.equal(current.choice,'carry');
 assert.match(respondAssistant('Cập nhật lại',context(),{messages:restored}).text,/bánh mì|xôi/);
 assert.match(respondAssistant('Ngồi ăn',context(),{messages:restored}).text,/hủ tiếu|phở|bún/);
 assert.equal(assistantThreadContext(restored.filter(message=>message.id!==3)),null);
 assert.equal(validCoachHistoryRecord({...history,conversations:[{...history.conversations[0],messages:[...first,{id:6,role:'user',text:'Mang đi',replyTo:7}]}]}),false);
});

test('a short response keeps essential copy and the useful action with fewer choices',()=>{
 const messages=dialogue('Chọn giúp tôi món ăn sáng để mua',context());
 const short=respondAssistant('Ngắn hơn',context(),{messages});
 assert.ok(short.detail.steps.length<messages[1].detail.steps.length);
 assert.equal(short.detail.actions[0].appId,'meal');
 const emitted=respondAssistant(messages[1].detail.followUps[0],context(),{messages});
 assert.equal(emitted.detail.actions[0].appId,'meal');assert.match(emitted.text,/bánh mì|xôi/);
});

test('unknown history needs clarification and drafts are never regenerated by a vague follow-up',()=>{
 assert.match(respondAssistant('Bước tiếp theo là gì?',context()).text,/Chưa có nội dung trước đó/);
 const old=[{id:2,role:'user',text:'SECRET OLD TEXT'},{id:3,role:'assistant',text:'Old unstructured answer'}];
 assert.equal(assistantThreadContext(old),null);
 assert.doesNotMatch(JSON.stringify(respondAssistant('Cập nhật lại',context(),{messages:old})),/SECRET OLD TEXT/);
 const draft=dialogue('Mai 8h nhắc mang hồ sơ',context());
 const answer=respondAssistant('Ngắn hơn',context(),{messages:draft});
 assert.equal(answer.quickRequest,undefined);assert.match(answer.text,/bản chuẩn bị/);
});

test('progress persists compatibly and malformed counters cannot reach the interface or API',()=>{
 const tasks=plan(),messages=dialogue('Việc nào nên làm trước?',context(tasks));
 const history=appendCoachTurn({conversations:[],activeId:null,drafts:{}},'chat',messages[0],messages[1],at);
 assert.deepEqual(restoreCoachHistory(JSON.stringify(history)).conversations[0].messages.at(-1).detail.progress,messages[1].detail.progress);
 for(const progress of [{label:'P',done:5,total:4},{label:'P',done:0,total:0},{label:'P',done:1,total:2,parked:2},{label:'P',done:NaN,total:4}])assert.throws(()=>parseAssistantResponse({text:messages[1].text,detail:{...messages[1].detail,progress}}));
 const request=createAssistantRequest('Việc nào nên làm trước?',context(tasks),[],['tasks']);
 assert.ok(request.context.facts[0].task.plan.remaining.length);
});
