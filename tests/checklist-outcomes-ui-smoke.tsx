import React from 'react';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {ChecklistActionEditor,ChecklistOutcomeReceipt,checklistOutcomeTarget,type ChecklistOutcome} from '../components/checklist-actions';
import {ChecklistReviewItem,ChecklistReviewResult,type ReviewItem} from '../components/checklist-review';
import {ChecklistCustomOutputs} from '../components/checklist-custom-outputs';
import {ChecklistSelect} from '../components/checklist-select';
import {ChecklistRecordPicker,ChecklistTaskChoices} from '../components/checklist-record-picker';
import {CHECKLIST_TEMPLATES} from '../content/checklist-catalog.mjs';
import {emptyDiary,emptyFinance,emptyPantry,emptyShopping} from '../lib/everyday';
import {emptyHome,emptyPacking,emptyReading,emptyWriting,resolvePacking,type LifeValues} from '../lib/life-tools';
import {emptyPets} from '../lib/pet-care.mjs';
import {emptyMoving} from '../lib/moving';
import {emptyPapers} from '../lib/papers-os.mjs';
import {emptyClothing} from '../lib/clothing-records.mjs';
import {prepareChecklistAction,checklistActionBaseline,checklistOutcomeCounts} from '../lib/checklist-outcomes.mjs';

