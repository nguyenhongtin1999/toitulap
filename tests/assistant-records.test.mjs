import test from 'node:test';
import assert from 'node:assert/strict';
import {assistantRecordQuery} from '../lib/assistant-records.mjs';
import {buildAssistantContext} from '../lib/assistant-context.mjs';
import {respondAssistant} from '../lib/assistant-engine.mjs';
import {assistantThreadContext,assistantFollowUpKind,assistantMessageBranch} from '../lib/assistant-conversation.mjs';
import {createAssistantRequest,parseAssistantResponse} from '../lib/assistant-protocol.mjs';
import {restoreCoachHistory,appendCoachTurn} from '../lib/coach-history.mjs';
import {resolveAssistantLaunch} from '../lib/assistant-navigation.mjs';
import {emptyDiary,emptyPantry,emptyFinance,emptyShopping} from '../lib/everyday.ts';
import {emptyPacking,emptyWriting,emptyHome,emptyReading} from '../lib/life-tools.ts';
import {emptyMoving} from '../lib/moving.ts';
import {emptyPapers} from '../lib/papers-os.mjs';

const at=Date.parse('2026-10-07T19:00:00+07:00');
const task=(id,text,extra={})=>({id,text,promoted:true,done:false,dueOn:'2026-11-01',...extra});
const empty=()=>({diary:emptyDiary(),pantry:emptyPantry(),finance:emptyFinance(),packing:emptyPacking(),writing:emptyWriting(),home:emptyHome(),guides:emptyReading(),shopping:emptyShopping(),moving:emptyMoving(),papers:emptyPapers()});
function snapshot(query,input={},messages=[]){
 const thread=assistantThreadContext(messages),follow=assistantFollowUpKind(query);
 return buildAssistantContext({at,ready:true,values:empty(),...input,query:follow?thread?.topic:query,focusRecord:follow?thread?.record:undefined,focusTaskId:thread?.focus?.recordId});
}
const answer=(query,input={},messages=[])=>respondAssistant(query,snapshot(query,input,messages),{messages});
const dialogue=(query,input)=>[{id:2,role:'user',text:query},{id:3,role:'assistant',...answer(query,input)}];

test('only explicit named reads activate lookup; other questions and creation keep their existing path',()=>{
 for(const query of ['Tìm việc nộp hồ sơ thực tập','Xem lại bữa bánh bao','Mở “Chìa khoá”','Tìm khoản chi tiền trọ'])assert.ok(assistantRecordQuery(query));
 for(const query of ['Thêm việc nộp hồ sơ thực tập','Cần mua sữa','Mai 8h nhắc mang hồ sơ','Soạn tin "Nộp hồ sơ"','Xem tiền và khoản chi cần chú ý','Tôi có lịch gì cần nhớ?','Xem hồ sơ và lựa chọn của tôi','Xem bữa hôm nay'])assert.equal(assistantRecordQuery(query),null,query);
 assert.match(answer('Tìm mục đã lưu').text,/Nhắn tên việc/);assert.equal(answer('Tìm mục đã lưu').quickRequest,undefined);
 assert.ok(answer('Mai 8h nhắc mang hồ sơ').quickRequest);
});

test('a named future task opens the exact step rather than a different priority or first step in its plan',()=>{
 const plan={id:'plan',templateId:'work-deadline',category:'work',name:'Báo cáo thực tập',outcome:'Bản báo cáo đã nộp',total:3};
 const tasks=[task('priority','Một việc khác',{dueOn:'2026-10-07'}),task('first','Rà tài liệu',{plan:{...plan,step:1}}),task('wanted','Nộp hồ sơ thực tập',{plan:{...plan,step:2},notes:'SECRET NOTE'}),task('last','Lưu biên nhận',{plan:{...plan,step:3}})];
 const before=JSON.stringify(tasks),result=answer('Tìm việc nộp hồ sơ thực tập',{tasks});
 assert.equal(result.detail.actions[0].recordId,'wanted');assert.match(result.detail.steps[0],/Nộp hồ sơ thực tập/);
 assert.equal(result.detail.progress.total,3);assert.doesNotMatch(JSON.stringify(result),/SECRET/);assert.equal(JSON.stringify(tasks),before);
 assert.match(result.text,/giữ nguyên trạng thái/);assert.equal(result.quickRequest,undefined);
 for(const query of ['Ngắn hơn','Cập nhật lại'])assert.equal(answer(query,{tasks},dialogue('Tìm việc nộp hồ sơ thực tập',{tasks})).detail.actions[0].recordId,'wanted');
});

