import test from 'node:test';
import assert from 'node:assert/strict';
import {COACH_WELCOME,appendCoachTurn,clearCoachHistory,coachConversationText,coachHistoryText,coachThreadTitle,oldCoachConversations,pinCoachConversation,removeOldCoachConversations,renameCoachConversation,restoreCoachHistory,validCoachHistoryRecord} from '../lib/coach-history.mjs';
import {coachHistoryItems} from '../lib/coach-history-view.mjs';

const day=24*60*60*1000,at=Date.parse('2026-12-16T00:40:00+07:00');
const thread=(id,updatedAt,question,answer,extra={})=>({id,updatedAt,messages:[{id:1,role:'assistant',text:COACH_WELCOME},{id:2,role:'user',text:question},{id:3,role:'assistant',text:answer,detail:{title:'Tiêu đề '+id,mode:'help',sourceIds:[],steps:['Bước một'],followUps:[],actions:[],at:updatedAt}}],...extra});
const base=()=>({conversations:[thread('now',at-60_000,'Ăn gì cho đỡ phải nghĩ?','Xem đồ đang có trước.'),thread('bill',at-2*day,'Xem tiền và khoản chi cần chú ý','Còn 3 ngày.'),thread('old',at-40*day,'Hôm nay tôi đã làm gì?','Có 4 hoạt động.'),thread('kept',at-45*day,'Tôi nghi bị lừa đảo','Đừng bấm đường dẫn lạ.')],activeId:'now',drafts:{old:'nháp cũ',now:''},defaultMode:'check',answerLength:'short'});

test('pinning keeps the newest pin first and survives saving and new messages (mẫu 175)',()=>{
 let history=pinCoachConversation(base(),'bill',true,at);
 history=pinCoachConversation(history,'kept',true,at+1000);
 assert.ok(validCoachHistoryRecord(history));
 assert.deepEqual(coachHistoryItems(history.conversations).filter(item=>item.pinnedAt).sort((a,b)=>b.pinnedAt-a.pinnedAt).map(item=>item.id),['kept','bill']);
 const restored=restoreCoachHistory(JSON.stringify(history));
 assert.equal(restored.conversations.find(item=>item.id==='bill').pinnedAt,at);
 const next=appendCoachTurn(restored,'bill',{id:4,role:'user',text:'Cập nhật lại'},{id:5,role:'assistant',text:'Đã cập nhật.'},at+5000);
 assert.equal(next.conversations.find(item=>item.id==='bill').pinnedAt,at,'Sending a message keeps the pin');
 assert.equal('pinnedAt' in pinCoachConversation(history,'bill',false,at).conversations.find(item=>item.id==='bill'),false);
 assert.equal(validCoachHistoryRecord({...history,conversations:[{...history.conversations[0],pinnedAt:-3}]}),false);
});

test('renaming changes only the title, trims it, and an empty name restores the automatic one (mẫu 179)',()=>{
 let history=renameCoachConversation(base(),'bill','  Tiền   điện tháng 12  ');
 const bill=history.conversations.find(item=>item.id==='bill');
 assert.equal(bill.name,'Tiền điện tháng 12');assert.equal(coachThreadTitle(bill),'Tiền điện tháng 12');
 assert.deepEqual(bill.messages,base().conversations[1].messages,'Messages stay untouched');
 assert.equal(renameCoachConversation(history,'bill','x'.repeat(80)).conversations.find(item=>item.id==='bill').name.length,60);
 assert.equal('name' in renameCoachConversation(history,'bill','   ').conversations.find(item=>item.id==='bill'),false);
 assert.equal('name' in renameCoachConversation(base(),'bill','Xem tiền và khoản chi cần chú ý').conversations.find(item=>item.id==='bill'),false,'Same as automatic title is not stored');
 const [item]=coachHistoryItems(history.conversations.filter(item=>item.id==='bill'));
 assert.equal(item.title,'Tiền điện tháng 12');assert.equal(item.named,true);
 assert.ok(item.names.includes('Xem tiền và khoản chi cần chú ý'),'The automatic title is offered back as an idea');
 assert.ok(validCoachHistoryRecord(history));
 assert.equal(validCoachHistoryRecord({...history,conversations:[{...bill,name:'  lề  '}]}),false);
 assert.equal(restoreCoachHistory(JSON.stringify({...history,conversations:[{...bill,name:'a\nb'}]})).conversations[0].name,undefined,'An invalid stored name is dropped on restore');
});

test('cleaning old conversations keeps pinned and open ones, and clearing keeps settings (mẫu 194)',()=>{
 const pinned=pinCoachConversation({...base(),activeId:'old'},'kept',true,at);
 assert.deepEqual(oldCoachConversations(base(),at).map(item=>item.id),['old','kept']);
 assert.deepEqual(oldCoachConversations(pinned,at).map(item=>item.id),[],'Pinned and open conversations are kept');
 const {history,removed}=removeOldCoachConversations(base(),at);
 assert.equal(removed,2);assert.deepEqual(history.conversations.map(item=>item.id),['now','bill']);assert.equal(history.drafts.old,undefined);
 const cleared=clearCoachHistory(history);
 assert.deepEqual([cleared.conversations,cleared.activeId,cleared.drafts],[[],null,{}]);
 assert.deepEqual([cleared.defaultMode,cleared.answerLength],['check','short'],'Settings stay');
 assert.ok(validCoachHistoryRecord(cleared));
});

test('the text copy lists questions and answers, pinned first, without the welcome line',()=>{
 const one=coachConversationText(base().conversations[1]);
 assert.match(one,/^Xem tiền và khoản chi cần chú ý \(14\/12\/2026 00:40\)/);
 assert.match(one,/Bạn: Xem tiền và khoản chi cần chú ý/);assert.match(one,/Cò Vàng: Tiêu đề bill\nCòn 3 ngày\./);assert.match(one,/- Bước một/);
 assert.doesNotMatch(one,new RegExp(COACH_WELCOME.slice(0,20)));
 const all=coachHistoryText(pinCoachConversation(base(),'kept',true,at),at);
 assert.match(all,/^Lịch sử trò chuyện Cò Vàng\nTải lúc 16\/12\/2026 00:40 · 4 cuộc trò chuyện/);
 assert.ok(all.indexOf('Tôi nghi bị lừa đảo')<all.indexOf('Ăn gì cho đỡ phải nghĩ?'),'Pinned conversations come first');
});

test('name ideas skip answer titles written in Cò Vàng’s own voice',()=>{
 const [item]=coachHistoryItems([{id:'w',updatedAt:at,messages:[{id:2,role:'user',text:'Soạn tin cho chủ trọ'},{id:3,role:'assistant',text:'Bản nháp.',detail:{title:'Mình soạn sẵn tin nhắn',mode:'write',sourceIds:[],steps:[],followUps:[],actions:[],at}},{id:4,role:'user',text:'Thêm câu cảm ơn'},{id:5,role:'assistant',text:'Đã thêm.',detail:{title:'Tin nhắn xin dời ngày',mode:'write',sourceIds:[],steps:[],followUps:[],actions:[],at}}]}]);
 assert.deepEqual(item.names,['Tin nhắn xin dời ngày','Thêm câu cảm ơn']);
 const [own]=coachHistoryItems([{id:'o',updatedAt:at,messages:[{id:2,role:'user',text:'Soạn tin cho chủ trọ'},{id:3,role:'assistant',text:'Bản nháp.',detail:{title:'Mình soạn sẵn tin nhắn',mode:'write',sourceIds:[],steps:[],followUps:[],actions:[],at}}]}]);
 assert.deepEqual(own.names,[]);
});
