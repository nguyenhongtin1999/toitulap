import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyFinance,emptyDiary} from '../lib/everyday.ts';
import {emptyPapers} from '../lib/papers-os.mjs';
import {buildAssistantContext} from '../lib/assistant-context.mjs';
import {prepareQuickAction} from '../lib/quick-start.mjs';
import {validAssistantChoice} from '../lib/assistant-protocol.mjs';
import {assistantFollowUpKind} from '../lib/assistant-conversation.mjs';
import {appendCoachTurn,restoreCoachHistory,validCoachHistoryRecord} from '../lib/coach-history.mjs';
import {COACH_ATTACH_LIMIT,COACH_ATTACH_TOOLS,coachAttachableRecords,coachAttachmentQuestion,coachAttachmentReply,coachThreadAttachments,validCoachAttachment,validCoachAttachments} from '../lib/coach-attachments.mjs';

const at=Date.parse('2026-12-15T12:09:00Z');// 19:09 ở Việt Nam
function data(balance='4800000'){
 const finance={...emptyFinance(),updatedAt:1,balance,lines:[
  {id:'bill-dien',title:'Tiền điện tháng 12',amount:'420000',day:'2026-12-18',kind:'reserve',paid:false},
  {id:'bill-nha',title:'Tiền nhà tháng 1',amount:'3500000',day:'2027-01-05',kind:'reserve',paid:false},
  {id:'bill-nuoc',title:'Tiền nước tháng 11',amount:'95000',day:'2026-12-02',kind:'reserve',paid:true},
  {id:'income-1',title:'Lương',amount:'9000000',day:'2026-12-05',kind:'income',paid:true},
 ]};
 const diary={...emptyDiary(),updatedAt:1,reminders:[
  {id:'rem-old',title:'Mua thuốc',day:'2026-12-12',time:'18:00',repeat:'none',active:true,ack:''},
  {id:'rem-next',title:'Họp nhóm',day:'2026-12-17',time:'19:30',repeat:'none',active:true,ack:''},
  {id:'rem-off',title:'Tưới cây',day:'2026-12-16',time:'07:00',repeat:'daily',active:false,ack:''},
 ]};
 const papers={...emptyPapers(),updatedAt:1,items:[
  {id:'paper-cccd',title:'Căn cước',category:'identity',format:'original',state:'have',place:'Ngăn kéo bí mật',note:'Số 0123456789',expiry:'2027-01-03',archived:false},
  {id:'paper-old',title:'Thẻ cũ',category:'other',format:'copy',state:'have',place:'',note:'',expiry:'',archived:true},
 ]};
 const tasks=[
  {id:'task-cv',text:'Nộp hồ sơ thực tập',dueOn:'2026-12-16',promoted:true,done:false,createdAt:'x'},
  {id:'task-done',text:'Việc đã xong',dueOn:'',promoted:true,done:true,createdAt:'x'},
  {id:'task-inbox',text:'Chưa giữ',dueOn:'',promoted:false,done:false,createdAt:'x'},
 ];
 return {values:{finance,diary,papers},tasks};
}
function setup(balance,preferences={plans:true,life:true,wellbeing:true,community:true}){
 const {values,tasks}=data(balance);
 const context=buildAssistantContext({at,values,tasks,ready:true,conflicts:{},preferences});
 const records=coachAttachableRecords({values,tasks,sources:context.sources,today:context.day});
 const input={values,tasks,today:context.day,time:context.time,at,sources:context.sources};
 return {values,tasks,context,records,input};
}

test('Công cụ lists attachable records per tool: open bills first, kept tasks, reminders, active papers', ()=>{
 const {records}=setup();
 assert.deepEqual(COACH_ATTACH_TOOLS.map(tool=>tool.title),['Ví tự lập','Việc','Lịch','Giấy tờ']);
 assert.deepEqual(records.money.items.map(item=>[item.title,item.meta,item.value]),[['Tiền điện tháng 12','Hạn 18/12','420.000 đ'],['Tiền nhà tháng 1','Hạn 05/01','3.500.000 đ'],['Tiền nước tháng 11','Đã trả · 02/12','95.000 đ']]);
 assert.deepEqual(records.tasks.items.map(item=>[item.title,item.meta]),[['Nộp hồ sơ thực tập','Dự kiến 16/12']]);
 assert.deepEqual(records.calendar.items.map(item=>[item.title,item.value]),[['Họp nhóm',undefined],['Mua thuốc','Đã qua'],['Tưới cây','Đã tắt']]);
 assert.deepEqual(records.documents.items.map(item=>[item.title,item.meta,item.value]),[['Căn cước','Đang có','Mốc 03/01/2027']]);
 for(const list of Object.values(records))assert.ok(list.items.every(validCoachAttachment));
 assert.doesNotMatch(JSON.stringify(records),/Ngăn kéo|0123456789/,'places and paper notes are never read');
});