test('plan-name lookup groups actual runs and preserves done, archived and deleted meanings',()=>{
 const plan={id:'plan',templateId:'work-deadline',category:'work',name:'Bài nộp tháng này',outcome:'Bản đã nộp',total:3};
 const tasks=[task('one','Rà bài',{done:true,plan:{...plan,step:1}}),task('two','Chốt bài',{plan:{...plan,step:2}}),task('three','Lưu bài',{deletedAt:at,plan:{...plan,step:3}})];
 const result=answer('Tìm kế hoạch bài nộp tháng này',{tasks});
 assert.equal(result.detail.actions[0].recordId,'two');assert.deepEqual(result.detail.progress,{label:plan.name,done:1,total:2,parked:0});
 assert.match(answer('Tìm việc rà bài',{tasks}).text,/đánh dấu xong/);
 const parked=[task('parked','Nộp hồ sơ thực tập',{archivedAt:at})];
 assert.match(answer('Tìm việc nộp hồ sơ thực tập',{tasks:parked}).text,/tạm cất/);
 assert.equal(answer('Tìm việc lưu bài',{tasks}).detail.actions[0].recordId,undefined);
});

test('duplicate meal names show dates and recorded states, with no implicit first choice',()=>{
 const values=empty();values.pantry.meals=[{id:'yesterday',title:'Bánh bao',day:'2026-10-06',slot:'sang',status:'eaten'},{id:'today',title:'Bánh bao',day:'2026-10-07',slot:'sang',status:'planned'}];
 const result=answer('Xem bữa bánh bao',{values});
 assert.equal(result.detail.choices.length,2);assert.match(result.text,/Có 2 mục/);
 assert.match(result.detail.choices[0].note,/06\/10\/2026.*đã ăn/);assert.match(result.detail.choices[1].note,/07\/10\/2026.*dự kiến/);
 assert.equal(assistantThreadContext(dialogue('Xem bữa bánh bao',{values})).record,undefined);
 const messages=dialogue('Xem bữa bánh bao',{values}),short=answer('Ngắn hơn',{values},messages);
 assert.equal(short.detail.choices.length,2);assert.equal(assistantThreadContext([...messages,{id:4,role:'user',text:'Ngắn hơn'},{id:5,role:'assistant',...short}]).record,undefined);
 for(const choice of result.detail.choices)assert.equal(resolveAssistantLaunch(choice.action,{values}).launch.meal.id,choice.action.recordId);
});

test('accent-free, Unicode and long titles match; only three relevant records enter bounded API facts',()=>{
 const tasks=[task('long','Một tên rất dài '.repeat(8)+'Nộp hồ sơ thiết kế'),...Array.from({length:7},(_,index)=>task('t'+index,'Nộp hồ sơ thực tập '+index))];
 assert.equal(answer('Tìm việc nop ho so thiet ke',{tasks}).detail.actions[0].recordId,'long');
 assert.equal(answer('Tìm việc nộp hồ sơ thiết kế'.normalize('NFD'),{tasks}).detail.actions[0].recordId,'long');
 const context=snapshot('Tìm việc nộp hồ sơ thực tập',{tasks});assert.equal(context.lookup.total,7);assert.equal(context.lookup.matches.length,3);
 assert.match(answer('Tìm việc nộp hồ sơ thực tập',{tasks}).text,/hiển thị ba mục/);
 const request=createAssistantRequest('Tìm việc nộp hồ sơ thực tập',context,[],['tasks']);
 for(const match of context.lookup.matches)assert.ok(request.context.facts.some(fact=>fact.action?.recordId===match.action.recordId));
 assert.ok(request.context.facts.length<=16);assert.equal(request.context.lookup,undefined);assert.doesNotMatch(JSON.stringify(context),/searchTitle/);
});

