import {validReminderHandoffId} from '../lib/reminder-handoff';
import * as React from 'react';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {INCIDENTS} from '../content/incident-catalog';
import {INCIDENT_PLAYBOOKS} from '../content/incident-playbooks';
import {INCIDENT_FOLLOWUPS} from '../content/incident-followups';
import {IncidentFollowupBoard,type IncidentFollowupBoardProps} from '../components/incident-followup-board';
import {IncidentDetailPage} from '../components/incident-detail-page';
import {IncidentReminderComposer} from '../components/incident-followup-tools';
import {INCIDENT_FOLLOWUP_STATUS,validIncidentFollowup} from '../lib/incident-followup-record.mjs';
import {prepareIncidentFollowup,prepareIncidentCapture,readIncidentFollowup,createIncidentSession,emptyIncidentWorkspace,readIncidentWorkspace,rememberIncidentWorkspace,incidentFollowupMessage,incidentReminderSeed,incidentReminderError,incidentTicketText,type IncidentFollowupEditor,type IncidentReminderDraft} from '../lib/incident-followup';
import type {IncidentTicket,IncidentFollowup} from '../lib/incident-types';
import {searchIncidentLibrary} from '../lib/incident-search';
const hooks=React as unknown as {__resetHooks:()=>void;__beginRender:()=>void};
const nodes=(t:any):any[]=>t==null||typeof t!=='object'?[]:Array.isArray(t)?t.flatMap(nodes):[t,...nodes(t.props?.children)];
const text=(t:any):string=>t==null||typeof t==='boolean'?'':Array.isArray(t)?t.map(text).join(''):typeof t==='object'?text(t.props?.children):String(t);
const button=(t:any,label:string)=>{const n=nodes(t).find(n=>n.type==='button'&&text(n).trim()===label);assert.ok(n,label);return n;};
const field=(t:any,label:string)=>{const n=nodes(t).find(n=>n.type==='label'&&text(n).trim()===label);assert.ok(n,label);return nodes(n).find(n=>n.type==='input'||n.type==='textarea');};
const at=Date.parse('2026-10-16T16:50:00Z');let renders=0,actions=0,prompts=0;
assert.deepEqual(Object.keys(INCIDENT_FOLLOWUPS).sort(),INCIDENTS.map(i=>i.id).sort());
for(const incident of INCIDENTS){
 const book=INCIDENT_PLAYBOOKS[incident.id],copy=INCIDENT_FOLLOWUPS[incident.id];assert.equal(copy.tasks.length,book.branches.length);assert.equal(new Set(copy.tasks).size,3);
 for(const task of copy.tasks){assert.ok(task.trim()&&task.length<=240);prompts++;}
 const legacy:IncidentTicket={incidentId:incident.id,contact:'PRIVATE_ORIGINAL_CONTACT_461',evidence:'PRIVATE_ORIGINAL_EVIDENCE_574',checkpoint:'Ngày mai',completedSteps:[...incident.steps],safe:false};
 const followup:IncidentFollowup={task:'PRIVATE_PENDING_TASK_829 · '+copy.tasks[1],contact:'PRIVATE_PENDING_CONTACT_182',status:'waiting',outcome:''};
 const other:IncidentTicket={...legacy,incidentId:'other'},source=Object.freeze({[incident.id]:Object.freeze(legacy),other:Object.freeze(other)}),before=JSON.stringify(source);
 const request={incidentId:incident.id,value:{...followup},expected:null};
 const saved=prepareIncidentFollowup('owner-a','owner-a',source,request),record=saved[incident.id];assert.deepEqual(record.followup,followup);assert.deepEqual({...record,followup:undefined},{...legacy,followup:undefined});assert.equal(saved.other,other);assert.equal(JSON.stringify(source),before);
 request.value.task='Changed after save';assert.equal(record.followup!.task,followup.task);
 const read=readIncidentFollowup(record)!;read.contact='Changed outside record';assert.equal(record.followup!.contact,followup.contact);assert.equal(readIncidentFollowup(legacy),null);assert.equal(readIncidentFollowup({...legacy,followup:{...followup,status:'invalid' as any}}),null);
 const outcome={...followup,status:'reviewed' as const,outcome:'PRIVATE_OUTCOME_631\nĐã nhận mã và biết việc cần bổ sung.'};
 const changed={...record,contact:'A different field changed',evidence:'New evidence',safe:true,completedSteps:[incident.steps[0]]};
 const reviewed=prepareIncidentFollowup('owner-a','owner-a',{...saved,[incident.id]:changed},{incidentId:incident.id,value:outcome,expected:{...followup}})[incident.id];assert.deepEqual(reviewed,{...changed,followup:outcome});
 const attached=prepareIncidentCapture('owner-a','owner-a',{[incident.id]:reviewed},{incidentId:incident.id,text:'Tool result',expected:reviewed.evidence,mode:'append'})[incident.id];assert.deepEqual(attached.followup,outcome);
 for(const [owner,currentOwner,tickets,payload] of [
  ['owner-a','owner-b',saved,{incidentId:incident.id,value:outcome,expected:followup}],
  ['owner-a','owner-a',saved,{incidentId:incident.id,value:outcome,expected:null}],
  ['owner-a','owner-a',{}, {incidentId:incident.id,value:followup,expected:null}],
  ['owner-a','owner-a',{[incident.id]:{...legacy,incidentId:'wrong'}},{incidentId:incident.id,value:followup,expected:null}],
  ['owner-a','owner-a',saved,{incidentId:'__proto__',value:followup,expected:null}],
  ['owner-a','owner-a',saved,{incidentId:incident.id,value:{...outcome,outcome:''},expected:followup}],
  ['owner-a','owner-a',saved,{incidentId:incident.id,value:{...followup,task:'x'.repeat(241)},expected:followup}],
 ] as const)assert.throws(()=>prepareIncidentFollowup(owner,currentOwner,tickets,payload as any));
 const privateText=incidentTicketText(incident,{...legacy,followup:outcome});for(const value of [legacy.evidence,legacy.contact,followup.task,followup.contact,outcome.outcome,INCIDENT_FOLLOWUP_STATUS.reviewed,...incident.steps])assert.ok(privateText.includes(value));assert.match(privateText,/Trạng thái: Phiếu đang mở/);assert.ok(!privateText.includes('Trạng thái: Bạn tự ghi nhận đang an toàn.'));
 for(const secret of ['PRIVATE_PENDING_TASK_829','PRIVATE_PENDING_CONTACT_182','PRIVATE_OUTCOME_631'])assert.equal(searchIncidentLibrary(secret,'all',{[incident.id]:{...legacy,followup:outcome}}).length,0);
 const editor:IncidentFollowupEditor={expected:followup,value:{...followup,task:'',status:'reviewed'}};
 const draft={...emptyIncidentWorkspace(incident.id),followup:editor},session=rememberIncidentWorkspace(createIncidentSession('owner-a'),'owner-a',incident.id,draft),snapshot=JSON.stringify(session);
 const restored=readIncidentWorkspace(session,'owner-a',incident.id)!;assert.deepEqual(restored.followup,editor);assert.equal(readIncidentWorkspace(session,'owner-b',incident.id),undefined);restored.followup!.value.contact='Changed cache copy';restored.followup!.expected!.task='Changed expected copy';assert.equal(JSON.stringify(session),snapshot);
 assert.equal(rememberIncidentWorkspace(session,'owner-a',incident.id,{...draft,followup:{...editor,value:{...editor.value,outcome:'x'.repeat(601)}}}),session);
 hooks.__resetHooks();let workspace:any;const detailProps={incident,tab:'ticket' as const,ticket:record,ready:true,initialWorkspace:readIncidentWorkspace(session,'owner-a',incident.id),onWorkspaceChange:(next:any)=>{workspace=next;},onTab:()=>{},onCreate:()=>{},onToggle:()=>{},onUpdate:()=>{},onSave:async()=>{},onDownload:()=>{},onHelp:()=>{},onDraft:()=>{},onNote:()=>{},onOpenTool:()=>{},onFollowupSave:()=>({ok:true,message:'saved'})};
 let detail=IncidentDetailPage(detailProps),board=nodes(detail).find(n=>n.type===IncidentFollowupBoard);assert.deepEqual(board.props.editing,editor);assert.deepEqual(board.props.followup,followup);board.props.onEditing(undefined);assert.equal(workspace.followup,undefined);assert.deepEqual(workspace.tool,draft.tool);
 hooks.__resetHooks();detail=IncidentDetailPage({...detailProps,tab:'guide'});assert.ok(text(detail).includes(followup.task));assert.ok(text(detail).includes('Chờ phản hồi'));

 for(const dark of [false,true]){
  hooks.__resetHooks();let saves=0;const messages:string[]=[];let current:IncidentTicket=legacy;
  const props:IncidentFollowupBoardProps={incident,branchId:book.branches[1].id,followup:null,ready:true,onEditing:value=>{props.editing=value;},onSave:r=>{saves++;current=prepareIncidentFollowup('a','a',{[incident.id]:current},{...r,incidentId:incident.id})[incident.id];props.followup=readIncidentFollowup(current);return {ok:true,message:'Đã lưu'};},onDraft:value=>messages.push(value)};
  const render=()=>{hooks.__beginRender();const tree=IncidentFollowupBoard(props),html=renderToStaticMarkup(<div className="iphone-shell" data-theme={dark?'dark':'light'}>{tree}</div>);assert.doesNotMatch(html,/role="dialog"|aria-modal|NaN|undefined/);renders++;return tree;};
  let tree=render();assert.equal(saves,0);assert.equal(props.editing,undefined);const suggestions=nodes(tree).filter(n=>n.type==='button'&&nodes(n).some(c=>c.type==='strong'));assert.equal(suggestions.length,3);assert.equal(suggestions.filter(n=>n.props['data-suggested']).length,1);
  for(let i=0;i<suggestions.length;i++){suggestions[i].props.onClick();actions++;assert.equal(props.editing!.value.task,copy.tasks[book.branches.findIndex(b=>b.id===suggestions[i].props['data-branch-id'])]);assert.equal(props.editing!.expected,null);assert.equal(saves,0);tree=render();button(tree,'Huỷ sửa').props.onClick();actions++;assert.equal(props.editing,undefined);tree=render();}
  button(tree,'Tự ghi việc khác').props.onClick();actions++;tree=render();button(tree,'Lưu việc theo dõi').props.onClick();actions++;assert.equal(saves,0);tree=render();assert.match(text(tree),/Ghi một việc cụ thể/);
  field(tree,'Việc cần kiểm tra lại').props.onChange({target:{value:followup.task}});actions++;tree=render();button(tree,'Chờ phản hồi').props.onClick();actions++;tree=render();field(tree,'Người hoặc nơi cần hỏi · tuỳ chọn').props.onChange({target:{value:followup.contact}});actions++;tree=render();
  const realSave=props.onSave;props.onSave=()=>{saves++;return {ok:false,message:'Chưa lưu được; giữ nháp.'};};tree=render();button(tree,'Lưu việc theo dõi').props.onClick();actions++;tree=render();assert.equal(saves,1);assert.deepEqual(props.editing!.value,followup);assert.match(text(tree),/Chưa lưu được; giữ nháp/);assert.equal(props.followup,null);
  props.onSave=realSave;tree=render();button(tree,'Lưu việc theo dõi').props.onClick();actions++;tree=render();assert.equal(saves,2);assert.equal(props.editing,undefined);assert.deepEqual(props.followup,followup);assert.equal(current.safe,legacy.safe);assert.deepEqual(current.completedSteps,legacy.completedSteps);assert.equal(current.evidence,legacy.evidence);
  assert.equal(messages.length,0);button(tree,'Soạn tin hỏi lại').props.onClick();actions++;assert.deepEqual(messages,[incidentFollowupMessage(incident,followup)]);assert.ok(messages[0].includes(followup.task)&&messages[0].includes(followup.contact));
  button(tree,'Ghi kết quả').props.onClick();actions++;tree=render();assert.equal(props.editing!.value.status,'reviewed');assert.deepEqual(props.editing!.expected,followup);button(tree,'Lưu việc theo dõi').props.onClick();actions++;tree=render();assert.equal(saves,2);assert.match(text(tree),/Ghi kết quả bạn đã kiểm tra/);
  field(tree,'Kết quả / phản hồi · cần ghi').props.onChange({target:{value:outcome.outcome}});actions++;tree=render();button(tree,'Lưu việc theo dõi').props.onClick();actions++;tree=render();assert.equal(saves,3);const savedValue=readIncidentFollowup(current)!;assert.equal(savedValue.status,'reviewed');assert.equal(savedValue.outcome,outcome.outcome);assert.deepEqual(props.followup,savedValue);assert.equal(current.safe,false);assert.deepEqual(current.completedSteps,legacy.completedSteps);assert.ok(!nodes(tree).some(n=>n.type==='button'&&text(n)==='Soạn tin hỏi lại'));
  button(tree,'Chỉnh sửa việc').props.onClick();actions++;tree=render();assert.deepEqual(props.editing!.value,props.followup);field(tree,'Việc cần kiểm tra lại').props.onChange({target:{value:'Nháp chưa lưu'}});actions++;tree=render();button(tree,'Huỷ sửa').props.onClick();actions++;tree=render();assert.deepEqual(props.followup,savedValue);assert.equal(saves,3);
  props.ready=false;tree=render();assert.ok(nodes(tree).filter(n=>n.type==='button').every(n=>n.props.disabled));button(tree,'Chỉnh sửa việc').props.onClick();actions++;assert.equal(props.editing,undefined);
  props.editing={expected:savedValue,value:{...savedValue}};tree=render();assert.ok(nodes(tree).filter(n=>n.type==='input'||n.type==='textarea').every(n=>n.props.disabled));button(tree,'Lưu việc theo dõi').props.onClick();actions++;assert.equal(saves,3);
 }
 const seed=incidentReminderSeed(incident,at,followup);assert.equal(seed.title,'Kiểm tra: '+followup.task.slice(0,140));assert.ok(seed.title.length<=150);assert.equal(seed.day,'2026-10-17');assert.equal(seed.time,'00:20');assert.equal(incidentReminderError(seed,at),'');assert.equal(incidentReminderSeed(incident,at,outcome).title,'Kiểm tra lại: '+incident.title);
 hooks.__resetHooks();const reminders:IncidentReminderDraft[]=[];const renderReminder=()=>{hooks.__beginRender();return IncidentReminderComposer({incident,followup,ready:true,now:()=>at,onReminder:value=>reminders.push(value)});};let composer=renderReminder();assert.equal(reminders.length,0);button(composer,'Đặt mốc trong Lịch').props.onClick();actions++;composer=renderReminder();assert.equal(field(composer,'Điều muốn kiểm tra').props.value,seed.title);assert.equal(reminders.length,0);assert.equal(field(composer,'Ngày').props.value,'');assert.equal(field(composer,'Giờ Việt Nam').props.value,'');button(composer,'Xem & lưu trong Lịch').props.onClick();assert.equal(reminders.length,0);field(composer,'Ngày').props.onChange({target:{value:seed.day}});composer=renderReminder();field(composer,'Giờ Việt Nam').props.onChange({target:{value:seed.time}});composer=renderReminder();button(composer,'Xem & lưu trong Lịch').props.onClick();actions+=3;assert.equal(reminders.length,1);assert.ok(validReminderHandoffId(reminders[0].id));const {id:submittedId,...submittedReminder}=reminders[0];assert.deepEqual(submittedReminder,seed);
}
const max:IncidentFollowup={task:'x'.repeat(240),contact:'y'.repeat(160),outcome:'z'.repeat(600),status:'waiting'};assert.ok(validIncidentFollowup(max));assert.ok(incidentFollowupMessage(INCIDENTS[0],max).length<3000);assert.equal(incidentReminderSeed(INCIDENTS[0],at,max).title.length,150);
console.log(`PASS: ${prompts} contextual prompts; ${renders} rendered controller states and ${actions} explicit actions across 12 incidents and both themes. Legacy data, immutable edits, stale/owner guards, draft retention, failure recovery, private search, independent safety, TXT and calendar handoffs verified. Browser layout and native focus remain unverified.`);
