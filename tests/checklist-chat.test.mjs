import test from 'node:test';
import assert from 'node:assert/strict';
import {CHECKLIST_TEMPLATES} from '../content/checklist-catalog.mjs';
import {answerChecklistItem,emptyChecklists,setChecklistItemState,restartChecklist,CHECKLIST_KEY} from '../lib/checklists.mjs';
import {checklistAnalysisSnapshot,checklistAnalysisSpec,checklistSimulatedAnalysis} from '../lib/checklist-analysis.mjs';
import {createChecklistChatAttachment,validChecklistChatAttachment,checklistChatContext} from '../lib/checklist-chat.mjs';
import {openChecklistChat,appendCoachTurn,restoreCoachHistory,validCoachHistoryRecord,coachConversationTitle,COACH_HISTORY_KEY,COACH_MESSAGE_LIMIT} from '../lib/coach-history.mjs';
import {respondAssistant} from '../lib/assistant-engine.mjs';
import {buildAssistantContext} from '../lib/assistant-context.mjs';
import {assistantMessageBranch} from '../lib/assistant-conversation.mjs';
import {createAssistantRequest,parseAssistantResponse} from '../lib/assistant-protocol.mjs';
import {prepareQuickAction} from '../lib/quick-start.mjs';
import {normalizeRecords} from '../lib/account-data.mjs';
import {appStorage,configureAppStorage,currentRecords} from '../lib/app-storage.ts';
import {resolveChecklistLaunch} from '../lib/checklist-navigation.ts';

const at=Date.parse('2026-10-09T10:00:00Z');
const blank=()=>({conversations:[],activeId:null,drafts:{new:'Bản chưa gửi'}});
function fixture(id='weekly-review',runId='chat-review'){
 const template=CHECKLIST_TEMPLATES.find(row=>row.id===id);let state=emptyChecklists();
 for(const [index,item] of template.items.entries())state=template.kind==='survey'?answerChecklistItem(state,template,item.id,index?'yes':'no',at,runId):setChecklistItemState(state,template,item.id,index?'checked':'needs_action',at,runId);
 const run=state.runs[0];run.items[0].note='Ghi chú riêng của lượt này';
 const snapshot=checklistAnalysisSnapshot(id,run),analysis=checklistSimulatedAnalysis(snapshot),feedback={version:1,updatedAt:at,usefulness:'partly',note:'Điều muốn giữ'};
 return {template,state,run,snapshot,analysis,attachment:createChecklistChatAttachment(snapshot,analysis,'simulated',feedback)};
}
const thread=history=>history.conversations.find(row=>row.id===history.activeId);
const context=(state,extra={})=>buildAssistantContext({at,ready:true,checklists:state,...extra});

test('handoff keeps every selected item, answer, note, result, card and analysis without mutating the review',()=>{
 for(const template of CHECKLIST_TEMPLATES.filter(row=>checklistAnalysisSpec(row.id))){
  const {snapshot,analysis,attachment}=fixture(template.id);
  assert.ok(validChecklistChatAttachment(attachment));assert.equal(attachment.title,template.title);assert.equal(attachment.description,template.description);
  assert.deepEqual(attachment.items.map(({label,...item})=>item),snapshot.items);assert.deepEqual(attachment.items.map(item=>item.label),template.items.map(item=>item.label));assert.deepEqual(attachment.analysis,analysis);
  const saved=openChecklistChat(blank(),attachment,at),before=JSON.stringify(saved.history);
  attachment.items[0].note='Changed after transferring';assert.equal(JSON.stringify(saved.history),before);
 }
 const {snapshot,analysis}=fixture('interview');snapshot.items[0].result='Bản CV đã chọn';
 assert.equal(createChecklistChatAttachment(snapshot,analysis,'simulated').items[0].result,'Bản CV đã chọn');
});

test('malformed attachments, foreign item references and invalid dates cannot enter account history',()=>{
 const {attachment}=fixture();
 for(const change of [{items:[]},{kind:'survey'},{updatedAt:Number.MAX_SAFE_INTEGER},{mode:'unknown'},{extra:'ignored?'},{analysis:{...attachment.analysis,observations:[{text:'x',itemIds:['foreign-item']}]}}]){
  const invalid={...attachment,...change};assert.equal(validChecklistChatAttachment(invalid),false);assert.equal(openChecklistChat(blank(),invalid,at).error,'invalid');
 }
 const opened=openChecklistChat(blank(),attachment,at),invalid=structuredClone(opened.history);thread(invalid).messages[0].checklist.items[0].state='unchecked';
 assert.equal(validCoachHistoryRecord(invalid),false);assert.equal(normalizeRecords({[COACH_HISTORY_KEY]:JSON.stringify(invalid)})[COACH_HISTORY_KEY],undefined);
});

