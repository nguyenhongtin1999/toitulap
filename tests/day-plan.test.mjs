import test from 'node:test';
import assert from 'node:assert/strict';
import {dayBudget,dayPlan} from '../lib/day-plan.mjs';
import {actionCandidates,nextActions} from '../lib/quick-start.mjs';
import {commitDayTask} from '../lib/day-task-action.ts';
import {undoTaskAction} from '../lib/task-board.ts';
import {emptyDiary,emptyFinance,emptyShopping} from '../lib/everyday.ts';
import {emptyHome,emptyPacking,emptyWriting} from '../lib/life-tools.ts';
import {CHECKLIST_TEMPLATES} from '../content/checklist-catalog.mjs';
import {emptyChecklists,toggleChecklistItem,answerChecklistItem} from '../lib/checklists.mjs';

const now=new Date('2026-10-05T05:00:00Z');
const empty=()=>({diary:emptyDiary(),finance:emptyFinance(),shopping:emptyShopping(),home:emptyHome(),packing:emptyPacking(),writing:emptyWriting()});
const task=(id,changes={})=>({id,text:id,createdAt:'12:00',promoted:true,done:false,...changes});
const run=(options={})=>dayPlan({values:empty(),now,...options});
const freeze=value=>{if(value&&typeof value==='object'){Object.freeze(value);Object.values(value).forEach(freeze);}return value;};

