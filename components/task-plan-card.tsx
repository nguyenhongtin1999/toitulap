'use client';
import {Archive,CalendarDays,Check,ChevronDown,MoreHorizontal,RotateCcw} from 'lucide-react';
import {TaskCategoryIcon,TaskPlanCover} from './task-plan-cover';
import {taskPlanMeta,taskPlanNote,taskPlanToolLabel,type TaskPlanGroup} from '../lib/task-plan-view';
import {taskDateLabel} from '../lib/task-comfort.mjs';
import type {PersonalTask,TaskFilter} from '../lib/task-board';
import {planCheckpoint} from '../lib/checklist-purpose.mjs';

export function TaskPlanCard({plan,expanded,filter,today,onExpand,onToggle,onDetail,onSchedule,onTool,onOpenChecklist}:{plan:TaskPlanGroup;expanded:boolean;filter:TaskFilter;today:string;onExpand:()=>void;onToggle:(item:PersonalTask)=>void;onDetail:(item:PersonalTask)=>void;onSchedule:(item:PersonalTask)=>void;onTool?:()=>void;onOpenChecklist?:(id:string)=>void}){
 const next=plan.records.find(item=>!item.done&&!item.archivedAt&&!item.deletedAt),panelId='plan-steps-'+encodeURIComponent(plan.id);
 const status=filter==='trash'?plan.records.length+' bước đã xoá':plan.total&&plan.done===plan.total?'Đã làm xong':plan.done+'/'+plan.total+' đã làm';
 return <article id={'task-saved-'+encodeURIComponent(plan.id)} tabIndex={-1} className="task-folio task-saved-plan" data-category={plan.meta.category} data-complete={!!plan.total&&plan.done===plan.total||undefined}>
  <TaskPlanCover heading templateId={plan.template?.id} category={plan.meta.category} title={plan.meta.name} description={plan.meta.outcome} badge={status} photo={plan.template?.photo} photoPosition={plan.template?.photoPosition}/>
  <div className="task-plan-workspace">
  {plan.total>0&&filter!=='trash'&&<div className="task-plan-progress" role="progressbar" aria-label={'Tiến độ '+plan.meta.name} aria-valuenow={plan.done} aria-valuemin={0} aria-valuemax={plan.total} aria-valuetext={plan.done+' trên '+plan.total+' bước đã làm'}><span style={{width:plan.done/plan.total*100+'%'}}/></div>}
  {!expanded&&next&&<button type="button" className="task-plan-next" onClick={onExpand}><span>CÓ THỂ LÀM TIẾP</span><strong>{next.text}</strong></button>}
  <button type="button" className="task-plan-expand" aria-expanded={expanded} aria-controls={panelId} onClick={onExpand}><span>{expanded?'Thu gọn kế hoạch':'Mở kế hoạch · '+plan.records.length+' bước'}</span><ChevronDown size={19}/></button>
  <div id={panelId} className="task-plan-step-reveal" data-open={expanded||undefined} inert={!expanded} aria-hidden={!expanded}>
   <div><ol className="task-plan-saved-steps">{plan.records.map(item=><li key={item.id} value={taskPlanMeta(item)!.step} data-done={item.done||undefined}>
    <div className="task-plan-step-main">
     <button type="button" className="task-plan-check" aria-pressed={item.done} aria-label={(item.deletedAt?'Khôi phục ':item.archivedAt?'Đưa lại danh sách ':item.done?'Mở lại ':'Ghi nhận đã làm ')+'bước '+taskPlanMeta(item)!.step+': '+item.text} onClick={()=>onToggle(item)}>{item.deletedAt||item.archivedAt?<RotateCcw size={18}/>:item.done?<Check size={19}/>:<span>{String(taskPlanMeta(item)!.step).padStart(2,'0')}</span>}</button>
     <button type="button" className="task-plan-step-title" onClick={()=>onDetail(item)}><strong>{item.text}</strong>{item.dueOn&&<span><CalendarDays size={14}/>{taskDateLabel(item,today)}</span>}{item.archivedAt&&<span><Archive size={14}/>Đang tạm cất</span>}</button>
     <button type="button" className="task-plan-step-menu" aria-label={'Chi tiết '+item.text} onClick={()=>onDetail(item)}><MoreHorizontal size={20}/></button>
    </div>
    {taskPlanNote(item)&&<details className="task-plan-note"><summary>Gợi ý & ghi chú<ChevronDown size={16}/></summary><p>{taskPlanNote(item)}</p></details>}
    {onOpenChecklist&&!item.deletedAt&&!item.archivedAt&&plan.template?.outcome===plan.meta.outcome&&planCheckpoint(plan.meta.templateId,taskPlanMeta(item)!.step)&&<div className="task-plan-checkpoint"><button type="button" onClick={()=>onOpenChecklist(planCheckpoint(plan.meta.templateId,taskPlanMeta(item)!.step).id)}><Check size={17}/>{planCheckpoint(plan.meta.templateId,taskPlanMeta(item)!.step).label}</button><small>Tiến độ kiểm tra lưu riêng với bước kế hoạch</small></div>}
    {!item.deletedAt&&!item.archivedAt&&!item.done&&<button type="button" className="task-plan-date" onClick={()=>onSchedule(item)}><CalendarDays size={15}/>{item.dueOn?'Đổi ngày':'Chọn ngày · tuỳ bạn'}</button>}
   </li>)}</ol></div>
  </div>
  {(filter!=='trash'&&(plan.filtered||plan.parked>0))&&<p className="task-plan-filter-note">{plan.filtered?'Đang hiện '+plan.records.length+'/'+plan.total+' bước còn giữ.':''}{plan.parked>0?' '+plan.parked+' bước đang tạm cất.':''}</p>}
  {onTool&&plan.template?.tool&&next&&<button type="button" className="task-plan-tool" onClick={onTool}><TaskCategoryIcon category={plan.meta.category} size={17}/>{taskPlanToolLabel(plan)}</button>}
  </div>
 </article>;
}
