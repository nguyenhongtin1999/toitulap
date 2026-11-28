import test from 'node:test';
import assert from 'node:assert/strict';
import {applyTaskAction,undoTaskAction,isActionable} from '../lib/task-board.ts';
import {validTaskRecord} from '../lib/task-records.mjs';
import {normalizeRecords} from '../lib/account-data.mjs';
import {todayTasks} from '../lib/workspace-view.mjs';
import {todayOverview} from '../lib/today-view.mjs';
import {dayPlan} from '../lib/day-plan.mjs';
import {dayProjectProgress,dayProjectPaths} from '../lib/day-preferences.mjs';
import {commitDayTask} from '../lib/day-task-action.ts';
import {emptyHome,emptyPacking,emptyWriting} from '../lib/life-tools.ts';
import {emptyDiary,emptyFinance,emptyShopping} from '../lib/everyday.ts';
import {buildAssistantContext} from '../lib/assistant-context.mjs';
import {respondAssistant} from '../lib/assistant-engine.mjs';
import {createAssistantRequest} from '../lib/assistant-protocol.mjs';
import {assistantThreadContext} from '../lib/assistant-conversation.mjs';

const at=Date.parse('2026-10-18T03:00:00Z'),day='2026-10-18',now=new Date(at);
const values=()=>({diary:emptyDiary(),finance:emptyFinance(),shopping:emptyShopping(),home:emptyHome(),packing:emptyPacking(),writing:emptyWriting()});
const task=(id,stage='doing',extra={})=>({id,text:'Việc '+id,createdAt:'10:00',promoted:true,done:false,dueOn:day,hub:{stage,app:'health',waitingFor:stage==='waiting'?'SECRET WAITING CONTACT':'',updatedAt:at},...extra});
const context=(tasks,extra={})=>buildAssistantContext({at,ready:true,tasks,...extra});
const dialogue=(tasks)=>[{id:2,role:'user',text:'Việc nào nên làm trước?'},{id:3,role:'assistant',...respondAssistant('Việc nào nên làm trước?',context(tasks))}];

