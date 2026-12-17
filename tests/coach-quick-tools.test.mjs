import test from 'node:test';
import assert from 'node:assert/strict';
import {COACH_QUICK_TOOLS,coachQuickRequest,coachQuickTool} from '../lib/coach-quick-tools.mjs';
import {respondAssistant} from '../lib/assistant-engine.mjs';
import {buildAssistantContext} from '../lib/assistant-context.mjs';
import {prepareQuickAction} from '../lib/quick-start.mjs';
import {COACH_ART_FILES} from '../lib/coach-art.mjs';
import {appendCoachTurn,validCoachHistoryRecord,restoreCoachHistory} from '../lib/coach-history.mjs';
import {access} from 'node:fs/promises';

const at=Date.parse('2026-12-15T01:09:00Z');
const context=buildAssistantContext({at,values:{},tasks:[],ready:true,conflicts:{},preferences:{plans:true,life:true,wellbeing:true,community:true}});

test('Làm ngay trong trò chuyện has five quick tools with art that exists', async()=>{
 assert.deepEqual(COACH_QUICK_TOOLS.map(tool=>tool.label),['Nhắc','Thêm việc','Cần mua','Ghi chi','Soạn tin']);
 for(const tool of COACH_QUICK_TOOLS)await access(new URL('../public'+tool.art,import.meta.url));
 assert.ok(COACH_QUICK_TOOLS.every(tool=>COACH_ART_FILES.includes(tool.art)));
 assert.equal(coachQuickTool('nope'),null);
});

test('each chip turns the message into the matching editable draft, never a saved record', ()=>{
 const cases=[['reminder','Chuyển tiền điện 20:00 thứ năm','reminder'],['task','Gửi CV cho anh Nam','task'],['shopping','trứng, rau, sữa','shopping'],['expense','45k ăn trưa','expense'],['writing','báo trễ 15 phút','writing']];
 for(const [id,text,kind] of cases){
  const request=coachQuickRequest(id,text),reply=respondAssistant(request,context);
  assert.equal(reply.quickRequest,request,id+' becomes a draft');
  assert.equal(prepareQuickAction(request,new Date(at)).kind,kind);
 }
 const reminder=prepareQuickAction(coachQuickRequest('reminder','Chuyển tiền điện 20:00 thứ năm'),new Date(at));
 assert.deepEqual([reminder.title,reminder.day,reminder.time],['Chuyển tiền điện','2026-12-17','20:00']);
 assert.equal(coachQuickRequest('reminder','Nhắc tôi uống nước 15h'),'Nhắc tôi uống nước 15h','no double prefix');
 assert.equal(coachQuickRequest('shopping','Mua trứng'),'Mua trứng');
 assert.equal(prepareQuickAction(coachQuickRequest('task','Dọn phòng cuối tuần'),new Date(at)).kind,'task','Thêm việc stays a task even when it mentions cleaning');
 assert.equal(prepareQuickAction('Dọn phòng cuối tuần',new Date(at)).kind,'home');
});

test('the chip is kept on the question in history', ()=>{
 const history={version:1,conversations:[],activeId:null,drafts:{new:''},preferences:{plans:true,life:true,wellbeing:true,community:true}};
 const next=appendCoachTurn(history,'coach-1',{id:10,role:'user',text:'Chuyển tiền điện 20:00 thứ năm',tool:'reminder'},{id:11,role:'assistant',text:'Ok'},at);
 assert.ok(validCoachHistoryRecord(next));
 assert.equal(restoreCoachHistory(JSON.stringify(next)).conversations[0].messages.find(message=>message.id===10).tool,'reminder');
 const bad=structuredClone(next);bad.conversations[0].messages[1].tool='payment';
 assert.equal(validCoachHistoryRecord(bad),false);
});

test('a part of day before a weekday sets the suggested time and leaves the title clean', ()=>{
 const now=new Date('2026-12-15T13:00:00Z');
 const evening=prepareQuickAction('Nhắc tôi: Chuyển tiền điện tối thứ năm',now);
 assert.deepEqual([evening.title,evening.day,evening.time],['Chuyển tiền điện','2026-12-17','19:00']);
 assert.deepEqual(evening.assumptions,['Giờ gợi ý; chạm để sửa nếu cần.']);
 const afternoon=prepareQuickAction('Nhắc tôi gọi mẹ chiều chủ nhật',now);
 assert.deepEqual([afternoon.title,afternoon.day,afternoon.time],['gọi mẹ','2026-12-20','14:00']);
 const exact=prepareQuickAction('Nhắc tôi họp 8h tối thứ sáu',now);
 assert.deepEqual([exact.title,exact.time],['họp','20:00'],'an explicit hour still wins');
});
