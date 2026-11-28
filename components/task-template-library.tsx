'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {BookOpen,Check,ChevronDown,Plus,Search} from 'lucide-react';
import {TASK_TEMPLATE_CATEGORIES,type TaskTemplate,type TaskTemplateCategory} from '../content/task-templates';
import {WORK_PLAN_TEMPLATES as TASK_TEMPLATES,WORK_PLAN_BROWSE as TASK_TEMPLATE_BROWSE} from '../content/work-plans';
import {filterTaskTemplates,taskTemplateDraft,taskTemplateDuplicates,type TaskTemplateDraft} from '../lib/task-template-import';
import type {PersonalTask} from '../lib/task-board';
import {TaskPlanCover,taskCategoryName} from './task-plan-cover';
import {TaskChoiceRail,TaskSearchField} from './task-page-controls';
export {TaskCategoryIcon,taskCategoryName} from './task-plan-cover';

const motion=()=>document.documentElement.dataset.reduceMotion==='true'||window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth';

export function TaskTemplateCard({template,onOpen,featured=false}:{template:TaskTemplate;onOpen:(id:string)=>void;featured?:boolean}){
 return <button type="button" className="task-folio task-folio-card" data-category={template.category} data-featured={featured||undefined} onClick={()=>onOpen(template.id)} aria-label={template.title+'. '+template.benefit+' Xem kế hoạch '+template.steps.length+' bước.'}>
  <TaskPlanCover inButton templateId={template.id} category={template.category} title={template.title} description={template.benefit} badge={template.steps.length+' bước'} photo={template.photo} photoPosition={template.photoPosition}/>
  <span className="task-card-action-area"><span className="task-card-first"><small>BẮT ĐẦU TỪ</small><span>{template.steps[0].title}</span></span><span className="task-folio-card-footer"><span>Mở mẫu</span><span className="task-card-plus"><Plus size={18}/></span></span></span>
 </button>;
}

function TemplateCategoryRail({category,onChange,visible}:{category:TaskTemplateCategory|'all';onChange:(category:TaskTemplateCategory|'all')=>void;visible:boolean}){
 return <TaskChoiceRail label="Nhóm mẫu việc" activeKey={category} visible={visible}>
   <button type="button" aria-pressed={category==='all'} onClick={()=>onChange('all')}>Tất cả<span>{TASK_TEMPLATES.length}</span></button>
   {TASK_TEMPLATE_CATEGORIES.map(group=><button type="button" key={group.id} data-category={group.id} aria-pressed={category===group.id} onClick={()=>onChange(group.id)}>{group.label}<span>{TASK_TEMPLATES.filter(template=>template.category===group.id).length}</span></button>)}
 </TaskChoiceRail>;
}

