import * as React from 'react';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {INCIDENTS} from '../content/incident-catalog';
import {INCIDENT_PLAYBOOKS} from '../content/incident-playbooks';
import {IncidentDetailPage} from '../components/incident-detail-page';
import {IncidentStageObstacles} from '../components/incident-stage-obstacles';
import {IncidentSituation} from '../components/incident-playbook-sections';
import {IncidentSearchContent} from '../components/incident-search-dialog';
import {searchIncidentLibrary,normalizeIncidentQuery} from '../lib/incident-search';
import {incidentGuideLaunchForOwner,incidentGuideTargetKey,prepareIncidentGuideTarget,readIncidentGuideTarget,type IncidentGuideLaunch,type IncidentGuideTarget} from '../lib/incident-guide-target';
import {createIncidentSession,emptyIncidentWorkspace,incidentWorkspaceForRoute,readIncidentWorkspace,rememberIncidentWorkspace,selectIncidentBranch,type IncidentWorkspace} from '../lib/incident-followup';
import type {Incident} from '../lib/incident-types';

const hooks=React as unknown as {__resetHooks:()=>void;__beginRender:()=>void;__flushEffects:()=>void;__replayEffects:()=>void;__unmount:()=>void};
const nodes=(tree:any):any[]=>tree==null||typeof tree!=='object'?[]:Array.isArray(tree)?tree.flatMap(nodes):[tree,...nodes(tree.props?.children)];
const text=(tree:any):string=>tree==null||typeof tree==='boolean'?'':Array.isArray(tree)?tree.map(text).join(''):typeof tree==='object'?text(tree.props?.children):String(tree);
let renders=0,actions=0,queries=0,landings=0,seq=0;
const baseProps={ready:true,onTab:()=>{},onCreate:()=>{},onToggle:()=>{},onUpdate:()=>{},onSave:async()=>{},onDownload:()=>{},onHelp:()=>{},onDraft:()=>{},onNote:()=>{},onOpenTool:()=>{}};