test('all supported sources open real records while private fields and note bodies cannot be searched',()=>{
 const values=empty();
 values.diary.reminders=[{id:'r',title:'Hẹn lấy hồ sơ',day:'2026-11-01',time:'08:30',active:false,repeat:'none',ack:''}];
 values.packing.items=[{id:'k',title:'Chìa khoá',active:true,state:'PACKED',note:'SECRET PACK NOTE'}];
 values.packing.title='Túi đi học';
 values.pantry.items=[{id:'i',title:'Trứng',used:false,quantity:'2 quả',expiry:'2026-10-09',place:'SECRET PLACE'}];
 values.papers.items=[{id:'p',title:'Sổ khám bệnh',state:'have',archived:false,expiry:'',number:'SECRET ID',note:'SECRET PAPER NOTE',place:'SECRET PLACE'}];
 values.finance.lines=[{id:'m',title:'Tiền trọ',kind:'expense',amount:'1500000',day:'2026-10-10',paid:true}];
 values.diary.entries=[{id:'e',day:'2026-10-07',text:'SECRET DIARY'}];values.writing.draft='SECRET DRAFT';
 const cases=[['Tìm lời nhắc hẹn lấy hồ sơ','r','reminderId'],['Mở món đồ chìa khoá','k','packingItemId'],['Tìm nguyên liệu trứng','i','meal'],['Xem giấy tờ sổ khám bệnh','p','paper'],['Tìm khoản chi tiền trọ','m','paymentId']];
 const before=JSON.stringify(values);
 for(const [query,id,launchKey] of cases){
  const result=answer(query,{values}),choice=result.detail.choices[0];assert.equal(choice.action.recordId,id);
  assert.equal(result.quickRequest,undefined);
  const launch=resolveAssistantLaunch(choice.action,{values}).launch;
  assert.equal(typeof launch[launchKey]==='object'?launch[launchKey].id:launch[launchKey],id);
  assert.doesNotMatch(JSON.stringify(result)+JSON.stringify(snapshot(query,{values})),/SECRET/);
 }
 assert.match(answer(cases[0][0],{values}).detail.choices[0].note,/đã tắt/);
 assert.match(answer(cases[1][0],{values}).detail.choices[0].note,/đã xếp/);
 assert.match(answer(cases[4][0],{values}).detail.choices[0].note,/đánh dấu trả/);
 assert.equal(snapshot('Mở "SECRET PAPER NOTE"',{values}).lookup.total,0);
 assert.equal(JSON.stringify(values),before);
});

test('disabled scopes, source conflicts and changing owners prevent named retrieval and old reference reuse',()=>{
 const values=empty();values.papers.items=[{id:'p',title:'PRIVATE PAPER',state:'have',archived:false}];
 for(const input of [{values,preferences:{life:false}},{values,conflicts:{papers:values.papers}},{values,ready:false}]){
  const context=snapshot('Tìm giấy tờ private paper',input),result=respondAssistant('Tìm giấy tờ private paper',context);
  assert.equal(context.lookup.total,0);assert.doesNotMatch(JSON.stringify(context.facts)+JSON.stringify(result),/PRIVATE PAPER/);assert.equal(result.quickRequest,undefined);
 }
 const messages=dialogue('Tìm giấy tờ private paper',{values});
 assert.doesNotMatch(JSON.stringify(answer('Cập nhật lại',{values,preferences:{life:false}},messages)),/PRIVATE PAPER/);
 assert.equal(snapshot('Tìm giấy tờ private paper',{values:empty()}).lookup.total,0);
 assert.doesNotMatch(JSON.stringify(createAssistantRequest('Tìm giấy tờ',snapshot('Tìm giấy tờ private paper',{values}),[],['money'])),/PRIVATE PAPER/);
});

test('follow-ups use the exact ID after rename and do not replace a removed record with an identical name',()=>{
 const values=empty();values.pantry.meals=[{id:'kept',title:'Bánh bao',day:'2026-10-07',slot:'sang',status:'planned'}];
 const first=dialogue('Xem bữa bánh bao',{values});assert.equal(assistantThreadContext(first).record.recordId,'kept');
 const renamed={...values,pantry:{...values.pantry,meals:[{...values.pantry.meals[0],title:'Xôi mặn',status:'eaten'}]}};
 const refreshed=answer('Cập nhật lại',{values:renamed},first);assert.equal(refreshed.detail.choices[0].title,'Xôi mặn');assert.match(refreshed.detail.choices[0].note,/đã ăn/);
 const removed={...values,pantry:{...values.pantry,meals:[{...values.pantry.meals[0],id:'other'}]}};
 const missing=answer('Cập nhật lại',{values:removed},first);assert.match(missing.text,/không còn/);assert.equal(missing.detail.choices,undefined);assert.equal(missing.detail.actions[0].recordId,undefined);
 const later=[...first,{id:4,role:'user',text:'Xem tiền và khoản chi cần chú ý'},{id:5,role:'assistant',...answer('Xem tiền và khoản chi cần chú ý',{values})}];
 assert.equal(answer('Cập nhật lại',{values:renamed},assistantMessageBranch(later,3)).detail.choices[0].action.recordId,'kept');
 const history=appendCoachTurn({conversations:[],activeId:null,drafts:{}},'chat',first[0],first[1],at);
 const restored=restoreCoachHistory(JSON.stringify(history)).conversations[0].messages;
 assert.equal(answer('Cập nhật lại',{values:renamed},restored).detail.choices[0].action.recordId,'kept');
 assert.doesNotThrow(()=>parseAssistantResponse(refreshed));
});
