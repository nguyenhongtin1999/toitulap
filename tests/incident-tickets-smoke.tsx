import React from 'react';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {INCIDENTS,INCIDENT_FILTERS} from '../content/incident-catalog';
import {INCIDENT_PLAYBOOKS} from '../content/incident-playbooks';
import {IncidentTicketShelf,type IncidentTicketShelfProps} from '../components/incident-ticket-shelf';
import {IncidentCatalogPage} from '../components/incident-catalog-page';
import {IncidentDetailPage} from '../components/incident-detail-page';
import {IncidentFollowupBoard} from '../components/incident-followup-board';
import {incidentTicketEntries,filterIncidentTickets,incidentTicketCounts,type IncidentTicketFilter} from '../lib/incident-tickets';
import {INCIDENT_FOLLOWUP_STATUS} from '../lib/incident-followup-record.mjs';
import {searchIncidentLibrary} from '../lib/incident-search';
import {createAppNavigation,backAppNavigation} from '../lib/app-navigation';
import {openIncidentScreen,readIncidentScreen} from '../lib/incident-navigation';
import type {IncidentTicket,IncidentFollowup} from '../lib/incident-types';
const nodes=(t:any):any[]=>t==null||typeof t!=='object'?[]:Array.isArray(t)?t.flatMap(nodes):[t,...nodes(t.props?.children)];
const text=(t:any):string=>t==null||typeof t==='boolean'?'':Array.isArray(t)?t.map(text).join(''):typeof t==='object'?text(t.props?.children):String(t);
const button=(t:any,label:string)=>{const n=nodes(t).find(n=>n.type==='button'&&text(n).trim().startsWith(label));assert.ok(n,label);return n;};
const makeTicket=(index:number):IncidentTicket=>{const incident=INCIDENTS[index],status=([null,'todo','waiting','reviewed'] as const)[index%4];return {incidentId:incident.id,completedSteps:index%3===0?[...incident.steps,incident.steps[0],'UNKNOWN_LEGACY_STEP']:[incident.steps[0],incident.steps[0],'UNKNOWN_LEGACY_STEP'],contact:'PRIVATE_SHELF_CONTACT_837',evidence:'PRIVATE_SHELF_EVIDENCE_274',checkpoint:'Ngày mai',safe:index%2===0,...(status?{followup:{task:'Việc đang ghi · '+incident.title,contact:'PRIVATE_FOLLOWUP_CONTACT_519',status,outcome:status==='reviewed'?'PRIVATE_SHELF_OUTCOME_713':''} as IncidentFollowup}:{})};};
const tickets=Object.freeze(Object.fromEntries(INCIDENTS.map((incident,index)=>[incident.id,Object.freeze(makeTicket(index))]))),ids=INCIDENTS.map(i=>i.id),before=JSON.stringify(tickets),entries=incidentTicketEntries([...ids,ids[0],'unknown','__proto__','constructor'],tickets);
assert.deepEqual(entries.map(e=>e.incident.id),ids);assert.deepEqual(incidentTicketCounts(entries),{all:12,active:6,reviewed:3,unplanned:3});
for(const entry of entries)assert.equal(entry.done,entry.incident.steps.every(step=>entry.ticket.completedSteps.includes(step))?3:1);
assert.equal(incidentTicketEntries(['phone'],Object.create({phone:tickets.phone})).length,0);
for(const ticket of [null,{}, {...tickets.phone,incidentId:'scam'},{...tickets.phone,completedSteps:null},{...tickets.phone,completedSteps:[1]},{...tickets.phone,safe:'yes'},{...tickets.phone,evidence:42}])assert.equal(incidentTicketEntries(['phone'],{phone:ticket} as any).length,0);
assert.equal(incidentTicketEntries(['phone'],{phone:{...tickets.phone,followup:{task:'Missing fields'} as any}})[0].followup,null);
const flipped=incidentTicketEntries(ids,Object.fromEntries(entries.map(e=>[e.incident.id,{...e.ticket,safe:!e.ticket.safe}])));assert.deepEqual(incidentTicketCounts(flipped),incidentTicketCounts(entries));
for(const filter of ['all','active','reviewed','unplanned'] as const){const found=filterIncidentTickets(entries,filter);assert.equal(found.length,incidentTicketCounts(entries)[filter]);assert.ok(found.every(e=>filter==='active'?e.followup&&e.followup.status!=='reviewed':filter==='reviewed'?e.followup?.status==='reviewed':filter==='unplanned'?!e.followup:true));}

