import test from 'node:test';
import assert from 'node:assert/strict';
import {dayProfile,dayFocusBoost,dayRequestScope} from '../lib/day-profile.mjs';
import {dayPlan,dayReviewTasks} from '../lib/day-plan.mjs';
import {saveDayGoal,validDayGoal} from '../lib/day-goal.mjs';
import {emptyDiary,emptyFinance,emptyShopping,emptyPantry} from '../lib/everyday.ts';
import {emptyHome,emptyPacking,emptyWriting,LIFE_KEYS} from '../lib/life-tools.ts';
import {validEverydayRecord} from '../lib/everyday-records.mjs';

const now=new Date('2026-10-05T05:00:00Z'),day='2026-10-05';
const empty=()=>({diary:emptyDiary(),finance:emptyFinance(),shopping:emptyShopping(),pantry:emptyPantry(),papers:{version:1,updatedAt:0,items:[],dossiers:{}},home:emptyHome(),packing:emptyPacking(),writing:emptyWriting()});
const task=(id,patch={})=>({id,text:id,createdAt:'12:00',promoted:true,done:false,...patch});
const run=(options={})=>dayPlan({values:empty(),now,...options});
const profile=(patch={})=>({focusArea:'Ra quyết định',supportStyle:'Nhẹ và rõ',...patch});
const freeze=value=>{if(value&&typeof value==='object'){Object.freeze(value);Object.values(value).forEach(freeze);}return value;};

