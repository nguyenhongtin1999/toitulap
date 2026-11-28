import type {TaskTemplate,TaskTemplateCategory} from '../content/task-templates';
import {taskCapacity,type PersonalTask} from './task-board.ts';
import {createRecordId} from './record-id.mjs';
import {normalizeTaskText,proposalSelections,validTaskRecord} from './task-records.mjs';

export type TaskTemplateDraft={name:string;rows:{title:string;notes:string;selected:boolean}[]};
export type TaskTemplateReceipt={templateId:string;name:string;records:PersonalTask[]};
const searchText=(value:string)=>value.normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/gi,'d').toLocaleLowerCase('vi-VN').replace(/\s+/g,' ').trim();

export function filterTaskTemplates(catalog:TaskTemplate[],category:TaskTemplateCategory|'all',query:string){
 const words=searchText(query).split(' ').filter(Boolean);
 return catalog.filter(template=>{
  if(category!=='all'&&template.category!==category)return false;
  const text=searchText([template.title,template.benefit,template.when,template.outcome,template.tag,...template.steps.flatMap(step=>[step.title,step.notes])].join(' '));
  return words.every(word=>text.includes(word));
 });
}

export function taskTemplateDraft(template:TaskTemplate,items:PersonalTask[]):TaskTemplateDraft{
 const selection=proposalSelections(template.steps.map(step=>step.title),items.filter(item=>!item.deletedAt&&!item.done).map(item=>item.text));
 return {name:template.title,rows:template.steps.map((step,index)=>({...step,selected:selection[index].selected}))};
}

export function taskTemplateDuplicates(draft:TaskTemplateDraft,items:PersonalTask[]){
 const existing=new Set(items.filter(item=>!item.deletedAt&&!item.done).map(item=>normalizeTaskText(item.text))),seen=new Set<string>();
 return draft.rows.map(row=>{
  const key=normalizeTaskText(row.title),duplicate=!!key&&(existing.has(key)||seen.has(key));
  if(row.selected&&key)seen.add(key);
  return duplicate;
 });
}

/** Build the whole batch first. There are no writes, date defaults or edits to old records here. */
export function importTaskTemplate(items:PersonalTask[],template:TaskTemplate,draft:TaskTemplateDraft,{id=createRecordId,at=new Date()}:{id?:()=>string;at?:Date}={}){
 if(!draft.name.trim()||draft.name.length>80||draft.rows.length!==template.steps.length||!Number.isFinite(at.getTime()))throw new Error('Hãy kiểm tra tên mẫu và các bước trước khi thêm.');
 const selected=draft.rows.filter(row=>row.selected);
 if(!selected.length)throw new Error('Chọn ít nhất một bước bạn muốn giữ.');
 const name=draft.name.trim(),ids=new Set(items.map(item=>item.id));let planId='';
 const createdAt=new Intl.DateTimeFormat('vi-VN',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Ho_Chi_Minh'}).format(at);
 const records=draft.rows.flatMap((row,index)=>{
  if(!row.selected)return [];
  if(!row.title.trim()||row.title.length>500||row.notes.length>1000)throw new Error('Mỗi bước đã chọn cần có nội dung. Tên bước tối đa 500 ký tự, gợi ý tối đa 1.000 ký tự.');
  const nextId='template-'+id();
  if(nextId==='template-'||ids.has(nextId))throw new Error('Chưa tạo được mã việc riêng. Hãy thử thêm lại.');
  ids.add(nextId);
  if(!planId)planId='plan-'+nextId;
  const record:PersonalTask={id:nextId,text:row.title.trim(),notes:row.notes.trim(),source:`Mẫu · ${name}`,createdAt,promoted:true,done:false,kind:'note',
   plan:{id:planId,templateId:template.id,category:template.category,name,outcome:template.outcome,step:index+1,total:draft.rows.length}};
  if(!validTaskRecord(record))throw new Error('Có bước chưa đúng định dạng lưu. Hãy kiểm tra lại.');
  return [record];
 });
 const next=[...records,...items];
 if(!taskCapacity(next))throw new Error('Khay việc chưa đủ chỗ cho những bước này. Giữ bản chọn, chọn ít bước hơn hoặc dọn mục Đã xoá rồi thử lại.');
 return {items:next,receipt:{templateId:template.id,name,records:records.map(record=>({...record,plan:{...record.plan!}}))} satisfies TaskTemplateReceipt};
}

export function saveTaskTemplateImport(items:PersonalTask[],template:TaskTemplate,draft:TaskTemplateDraft,save:(next:PersonalTask[])=>boolean|void,options?:Parameters<typeof importTaskTemplate>[3]){
 const result=importTaskTemplate(items,template,draft,options);
 if(save(result.items)===false)throw new Error('Chưa lưu được các bước. Lựa chọn và phần đang sửa vẫn ở đây; hãy thử lại.');
 return result;
}

/** Undo only this untouched batch; never delete an edited or completed task. */
export function undoTaskTemplateImport(items:PersonalTask[],receipt:TaskTemplateReceipt){
 const ids=new Set(receipt.records.map(record=>record.id));
 if(!ids.size||ids.size!==receipt.records.length||receipt.records.some(snapshot=>{const current=items.filter(item=>item.id===snapshot.id);return current.length!==1||JSON.stringify(current[0])!==JSON.stringify(snapshot);}))throw new Error('Có bước của mẫu đã thay đổi hoặc không còn ở đây. Giữ lại các bước để bạn kiểm tra, chưa hoàn tác.');
 return items.filter(item=>!ids.has(item.id));
}