let renders=0,actions=0;
const render=(tree:any,dark:boolean)=>{const html=renderToStaticMarkup(<div className="iphone-shell" data-theme={dark?'dark':'light'}><div className="mini-app-screen app-incident">{tree}</div></div>);renders++;assert.doesNotMatch(html,/NaN|undefined|role="dialog"|aria-modal/);return html;};
for(const filter of ['all','active','reviewed','unplanned'] as const)for(const dark of [false,true]){
 let chosen=0;const opened:any[]=[],changes:IncidentTicketFilter[]=[];const props:IncidentTicketShelfProps={ticketIds:ids,tickets,filter,ready:true,onFilter:value=>changes.push(value),onOpen:(incident,tab)=>opened.push([incident.id,tab]),onChooseIncident:()=>{chosen++;}};
 const tree=IncidentTicketShelf(props),html=render(tree,dark),found=filterIncidentTickets(entries,filter),rows=nodes(tree).filter(n=>n.type==='button'&&n.props.className==='it-shelf-row');
 assert.equal(rows.length,found.length);assert.equal(opened.length,0);assert.equal(changes.length,0);assert.equal(chosen,0);
 for(const secret of ['PRIVATE_SHELF_CONTACT_837','PRIVATE_SHELF_EVIDENCE_274','PRIVATE_FOLLOWUP_CONTACT_519','PRIVATE_SHELF_OUTCOME_713'])assert.ok(!html.includes(secret));
 for(let i=0;i<found.length;i++){const entry=found[i],value=text(rows[i]);assert.ok(value.includes(entry.incident.title));assert.ok(value.includes(entry.done+' bước đã lưu trước đây'));assert.ok(!value.includes('ghi nhận an toàn'));assert.ok(value.includes('Xem phản hồi & việc tiếp theo'));assert.ok(value.includes(entry.followup?INCIDENT_FOLLOWUP_STATUS[entry.followup.status]:'Chưa ghi việc theo dõi'));if(entry.followup)assert.ok(value.includes(entry.followup.task));rows[i].props.onClick();actions++;assert.deepEqual(opened.at(-1),[entry.incident.id,'ticket']);}
 const controls=nodes(tree).filter(n=>n.type==='button'&&typeof n.props['aria-pressed']==='boolean');assert.equal(controls.length,4);assert.equal(controls.filter(n=>n.props['aria-pressed']).length,1);for(const control of controls){control.props.onClick();actions++;}assert.deepEqual(changes,['all','active','reviewed','unplanned']);assert.equal(chosen,0);
 const loading=IncidentTicketShelf({...props,ready:false});const loadingHtml=render(loading,dark);assert.match(loadingHtml,/Đang tải phiếu/);assert.equal(nodes(loading).filter(n=>n.type==='button').length,0);assert.ok(!loadingHtml.includes('Việc đang ghi'));
 const empty=IncidentTicketShelf({...props,ticketIds:[],tickets:{}});render(empty,dark);button(empty,'Chọn sự cố').props.onClick();actions++;assert.equal(chosen,1);
 if(filter!=='all'){const noMatches=IncidentTicketShelf({...props,ticketIds:[ids[0]],tickets:{[ids[0]]:tickets[ids[0]]},filter:filter==='unplanned'?'active':filter});render(noMatches,dark);button(noMatches,'Xem tất cả phiếu').props.onClick();actions++;assert.equal(changes.at(-1),'all');}
}

for(const dark of [false,true]){
 const source={app:'incident',homePage:0,view:'home',entryView:'home',scrollTop:684},nav=createAppNavigation<string>('account-a');nav.current=source;let next=nav,filter:IncidentTicketFilter='active';
 const open=(incident:any,tab:any)=>{next=openIncidentScreen(nav,source,'incident',incident.id,tab);};
 let tree=IncidentTicketShelf({ticketIds:ids,tickets,filter,ready:true,onFilter:value=>{filter=value;},onOpen:open,onChooseIncident:()=>{}});render(tree,dark);const rows=nodes(tree).filter(n=>n.props?.className==='it-shelf-row');rows.at(-1).props.onClick();actions++;assert.deepEqual(readIncidentScreen(next.current.view),{kind:'detail',id:filterIncidentTickets(entries,'active').at(-1)!.incident.id,tab:'ticket'});assert.equal(backAppNavigation(next).current.scrollTop,684);assert.equal(filter,'active');tree=IncidentTicketShelf({ticketIds:ids,tickets,filter,ready:true,onFilter:()=>{},onOpen:open,onChooseIncident:()=>{}});assert.equal(nodes(tree).filter(n=>n.props?.className==='it-shelf-row').length,6);
 let category:any='Mất mát',ticketFilter:IncidentTicketFilter='reviewed',opens=0,focuses=0,scrolls=0;
 const catalog=IncidentCatalogPage({incidents:INCIDENTS,filters:INCIDENT_FILTERS,filter:category,ticketIds:ids,tickets,ready:true,ticketFilter,onTicketFilter:value=>{ticketFilter=value;},onFilter:value=>{category=value;},onOpen:()=>{opens++;},onHelp:()=>{},onSearch:()=>{}});render(catalog,dark);const shelf=nodes(catalog).find(n=>n.type===IncidentTicketShelf);shelf.props.headingRef.current={focus:()=>{focuses++;},scrollIntoView:()=>{scrolls++;}};button(catalog,'Xem 12 phiếu của bạn').props.onClick();actions++;assert.equal(ticketFilter,'all');assert.equal(opens,0);assert.equal(focuses,1);assert.equal(scrolls,1);
 const emptyCatalog=IncidentCatalogPage({incidents:INCIDENTS,filters:INCIDENT_FILTERS,filter:category,ticketIds:[],tickets:{},ready:true,ticketFilter:'all',onTicketFilter:()=>{},onFilter:value=>{category=value;},onOpen:()=>{opens++;},onHelp:()=>{},onSearch:()=>{}});const title=nodes(emptyCatalog).find(n=>n.type==='h3');title.props.ref.current={focus:()=>{focuses++;},scrollIntoView:()=>{scrolls++;}};const emptyShelf=nodes(emptyCatalog).find(n=>n.type===IncidentTicketShelf);button(IncidentTicketShelf(emptyShelf.props),'Chọn sự cố').props.onClick();actions++;assert.equal(category,'Tất cả');assert.equal(opens,0);assert.equal(focuses,2);assert.equal(scrolls,2);
}

