import {MINI_APP_DIRECTORY} from '../content/mini-app-directory.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {emptyDiary,emptyFinance,emptyPantry,emptyShopping} from '../lib/everyday.ts';
import {emptyPacking,emptyWriting,emptyHome,emptyReading} from '../lib/life-tools.ts';
import {emptyMoving} from '../lib/moving.ts';
import {emptyPapers} from '../lib/papers-os.mjs';
import {emptyChecklists} from '../lib/checklists.mjs';
import {emptyDayRhythm,recordRhythmAnswer} from '../lib/day-rhythm.mjs';
import {ASSISTANT_APPS,ASSISTANT_MODES,assistantPreferences} from '../lib/assistant-catalog.mjs';
import {buildAssistantContext,assistantSuggestions} from '../lib/assistant-context.mjs';
import {respondAssistant,assistantIntent} from '../lib/assistant-engine.mjs';
import {parseAssistantResponse,validAssistantAction,createAssistantRequest} from '../lib/assistant-protocol.mjs';
import {resolveAssistantLaunch} from '../lib/assistant-navigation.mjs';
import {appendCoachTurn,restoreCoachHistory,validCoachHistoryRecord} from '../lib/coach-history.mjs';
import {normalizeRecords} from '../lib/account-data.mjs';

const at=Date.parse('2026-10-07T12:00:00+07:00'),day='2026-10-07';
const empty=()=>({diary:emptyDiary(),finance:emptyFinance(),pantry:emptyPantry(),shopping:emptyShopping(),packing:emptyPacking(),writing:emptyWriting(),home:emptyHome(),guides:emptyReading(),moving:emptyMoving(),papers:emptyPapers()});
const task=(id,text,dueOn)=>({id,text,dueOn,promoted:true,done:false,createdAt:'2026-10-01T00:00:00Z'});
const snapshot=(input={})=>buildAssistantContext({at,ready:true,values:empty(),tasks:[],checklists:emptyChecklists(),...input});

test('every live mini-app and both home pages have a real allowlisted assistant destination',()=>{
 const ids=MINI_APP_DIRECTORY.map(app=>app.id);
 assert.ok(ids.length>=26);
 for(const id of ids)assert.ok(ASSISTANT_APPS.some(app=>app.action.appId===id||id==='checklist'&&app.action.destination===id),'Missing app '+id);
 for(const id of ['checklist','utilities','music','library','settings','notifications'])assert.ok(ASSISTANT_APPS.some(app=>app.id===id));
 for(const app of ASSISTANT_APPS)assert.equal(validAssistantAction(app.action),true,app.id);
});

test('empty data, paused scopes and unopened owner never become invented activity',()=>{
 const context=snapshot();
 assert.equal(context.counts.activities,0);
 assert.equal(context.counts.eatenMeals,0);
 const reply=respondAssistant('Hôm nay tôi đã làm gì?',context);
 assert.match(reply.text,/Chưa có hoạt động/);
 assert.deepEqual(reply.detail.steps,[]);
 const opening=buildAssistantContext({at,ready:false,values:empty(),tasks:[task('old-owner','NOT MY DATA',day)]});
 assert.equal(opening.facts.length,0);assert.equal(opening.alerts.length,0);assert.ok(opening.sources.every(s=>s.state==='loading'));
 assert.doesNotMatch(JSON.stringify(opening),/NOT MY DATA/);
});

test('task selection uses dates the user entered and excludes notes, deleted, archived and done',()=>{
 const tasks=[task('later','Để tuần sau','2026-10-10'),task('today','Nộp bài',day),task('old','Trả sách','2026-10-06'),{...task('deleted','Đã xóa',day),deletedAt:at},{...task('archive','Cất lại',day),archivedAt:at},{...task('note','Ý tưởng',day),promoted:false},{...task('done','Đã xong',day),done:true}];
 const context=snapshot({tasks}),reply=respondAssistant('Việc nào nên làm trước?',context);
 assert.equal(context.counts.pending,3);
 assert.equal(reply.detail.actions[0].recordId,'old');
 assert.doesNotMatch(reply.detail.steps.join(' '),/Đã xóa|Cất lại|Ý tưởng|Để tuần sau/);
 assert.match(reply.text,/mốc bạn đã đặt/);
});

