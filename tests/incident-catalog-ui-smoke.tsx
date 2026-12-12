import React from 'react';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {IncidentCatalogPage} from '../components/incident-catalog-page';
import {IncidentSOSCard} from '../components/incident-sos-card';
import {IncidentTicketShelf} from '../components/incident-ticket-shelf';
import {INCIDENTS,INCIDENT_FILTERS} from '../content/incident-catalog';
import {incidentArt} from '../lib/incident-art';
import type {Incident,IncidentCategory,IncidentTab,IncidentTicket} from '../lib/incident-types';

const nodes=(tree:any):any[]=>tree==null||typeof tree!=='object'?[]:Array.isArray(tree)?tree.flatMap(nodes):[tree,...nodes(tree.props?.children)];
const text=(tree:any):string=>tree==null||typeof tree==='boolean'?'':Array.isArray(tree)?tree.map(text).join(''):typeof tree==='object'?text(tree.props?.children):String(tree);
const button=(tree:any,label:string)=>{const found=nodes(tree).find(n=>n.type==='button'&&text(n).startsWith(label));assert.ok(found,label);return found;};
let renders=0,actions=0;
for(const filter of INCIDENT_FILTERS)for(const dark of [false,true])for(const hasTicket of [false,true]){
 const displayed=filter==='Tất cả'?INCIDENTS:INCIDENTS.filter(i=>i.category===filter);
 const ticket:IncidentTicket={incidentId:INCIDENTS[0].id,completedSteps:[...INCIDENTS[0].steps],contact:'Đã liên hệ',evidence:'Mô tả riêng',checkpoint:'Tối nay',safe:false};
 const tickets=hasTicket?{[ticket.incidentId]:ticket}:{},before=JSON.stringify(tickets);
 const opened:[Incident,IncidentTab|undefined][]=[],filters:('Tất cả'|IncidentCategory)[]=[];let helped=0,searched=0;
 const tree=IncidentCatalogPage({incidents:displayed,filters:INCIDENT_FILTERS,filter,ticketIds:hasTicket?[ticket.incidentId]:[],tickets,
  onOpen:(incident,tab)=>{opened.push([incident,tab]);},onFilter:value=>filters.push(value),onHelp:()=>{helped++;},onSearch:()=>{searched++;},ready:true,ticketFilter:'all',onTicketFilter:()=>{}});
 const html=renderToStaticMarkup(<div className="iphone-shell" data-theme={dark?'dark':'light'}><div className="mini-app-screen app-incident">{tree}</div></div>);renders++;
 assert.doesNotMatch(html,/NaN|undefined|role="dialog"|aria-modal/);assert.equal(opened.length,0);
 const safety=nodes(tree).find(n=>n.type===IncidentSOSCard);assert.ok(safety);assert.ok(html.includes('Có gì nguy hiểm ngay lúc này?'));assert.ok(html.includes('ƯU TIÊN AN TOÀN'));assert.ok(html.includes('Rời khỏi vùng nguy hiểm và gọi người hỗ trợ tại chỗ trước.'));assert.doesNotMatch(html,/Bộ trợ giúp nhanh|incident-quick-kit|incident-kit-|incident-sos-beacon|data-tool=/);
 const safetyTree=IncidentSOSCard(safety.props);assert.equal(nodes(safetyTree).filter(n=>n.type==='button').length,1);assert.equal(safetyTree.props['aria-labelledby'],'incident-safety-heading');assert.ok(html.includes('/incident-art/safety-sticker-v1.webp'));const sticker=nodes(safetyTree).find(n=>n.type==='img');assert.ok(sticker);assert.equal(sticker.props.alt,'');assert.equal(sticker.props.draggable,false);
 const tiles=nodes(tree).filter(n=>n.type==='button'&&n.props['data-incident-id']);
 assert.deepEqual(tiles.map(n=>n.props['data-incident-id']),displayed.map(i=>i.id));
 for(const incident of displayed){assert.ok(text(tree).includes(incident.title));assert.ok(text(tree).includes(incident.first));assert.ok(html.includes(incidentArt(incident.id)));}
 tiles[0].props.onClick();assert.equal(opened[0][0].id,displayed[0].id);assert.equal(opened[0][1],undefined);actions++;
 const filterButtons=nodes(tree).filter(n=>n.type==='button'&&typeof n.props['aria-pressed']==='boolean');
 assert.equal(filterButtons.filter(n=>n.props['aria-pressed']).length,1);assert.equal(text(filterButtons.find(n=>n.props['aria-pressed'])),filter);
 filterButtons[0].props.onClick();assert.deepEqual(filters,['Tất cả']);actions++;
 button(safetyTree,'Danh bạ trợ giúp').props.onClick();button(tree,'Tìm').props.onClick();actions+=2;assert.equal(helped,1);assert.equal(searched,1);
 const shelf=nodes(tree).find(n=>n.type===IncidentTicketShelf);assert.ok(shelf);const shelfTree=IncidentTicketShelf(shelf.props);
 if(hasTicket){assert.ok(text(shelfTree).includes('3 bước đã lưu trước đây'));assert.ok(!text(shelfTree).includes('Bạn ghi nhận an toàn'));button(shelfTree,INCIDENTS[0].title).props.onClick();actions++;assert.equal(opened.at(-1)?.[0].id,ticket.incidentId);assert.equal(opened.at(-1)?.[1],'ticket');}
 else{let focused=0,scrolled=0;const heading=nodes(tree).find(n=>n.type==='h3');heading.props.ref.current={focus:()=>{focused++;},scrollIntoView:()=>{scrolled++;}};button(shelfTree,'Chọn sự cố').props.onClick();actions++;assert.equal(focused,1);assert.equal(scrolled,1);assert.equal(filters.at(-1),'Tất cả');assert.equal(opened.length,1);}
 assert.equal(JSON.stringify(tickets),before);
}
console.log(`PASS: ${renders} catalogue SSR/controller states and ${actions} callbacks; all filters, original first-action previews, illustration mapping, restored v211 safety/help action, Search, explicit follow-up and existing ticket destinations. Browser layout is unverified.`);