const at=Date.parse('2026-10-08T13:00:00Z'),noop=()=>{};
const values:LifeValues={diary:emptyDiary(),finance:emptyFinance(),pantry:emptyPantry(),shopping:emptyShopping(),home:emptyHome(),packing:emptyPacking(),writing:emptyWriting(),guides:emptyReading(),moving:emptyMoving(),papers:emptyPapers() as LifeValues['papers'],clothing:emptyClothing() as LifeValues['clothing'],pets:emptyPets()};
values.packing.items=resolvePacking(values.packing.context);
const walk=(tree:any,fn:(element:any)=>void)=>{if(!React.isValidElement(tree))return;fn(tree);React.Children.forEach((tree.props as any).children,child=>walk(child,fn));};
const buttons=(tree:any)=>{const result:any[]=[];walk(tree,e=>{if(e.type==='button')result.push(e);});return result;};
let calls=0;
const mapped=(CHECKLIST_TEMPLATES as {items:ReviewItem[]}[]).flatMap(t=>t.items).find(i=>i.id==='day-start-1')!;
const action=ChecklistReviewItem({item:mapped,onToggle:()=>{throw new Error('An action must not use the checkbox callback');},onState:noop,onAction:()=>{calls++;}});
const actionButtons=buttons(action);assert.equal(actionButtons[0].props.role,undefined);actionButtons[0].props.onClick();assert.equal(calls,1);
assert.ok(actionButtons.find(b=>b.props.children?.[1]==='Đã có kết quả lưu')?.props.disabled||actionButtons[2].props.disabled);
const original=JSON.stringify(values);
for(const [itemId,label] of [['day-start-1','Kết quả cần làm'],['close-day-2','Giờ'],['meal-week-3','Đơn vị'],['meal-week-2','Bữa'],['view-room-1','Tổng phí đã biết'],['trip-bag-3','Tôi đã xếp món được chọn'],['documents-check-2','Tôi đã đối chiếu'],['study-session-3','Điều muốn ghi']]){
 const html=renderToStaticMarkup(<ChecklistActionEditor itemId={itemId} values={values} tasks={[]} at={at} error="Chưa lưu được. Nội dung đang điền vẫn được giữ." disabled={false} onSave={()=>{throw new Error('Rendering must not save');}} onCancel={noop} onReload={noop}/>);
 assert.ok(html.includes(label),itemId);assert.ok(html.includes('role="alert"'));assert.ok(html.includes('Tải lại dữ liệu công cụ'));
}
assert.equal(JSON.stringify(values),original);
const customItems=[{key:'custom-note',label:'Nơi cất hồ sơ',action:'note' as const},{key:'custom-task',label:'Gửi hồ sơ',action:'task' as const},{key:'custom-reminder',label:'Đến cuộc hẹn',action:'reminder' as const},{key:'custom-direct',label:'Kiểm tra chìa khóa'}];
const outputChanges:any[]=[],customChoices=ChecklistCustomOutputs({items:customItems,onChange:(key,kind)=>outputChanges.push({key,kind})}),customHtml=renderToStaticMarkup(customChoices);
assert.ok(customHtml.includes('Chọn cách lưu từng mục'));assert.ok(customHtml.includes('Ghi nhớ · Ghi nhanh'));assert.ok(customHtml.includes('Tạo việc · Việc của tôi'));assert.ok(customHtml.includes('Đặt lịch · Lịch'));assert.ok(customHtml.includes('chưa tạo việc hoặc lời nhắc'));assert.equal(outputChanges.length,0);
walk(customChoices,element=>{if(element.type===ChecklistSelect&&element.props.value==='task')element.props.onChange('note');});assert.deepEqual(outputChanges,[{key:'custom-task',kind:'note'}]);
for(const item of customItems.slice(0,3)){
 const form=renderToStaticMarkup(<ChecklistActionEditor itemId={item.key} itemAction={item.action} itemLabel={item.label} values={values} tasks={[]} at={at} error="" disabled={false} onSave={()=>{throw new Error('Opening a custom form must not save');}} onCancel={noop} onReload={noop}/>);
 assert.ok(form.includes(item.label));assert.ok(!form.includes('<select'));
 if(item.action==='note')assert.ok(/<textarea\b[^>]*><\/textarea>/.test(form));
 if(item.action==='task'){assert.ok(form.includes('Ngày dự kiến · tùy chọn'));assert.ok(form.includes('type="date" value=""'));}
 if(item.action==='reminder'){const timeInput=form.match(/<input\b[^>]*type="time"[^>]*>/)?.[0]||'';assert.ok(timeInput.includes('value=""'));assert.ok(timeInput.includes('required=""'));}
 const itemCalls:string[]=[],customReview=ChecklistReviewItem({item:{id:item.key,label:item.label,action:item.action},onToggle:()=>{throw new Error('A custom action must not use a checkbox');},onState:noop,onAction:()=>itemCalls.push(item.key)});
 assert.equal(buttons(customReview)[0].props.role,undefined);assert.equal(itemCalls.length,0);buttons(customReview)[0].props.onClick();assert.deepEqual(itemCalls,[item.key]);
}
// The same controlled draft survives a source update while its form is open.
for(const [label,emptyLabel] of [['Việc đang có','Ghi việc mới'],['Ghi chú đang có','Ghi điều mới'],['Lời nhắc','Tạo lời nhắc mới']]){
 let draft={recordId:'selected',text:'Nội dung vẫn đang nhập',day:'2026-11-02',time:'09:20',note:'Chi tiết cần giữ'},changes=0;
 const before={...draft},choices=[{id:'selected',label:'Bản ghi đang chọn'}],onChange=(recordId:string)=>{draft={...draft,recordId};changes++;};
 const selected=ChecklistRecordPicker({label,emptyLabel,value:draft.recordId,choices,onChange});
 assert.ok(renderToStaticMarkup(selected).includes('value="selected" selected=""'));assert.equal(changes,0);
 const removed=ChecklistRecordPicker({label,emptyLabel,value:draft.recordId,choices:[],onChange}),removedHtml=renderToStaticMarkup(removed);
 assert.ok(removedHtml.includes('<select'));assert.ok(removedHtml.includes('value="selected" disabled="" selected=""'));assert.ok(removedHtml.includes('role="status"'));assert.ok(removedHtml.includes(emptyLabel));assert.deepEqual(draft,before);assert.equal(changes,0);
 walk(removed,e=>{if(e.type===ChecklistSelect)e.props.onChange('');});assert.equal(changes,1);assert.deepEqual(draft,{...before,recordId:''});
 assert.equal(ChecklistRecordPicker({label,emptyLabel,value:draft.recordId,choices:[],onChange}),null);
 const changed=ChecklistRecordPicker({label,emptyLabel,value:'selected',choices:[{id:'other',label:'Bản ghi khác'}],onChange});
 assert.ok(renderToStaticMarkup(changed).includes('value="selected" disabled="" selected=""'));assert.equal(changes,1);
 walk(changed,e=>{if(e.type===ChecklistSelect)e.props.onChange('other');});assert.equal(draft.recordId,'other');assert.equal(draft.text,before.text);
}
assert.ok(renderToStaticMarkup(ChecklistRecordPicker({label:'Việc đang có',value:'',choices:[],emptyLabel:'Chọn việc cần dời hoặc tạm cất',alwaysShow:true,onChange:noop})).includes('<select'));
let priorities=['gone','kept','gone-too'],priorityChanges=0;
const activePriorities=[{id:'kept',label:'Việc còn làm'},{id:'next',label:'Việc tiếp theo'}],onPriorities=(ids:string[])=>{priorities=ids;priorityChanges++;};
const stalePriorities=ChecklistTaskChoices({choices:activePriorities,selected:priorities,limit:3,onChange:onPriorities});
assert.ok(renderToStaticMarkup(stalePriorities).includes('2 việc đã chọn'));assert.equal(priorityChanges,0);
walk(stalePriorities,e=>{if(e.type==='input'&&!e.props.checked)assert.equal(e.props.disabled,true);});
buttons(stalePriorities)[0].props.onClick();assert.deepEqual(priorities,['kept']);assert.equal(priorityChanges,1);
const recoveredPriorities=ChecklistTaskChoices({choices:activePriorities,selected:priorities,limit:3,onChange:onPriorities});
walk(recoveredPriorities,e=>{if(e.type==='input'&&!e.props.checked){assert.equal(e.props.disabled,false);e.props.onChange({target:{checked:true}});}});assert.deepEqual(priorities,['kept','next']);
const allMissing=ChecklistTaskChoices({choices:[],selected:priorities,limit:3,onChange:onPriorities});buttons(allMissing)[0].props.onClick();assert.deepEqual(priorities,[]);
const directCustom=ChecklistReviewItem({item:{id:'custom-direct',label:'Kiểm tra chìa khóa'},onToggle:noop,onState:noop});assert.equal(buttons(directCustom)[0].props.role,'checkbox');
const prepared=prepareChecklistAction({itemId:'day-start-1',runId:'run-test',title:'Lượt thử',draft:{text:'Hoàn thiện CV',day:'2026-10-08'},values,tasks:[],context:undefined,baseline:checklistActionBaseline('task',values,[]),at}),outcome=prepared.outcome as ChecklistOutcome;
for(const itemId of ['day-start-1','close-day-1','trip-bag-3','documents-check-2','study-session-3']){
 const retry=renderToStaticMarkup(<ChecklistActionEditor itemId={itemId} values={values} tasks={prepared.data} at={at} error="Liên kết Checklist còn chờ lưu." disabled={false} pendingOutcome={outcome} onSave={()=>{throw new Error('Rendering a retry must not write');}} onCancel={noop} onReload={noop}/>);
 assert.ok(retry.includes('Lưu liên kết Checklist'));assert.ok(retry.includes(outcome.summary));assert.ok(!/<(?:input|select|textarea)\b/.test(retry));assert.ok(!retry.includes('Tải lại dữ liệu công cụ'));assert.ok(!retry.includes('disabled='));
}
const opened:any[]=[],receipt=ChecklistOutcomeReceipt({outcome,values,tasks:prepared.data,ready:true,conflicts:{},onOpen:t=>opened.push(t),saveStatus:'Đã lưu trên thiết bị này'}),html=renderToStaticMarkup(receipt);
assert.equal(opened.length,0);assert.ok(html.includes('Việc chưa xong'));assert.ok(html.includes('Hoàn thiện CV'));assert.ok(html.includes('Đã lưu trên thiết bị này'));buttons(receipt)[0].props.onClick();assert.equal(opened[0].taskId,prepared.data[0].id);
assert.equal(checklistOutcomeTarget({...outcome,kind:'reminder'},outcome.targets[0]).app,'calendar');
assert.equal(checklistOutcomeTarget({...outcome,kind:'note'},outcome.targets[0]).app,'notes');
for(const [kind,promoted,app,label] of [['note',true,'tasks','việc này'],['task',false,'notes','ghi chú này']] as const){
 const linkedOutcome={...outcome,kind},currentTasks=prepared.data.map((task:any)=>({...task,promoted})),snapshot=JSON.stringify(currentTasks),navigations:any[]=[];
 const movedReceipt=ChecklistOutcomeReceipt({outcome:linkedOutcome,values,tasks:currentTasks,ready:true,conflicts:{},onOpen:target=>navigations.push(target)});
 assert.ok(renderToStaticMarkup(movedReceipt).includes('Mở '+label));assert.equal(navigations.length,0);
 buttons(movedReceipt)[0].props.onClick();assert.equal(navigations[0].app,app);assert.equal(navigations[0].taskId,currentTasks[0].id);
 const direct=checklistOutcomeTarget(linkedOutcome,linkedOutcome.targets[0],currentTasks);assert.equal(direct.app,app);assert.equal(direct.taskId,currentTasks[0].id);
 assert.equal(JSON.stringify(currentTasks),snapshot);assert.equal(JSON.stringify(values),original);
}
const template=(CHECKLIST_TEMPLATES as any[]).find(t=>t.id==='day-start'),run={items:template.items.map((i:any)=>({...i,done:true,state:'checked',...(i.id==='day-start-1'?{outcome}:{} )}))};
const result=renderToStaticMarkup(<ChecklistReviewResult run={run} template={template} onOpen={noop} outcomes={checklistOutcomeCounts(run,values,prepared.data)}/>);
assert.ok(result.includes('1 kết quả đã lưu'));assert.ok(result.includes('Còn 1 việc'));assert.ok(!result.includes('Đã hoàn tất'));
const absent=renderToStaticMarkup(ChecklistOutcomeReceipt({outcome,values,tasks:[],ready:true,conflicts:{},onOpen:noop,saveStatus:'Đã lưu trên thiết bị này'}));assert.ok(absent.includes('không có trong dữ liệu hiện tại'));assert.ok(!absent.includes('Mở việc này'));assert.ok(!absent.includes('Đã lưu trên thiết bị này'));
let relinks=0;
const relink=ChecklistOutcomeReceipt({outcome,values,tasks:[],ready:true,conflicts:{},onOpen:()=>{throw new Error('Missing records must not open automatically');},onRelink:()=>{relinks++;}});
assert.ok(renderToStaticMarkup(relink).includes('Chọn lại kết quả'));assert.equal(relinks,0);buttons(relink)[0].props.onClick();assert.equal(relinks,1);
assert.ok(!renderToStaticMarkup(ChecklistOutcomeReceipt({outcome,values,tasks:[],ready:true,conflicts:{},readOnly:true,onOpen:noop,onRelink:noop})).includes('Chọn lại kết quả'));
const partlyMissing=renderToStaticMarkup(ChecklistOutcomeReceipt({outcome:{...outcome,targets:[...outcome.targets,{id:'missing',fingerprint:'00000000'}]},values,tasks:prepared.data.map((task:any)=>({...task,text:'Nội dung đã đổi'})),ready:true,conflicts:{},onOpen:noop,onRefresh:noop,onRelink:noop}));assert.ok(partlyMissing.includes('Chọn lại kết quả'));assert.ok(!partlyMissing.includes('Ghi nhận bản hiện tại'));
const notes=renderToStaticMarkup(<ChecklistActionEditor itemId="study-session-3" values={values} tasks={[{id:'note-current',text:'Ghi chú đã có',createdAt:'20:00',done:false,promoted:false}]} at={at} replacing error="" disabled={false} onSave={()=>{throw new Error('Opening replacement must not save');}} onCancel={noop} onReload={noop}/>);
assert.ok(notes.includes('Ghi chú đang có'));assert.ok(notes.includes('Ghi chú đã có'));assert.ok(notes.includes('thay các liên kết trước'));assert.ok(notes.includes('Lưu kết quả đã chọn'));
for(const state of [{ready:false,conflicts:{},warning:'Đang mở kết quả đã lưu'},{ready:true,conflicts:{tasks:true},warning:'Có hai bản dữ liệu cần lựa chọn'}]){
 const unavailable=renderToStaticMarkup(ChecklistOutcomeReceipt({outcome,values,tasks:prepared.data,...state,onOpen:noop,saveStatus:'Đã lưu trên thiết bị này'}));
 assert.ok(unavailable.includes(state.warning));assert.ok(!unavailable.includes('Đã lưu trên thiết bị này'));assert.ok(!unavailable.includes('Mở việc này'));
}
const changed=renderToStaticMarkup(ChecklistOutcomeReceipt({outcome,values,tasks:prepared.data.map((task:any)=>({...task,text:'CV đã chỉnh'})),ready:true,conflicts:{},onOpen:noop,saveStatus:'Đã lưu trên thiết bị này'}));assert.ok(changed.includes('Nội dung liên kết đã đổi'));assert.ok(changed.includes('Đã lưu trên thiết bị này'));
console.log('Checklist outcomes: all eight action forms and three custom outputs render; stale selections remain recoverable without changing the draft; rendering saves nothing, and exact records open only after a click.');