test('sensitive raw data is excluded from context and the future provider request',()=>{
 const values=empty();
 values.diary.entries=[{id:'private',day,text:'SECRET DIARY TEXT',mood:'Ổn'}];
 values.writing.draft='SECRET MESSAGE DRAFT';values.writing.updatedAt=at;
 values.papers.items=[{id:'paper',title:'Hồ sơ',archived:false,number:'SECRET ID NUMBER',note:'SECRET PAPER NOTE'}];values.papers.updatedAt=at;
 const community={checkedAt:at,friends:{active:2,new_posts:3,total:4,people:[{display_name:'SECRET FRIEND NAME'}]},groups:[],community:{recent:[{body:'SECRET POST BODY'}]}};
 const context=snapshot({values,community,communityFresh:true});
 const request=createAssistantRequest('Xem thông tin trong app',context,[],['money','message','journal','documents','explore']);
 assert.doesNotMatch(JSON.stringify(context)+JSON.stringify(request),/SECRET/);
 assert.equal(context.sources.find(s=>s.id==='message').state,'ready');
 assert.match(context.facts.find(f=>f.id==='friends').text,/2 bạn/);
 assert.equal(request.permissions.externalActions,false);
 assert.equal(request.permissions.externalAiConsentRequired,true);
});

test('source opt-out is respected by facts, activity totals, prompts and provider serialization',()=>{
 const values=empty();values.diary.rhythm=recordRhythmAnswer(emptyDayRhythm(),'breakfast','eaten',at,null,undefined);
 values.pantry.meals=[{id:'meal',day,title:'PRIVATE MEAL',status:'eaten'}];
 const tasks=[{...task('task','PRIVATE TASK',day),done:true,completedAt:at}];
 const context=snapshot({values,tasks,preferences:{plans:false,life:false,wellbeing:true,community:false}});
 assert.equal(context.counts.activities,1,'Only the allowed self-report remains');
 assert.doesNotMatch(JSON.stringify(context),/PRIVATE MEAL|PRIVATE TASK/);
 assert.equal(context.sources.find(s=>s.id==='checklist').state,'disabled');
 assert.match(respondAssistant('Việc nào nên làm trước?',context).text,/tắt dữ liệu/);
 assert.doesNotMatch(JSON.stringify(createAssistantRequest('Xem ngày này',context)),/PRIVATE/);
});

test('turning off history still allows current tasks but excludes activity-based personalization',()=>{
 const values=empty();values.diary.rhythm=recordRhythmAnswer(emptyDayRhythm(),'breakfast','eaten',at,null,undefined);
 const context=snapshot({values,tasks:[task('t','Nộp bài',day)],historyEnabled:false});
 assert.ok(context.facts.some(f=>f.id==='task:t'));assert.ok(!context.facts.some(f=>f.id.startsWith('activity:')||f.id.startsWith('answer:')));
 assert.match(respondAssistant('Hôm nay tôi đã làm gì?',context).text,/tắt sử dụng lịch sử/);
});

test('scopes sharing one store remain independent for self reports, water and current preferences',()=>{
 const values=empty();values.diary.rhythm=recordRhythmAnswer(emptyDayRhythm(),'breakfast','eaten',at,null,undefined);
 values.pantry.os={water:[{id:'water',day,ml:250}]};
 const context=snapshot({values,preferences:{plans:false,life:false,wellbeing:true,community:false},profile:{supportStyle:'Nhẹ và rõ'}});
 assert.ok(context.facts.some(f=>f.id==='answer:breakfast'));
 assert.ok(context.facts.some(f=>f.id==='water'));
 assert.equal(context.sources.find(s=>s.id==='calendar').state,'disabled');
 assert.equal(context.sources.find(s=>s.id==='meal').state,'disabled');
 const noHistory=snapshot({historyEnabled:false,profile:{supportStyle:'Nhẹ và rõ'}});
 assert.ok(noHistory.facts.some(f=>f.id==='support-style'));
});

