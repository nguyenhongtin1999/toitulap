import React from 'react';
import {ChecklistSelect} from '../components/checklist-select';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {ChecklistSituationSwitcher,ChecklistSituationFields,ChecklistSituationEditor,ChecklistSituationData,ChecklistSituationNotes,ChecklistTransferPreview} from '../components/checklist-situations';
import {ChecklistReviewResult} from '../components/checklist-review';
import {CHECKLIST_SITUATION_FIELDS,CHECKLIST_SITUATION_TEMPLATES} from '../lib/checklist-context.mjs';
import {makeChecklistSituation,type SituationKind,type SituationView,type ChecklistContext} from '../lib/checklist-situations';
import {CHECKLIST_TEMPLATES} from '../content/checklist-catalog.mjs';
import type {ChecklistToolTarget} from '../lib/checklist-tools';
const noop=()=>{};
const walk=(tree:any,fn:(element:any)=>void)=>{if(!React.isValidElement(tree))return;fn(tree);React.Children.forEach((tree.props as any).children,child=>walk(child,fn));};
const elements=(tree:any,type:any)=>{const rows:any[]=[];walk(tree,e=>{if(e.type===type)rows.push(e);});return rows;};
let renders=0,actions=0;
for(const [templateId,kind] of Object.entries(CHECKLIST_SITUATION_TEMPLATES) as [string,SituationKind][]){
 const context=makeChecklistSituation(templateId,null,'Phiếu riêng '+kind,{},[],'manual-a'),selected:(string|null)[]=[],created:string[]=[];
 const tree=ChecklistSituationSwitcher({kind,runs:[{id:'a',title:'A',context},{id:'b',title:'B',context:{...context,label:'Phiếu B'}}],runId:'a',onSelect:id=>selected.push(id),onCreate:()=>created.push(kind)}),html=renderToStaticMarkup(tree);renders++;
 assert.match(html,/Tạo phiếu kiểm tra riêng/);assert.match(html,/Mẫu chung/);assert.match(html,/Phiếu B/);assert.equal(created.length,0);
 elements(tree,ChecklistSelect)[0].props.onChange('b');elements(tree,ChecklistSelect)[0].props.onChange('');elements(tree,'button')[0].props.onClick();actions+=3;
 assert.deepEqual(selected,['b',null]);assert.deepEqual(created,[kind]);
 const changed:{key:string;value:string}[]=[],fields=ChecklistSituationFields({kind,fields:{},onChange:(key,value)=>changed.push({key,value})});renderToStaticMarkup(fields);renders++;
 const inputs=[...elements(fields,'input'),...elements(fields,'textarea')],definitions=CHECKLIST_SITUATION_FIELDS[kind];assert.equal(inputs.length,definitions.length);
 for(const input of inputs){assert.ok(definitions.some(f=>f.max===input.props.maxLength));input.props.onChange({target:{value:'Nội dung thử'}});actions++;}assert.equal(changed.length,definitions.length);
 let saves=0;const editor=renderToStaticMarkup(<ChecklistSituationEditor kind={kind} options={[]} initial={context} papers={[]} disabled={false} error="" storageLabel="trên thiết bị" onSave={()=>saves++} onCancel={noop}/>);renders++;
 assert.match(editor,/Tên phiếu/);assert.match(editor,/Lưu lượt mới/);assert.equal(saves,0);assert.ok(editor.includes(context.label));
}
const context:ChecklistContext=makeChecklistSituation('before-appointment',null,'Hẹn riêng',{day:'2026-10-10',time:'10:00',carry:'Hồ sơ\nÁo mưa'},[],'own');
const target:ChecklistToolTarget={app:'calendar',reminderDraft:{title:context.label,day:'2026-10-10',time:'10:00'},label:'Lịch',description:'Xem trước khi lưu'};
const view:SituationView={state:'manual',changed:false,fingerprint:'',facts:[{label:'Ngày hẹn',value:'10/10/2026'}],gaps:['Chưa ghi địa điểm'],missing:[],carry:['Hồ sơ','Áo mưa'],actions:[target],sourceNote:'Theo thông tin bạn ghi'};
const opened:ChecklistToolTarget[]=[],transferred:{kind:string;titles:string[]}[]=[],refreshed:string[]=[],edited:string[]=[];
const tree=ChecklistSituationData({context,view,onOpen:t=>opened.push(t),onRefresh:()=>refreshed.push('yes'),onEdit:()=>edited.push('yes'),onTransfer:(kind,titles)=>transferred.push({kind,titles})});const html=renderToStaticMarkup(tree);renders++;
assert.match(html,/10\/10\/2026/);assert.match(html,/1 điều còn cần xem lại/);assert.equal(opened.length,0);assert.equal(transferred.length,0);
for(const button of elements(tree,'button'))button.props.onClick();actions+=elements(tree,'button').length;assert.deepEqual(opened,[target]);assert.deepEqual(transferred,[{kind:'packing',titles:['Hồ sơ','Áo mưa']}]);assert.equal(refreshed.length,0);assert.equal(edited.length,1);
const stale=ChecklistSituationData({context,view:{...view,changed:true},onOpen:noop,onRefresh:()=>refreshed.push('refresh'),onEdit:noop,onTransfer:noop});assert.match(renderToStaticMarkup(stale),/Dấu tích hiện tại phản ánh lượt trước/);renders++;elements(stale,'button')[0].props.onClick();actions++;assert.deepEqual(refreshed,['refresh']);
for(const state of ['missing','conflict','loading'] as const){
 const unavailable=ChecklistSituationData({context,view:{...view,state,facts:[],carry:[],actions:[],sourceNote:'Nguồn chưa mở được'},onOpen:noop,onRefresh:noop,onEdit:noop,onTransfer:noop}),markup=renderToStaticMarkup(unavailable);renders++;
 assert.match(markup,/Nguồn chưa mở được/);assert.equal(elements(unavailable,'button').length,1);
 const template=CHECKLIST_TEMPLATES.find(t=>t.id==='before-appointment')!,result=ChecklistReviewResult({run:{items:template.items.map((item:{id:string;label:string})=>({...item,done:true,state:'checked'}))},template,onOpen:noop,blocker:'Nguồn chưa mở được',resolveTool:()=>null});assert.match(renderToStaticMarkup(result),/data-result="attention"/);renders++;
}
const missingContext={...context,recordKind:'reminder' as const,recordId:'deleted'};
const lostEditor=renderToStaticMarkup(<ChecklistSituationEditor kind="appointment" options={[]} initial={missingContext} papers={[]} disabled={false} error="" storageLabel="trên thiết bị" onSave={noop} onCancel={noop}/>);renders++;
assert.match(lostEditor,/Bản gốc chưa mở được/);assert.ok(lostEditor.includes('selected=""'));
const notes=renderToStaticMarkup(<ChecklistSituationNotes context={context}/>);renders++;assert.match(notes,/Hồ sơ/);assert.match(notes,/Thông tin đã ghi/);
let saved=0,cancelled=0;const chosen:string[]=[],preview={kind:'shopping' as const,source:'Phiếu',titles:['Cà chua','Trứng'],baseline:'{}'};
const transfer=ChecklistTransferPreview({preview,chosen:['Cà chua'],disabled:false,error:'',onChoose:(title,selected)=>{if(selected)chosen.push(title);},onConfirm:()=>saved++,onCancel:()=>cancelled++});const transferHtml=renderToStaticMarkup(transfer);renders++;
assert.match(transferHtml,/Thêm 1 món đã chọn/);assert.equal(saved,0);elements(transfer,'input')[1].props.onChange({target:{checked:true}});actions++;
const controls=elements(transfer,'button');controls[0].props.onClick();controls[1].props.onClick();actions+=2;assert.equal(saved,1);assert.equal(cancelled,1);assert.deepEqual(chosen,['Trứng']);
for(const props of [{chosen:[] as string[],disabled:false},{chosen:['Cà chua'],disabled:true}]){
 const blocked=ChecklistTransferPreview({preview,error:'Danh sách đã đổi',...props,onChoose:noop,onConfirm:noop,onCancel:noop});renders++;assert.equal(elements(blocked,'button')[1].props.disabled,true);assert.match(renderToStaticMarkup(blocked),/Danh sách đã đổi/);
}
const noDuplicates=ChecklistTransferPreview({preview:{...preview,titles:[]},chosen:[],error:'',disabled:false,onChoose:noop,onConfirm:noop,onCancel:noop});renders++;assert.match(renderToStaticMarkup(noDuplicates),/Tất cả các món này đã có/);assert.equal(elements(noDuplicates,'input').length,0);
console.log(`Checklist phase 2: ${renders} rendered states, ${actions} explicit callbacks; render performs no saves, sends or transfers.`);