for(const incident of INCIDENTS)for(const dark of [false,true]){
 let toggles=0,updates=0,helped=0;const ticket=tickets[incident.id],snapshot=JSON.stringify(ticket),book=INCIDENT_PLAYBOOKS[incident.id];
 const tree=IncidentDetailPage({incident,tab:'ticket',ticket,ready:true,onTab:()=>{},onCreate:()=>{},onToggle:()=>{toggles++;},onUpdate:()=>{updates++;},onSave:async()=>{},onDownload:()=>{},onHelp:()=>{helped++;},onDraft:()=>{},onNote:()=>{},onOpenTool:()=>{},onFollowupSave:()=>({ok:true,message:'saved'})});render(tree,dark);
 const legacy=nodes(tree).find(n=>n.type==='details'&&n.props.className==='il-legacy');assert.ok(legacy);assert.equal(legacy.props.open,undefined);assert.ok(text(legacy).includes('không tính là tiến độ lộ trình mới'));for(const step of incident.steps)assert.ok(text(legacy).includes(step));assert.equal(nodes(legacy).filter(n=>n.type==='input'&&n.props.type==='checkbox').length,3);
 for(const label of nodes(tree).filter(n=>n.type==='label'))assert.ok(!nodes(label).some(n=>n.type==='details'||n.type==='summary'));
 const body=nodes(tree).find(n=>n.props?.className==='incident-detail-body'),sections=nodes(body);assert.ok(sections.findIndex((n:any)=>n?.type===IncidentFollowupBoard)>=0);assert.ok(sections.findIndex((n:any)=>n?.type===IncidentFollowupBoard)<sections.findIndex((n:any)=>n?.props?.className==='il-legacy'));assert.equal(toggles,0);assert.equal(updates,0);assert.equal(helped,0);button(tree,'Danh bạ trợ giúp').props.onClick();actions++;assert.equal(helped,1);assert.equal(JSON.stringify(ticket),snapshot);
}
for(const query of ['chờ phản hồi','cho phan hoi','hỏi lại','việc cần kiểm tra'])assert.ok(searchIncidentLibrary(query).some(r=>r.kind==='tool'&&r.tool.id==='followup'));
for(const secret of ['PRIVATE_SHELF_CONTACT_837','PRIVATE_SHELF_EVIDENCE_274','PRIVATE_FOLLOWUP_CONTACT_519','PRIVATE_SHELF_OUTCOME_713'])assert.equal(searchIncidentLibrary(secret,'all',tickets).length,0);
const html=render(IncidentTicketShelf({ticketIds:[ids[1]],tickets:{[ids[1]]:{...tickets[ids[1]],followup:{...tickets[ids[1]].followup!,task:'<script>alert(1)</script>'}}},filter:'all',ready:true,onFilter:()=>{},onOpen:()=>{},onChooseIncident:()=>{}}),false);assert.ok(!html.includes('<script>'));assert.ok(html.includes('&lt;script&gt;'));
assert.equal(JSON.stringify(tickets),before);
console.log(`PASS: ${renders} SSR/controller states and ${actions} explicit actions; all 12 tickets, four work filters, independent safety, unique known-step counts, private field exclusion, empty/loading states, exact ticket/Back destinations, catalogue jumps and 12 closed legacy-step disclosures. Browser layout, native focus and touch remain unverified.`);
