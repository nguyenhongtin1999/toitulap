import test from 'node:test';
import assert from 'node:assert/strict';
import {coachToolGroups,coachToolStatus} from '../lib/coach-tools.mjs';
import {ASSISTANT_APPS,ASSISTANT_GROUPS} from '../lib/assistant-catalog.mjs';
import {validAssistantAction} from '../lib/assistant-protocol.mjs';

const ids=(query,group)=>coachToolGroups(query,group).flatMap(group=>group.apps.map(app=>app.id));

test('grouped tools retain every canonical destination once, excluding the current assistant',()=>{
 const groups=coachToolGroups();
 assert.deepEqual(groups.map(group=>group.name),ASSISTANT_GROUPS);
 assert.deepEqual(groups.flatMap(group=>group.apps.map(app=>app.id)),ASSISTANT_APPS.filter(app=>app.id!=='coach').map(app=>app.id));
 assert.equal(new Set(ids()).size,ids().length);
 for(const group of groups)for(const app of group.apps){assert.equal(app.group,group.name);assert.equal(validAssistantAction(app.action),true);}
});

test('search matches unordered Vietnamese terms with accents, punctuation and whitespace',()=>{
 for(const query of ['soan do','ĐỒ, SOẠN','  đồ   soạn  ','ĐỒ SOẠN'.normalize('NFD')])assert.deepEqual(ids(query),['pack']);
 assert.deepEqual(ids('SỬA, NHÁP'),['message']);
 assert.deepEqual(ids('deadline việc'),['tasks']);
 assert.deepEqual(ids('  '),ids());
 assert.deepEqual(ids('a name absent from the authored catalog'),[]);
});

test('search respects the selected group and has no authority to read or write saved data',()=>{
 const before=JSON.stringify(ASSISTANT_APPS);
 assert.deepEqual(ids('soan do','Ra ngoài'),['pack']);
 assert.deepEqual(ids('soan do','Đời sống'),[]);
 assert.deepEqual(coachToolGroups('','An toàn').map(group=>group.name),['An toàn']);
 assert.deepEqual(ids('PRIVATE DIARY RECORD'),[]);
 assert.equal(JSON.stringify(ASSISTANT_APPS),before);
});

test('only exceptional source states add information; opt-out never removes an app',()=>{
 for(const state of ['ready','empty','unknown','__proto__','constructor'])assert.equal(coachToolStatus({scope:'plans',state}),null);
 for(const state of ['disabled','conflict','loading','unavailable'])assert.ok(coachToolStatus({scope:'plans',state}).label);
 assert.equal(coachToolStatus({scope:'plans',state:'disabled'}).label,'Cò Vàng không đọc');
 assert.equal(coachToolStatus({scope:null,state:'loading'}),null);
 assert.equal(coachToolStatus(undefined),null);
 assert.ok(ids().includes('tasks'));
});