test('a later opt-out also removes older answers based on that source from future provider conversation',()=>{
 const values=empty();values.finance={...values.finance,balance:'1000000',updatedAt:at};
 const previous={id:3,role:'assistant',...respondAssistant('Xem tiền và khoản chi cần chú ý',snapshot({values}))};
 const context=snapshot({values,preferences:{plans:true,life:false,wellbeing:true,community:false}});
 const request=createAssistantRequest('Nhìn lại ngày này',context,[{id:2,role:'user',text:'Xem tiền'},previous,{id:4,role:'assistant',text:'LEGACY UNKNOWN SOURCE'}]);
 assert.deepEqual(request.conversation,[{role:'user',text:'Xem tiền'}]);
 assert.doesNotMatch(JSON.stringify(request),/1\.000\.000|LEGACY UNKNOWN SOURCE/);
});

test('conflicting tool copies are not used as reliable facts',()=>{
 const values=empty();values.finance={...values.finance,balance:'1000000',updatedAt:at};
 const context=snapshot({values,conflicts:{finance:values.finance}});
 assert.equal(context.sources.find(s=>s.id==='money').state,'conflict');
 assert.ok(!context.facts.some(f=>f.sourceId==='money'));
 assert.match(respondAssistant('Xem tiền và khoản chi cần chú ý',context).text,/hai bản/);
});

test('unknown money and a stale community result stay explicitly unknown',()=>{
 const values=empty();values.finance={...values.finance,balance:'1000000',lines:[{id:'r',title:'Tiền phòng',amount:'',kind:'reserve',paid:false,day:''}],updatedAt:at};
 const context=snapshot({values,community:{checkedAt:at,friends:{active:99}},communityFresh:false});
 assert.match(context.facts.find(f=>f.id==='remaining').text,/Chưa trừ khoản còn thiếu/);
 assert.equal(context.sources.find(s=>s.id==='explore').state,'unavailable');
 assert.ok(!context.facts.some(f=>f.id==='friends'));
 assert.doesNotMatch(respondAssistant('Bạn bè có gì mới?',context).text,/99/);
});

test('danger and actual action boundaries take precedence over data suggestions',()=>{
 const context=snapshot({tasks:[task('t','Trả tiền phòng',day)]});
 assert.equal(respondAssistant('Tôi hết tiền và bếp đang cháy',context).detail.actions[0].appId,'incident');
 assert.equal(respondAssistant('Giúp tôi chuyển tiền cho bạn',context).quickRequest,undefined);
 assert.equal(respondAssistant('Tôi nên uống thuốc gì?',context).detail.actions[0].appId,'health');
});

test('every mode and authored entry prompt produces a validated reply',()=>{
 const context=snapshot();
 for(const mode of ASSISTANT_MODES)for(const suggestion of assistantSuggestions(context,mode.id)){
  assert.doesNotThrow(()=>parseAssistantResponse(respondAssistant(suggestion.prompt,context,{mode:mode.id})),suggestion.prompt);
 }
 for(const app of ASSISTANT_APPS)assert.doesNotThrow(()=>respondAssistant(app.prompt,context),app.prompt);
 assert.equal(assistantIntent('Bạn bè đang hoạt động thế nào?'),'explore');
 assert.equal(assistantIntent('Xem hồ sơ và lựa chọn của tôi'),'profile');
 assert.equal(respondAssistant('Chia tiền ăn',context).detail.actions[0].variant,'bill');
 assert.equal(respondAssistant('Lúc này nên chọn gì?',context).detail.actions[0].appId,'today');
});

