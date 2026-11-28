import * as React from 'react';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {INCIDENTS} from '../content/incident-catalog';
import {INCIDENT_PLAYBOOKS} from '../content/incident-playbooks';
import {IncidentDetailPage} from '../components/incident-detail-page';
import {IncidentStageObstacles} from '../components/incident-stage-obstacles';
import {IncidentFollowupProposal} from '../components/incident-followup-proposal';
import {IncidentFollowupBoard} from '../components/incident-followup-board';
import {IncidentSituation} from '../components/incident-playbook-sections';
import {createIncidentSession,emptyIncidentWorkspace,readIncidentWorkspace,rememberIncidentWorkspace,incidentFollowupProposalDraft,prepareIncidentFollowupSave,type IncidentFollowupEditor,type IncidentWorkspace} from '../lib/incident-followup';
import {readIncidentFollowupProposal} from '../lib/incident-followup-proposal';
import {normalizeRecords} from '../lib/account-data.mjs';
import {searchIncidentLibrary} from '../lib/incident-search';
import {incidentText} from '../lib/tool-exports.mjs';
import type {IncidentTicket} from '../lib/incident-types';

const hooks=React as unknown as {__resetHooks:()=>void;__beginRender:()=>void;__captureEffects:()=>void;__runEffects:()=>Array<(()=>void)|undefined>};
const nodes=(t:any):any[]=>t==null||typeof t!=='object'?[]:Array.isArray(t)?t.flatMap(nodes):[t,...nodes(t.props?.children)];
const text=(t:any):string=>t==null||typeof t==='boolean'?'':Array.isArray(t)?t.map(text).join(''):typeof t==='object'?text(t.props?.children):String(t);
const button=(tree:any,label:string)=>{const n=nodes(tree).find(n=>n.type==='button'&&text(n).trim()===label);assert.ok(n,label);return n;};
const field=(tree:any,label:string)=>{const n=nodes(tree).find(n=>n.type==='label'&&text(n).trim()===label);assert.ok(n,label);return nodes(n).find(n=>['input','textarea'].includes(n.type));};
let renders=0,actions=0,cases=0;
for(const incident of INCIDENTS)for(const branch of INCIDENT_PLAYBOOKS[incident.id].branches)for(const obstacle of branch.obstacles!){
 cases++;const proposal={caseId:branch.id,obstacleId:obstacle.id},book=INCIDENT_PLAYBOOKS[incident.id],other=book.branches.find(b=>b.id!==branch.id)!;
 assert.deepEqual(readIncidentFollowupProposal(incident.id,proposal),proposal);
 for(const bad of [null,[],{}, {caseId:'unknown',obstacleId:obstacle.id},{caseId:branch.id,obstacleId:'unknown'},{...proposal,task:'injected'}])assert.equal(readIncidentFollowupProposal(incident.id,bad),undefined);
 const newDraft=incidentFollowupProposalDraft(incident.id,proposal,null);assert.equal(newDraft.value.caseId,branch.id);assert.equal(newDraft.value.task,'Xác nhận: '+obstacle.expect);assert.equal(newDraft.value.status,'todo');assert.equal(newDraft.value.contact,'');assert.equal(newDraft.value.outcome,'');assert.ok(newDraft.value.task.length<=240);assert.equal(newDraft.expected,null);
 for(const mode of ['new','empty','waiting','reviewed'] as const)for(const dark of [false,true]){
  hooks.__resetHooks();let session=createIncidentSession('owner-a'),records:Record<string,IncidentTicket>={},writes=0,saveWorks=true,owner='owner-a',lastRequest:IncidentFollowupEditor|undefined,returnedTarget:any;
  const old={task:'PRIVATE_PROPOSAL_OLD_TASK_441',contact:'PRIVATE_PROPOSAL_OLD_CONTACT_442',status:mode==='reviewed'?'reviewed' as const:'waiting' as const,outcome:'PRIVATE_PROPOSAL_OLD_OUTCOME_443',caseId:other.id};
  if(mode!=='new')records[incident.id]={incidentId:incident.id,caseId:other.id,completedSteps:[incident.steps[0]],safe:true,contact:'PRIVATE_PROPOSAL_RECORD_CONTACT_444',evidence:'PRIVATE_PROPOSAL_EVIDENCE_445',checkpoint:'PRIVATE_PROPOSAL_CHECKPOINT_446',...(['waiting','reviewed'].includes(mode)?{followup:{...old}}:{})};
  const initial=emptyIncidentWorkspace(incident.id,branch.id);initial.tool.message='PRIVATE_PROPOSAL_TOOL_447';
  const preexisting:IncidentFollowupEditor={expected:records[incident.id]?.followup?{...old}:null,value:{task:'PRIVATE_PROPOSAL_DRAFT_448',contact:'Nháp đầu mối',status:'todo',outcome:'Nháp phản hồi',caseId:other.id}};
  if(dark)initial.followup=preexisting;
  const before=JSON.stringify(records),beforeTool=JSON.stringify(initial.tool),beforeDraft=initial.followup?structuredClone(initial.followup):undefined;
  const props={incident,tab:'guide' as 'guide'|'ticket',ticket:records[incident.id] as IncidentTicket|undefined,ready:true,initialWorkspace:initial,onTab:(tab:'guide'|'ticket',caseId?:string,target?:any)=>{props.tab=tab;returnedTarget={caseId,target};},onCreate:()=>{throw new Error('proposal must not create an empty ticket');},onToggle:()=>{throw new Error('no legacy tick');},onUpdate:()=>{throw new Error('no record patch');},onSave:async()=>{},onDownload:()=>{},onHelp:()=>{},onDraft:()=>{},onNote:()=>{},onOpenTool:()=>{},onWorkspaceChange:(w:IncidentWorkspace)=>{const next=rememberIncidentWorkspace(session,'owner-a',incident.id,w);assert.notEqual(next,session);session=next;},onFollowupSave:(request:IncidentFollowupEditor)=>{
   lastRequest=request;try{const next=prepareIncidentFollowupSave('owner-a',owner,records,{...request,incidentId:incident.id});if(!saveWorks)return{ok:false,message:'Chưa lưu được. Nháp vẫn được giữ.'};records=next;props.ticket=records[incident.id];writes++;return{ok:true,message:'saved'};}catch(error){return{ok:false,message:(error as Error).message};}
  }};
  let tree:any,child:any;
  const render=()=>{hooks.__beginRender();renders++;tree=IncidentDetailPage(props);const element=nodes(tree).find(n=>n.type===IncidentFollowupProposal||n.type===IncidentFollowupBoard);child=element?(element.type===IncidentFollowupProposal?IncidentFollowupProposal(element.props):IncidentFollowupBoard(element.props)):undefined;return tree;};
  const track=()=>{const element=nodes(tree).find(n=>n.type===IncidentStageObstacles&&n.props.stage===obstacle.stage)!;const result=IncidentStageObstacles(element.props);const detail=nodes(result).find(n=>n.type==='details'&&text(n).includes(obstacle.title));button(detail,'Theo dõi điểm này').props.onClick();actions++;};
  props.ready=false;render();track();assert.equal(props.tab,'guide');assert.equal(Object.keys(session.entries).length,0);props.ready=true;render();track();render();assert.equal(props.tab,'ticket');assert.equal(JSON.stringify(records),before);assert.equal(writes,0);assert.ok(text(child).includes(newDraft.value.task));assert.ok(!nodes(tree).some(n=>n.props?.className==='incident-detail-record-fields'));
  const proposalBefore=readIncidentWorkspace(session,'owner-a',incident.id)!;assert.deepEqual(proposalBefore.proposal,proposal);assert.deepEqual(proposalBefore.followup,beforeDraft);
  const detached=readIncidentWorkspace(session,'owner-a',incident.id)!;detached.proposal!.obstacleId='changed';assert.deepEqual(readIncidentWorkspace(session,'owner-a',incident.id)!.proposal,proposal);assert.equal(readIncidentWorkspace(session,'owner-b',incident.id),undefined);
  // The complete review is escaped and remains a normal page in both themes.
  const reviewHtml=renderToStaticMarkup(<div className="iphone-shell" data-theme={dark?'dark':'light'}>{child}</div>);assert.ok(reviewHtml.includes('Chuẩn bị việc cần theo dõi'));assert.doesNotMatch(reviewHtml,/role="dialog"|aria-modal/);
  if(['waiting','reviewed'].includes(mode)){assert.ok(text(child).includes(old.task)&&text(child).includes(old.outcome));assert.ok(text(child).includes('Lưu thay việc hiện tại'));}
  if(dark){assert.ok(text(child).includes(preexisting.value.task));button(child,'Tiếp tục nháp đang có').props.onClick();actions++;render();assert.deepEqual(readIncidentWorkspace(session,'owner-a',incident.id)!.followup,preexisting);props.tab='guide';render();nodes(tree).find(n=>n.type===IncidentSituation).props.onSelect(branch.id);actions++;render();track();render();}
  button(child,'Về điểm vướng').props.onClick();actions++;render();assert.equal(props.tab,'guide');assert.deepEqual(returnedTarget,{caseId:branch.id,target:{stage:obstacle.stage,obstacleId:obstacle.id}});assert.deepEqual(readIncidentWorkspace(session,'owner-a',incident.id)!.followup,beforeDraft);assert.equal(JSON.stringify(records),before);
  track();render();props.ready=false;render();const disabled=button(child,dark?'Bỏ nháp cũ, dùng gợi ý mới':'Sửa gợi ý này');assert.equal(disabled.props.disabled,true);disabled.props.onClick();actions++;assert.equal(readIncidentWorkspace(session,'owner-a',incident.id)!.proposal?.obstacleId,obstacle.id);props.ready=true;render();
  button(child,dark?'Bỏ nháp cũ, dùng gợi ý mới':'Sửa gợi ý này').props.onClick();actions++;render();
  const draft=readIncidentWorkspace(session,'owner-a',incident.id)!.followup!;assert.equal(draft.value.task,newDraft.value.task);assert.equal(draft.value.caseId,branch.id);assert.equal(draft.value.contact,'');assert.equal(draft.value.outcome,'');assert.equal(draft.replacesCurrent,['waiting','reviewed'].includes(mode)?true:undefined);assert.equal(JSON.stringify(records),before);assert.equal(writes,0);
  // Editor drafts and replacement review metadata survive detours/remounts.
  props.initialWorkspace=readIncidentWorkspace(session,'owner-a',incident.id)!;hooks.__resetHooks();render();const board=nodes(tree).find(n=>n.type===IncidentFollowupBoard);assert.equal(board.props.creating,mode==='new');assert.equal(field(child,'Việc cần kiểm tra lại').props.value,newDraft.value.task);
  const label=draft.replacesCurrent?'Lưu thay việc hiện tại':mode==='new'?'Lưu việc & tạo phiếu':'Lưu việc theo dõi';
  saveWorks=false;button(child,label).props.onClick();actions++;render();assert.equal(JSON.stringify(records),before);assert.equal(writes,0);assert.ok(text(child).includes('Chưa lưu được'));assert.equal(readIncidentWorkspace(session,'owner-a',incident.id)!.followup!.value.task,newDraft.value.task);
  owner='owner-b';saveWorks=true;button(child,label).props.onClick();actions++;render();assert.equal(JSON.stringify(records),before);assert.ok(text(child).includes('Tài khoản'));owner='owner-a';
  if(records[incident.id]?.followup){records={...records,[incident.id]:{...records[incident.id],followup:{...old,outcome:'PRIVATE_NEWER_OUTCOME_449'}}};button(child,label).props.onClick();actions++;render();assert.equal(writes,0);assert.ok(text(child).includes('đã thay đổi'));records={...records,[incident.id]:{...records[incident.id],followup:{...old}}};}
  field(child,'Việc cần kiểm tra lại').props.onChange({target:{value:newDraft.value.task+' Đã sửa.'}});actions++;render();button(child,label).props.onClick();actions++;render();assert.equal(writes,1);assert.equal(readIncidentWorkspace(session,'owner-a',incident.id)!.followup,undefined);
  const saved=records[incident.id];assert.equal(saved.followup?.task,newDraft.value.task+' Đã sửa.');assert.equal(saved.followup?.caseId,branch.id);assert.equal(saved.caseId,branch.id);assert.equal(saved.followup?.status,'todo');assert.equal(saved.followup?.contact,'');assert.equal(saved.followup?.outcome,'');assert.equal(lastRequest?.replacesCurrent,draft.replacesCurrent);
  if(mode==='new'){assert.equal(saved.safe,false);assert.deepEqual(saved.completedSteps,[]);assert.equal(saved.contact,'');assert.equal(saved.evidence,'');assert.equal(saved.checkpoint,'');}
  else{assert.equal(saved.safe,true);assert.deepEqual(saved.completedSteps,[incident.steps[0]]);assert.equal(saved.contact,'PRIVATE_PROPOSAL_RECORD_CONTACT_444');assert.equal(saved.evidence,'PRIVATE_PROPOSAL_EVIDENCE_445');assert.equal(saved.checkpoint,'PRIVATE_PROPOSAL_CHECKPOINT_446');}
  assert.equal(JSON.stringify(readIncidentWorkspace(session,'owner-a',incident.id)!.tool),beforeTool);assert.equal(JSON.stringify(saved).includes('replacesCurrent'),false);assert.equal(JSON.stringify(saved).includes('obstacleId'),false);assert.equal(JSON.stringify(saved).includes('proposal'),false);
  const restored=JSON.parse(normalizeRecords({'ttl-os-incident-tickets':JSON.stringify(records)})['ttl-os-incident-tickets']);assert.deepEqual(restored,records);
  // A proposal and a separate unfinished editor never enter public exports or search.
  for(const secret of ['PRIVATE_PROPOSAL_DRAFT_448','PRIVATE_PROPOSAL_TOOL_447','PRIVATE_PROPOSAL_EVIDENCE_445']){assert.equal(searchIncidentLibrary(secret,'all',records).length,0);assert.ok(!incidentText(incident,book).includes(secret));}
 }
}
assert.equal(cases,72);
assert.throws(()=>incidentFollowupProposalDraft('unknown',{caseId:'a',obstacleId:'b'},null));
assert.throws(()=>prepareIncidentFollowupSave('a','b',{}, {incidentId:'rent',value:{task:'test',contact:'',status:'todo',outcome:''},expected:null}));
// The review's focus waits for route restoration and is cancelled when it leaves.
for(const cancel of [false,true]){
 hooks.__resetHooks();hooks.__captureEffects();let frames=new Map<number,()=>void>(),seq=0,focus=0,scroll=0,style:Record<string,string>={};
 Object.defineProperty(globalThis,'window',{configurable:true,value:{requestAnimationFrame:(fn:()=>void)=>{const id=++seq;frames.set(id,fn);return id;},cancelAnimationFrame:(id:number)=>frames.delete(id)}});
 const tree=IncidentFollowupProposal({incidentId:'rent',proposal:{caseId:'overdue',obstacleId:'deposit-promised'},current:null,ready:true,onUse:()=>{},onResume:()=>{},onCancel:()=>{}});
 nodes(tree).find(n=>n.type==='h2').props.ref.current={style,closest:()=>({querySelector:()=>({getBoundingClientRect:()=>({height:57.5})})}),focus:(options:any)=>{assert.deepEqual(options,{preventScroll:true});focus++;},scrollIntoView:(options:any)=>{assert.deepEqual(options,{block:'start',behavior:'auto'});scroll++;}};
 const cleanups=hooks.__runEffects(),frame=()=>{const batch=[...frames];frames.clear();for(const [,fn] of batch)fn();};frame();assert.equal(scroll,0);
 if(cancel)for(const cleanup of cleanups)cleanup?.();frame();assert.equal(scroll,cancel?0:1);assert.equal(focus,cancel?0:1);if(!cancel)assert.equal(style.scrollMarginTop,'74px');
}
delete(globalThis as any).window;
console.log(`PASS: all ${cases} clarification proposals, ${renders} controller states and ${actions} actions; explicit draft choice/replacement review, atomic first save, failure/stale/owner guards, session continuity, account normalization and private-work preservation. Browser layout and touch remain unverified.`);