test('a transfer preserves other chats and unsent drafts, deduplicates retries and separates distinct runs',()=>{
 const {attachment}=fixture(),initial=appendCoachTurn(blank(),'old',{id:2,role:'user',text:'Chuyện trước'},{id:3,role:'assistant',text:'Nội dung trước'},at-1);
 initial.drafts.old='Đang gõ';initial.drafts.new='Một bản khác';const before=JSON.stringify(initial);
 const first=openChecklistChat(initial,attachment,at),again=openChecklistChat(first.history,attachment,at+10);
 assert.equal(JSON.stringify(initial),before);assert.deepEqual(first.history.drafts,initial.drafts);assert.deepEqual(first.history.conversations[1],initial.conversations[0]);assert.equal(again.history.conversations.length,2);assert.equal(again.history.activeId,first.history.activeId);
 const second=openChecklistChat(first.history,fixture('weekly-review','another-review').attachment,at+20);assert.equal(second.history.conversations.length,3);assert.notEqual(second.history.activeId,first.history.activeId);
 assert.equal(coachConversationTitle(thread(first.history).messages),attachment.title);
});

test('attachment survives normalization, reload and the message limit of a long conversation',()=>{
 const {attachment}=fixture();let history=openChecklistChat(blank(),attachment,at).history;
 for(let index=0;index<55;index++)history=appendCoachTurn(history,history.activeId,{id:at+2+index*2,role:'user',text:'Ngắn hơn'},{id:at+3+index*2,role:'assistant',...respondAssistant('Ngắn hơn',context(fixture().state),{messages:thread(history).messages})},at+3+index*2);
 assert.equal(thread(history).messages.length,COACH_MESSAGE_LIMIT);assert.equal(validCoachHistoryRecord(history),true);
 const normalized=normalizeRecords({[COACH_HISTORY_KEY]:JSON.stringify(history)})[COACH_HISTORY_KEY],restored=restoreCoachHistory(normalized);
 assert.deepEqual(thread(restored).messages.find(message=>message.checklist).checklist,attachment);assert.deepEqual(checklistChatContext(thread(restored).messages),attachment);
});

test('full history refuses a new transfer without discarding anything and still allows an existing handoff',()=>{
 const {attachment}=fixture();let history=openChecklistChat(blank(),attachment,at).history;
 for(let index=0;index<19;index++)history=appendCoachTurn(history,'other-'+index,{id:10+index*2,role:'user',text:'Chuyện riêng '+index},{id:11+index*2,role:'assistant',text:'Trả lời'},at+index);
 const before=JSON.stringify(history);assert.equal(openChecklistChat(history,fixture('weekly-review','new-review').attachment,at+100).error,'capacity');assert.equal(JSON.stringify(history),before);
 assert.ok(openChecklistChat(history,attachment,at+101).history);
 const oversized=structuredClone(history);for(const row of oversized.conversations)for(const message of row.messages)message.text='x'.repeat(3000);
 assert.equal(openChecklistChat(oversized,fixture('weekly-review','new-review').attachment,at+102).error,'capacity');
});

test('follow-ups use attached answers and notes; a new topic and an older answer keep separate contexts',()=>{
 const {attachment,state}=fixture(),opened=openChecklistChat(blank(),attachment,at),messages=thread(opened.history).messages;
 const next=respondAssistant('Bước tiếp theo là gì?',context(state),{messages});assert.match(next.text,/Ghi chú riêng/);assert.ok(next.text.includes(attachment.items[0].label));assert.equal(next.detail.actions[0].recordId,attachment.runId);assert.equal(next.detail.steps.length,1);
 const meal=respondAssistant('Ăn gì cho đỡ phải nghĩ?',context(state),{messages}),later=[...messages,{id:at+2,role:'user',text:'Ăn gì cho đỡ phải nghĩ?'},{id:at+3,role:'assistant',...meal}];
 assert.equal(checklistChatContext(later),null);assert.doesNotMatch(respondAssistant('Bước tiếp theo là gì?',context(state),{messages:later}).text,/Ghi chú riêng/);
 const branch=assistantMessageBranch(later,opened.answerId);assert.ok(respondAssistant('Vì sao chọn việc này?',context(state),{messages:branch}).text.includes(attachment.title));
 const refresh=respondAssistant('Cập nhật lại',context(state),{messages});assert.match(refresh.text,/bản checklist đã chuyển|bản “/i);assert.match(refresh.text,/chuyển bản mới/);
 assert.equal(parseAssistantResponse(next).detail.actions[0].recordId,attachment.runId);
 assert.equal(respondAssistant('Nhà đang cháy',context(state),{messages}).detail.mode,'incident');
});

