import * as React from 'react';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {IncidentDetailPage} from '../components/incident-detail-page';
import {IncidentReminderComposer} from '../components/incident-followup-tools';
import {DayWorkspace} from '../components/day-workspace';
import {CalendarWorkspace} from '../components/calendar-workspace';
import {LifeDialog} from '../components/life-dialog';
import {setReminderLife} from './reminder-life-fixture';
import {emptyDiary,type Reminder} from '../lib/everyday';
import {validEverydayRecord} from '../lib/everyday-records.mjs';
import {LIFE_KEYS} from '../lib/life-tools';
import {INCIDENTS} from '../content/incident-catalog';
import {INCIDENT_PLAYBOOKS} from '../content/incident-playbooks';
import {createIncidentSession,emptyIncidentWorkspace,readIncidentWorkspace,rememberIncidentWorkspace,selectIncidentBranch,type IncidentWorkspace,type IncidentReminderDraft} from '../lib/incident-followup';
import {reminderFromHandoff,validReminderHandoffId} from '../lib/reminder-handoff';
const hooks=React as unknown as {__resetHooks:()=>void;__beginRender:()=>void;__flushEffects:()=>void};
const nodes=(t:any):any[]=>t==null||typeof t!=='object'?[]:Array.isArray(t)?t.flatMap(nodes):[t,...nodes(t.props?.children)];
const text=(t:any):string=>t==null||typeof t==='boolean'?'':Array.isArray(t)?t.map(text).join(''):typeof t==='object'?text(t.props?.children):String(t);
const button=(tree:any,label:string)=>{const found=nodes(tree).find(n=>n.type==='button'&&text(n).trim()===label);assert.ok(found,label);return found;};
const field=(tree:any,label:string)=>{const found=nodes(tree).find(n=>n.type==='label'&&text(n).trim()===label);assert.ok(found,label);const input=nodes(found).find(n=>['input','textarea'].includes(n.type));assert.ok(input,label);return input;};
const at=Date.parse('2026-10-17T02:00:00+07:00');
let renders=0,actions=0;
for(const incident of INCIDENTS)for(const branch of INCIDENT_PLAYBOOKS[incident.id].branches)for(const dark of [false,true]){
 hooks.__resetHooks();let writes=0,now=at,session=createIncidentSession('reminder-owner');
 const initial=emptyIncidentWorkspace(incident.id,branch.id);initial.tool.message='PRIVATE_REMINDER_TOOL_901';
 let ticket={incidentId:incident.id,caseId:branch.id,completedSteps:[],contact:'PRIVATE_REMINDER_CONTACT_902',evidence:'PRIVATE_REMINDER_EVIDENCE_903',checkpoint:'',safe:false,followup:{caseId:branch.id,task:'Hỏi lại: '+branch.label,contact:'PRIVATE_REMINDER_HELPER_904',status:'waiting' as const,outcome:''}};
 const original=JSON.stringify(ticket),handoffs:IncidentReminderDraft[]=[],opened:(string|undefined)[]=[];
 const calendar={ready:true,reminders:[] as Reminder[],onOpen:(id?:string)=>opened.push(id)};
 const props={incident,tab:'ticket' as const,ticket,ready:true,calendar,initialWorkspace:initial,onTab:()=>{writes++;},onCreate:()=>{writes++;},onToggle:()=>{writes++;},onUpdate:()=>{writes++;},onSave:async()=>{writes++;},onDownload:()=>{writes++;},onHelp:()=>{writes++;},onDraft:()=>{writes++;},onNote:()=>{writes++;},onOpenTool:()=>{writes++;},onReminder:(draft:IncidentReminderDraft)=>handoffs.push(draft),onWorkspaceChange:(workspace:IncidentWorkspace)=>{session=rememberIncidentWorkspace(session,'reminder-owner',incident.id,workspace);}};
 let detail:any;
 const render=()=>{hooks.__beginRender();renders++;detail=IncidentDetailPage(props);const element=nodes(detail).find(n=>n.type===IncidentReminderComposer);assert.ok(element);return IncidentReminderComposer({...element.props,now:()=>now});};
 let tree=render();assert.equal(handoffs.length,0);button(tree,'Đặt mốc trong Lịch').props.onClick();actions++;tree=render();let draft=readIncidentWorkspace(session,'reminder-owner',incident.id)!.reminders![branch.id];assert.ok(validReminderHandoffId(draft.id));const id=draft.id!;assert.equal(draft.day,'');assert.equal(draft.time,'');
 for(const [label,value] of [['Điều muốn kiểm tra','PRIVATE_REMINDER_TITLE_905 · '+branch.label],['Ngày','2026-10-18'],['Giờ Việt Nam','09:25']]){field(tree,label).props.onChange({target:{value}});actions++;tree=render();}
 draft=readIncidentWorkspace(session,'reminder-owner',incident.id)!.reminders![branch.id];const beforeDraft=JSON.stringify(draft);
 button(tree,'Để sau').props.onClick();actions++;tree=render();assert.ok(!nodes(tree).some(n=>n.type==='input'));assert.ok(text(tree).includes('BẢN NHÁP TRONG PHIÊN NÀY'));assert.equal(JSON.stringify(readIncidentWorkspace(session,'reminder-owner',incident.id)!.reminders![branch.id]),beforeDraft);button(tree,'Tiếp tục đặt mốc').props.onClick();actions++;tree=render();assert.equal(field(tree,'Ngày').props.value,'2026-10-18');
 // Real parent wiring keeps the form after a full detail/composer remount.
 props.initialWorkspace=readIncidentWorkspace(session,'reminder-owner',incident.id)!;hooks.__resetHooks();tree=render();assert.equal(field(tree,'Điều muốn kiểm tra').props.value,draft.title);assert.equal(field(tree,'Giờ Việt Nam').props.value,'09:25');
 for(let n=0;n<2;n++){button(tree,'Xem & lưu trong Lịch').props.onClick();actions++;tree=render();}assert.deepEqual(handoffs,[draft,draft]);assert.notEqual(handoffs[0],draft);assert.equal(calendar.reminders.length,0,'handoff cannot save a reminder');
 // Current calendar data wins over a stale source draft, including edits and a disabled/past reminder.
 const saved={...reminderFromHandoff([],draft),title:'PRIVATE_CALENDAR_ACTUAL_906',day:'2026-10-16',time:'10:45',repeat:'weekly' as const,active:false,ack:'2026-10-16'};calendar.reminders=[saved];tree=render();assert.ok(text(tree).includes(saved.title));assert.ok(text(tree).includes('16/10/2026 · 10:45 · Đang tắt'));assert.ok(!nodes(tree).some(n=>n.type==='input'));button(tree,'Mở mốc này').props.onClick();actions++;assert.deepEqual(opened,[id]);assert.equal(handoffs.length,2);
 const html=renderToStaticMarkup(<div className="iphone-shell" data-theme={dark?'dark':'light'}>{tree}</div>);assert.ok(html.includes('MỐC ĐANG CÓ TRONG LỊCH'));assert.ok(!html.includes('PRIVATE_REMINDER_EVIDENCE_903'));assert.ok(!html.includes('PRIVATE_REMINDER_HELPER_904'));
 calendar.ready=false;tree=render();assert.ok(!text(tree).includes('MỐC ĐANG CÓ TRONG LỊCH'));assert.equal(button(tree,'Xem & lưu trong Lịch').props.disabled,true);button(tree,'Xem & lưu trong Lịch').props.onClick();actions++;assert.equal(handoffs.length,2);button(tree,'Mở Lịch để kiểm tra').props.onClick();actions++;assert.deepEqual(opened,[id,undefined]);calendar.ready=true;
 // Deletion is respected. A retained form is only a draft, and a past date must be corrected.
 calendar.reminders=[];now=Date.parse('2026-10-19T00:00:00+07:00');tree=render();button(tree,'Xem & lưu trong Lịch').props.onClick();actions++;tree=render();assert.ok(nodes(tree).some(n=>n.props?.role==='alert'));assert.equal(handoffs.length,2);assert.equal(calendar.reminders.length,0);
 field(tree,'Ngày').props.onChange({target:{value:'2026-10-20'}});actions++;tree=render();button(tree,'Xem & lưu trong Lịch').props.onClick();actions++;assert.equal(handoffs[2].id,id);
 calendar.reminders=[saved];tree=render();button(tree,'Đặt mốc khác').props.onClick();actions++;tree=render();const newer=readIncidentWorkspace(session,'reminder-owner',incident.id)!.reminders![branch.id];assert.ok(validReminderHandoffId(newer.id));assert.notEqual(newer.id,id);assert.equal(newer.day,'');assert.equal(newer.time,'');assert.deepEqual(calendar.reminders,[saved]);
 button(tree,'Bỏ bản nháp mốc này').props.onClick();actions++;tree=render();assert.ok(!readIncidentWorkspace(session,'reminder-owner',incident.id)!.reminders?.[branch.id]);assert.ok(button(tree,'Đặt mốc trong Lịch'));assert.equal(JSON.stringify(ticket),original);assert.equal(writes,0);assert.equal(readIncidentWorkspace(session,'other-owner',incident.id),undefined);
 // Keep drafts for distinct known cases (and a legacy unlinked ticket), never use another case's form.
 let workspace=readIncidentWorkspace(session,'reminder-owner',incident.id)!;workspace={...workspace,reminders:{[branch.id]:draft,unlinked:{...draft,title:'PRIVATE_UNLINKED_907'}}};session=rememberIncidentWorkspace(session,'reminder-owner',incident.id,workspace);
 const other=INCIDENT_PLAYBOOKS[incident.id].branches.find(v=>v.id!==branch.id)!;const changed=selectIncidentBranch(incident.id,readIncidentWorkspace(session,'reminder-owner',incident.id)!,other.id);assert.equal(changed.reminders?.[other.id],undefined);assert.deepEqual(changed.reminders?.[branch.id],draft);
 const defensive=readIncidentWorkspace(session,'reminder-owner',incident.id)!;defensive.reminders![branch.id].title='MUTATED';assert.equal(readIncidentWorkspace(session,'reminder-owner',incident.id)!.reminders![branch.id].title,draft.title);
 for(const reminders of [{foreign:draft},{[branch.id]:{...draft,id:'not-a-uuid'}},{[branch.id]:{...draft,title:'x'.repeat(151)}},{[branch.id]:{...draft,day:'x'.repeat(11)}},{[branch.id]:{...draft,time:'x'.repeat(6)}}])assert.equal(rememberIncidentWorkspace(session,'reminder-owner',incident.id,{...workspace,reminders}),session);
 assert.deepEqual(readIncidentWorkspace(createIncidentSession('new-owner'),'new-owner',incident.id),undefined);
}
// Exercise the actual Calendar controller, including explicit save, cancellation, failures and identity reuse.
const life={ready:true,conflicts:{} as Record<string,boolean>,localError:'',activityError:'',values:{diary:emptyDiary()},set:(group:string,value:any)=>{assert.equal(group,'diary');if(!saveWorks)return false;assert.ok(validEverydayRecord(LIFE_KEYS.diary,value));life.values.diary=value;saveCount++;return true;}};
let saveWorks=true,saveCount=0,handled=0,notifications:string[]=[];setReminderLife(life);
const base={id:'49d9cdcb-374e-4bcb-9480-326687f19c3a',title:'PRIVATE_CALENDAR_HANDOFF_908',day:'2026-10-20',time:'12:30'};
const dayProps={Picks:()=>null,items:[],onChange:()=>true,onOpenTasks:()=>{},onCapture:()=>{},notify:(value:string)=>notifications.push(value),onOpenAction:()=>{},onEnergy:()=>{},onProfile:()=>{},energy:'medium' as const,now:new Date(at),ready:true,timeBudget:'10',focusArea:'',supportStyle:'',useHistory:false,initial:'reminders',initialReminderDraft:{...base,nonce:1},onDraftHandled:()=>{handled++;}};
hooks.__resetHooks();const renderDay=()=>{hooks.__beginRender();renders++;let tree=DayWorkspace(dayProps);hooks.__flushEffects();hooks.__beginRender();renders++;tree=DayWorkspace(dayProps);hooks.__flushEffects();return tree;};
let day=renderDay();assert.equal(handled,1);assert.equal(saveCount,0);assert.equal(field(day,'Điều muốn nhớ').props.value,base.title);const dialog=nodes(day).find(n=>n.type===LifeDialog&&n.props.title==='Lời nhắc của bạn');assert.ok(dialog);dialog.props.onClose();actions++;day=renderDay();assert.equal(life.values.diary.reminders.length,0);
dayProps.initialReminderDraft={...base,nonce:2};day=renderDay();saveWorks=false;button(day,'Lưu lời nhắc').props.onClick();actions++;day=renderDay();assert.ok(nodes(day).some(n=>n.type===LifeDialog&&n.props.title==='Lời nhắc của bạn'));assert.equal(saveCount,0);assert.equal(life.values.diary.reminders.length,0);saveWorks=true;button(day,'Lưu lời nhắc').props.onClick();actions++;day=renderDay();assert.equal(saveCount,1);assert.equal(life.values.diary.reminders.length,1);assert.equal(life.values.diary.reminders[0].id,base.id);
life.values.diary={...life.values.diary,reminders:[{...life.values.diary.reminders[0],title:'PRIVATE_CALENDAR_EDITED_909',day:'2026-10-21',time:'11:20',active:false,repeat:'weekly'}]};dayProps.initialReminderDraft={...base,nonce:3};day=renderDay();assert.equal(field(day,'Điều muốn nhớ').props.value,'PRIVATE_CALENDAR_EDITED_909');assert.equal(field(day,'Ngày').props.value,'2026-10-21');assert.equal(field(day,'Bật trong danh sách nhắc').props.checked,false);button(day,'Lưu lời nhắc').props.onClick();actions++;day=renderDay();assert.equal(life.values.diary.reminders.length,1,'repeated handoff must update the same record');assert.equal(life.values.diary.reminders[0].repeat,'weekly');
life.conflicts.diary=true;dayProps.initialReminderDraft={...base,nonce:4};day=renderDay();const consumed=handled;assert.ok(!nodes(day).some(n=>n.type===LifeDialog&&n.props.title==='Lời nhắc của bạn'));life.conflicts.diary=false;day=renderDay();assert.equal(handled,consumed+1);assert.equal(field(day,'Điều muốn nhớ').props.value,'PRIVATE_CALENDAR_EDITED_909');assert.equal(life.values.diary.reminders.length,1);
// The stable handoff identity is exact; a matching title alone is never a deduplication key.
assert.equal(reminderFromHandoff(life.values.diary.reminders,{...base,title:'stale',day:'',time:''}).title,'PRIVATE_CALENDAR_EDITED_909');
let generated=0;const other=reminderFromHandoff(life.values.diary.reminders,{title:base.title,day:base.day,time:base.time},()=>{generated++;return '5f8955f6-7562-4cdc-82af-d531546c9903';});assert.equal(generated,1);assert.notEqual(other.id,base.id);assert.equal(life.values.diary.reminders.length,1);
for(const patch of [{id:'bad'},{title:''},{title:'x'.repeat(151)},{day:'2026-02-30'},{time:'24:00'},{day:null},{time:1234}])assert.throws(()=>reminderFromHandoff([],{...base,...patch} as any));
assert.ok(nodes(day).some(n=>n.type===CalendarWorkspace));assert.equal(notifications.length,0);
console.log(`PASS: 36 case-bound reminder drafts in both themes, ${renders} SSR/controller states and ${actions} explicit actions; owner isolation, defensive copies, real Calendar save/cancel/failure, current saved values, identity reuse, deletion, readiness/conflict and past-date handling. Browser layout and native date/focus remain unverified.`);
