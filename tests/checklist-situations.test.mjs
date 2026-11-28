import test from 'node:test';
import assert from 'node:assert/strict';
import {CHECKLIST_TEMPLATES} from '../content/checklist-catalog.mjs';
import {PAPER_TEMPLATES} from '../content/papers-catalog.ts';
import {RECIPES} from '../content/meal-catalog.ts';
import {CHECKLIST_KEY,currentChecklistRun,currentChecklistRuns,emptyChecklists,startChecklistContextRun,setChecklistItemState,toggleChecklistItem,restartChecklist,checklistProgress,validChecklistRecord} from '../lib/checklists.mjs';
import {checklistSituationKind,validChecklistContext,validChecklistContextDay} from '../lib/checklist-context.mjs';
import {checklistSituationOptions,makeChecklistSituation,checklistSituationView,checklistSituationTool,checklistTransferPreview,applyChecklistTransfer} from '../lib/checklist-situations.ts';
import {normalizeRecords} from '../lib/account-data.mjs';
import {parseBackup,selectBackup} from '../lib/backup-records.mjs';
import {checklistRecommendations} from '../lib/checklist-profile.mjs';
import {todayOverview} from '../lib/today-view.mjs';
import {todayResumes} from '../lib/today-content.ts';
import {dayPlan} from '../lib/day-plan.mjs';
import {buildAssistantContext} from '../lib/assistant-context.mjs';
import {activityRows} from '../lib/day-activity.mjs';
import {emptyDiary,emptyFinance,emptyPantry,emptyShopping} from '../lib/everyday.ts';
import {emptyHome,emptyPacking,emptyWriting,emptyReading,LIFE_KEYS} from '../lib/life-tools.ts';
import {emptyMoving,newRoom} from '../lib/moving.ts';
import {emptyPapers} from '../lib/papers-os.mjs';
import {validLifeRecord} from '../lib/life-records.mjs';

const at=Date.parse('2026-10-08T08:00:00Z'),t=id=>CHECKLIST_TEMPLATES.find(row=>row.id===id);
const values=()=>({diary:emptyDiary(),finance:emptyFinance(),pantry:emptyPantry(),shopping:emptyShopping(),home:emptyHome(),packing:emptyPacking(),writing:emptyWriting(),guides:emptyReading(),moving:emptyMoving(),papers:emptyPapers()});
const freeze=x=>{if(x&&typeof x==='object'){Object.freeze(x);Object.values(x).forEach(freeze);}return x;};
const manual=(id,name='Phiếu A',fields={},recordId='manual-a')=>makeChecklistSituation(id,null,name,fields,[],recordId);
const choose=(id,v,recordId,fields={})=>{const option=checklistSituationOptions(id,v,at).find(row=>row.context.recordId===recordId);assert.ok(option);return makeChecklistSituation(id,option,option.label,{...option.context.fields,...fields},[],recordId);};
const item=(id,title,state='UNDECIDED',active=true)=>({id,title,state,active,quantity:1,note:'',round:0,core:false,custom:true,edited:true});

test('the six real situations are opt-in and creating a sheet never ticks or edits a source',()=>{
 const v=freeze(values()),before=JSON.stringify(v);
 for(const id of ['before-send','before-appointment','trip-bag','view-room','monthly-bills','quick-meal']){
  assert.ok(checklistSituationKind(id));const ctx=manual(id),state=startChecklistContextRun(emptyChecklists(),t(id),ctx,at,'run-'+id);
  assert.equal(validChecklistRecord(state),true);assert.equal(state.runs[0].context.label,'Phiếu A');assert.equal(checklistProgress(state.runs[0]).reviewed,0);
  assert.equal(state.runs[0].confirmedAt,undefined);checklistSituationView(ctx,v,at);
 }
 assert.equal(JSON.stringify(v),before);assert.equal(checklistSituationKind('custom-test'),null);
});

