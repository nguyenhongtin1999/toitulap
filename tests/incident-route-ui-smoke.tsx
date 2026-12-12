import * as React from 'react';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {INCIDENTS} from '../content/incident-catalog';
import {INCIDENT_PLAYBOOKS} from '../content/incident-playbooks';
import {IncidentDetailPage} from '../components/incident-detail-page';
import {IncidentToolbox} from '../components/incident-toolbox';
import {IncidentSituation} from '../components/incident-playbook-sections';
import {createIncidentSession,emptyIncidentWorkspace,readIncidentWorkspace,rememberIncidentWorkspace,type IncidentWorkspace} from '../lib/incident-followup';
import {incidentBranchBook} from '../lib/incident-branch';
import {incidentCaseMessage} from '../lib/incident-tools';
const hooks=React as unknown as {__resetHooks:()=>void;__beginRender:()=>void;__flushEffects:()=>void};
const nodes=(tree:any):any[]=>tree==null||typeof tree!=='object'?[]:Array.isArray(tree)?tree.flatMap(nodes):[tree,...nodes(tree.props?.children)];
const text=(tree:any):string=>tree==null||typeof tree==='boolean'?'':Array.isArray(tree)?tree.map(text).join(''):typeof tree==='object'?text(tree.props?.children):String(tree);
const button=(tree:any,label:string)=>{const found=nodes(tree).find(n=>n.type==='button'&&text(n).trim()===label);assert.ok(found,label);return found;};
let renders=0,actions=0;
for(const incident of INCIDENTS)for(const branch of INCIDENT_PLAYBOOKS[incident.id].branches)for(const motion of ['normal','system','app'] as const){
 const reduced=motion!=='normal';
 hooks.__resetHooks();let focusCalls:{target:string;options:any}[]=[],scrollCalls:{target:string;options:any}[]=[],queries:string[]=[],writes=0,tabHeight=reduced?96.2:58.5;
 Object.defineProperty(globalThis,'window',{configurable:true,value:{matchMedia:(query:string)=>{assert.equal(query,'(prefers-reduced-motion: reduce)');return{matches:motion==='system'};}}});
 const ticket={incidentId:incident.id,caseId:branch.id,contact:'PRIVATE_ROUTE_CONTACT_811',evidence:'PRIVATE_ROUTE_EVIDENCE_812',safe:false,checkpoint:'',completedSteps:[]},beforeTicket=JSON.stringify(ticket);
 let initial=emptyIncidentWorkspace(incident.id,branch.id),session=createIncidentSession('route-owner');
 const selected=incidentBranchBook(INCIDENT_PLAYBOOKS[incident.id],branch.id),kind=selected.tool.kind;
 initial.tool.message='PRIVATE_ROUTE_MESSAGE_813';
 initial.tool.values=kind==='record'?{[selected.tool.fields![0].id]:'PRIVATE_ROUTE_FIELD_814'}:kind==='budget'?{cash:'450000'}:kind==='rent'?{due:'2300000'}:kind==='quote'?{vendor:'PRIVATE_ROUTE_VENDOR_815'}:kind==='bill'?{previous:'1250'}:{};
 const beforeTool=JSON.stringify(initial.tool),other=INCIDENT_PLAYBOOKS[incident.id].branches.find(b=>b.id!==branch.id)!;
 const props={incident,tab:'guide' as 'guide'|'ticket',ticket,ready:!reduced,initialWorkspace:initial,onTab:()=>{writes++;},onCreate:()=>{writes++;},onToggle:()=>{writes++;},onUpdate:()=>{writes++;},onSave:async()=>{writes++;},onDownload:()=>{writes++;},onHelp:()=>{writes++;},onDraft:()=>{writes++;},onNote:()=>{writes++;},onOpenTool:()=>{writes++;},onWorkspaceChange:(workspace:IncidentWorkspace)=>{const next=rememberIncidentWorkspace(session,'route-owner',incident.id,workspace);assert.notEqual(next,session,'navigation must retain a valid workspace');session=next;}};
 let full:any[]=[],styles:Record<string,Record<string,string>>={};
 const render=()=>{
  hooks.__beginRender();renders++;const tree=IncidentDetailPage(props),toolbox=nodes(tree).find(n=>n.type===IncidentToolbox);full=[...nodes(tree),...(toolbox?nodes(IncidentToolbox(toolbox.props)):[])];
  styles={};tree.props.ref.current={ownerDocument:{documentElement:{dataset:{reduceMotion:motion==='app'?'true':'false'}}},querySelector:(selector:string)=>{
   queries.push(selector);if(selector==='.incident-detail-tabs')return{getBoundingClientRect:()=>({height:tabHeight})};
   const target=selector.match(/^\[data-il-target="([^"]+)"\]$/)?.[1];if(!target)return null;
   const node=full.find(n=>n.props?.['data-il-target']===target);if(!node)return null;
   const style=styles[target]??={};return{style,focus:(options:any)=>focusCalls.push({target,options}),scrollIntoView:(options:any)=>scrollCalls.push({target,options})};
  }};
  nodes(tree).find(n=>n.type==='h1').props.ref.current={focus:(options:any)=>focusCalls.push({target:'page-title',options})};
  return tree;
 };
 const flush=()=>{hooks.__flushEffects();};
 const noJump=()=>{assert.ok(focusCalls.every(c=>c.target==='page-title'));assert.equal(scrollCalls.length,0);focusCalls=[];scrollCalls=[];};
 const checkJump=(target:string)=>{
  assert.deepEqual(focusCalls,[{target,options:{preventScroll:true}}]);assert.deepEqual(scrollCalls,[{target,options:{block:'start',behavior:reduced?'auto':'smooth'}}]);assert.equal(styles[target].scrollMarginTop,Math.ceil(tabHeight+16)+'px');
  assert.equal(JSON.stringify(ticket),beforeTicket);assert.equal(writes,0);const workspace=readIncidentWorkspace(session,'route-owner',incident.id)!;assert.equal(JSON.stringify(workspace.tool),beforeTool);assert.equal(readIncidentWorkspace(session,'someone-else',incident.id),undefined);focusCalls=[];scrollCalls=[];
 };
 let tree=render();flush();noJump();
 const html=renderToStaticMarkup(<div className="iphone-shell" data-theme={reduced?'dark':'light'}>{tree}</div>);assert.ok(html.includes('Dùng công cụ')&&html.includes('Soạn tin'));assert.doesNotMatch(html,/role="progressbar"|aria-current="step"/);
 const allIds=full.filter(n=>n.props?.id).map(n=>n.props.id);assert.equal(allIds.length,new Set(allIds).size,'all focus targets must be unique');
 for(const n of nodes(tree).filter(n=>n.type==='button'&&(n.props['aria-controls']||'').startsWith('il-')))assert.ok(allIds.includes(n.props['aria-controls']),'all quick and next-stage controls must resolve');
 const quickTool=button(tree,'Dùng công cụ');assert.equal(quickTool.props.disabled,undefined,'reading remains available while data is unavailable');assert.ok(quickTool.props['aria-label'].includes(selected.tool.title));quickTool.props.onClick();actions++;tree=render();flush();checkJump('tool');
 let stage=nodes(tree).find(n=>n.props?.id==='il-'+incident.id+'-'+branch.id+'-stage-'+(branch.toolAt??1));assert.equal(stage.props.open,true);assert.equal(full.find(n=>n.props?.['data-il-target']==='tool').type,'summary');assert.equal(full.find(n=>n.props?.className==='ip-tool ip-glass').props.open,true);
 // Native closure is passive: it neither moves focus nor edits the record.
 let tool=nodes(tree).find(n=>n.type===IncidentToolbox);tool.props.onView({tool:false});actions++;tree=render();flush();noJump();
 assert.ok(button(tree,'Soạn tin').props['aria-label'].includes(incidentCaseMessage(incident.id,branch.id,selected.message).title));button(tree,'Soạn tin').props.onClick();actions++;tree=render();flush();checkJump('message');assert.equal(full.find(n=>n.props?.className==='ip-message ip-glass').props.open,true);assert.equal(full.find(n=>n.props?.className==='ip-tool ip-glass').props.open,false);
 // Later steps open from their own card; only the last step links to the result (no duplicate preview of the next step).
 assert.equal(nodes(tree).filter(n=>n.props?.className==='il-route-next').length,1);
 for(let index=1;index<3;index++){const later=nodes(tree).find(n=>n.props?.id==='il-'+incident.id+'-'+branch.id+'-stage-'+index),opened={open:true};later.props.onToggle({target:opened,currentTarget:opened});actions++;tree=render();flush();noJump();}
 nodes(tree).find(n=>n.props?.className==='il-route-next').props.onClick();actions++;tree=render();flush();checkJump('result');
 assert.ok(nodes(tree).filter(n=>n.props?.className==='il-stage ip-glass').every(n=>n.props.open),'reading ahead must not close the previous stage');assert.equal(full.find(n=>n.props?.['data-il-target']==='result').props.tabIndex,-1);
 // A later theme render or disclosure toggle must not replay an earlier jump.
 tree=render();flush();noJump();
 let first=nodes(tree).find(n=>n.props?.id==='il-'+incident.id+'-'+branch.id+'-stage-0');const closed={open:false};first.props.onToggle({target:closed,currentTarget:closed});actions++;tree=render();flush();noJump();assert.equal(nodes(tree).find(n=>n.props?.id==='il-'+incident.id+'-'+branch.id+'-stage-0').props.open,false);
 const beforeSwitch=readIncidentWorkspace(session,'route-owner',incident.id)!;
 nodes(tree).find(n=>n.type===IncidentSituation).props.onSelect(other.id);actions++;tree=render();flush();noJump();assert.equal(nodes(tree).find(n=>n.type===IncidentToolbox).props.branchId,other.id);
 button(tree,'Dùng công cụ').props.onClick();actions++;tree=render();flush();assert.deepEqual(focusCalls.map(c=>c.target),['tool']);focusCalls=[];scrollCalls=[];
 nodes(tree).find(n=>n.type===IncidentSituation).props.onSelect(branch.id);actions++;tree=render();flush();noJump();assert.deepEqual(readIncidentWorkspace(session,'route-owner',incident.id)!.views?.[branch.id],beforeSwitch.views?.[branch.id]);assert.equal(JSON.stringify(readIncidentWorkspace(session,'route-owner',incident.id)!.tool),beforeTool);
 // Two actions in one batch must not focus the newly selected case with the old request.
 button(tree,'Dùng công cụ').props.onClick();nodes(tree).find(n=>n.type===IncidentSituation).props.onSelect(other.id);actions+=2;tree=render();flush();noJump();
 nodes(tree).find(n=>n.type===IncidentSituation).props.onSelect(branch.id);actions++;tree=render();flush();noJump();
 button(tree,'Soạn tin').props.onClick();props.tab='ticket';actions++;tree=render();flush();noJump();props.tab='guide';tree=render();flush();noJump();
 const resumed=readIncidentWorkspace(session,'route-owner',incident.id)!;hooks.__resetHooks();props.initialWorkspace=resumed;tree=render();flush();noJump();assert.equal(nodes(tree).find(n=>n.type===IncidentToolbox).props.view.message,true);assert.equal(JSON.stringify(nodes(tree).find(n=>n.type===IncidentToolbox).props.workspace),beforeTool);assert.equal(writes,0);assert.equal(JSON.stringify(ticket),beforeTicket);
}
delete(globalThis as any).window;
console.log(`PASS: all 36 cases, system/app motion preferences and both themes, ${renders} SSR/controller states and ${actions} explicit navigation actions; native targets, sticky-tab offset requests, retained case drafts/views, stale-jump cancellation and no record mutation. Browser layout and native focus/scroll remain unverified.`);
