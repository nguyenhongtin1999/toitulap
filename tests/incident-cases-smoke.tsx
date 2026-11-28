import * as React from 'react';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {INCIDENTS} from '../content/incident-catalog';
import {INCIDENT_PLAYBOOKS} from '../content/incident-playbooks';
import {INCIDENT_CASE_MESSAGES} from '../content/incident-messages';
import {IncidentDetailPage} from '../components/incident-detail-page';
import {IncidentSituation} from '../components/incident-playbook-sections';
import {IncidentToolbox,type IncidentToolboxProps} from '../components/incident-toolbox';
import {IncidentCaptureReview} from '../components/incident-followup-tools';
import {emptyIncidentWorkspace,selectIncidentBranch,createIncidentSession,rememberIncidentWorkspace,readIncidentWorkspace,type IncidentWorkspace} from '../lib/incident-followup';
import {emptyIncidentToolDraft,incidentCaseMessage,incidentMessageSlots,incidentMessageWithSummary,incidentToolOutput,type IncidentToolDraft} from '../lib/incident-tools';
import {searchIncidentLibrary} from '../lib/incident-search';
import {incidentText} from '../lib/tool-exports.mjs';
import {incidentBranchBook} from '../lib/incident-branch';
import type {IncidentPlaybook} from '../lib/incident-playbook-types';
const hooks=React as unknown as {__resetHooks:()=>void;__beginRender:()=>void};
const nodes=(t:any):any[]=>t==null||typeof t!=='object'?[]:Array.isArray(t)?t.flatMap(nodes):[t,...nodes(t.props?.children)];
const text=(t:any):string=>t==null||typeof t==='boolean'?'':Array.isArray(t)?t.map(text).join(''):typeof t==='object'?text(t.props?.children):String(t);
const button=(t:any,label:string)=>{const n=nodes(t).find(n=>n.type==='button'&&text(n).trim()===label);assert.ok(n,label);return n;};
const field=(t:any,label:string)=>{const n=nodes(t).find(n=>n.type==='label'&&text(n).trim()===label);assert.ok(n,label);return nodes(n).find(n=>n.type==='input'||n.type==='textarea');};
function filled(baseBook:IncidentPlaybook,tag:string,branchId=baseBook.branches[0].id):IncidentToolDraft{
 const book=incidentBranchBook(baseBook,branchId);
 const result=emptyIncidentToolDraft(book,'PRIVATE_CASE_MESSAGE_947 '+tag);
 if(book.tool.kind==='record')result.values=Object.fromEntries(book.tool.fields!.map(f=>[f.id,'PRIVATE_CASE_VALUE_826 '+tag+' '+f.id]));
 else if(book.tool.kind==='quote')result.values={fee0:'100000',fee1:'200000',fee2:'0',vendor:'PRIVATE_CASE_VALUE_826 '+tag};
 else if(book.tool.kind==='budget')result.values={cash:'100000',food:'120000',travel:'20000',essential:'0'};
 else if(book.tool.kind==='rent')result.values={due:'2000000',cash:'1000000',reserve:'300000',plan:'PRIVATE_CASE_VALUE_826 '+tag};
 else if(book.tool.kind==='eta')result.values={start:'23:50',prep:'5',travel:'20',last:'5',buffer:'10'};
 else if(book.tool.kind==='grounding'){result.values={next:'PRIVATE_CASE_VALUE_826 '+tag};result.ground=2;}
 else if(book.tool.kind==='bill')result.values={previous:'100,5',current:'125,75',price:'3000',fees:'10000',billed:'85750'};
 else result.checked=[book.tool.items![tag.endsWith('2')?1:0]];
 return result;
}
let states=0,actions=0,templates=0;
assert.deepEqual(Object.keys(INCIDENT_CASE_MESSAGES).sort(),INCIDENTS.map(i=>i.id).sort());
assert.equal(incidentMessageSlots('[] [ ] [x] [X] [giờ] [nơi]'),2);assert.equal(incidentMessageSlots('Đã viết đủ, không có ngoặc.'),0);
assert.deepEqual(incidentMessageWithSummary('Nội dung riêng\nGiữ nguyên dòng.','Tóm tắt'),{text:'Nội dung riêng\nGiữ nguyên dòng.\n\nTóm tắt',changed:true,error:''});
assert.equal(incidentMessageWithSummary('Đã có\nTóm tắt','Tóm tắt').changed,false);assert.equal(incidentMessageWithSummary('abc',' ').text,'abc');assert.equal(incidentMessageWithSummary('','x'.repeat(3000)).text.length,3000);assert.match(incidentMessageWithSummary('x'.repeat(2999),'y').error,/3.000/);assert.equal(incidentMessageWithSummary('x'.repeat(2999),'y').text,'x'.repeat(2999));