export function TaskTemplatePreview({template,draft,items,onChange}:{template:TaskTemplate;draft:TaskTemplateDraft;items:PersonalTask[];onChange:(draft:TaskTemplateDraft)=>void}){
 const duplicates=taskTemplateDuplicates(draft,items),selected=draft.rows.filter(row=>row.selected).length;
 const updateRow=(index:number,patch:Partial<TaskTemplateDraft['rows'][number]>)=>onChange({...draft,rows:draft.rows.map((row,i)=>i===index?{...row,...patch}:row)});
 const pickAll=()=>{const all={...draft,rows:draft.rows.map(row=>({...row,selected:true}))},flags=taskTemplateDuplicates(all,items);onChange({...draft,rows:draft.rows.map((row,index)=>({...row,selected:!!row.title.trim()&&!flags[index]}))});};
 const pickFirst=()=>{const first=draft.rows.findIndex((row,index)=>!!row.title.trim()&&!duplicates[index]);onChange({...draft,rows:draft.rows.map((row,index)=>({...row,selected:index===first}))});};
 return <>
  <section className="task-folio task-folio-preview" data-category={template.category} aria-label={template.title}>
   <TaskPlanCover heading templateId={template.id} category={template.category} title={template.title} description={template.benefit} badge={template.steps.length+' bước gợi ý'} photo={template.photo} photoPosition={template.photoPosition}/>
   <div className="task-folio-outcome"><Check size={18}/><span><small>KẾT QUẢ MUỐN CÓ</small>{template.outcome}</span></div>
  </section>
  <p className="task-template-when"><strong>Hợp khi:</strong> {template.when}</p>
  <label className="task-template-name">Tên kế hoạch của bạn<input value={draft.name} maxLength={80} onChange={event=>onChange({...draft,name:event.target.value})}/></label>
  <div className="task-template-step-heading"><h3>Chọn phần muốn làm</h3><span>{selected}/{draft.rows.length} bước</span></div>
  <p className="task-template-help">Sửa hoặc bỏ bước chưa hợp. Ngày làm do bạn chọn sau.</p>
  <div className="task-template-pick-actions"><button type="button" onClick={pickFirst}>Chỉ bước đầu</button><button type="button" onClick={pickAll}>Chọn bước chưa có</button><button type="button" onClick={()=>onChange({...draft,rows:draft.rows.map(row=>({...row,selected:false}))})}>Bỏ chọn</button></div>
  <ol className="task-template-steps">{draft.rows.map((row,index)=><li key={index} data-selected={row.selected||undefined}>
   <label className="task-template-step-check"><input type="checkbox" checked={row.selected} onChange={event=>updateRow(index,{selected:event.target.checked})}/><span>Bước {index+1}</span></label>
   <textarea aria-label={'Nội dung bước '+(index+1)} value={row.title} maxLength={500} rows={2} onChange={event=>updateRow(index,{title:event.target.value})}/>
   {duplicates[index]&&<p className="task-template-duplicate">Đã có bước cùng nội dung. Bạn vẫn có thể giữ thêm một bản.</p>}
   <details className="task-template-step-note"><summary>Gợi ý thực hiện<ChevronDown size={16}/></summary><label><span>Bạn có thể sửa phần này</span><textarea value={row.notes} maxLength={1000} rows={3} onChange={event=>updateRow(index,{notes:event.target.value})} aria-label={'Gợi ý bước '+(index+1)}/></label></details>
  </li>)}</ol>
 </>;
}

