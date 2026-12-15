import test from 'node:test';
import assert from 'node:assert/strict';
import {appendCoachTurn,coachConversationTitle,COACH_HISTORY_KEY,COACH_WELCOME,removeCoachConversation,restoreCoachHistory,validCoachHistoryRecord} from '../lib/coach-history.mjs';
import {normalizeRecords} from '../lib/account-data.mjs';

const legacy={coachInput:'đang gõ',coachMessages:[
 {id:1,role:'assistant',text:'Bạn đang vướng việc gì? Nói một câu thôi, tôi sẽ tìm bước nhỏ nhất có thể làm ngay.'},
 {id:100,role:'user',text:'Mai 8h nhắc mang hồ sơ'},
 {id:101,role:'assistant',text:'Mình chuẩn bị lời nhắc này.',quickRequest:'Mai 8h nhắc mang hồ sơ',quickAt:100},
]};

test('legacy chat and unsent text become a selectable saved conversation',()=>{
 const history=restoreCoachHistory(null,legacy);
 assert.equal(history.conversations.length,1);
 assert.equal(history.conversations[0].messages[0].text,COACH_WELCOME);
 assert.equal(history.conversations[0].messages[2].quickRequest,'Mai 8h nhắc mang hồ sơ');
 assert.equal(history.drafts[history.activeId],'đang gõ');
 assert.equal(coachConversationTitle(history.conversations[0].messages),'Mai 8h nhắc mang hồ sơ');
 assert.equal(normalizeRecords({[COACH_HISTORY_KEY]:JSON.stringify(history)})[COACH_HISTORY_KEY],JSON.stringify(history));
});

test('a new chat preserves the old one and deleting a chat does not revive legacy data',()=>{
 const old=restoreCoachHistory(null,legacy);
 const next=appendCoachTurn(old,'coach-200',{id:200,role:'user',text:'Chia tiền ăn'},{id:201,role:'assistant',text:'Mình chia thử.'},200);
 assert.equal(next.activeId,'coach-200');
 assert.equal(next.conversations.length,2);
 assert.equal(next.conversations[1].messages[1].text,'Mai 8h nhắc mang hồ sơ');
 assert.equal(coachConversationTitle(next.conversations[0].messages),'Chia tiền ăn');
 const deleted=removeCoachConversation(next,'coach-200');
 assert.equal(deleted.activeId,null);
 assert.equal(deleted.conversations.length,1);
 const restored=restoreCoachHistory(JSON.stringify(deleted),legacy);
 assert.equal(restored.conversations.length,1);
 assert.equal(restored.conversations[0].id,old.activeId);
 assert.equal(validCoachHistoryRecord(deleted),true);
});

test('empty saved history takes precedence over a stale single conversation',()=>{
 const empty={conversations:[],activeId:null,drafts:{new:''}};
 assert.deepEqual(restoreCoachHistory(JSON.stringify(empty),legacy),empty);
});

test('a large previous conversation keeps its title and recent replies during migration',()=>{
 const messages=[{id:1,role:'assistant',text:COACH_WELCOME},{id:2,role:'user',text:'Việc đầu tiên'}];
 for(let index=0;index<90;index++)messages.push({id:100+index,role:index%2?'assistant':'user',text:`${index} ${'nội dung '.repeat(300)}`});
 const history=restoreCoachHistory(null,{coachMessages:messages});
 assert.equal(validCoachHistoryRecord(history),true);
 assert.equal(coachConversationTitle(history.conversations[0].messages),'Việc đầu tiên');
 assert.equal(history.conversations[0].messages.at(-1).id,189);
});

test('history drops unsafe actions and rejects invalid account records',()=>{
 const previous={coachMessages:[{id:3,role:'user',text:'Việc này'},{id:4,role:'assistant',text:'Mở công cụ',action:{label:'Mở',appId:'unknown'}}]};
 const recovered=restoreCoachHistory(null,previous,id=>id==='calendar');
 assert.equal(recovered.conversations[0].messages[1].action,undefined);
 const invalid={conversations:[{id:'bad',updatedAt:1,messages:[{id:1,role:'user',text:'x'.repeat(3001)}]}],activeId:'bad',drafts:{}};
 assert.equal(validCoachHistoryRecord(invalid),false);
 assert.equal(normalizeRecords({[COACH_HISTORY_KEY]:JSON.stringify(invalid)})[COACH_HISTORY_KEY],undefined);
});

test('the chosen answer length is kept with the history and survives new turns',()=>{
 const base={conversations:[],activeId:null,drafts:{}};
 for(const answerLength of ['short','medium','long'])assert.equal(validCoachHistoryRecord({...base,answerLength}),true,answerLength);
 assert.equal(validCoachHistoryRecord({...base,answerLength:'huge'}),false);
 const restored=restoreCoachHistory(JSON.stringify({...base,answerLength:'long'}));
 assert.equal(restored.answerLength,'long');
 assert.equal(restoreCoachHistory(JSON.stringify({...base,answerLength:'huge'})).answerLength,undefined,'An unknown value is dropped, not trusted');
 const next=appendCoachTurn({...base,answerLength:'short'},'coach-1',{id:2,role:'user',text:'Lúc này nên chọn gì?'},{id:3,role:'assistant',text:'Chọn một điều thôi.'},10);
 assert.equal(next.answerLength,'short');
 assert.equal(validCoachHistoryRecord(next),true);
});

test('an answer can be marked helpful and the mark is kept in the saved history',async()=>{
 const {toggleCoachLike}=await import('../lib/coach-history.mjs');
 const start=appendCoachTurn({conversations:[],activeId:null,drafts:{}},'coach-1',{id:2,role:'user',text:'Hỏi'},{id:3,role:'assistant',text:'Đáp.'},10);
 const liked=toggleCoachLike(start,'coach-1',3);
 assert.equal(liked.conversations[0].messages.at(-1).liked,true);
 assert.equal(validCoachHistoryRecord(liked),true);
 assert.equal(restoreCoachHistory(JSON.stringify(liked)).conversations[0].messages.at(-1).liked,true);
 assert.equal(toggleCoachLike(liked,'coach-1',3).conversations[0].messages.at(-1).liked,undefined,'A second tap removes the mark');
 assert.equal(toggleCoachLike(start,'coach-1',2),start,'Your own message cannot be marked');
 const bad=structuredClone(liked);bad.conversations[0].messages[1].liked=true;
 assert.equal(validCoachHistoryRecord(bad),false);
});