test('a tool whose data is switched off offers nothing to attach', ()=>{
 const {records}=setup('4800000',{plans:false,life:true,wellbeing:true,community:true});
 assert.equal(records.tasks.state,'disabled');assert.equal(records.tasks.items.length,0);
 assert.equal(records.calendar.state,'disabled');
 assert.equal(records.money.state,'ready');
});

test('an attached bill is answered from the current balance and offers Ghi and Hẹn', ()=>{
 const {records,input}=setup();
 const bill=records.money.items[0],reply=coachAttachmentReply('Nên trả luôn hay đợi lương?',[bill],input);
 assert.equal(reply.detail.title,'Trả luôn hôm nay được');
 assert.match(reply.text,/4\.800\.000 đ.*420\.000 đ/);
 assert.match(reply.text,/Hạn 18\/12, còn 3 ngày/);
 const [pay,remind]=reply.detail.choices;
 assert.deepEqual(pay.action,{label:'Ghi đã trả',appId:'money',variant:'cash',recordId:'bill-dien',recordKind:'payment'});
 assert.equal(pay.title,'Đánh dấu đã trả 420.000 đ');
 assert.equal(remind.title,'Hoặc nhắc tối 17/12');
 assert.ok(validAssistantChoice(remind));
 const draft=prepareQuickAction(remind.prompt,new Date(at));
 assert.deepEqual([draft.kind,draft.title,draft.day,draft.time],['reminder','Trả tiền điện tháng 12','2026-12-17','20:00']);
});

test('the bill answer stays honest when money is short, unknown or already paid', ()=>{
 let {records,input}=setup('300000');
 let reply=coachAttachmentReply('',[records.money.items[0]],input);
 assert.equal(reply.detail.title,'Số dư hiện chưa đủ');assert.match(reply.text,/còn thiếu 120\.000 đ/);
 assert.equal(reply.detail.choices[0].action.appId,'calendar','a reminder comes first when money is short');
 ({records,input}=setup(''));
 reply=coachAttachmentReply('',[records.money.items[0]],input);
 assert.match(reply.text,/chưa biết số dư/);
 ({records,input}=setup());
 reply=coachAttachmentReply('',[records.money.items[2]],input);
 assert.equal(reply.detail.title,'Khoản này đã ghi là đã trả');
 reply=coachAttachmentReply('',[records.money.items[0],records.money.items[1]],input);
 assert.equal(reply.detail.title,'Đủ trả cả 2 khoản');
 assert.deepEqual(reply.detail.choices.map(choice=>choice.title),['Tiền điện tháng 12','Tiền nhà tháng 1']);
});

test('tasks, reminders and papers get their own answer; a missing record is not reused', ()=>{
 const {records,input}=setup();
 let reply=coachAttachmentReply(coachAttachmentQuestion([records.tasks.items[0]]),[records.tasks.items[0]],input);
 assert.equal(reply.detail.title,'Bắt đầu từ một phần nhỏ');assert.deepEqual(reply.detail.followUps,['Chia nhỏ việc này','Cập nhật lại']);
 reply=coachAttachmentReply('',[records.calendar.items[1]],input);
 assert.equal(reply.detail.title,'Lời nhắc này đã qua');
 reply=coachAttachmentReply('',[records.documents.items[0]],input);
 assert.equal(reply.detail.title,'Còn 19 ngày tới mốc');
 assert.doesNotMatch(JSON.stringify(reply),/Ngăn kéo|0123456789/);
 reply=coachAttachmentReply('',[{...records.money.items[0],recordId:'gone'}],input);
 assert.equal(reply.detail.title,'Không còn thấy mục đã đính kèm');
 assert.equal(reply.detail.choices,undefined);
});

test('attachments are validated, limited and kept with the question in history', ()=>{
 const {records}=setup(),bill=records.money.items[0];
 assert.equal(COACH_ATTACH_LIMIT,3);
 assert.ok(validCoachAttachments([bill]));
 assert.equal(validCoachAttachments([bill,bill]),false,'no duplicates');
 assert.equal(validCoachAttachment({...bill,recordKind:'task'}),false,'kind follows the tool');
 assert.equal(validCoachAttachment({...bill,note:'x'}),false,'no extra fields');
 assert.equal(validCoachAttachment({...bill,recordId:'../x'}),false);
 const history={version:1,conversations:[],activeId:null,drafts:{new:''},preferences:{plans:true,life:true,wellbeing:true,community:true}};
 const next=appendCoachTurn(history,'coach-1',{id:10,role:'user',text:'Nên trả luôn?',attachments:[bill]},{id:11,role:'assistant',text:'Ok'},at);
 assert.ok(validCoachHistoryRecord(next));
 const restored=restoreCoachHistory(JSON.stringify(next));
 assert.deepEqual(restored.conversations[0].messages.find(message=>message.id===10).attachments,[bill]);
 assert.equal(validCoachHistoryRecord({...next,conversations:[{...next.conversations[0],messages:next.conversations[0].messages.map(message=>message.id===11?{...message,attachments:[bill]}:message)}]}),false,'only questions carry attachments');
});