test('two rooms and the general checklist have independent marks, labels and restart scopes',()=>{
 const template=t('view-room'),a=manual(template.id,'Phòng A',{},'a'),b=manual(template.id,'Phòng B',{},'b');
 let state=toggleChecklistItem(emptyChecklists(),template,template.items[1].id,at,'old-v120');delete state.runs[0].items[1].state;
 state=startChecklistContextRun(state,template,a,at+1,'room-a');state=startChecklistContextRun(state,template,b,at+2,'room-b');
 state=setChecklistItemState(state,template,template.items[0].id,'waiting',at+3,'unused',a);
 assert.equal(currentChecklistRun(state,template,at).id,'old-v120');assert.equal(currentChecklistRun(state,template,at,a).items[0].state,'waiting');
 assert.equal(checklistProgress(currentChecklistRun(state,template,at,b)).reviewed,0);assert.equal(state.runs.find(r=>r.id==='old-v120').items[1].state,undefined);
 const restarted=restartChecklist(freeze(state),template,at+4,a);assert.equal(restarted.runs.find(r=>r.id==='room-a').archived,true);assert.equal(currentChecklistRuns(restarted,template,at).length,2);
 const fresh=startChecklistContextRun(restarted,template,a,at+5,'room-a-new');assert.equal(fresh.runs[0].items[0].done,false);assert.equal(fresh.runs.find(r=>r.id==='room-a').items[0].state,'waiting');assert.equal(validChecklistRecord(fresh),true);
});

test('the same recurring appointment has separate runs for each chosen occurrence',()=>{
 const template=t('before-appointment'),a={...manual(template.id),recordKind:'reminder',recordId:'repeating',occurrence:'2026-10-09'},b={...a,occurrence:'2026-10-16'};
 let state=startChecklistContextRun(emptyChecklists(),template,a,at,'first');state=startChecklistContextRun(state,template,b,at+1,'second');
 assert.equal(currentChecklistRuns(state,template,at).length,2);assert.equal(currentChecklistRun(state,template,at,a).id,'first');assert.equal(currentChecklistRun(state,template,at,b).id,'second');
 assert.equal(startChecklistContextRun(state,template,a,at+2,'duplicate'),state);
});

test('context metadata, private notes, old wording and all states survive backup and account round trips',()=>{
 const template=t('before-send'),ctx={...manual(template.id,'Gửi bản CV',{recipient:'Nơi A',subject:'Hồ sơ tháng 10',body:'NỘI DUNG RIÊNG',files:'CV-v3.pdf'}),paperIds:['paper-a']};
 let state=startChecklistContextRun(emptyChecklists(),template,ctx,at,'send-run');state=setChecklistItemState(state,template,template.items[2].id,'needs_action',at+1,'unused',ctx);
 const archived=startChecklistContextRun(state,template,{...ctx,label:'Gửi bản CV mới'},at+2,'send-run-new',true);
 assert.equal(archived.runs[1].archived,true);assert.equal(archived.runs[1].context.label,'Gửi bản CV');assert.equal(archived.runs[1].items[2].state,'needs_action');
 const records=normalizeRecords({[CHECKLIST_KEY]:JSON.stringify(archived)}),backup=parseBackup(JSON.stringify({app:'Tôi Tự Lập',formatVersion:1,data:records}));
 const restored=selectBackup(backup.candidates,{[CHECKLIST_KEY]:backup.candidates[0].id},{});assert.deepEqual(JSON.parse(restored.records[CHECKLIST_KEY]),archived);
});

test('foreign templates, oversized fields, invalid dates and duplicate paper references are rejected',()=>{
 const ctx=manual('before-send');
 for(const patch of [{version:2},{kind:'room'},{recordKind:'room'},{label:' '},{recordId:''},{fingerprint:'bad'},{occurrence:'2026-02-30'},{fields:{body:'x'.repeat(1201)}},{fields:{unknown:'x'}},{paperIds:['a','a']},{paperIds:Array.from({length:9},(_,i)=>''+i)}])assert.equal(validChecklistContext({...ctx,...patch},'before-send'),false);
 assert.equal(validChecklistContext(ctx,'custom-x'),false);assert.equal(validChecklistContextDay('2024-02-29'),true);assert.equal(validChecklistContextDay('2026-02-29'),false);
 const appt=manual('before-appointment');assert.equal(validChecklistContext({...appt,fields:{time:'24:01'}},'before-appointment'),false);
 const duplicate=startChecklistContextRun(emptyChecklists(),t('before-send'),ctx,at,'original');duplicate.runs.push({...structuredClone(duplicate.runs[0]),id:'duplicate'});assert.equal(validChecklistRecord(duplicate),false);
 const state=startChecklistContextRun(emptyChecklists(),t('before-send'),ctx,at,'bad-roundtrip');state.runs[0].context.fields.extra='no';assert.equal(validChecklistRecord(state),false);assert.equal(normalizeRecords({[CHECKLIST_KEY]:JSON.stringify(state)})[CHECKLIST_KEY],undefined);
});

