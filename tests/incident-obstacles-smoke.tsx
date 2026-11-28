import * as React from 'react';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {INCIDENTS} from '../content/incident-catalog';
import {INCIDENT_PLAYBOOKS} from '../content/incident-playbooks';
import {INCIDENT_OBSTACLES} from '../content/incident-obstacles';
import {INCIDENT_CASE_MESSAGES} from '../content/incident-messages';
import {IncidentDetailPage} from '../components/incident-detail-page';
import {IncidentStageObstacles} from '../components/incident-stage-obstacles';
import {IncidentSituation} from '../components/incident-playbook-sections';
import {createIncidentSession,emptyIncidentWorkspace,readIncidentWorkspace,rememberIncidentWorkspace,selectIncidentBranch,type IncidentWorkspace} from '../lib/incident-followup';
import {incidentText} from '../lib/tool-exports.mjs';
import {searchIncidentLibrary} from '../lib/incident-search';

const hooks=React as unknown as {__resetHooks:()=>void;__beginRender:()=>void};
const nodes=(tree:any):any[]=>tree==null||typeof tree!=='object'?[]:Array.isArray(tree)?tree.flatMap(nodes):[tree,...nodes(tree.props?.children)];
const txt=(tree:any):string=>tree==null||typeof tree==='boolean'?'':Array.isArray(tree)?tree.map(txt).join(''):typeof tree==='object'?txt(tree.props?.children):String(tree);
const button=(tree:any,label:string)=>{const found=nodes(tree).find(n=>n.type==='button'&&txt(n).trim()===label);assert.ok(found,label);return found;};
let cases=0,obstacles=0,states=0,actions=0;
assert.deepEqual(Object.keys(INCIDENT_OBSTACLES).sort(),INCIDENTS.map(i=>i.id).sort());
for(const incident of INCIDENTS){
 const book=INCIDENT_PLAYBOOKS[incident.id],exported=incidentText(incident,book,INCIDENT_CASE_MESSAGES[incident.id]);
 assert.deepEqual(Object.keys(INCIDENT_OBSTACLES[incident.id]).sort(),book.branches.map(b=>b.id).sort());
 for(const branch of book.branches){
  cases++;const list=branch.obstacles!;assert.equal(list.length,2);assert.equal(new Set(list.map(o=>o.id)).size,2);
  for(const item of list){
   obstacles++;assert.ok([0,1,2].includes(item.stage));assert.ok(branch.workflow?.[item.stage]);
   for(const value of [item.title,...(item.actions||[item.next]),item.ask,item.expect]){assert.ok(value.trim());assert.ok(exported.includes(value));}
   assert.ok(item.ask.length<=3000);assert.doesNotMatch(item.ask,/\[OTP\]|\[mật khẩu\]|\[mã mở khóa\]/i);
   const hit=searchIncidentLibrary(item.title,'incidents').find(r=>r.kind==='incident'&&r.incident.id===incident.id);assert.ok(hit&&hit.kind==='incident',item.title);assert.equal(hit.branchId,branch.id,item.title);
  }
  for(const ready of [true,false])for(const theme of ['light','dark']){
   hooks.__resetHooks();let session=createIncidentSession('owner-a'),writes=0,launches:{text:string;scenario:string}[]=[];
   const initial=emptyIncidentWorkspace(incident.id,branch.id);initial.tool.message='PRIVATE_OBSTACLE_MESSAGE_217';
   const ticket={incidentId:incident.id,caseId:branch.id,completedSteps:[],contact:'PRIVATE_OBSTACLE_CONTACT_218',evidence:'PRIVATE_OBSTACLE_EVIDENCE_219',checkpoint:'',safe:false},ticketBefore=JSON.stringify(ticket),toolBefore=JSON.stringify(initial.tool);
   const props={incident,tab:'guide' as const,ticket,ready,initialWorkspace:initial,onTab:()=>{writes++;},onCreate:()=>{writes++;},onToggle:()=>{writes++;},onUpdate:()=>{writes++;},onSave:async()=>{writes++;},onDownload:()=>{writes++;},onHelp:()=>{writes++;},onDraft:(text:string,scenario?:string)=>{launches.push({text,scenario:scenario??''});},onNote:()=>{writes++;},onOpenTool:()=>{writes++;},onWorkspaceChange:(value:IncidentWorkspace)=>{const next=rememberIncidentWorkspace(session,'owner-a',incident.id,value);assert.notEqual(next,session);session=next;}};
   let tree:any,panels:any[]=[];
   const render=()=>{hooks.__beginRender();states++;tree=IncidentDetailPage(props);panels=nodes(tree).filter(n=>n.type===IncidentStageObstacles);return tree;};
   render();assert.equal(panels.length,3);assert.ok(panels.every(p=>p.props.caseId===branch.id&&p.props.opened.length===0));
   const html=renderToStaticMarkup(<div className="iphone-shell" data-theme={theme}><div className="mini-app-screen app-incident">{tree}</div></div>);
   assert.equal((html.match(/class="io-obstacle"/g)||[]).length,2);assert.doesNotMatch(html,/class="io-obstacle" open/);
   for(const other of book.branches.filter(b=>b.id!==branch.id))for(const obstacle of other.obstacles!)assert.ok(!html.includes(obstacle.ask),'only selected case renders');
   for(const item of list){
    let panel=panels.find(p=>p.props.stage===item.stage)!;assert.ok(panel);
    let detail=nodes(IncidentStageObstacles(panel.props)).find(n=>n.type==='details'&&txt(n).includes(item.title))!;
    assert.equal(detail.props.open,false);
    let source={open:true};detail.props.onToggle({target:{open:false},currentTarget:source});actions++;assert.equal(Object.keys(session.entries).length,list.indexOf(item)?1:0,'nested toggle ignored');
    detail.props.onToggle({target:source,currentTarget:source});actions++;render();panel=panels.find(p=>p.props.stage===item.stage)!;
    detail=nodes(IncidentStageObstacles(panel.props)).find(n=>n.type==='details'&&txt(n).includes(item.title))!;assert.equal(detail.props.open,true);
    const before=JSON.stringify(session);detail.props.onToggle({target:source,currentTarget:source});actions++;assert.equal(JSON.stringify(session),before,'native event matching controlled open does not rewrite');
    const control=button(detail,'Chỉnh câu hỏi ở Soạn lời');assert.equal(control.props.disabled,!ready);control.props.onClick();actions++;
    if(ready)assert.deepEqual(launches.at(-1),{text:item.ask,scenario:INCIDENT_CASE_MESSAGES[incident.id][branch.id].scenario});else assert.equal(launches.length,0,'disabled handler also guards handoff');
   }
   const saved=readIncidentWorkspace(session,'owner-a',incident.id)!;assert.deepEqual(saved.views?.[branch.id].obstacles,list.map(o=>o.id));assert.equal(JSON.stringify(saved.tool),toolBefore);
   const other=book.branches.find(b=>b.id!==branch.id)!;
   nodes(tree).find(n=>n.type===IncidentSituation).props.onSelect(other.id);actions++;render();assert.ok(panels.every(p=>p.props.opened.length===0));
   nodes(tree).find(n=>n.type===IncidentSituation).props.onSelect(branch.id);actions++;render();assert.ok(panels.every(p=>p.props.opened.length===2));
   const restored=readIncidentWorkspace(session,'owner-a',incident.id)!;hooks.__resetHooks();props.initialWorkspace=restored;render();assert.ok(panels.every(p=>p.props.opened.length===2));
   // Reading a restored snapshot must not expose references into the owner session.
   const detached=readIncidentWorkspace(session,'owner-a',incident.id)!;detached.views![branch.id].obstacles!.push('unrelated');assert.deepEqual(readIncidentWorkspace(session,'owner-a',incident.id)!.views?.[branch.id].obstacles,list.map(o=>o.id));
   assert.equal(readIncidentWorkspace(session,'owner-b',incident.id),undefined);assert.equal(rememberIncidentWorkspace(session,'owner-b',incident.id,saved),session);
   for(const invalid of [[list[0].id,list[0].id],['unknown'],[other.obstacles![0].id],{}]){
    // An ID shared by two cases is valid only when present on this case.
    if(Array.isArray(invalid)&&invalid.length===1&&list.some(o=>o.id===invalid[0]))continue;
    assert.equal(rememberIncidentWorkspace(session,'owner-a',incident.id,{...saved,views:{[branch.id]:{...saved.views![branch.id],obstacles:invalid as any}}}),session);
   }
   assert.equal(writes,0);assert.equal(JSON.stringify(ticket),ticketBefore);assert.equal(JSON.stringify(readIncidentWorkspace(session,'owner-a',incident.id)!.tool),toolBefore);
   const p=panels.find(p=>p.props.stage===list[0].stage)!,detail=nodes(IncidentStageObstacles(p.props)).find(n=>n.type==='details'&&txt(n).includes(list[0].title));const closed={open:false};detail.props.onToggle({target:closed,currentTarget:closed});actions++;render();assert.deepEqual(panels[0].props.opened,[list[1].id]);
   const legacy=emptyIncidentWorkspace(incident.id,branch.id);legacy.views={[branch.id]:{stages:[0],tool:false,message:false,related:false}};assert.notEqual(rememberIncidentWorkspace(session,'owner-a',incident.id,legacy),session,'legacy views without obstacles remain valid');
   assert.equal(selectIncidentBranch(incident.id,saved,other.id).views?.[branch.id].obstacles?.length,2);
   assert.equal(searchIncidentLibrary(initial.tool.message).length,0);assert.ok(!exported.includes(initial.tool.message)&&!exported.includes(ticket.evidence));
  }
 }
}
assert.equal(cases,36);assert.equal(obstacles,72);
console.log(`PASS: ${cases} cases, ${obstacles} editorial detours, ${states} SSR/controller states, ${actions} explicit actions; stage placement, both themes, exact writing scenario, no private-work overwrite, guarded toggles, case/session continuity, owner isolation, public search and plain-text export. Native browser layout remains unverified.`);