function controller(incident:Incident,caseId:string,target:IncidentGuideTarget,motion:'normal'|'system'|'app'){
 hooks.__resetHooks();const book=INCIDENT_PLAYBOOKS[incident.id],other=book.branches.find(b=>b.id!==caseId)!,selected=book.branches.find(b=>b.id===caseId)!;
 let workspace=emptyIncidentWorkspace(incident.id,caseId);workspace.tool.message='PRIVATE_SEARCH_DRAFT_351';
 workspace.views={[caseId]:{stages:[0],tool:false,message:false,related:true}};
 workspace=selectIncidentBranch(incident.id,workspace,other.id);workspace.tool.message='PRIVATE_SEARCH_OTHER_352';workspace=selectIncidentBranch(incident.id,workspace,caseId);
 workspace=prepareIncidentGuideTarget(incident.id,workspace,target);const original=JSON.stringify(workspace),privateBefore=JSON.stringify({tool:workspace.tool,drafts:workspace.drafts});
 let session=rememberIncidentWorkspace(createIncidentSession('owner-a'),'owner-a',incident.id,workspace),writes=0,handled:number[]=[],focus:string[]=[],scroll:{target:string;options:any}[]=[],frames=new Map<number,()=>void>(),frameId=0,position=0;
 const launch:IncidentGuideLaunch={owner:'owner-a',incidentId:incident.id,caseId,nonce:++seq,target};
 const ticket={incidentId:incident.id,caseId:other.id,completedSteps:[],contact:'PRIVATE_SEARCH_CONTACT_353',evidence:'PRIVATE_SEARCH_EVIDENCE_354',checkpoint:'',safe:false},ticketBefore=JSON.stringify(ticket);
 const props={...baseProps,incident,tab:'guide' as 'guide'|'ticket',ready:motion==='normal',ticket,initialWorkspace:workspace,guideLaunch:incidentGuideLaunchForOwner(launch,'owner-a'),onGuideLaunchHandled:(nonce:number)=>{handled.push(nonce);if(props.guideLaunch?.nonce===nonce)props.guideLaunch=undefined;},onWorkspaceChange:(value:IncidentWorkspace)=>{const next=rememberIncidentWorkspace(session,'owner-a',incident.id,value);assert.notEqual(next,session);session=next;},onUpdate:()=>{writes++;},onCreate:()=>{writes++;},onToggle:()=>{writes++;},onDraft:()=>{writes++;},onNote:()=>{writes++;},onOpenTool:()=>{writes++;}};
 Object.defineProperty(globalThis,'window',{configurable:true,value:{requestAnimationFrame:(fn:()=>void)=>{const id=++frameId;frames.set(id,fn);return id;},cancelAnimationFrame:(id:number)=>frames.delete(id),matchMedia:()=>({matches:motion==='system'})}});
 let tree:any,full:any[]=[],styles:Record<string,Record<string,string>>={};
 const render=()=>{
  hooks.__beginRender();renders++;tree=IncidentDetailPage(props);full=[...nodes(tree),...nodes(tree).filter(n=>n.type===IncidentStageObstacles).flatMap(n=>nodes(IncidentStageObstacles(n.props)))];
  tree.props.ref.current={ownerDocument:{documentElement:{dataset:{reduceMotion:motion==='app'?'true':'false'}}},querySelector:(selector:string)=>{
   if(selector==='.incident-detail-tabs')return{getBoundingClientRect:()=>({height:62.4})};
   const key=selector.match(/^\[data-il-target="([^"]+)"\]$/)?.[1];if(!key||!full.some(n=>n.props?.['data-il-target']===key))return null;
   return {style:styles[key]??=( {}),focus:()=>focus.push(key),scrollIntoView:(options:any)=>{scroll.push({target:key,options});position=777;}};
  }};
  nodes(tree).find(n=>n.type==='h1').props.ref.current={focus:()=>focus.push('page-title')};
  return tree;
 };
 const flush=()=>hooks.__flushEffects(),frame=()=>{const batch=[...frames];frames.clear();for(const [,run] of batch)run();};
 const verify=()=>{assert.equal(writes,0);assert.equal(JSON.stringify(ticket),ticketBefore);const saved=readIncidentWorkspace(session,'owner-a',incident.id)!;const originalCase=selectIncidentBranch(incident.id,saved,caseId);assert.equal(JSON.stringify({tool:originalCase.tool,drafts:originalCase.drafts}),privateBefore);assert.equal(readIncidentWorkspace(session,'owner-b',incident.id),undefined);assert.ok(!JSON.stringify(saved).includes('nonce'));};
 return {props,launch,selected,other,render,flush,frame,verify,get tree(){return tree;},get full(){return full;},get frames(){return frames;},get focus(){return focus;},get scroll(){return scroll;},get handled(){return handled;},get session(){return session;},get position(){return position;},set position(v:number){position=v;},styles,original};
}