test('automatic shortlists share stage rules without dropping deferred work from saved counts',()=>{
 const items=[task('waiting','waiting',{dueOn:'2026-10-01'}),task('idea','intention'),task('ready'),task('legacy','doing',{hub:undefined})],before=JSON.stringify(items);
 for(const selected of [todayTasks(items,day),todayOverview({items,now:at}).tasks])assert.deepEqual(selected.map(t=>t.id),['ready','legacy']);
 assert.deepEqual(dayPlan({values:values(),tasks:items,now}).candidates.filter(a=>a.kind==='task').map(a=>a.recordId),['ready','legacy']);
 for(const item of items)assert.equal(isActionable(item,day),['ready','legacy'].includes(item.id));
 const c=context(items);assert.equal(c.counts.pending,4);assert.equal(c.counts.waiting,1);assert.equal(c.counts.intentions,1);assert.equal(c.counts.todayTasks,2);assert.equal(c.counts.actionable,2);assert.deepEqual(c.facts.filter(f=>f.task).map(f=>f.action.recordId),['ready','legacy']);assert.doesNotMatch(JSON.stringify(c),/SECRET WAITING/);assert.equal(JSON.stringify(items),before);
});
test('starting and undo preserve identity, date, source, notes and the exact waiting snapshot',()=>{
 const original=task('held','waiting',{notes:'Giữ ghi chú này',dueOn:'2026-10-20'}),started=applyTaskAction([original],{type:'start',id:original.id,app:'money',at:at+1});
 assert.equal(started.items[0].id,original.id);assert.equal(started.items[0].hub.stage,'doing');assert.equal(started.items[0].hub.app,'health','existing source wins over a navigation hint');assert.equal(started.items[0].hub.waitingFor,'');assert.equal(started.items[0].notes,original.notes);assert.equal(started.items[0].dueOn,original.dueOn);assert.equal(started.items[0].done,false);assert.equal(validTaskRecord(started.items[0]),true);
 assert.deepEqual(todayTasks(started.items,day),[],'starting does not move a future date to today');assert.deepEqual(undoTaskAction(started.items,started.undo),[original]);
 const key='ttl-os-quick-captures';assert.deepEqual(JSON.parse(normalizeRecords({[key]:JSON.stringify(started.items)},true)[key]),started.items);
 assert.equal(applyTaskAction(started.items,{type:'start',id:original.id,at:at+2}).undo,null,'a second start does not reset progress or timestamps');
});
test('a captured intention enters automatic choices only after the user starts it',()=>{
 const original=task('idea','intention',{promoted:false,kind:'idea',hub:undefined});assert.deepEqual(todayTasks([original],day),[]);
 const result=applyTaskAction([original],{type:'start',id:original.id,app:'clothing',at});assert.equal(result.items[0].promoted,true);assert.equal(result.items[0].hub.app,'clothing');assert.equal(result.items[0].hub.stage,'doing');assert.equal(todayTasks(result.items,day)[0].id,original.id);assert.deepEqual(undoTaskAction(result.items,result.undo),[original]);
});
test('starting cannot implicitly restore, unpark, reopen or erase a later edit',()=>{
 for(const change of [{done:true},{archivedAt:at},{deletedAt:at}])assert.throws(()=>applyTaskAction([task('held','waiting',change)],{type:'start',id:'held',at}),/Mở lại|khôi phục/);
 const initial=[task('held','waiting')],started=applyTaskAction(initial,{type:'start',id:'held',at});assert.throws(()=>undoTaskAction([{...started.items[0],text:'Sửa sau khi bắt đầu'}],started.undo),/đã thay đổi/);assert.throws(()=>applyTaskAction(initial,{type:'start',id:'held',at:-1}));assert.deepEqual(applyTaskAction(initial,{type:'start',id:'missing',at}).items,initial);
});
test('a stale Today action cannot complete or reschedule work that was moved back to waiting/intention',()=>{
 for(const stage of ['waiting','intention'])for(const action of [{type:'complete',id:'stale',at},{type:'schedule',id:'stale',dueOn:'2026-10-20'}]){
  const items=[task('stale',stage)],before=JSON.stringify(items);let writes=0;assert.throws(()=>commitDayTask(items,action,()=>{writes++;return true;}),/đã thay đổi/);assert.equal(writes,0);assert.equal(JSON.stringify(items),before);
 }
});
test('project progress remains truthful while a deferred first step is not boosted as a next action',()=>{
 const project={id:'project',title:'Dự án nhỏ',outcome:'Bản đã giữ',dueOn:'',status:'active',taskIds:['first','last'],updatedAt:at};
 for(const stage of ['waiting','intention']){const tasks=[task('first',stage),task('last','doing',{done:true})],progress=dayProjectProgress(project,tasks,day);assert.equal(progress.done,1);assert.equal(progress.total,2);assert.equal(progress.next.id,'first');assert.equal(progress.canSuggest,false);assert.equal(dayProjectPaths([project],tasks,day).size,0);const started=applyTaskAction(tasks,{type:'start',id:'first',at});assert.equal(dayProjectProgress(project,started.items,day).canSuggest,true);}
});
test('named lookup describes waiting and intentions and opens the exact record without sharing waiting details',()=>{
 for(const stage of ['waiting','intention']){
  const tasks=[task('named',stage,{text:'Chuẩn bị hồ sơ riêng'})],before=JSON.stringify(tasks),c=context(tasks,{query:'Tìm việc chuẩn bị hồ sơ riêng'}),reply=respondAssistant('Tìm việc chuẩn bị hồ sơ riêng',c);
  assert.equal(c.lookup.matches[0].task.state,stage);assert.equal(reply.detail.actions[0].recordId,'named');assert.match(reply.text,stage==='waiting'?/Đang chờ/:/dự định/);assert.match(reply.text,/giữ nguyên/);assert.equal(reply.quickRequest,undefined);
  const request=createAssistantRequest('Tìm việc chuẩn bị hồ sơ riêng',c,[],['tasks']);assert.ok(request.context.facts.some(f=>f.task?.state===stage));assert.doesNotMatch(JSON.stringify(c)+JSON.stringify(reply)+JSON.stringify(request),/SECRET WAITING CONTACT/);assert.equal(JSON.stringify(tasks),before);
 }
});
test('follow-ups read the current deferred state and never switch to another task as if it were the same one',()=>{
 const tasks=[task('original'),task('other')],messages=dialogue(tasks),focusTaskId=assistantThreadContext(messages).focus.recordId;
 assert.equal(focusTaskId,'original');
 for(const stage of ['waiting','intention']){const current=tasks.map(t=>t.id===focusTaskId?{...t,hub:{...t.hub,stage}}:t),reply=respondAssistant('Bước tiếp theo là gì?',context(current,{focusTaskId}),{messages});assert.equal(reply.detail.actions[0].recordId,focusTaskId);assert.match(reply.text,stage==='waiting'?/Đang chờ/:/dự định/);assert.equal(current[0].hub.stage,stage);}
});
test('plan guidance offers only started steps and does not mistake deferred leftovers for completion',()=>{
 const meta={id:'plan',templateId:'saved',category:'work',name:'Kế hoạch có bước chờ',outcome:'Bản đã gửi',total:4};
 const tasks=[task('done','doing',{done:true,plan:{...meta,step:1}}),task('waiting','waiting',{plan:{...meta,step:2}}),task('idea','intention',{plan:{...meta,step:3}}),task('ready','doing',{plan:{...meta,step:4}})],messages=dialogue(tasks),reply=messages[1];
 assert.equal(reply.detail.actions[0].recordId,'ready');assert.equal(reply.detail.progress.done,1);assert.equal(reply.detail.progress.total,4);const c=context(tasks);assert.deepEqual(c.facts[0].task.plan.remaining.map(r=>r.id),['ready']);assert.equal(c.facts[0].task.plan.waiting,1);assert.equal(c.facts[0].task.plan.intentions,1);
 const finished=tasks.map(t=>t.id==='ready'?{...t,done:true,completedAt:at}:t),after=respondAssistant('Bước tiếp theo là gì?',context(finished,{focusTaskId:'ready'}),{messages});assert.match(after.text,/1 bước đang chờ.*1 bước dự định/);assert.equal(after.detail.progress.done,2);assert.doesNotMatch(after.text,/đã đánh dấu xong các bước còn giữ|các bước chưa xong còn lại đang tạm cất/);assert.equal(after.detail.actions[0].recordId,undefined);
});
test('an account with only deferred work is not told to do it immediately or marked all done',()=>{
 const tasks=[task('waiting','waiting'),task('idea','intention')],reply=respondAssistant('Việc nào nên làm trước?',context(tasks));assert.match(reply.text,/đang chờ.*dự định chưa bắt đầu/);assert.equal(reply.detail.actions[0].appId,'tasks');assert.equal(reply.detail.actions[0].recordId,undefined);assert.equal(tasks.every(t=>!t.done),true);
 for(const patch of [{ready:false},{preferences:{plans:false}}]){const c=context(tasks,patch);assert.equal(c.facts.some(f=>f.task),false);assert.doesNotMatch(respondAssistant('Việc nào nên làm trước?',c).text,/SECRET WAITING CONTACT/);}
});
