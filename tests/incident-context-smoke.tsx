import * as React from 'react';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {INCIDENTS} from '../content/incident-catalog';
import {INCIDENT_PLAYBOOKS} from '../content/incident-playbooks';
import {INCIDENT_CASE_MESSAGES} from '../content/incident-messages';
import {INCIDENT_FOLLOWUPS} from '../content/incident-followups';
import {INCIDENT_CASE_IDS,incidentTicketCaseId,validIncidentCaseId} from '../lib/incident-context-record.mjs';
import {normalizeRecords} from '../lib/account-data.mjs';
import {incidentTicketCase,incidentBranchBook} from '../lib/incident-branch';
import {createIncidentSession,emptyIncidentWorkspace,incidentWorkspaceForRoute,rememberIncidentWorkspace,readIncidentWorkspace,prepareIncidentCreate,prepareIncidentCapture,prepareIncidentFollowup,readIncidentFollowup,incidentTicketText,incidentFollowupMessage,type IncidentWorkspace,type IncidentCaptureRequest} from '../lib/incident-followup';
import {sameIncidentFollowup} from '../lib/incident-followup-record.mjs';
import {incidentTicketEntries} from '../lib/incident-tickets';
import {searchIncidentLibrary} from '../lib/incident-search';
import {IncidentDetailPage} from '../components/incident-detail-page';
import {IncidentCaseContext} from '../components/incident-case-context';
import {IncidentFollowupBoard,type IncidentFollowupBoardProps} from '../components/incident-followup-board';
import {IncidentToolbox,type IncidentToolboxProps} from '../components/incident-toolbox';
import {IncidentCaptureReview} from '../components/incident-followup-tools';
import {IncidentTicketShelf} from '../components/incident-ticket-shelf';
import {IncidentSearchContent} from '../components/incident-search-dialog';
import type {IncidentTicket,IncidentFollowup} from '../lib/incident-types';
const hooks=React as unknown as {__resetHooks:()=>void;__beginRender:()=>void};
const nodes=(t:any):any[]=>t==null||typeof t!=='object'?[]:Array.isArray(t)?t.flatMap(nodes):[t,...nodes(t.props?.children)];
const text=(t:any):string=>t==null||typeof t==='boolean'?'':Array.isArray(t)?t.map(text).join(''):typeof t==='object'?text(t.props?.children):String(t);
const button=(t:any,label:string)=>{const n=nodes(t).find(n=>n.type==='button'&&text(n).trim()===label);assert.ok(n,label);return n;};
const select=(t:any)=>{const n=nodes(t).find(n=>n.type==='select');assert.ok(n);return n;};
const key='ttl-os-incident-tickets';let states=0,actions=0,cases=0;
const render=(tree:any,dark=false)=>{states++;const html=renderToStaticMarkup(<div className="iphone-shell" data-theme={dark?'dark':'light'}><div className="mini-app-screen app-incident">{tree}</div></div>);assert.doesNotMatch(html,/NaN|undefined|role="dialog"/);return html;};
const detailProps={ready:true,onTab:()=>{},onCreate:()=>{},onToggle:()=>{},onUpdate:()=>{},onSave:async()=>{},onDownload:()=>{},onHelp:()=>{},onDraft:()=>{},onNote:()=>{},onOpenTool:()=>{}};
for(const incident of INCIDENTS){
 const book=INCIDENT_PLAYBOOKS[incident.id];assert.deepEqual(INCIDENT_CASE_IDS[incident.id],book.branches.map(b=>b.id),'shared account registry must match the current content');
 const legacy:IncidentTicket={incidentId:incident.id,completedSteps:[incident.steps[0]],contact:'PRIVATE_CONTEXT_CONTACT_701',evidence:'PRIVATE_CONTEXT_EVIDENCE_701',checkpoint:'Ngày mai',safe:true};
 const legacyBefore=JSON.stringify(legacy);assert.equal(incidentTicketCaseId(legacy),undefined);assert.equal(incidentTicketCase(legacy),undefined);assert.equal(readIncidentFollowup(legacy),null);
 for(const [index,branch] of book.branches.entries()){
  cases++;const other=book.branches[(index+1)%3];
  assert.ok(validIncidentCaseId(incident.id,branch.id));assert.ok(!validIncidentCaseId('__proto__',branch.id));
  const created=prepareIncidentCreate('a','a',{}, {incidentId:incident.id,caseId:branch.id}),ticket=created[incident.id];assert.equal(ticket.caseId,branch.id);assert.deepEqual(ticket.completedSteps,[]);assert.equal(ticket.safe,false);assert.equal(ticket.evidence,'');assert.equal(ticket.checkpoint,'');assert.equal(prepareIncidentCreate('a','a',created,{incidentId:incident.id,caseId:other.id}),created,'opening an existing ticket does not relabel it');
  const roundTrip=JSON.parse(normalizeRecords({[key]:JSON.stringify(created)})[key])[incident.id] as IncidentTicket;assert.deepEqual(roundTrip,ticket);assert.equal(incidentWorkspaceForRoute(createIncidentSession('a'),'a',incident.id,'ticket',roundTrip).branchId,branch.id);assert.equal(incidentTicketCase(roundTrip)?.id,branch.id);
  const context=emptyIncidentWorkspace(incident.id,other.id);context.tool.message='PRIVATE_CONTEXT_OTHER_DRAFT_702';context.views={[other.id]:{stages:[1],tool:true,message:true,related:false}};
  const session=rememberIncidentWorkspace(createIncidentSession('a'),'a',incident.id,context),snapshot=JSON.stringify(session),route=incidentWorkspaceForRoute(session,'a',incident.id,'ticket',roundTrip);assert.equal(route.branchId,branch.id);assert.equal(route.drafts?.[other.id].message,context.tool.message);assert.deepEqual(route.views,context.views);assert.equal(JSON.stringify(session),snapshot);
  const savedSession=rememberIncidentWorkspace(session,'a',incident.id,route),search=incidentWorkspaceForRoute(savedSession,'a',incident.id,'guide',roundTrip,other.id);assert.equal(search.branchId,other.id);assert.equal(search.tool.message,context.tool.message);assert.equal(incidentWorkspaceForRoute(session,'a',incident.id,'guide',roundTrip).branchId,other.id,'continue reading a different case in the current guide session');
  const freshGuide=incidentWorkspaceForRoute(createIncidentSession('a'),'a',incident.id,'guide',roundTrip);assert.equal(freshGuide.branchId,branch.id,'first guide entry can resume saved context');assert.equal(incidentWorkspaceForRoute(session,'b',incident.id,'ticket',roundTrip).tool.message,INCIDENT_CASE_MESSAGES[incident.id][book.branches[0].id].draft,'foreign session is not reused');
  const followup:IncidentFollowup={task:'PRIVATE_CONTEXT_TASK_703',contact:'PRIVATE_CONTEXT_HELPER_704',status:'waiting',outcome:'PRIVATE_CONTEXT_RESPONSE_705',caseId:other.id};
  const linked=prepareIncidentFollowup('a','a',created,{incidentId:incident.id,value:followup,expected:null})[incident.id];assert.equal(linked.caseId,other.id);assert.equal(linked.followup?.caseId,other.id);assert.equal(incidentWorkspaceForRoute(createIncidentSession('a'),'a',incident.id,'ticket',linked).branchId,other.id);
  const mixed={...linked,caseId:branch.id};assert.equal(incidentTicketCaseId(mixed),other.id,'saved follow-up context wins over the original creation context');
  assert.equal(incidentTicketEntries([incident.id],{[incident.id]:mixed})[0].caseLabel,other.label);
  const stale={...followup,caseId:branch.id};assert.ok(!sameIncidentFollowup(followup,stale));assert.throws(()=>prepareIncidentFollowup('a','a',{[incident.id]:mixed},{incidentId:incident.id,value:{...followup,outcome:'Changed'},expected:stale}),/thay đổi/);
  const retained=prepareIncidentCapture('a','a',{[incident.id]:mixed},{incidentId:incident.id,text:'A reviewed result for '+branch.label,caseId:branch.id,expected:mixed.evidence,mode:'append'})[incident.id];assert.equal(retained.caseId,branch.id);assert.deepEqual(retained.followup,followup);assert.equal(incidentTicketCaseId(retained),other.id);
  const legacyCapture=prepareIncidentCapture('a','a',{[incident.id]:legacy},{incidentId:incident.id,text:'Selected tool result',caseId:branch.id,expected:legacy.evidence,mode:'append'})[incident.id];assert.equal(legacyCapture.caseId,undefined,'do not silently attach a new case to old evidence');
  const captured=prepareIncidentCapture('a','a',{}, {incidentId:incident.id,text:'Reviewed result',caseId:branch.id,expected:null,mode:'append'})[incident.id];assert.equal(captured.caseId,branch.id);
  const cleared=prepareIncidentFollowup('a','a',{[incident.id]:mixed},{incidentId:incident.id,value:{...followup,caseId:undefined},expected:followup})[incident.id];assert.equal(cleared.caseId,undefined);assert.equal(cleared.followup?.caseId,undefined);assert.equal(incidentTicketCaseId(cleared),undefined);assert.equal(cleared.followup?.task,followup.task);assert.equal(cleared.safe,mixed.safe);
  const malformed={...legacy,caseId:'foreign-case',followup:{...followup,caseId:'foreign-case'}},normalized=JSON.parse(normalizeRecords({[key]:JSON.stringify({[incident.id]:malformed})})[key])[incident.id];assert.deepEqual(normalized,{...legacy,followup:{task:followup.task,contact:followup.contact,status:followup.status,outcome:followup.outcome}});assert.deepEqual(readIncidentFollowup(malformed),normalized.followup);
  for(const payload of [{incidentId:incident.id,caseId:'unknown'}, {incidentId:'__proto__',caseId:branch.id}])assert.throws(()=>prepareIncidentCreate('a','a',{},payload));
  assert.throws(()=>prepareIncidentCreate('a','b',{}, {incidentId:incident.id,caseId:branch.id}),/Tài khoản/);assert.throws(()=>prepareIncidentCapture('a','a',{}, {incidentId:incident.id,text:'x',caseId:'wrong',expected:null,mode:'append'}));assert.throws(()=>prepareIncidentFollowup('a','a',created,{incidentId:incident.id,value:{...followup,caseId:'wrong'},expected:null}));
  const txt=incidentTicketText(incident,mixed);assert.ok(txt.includes('TÌNH HUỐNG ĐÃ CHỌN\n'+other.label));assert.ok(txt.includes(legacy.contact)===false);assert.ok(incidentFollowupMessage(incident,followup).includes(other.label));assert.ok(!incidentTicketText(incident,legacy).includes('TÌNH HUỐNG ĐÃ CHỌN\n'+branch.label));
  for(const dark of [false,true]){
   const opened:any[]=[];const tree=IncidentCaseContext({ticket:mixed,onGuide:id=>opened.push(id)}),html=render(tree,dark);assert.ok(html.includes(other.label.replaceAll('&','&amp;')));assert.ok(!html.includes(followup.task));assert.equal(opened.length,0);button(tree,'Mở hướng dẫn này').props.onClick();actions++;assert.deepEqual(opened,[other.id]);
   const shelf=IncidentTicketShelf({ticketIds:[incident.id],tickets:{[incident.id]:mixed},filter:'all',ready:true,onFilter:()=>{},onOpen:()=>{},onChooseIncident:()=>{}});const shelfHtml=render(shelf,dark);assert.ok(shelfHtml.includes(other.label.replaceAll('&','&amp;')));assert.ok(!shelfHtml.includes(followup.contact)&&!shelfHtml.includes(followup.outcome));
   hooks.__resetHooks();const page=IncidentDetailPage({...detailProps,incident,tab:'ticket',ticket:mixed,onFollowupSave:()=>({ok:true,message:'saved'})});render(page,dark);const board=nodes(page).find(n=>n.type===IncidentFollowupBoard);assert.equal(board.props.branchId,other.id);assert.equal(nodes(page).find(n=>n.type===IncidentCaseContext).props.ticket,mixed);
   hooks.__resetHooks();let createdCase='';const guide=IncidentDetailPage({...detailProps,incident,tab:'guide',initialWorkspace:emptyIncidentWorkspace(incident.id,branch.id),onCreate:id=>{createdCase=id||'';}});button(guide,'Tạo phiếu theo dõi').props.onClick();actions++;assert.equal(createdCase,branch.id);
   hooks.__resetHooks();const calls:any[]=[],props:IncidentFollowupBoardProps={incident,branchId:branch.id,followup:null,ready:true,onEditing:value=>{props.editing=value;},onSave:()=>({ok:true,message:'saved'}),onDraft:(value,scenario)=>calls.push({value,scenario})};
   const draw=()=>{hooks.__beginRender();const tree=IncidentFollowupBoard(props);render(tree,dark);return tree;};let form=draw();nodes(form).find(n=>n.props?.['data-branch-id']===branch.id).props.onClick();actions++;form=draw();assert.equal(select(form).props.value,branch.id);assert.equal(props.editing?.value.caseId,branch.id);assert.equal(props.editing?.value.task,INCIDENT_FOLLOWUPS[incident.id].tasks[index]);let saves=0;props.onSave=request=>{saves++;assert.equal(request.value.caseId,branch.id);props.followup=request.value;return {ok:true,message:'saved'};};form=draw();button(form,'Lưu việc theo dõi').props.onClick();actions++;form=draw();assert.equal(saves,1);assert.equal(props.followup?.caseId,branch.id);
   props.followup={...followup,caseId:branch.id};form=draw();button(form,'Soạn tin hỏi lại').props.onClick();actions++;assert.equal(calls[0].scenario,INCIDENT_CASE_MESSAGES[incident.id][branch.id].scenario);assert.ok(calls[0].value.includes(branch.label));
   button(form,'Chỉnh sửa việc').props.onClick();actions++;form=draw();const beforeEdit=JSON.stringify(props.followup);select(form).props.onChange({target:{value:other.id}});actions++;form=draw();assert.equal(props.editing?.value.caseId,other.id);assert.equal(JSON.stringify(props.followup),beforeEdit);button(form,'Huỷ sửa').props.onClick();actions++;form=draw();assert.equal(JSON.stringify(props.followup),beforeEdit);
   button(form,'Chỉnh sửa việc').props.onClick();actions++;form=draw();select(form).props.onChange({target:{value:''}});actions++;form=draw();assert.equal(props.editing?.value.caseId,undefined);assert.ok(Object.hasOwn(props.editing!.value,'caseId'));props.ready=false;form=draw();assert.equal(select(form).props.disabled,true);
  }
  // A confirmed tool result carries its displayed case, never a case guessed from entered text.
  hooks.__resetHooks();const workspace=emptyIncidentWorkspace(incident.id,branch.id),tool=incidentBranchBook(book,branch.id).tool;
  if(tool.kind==='record')workspace.tool.values={[tool.fields![0].id]:'PRIVATE_REVIEWED_CASE_706'};
  else if(tool.kind==='quote')workspace.tool.values={fee0:'100',fee1:'200',fee2:'0'};
  else if(tool.kind==='budget')workspace.tool.values={cash:'100',food:'100',travel:'0',essential:'0'};
  else if(tool.kind==='rent')workspace.tool.values={due:'100',cash:'100',reserve:'0'};
  else if(tool.kind==='bill')workspace.tool.values={previous:'1',current:'2',price:'100',fees:'0',billed:'100'};
  const keptRequests:Omit<IncidentCaptureRequest,'incidentId'>[]=[];const tp:IncidentToolboxProps={incident,book,branchId:branch.id,workspace:workspace.tool,ready:true,onWorkspace:()=>{},onDraft:()=>{},onNote:()=>{},onOpenTool:()=>{},onKeep:request=>{keptRequests.push(request);return {ok:true,message:'saved'};}};
  const toolTree=()=>{hooks.__beginRender();return IncidentToolbox(tp);};let t=toolTree();assert.equal(keptRequests.length,0);button(t,'Giữ vào phiếu').props.onClick();actions++;t=toolTree();nodes(t).find(n=>n.type===IncidentCaptureReview).props.onConfirm();actions++;assert.equal(keptRequests.length,1);const kept=keptRequests[0];assert.equal(kept.caseId,branch.id);assert.ok(kept.text.includes(branch.label));
  const result=searchIncidentLibrary(incident.title,'tickets',{[incident.id]:mixed}).find(r=>r.id==='ticket:'+incident.id);assert.ok(result&&result.description.includes(other.label));
 }
 const legacyContext=IncidentCaseContext({ticket:legacy,onGuide:()=>{}});assert.ok(text(legacyContext).includes('Chưa chọn trường hợp'));render(legacyContext);assert.equal(JSON.stringify(legacy),legacyBefore);
 for(const secret of ['PRIVATE_CONTEXT_CONTACT_701','PRIVATE_CONTEXT_EVIDENCE_701','PRIVATE_CONTEXT_TASK_703','PRIVATE_REVIEWED_CASE_706'])assert.equal(searchIncidentLibrary(secret,'all',{[incident.id]:legacy}).length,0);
}
// No inference from legacy text, even if it contains exact public case labels.
const old:IncidentTicket={incidentId:'rent',completedSteps:[],contact:'',evidence:'Cọc chưa được hoàn. Hóa đơn bất thường.',checkpoint:'',safe:false};assert.equal(incidentTicketCaseId(old),undefined);
const record={...old,caseId:'overdue'};let opened:any;const results=IncidentSearchContent({query:'hoàn cọc',filter:'tickets',tickets:{rent:record},onQuery:()=>{},onFilter:()=>{},onClear:()=>{},onIncident:(incident,tab,requested)=>{opened=incidentWorkspaceForRoute(createIncidentSession('a'),'a',incident.id,tab,record,requested);},onTool:()=>{}});nodes(results).find(n=>n.props?.['data-search-id']==='ticket:rent').props.onClick();actions++;assert.equal(opened.branchId,'overdue');
console.log(`PASS: ${cases} saved case contexts, durable normalization and fresh-session resume; exact search/guide/capture links, owner and stale guards, optional unlinking, archived private drafts, all writing scenarios, ${states} SSR/controller states and ${actions} explicit actions. Native browser layout/select/focus remains unverified.`);
