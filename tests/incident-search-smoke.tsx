import React from 'react';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {INCIDENTS} from '../content/incident-catalog';
import {INCIDENT_SEARCH_TOOLS,normalizeIncidentQuery,searchIncidentLibrary,type IncidentSearchFilter} from '../lib/incident-search';
import {IncidentSearchContent} from '../components/incident-search-dialog';
import {backAppNavigation,createAppNavigation} from '../lib/app-navigation';
import {openIncidentScreen,readIncidentScreen} from '../lib/incident-navigation';
import type {IncidentTicket} from '../lib/incident-types';

assert.equal(normalizeIncidentQuery('  MẤT ĐIỆN THOẠI?!  '),'mat dien thoai');
assert.equal(normalizeIncidentQuery('Mất căn cước'.normalize('NFD')),'mat can cuoc');
assert.equal(normalizeIncidentQuery('🔥  ?!'),'');
const queries:[string,string][]=[['MẤT ĐIỆN THOẠI','phone'],['mat dien thoai','phone'],['mình bị mất căn cước','lost-documents'],['toi dang bi lua dao','scam'],['ngan hang','scam'],['IMEI','phone'],['hai mat','lost-documents'],['ngat nguon','power'],['thung lop','vehicle'],['xin khat tien','rent'],['di tre','late'],['rò rỉ ga','power']];
for(const [query,id] of queries)assert.ok(searchIncidentLibrary(query,'incidents').some(result=>result.id==='incident:'+id),query);
for(const incident of INCIDENTS)assert.equal(searchIncidentLibrary(incident.title,'incidents')[0]?.id,'incident:'+incident.id);
assert.ok(searchIncidentLibrary('ngan hang','incidents').find(result=>result.id==='incident:scam')?.description.includes('Tình huống:'));
assert.ok(searchIncidentLibrary('hai mat','incidents').find(result=>result.id==='incident:lost-documents')?.description.startsWith('Cần tránh: Không đăng công khai'));
for(const query of ['giặt đồ','thú cưng','outfit','xyz987654'])assert.equal(searchIncidentLibrary(query).length,0,query);
assert.equal(searchIncidentLibrary('','incidents').length,12);assert.equal(searchIncidentLibrary('','tools').length,10);assert.equal(searchIncidentLibrary('','tickets').length,12);
assert.equal(searchIncidentLibrary('','all').length,22);
assert.ok(searchIncidentLibrary('nhờ giúp','tools').some(result=>result.id==='tool:message'));
assert.ok(searchIncidentLibrary('khẩn cấp','tools').some(result=>result.id==='tool:help'));
assert.ok(searchIncidentLibrary('bằng chứng','tools').some(result=>result.id==='tool:followup'));
assert.ok(searchIncidentLibrary('phiếu','all').some(result=>result.kind==='ticket'));
for(const id of ['help','notes','followup'])assert.ok(searchIncidentLibrary('mat dien thoai','tools').some(result=>result.id==='tool:'+id));
assert.ok(searchIncidentLibrary('ngan hang','tools').some(result=>result.id==='tool:money'&&result.label.startsWith('Liên quan:')));
const ticket:IncidentTicket={incidentId:'phone',completedSteps:[INCIDENTS.find(i=>i.id==='phone')!.steps[0]],contact:'PRIVATE_CONTACT_129',evidence:'PRIVATE_EVIDENCE_362',checkpoint:'Tối nay',safe:false};
Object.freeze(ticket.completedSteps);Object.freeze(ticket);const tickets=Object.freeze({phone:ticket}),before=JSON.stringify(tickets);
assert.equal(searchIncidentLibrary('','all',tickets).filter(result=>result.kind==='ticket').length,1);
assert.equal(searchIncidentLibrary('PRIVATE_EVIDENCE_362','all',tickets).length,0);
assert.equal(searchIncidentLibrary('PRIVATE_CONTACT_129','all',tickets).length,0);
assert.ok(searchIncidentLibrary('mất điện thoại','tickets',tickets).some(result=>result.kind==='ticket'&&result.saved));

