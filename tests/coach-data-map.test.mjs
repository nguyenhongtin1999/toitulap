import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyFinance} from '../lib/everyday.ts';
import {emptyPapers} from '../lib/papers-os.mjs';
import {buildAssistantContext} from '../lib/assistant-context.mjs';
import {COACH_DATA_SCOPES,COACH_DATA_TOOLS,cleanCoachSourcesOff,toggleCoachSourceOff,coachDataMapLayout,coachDataMapNodes,coachSourceReads,validCoachSourcesOff} from '../lib/coach-data-map.mjs';
import {coachAttachableRecords} from '../lib/coach-attachments.mjs';
import {restoreCoachHistory,validCoachHistoryRecord} from '../lib/coach-history.mjs';
import {COMMUNITY_OPEN} from '../lib/launch-locks.ts';

const at=Date.parse('2026-12-15T12:00:00Z'),all={plans:true,life:true,wellbeing:true,community:true};
const values={finance:{...emptyFinance(),updatedAt:1,balance:'4800000',lines:[{id:'bill',title:'Tiền điện',amount:'420000',day:'2026-12-16',kind:'reserve',paid:false}]},papers:{...emptyPapers(),updatedAt:1,items:[{id:'cccd',title:'Căn cước',category:'identity',format:'original',state:'have',place:'',note:'',expiry:'2026-12-20',archived:false}]}};

test('a single tool can be switched off while its group stays on', ()=>{
 const on=buildAssistantContext({at,values,ready:true,preferences:all});
 assert.equal(on.sources.find(s=>s.id==='money').state,'ready');
 assert.ok(on.facts.some(f=>f.sourceId==='money'));
 const off=buildAssistantContext({at,values,ready:true,preferences:all,sourcesOff:['money']});
 const money=off.sources.find(s=>s.id==='money');
 assert.deepEqual([money.state,money.summary],['disabled','Bạn đã tắt công cụ này']);
 assert.ok(!off.facts.some(f=>f.sourceId==='money'),'no money facts once Ví tự lập is off');
 assert.equal(off.sources.find(s=>s.id==='documents').state,'ready','the rest of Đời sống still works');
 const records=coachAttachableRecords({values,tasks:[],sources:off.sources,today:off.day});
 assert.equal(records.money.state,'disabled');assert.equal(records.documents.state,'ready');
 const community=buildAssistantContext({at,values,ready:true,preferences:all,sourcesOff:['explore'],community:{friends:{active:3,new_posts:2},groups:[]},communityFresh:true});
 assert.equal(community.sources.find(s=>s.id==='explore').state,'disabled');
 assert.ok(!community.facts.some(f=>f.sourceId==='explore'));
});

test('the source map: eight tools, every group present, stable layout', ()=>{
 const context=buildAssistantContext({at,values,ready:true,preferences:all});
 const nodes=coachDataMapNodes(context);
 assert.equal(nodes.length,8);
 for(const scope of COACH_DATA_SCOPES)assert.ok(nodes.some(app=>app.scope===scope.id),'group '+scope.short+' appears');
 assert.ok(nodes.some(app=>app.id==='money')&&nodes.some(app=>app.id==='documents'));
 const layout=coachDataMapLayout(8);assert.deepEqual(layout[0],{x:170,y:40});
 assert.ok(layout.every(p=>p.x>=40&&p.x<=300&&p.y>=20&&p.y<=280));
 assert.deepEqual(COACH_DATA_SCOPES.map(s=>s.short),['Việc & lịch','Đời sống','Hoạt động & lựa chọn',...(COMMUNITY_OPEN?['Bạn bè & nhóm']:[])]);
 assert.equal(nodes.some(app=>app.id==='explore'),COMMUNITY_OPEN,'Khám phá only reads friends and groups, so it leaves the map while they are locked');
 assert.match(coachSourceReads('documents').no,/Số giấy tờ/);assert.match(coachSourceReads('journal').no,/nhật ký riêng/);
 assert.ok(COACH_DATA_TOOLS.every(app=>coachSourceReads(app.id).yes&&coachSourceReads(app.id).no));
});

test('tool switches are kept with the assistant history', ()=>{
 assert.ok(validCoachSourcesOff(['money','explore']));
 assert.equal(validCoachSourcesOff(['money','money']),false);assert.equal(validCoachSourcesOff(['coach']),false);assert.equal(validCoachSourcesOff(['settings']),false);
 assert.ok(validCoachSourcesOff(['money','focus']),'a switch saved for the retired Focus page keeps the history valid');
 assert.deepEqual(cleanCoachSourcesOff(['focus','money']),['money']);
 assert.deepEqual(cleanCoachSourcesOff(['money','nope','money',3]),['money']);
 assert.deepEqual(toggleCoachSourceOff([],'documents'),['documents'],'switching a tool off');
 assert.deepEqual(toggleCoachSourceOff(['documents','money'],'documents'),['money'],'switching it back on');
 const record={version:1,conversations:[],activeId:null,drafts:{new:''},preferences:all,sourcesOff:['documents']};
 assert.ok(validCoachHistoryRecord(record));assert.equal(validCoachHistoryRecord({...record,sourcesOff:['coach']}),false);
 assert.deepEqual(restoreCoachHistory(JSON.stringify({...record,sourcesOff:['documents','unknown']})).sourcesOff,['documents']);
});