test('time choices are explicit, not parsed from unknown or 15+ minute preferences',()=>{
 for(const value of [2,'2 phút','5 phút',10,' 10 phút '])assert.ok(dayBudget(value));
 for(const value of ['15+ phút','Không muốn lưu','2 giờ','2.5',[],{},null,NaN])assert.equal(dayBudget(value),null);
});
test('cold start has no invented tasks, habits or progress',()=>{
 const p=run();assert.equal(p.hero,null);assert.deepEqual(p.supports,[]);assert.deepEqual(p.resume,[]);assert.equal(p.completed,0);
});
test('low energy and two minutes show one step, five minutes two, ten at most three',()=>{
 const tasks=['a','b','c','d','e'].map(id=>task(id));
 for(const options of [{energy:'low',minutes:10},{minutes:2,energy:'high'}]){const p=run({tasks,...options});assert.equal(p.limit,1);assert.equal(p.supports.length,0);assert.equal(p.hero.recordId,'a');}
 assert.equal(run({tasks,minutes:5}).supports.length,1);
 assert.equal(run({tasks,minutes:10,energy:'high'}).supports.length,2);
 assert.equal(run({tasks,minutes:null,energy:null}).supports.length,2);
 // A time budget never becomes a fabricated duration on a saved task.
 assert.equal('duration' in run({tasks,minutes:2}).hero,false);assert.equal('minutes' in tasks[0],false);
});
test('only actionable promoted tasks are selected; due tasks precede undated tasks',()=>{
 const tasks=[task('note',{promoted:false}),task('future',{dueOn:'2026-10-06'}),task('archived',{archivedAt:1}),task('deleted',{deletedAt:1}),task('done',{done:true,completedAt:now.getTime()}),task('plain'),task('due',{dueOn:'2026-10-05'}),task('old',{dueOn:'2026-10-04'})];
 const p=run({tasks});assert.deepEqual(p.candidates.map(a=>a.recordId),['old','due','plain']);assert.equal(p.completed,1);
});
test('selection, rotation and hiding change the view, never mutate or delete source work',()=>{
 const tasks=freeze(['a','b','c','d'].map(id=>task(id))),values=freeze(empty()),before=JSON.stringify({values,tasks});
 assert.equal(run({values,tasks,selected:'task:c'}).hero.recordId,'c');
 assert.equal(run({values,tasks,rotation:3}).hero.recordId,'d');
 assert.equal(run({values,tasks,rotation:4}).hero.recordId,'a');
 const hidden=run({values,tasks,hidden:['task:a'],selected:'task:a'});assert.equal(hidden.hero.recordId,'b');assert.equal(hidden.hiddenCount,1);
 const all=run({values,tasks,hidden:tasks.map(t=>`task:${t.id}`)});assert.equal(all.hero,null);assert.equal(all.hiddenCount,4);
 assert.equal(JSON.stringify({values,tasks}),before);
});
test('legacy day-light selections survive, apply only that day and never remove other tasks',()=>{
 const values=empty(),tasks=['a','b','c'].map(id=>task(id));values.diary.light={on:true,day:'2026-10-05',ids:['b','c','missing']};
 const p=run({values,tasks});assert.equal(p.limit,2);assert.deepEqual(p.candidates.map(a=>a.recordId),['b','c']);
 assert.equal(run({values,tasks,energy:'low'}).supports.length,0);
 assert.equal(run({values,tasks,now:new Date('2026-10-05T17:00:00Z')}).candidates.length,3);
 values.diary.light.ids=[];assert.equal(run({values,tasks}).hero,null);assert.equal(tasks.length,3);
});
test('due reminders respect quiet hours, acknowledgements and unresolved data conflicts',()=>{
 const values=empty();values.diary.reminders=[{id:'r',title:'Lịch hẹn',day:'2026-10-05',time:'09:00',repeat:'none',active:true,ack:''}];
 assert.equal(run({values}).hero.kind,'reminder');
 assert.equal(run({values,now:new Date('2026-10-05T16:00:00Z')}).hero,null);
 assert.equal(run({values,conflicts:{diary:values.diary}}).hero,null);
 values.diary.reminders[0].ack='2026-10-05';assert.equal(run({values}).hero,null);
});
test('resume uses real current incomplete checklists once and excludes completed or old periods',()=>{
 const template=CHECKLIST_TEMPLATES.find(t=>t.id==='leave-home');
 let checklists=toggleChecklistItem(emptyChecklists(),template,template.items[0].id,now.getTime(),'run-one');
 let p=run({checklists});assert.equal(p.hero.recordId,template.id);assert.equal(p.hero.progress.done,1);assert.equal(p.hero.nextItem,template.items[1].label);assert.equal(p.resume.length,0);
 p=run({checklists,tasks:['a','b','c'].map(id=>task(id,{dueOn:'2026-10-05'}))});assert.equal(p.resume[0].recordId,template.id);assert.ok(!p.supports.some(a=>a.id===p.resume[0].id));
 assert.equal(run({checklists,now:new Date('2026-10-05T17:00:00Z')}).hero,null);
 for(const item of template.items.slice(1))checklists=toggleChecklistItem(checklists,template,item.id,now.getTime()+1,'unused');
 assert.equal(run({checklists}).hero,null);assert.equal(run({checklists:{corrupt:true}}).hero,null);
});
test('surveys resume only actual answered partial runs without inventing an answer or health score',()=>{
 const template=CHECKLIST_TEMPLATES.find(t=>t.kind==='survey');
 const checklists=answerChecklistItem(emptyChecklists(),template,template.items[0].id,'skip',now.getTime(),'survey-one'),before=JSON.stringify(checklists);
 const p=run({checklists});assert.equal(p.hero.source,'Khảo sát');assert.equal(p.hero.progress.done,1);assert.equal(p.hero.nextItem,template.items[1].label);assert.equal(JSON.stringify(checklists),before);assert.equal('healthScore' in p,false);
});
test('history opt-out and group conflicts exclude cross-app recommendations but keep explicit current tasks',()=>{
 const values=empty();values.writing={...values.writing,updatedAt:1,draft:'Nội dung riêng'};
 assert.ok(run({values}).candidates.some(a=>a.kind==='writing'));
 assert.ok(!run({values,useHistory:false,tasks:[task('mine')]}).candidates.some(a=>a.kind==='writing'));
 assert.equal(run({values,useHistory:false,tasks:[task('mine')]}).hero.recordId,'mine');
 assert.equal(run({values,conflicts:{writing:values.writing}}).hero,null);
});
test('expanded candidate pool preserves the existing SmartStart shortlist behavior',()=>{
 const values=empty(),tasks=['a','b','c','d'].map(id=>task(id));values.writing={...values.writing,updatedAt:1,draft:'Nháp'};
 assert.equal(actionCandidates(values,tasks,now,{},true).filter(a=>a.kind==='task').length,4);
 assert.equal(nextActions(values,tasks,now).filter(a=>a.kind==='task').length,1);
 assert.ok(nextActions(values,tasks,now).some(a=>a.kind==='writing'));
});
test('completing and rescheduling update the same task id, preserve other work and support safe undo',()=>{
 const before=[task('a',{notes:'Kết quả của tôi',source:'Nhà'}),task('b')];let saved;
 const undo=commitDayTask(before,{type:'complete',id:'a',at:now.getTime()},next=>{saved=next;return true;});
 assert.equal(saved.length,2);assert.equal(saved[0].id,'a');assert.equal(saved[0].completedAt,now.getTime());assert.equal(saved[0].notes,before[0].notes);assert.deepEqual(saved[1],before[1]);assert.equal(before[0].done,false);
 assert.deepEqual(undoTaskAction(saved,undo),before);
 commitDayTask(before,{type:'schedule',id:'a',dueOn:'2026-10-06'},next=>{saved=next;return true;});assert.equal(saved[0].id,'a');assert.equal(saved[0].dueOn,'2026-10-06');assert.equal(saved[0].done,false);assert.equal(run({tasks:saved}).candidates.length,1);
});
test('save failure, stale records and invalid schedule cannot falsely report success',()=>{
 const tasks=[task('a')],before=JSON.stringify(tasks);assert.throws(()=>commitDayTask(tasks,{type:'complete',id:'a'},()=>false),/Chưa lưu được/);assert.equal(JSON.stringify(tasks),before);
 for(const changes of [{done:true},{deletedAt:1},{archivedAt:1},{promoted:false}])assert.throws(()=>commitDayTask([task('a',changes)],{type:'complete',id:'a'},()=>{throw new Error('must not save');}),/đã thay đổi/);
 assert.throws(()=>commitDayTask([],{type:'schedule',id:'missing',dueOn:'2026-10-06'},()=>true),/đã thay đổi/);
 assert.throws(()=>commitDayTask(tasks,{type:'schedule',id:'a',dueOn:'2026-02-31'},()=>true),/chưa hợp lệ/);
 let saved;const undo=commitDayTask(tasks,{type:'complete',id:'a'},next=>{saved=next;return true;});assert.throws(()=>undoTaskAction(saved.map(t=>({...t,text:'Changed elsewhere'})),undo),/đã thay đổi/);
});
test('adding a task is explicit and promoted, while notes never become tasks just by viewing Today',()=>{
 const notes=[task('note',{promoted:false})];let saved;
 assert.equal(run({tasks:notes}).hero,null);
 commitDayTask(notes,{type:'save',item:task('new',{text:'Điều tôi chọn'})},next=>{saved=next;return true;});assert.equal(saved.length,2);assert.equal(saved[0].promoted,true);assert.equal(saved[1].promoted,false);
 assert.equal(run({tasks:saved}).hero.recordId,'new');
});