test('profile uses only exact, explicit choices; unknown and opt-out fields are neutral',()=>{
 for(const value of [null,{},[],{focusArea:'Lo tiền riêng tư',supportStyle:'unknown'},profile({focusArea:'Không muốn lưu',supportStyle:'Không muốn lưu'})]){
  const result=dayProfile(value);assert.equal(result.focus,null);assert.deepEqual(result.kinds,[]);assert.equal(result.style,'gentle');assert.equal(result.styleLabel,null);
 }
 const focus=dayProfile(profile({focusArea:'Chuẩn bị & soạn đồ'}));assert.deepEqual(focus.kinds,['packing','paper','dossier']);focus.kinds.length=0;assert.equal(dayProfile(profile({focusArea:'Chuẩn bị & soạn đồ'})).kinds.length,3);
});
test('all support choices retain their exact meaning and do not depend on historical consent',()=>{
 for(const [label,style] of [['Nhẹ và rõ','gentle'],['Thẳng và ngắn','brief'],['Chỉ dữ kiện','facts'],['Chỉ trả lời khi hỏi','on-request']])assert.equal(dayProfile(profile({supportStyle:label}),false).style,style);
 assert.equal(dayProfile(profile(),false).focus,null);
});
test('focus gently orders actual existing content, without fabricating work or altering source records',()=>{
 const values=empty();values.pantry.meals=[{id:'meal',title:'Bữa đã chọn',day,status:'planned',ingredients:'',note:''}];values.shopping.items=[{id:'soap',title:'Xà phòng',quantity:1,unit:'chai',price:'',need:'now',bought:false,source:''}];
 freeze(values);const before=JSON.stringify(values),base=run({values}),focused=run({values,profile:profile()});
 assert.equal(base.hero.kind,'meal');assert.equal(focused.hero.kind,'shopping');assert.equal(focused.hero.focusMatch,'Ra quyết định');assert.equal(focused.candidates.length,base.candidates.length);assert.equal(JSON.stringify(values),before);
 assert.equal(run({profile:profile()}).hero,null);
});
test('combined profile and feedback boosts never overtake a due task, payment or reminder',()=>{
 const values=empty();values.finance.balance='10000';values.finance.lines=[{id:'reserve',title:'Dành trước',kind:'reserve',amount:'20000',day:'',paid:false}];
 const feedback=[{kind:'money',choice:'helpful',at:now.getTime()}],tasks=[task('due',{dueOn:day})];
 assert.equal(run({values,tasks,feedback,profile:profile()}).hero.recordId,'due');
 values.finance.lines.push({id:'bill',title:'Khoản dự kiến',kind:'expense',amount:'1000',day,paid:false});assert.equal(run({values,tasks,feedback,profile:profile()}).hero.recordId,'bill');
 values.diary.reminders=[{id:'appointment',title:'Hẹn',day,time:'09:00',repeat:'none',active:true,ack:''}];assert.equal(run({values,tasks,feedback,profile:profile()}).hero.recordId,'appointment');
 for(const kind of ['task','payment','reminder'])assert.equal(dayFocusBoost({kind,score:90},dayProfile(profile({focusArea:'Việc đang chiếm chỗ trong đầu'}))),0);
});
test('focus still respects manual selection, hidden suggestions, data conflicts and one-plus-two limits',()=>{
 const values=empty();values.pantry.meals=[{id:'meal',title:'Bữa',day,status:'planned',ingredients:'',note:''}];const tasks=['a','b','c','future'].map(id=>task(id,id==='future'?{dueOn:'2026-10-06'}:{}));
 assert.equal(run({values,tasks,profile:profile(),selected:'task:c'}).hero.recordId,'c');assert.equal(run({values,tasks,hidden:['meal:meal'],profile:profile()}).hero.recordId,'a');
 assert.ok(!run({values,tasks,profile:profile(),conflicts:{pantry:{}}}).candidates.some(a=>a.kind==='meal'));
 for(const option of [{minutes:2,count:0},{minutes:5,count:1},{minutes:10,count:2},{energy:'low',count:0}])assert.equal(run({values,tasks,profile:profile(),...option}).supports.length,option.count);
 assert.ok(!run({values,tasks,profile:profile()}).candidates.some(a=>a.recordId==='future'));
});
test('history opt-out disables saved focus ordering and cross-app recommendations',()=>{
 const p=run({tasks:[task('mine')],profile:profile({focusArea:'Việc đang chiếm chỗ trong đầu'}),useHistory:false});assert.equal(p.hero.recordId,'mine');assert.equal(p.hero.focusMatch,undefined);assert.equal(p.profile.focus,null);
});
test('only-on-request does not even build recommendations before an explicit request',()=>{
 const values=empty();Object.defineProperty(values,'finance',{get(){throw new Error('Should not build cross-app candidates before a request');}});
 const p=run({values,tasks:[task('a'),task('done',{done:true,completedAt:now.getTime()})],profile:profile({supportStyle:'Chỉ trả lời khi hỏi'})});
 assert.equal(p.awaitingRequest,true);assert.equal(p.hero,null);assert.deepEqual(p.candidates,[]);assert.deepEqual(p.supports,[]);assert.deepEqual(p.resume,[]);assert.equal(p.completed,1);
});
test('request, retract and re-request keep source tasks intact and preserve the recommendation limits',()=>{
 const values=freeze(empty()),tasks=freeze(['a','b','c'].map(id=>task(id))),p=profile({supportStyle:'Chỉ trả lời khi hỏi'}),before=JSON.stringify({values,tasks});
 assert.equal(run({values,tasks,profile:p,requested:true,minutes:5}).supports.length,1);
 assert.equal(run({values,tasks,profile:p,requested:false}).hero,null);
 assert.equal(run({values,tasks,profile:p,requested:true,selected:'task:b'}).hero.recordId,'b');
 assert.equal(run({values,tasks,profile:p,useHistory:false}).awaitingRequest,true);assert.equal(JSON.stringify({values,tasks}),before);
});
test('request scope expires on Vietnam day, support, focus and consent changes, and contains no unrecognized profile content',()=>{
 const p=profile({supportStyle:'Chỉ trả lời khi hỏi'}),scope=dayRequestScope(day,p);
 for(const changed of [dayRequestScope('2026-10-06',p),dayRequestScope(day,profile()),dayRequestScope(day,{...p,focusArea:'Việc sinh hoạt'}),dayRequestScope(day,p,false)])assert.notEqual(changed,scope);
 assert.doesNotMatch(dayRequestScope(day,{...p,focusArea:'private unexpected free text'}),/private/);
});
test('goal edits remain drafts until save, allow clearing, and return an independent valid goal',()=>{
 const diary=freeze({...emptyDiary(),goal:{month:'2026-10',text:'Mục tiêu cũ',review:'Ghi chú'},entries:[{id:'note',day,text:'Riêng tư',mood:''}]});
 const draft={...diary.goal,text:'Mục tiêu mới'},before=JSON.stringify(diary),saved=saveDayGoal(diary.goal,draft,JSON.stringify(diary.goal));assert.equal(diary.goal.text,'Mục tiêu cũ');assert.equal(saved.text,'Mục tiêu mới');assert.notEqual(saved,draft);assert.equal(JSON.stringify(diary),before);
 assert.ok(validEverydayRecord(LIFE_KEYS.diary,{...diary,goal:saved}));assert.ok(validDayGoal(saveDayGoal(saved,emptyDiary().goal,JSON.stringify(saved))));
});
test('saving a stale goal refuses to overwrite a newer edit and rejects malformed month, content or added data',()=>{
 const initial={month:'2026-10',text:'Cũ',review:''},baseline=JSON.stringify(initial);assert.throws(()=>saveDayGoal({...initial,text:'Mới ở bản lưu'},{...initial,text:'Bản nháp'},baseline),/đã thay đổi/);
 for(const draft of [{...initial,month:'2026-13'},{...initial,month:'2026-1'},{...initial,text:'x'.repeat(301)},{...initial,review:'x'.repeat(1501)},{...initial,extra:'hidden'},[],null]){
  assert.equal(validDayGoal(draft),false);assert.throws(()=>saveDayGoal(initial,draft,baseline),/kiểm tra/);
 }
});
test('review includes only confirmed completed work in the Vietnam period, excluding notes, deleted and future timestamps',()=>{
 const at=now.getTime(),tasks=freeze([task('actual',{done:true,completedAt:at}),task('archived-done',{done:true,completedAt:at-1,archivedAt:1}),task('note',{promoted:false,done:true,completedAt:at}),task('pending',{completedAt:at}),task('deleted',{done:true,deletedAt:1,completedAt:at}),task('future',{done:true,completedAt:at+1}),task('invalid',{done:true,completedAt:Infinity}),task('unknown',{done:true}),task('old',{done:true,completedAt:Date.parse('2026-09-30T16:59:59Z')})]);
 assert.deepEqual(dayReviewTasks(tasks,'2026-10-01',now).map(t=>t.id),['actual','archived-done']);
 assert.deepEqual(dayReviewTasks(tasks,'2026-10-06',new Date('2026-10-05T17:00:00Z')),[]);
});
