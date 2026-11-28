import test from 'node:test';
import assert from 'node:assert/strict';
import {todayDay,todayOverview,todayReminders} from '../lib/today-view.mjs';
import {CHECKLIST_TEMPLATES} from '../content/checklist-catalog.mjs';
import {emptyChecklists,toggleChecklistItem} from '../lib/checklists.mjs';
const at=Date.parse('2026-10-05T05:00:00Z');
const task=(id,changes={})=>({id,text:id,createdAt:'12:00',promoted:true,done:false,...changes});
const reminder=(id,changes={})=>({id,title:id,day:'2026-10-05',time:'18:00',repeat:'none',active:true,ack:'',...changes});

test('Today prioritizes due reminders and real pending work, excluding notes and archived records',()=>{
 const items=[task('tomorrow',{dueOn:'2026-10-06'}),task('note',{promoted:false}),task('archived',{archivedAt:at}),task('deleted',{deletedAt:at}),task('done',{done:true,completedAt:at}),task('undated'),task('today',{dueOn:'2026-10-05'}),task('overdue',{dueOn:'2026-10-04'})];
 const s=todayOverview({items,now:at});assert.deepEqual(s.tasks.map(t=>t.id),['overdue','today','undated']);assert.equal(s.notes.length,1);assert.equal(s.completed,1);assert.equal(s.priority.id,'overdue');
 const due=todayOverview({items,now:at,reminders:[reminder('pay',{time:'09:00'}),reminder('off',{active:false})]});assert.equal(due.priority.kind,'reminder');assert.equal(due.priority.id,'pay');assert.equal(due.due.length,1);
 assert.equal(todayDay(Date.parse('2026-10-04T17:00:00Z')),'2026-10-05');
});
test('Today resumes only incomplete checklist runs from the current period',()=>{
 const t=CHECKLIST_TEMPLATES.find(t=>t.id==='leave-home');
 let state=toggleChecklistItem(emptyChecklists(),t,t.items[0].id,at,'run-one');
 let s=todayOverview({checklists:state,now:at});assert.equal(s.running.length,1);assert.equal(s.priority.id,t.id);assert.equal(s.running[0].progress.done,1);
 for(let i=1;i<t.items.length;i++)state=toggleChecklistItem(state,t,t.items[i].id,at+i,'unused');
 assert.equal(todayOverview({checklists:state,now:at+100}).running.length,0);
 state=toggleChecklistItem(state,t,t.items[0].id,at+200,'unused');assert.equal(todayOverview({checklists:state,now:at+300}).running.length,1);
 assert.equal(todayOverview({checklists:state,now:Date.parse('2026-10-05T17:00:00Z')}).running.length,0);
 assert.equal(todayOverview({checklists:{corrupt:true},now:at}).running.length,0);
});
test('schedule respects acknowledgement, recurrence and skipped month days',()=>{
 const rows=todayReminders([reminder('later'),reminder('acked',{ack:'2026-10-05'}),reminder('daily',{repeat:'daily',ack:'2026-10-05'}),reminder('month',{day:'2026-01-31',repeat:'monthly',ack:'2026-01-31'}),reminder('off',{active:false})],Date.parse('2026-02-01T05:00:00Z'));
 assert.equal(rows.find(r=>r.id==='month').occurrence,'2026-03-31');assert.equal(rows.find(r=>r.id==='month').due,false);assert.ok(!rows.some(r=>r.id==='off'));
 const current=todayReminders([reminder('later'),reminder('acked',{ack:'2026-10-05'}),reminder('daily',{repeat:'daily',ack:'2026-10-05'})],at);
 assert.equal(current.find(r=>r.id==='daily').occurrence,'2026-10-06');assert.equal(current.find(r=>r.id==='later').occurrence,'2026-10-05');assert.ok(!current.some(r=>r.id==='acked'));assert.equal(new Set(current.map(r=>r.id)).size,current.length);
});