test('send uses the exact dossier and papers and only prepares a message draft',()=>{
 const v=values(),dossier=PAPER_TEMPLATES.find(row=>row.id==='interview')||PAPER_TEMPLATES[0];
 v.papers.dossiers[dossier.id]={checks:[],applies:[],saved:true,tracking:{stage:'preparing',followUp:'',recipient:'Bộ phận A',note:''}};
 v.papers.items=[{id:'paper-a',title:'CV',category:'work',format:'digital',state:'prepare',place:'Thư mục riêng',note:'',expiry:'',archived:false}];
 const ctx={...choose('before-send',v,dossier.id,{body:'Nội dung đã soạn',files:'CV-v3.pdf'}),paperIds:['paper-a']},before=JSON.stringify(v),view=checklistSituationView(ctx,freeze(v),at);
 assert.equal(view.state,'live');assert.ok(view.gaps.some(g=>g.includes('bổ sung')));assert.ok(view.actions.some(a=>a.paper?.id===dossier.id));assert.ok(view.actions.some(a=>a.paper?.id==='paper-a'));
 assert.equal(view.actions.find(a=>a.app==='message').writing.draft,'Nội dung đã soạn');assert.equal(JSON.stringify(v),before);assert.match(view.sourceNote,/không đính kèm hoặc gửi/);
});

test('appointment links exact day and reminder; manual date opens an unsaved reminder draft',()=>{
 const v=values();v.diary.reminders=[{id:'apt-a',title:'Hẹn A',day:'2026-10-09',time:'10:30',repeat:'none',active:true,ack:''}];
 const ctx=choose('before-appointment',v,'apt-a',{place:'Địa chỉ A',carry:'Hồ sơ\nÁo mưa\nHồ sơ'}),view=checklistSituationView(ctx,v,at);
 assert.equal(ctx.occurrence,'2026-10-09');assert.deepEqual(view.carry,['Hồ sơ','Áo mưa']);assert.equal(view.actions.find(a=>a.app==='calendar').reminderId,'apt-a');
 const own=manual('before-appointment','Hẹn riêng',{day:'2026-10-10',time:'08:00'}),draft=checklistSituationView(own,v,at).actions.find(a=>a.app==='calendar');
 assert.deepEqual(draft.reminderDraft,{title:'Hẹn riêng',day:'2026-10-10',time:'08:00'});assert.equal(v.diary.reminders.length,1);
 assert.equal(checklistSituationView(manual('before-appointment'),v,at).actions.some(a=>a.app==='calendar'),false);
});

test('trip counts actual packing states and targets a saved trip without restoring it',()=>{
 const v=values();v.packing={...v.packing,updatedAt:at,title:'Túi hiện tại',items:[item('packed','Áo','PACKED'),item('prep','Thuốc','NEEDS_PREP'),item('wait','Vé','WAITING'),item('omit','Không mang','NOT_TAKING')]};
 v.packing.trips=[{id:'trip-a',name:'Đi Đà Lạt',savedAt:at,data:{...emptyPacking(),updatedAt:at,items:[item('trip-wait','Vé xe','WAITING')]}}];
 const before=JSON.stringify(v),current=checklistSituationView(choose('trip-bag',v,'current'),freeze(v),at),saved=checklistSituationView(choose('trip-bag',v,'trip-a'),v,at);
 assert.match(current.facts[0].value,/1 đã xếp · 1 cần chuẩn bị · 1 đang chờ/);assert.equal(current.actions.find(a=>a.app==='pack').packingItemId,'prep');assert.equal(saved.actions.find(a=>a.app==='pack').tripId,'trip-a');assert.equal(JSON.stringify(v),before);
});

test('room leaves unknown costs unknown, and manual IDs never borrow live values by accident',()=>{
 const v=values();v.moving.rooms=[{...newRoom(),id:'room-a',name:'Phòng A',rent:'3000000',utilities:'',deposit:''}];
 const ctx=choose('view-room',v,'room-a'),view=checklistSituationView(ctx,v,at);assert.ok(view.gaps.some(g=>g.includes('chưa coi phần trống là 0')));assert.equal(view.facts.find(f=>f.label==='Phí đã ghi').value,'Chưa ghi');assert.equal(view.actions.find(a=>a.app==='moving').roomId,'room-a');
 const own=manual('view-room','Ghi riêng',{rent:'',fees:''},'room-a'),ownView=checklistSituationView(own,v,at,{moving:{}});assert.equal(ownView.state,'manual');assert.equal(ownView.facts[0].value,'Chưa ghi');assert.ok(ownView.gaps.some(g=>g.includes('tiền thuê')));
});