test('preparing from the checklist produces an editable task draft and never executes or changes the checklist',()=>{
 const {attachment,state}=fixture(),messages=thread(openChecklistChat(blank(),attachment,at).history).messages,before=JSON.stringify(state);
 const answer=respondAssistant('Chuẩn bị một việc từ checklist',context(state),{messages});assert.ok(answer.quickRequest);assert.equal(prepareQuickAction(answer.quickRequest,new Date(at)).kind,'task');assert.match(answer.text,/xác nhận lưu/);assert.equal(JSON.stringify(state),before);
 const keep=respondAssistant('Bước tiếp theo là gì?',context(state),{messages:[...messages,{id:at+2,role:'user',text:'Chuẩn bị một việc từ checklist'},{id:at+3,role:'assistant',...answer}]});assert.match(keep.text,/Bản có thể sửa/);assert.equal(keep.quickRequest,undefined);
});

test('account switching clears attached context and future API preparation obeys selected-source privacy',()=>{
 const {attachment,state}=fixture(),history=openChecklistChat(blank(),attachment,at).history,messages=thread(history).messages;
 configureAppStorage('member',{[COACH_HISTORY_KEY]:JSON.stringify(history)});assert.deepEqual(checklistChatContext(thread(restoreCoachHistory(appStorage.getItem(COACH_HISTORY_KEY))).messages),attachment);
 configureAppStorage('member',{});const other=restoreCoachHistory(appStorage.getItem(COACH_HISTORY_KEY));assert.equal(other.conversations.length,0);assert.equal(checklistChatContext(other.conversations[0]?.messages||[]),null);assert.equal(Object.keys(currentRecords()).length,0);
 const available=createAssistantRequest('Bước tiếp theo là gì?',context(state),messages,['checklist']);assert.deepEqual(available.context.checklist,attachment);assert.equal(available.permissions.externalAiConsentRequired,true);
 const prefs={plans:false,life:true,wellbeing:true,community:true};assert.equal(createAssistantRequest('Bước tiếp theo là gì?',context(state,{preferences:prefs}),messages).context.checklist,undefined);
 assert.doesNotMatch(JSON.stringify(createAssistantRequest('Xem tiền',context(state),messages,['money'])),/Ghi chú riêng/);
 const continued=[...messages,{id:at+2,role:'user',text:'Bước tiếp theo là gì?'},{id:at+3,role:'assistant',...respondAssistant('Bước tiếp theo là gì?',context(state),{messages})}];
 assert.match(continued.at(-1).text,/Ghi chú riêng/);
 assert.doesNotMatch(JSON.stringify(createAssistantRequest('Xem tiền',context(state),continued,['money'])),/Ghi chú riêng/);
 assert.doesNotMatch(JSON.stringify(createAssistantRequest('Ngắn hơn',context(state,{preferences:prefs}),continued)),/Ghi chú riêng/);
 configureAppStorage('guest',{});
});

test('the card link opens the exact review, then its archived version, and reports a deleted review',()=>{
 const {run,state,template}=fixture();assert.deepEqual(resolveChecklistLaunch(state,CHECKLIST_TEMPLATES,{id:run.id,nonce:1},at),{view:'detail',id:template.id,runId:run.id});
 const restarted=restartChecklist(state,template,at+1);assert.deepEqual(resolveChecklistLaunch(restarted,CHECKLIST_TEMPLATES,{id:run.id,nonce:2},at+1),{view:'history',runId:run.id});
 assert.equal(resolveChecklistLaunch({...restarted,runs:[]},CHECKLIST_TEMPLATES,{id:template.id,runId:run.id,nonce:3},at+1).view,'missing');
 assert.ok(normalizeRecords({[CHECKLIST_KEY]:JSON.stringify(state)})[CHECKLIST_KEY]);
});