const nodes=(tree:any):any[]=>tree==null||typeof tree!=='object'?[]:Array.isArray(tree)?tree.flatMap(nodes):[tree,...nodes(tree.props?.children)];
const text=(tree:any):string=>tree==null||typeof tree==='boolean'?'':Array.isArray(tree)?tree.map(text).join(''):typeof tree==='object'?text(tree.props?.children):String(tree);
let renders=0,actions=0;
for(const dark of [false,true])for(const filter of ['all','incidents','tools','tickets'] as IncidentSearchFilter[])for(const query of ['','mat dien thoai','ngan hang','phiếu','giặt đồ']){
 const opened:[string,string][]=[],tools:string[]=[],changed:string[]=[],filters:string[]=[];let cleared=0;
 const tree=IncidentSearchContent({query,filter,tickets,onQuery:value=>changed.push(value),onFilter:value=>filters.push(value),onClear:()=>{cleared++;},onIncident:(incident,tab)=>opened.push([incident.id,tab]),onTool:tool=>tools.push(tool.id)});
 const html=renderToStaticMarkup(<div className="iphone-shell" data-theme={dark?'dark':'light'}><section className="life-editor incident-search-dialog">{tree}</section></div>);renders++;
 assert.doesNotMatch(html,/NaN|undefined|PRIVATE_EVIDENCE|PRIVATE_CONTACT/);assert.equal(opened.length+tools.length+changed.length+filters.length,0);
 const resultNodes=nodes(tree).filter(node=>node.type==='button'&&node.props['data-search-id']);
 const expected=searchIncidentLibrary(query,filter,tickets);
 assert.ok(resultNodes.every(node=>expected.some(result=>result.id===node.props['data-search-id'])));
 if(normalizeIncidentQuery(query)||filter!=='all')assert.deepEqual(resultNodes.map(node=>node.props['data-search-id']).sort(),expected.map(result=>result.id).sort());
 if(!expected.length)assert.ok(html.includes('Chưa tìm thấy nội dung phù hợp'));
 const selected=nodes(tree).filter(node=>node.type==='button'&&node.props['aria-pressed']);assert.equal(selected.length,1);
 assert.equal(text(selected[0]),filter==='all'?'Tất cả':filter==='incidents'?'Sự cố':filter==='tools'?'Công cụ':'Phiếu');
 const input=nodes(tree).find(node=>node.type==='input');assert.equal(input.props.type,'search');assert.equal(input.props.maxLength,160);
 input.props.onChange({target:{value:'Tôi bị mất CCCD'}});assert.equal(changed.at(-1),'Tôi bị mất CCCD');actions++;
 let prevented=0;nodes(tree).find(node=>node.type==='form').props.onSubmit({preventDefault:()=>{prevented++;}});assert.equal(prevented,1);assert.equal(opened.length+tools.length,0);actions++;
 for(const node of resultNodes){const result=expected.find(result=>result.id===node.props['data-search-id'])!;
  if(!normalizeIncidentQuery(query)&&filter==='all'&&result.kind==='tool')assert.equal(node.props['aria-label'],result.title);
  node.props.onClick();actions++;
  if(result.kind==='tool'){if(result.tool.target.kind==='tickets'){assert.equal(filters.at(-1),'tickets');assert.equal(changed.at(-1),'');}else assert.equal(tools.at(-1),result.tool.id);}
  else {assert.deepEqual(opened.at(-1),[result.incident.id,result.tab]);assert.equal(result.tab,result.kind==='ticket'?'ticket':'guide');}
 }
 const clear=nodes(tree).find(node=>node.props?.['aria-label']==='Xoá từ khoá');if(query){assert.ok(clear);clear.props.onClick();assert.equal(cleared,1);actions++;}else assert.equal(clear,undefined);
 for(const node of nodes(tree).filter(node=>node.type==='button'&&text(node).startsWith('Xem đủ'))){node.props.onClick();assert.ok(['incidents','tools','tickets'].includes(filters.at(-1)!));actions++;}
}
for(const result of searchIncidentLibrary('','tickets',tickets).concat(searchIncidentLibrary('','incidents',tickets))){
 assert.notEqual(result.kind,'tool');if(result.kind==='tool')continue;
 const state=createAppNavigation('guest');state.current={app:'incident',homePage:0,view:'home',entryView:'home',scrollTop:310};
 const next=openIncidentScreen(state,state.current,'incident',result.incident.id,result.tab);
 assert.deepEqual(readIncidentScreen(next.current.view),{kind:'detail',id:result.incident.id,tab:result.tab});assert.equal(backAppNavigation(next).current.scrollTop,310);
}
assert.equal(JSON.stringify(tickets),before);
assert.deepEqual(INCIDENT_SEARCH_TOOLS.filter(tool=>tool.target.kind==='app').map(tool=>tool.target.kind==='app'?tool.target.app:'').sort(),['calendar','documents','health','message','money','mood','notes','transport']);
console.log(`PASS: Vietnamese/accent-free/full-step search, all 12 guides and 10 scoped tools, private-field exclusion, ${renders} UI states, ${actions} explicit callbacks and 24 exact guide/ticket return routes. Browser focus and layout are unverified.`);
