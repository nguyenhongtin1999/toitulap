import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveChecklistLaunch} from '../lib/checklist-navigation.ts';
import {emptyChecklists,ensureChecklistRun,saveChecklistItemMemory} from '../lib/checklists.mjs';
import {CHECKLIST_TEMPLATES} from '../content/checklist-catalog.mjs';

const at=Date.parse('2026-10-09T00:03:00Z'),template=CHECKLIST_TEMPLATES.find(template=>template.id==='day-start');
function fixture(){let state=ensureChecklistRun(emptyChecklists(),template,at,'run-kept');state=saveChecklistItemMemory(state,'run-kept','day-start-2',{note:'Nội dung cần giữ'},at);return state;}
test('returning resolves the exact run even when another run is newer and writes nothing',()=>{
 const state=fixture(),kept=state.runs[0];state.runs.unshift({...kept,id:'run-newer',updatedAt:at+1});const snapshot=JSON.stringify(state);
 const target=resolveChecklistLaunch(state,CHECKLIST_TEMPLATES,{id:template.id,runId:'run-kept',view:'detail',nonce:1},at);
 assert.deepEqual(target,{view:'detail',id:template.id,runId:'run-kept'});assert.equal(JSON.stringify(state),snapshot);
});
test('returning to an unstarted Checklist opens the template without creating a run',()=>{
 const state=emptyChecklists(),snapshot=JSON.stringify(state);
 assert.deepEqual(resolveChecklistLaunch(state,CHECKLIST_TEMPLATES,{id:template.id,nonce:1},at),{view:'detail',id:template.id,runId:undefined});assert.equal(JSON.stringify(state),snapshot);
});
test('an explicitly opened history run remains in history even in the current period',()=>{
 const state=fixture();assert.deepEqual(resolveChecklistLaunch(state,CHECKLIST_TEMPLATES,{id:template.id,runId:'run-kept',view:'history',nonce:1},at),{view:'history',runId:'run-kept'});
});
test('a run archived or moved to the previous period resumes its saved snapshot',()=>{
 for(const [archived,now] of [[true,at],[false,at+86400000]]){
  const state=fixture();state.runs[0].archived=archived;assert.deepEqual(resolveChecklistLaunch(state,CHECKLIST_TEMPLATES,{id:template.id,runId:'run-kept',nonce:1},now),{view:'history',runId:'run-kept'});
 }
});
test('a saved custom run can still be reopened after its template was removed',()=>{
 const state=fixture();state.runs[0].templateId='custom-removed';const snapshot=JSON.stringify(state);
 assert.deepEqual(resolveChecklistLaunch(state,CHECKLIST_TEMPLATES,{id:'custom-removed',runId:'run-kept',view:'history',nonce:1},at),{view:'history',runId:'run-kept'});assert.equal(JSON.stringify(state),snapshot);
});
test('a missing run is reported instead of selecting or creating a different current run',()=>{
 const state=fixture(),snapshot=JSON.stringify(state),target=resolveChecklistLaunch(state,CHECKLIST_TEMPLATES,{id:template.id,runId:'removed',nonce:1},at);
 assert.equal(target.view,'missing');assert.match(target.message,/Phiếu này không còn/);assert.equal(JSON.stringify(state),snapshot);
 assert.equal(resolveChecklistLaunch(state,CHECKLIST_TEMPLATES,{id:'custom-removed',nonce:2},at).view,'missing');
});
test('a list return opens no Checklist and remains read only',()=>{
 const state=fixture(),snapshot=JSON.stringify(state);assert.deepEqual(resolveChecklistLaunch(state,CHECKLIST_TEMPLATES,{view:'list',nonce:1},at),{view:'list'});assert.equal(JSON.stringify(state),snapshot);
});