for(const incident of INCIDENTS){
 const book=INCIDENT_PLAYBOOKS[incident.id],messages=INCIDENT_CASE_MESSAGES[incident.id],before=JSON.stringify({book,messages}),[first,second,third]=book.branches;
 assert.deepEqual(Object.keys(messages).sort(),book.branches.map(b=>b.id).sort());assert.equal(new Set(Object.values(messages).map(m=>m.draft)).size,3);
 assert.equal(incidentCaseMessage('__proto__',first.id,book.message),book.message);assert.equal(incidentCaseMessage(incident.id,'constructor',book.message),book.message);
 const guide=incidentText(incident,book,messages);for(const branch of book.branches){const m=incidentCaseMessage(incident.id,branch.id,book.message);assert.equal(m,messages[branch.id]);assert.ok(m.title.trim()&&m.draft.trim()&&m.draft.length<=3000);assert.ok(['support','landlord','work'].includes(m.scenario));assert.ok(guide.includes(m.title)&&guide.includes(m.draft));assert.ok(searchIncidentLibrary(m.title).some(r=>r.kind==='incident'&&r.incident.id===incident.id),incident.id+': '+m.title);templates++;}
 let workspace=emptyIncidentWorkspace(incident.id),session=createIncidentSession('owner-a');assert.equal(workspace.tool.message,messages[first.id].draft);const expected:Record<string,IncidentToolDraft>={};
 for(const [index,branch] of book.branches.entries()){
  workspace=selectIncidentBranch(incident.id,workspace,branch.id);assert.equal(workspace.branchId,branch.id);assert.deepEqual(workspace.tool.values,{});assert.deepEqual(workspace.tool.checked,[]);assert.equal(workspace.tool.message,messages[branch.id].draft);
  workspace={...workspace,tool:filled(book,branch.id+index,branch.id)};expected[branch.id]=workspace.tool;const snapshot=JSON.stringify(workspace);session=rememberIncidentWorkspace(session,'owner-a',incident.id,workspace);const copy=readIncidentWorkspace(session,'owner-a',incident.id)!;assert.deepEqual(copy,workspace);copy.tool.message='Changed outside';copy.tool.checked.push('External');assert.equal(JSON.stringify(workspace),snapshot);
 }
 for(const branch of [first,third,second,first]){const snapshot=JSON.stringify(workspace);const next=selectIncidentBranch(incident.id,workspace,branch.id);assert.equal(JSON.stringify(workspace),snapshot);workspace=next;assert.deepEqual(workspace.tool,expected[branch.id]);session=rememberIncidentWorkspace(session,'owner-a',incident.id,workspace);assert.deepEqual(readIncidentWorkspace(session,'owner-a',incident.id)!.tool,expected[branch.id]);}
 const sessionSnapshot=JSON.stringify(session),copy=readIncidentWorkspace(session,'owner-a',incident.id)!;copy.drafts![second.id].values.external='Changed archived copy';copy.drafts![third.id].checked.push('Changed archived checks');assert.equal(JSON.stringify(session),sessionSnapshot);assert.equal(readIncidentWorkspace(session,'owner-b',incident.id),undefined);assert.equal(rememberIncidentWorkspace(session,'owner-b',incident.id,workspace),session);
 assert.equal(selectIncidentBranch(incident.id,workspace,workspace.branchId),workspace);assert.equal(selectIncidentBranch(incident.id,workspace,'unknown'),workspace);assert.equal(selectIncidentBranch('__proto__',workspace,first.id),workspace);
 for(const bad of [{unknown:expected[first.id]},{[second.id]:{...expected[second.id],message:'x'.repeat(3001)}},{[second.id]:{...expected[second.id],checked:['UNKNOWN']}}])assert.equal(rememberIncidentWorkspace(session,'owner-a',incident.id,{...workspace,drafts:bad}),session);
 const incomplete={...workspace,tool:{...workspace.tool,message:'',values:{...workspace.tool.values}}};session=rememberIncidentWorkspace(session,'owner-a',incident.id,incomplete);assert.equal(readIncidentWorkspace(session,'owner-a',incident.id)!.tool.message,'');
 assert.equal(searchIncidentLibrary('PRIVATE_CASE_MESSAGE_947').length,0);assert.equal(searchIncidentLibrary('PRIVATE_CASE_VALUE_826').length,0);

 hooks.__resetHooks();let current:IncidentWorkspace|undefined;const props={incident,tab:'guide' as const,ready:true,initialWorkspace:{...workspace,branchId:first.id,tool:expected[first.id]},onWorkspaceChange:(next:IncidentWorkspace)=>{current=next;},onTab:()=>{},onCreate:()=>{},onToggle:()=>{},onUpdate:()=>{},onSave:async()=>{},onDownload:()=>{},onHelp:()=>{},onDraft:()=>{},onNote:()=>{},onOpenTool:()=>{}};
 const detail=()=>{hooks.__beginRender();return IncidentDetailPage(props);};let tree=detail(),tool=nodes(tree).find(n=>n.type===IncidentToolbox);const firstKey=tool.key;assert.deepEqual(tool.props.workspace,expected[first.id]);nodes(tree).find(n=>n.type===IncidentSituation).props.onSelect(second.id);actions++;tree=detail();tool=nodes(tree).find(n=>n.type===IncidentToolbox);assert.notEqual(tool.key,firstKey);assert.deepEqual(tool.props.workspace,expected[second.id]);assert.deepEqual(current!.drafts![first.id],expected[first.id]);tool.props.onWorkspace({...tool.props.workspace,message:'Edited second case'});actions++;tree=detail();nodes(tree).find(n=>n.type===IncidentSituation).props.onSelect(first.id);actions++;tree=detail();tool=nodes(tree).find(n=>n.type===IncidentToolbox);assert.equal(tool.key,firstKey);assert.deepEqual(tool.props.workspace,expected[first.id]);assert.equal(current!.drafts![second.id].message,'Edited second case');

 for(const branch of book.branches)for(const dark of [false,true]){
  hooks.__resetHooks();const handoffs:any[]=[],notes:string[]=[];let kept=0;const m=messages[branch.id];
  const p:IncidentToolboxProps={incident,book,branchId:branch.id,ready:true,workspace:filled(book,branch.id,branch.id),onWorkspace:value=>{p.workspace=value;},onDraft:(value,scenario)=>handoffs.push({value,scenario}),onNote:value=>notes.push(value),onOpenTool:()=>{},onKeep:()=>{kept++;return {ok:true,message:'saved'};}};
  const render=()=>{hooks.__beginRender();const result=IncidentToolbox(p),html=renderToStaticMarkup(<div data-theme={dark?'dark':'light'}>{result}</div>);states++;assert.doesNotMatch(html,/NaN|undefined|role="dialog"|aria-modal/);return result;};
  let t=render();assert.ok(text(t).includes(m.title)&&text(t).includes(branch.label));assert.equal(handoffs.length+notes.length+kept,0);const original=p.workspace.message,summary=incidentToolOutput(incident,book,branch.id,p.workspace.values,p.workspace.checked)!.text;assert.ok(summary.includes(branch.label));
  button(t,'Dùng lại mẫu này').props.onClick();actions++;t=render();assert.equal(p.workspace.message,m.draft);assert.ok(button(t,'Dùng lại mẫu này').props.disabled);assert.equal(kept,0);button(t,'Hoàn tác sửa tin').props.onClick();actions++;t=render();assert.equal(p.workspace.message,original);
  button(t,'Thêm tóm tắt vào tin').props.onClick();actions++;t=render();assert.equal(p.workspace.message,original+'\n\n'+summary);const appended=p.workspace.message;button(t,'Thêm tóm tắt vào tin').props.onClick();actions++;t=render();assert.equal(p.workspace.message,appended);assert.ok(text(t).includes('Bản tóm tắt này đã có trong tin.'));button(t,'Hoàn tác sửa tin').props.onClick();actions++;t=render();assert.equal(p.workspace.message,original);
  button(t,'Dùng lại mẫu này').props.onClick();actions++;t=render();field(t,'Nội dung bạn muốn nói').props.onChange({target:{value:'Manual change after using the template'}});actions++;t=render();assert.ok(!nodes(t).some(n=>n.type==='button'&&text(n)==='Hoàn tác sửa tin'));
  field(t,'Nội dung bạn muốn nói').props.onChange({target:{value:'x'.repeat(2999)}});actions++;t=render();button(t,'Thêm tóm tắt vào tin').props.onClick();actions++;t=render();assert.equal(p.workspace.message,'x'.repeat(2999));assert.ok(nodes(t).some(n=>n.props?.role==='alert'&&text(n).includes('3.000')));
  field(t,'Nội dung bạn muốn nói').props.onChange({target:{value:original}});actions++;t=render();assert.ok(!nodes(t).some(n=>n.props?.role==='alert'));assert.equal(handoffs.length+notes.length+kept,0);button(t,'Mở ở Soạn lời').props.onClick();actions++;assert.deepEqual(handoffs.at(-1),{value:original,scenario:m.scenario});const send=nodes(t).find(n=>n.type==='button'&&text(n)==='Đưa vào Soạn lời');if(send){send.props.onClick();actions++;assert.deepEqual(handoffs.at(-1),{value:summary,scenario:m.scenario});}
  button(t,'Giữ vào phiếu').props.onClick();actions++;t=render();const review=nodes(t).find(n=>n.type===IncidentCaptureReview);assert.equal(review.props.text,summary);assert.equal(kept,0);review.props.onCancel();actions++;t=render();assert.equal(kept,0);
  p.ready=false;t=render();assert.ok(button(t,'Dùng lại mẫu này').props.disabled);assert.ok(button(t,'Thêm tóm tắt vào tin').props.disabled);const snapshot=JSON.stringify(p.workspace);button(t,'Dùng lại mẫu này').props.onClick();actions++;assert.equal(JSON.stringify(p.workspace),snapshot);
  assert.ok(!nodes(t).some(n=>n.props?.className==='ip-message-priority'));
 }
 assert.equal(JSON.stringify({book,messages}),before);
}
assert.equal(INCIDENT_CASE_MESSAGES.key.locksmith.scenario,'support');assert.equal(INCIDENT_CASE_MESSAGES.key.inside.scenario,'landlord');assert.equal(INCIDENT_CASE_MESSAGES.rent['bill-error'].scenario,'support');assert.equal(INCIDENT_CASE_MESSAGES.overload['too-many'].scenario,'work');
console.log(`PASS: ${templates} contextual templates; ${states} SSR/controller states and ${actions} explicit actions. Case switches restore private fields, checklists and edited messages; owner/clone guards, empty drafts, correct writing scenarios, exact append/undo, duplicate/size limits, reviewed captures, public search and guide exports verified. Browser layout, focus, native clipboard and touch remain unverified.`);