for(const incident of INCIDENTS)for(const branch of INCIDENT_PLAYBOOKS[incident.id].branches){
 const base=emptyIncidentWorkspace(incident.id,branch.id),before=JSON.stringify(base),other=INCIDENT_PLAYBOOKS[incident.id].branches.find(b=>b.id!==branch.id)!;
 for(const obstacle of branch.obstacles!){
  const expected={stage:obstacle.stage,obstacleId:obstacle.id};
  for(const query of [obstacle.title,normalizeIncidentQuery(obstacle.title),'tôi đang '+normalizeIncidentQuery(obstacle.title)]){
   queries++;const match=searchIncidentLibrary(query,'incidents').find(r=>r.kind==='incident'&&r.incident.id===incident.id);assert.ok(match&&match.kind==='incident',query);assert.equal(match.branchId,branch.id);assert.deepEqual(match.guideTarget,expected);assert.ok(match.description.includes(obstacle.title));
   let chosen:any[]=[];const results=IncidentSearchContent({query,filter:'incidents',tickets:{},onQuery:()=>{},onFilter:()=>{},onClear:()=>{},onIncident:(...args)=>{chosen=args;},onTool:()=>{throw new Error('wrong destination');}});
   nodes(results).find(n=>n.props?.['data-search-id']==='incident:'+incident.id).props.onClick();actions++;assert.deepEqual(chosen,[incident,'guide',branch.id,expected]);
  }
 }
 for(const invalid of [null,[],{}, {stage:-1},{stage:3},{stage:1.5},{stage:'1'},{stage:0,extra:'injected'},{stage:0,obstacleId:'<script>'}]){
  assert.equal(readIncidentGuideTarget(incident.id,branch.id,invalid),undefined);
  assert.equal(prepareIncidentGuideTarget(incident.id,base,invalid),base);
 }
 for(const obstacle of branch.obstacles!)assert.equal(readIncidentGuideTarget(incident.id,branch.id,{stage:(obstacle.stage+1)%3,obstacleId:obstacle.id}),undefined);
 assert.equal(readIncidentGuideTarget('unknown',branch.id,{stage:0}),undefined);assert.equal(readIncidentGuideTarget(incident.id,'foreign',{stage:0}),undefined);
 const targets:IncidentGuideTarget[]=[{stage:0},{stage:1},{stage:2},...branch.obstacles!.map(o=>({stage:o.stage,obstacleId:o.id}))];
 for(const target of targets){
  const value=prepareIncidentGuideTarget(incident.id,base,target);assert.notEqual(value,base);assert.ok(value.views![branch.id].stages.includes(target.stage));if(target.obstacleId)assert.ok(value.views![branch.id].obstacles?.includes(target.obstacleId));assert.equal(JSON.stringify(base),before);
  for(const motion of ['normal','system','app'] as const){
   const c=controller(incident,branch.id,target,motion),key=incidentGuideTargetKey(target);
   c.render();c.flush();c.render();c.flush();assert.deepEqual(c.handled,[c.launch.nonce]);assert.equal(c.scroll.length,0);assert.equal(c.frames.size,1);
   c.frame();c.position=0;assert.equal(c.scroll.length,0,'route restoration must run before search scroll');c.frame();landings++;
   assert.deepEqual(c.scroll,[{target:key,options:{block:'start',behavior:motion==='normal'?'smooth':'auto'}}]);assert.equal(c.position,777);assert.equal(c.focus.at(-1),key);assert.equal(c.styles[key].scrollMarginTop,'79px');
   const hit=c.full.filter(n=>n.props?.['data-il-found']);assert.equal(hit.length,1);assert.ok(text(c.tree).includes('ĐÃ MỞ TỪ TÌM KIẾM'));assert.equal(c.frames.size,0);c.verify();
   const html=renderToStaticMarkup(<div className="iphone-shell" data-theme={motion==='normal'?'light':'dark'}>{c.tree}</div>);assert.ok(html.includes('ĐOẠN BẠN TÌM'));assert.doesNotMatch(html,/PRIVATE_SEARCH_CONTACT|PRIVATE_SEARCH_EVIDENCE/);
   // Re-renders and the same launch nonce must never move the reader again.
   c.render();c.flush();c.frame();assert.equal(c.scroll.length,1);c.props.guideLaunch={...c.launch,target:{...target}};c.render();c.flush();c.frame();assert.equal(c.scroll.length,1);assert.equal(c.handled.length,1);c.props.guideLaunch=undefined;
   const snapshot=JSON.stringify(c.session);nodes(c.tree).find(n=>n.props?.['aria-label']==='Ẩn đánh dấu tìm kiếm').props.onClick();actions++;c.render();c.flush();assert.ok(!c.full.some(n=>n.props?.['data-il-found']));assert.equal(JSON.stringify(c.session),snapshot,'dismissing a marker does not close or edit work');
   // Returning from a linked app keeps the open passage but consumes the old arrival.
   const resumed=readIncidentWorkspace(c.session,'owner-a',incident.id)!;hooks.__resetHooks();c.props.initialWorkspace=resumed;c.render();c.flush();c.frame();assert.equal(c.scroll.length,1);assert.ok(!text(c.tree).includes('ĐÃ MỞ TỪ TÌM KIẾM'));c.verify();
   assert.equal(incidentWorkspaceForRoute(c.session,'owner-a',incident.id,'ticket',c.props.ticket).branchId,other.id,'search reading must not relabel a saved ticket');
  }
 }
 // A tab/case change or an unmount between frames cancels the queued move.
 for(const cancel of ['ticket','case','unmount','close'] as const){
  const target={stage:branch.obstacles![0].stage,obstacleId:branch.obstacles![0].id},c=controller(incident,branch.id,target,'normal');c.render();c.flush();c.render();c.flush();c.frame();assert.equal(c.frames.size,1);
  if(cancel==='ticket'){c.props.tab='ticket';c.render();c.flush();}
  else if(cancel==='case'){nodes(c.tree).find(n=>n.type===IncidentSituation).props.onSelect(c.other.id);actions++;c.render();c.flush();}
  else if(cancel==='close'){
   const component=nodes(c.tree).find(n=>n.type===IncidentStageObstacles&&n.props.stage===target.stage);component.props.onToggle(target.obstacleId,false);actions++;c.render();c.flush();
  }else hooks.__unmount();
  c.frame();c.frame();assert.equal(c.scroll.length,0,cancel);assert.equal(c.frames.size,0);c.verify();
 }
 const valid:IncidentGuideLaunch={owner:'owner-a',incidentId:incident.id,caseId:branch.id,nonce:++seq,target:{stage:0}};
 assert.deepEqual(incidentGuideLaunchForOwner(valid,'owner-a'),valid);assert.equal(incidentGuideLaunchForOwner(valid,'owner-b'),undefined);
 for(const nonce of [0,-1,1.5,Number.POSITIVE_INFINITY,Number.MAX_SAFE_INTEGER+1])assert.equal(incidentGuideLaunchForOwner({...valid,nonce},'owner-a'),undefined);
 assert.equal(incidentGuideLaunchForOwner({...valid,target:{stage:3} as any},'owner-a'),undefined);
}
// Strict-mode effect replay does not consume twice or fight the parent scroll restore.
{
 const incident=INCIDENTS.find(i=>i.id==='rent')!,target={stage:2 as const,obstacleId:'deposit-promised'},c=controller(incident,'overdue',target,'normal');c.render();c.flush();hooks.__replayEffects();c.render();c.flush();c.frame();c.position=0;c.frame();assert.equal(c.handled.length,1);assert.equal(c.scroll.length,1);assert.equal(c.position,777);c.verify();
 // Invalid case, incident, tab and target metadata are consumed without changing disclosures.
 for(const patch of [{incidentId:'scam'},{caseId:'before-due'},{target:{stage:1,obstacleId:'deposit-promised'}},{nonce:0}]){
  const before=JSON.stringify(c.session);c.props.guideLaunch={...c.launch,nonce:++seq,...patch} as IncidentGuideLaunch;c.render();c.flush();c.render();c.flush();c.frame();c.frame();assert.equal(c.scroll.length,1);assert.equal(JSON.stringify(c.session),before);
 }
 // A newer valid request replaces a queued arrival; an invalid newer one cancels it.
 for(const validNext of [true,false]){
  const pending=controller(incident,'overdue',target,'normal');pending.render();pending.flush();pending.render();pending.flush();pending.frame();
  const nextTarget=validNext?{stage:1 as const,obstacleId:'deposit-deduction'}:{stage:0 as const,obstacleId:'unknown'};
  pending.props.guideLaunch={...pending.launch,nonce:++seq,target:nextTarget};pending.render();pending.flush();pending.render();pending.flush();pending.frame();pending.frame();
  assert.deepEqual(pending.scroll.map(s=>s.target),validNext?['obstacle-deposit-deduction']:[]);pending.verify();
 }
}
for(const secret of ['PRIVATE_SEARCH_DRAFT_351','PRIVATE_SEARCH_OTHER_352','PRIVATE_SEARCH_CONTACT_353','PRIVATE_SEARCH_EVIDENCE_354'])assert.equal(searchIncidentLibrary(secret).length,0);
{
 const incident=INCIDENTS.find(i=>i.id==='rent')!,target={stage:2 as const,obstacleId:'deposit-promised'},c=controller(incident,'overdue',target,'normal');
 c.props.guideLaunch={...c.launch,source:'return'};c.render();c.flush();c.render();c.flush();c.frame();c.frame();assert.equal(c.scroll.at(-1)?.target,'obstacle-deposit-promised');assert.ok(text(c.tree).includes('ĐÃ TRỞ LẠI ĐIỂM VƯỚNG'));assert.ok(!text(c.tree).includes('ĐÃ MỞ TỪ TÌM KIẾM'));const detail=c.full.find(n=>n.props?.['data-il-found']);assert.ok(text(detail).includes('ĐIỂM BẠN ĐANG THEO DÕI'));c.verify();
 assert.equal(incidentGuideLaunchForOwner({...c.launch,source:'unknown' as any},'owner-a'),undefined);
}
hooks.__unmount();delete(globalThis as any).window;
console.log(`PASS: ${queries} exact/accent-free/conversational searches, ${landings} stage/obstacle arrivals, ${renders} controller states and ${actions} actions; writing/ticket data intact, owner/target validation, one-shot focus after route restoration, Safari-style disclosure state, reduced motion, cancellation and remount continuity. Physical browser layout remains unverified.`);