test('follow-ups reuse the attachments of their own branch only', ()=>{
 const {records}=setup(),bill=records.money.items[0],isFollow=text=>!!assistantFollowUpKind(text);
 const messages=[{id:1,role:'assistant',text:'Chào'},{id:10,role:'user',text:'Nên trả luôn?',attachments:[bill]},{id:11,role:'assistant',text:'Ok'}];
 assert.deepEqual(coachThreadAttachments(messages,isFollow),{text:'Nên trả luôn?',attachments:[bill]});
 assert.deepEqual(coachThreadAttachments([...messages,{id:12,role:'user',text:'Cập nhật lại'},{id:13,role:'assistant',text:'Ok'}],isFollow)?.attachments,[bill]);
 assert.equal(coachThreadAttachments([...messages,{id:12,role:'user',text:'Ăn gì tối nay?'},{id:13,role:'assistant',text:'Ok'}],isFollow),null,'a new topic does not inherit');
});

test('empty tools offer labelled suggestions; saved records always come first', ()=>{
 const {records,values,tasks,context}=setup();
 assert.deepEqual(records.money.suggestions.map(item=>item.title),['Internet','Tiền ăn tuần này'],'saved bills come first; suggestions skip what is already saved');
 assert.ok(records.money.items.length&&records.money.items.every(item=>!item.suggested));
 const empty=coachAttachableRecords({values:{...values,papers:{...values.papers,items:[]}},tasks:[],sources:context.sources,today:context.day});
 assert.equal(empty.tasks.items.length,0);assert.equal(empty.tasks.suggestions.length,5);
 assert.ok(empty.tasks.suggestions.every(item=>item.suggested===true&&validCoachAttachment(item)));
 assert.equal(empty.documents.suggestions[0].title,'Căn cước');
 const {records:off}=setup('4800000',{plans:false,life:true,wellbeing:true,community:true});
 assert.deepEqual(off.tasks.suggestions,[],'no suggestions where the data is switched off');
 assert.equal(validCoachAttachment({...empty.tasks.suggestions[0],recordId:'suggest-khong-co'}),false);
 assert.equal(validCoachAttachment({...empty.tasks.suggestions[0],suggested:false}),false);
 void tasks;
});

test('a suggestion is answered without pretending it is saved data', ()=>{
 const {values,context,input}=setup();
 const empty=coachAttachableRecords({values,tasks:[],sources:context.sources,today:context.day});
 const task=empty.tasks.suggestions[0],emptyInput={...input,tasks:[]};
 let reply=coachAttachmentReply('Bắt đầu thế nào?',[task],emptyInput);
 assert.equal(reply.detail.title,'Bắt đầu từ một phần nhỏ');assert.match(reply.text,/chưa có trong Việc/);
 assert.deepEqual(reply.detail.sourceIds,[],'no saved data was read');assert.equal(reply.detail.steps.length,3);
 assert.equal(prepareQuickAction(reply.detail.choices[0].prompt,new Date(at)).kind,'task');
 const {records}=setup();
 reply=coachAttachmentReply('',[records.money.suggestions[0]],input);
 assert.equal(reply.detail.title,'Khoản này chưa có trong Ví');assert.deepEqual(reply.detail.choices.map(choice=>choice.action.label),['Thêm trong Ví','Hẹn nhắc']);
 reply=coachAttachmentReply('',[records.calendar.suggestions.find(item=>item.title==='Nhắc gọi về nhà')],input);
 const draft=prepareQuickAction(reply.detail.choices[0].prompt,new Date(at));
 assert.deepEqual([draft.title,draft.repeat,draft.time],['Gọi về nhà','weekly','20:00']);
 reply=coachAttachmentReply('',[records.documents.suggestions[0]],input);
 assert.match(reply.text,/Không cần nhập số giấy tờ/);
 reply=coachAttachmentReply('',[records.money.items[0],records.money.suggestions[0]],input);
 assert.deepEqual(reply.detail.sourceIds,['money']);assert.equal(reply.detail.choices.length,2);
});