/** A permanent page section. Opening a draft never creates a modal. */
export function TaskTemplateLibrary({items,onConfirm,onTool,onBackChange,initialTemplate,onTemplateHandled,visible:isVisible=true}:{items:PersonalTask[];onConfirm:(template:TaskTemplate,draft:TaskTemplateDraft)=>void;onTool?:(tool:NonNullable<TaskTemplate['tool']>,view?:string)=>void;onBackChange?:(back:(()=>void)|null)=>void;initialTemplate?:{id?:string;nonce:number}|null;onTemplateHandled?:()=>void;visible?:boolean}){
 const [category,setCategory]=useState<TaskTemplateCategory|'all'>('all'),[query,setQuery]=useState(''),[selectedId,setSelectedId]=useState<string|null>(null),[error,setError]=useState('');
 const drafts=useRef<Record<string,TaskTemplateDraft>>({}),root=useRef<HTMLElement>(null),heading=useRef<HTMLHeadingElement>(null),confirming=useRef(false);
 const selected=TASK_TEMPLATES.find(template=>template.id===selectedId);
 const [draft,setDraft]=useState<TaskTemplateDraft|null>(null);
 const visible=filterTaskTemplates(TASK_TEMPLATE_BROWSE,category,query),chosen=draft?.rows.filter(row=>row.selected)||[];
 const validChoice=!!draft&&!!draft.name.trim()&&chosen.length>0&&chosen.every(row=>!!row.title.trim());
 const change=(value:TaskTemplateDraft)=>{setDraft(value);if(selected)drafts.current[selected.id]=value;setError('');};
 const open=(id:string)=>{
  const template=TASK_TEMPLATES.find(item=>item.id===id);if(!template)return;
  setDraft(drafts.current[id]||taskTemplateDraft(template,items));setSelectedId(id);setError('');
  requestAnimationFrame(()=>{root.current?.scrollIntoView({behavior:motion(),block:'start'});heading.current?.focus({preventScroll:true});});
 };
 const consumedTemplate=useRef<number|null>(null);
 useEffect(()=>{
  if(!isVisible||!initialTemplate||consumedTemplate.current===initialTemplate.nonce)return;
  consumedTemplate.current=initialTemplate.nonce;
  if(initialTemplate.id)open(initialTemplate.id);
  else{setSelectedId(null);setDraft(null);setCategory('all');setQuery('');setError('');}
  onTemplateHandled?.();
 },[isVisible,initialTemplate?.nonce]);
 const back=useCallback(()=>{
  const previous=selectedId;if(selected&&draft)drafts.current[selected.id]=draft;
  setSelectedId(null);setDraft(null);setError('');
  requestAnimationFrame(()=>{const card=root.current?.querySelector<HTMLButtonElement>('[data-template-id="'+previous+'"] button');card?.focus({preventScroll:true});card?.scrollIntoView({behavior:motion(),block:'center'});});
 },[selectedId,selected,draft]);
 useEffect(()=>{
  onBackChange?.(isVisible&&selected&&draft?back:null);
  return()=>onBackChange?.(null);
 },[isVisible,selected,draft,back,onBackChange]);
 const confirm=()=>{
  if(!selected||!draft||!validChoice||confirming.current)return;
  confirming.current=true;
  try{onConfirm(selected,draft);delete drafts.current[selected.id];setSelectedId(null);setDraft(null);setError('');}
  catch(cause){setError((cause as Error).message);}
  finally{confirming.current=false;}
 };
 return <section id="task-template-library" ref={root} tabIndex={-1} className="task-template-library" aria-label="Thư viện mẫu việc">
  {selected&&draft?<div className="task-template-preview-content">
   <header className="task-template-inline-heading"><h3 ref={heading} tabIndex={-1}>Chỉnh cho hợp với mình</h3></header>
   <TaskTemplatePreview template={selected} draft={draft} items={items} onChange={change}/>
   <footer className="task-template-library-footer">
    {error&&<p className="task-template-error" role="alert">{error}</p>}
    <button type="button" className="task-template-save" disabled={!validChoice} onClick={confirm}><Plus size={20}/>{chosen.length?'Thêm kế hoạch · '+chosen.length+' bước':'Chọn bước để thêm'}</button>
    {selected.tool&&onTool&&<button type="button" className="task-template-tool" onClick={()=>onTool(selected.tool!,selected.toolView)}><BookOpen size={17}/>{selected.toolLabel}</button>}
   </footer>
  </div>:<>
   <TaskSearchField value={query} onChange={setQuery} label="Tìm kiếm mẫu việc"/>
   <TemplateCategoryRail category={category} onChange={setCategory} visible={isVisible}/>
   <div className="task-template-result-heading"><h3>{category==='all'?(query?'Kết quả tìm kiếm':'Gợi ý việc dành cho bạn'):taskCategoryName(category)}</h3><span role="status" aria-live="polite">{visible.length} mẫu</span></div>
   {visible.length?<div className="task-template-grid">{visible.map(template=><div key={template.id} data-template-id={template.id}><TaskTemplateCard template={template} onOpen={open} featured/></div>)}</div>:<div className="task-template-no-results"><Search size={29}/><h3>Chưa thấy mẫu khớp</h3><p>Thử “trọ”, “CV” hoặc xem tất cả nhóm.</p><button type="button" onClick={()=>{setQuery('');setCategory('all');}}>Xem lại {TASK_TEMPLATES.length} mẫu</button></div>}
  </>}
 </section>;
}