test('preparing an action never performs it or changes the source records',()=>{
 const values=empty(),before=JSON.stringify(values),context=snapshot({values});
 for(const text of ['Mai 8h nhắc mang hồ sơ','Chia 360k cho 3 người','Soạn đồ du lịch 2 ngày','Cần mua trứng, rau','Tạo việc nộp bài ngày mai','Soạn tin báo trễ 15 phút','Dọn phòng một bước nhẹ']){
  const reply=respondAssistant(text,context);
  assert.equal(reply.quickRequest,text);assert.equal(reply.quickAt,at);
 }
 assert.equal(JSON.stringify(values),before);
 assert.equal(respondAssistant('Tôi chưa biết mình cần gì',context).quickRequest,undefined);
 assert.ok(respondAssistant('Tôi chưa biết mình cần gì',context).detail.followUps.length>0);
});

test('deep links resolve live records and safely fall back after deletion',()=>{
 const values=empty(),tasks=[task('t','Nộp bài',day)];
 const action={label:'Xem việc',appId:'tasks',recordId:'t',recordKind:'task'};
 assert.equal(resolveAssistantLaunch(action,{values,tasks}).launch.taskId,'t');
 assert.equal(resolveAssistantLaunch(action,{values,tasks:[{...tasks[0],deletedAt:at}]}).launch.taskId,undefined);
 assert.equal(resolveAssistantLaunch({label:'Xem Lịch',appId:'calendar',recordId:'gone',recordKind:'reminder'},{values}).launch.reminderId,undefined);
 assert.equal(resolveAssistantLaunch({label:'Chọn mẫu',appId:'tasks',variant:'library'}).launch.planLibrary,true);
 assert.deepEqual(resolveAssistantLaunch({label:'Xem nhóm',appId:'explore',variant:'groups'}).launch.explore,{groups:true});
 assert.equal(resolveAssistantLaunch({label:'Nghe nhạc',destination:'music'}).destination,'music');
});

test('future output cannot navigate to unknown URLs, inject commands or invoke unregistered writes',()=>{
 const invalid=[{label:'X',appId:'unknown'},{label:'X',appId:'money',url:'https://example.com'},{label:'X',destination:'music',appId:'meal'},{label:'X',appId:'money',variant:'transfer'},{label:'X',appId:'tasks',recordId:'t',recordKind:'payment'}];
 for(const action of invalid){assert.equal(validAssistantAction(action),false);assert.throws(()=>parseAssistantResponse({text:'Mở',action}));assert.throws(()=>resolveAssistantLaunch(action));}
 assert.throws(()=>parseAssistantResponse({text:'X',execute:'delete_all'}));
 const reply=respondAssistant('Hôm nay tôi đã làm gì?',snapshot());
 assert.throws(()=>parseAssistantResponse({...reply,detail:{...reply.detail,at:Number.MAX_SAFE_INTEGER}}));
});

test('new preferences and source-aware answers preserve existing conversations and survive account normalization',()=>{
 const initial={conversations:[],activeId:null,drafts:{},preferences:assistantPreferences({life:false})};
 const answer={id:3,role:'assistant',...respondAssistant('Hôm nay tôi đã làm gì?',snapshot())};
 const saved=appendCoachTurn(initial,'coach-new',{id:2,role:'user',text:'Hôm nay tôi đã làm gì?'},answer,at);
 assert.equal(validCoachHistoryRecord(saved),true);
 assert.equal(normalizeRecords({'ttl-os-coach-history-v1':JSON.stringify(saved)})['ttl-os-coach-history-v1'],JSON.stringify(saved));
 const restored=restoreCoachHistory(JSON.stringify(saved));
 assert.equal(restored.preferences.life,false);
 assert.deepEqual(restored.conversations[0].messages.at(-1).detail,answer.detail);
 assert.equal(restored.conversations[0].messages[1].text,'Hôm nay tôi đã làm gì?');
 const withAction=appendCoachTurn(initial,'coach-new',{id:2,role:'user',text:'Xem Lịch'},{id:3,role:'assistant',text:'Mở Lịch',action:{label:'Xem lời nhắc',appId:'calendar',recordId:'r',recordKind:'reminder'}},at);
 assert.deepEqual(restoreCoachHistory(JSON.stringify(withAction)).conversations[0].messages.at(-1).action,withAction.conversations[0].messages.at(-1).action);
});
