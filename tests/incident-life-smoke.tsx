import * as React from 'react';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {INCIDENTS} from '../content/incident-catalog';
import {INCIDENT_LIFE_GUIDES,LIFE_SOURCES} from '../content/incident-life-cases';
import {INCIDENT_PLAYBOOKS} from '../content/incident-playbooks';
import {INCIDENT_CASE_MESSAGES} from '../content/incident-messages';
import {INCIDENT_FOLLOWUPS} from '../content/incident-followups';
import {IncidentDetailPage} from '../components/incident-detail-page';
import {IncidentToolbox,type IncidentToolboxProps} from '../components/incident-toolbox';
import {IncidentSearchContent} from '../components/incident-search-dialog';
import {incidentBill,parseIncidentMeter,incidentToolOutput} from '../lib/incident-tools';
import {incidentBranchBook} from '../lib/incident-branch';
import {createIncidentSession,emptyIncidentWorkspace,selectIncidentBranch,readIncidentWorkspace,rememberIncidentWorkspace,incidentTicketText} from '../lib/incident-followup';
import {searchIncidentLibrary} from '../lib/incident-search';
import {incidentText} from '../lib/tool-exports.mjs';
import {normalizeRecords} from '../lib/account-data.mjs';
const hooks=React as unknown as {__resetHooks:()=>void;__beginRender:()=>void};
const nodes=(t:any):any[]=>t==null||typeof t!=='object'?[]:Array.isArray(t)?t.flatMap(nodes):[t,...nodes(t.props?.children)];
const text=(t:any):string=>t==null||typeof t==='boolean'?'':Array.isArray(t)?t.map(text).join(''):typeof t==='object'?text(t.props?.children):String(t);
const field=(t:any,label:string)=>{const n=nodes(t).find(n=>n.type==='label'&&text(n).trim()===label);assert.ok(n,label);return nodes(n).find(n=>n.type==='input'||n.type==='textarea');};
const button=(t:any,label:string)=>{const n=nodes(t).find(n=>n.type==='button'&&text(n).trim()===label);assert.ok(n,label);return n;};
const legacy:Record<string,string[]>={
 scam:['Chụp lại bằng chứng','Khóa tài khoản liên quan','Gọi kênh chính thức của ngân hàng'],key:['Kiểm tra lối vào an toàn','Gọi người tin cậy','Xác minh giá trước khi gọi thợ'],money:['Xem số tiền dùng được','Tắt khoản không thiết yếu','Nhờ người tin cậy nếu thiếu nhu cầu cơ bản'],overload:['Đặt hai chân xuống sàn','Uống vài ngụm nước','Chọn việc trong một giờ tới'],power:['Đưa người ra chỗ an toàn','Ngắt nguồn nếu có thể làm an toàn','Gọi chủ trọ hoặc đơn vị chuyên môn'],late:['Gửi một câu báo sớm','Chỉ mang đồ thiết yếu','Chọn tuyến an toàn'],phone:['Dùng thiết bị tin cậy để định vị','Khóa SIM và tài khoản quan trọng','Ghi lại IMEI hoặc thông tin máy'],'lost-documents':['Khóa tài khoản liên quan nếu cần','Trình báo hoặc xác nhận mất đúng nơi','Lập checklist cấp lại từng giấy tờ'],vehicle:['Bật cảnh báo và quan sát xung quanh','Gửi vị trí cho người tin cậy','Xác minh tiệm hoặc cứu hộ trước khi đồng ý'],rent:['Giữ tiền ăn và đi lại tối thiểu','Đề xuất ngày trả hoặc chia hai đợt','Ghi lại thỏa thuận đã xác nhận'],'fire-flood':['Đi theo lối thoát an toàn','Ngắt điện nếu làm được từ vị trí khô ráo','Xác nhận người ở cùng đã ra ngoài'],'sick-alone':['Ghi lại triệu chứng và thời điểm','Chuẩn bị giấy tờ, nước và điện thoại','Tìm hỗ trợ y tế khi có dấu hiệu nặng'],
};
for(const [raw,expected] of [['0',0],['1234,567',1234567],['1234.5',1234500],['999999999,999',999999999999],[' 10 ',10000]] as const)assert.equal(parseIncidentMeter(raw),expected);
for(const raw of ['','-1','1e2','NaN','1.234.567','12,3456','1000000000','1 000','1,2.3'])assert.equal(parseIncidentMeter(raw),null,raw);
assert.deepEqual(incidentBill('100,5','125,75','3.000','10.000','85.750'),{quantity:25.25,rate:3000,fees:10000,billed:85750,subtotal:75750,expected:85750,difference:0});
assert.equal(incidentBill('1','1','0','0','0')?.difference,0);
assert.equal(incidentBill('0','0,001','500','0','1')?.expected,1,'round a half đồng exactly');
assert.equal(incidentBill('0','0,001','499','0','0')?.expected,0);
assert.equal(incidentBill('0','1','1000','0','1100')?.difference,100);
assert.equal(incidentBill('0','1','1000','0','900')?.difference,-100);
for(const [previous,current,price,fees,billed] of [['2','1','1','0','0'],['0','','1','0','0'],['0','1','1','','0'],['0','1','-1','0','0'],['0','999999999,999','1000000000000','0','0']] as const)assert.equal(incidentBill(previous,current,price,fees,billed),null);
let states=0,actions=0;
const emptyProps={ready:true,onTab:()=>{},onCreate:()=>{},onToggle:()=>{},onUpdate:()=>{},onSave:async()=>{},onDownload:()=>{},onHelp:()=>{},onDraft:()=>{},onNote:()=>{},onOpenTool:()=>{}};
for(const incident of INCIDENTS){
 const life=INCIDENT_LIFE_GUIDES[incident.id],book=INCIDENT_PLAYBOOKS[incident.id];assert.deepEqual(incident.steps,legacy[incident.id]);assert.equal(life.cases.length,3);
 const exported=incidentText(incident,book,INCIDENT_CASE_MESSAGES[incident.id]);
 for(const [i,c] of life.cases.entries()){
  // Clear and former public names must still lead to the same stable case, with or without accents/filler.
  for(const name of [c.label,...(c.aliases||[])])for(const query of [name,'tôi đang '+name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d')]){
   const hit=searchIncidentLibrary(query,'incidents')[0];assert.ok(hit&&hit.kind==='incident',query);assert.equal(hit.incident.id,incident.id,query);assert.equal(hit.branchId,c.id,query);
  }
  const selectedText=incidentText(incident,book,INCIDENT_CASE_MESSAGES[incident.id],c.id);
  assert.equal((selectedText.match(/TÌNH HUỐNG: /g)||[]).length,1);
  for(const value of [c.label,c.title,c.message.draft,c.finish.result,c.finish.fallback,c.finish.avoid,...c.workflow.flatMap(s=>[s.title,...(s.actions||[s.body]),s.check]),...(book.branches[i].obstacles||[]).flatMap(o=>[o.title,...(o.actions||[o.next]),o.ask,o.expect]),...book.sources.map(source=>source.url)])assert.ok(selectedText.includes(value),c.id+': selected export '+value);
  assert.deepEqual([...selectedText.matchAll(/^([1-3])\. (.+)$/gm)].map(match=>match[2]),c.workflow.map(step=>step.title),'only this case has numbered steps');
  for(const other of life.cases.filter(v=>v.id!==c.id))for(const value of [other.title,other.message.draft])assert.ok(!selectedText.includes(value),'selected file excludes other case: '+value);
  assert.equal(c.workflow.length,3);assert.equal(INCIDENT_CASE_MESSAGES[incident.id][c.id],c.message);assert.equal(INCIDENT_FOLLOWUPS[incident.id].tasks[i],c.followup);assert.equal(incidentBranchBook(book,c.id).tool,c.tool);assert.ok(!['eta','grounding'].includes(c.tool.kind));
  for(const value of [c.title,c.finish.result,c.finish.fallback,c.finish.avoid,c.tool.title,c.message.draft,...c.workflow.flatMap(s=>[s.title,...(s.actions||[s.body]),s.check])])assert.ok(exported.includes(value),incident.id+': export '+value);
  if(c.tool.fields){const out=incidentToolOutput(incident,book,c.id,Object.fromEntries(c.tool.fields.map(f=>[f.id,'x'.repeat(300)])));assert.ok(out&&out.text.length<=2000,'all full-size records must fit reviewed capture');}
  for(const dark of [false,true]){
   hooks.__resetHooks();let changes=0;const downloads:string[]=[];const workspace=selectIncidentBranch(incident.id,emptyIncidentWorkspace(incident.id),c.id),tree=IncidentDetailPage({...emptyProps,incident,tab:'guide',initialWorkspace:workspace,onUpdate:()=>{changes++;},onCreate:()=>{changes++;},onDownload:(caseId:string)=>{downloads.push(incidentText(incident,book,INCIDENT_CASE_MESSAGES[incident.id],caseId));}}),html=renderToStaticMarkup(<div className="iphone-shell" data-theme={dark?'dark':'light'}><div className="mini-app-screen app-incident">{tree}</div></div>);states++;
   for(const value of [c.title,...c.workflow.flatMap(s=>[s.title,...(s.actions||[s.body]),s.check]),c.finish.result])assert.ok(html.includes(value.replaceAll('&','&amp;')),incident.id+': rendered workflow');
   for(const other of life.cases.filter(v=>v.id!==c.id))for(const action of other.workflow[0].actions||[other.workflow[0].body])assert.ok(!html.includes(action.replaceAll('&','&amp;')),'do not stack other cases');
   assert.doesNotMatch(html,/role="dialog"|progressbar|ip-escalation|incident-detail-first|Từng việc, rõ cách làm/);
   const stages=nodes(tree).filter(n=>n.type==='details'&&n.props.className==='il-stage ip-glass');assert.equal(stages.length,3);assert.equal(stages[0].props.open,true);assert.ok(stages.slice(1).every(n=>n.props.open===false));
   const tool=nodes(stages[c.toolAt??1]).find(n=>n.type===IncidentToolbox);assert.ok(tool);assert.equal(tool.props.branchId,c.id);assert.equal(tool.props.collapsed,true);assert.equal(nodes(stages).filter(n=>n.type===IncidentToolbox).length,1);assert.equal(changes,0);
   const download=nodes(tree).find(n=>n.type==='button'&&n.props.className==='incident-detail-download');assert.ok(download.props['aria-label'].includes(c.label));download.props.onClick();actions++;assert.deepEqual(downloads,[selectedText]);assert.equal(changes,0);
   const ticket={incidentId:incident.id,completedSteps:[...legacy[incident.id]],contact:'PRIVATE_LIFE_CONTACT_624',evidence:'PRIVATE_LIFE_EVIDENCE_624',checkpoint:'Ngày mai',safe:false};const before=JSON.stringify(ticket);hooks.__resetHooks();const record=IncidentDetailPage({...emptyProps,incident,tab:'ticket',ticket,onFollowupSave:()=>({ok:true,message:'saved'})}),legacyPanel=nodes(record).find(n=>n.props?.className==='il-legacy');assert.ok(legacyPanel);assert.equal(legacyPanel.props.open,undefined);assert.ok(text(legacyPanel).includes('không tính là tiến độ lộ trình mới'));assert.equal(nodes(record).filter(n=>n.props?.role==='progressbar').length,0);
   const newTicket=IncidentDetailPage({...emptyProps,incident,tab:'ticket',ticket:{...ticket,completedSteps:[]}});assert.ok(!nodes(newTicket).some(n=>n.props?.className==='il-legacy'));assert.equal(JSON.stringify(ticket),before);
   const normalized=normalizeRecords({'ttl-os-incident-tickets':JSON.stringify({[incident.id]:ticket})});assert.deepEqual(JSON.parse(normalized['ttl-os-incident-tickets'])[incident.id],ticket);assert.ok(incidentTicketText(incident,ticket).includes('CÁC BƯỚC ĐÃ LƯU TRƯỚC ĐÂY'));
  }
 }
 assert.ok(!exported.includes(incident.steps[0]),'new guide export must not append legacy steps');
}
// Reject unknown case requests rather than silently downloading a different or full guide.
for(const bad of ['',null,{},'../other','not-a-case'])assert.throws(()=>incidentText(INCIDENTS[0],INCIDENT_PLAYBOOKS[INCIDENTS[0].id],{},bad),RangeError);
assert.throws(()=>incidentText(INCIDENTS[0],undefined,{},'money-sent'),RangeError);
// A different tool per case must validate against that case, including the archived draft.
const id='rent',book=INCIDENT_PLAYBOOKS.rent;let workspace=emptyIncidentWorkspace(id);workspace.tool.values={due:'2000000',cash:'1000000',reserve:'300000',plan:'Riêng tư'};
workspace=selectIncidentBranch(id,workspace,'bill-error');workspace.tool.values={previous:'100,5',current:'125,75',price:'3000',fees:'10000',billed:'85750'};const session=rememberIncidentWorkspace(createIncidentSession('a'),'a',id,workspace);assert.deepEqual(readIncidentWorkspace(session,'a',id),workspace);assert.equal(readIncidentWorkspace(session,'b',id),undefined);assert.equal(selectIncidentBranch(id,workspace,'before-due').tool.values.plan,'Riêng tư');
assert.equal(rememberIncidentWorkspace(session,'a',id,{...workspace,tool:{...workspace.tool,values:{due:'200'}}}),session,'wrong tool fields refused');
assert.equal(rememberIncidentWorkspace(session,'a',id,{...workspace,drafts:{'before-due':{...workspace.tool}}}),session,'wrong archived tool refused');
// Open stages and tool disclosures survive case switches, detours and remounts.
hooks.__resetHooks();let viewSession=createIncidentSession('view-owner');const detailProps={...emptyProps,incident:INCIDENTS.find(i=>i.id==='rent')!,tab:'guide' as const,onWorkspaceChange:(value:any)=>{viewSession=rememberIncidentWorkspace(viewSession,'view-owner','rent',value);}};
const renderDetail=()=>{hooks.__beginRender();states++;return IncidentDetailPage(detailProps);};let detail=renderDetail();let stages=nodes(detail).filter(n=>n.props?.className==='il-stage ip-glass');let toggled={open:false};stages[0].props.onToggle({target:toggled,currentTarget:toggled});actions++;detail=renderDetail();stages=nodes(detail).filter(n=>n.props?.className==='il-stage ip-glass');toggled={open:true};stages[1].props.onToggle({target:toggled,currentTarget:toggled});actions++;detail=renderDetail();nodes(detail).find(n=>n.type===IncidentToolbox).props.onView({tool:true,message:true,related:true});actions++;detail=renderDetail();
const viewBefore=JSON.stringify(viewSession);stages=nodes(detail).filter(n=>n.props?.className==='il-stage ip-glass');stages[1].props.onToggle({target:{open:false},currentTarget:{open:true}});actions++;assert.equal(JSON.stringify(viewSession),viewBefore,'nested detail toggles must not alter a stage');
let savedView=readIncidentWorkspace(viewSession,'view-owner','rent')!;assert.deepEqual(savedView.views?.['before-due'],{stages:[1],tool:true,message:true,related:true});const changedCase=selectIncidentBranch('rent',savedView,'bill-error');assert.ok(!changedCase.views?.['bill-error']);assert.deepEqual(selectIncidentBranch('rent',changedCase,'before-due').views,savedView.views);
const cloned=readIncidentWorkspace(viewSession,'view-owner','rent')!;cloned.views!['before-due'].stages.push(2);assert.equal(JSON.stringify(viewSession),viewBefore);assert.equal(readIncidentWorkspace(viewSession,'other-owner','rent'),undefined);
for(const invalid of [{unknown:{stages:[0],tool:false,message:false,related:false}},{'before-due':{stages:[3],tool:false,message:false,related:false}},{'before-due':{stages:[0,0],tool:false,message:false,related:false}},{'before-due':{stages:[],tool:'yes',message:false,related:false}}])assert.equal(rememberIncidentWorkspace(viewSession,'view-owner','rent',{...savedView,views:invalid as any}),viewSession);
hooks.__resetHooks();hooks.__beginRender();const resumed=IncidentDetailPage({...detailProps,initialWorkspace:savedView});stages=nodes(resumed).filter(n=>n.props?.className==='il-stage ip-glass');assert.deepEqual(stages.map(n=>n.props.open),[false,true,false]);assert.equal(nodes(resumed).find(n=>n.type===IncidentToolbox).props.view.message,true);
// Exercise all bill fields and exact handoff, including a zero bill and an invalid/backwards reading.
hooks.__resetHooks();const drafts:string[]=[],notes:string[]=[];const props:IncidentToolboxProps={incident:INCIDENTS.find(i=>i.id===id)!,book,branchId:'bill-error',ready:true,collapsed:true,workspace:selectIncidentBranch(id,emptyIncidentWorkspace(id),'bill-error').tool,onWorkspace:w=>{props.workspace=w;},onDraft:v=>drafts.push(v),onNote:v=>notes.push(v),onOpenTool:()=>{}};
hooks.__resetHooks();const renderTool=()=>{hooks.__beginRender();states++;return IncidentToolbox(props);};let tree=renderTool();assert.equal(nodes(tree).find(n=>n.props?.className==='ip-tool ip-glass').props.open,undefined);
for(const [label,value] of [['Chỉ số cũ','100,5'],['Chỉ số mới','125,75'],['Đơn giá được báo (đồng / đơn vị)','3000'],['Phí chung / thuế tính riêng (đồng)','10000'],['Tổng khoản đang được thu (đồng)','90000']]){field(tree,label).props.onChange({target:{value}});actions++;tree=renderTool();}
assert.ok(text(tree).includes('4.250'));const output=incidentToolOutput(props.incident,book,'bill-error',props.workspace.values)!;assert.ok(output.text.includes('Không kiểm tra biểu giá bậc thang'));assert.equal(notes.length+drafts.length,0);button(tree,'Mở ở Ghi nhanh').props.onClick();button(tree,'Đưa vào Soạn lời').props.onClick();actions+=2;assert.equal(notes[0],output.text);assert.equal(drafts[0],output.text);
field(tree,'Chỉ số mới').props.onChange({target:{value:'99'}});actions++;tree=renderTool();assert.ok(!nodes(tree).some(n=>n.type==='textarea'&&n.props.readOnly));assert.ok(text(tree).includes('Chưa đủ số hợp lệ'));
props.view={stages:[1],tool:false,message:false,related:false};props.onView=patch=>{props.view={...props.view!,...patch};};tree=renderTool();for(const [className,key] of [['ip-tool ip-glass','tool'],['ip-message ip-glass','message'],['il-related-tools','related']] as const){const node=nodes(tree).find(n=>n.type==='details'&&n.props.className===className);assert.ok(node);const target={open:true};node.props.onToggle({target,currentTarget:target});actions++;assert.equal(props.view[key],true);tree=renderTool();assert.equal(nodes(tree).find(n=>n.type==='details'&&n.props.className===className).props.open,true);}const beforeNested=JSON.stringify(props.view);nodes(tree).find(n=>n.props?.className==='ip-tool ip-glass').props.onToggle({target:{open:false},currentTarget:{open:true}});assert.equal(JSON.stringify(props.view),beforeNested);
// Search passes the selected case to the page, instead of making the user choose it again.
for(const [query,id,branchId] of [['hoàn cọc','rent','overdue'],['tiền trừ chưa nhận','scam','credentials'],['BHYT / VNeID lỗi','sick-alone','worse'],['sửa xong vẫn lỗi','vehicle','service'],['thợ báo phát sinh','key','locksmith'],['hồ sơ đang cần gấp','lost-documents','other'],['trễ hạn bàn giao','late','missed']]){
 const result=searchIncidentLibrary(query,'incidents').find(r=>r.kind==='incident'&&r.incident.id===id);assert.ok(result&&result.kind==='incident');assert.equal(result.branchId,branchId,query);let opened:any;const tree=IncidentSearchContent({query,filter:'incidents',tickets:{},onQuery:()=>{},onFilter:()=>{},onClear:()=>{},onIncident:(incident,tab,branch)=>{opened=[incident.id,tab,branch];},onTool:()=>{}});nodes(tree).find(n=>n.type==='button'&&n.props['data-search-id']==='incident:'+id).props.onClick();actions++;assert.deepEqual(opened,[id,'guide',branchId]);
}
for(const query of ['thú cưng','giặt đồ','outfit','PRIVATE_LIFE_EVIDENCE_624'])assert.equal(searchIncidentLibrary(query).length,0,query);
assert.ok(LIFE_SOURCES.identity.url.includes('1787732411'),'use the August 2026 announcement, not a repealed standalone procedure');
assert.ok(!Object.values(LIFE_SOURCES).some(s=>s.url.includes('matt=26093')));
console.log(`PASS: 36 everyday case routes, selected tools, source scope, 108 ordered steps, no legacy progress migration, original ticket normalization, full guide exports, fixed-point bill boundaries, ${states} SSR/controller states and ${actions} explicit actions. Browser layout/native disclosure focus unverified.`);
