import test from 'node:test';
import assert from 'node:assert/strict';
import {coachGreeting,coachDayLabel} from '../lib/coach-greeting.mjs';
import {coachTryPrompts} from '../lib/coach-start.mjs';

test('Cò Vàng greets by the local hour', () => {
  const cases = [['04:00','Chào buổi sáng'],['06:09','Chào buổi sáng'],['11:00','Chào buổi trưa'],['13:00','Chào buổi chiều'],['17:59','Chào buổi chiều'],['18:00','Chào buổi tối'],['22:00','Khuya rồi, nghỉ sớm nhé'],['03:59','Khuya rồi, nghỉ sớm nhé']];
  for (const [time,greeting] of cases) assert.equal(coachGreeting(time),greeting,time);
  for (const time of ['', 'abc', '25:00', undefined]) assert.equal(coachGreeting(time),'Chào bạn');
});

test('Day label is written in Vietnamese', () => {
  assert.equal(coachDayLabel('2026-12-15'),'Thứ ba, 15/12');
  assert.equal(coachDayLabel('2026-12-20'),'Chủ nhật, 20/12');
  assert.equal(coachDayLabel('2026-02-30'),'');
  assert.equal(coachDayLabel(''),'');
});

test('Example questions favour tools with saved records and skip shown suggestions', () => {
  const none = coachTryPrompts({sources:[]},[]);
  assert.equal(none.length,4);
  assert.equal(new Set(none).size,4);
  const withMoney = coachTryPrompts({sources:[{id:'money',state:'ready'}]},[]);
  assert.equal(withMoney[0],'Xem tiền và khoản chi cần chú ý');
  const skipped = coachTryPrompts({sources:[]},[{id:'x',title:'Lúc này nên chọn gì?',prompt:'Lúc này nên chọn gì?',sourceIds:[]}]);
  assert.ok(!skipped.includes('Lúc này nên chọn gì?'));
  assert.equal(coachTryPrompts({sources:[]},[],2).length,2);
});

test('daypart follows the same hours as the greeting', async () => {
 const {coachDaypart}=await import('../lib/coach-greeting.mjs');
 const cases=[['04:00','morning','Chào buổi sáng'],['10:59','morning','Chào buổi sáng'],['11:00','noon','Chào buổi trưa'],['12:59','noon','Chào buổi trưa'],['13:00','afternoon','Chào buổi chiều'],['17:59','afternoon','Chào buổi chiều'],['18:00','evening','Chào buổi tối'],['21:59','evening','Chào buổi tối'],['22:00','night'],['03:59','night']];
 for(const [time,part,greeting] of cases){assert.equal(coachDaypart(time),part,time);if(greeting)assert.equal(coachGreeting(time),greeting,time);}
 for(const bad of ['', '24:00', 'abc', undefined])assert.equal(coachDaypart(bad),null);
});

test('date parts for the small calendar tile', async () => {
 const {coachDateParts}=await import('../lib/coach-greeting.mjs');
 assert.deepEqual(coachDateParts('2026-12-16'),{weekday:'Thứ tư',short:'T4',date:16,month:12,year:2026});
 assert.equal(coachDateParts('2026-12-20').short,'CN');assert.equal(coachDateParts('2026-12-21').short,'T2');
 for(const bad of ['2026-02-30','16/12/2026','',undefined])assert.equal(coachDateParts(bad),null);
});
