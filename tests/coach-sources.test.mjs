import test from 'node:test';
import assert from 'node:assert/strict';
import {coachSourceReferences} from '../lib/coach-sources.mjs';
import {assistantApp,ASSISTANT_APPS} from '../lib/assistant-catalog.mjs';
import {validAssistantAction} from '../lib/assistant-protocol.mjs';

const context={ready:true,preferences:{plans:true,life:true,wellbeing:true,community:true},sources:[{id:'tasks',state:'ready',summary:'2 việc chưa xong'}]};

test('answer references preserve saved order and open only bounded canonical tools',()=>{
 const ids=['tasks','invalid','tasks','coach','calendar','library'];
 const before=JSON.stringify({ids,context,catalog:ASSISTANT_APPS});
 const references=coachSourceReferences(ids,context);
 assert.deepEqual(references.map(reference=>reference.app.id),['tasks','calendar','library']);
 for(const reference of references){assert.strictEqual(reference.app.action,assistantApp(reference.app.id).action);assert.ok(validAssistantAction(reference.app.action));}
 assert.equal(references[0].label,'Có bản ghi');assert.equal(references[0].note,'2 việc chưa xong');
 assert.equal(references[2].label,'Công cụ trong app');assert.equal(references[2].state,null);
 assert.equal(coachSourceReferences(ASSISTANT_APPS.map(app=>app.id),context).length,6);
 assert.deepEqual(coachSourceReferences([],context),[]);
 assert.equal(JSON.stringify({ids,context,catalog:ASSISTANT_APPS}),before);
});

test('current source status is distinct from the saved answer and never reuses blocked summaries',()=>{
 const ids=['tasks'];
 for(const [state,label] of [['ready','Có bản ghi'],['empty','Chưa có dữ liệu'],['disabled','Cò Vàng không đọc'],['conflict','Cần chọn bản lưu'],['unavailable','Chưa có dữ liệu mới'],['loading','Đang mở dữ liệu']]){
  const snapshot={...context,sources:[{id:'tasks',state,summary:'PRIVATE STALE SUMMARY',action:{appId:'money',label:'Wrong tool'}}]};
  const reference=coachSourceReferences(ids,snapshot)[0];
  assert.equal(reference.label,label);assert.equal(reference.state,state);
  assert.equal(reference.app.action.appId,'tasks');
  if(state==='ready')assert.equal(reference.note,'PRIVATE STALE SUMMARY');
  else assert.doesNotMatch(reference.note,/PRIVATE STALE SUMMARY/);
  assert.deepEqual(ids,['tasks']);
 }
});

test('loading, opt-out and unknown statuses do not expose stale ready data',()=>{
 const pending=coachSourceReferences(['tasks'],{...context,ready:false})[0];
 assert.equal(pending.state,'loading');assert.doesNotMatch(pending.note,/2 việc/);
 const optedOut=coachSourceReferences(['tasks'],{...context,preferences:{...context.preferences,plans:false}})[0];
 assert.equal(optedOut.state,'disabled');assert.doesNotMatch(optedOut.note,/2 việc/);
 for(const state of ['unknown','__proto__','constructor']){
  const reference=coachSourceReferences(['tasks'],{...context,sources:[{id:'tasks',state,summary:'PRIVATE STALE SUMMARY'}]})[0];
  assert.equal(reference.state,null);assert.doesNotMatch(reference.note,/PRIVATE STALE SUMMARY/);
 }
 assert.equal(coachSourceReferences(['tasks'],{...context,sources:[]})[0].label,'Công cụ trong app');
});
