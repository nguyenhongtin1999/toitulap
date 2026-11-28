import test from 'node:test';
import assert from 'node:assert/strict';
import {todayTasks,monthCells,shiftMonth,remindersOnDay} from '../lib/workspace-view.mjs';

test('Today prioritizes due tasks without pulling future or archived records into the shortlist',()=>{
 const base={promoted:true,done:false};
 const items=[{...base,id:'no-day'},{...base,id:'future',dueOn:'2026-10-01'},{...base,id:'today',dueOn:'2026-09-29'},{...base,id:'old',dueOn:'2026-09-28'},{...base,id:'archived',archivedAt:1},{...base,id:'deleted',deletedAt:1},{...base,id:'note',promoted:false},{...base,id:'done',done:true}];
 assert.deepEqual(todayTasks(items,'2026-09-29').map(i=>i.id),['old','today','no-day']);
 assert.equal(items[0].id,'no-day');
});
test('Calendar has complete Monday-first weeks through leap years and month boundaries',()=>{
 const feb=monthCells('2024-02');
 assert.equal(feb[0].day,'2024-01-29');
 assert.equal(feb.filter(c=>c.inMonth).length,29);
 assert.equal(feb.length%7,0);
 assert.equal(monthCells('2026-03').filter(c=>c.inMonth).length,31);
 assert.equal(shiftMonth('2026-12',1),'2027-01');
 assert.equal(shiftMonth('2026-01',-1),'2025-12');
});
test('Calendar marks actual repeat occurrences, skips unavailable monthly dates and respects disabled reminders',()=>{
 const base={active:true,time:'18:00',title:'Mốc',ack:''};
 const reminders=[{...base,id:'one',day:'2026-09-29',repeat:'none'},{...base,id:'weekly',day:'2026-09-22',repeat:'weekly',time:'08:00'},{...base,id:'daily',day:'2026-09-01',repeat:'daily',time:'09:00'},{...base,id:'disabled',day:'2026-09-29',repeat:'none',active:false},{...base,id:'monthly',day:'2026-08-31',repeat:'monthly'}];
 assert.deepEqual(remindersOnDay(reminders,'2026-09-29').map(r=>r.id),['weekly','daily','one']);
 assert.ok(!remindersOnDay(reminders,'2026-09-30').some(r=>r.id==='monthly'));
 assert.ok(remindersOnDay(reminders,'2026-10-31').some(r=>r.id==='monthly'));
});