test('bill snapshot is for one expense; checking it never marks a payment as paid',()=>{
 const v=values();v.finance.lines=[{id:'expense-a',title:'Tiền điện',amount:'240000',day:'2026-10-10',kind:'expense',paid:false}];
 const ctx=choose('monthly-bills',v,'expense-a',{unclear:'Chưa rõ kỳ điện'}),view=checklistSituationView(ctx,v,at),state=startChecklistContextRun(emptyChecklists(),t('monthly-bills'),ctx,at,'bill-a');
 assert.match(state.runs[0].items[0].label,/khoản, số tiền/);assert.equal(view.actions.find(a=>a.app==='money').paymentId,'expense-a');assert.equal(view.actions.find(a=>a.app==='calendar').reminderDraft.day,'2026-10-10');assert.ok(view.gaps.some(g=>g.includes('kỳ điện')));
 setChecklistItemState(state,t('monthly-bills'),t('monthly-bills').items[0].id,'checked',at,'unused',ctx);assert.equal(v.finance.lines[0].paid,false);
});

test('meal matches recorded ingredients, shows missing names and warns about dated food',()=>{
 const v=values();v.pantry.meals=[{id:'meal-a',title:'Bữa tối',day:'2026-10-08',status:'planned',ingredients:'Trứng\nCà chua',note:''}];v.pantry.items=[{id:'egg',title:'Trứng',quantity:'2',place:'fridge',expiry:'2026-10-07',used:false}];
 const view=checklistSituationView(choose('quick-meal',v,'meal-a'),v,at);assert.deepEqual(view.missing,['Cà chua']);assert.ok(view.gaps.some(g=>g.includes('Trứng')));assert.match(view.sourceNote,/chưa xác nhận lượng/);assert.equal(view.actions.find(a=>a.record).record.id,'meal-a');
 const recipe=choose('quick-meal',v,RECIPES[0].id);assert.equal(checklistSituationView(recipe,v,at).actions.find(a=>a.record).record.kind,'recipe');assert.equal(checklistSituationTool(recipe,view,'quick-meal-4'),null);
});

test('changed or deleted sources never inherit new checkmarks; source conflicts and loading block actions',()=>{
 const v=values();v.moving.rooms=[{...newRoom(),id:'room-a',name:'A',rent:'3000000'}];const ctx=choose('view-room',v,'room-a'),state=startChecklistContextRun(emptyChecklists(),t('view-room'),ctx,at,'old');
 state.runs[0].items[0].done=true;state.runs[0].items[0].state='checked';v.moving.rooms[0].rent='4000000';const changed=checklistSituationView(ctx,v,at);assert.equal(changed.changed,true);assert.equal(state.runs[0].items[0].state,'checked');
 const refreshed=startChecklistContextRun(state,t('view-room'),{...ctx,fingerprint:changed.fingerprint},at+1,'new',true);assert.equal(refreshed.runs[0].items[0].done,false);assert.equal(refreshed.runs[1].items[0].done,true);assert.equal(refreshed.runs[1].archived,true);
 for(const view of [checklistSituationView(ctx,v,at,{moving:{}}),checklistSituationView(ctx,v,at,{},false),checklistSituationView(ctx,values(),at)]){assert.ok(['conflict','loading','missing'].includes(view.state));assert.equal(view.actions.length,0);assert.equal(checklistSituationTool(ctx,view,'view-room-1'),null);}
 assert.deepEqual(ctx.fields,{rent:'3000000',fees:'',deposit:'',observations:''});
});

test('transfer preview excludes duplicate active names and creates nothing until explicit selection',()=>{
 const v=values();v.packing.items=[item('a','Áo mưa'),item('inactive','Sạc', 'UNDECIDED',false)];v.shopping.items=[{id:'shop-a',title:'Trứng',quantity:2,unit:'quả',price:'',need:'soon',bought:false,source:''}];
 const before=JSON.stringify(v),pack=checklistTransferPreview('packing',freeze(v),[' áo mưa ','Sạc','Sạc','Giấy tờ'],'Phiếu'),shop=checklistTransferPreview('shopping',v,['TRỨNG','Cà chua'],'Phiếu');
 assert.deepEqual(pack.titles,['Sạc','Giấy tờ']);assert.deepEqual(shop.titles,['Cà chua']);assert.equal(JSON.stringify(v),before);
 assert.throws(()=>checklistTransferPreview('packing',v,['x'.repeat(81)],'Phiếu'),/80/);assert.throws(()=>checklistTransferPreview('shopping',v,Array.from({length:41},(_,i)=>'Món '+i),'Phiếu'),/40/);
});

