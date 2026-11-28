import test from 'node:test';
import assert from 'node:assert/strict';
import {MOOD_MOMENTS,MOOD_RELATED} from '../content/mood-moments.ts';
import {MOOD_GUIDES,MOOD_TOOLS} from '../content/mood-catalog.ts';
import {moodMomentEntered,moodMomentPending,moodMomentText,searchMood} from '../lib/mood-os.mjs';
import {validEverydayRecord} from '../lib/everyday-records.mjs';

const day='2026-10-02',moment=MOOD_MOMENTS.find(m=>m.id==='afterwork');
const emptyDiary=()=>({version:1,updatedAt:0,entries:[],light:{day:'',on:false,ids:[]},reminders:[],goal:{month:'',text:'',review:''},quiet:{from:'22:00',to:'08:00'},interests:[]});

test('a moment is only entered by a real step choice or a nonblank note',()=>{
 assert.equal(moodMomentEntered(moment),false);
 assert.equal(moodMomentEntered(moment,['unknown'],'  '),false);
 assert.equal(moodMomentPending(moment,['unknown'],'  ',day,[]),false);
 assert.equal(moodMomentEntered(moment,[moment.steps[0].id]),true);
 assert.equal(moodMomentEntered(moment,[],'Một dòng tự ghi'),true);
});
test('exact saved moment content clears its guard while later edits remain protected',()=>{
 const checks=[moment.steps[0].id],note='Bản kiểm thử, không phải cảm xúc thật.';
 const saved=moodMomentText(moment,checks,note,day);
 assert.equal(moodMomentPending(moment,checks,note,day,[]),true);
 assert.equal(moodMomentPending(moment,checks,note,day,[saved]),false);
 assert.equal(moodMomentPending(moment,checks,note+' Thêm một dòng.',day,[saved]),true);
 assert.equal(moodMomentPending(moment,[...checks,moment.steps[1].id],note,day,[saved]),true);
 const other=MOOD_MOMENTS.find(m=>m.id==='overload');
 assert.equal(moodMomentPending(other,[other.steps[0].id],note,day,[saved]),true);
});
test('moment export preserves only declared tried steps once without inferring emotional improvement',()=>{
 const checks=[moment.steps[2].id,'unknown',moment.steps[0].id,moment.steps[0].id];
 const text=moodMomentText(moment,checks,'  Bản kiểm thử.  ',day);
 assert.ok(text.indexOf(moment.steps[0].title)<text.indexOf(moment.steps[2].title));
 assert.equal(text.split(moment.steps[0].title).length-1,1);
 assert.ok(!text.includes(moment.steps[1].title));
 assert.ok(!text.includes('unknown'));
 assert.match(text,/không phải đánh giá cảm xúc/);
 assert.match(text,/Điều mình muốn ghi: Bản kiểm thử\.$/);
 assert.match(moodMomentText(moment,[],'Có ghi chú',day),/chưa đánh dấu bước nào/);
});
test('every moment keeps the full allowed note and remains valid in the existing Diary',()=>{
 const note='Đ'.repeat(500);
 for(const item of MOOD_MOMENTS){
  const text=moodMomentText(item,item.steps.map(s=>s.id),note,day);
  assert.ok(text.includes(note));assert.ok(text.length<=1500,item.id);
  assert.ok(validEverydayRecord('ttl-life-diary-v1',{...emptyDiary(),entries:[{id:'moment-test-'+item.id,day,text,mood:''}]}),item.id);
 }
});
test('Vietnamese accentless search reaches moment titles, prompts and steps without breaking old searches',()=>{
 const results=searchMood('tan ca',MOOD_TOOLS,MOOD_GUIDES,MOOD_MOMENTS);
 assert.ok(results.some(r=>r.kind==='moment'&&r.id==='afterwork'));
 assert.ok(searchMood('cho an toan',[],[],MOOD_MOMENTS).some(r=>r.id==='afterwork'));
 assert.ok(searchMood('mang vao cuoc song',[],[],MOOD_MOMENTS).some(r=>r.id==='homesick'));
 assert.ok(searchMood('xa long',MOOD_TOOLS,MOOD_GUIDES).some(r=>r.kind==='tool'&&r.id==='release'));
 assert.equal(searchMood('khongcoketqua',MOOD_TOOLS,MOOD_GUIDES,MOOD_MOMENTS).length,0);
});
test('all situation and related-guide shortcuts resolve to available content',()=>{
 const guides=new Set(MOOD_GUIDES.map(g=>g.id)),tools=new Set(MOOD_TOOLS.map(t=>t.id));
 assert.equal(new Set(MOOD_MOMENTS.map(m=>m.id)).size,MOOD_MOMENTS.length);
 for(const item of MOOD_MOMENTS){
  assert.ok(tools.has(item.target),item.id);assert.ok(guides.has(item.guide),item.id);
  assert.equal(item.steps.length,3);assert.equal(new Set(item.steps.map(s=>s.id)).size,3);
 }
 for(const [view,ids] of Object.entries(MOOD_RELATED)){
  assert.ok(tools.has(view));for(const id of ids)assert.ok(guides.has(id),view+': '+id);
 }
});