test('packing and shopping transfer preserve unrelated records and leave all new items unfinished',()=>{
 const v=values();v.packing={...v.packing,round:1,ready:true,trips:[{id:'saved',name:'Chuyến cũ',savedAt:at,data:emptyPacking()}]};
 const a=checklistTransferPreview('packing',v,['Hồ sơ','Áo mưa'],'Checklist · Hẹn A'),b=checklistTransferPreview('shopping',v,['Cà chua'],'Checklist · Bữa A');let id=0;
 const p=applyChecklistTransfer(freeze(v),a,['Hồ sơ'],()=>`pack-${++id}`,at),s=applyChecklistTransfer(v,b,['Cà chua'],()=>`shop-${++id}`,at);
 assert.equal(p.items.length,1);assert.equal(p.items[0].round,1);assert.equal(p.items[0].state,'UNDECIDED');assert.equal(p.ready,false);assert.deepEqual(p.trips,v.packing.trips);assert.equal(s.items[0].bought,false);assert.equal(s.items[0].quantity,1);assert.equal(validLifeRecord(LIFE_KEYS.packing,p),true);assert.equal(validLifeRecord(LIFE_KEYS.shopping,s),true);assert.equal(v.shopping.items.length,0);
});

test('stale, forged, duplicate selections and full lists reject transfers without overwriting data',()=>{
 const v=values(),preview=checklistTransferPreview('shopping',v,['Gạo'],'Phiếu');
 for(const chosen of [[],['Không có'],['Gạo','Gạo']])assert.throws(()=>applyChecklistTransfer(v,preview,chosen,()=> 'new',at),/Chọn/);
 const changed={...v,shopping:{...v.shopping,updatedAt:at}};assert.throws(()=>applyChecklistTransfer(changed,preview,['Gạo'],()=> 'new',at),/đã đổi/);
 v.packing.items=Array.from({length:120},(_,i)=>item('old-'+i,'Món '+i));const full=checklistTransferPreview('packing',v,['Hồ sơ'],'Phiếu'),before=JSON.stringify(v);
 assert.throws(()=>applyChecklistTransfer(v,full,['Hồ sơ'],()=> 'new',at),/đầy/);assert.equal(JSON.stringify(v),before);
});

test('Today resumes each named run and the assistant opens the right sheet without private field content',()=>{
 const v=values(),template=t('view-room'),a=manual(template.id,'Phòng A',{questions:'PRIVATE QUESTION'},'a'),b=manual(template.id,'Phòng B',{},'b');
 let state=startChecklistContextRun(emptyChecklists(),template,a,at,'room-a');state=startChecklistContextRun(state,template,b,at+1,'room-b');
 const appointment=manual('before-appointment','Hẹn riêng');state=startChecklistContextRun(state,t('before-appointment'),appointment,at+2,'appt-a');
 const send=manual('before-send','Gửi hồ sơ',{body:'PRIVATE BODY'});state=startChecklistContextRun(state,t('before-send'),send,at+3,'send-a');
 assert.equal(todayOverview({checklists:state,now:at+5}).running.length,4);const resumes=todayResumes([],v,state,at+5);assert.equal(resumes.length,4);assert.equal(new Set(resumes.map(r=>r.id)).size,4);assert.equal(resumes.find(r=>r.title==='Phòng B').checklistRunId,'room-b');assert.ok(resumes.some(r=>r.checklistRunId==='appt-a'));
 const plan=dayPlan({values:v,checklists:state,now:new Date(at+5)});assert.equal(plan.candidates.filter(r=>r.kind==='checklist').length,4);assert.equal(new Set(plan.candidates.filter(r=>r.kind==='checklist').map(r=>r.id)).size,4);
 const picks=checklistRecommendations(state,CHECKLIST_TEMPLATES,at+5,true,2);assert.ok(picks.every(p=>p.runId));assert.ok(checklistRecommendations(state,CHECKLIST_TEMPLATES,at+5,false,2).every(p=>!p.runId));
 const context=buildAssistantContext({at:at+5,ready:true,values:v,checklists:state});assert.ok(context.facts.filter(f=>f.sourceId==='checklist').every(f=>['send-a','appt-a','room-b','room-a'].includes(f.action.recordId)));assert.doesNotMatch(JSON.stringify(context),/PRIVATE QUESTION|PRIVATE BODY/);
});

test('completed bound reviews keep their run identity in the activity log',()=>{
 const template=t('view-room'),ctx=manual(template.id);let state=startChecklistContextRun(emptyChecklists(),template,ctx,at,'finished-room');
 for(const i of template.items)state=setChecklistItemState(state,template,i.id,'checked',at+1,'unused',ctx);
 assert.equal(activityRows(values(),[],state,at+2).find(r=>r.id==='checklist:finished-room').recordId,'finished-room');
});
