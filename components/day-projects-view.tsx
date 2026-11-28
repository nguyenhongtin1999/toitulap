'use client';
import {useState} from 'react';
import {ArrowDown,ArrowUp,ArrowRight,Check,ChevronDown,Flag,Link2,Plus,RotateCcw,Route,Trash2,X} from 'lucide-react';
import {useLife} from './life-workspace';
import {LifeDialog} from './life-dialog';
import {createRecordId} from '../lib/record-id.mjs';
import {DAY_PROJECT_STATES,dayPreferences,dayProjectProgress,removeDayProject,restoreDayProject,saveDayProject} from '../lib/day-preferences.mjs';
import {displayDay,type PersonalTask} from '../lib/task-board';
import type {DayProject} from '../lib/everyday';

export function DayProjectsView({items,day,onOpenTask,onGoal}:{items:PersonalTask[];day:string;onOpenTask:(id:string)=>void;onGoal:()=>void}){
 const life=useLife(),diary=life.values.diary,prefs=dayPreferences(diary.dayPlan);
 const [editor,setEditor]=useState<{draft:DayProject;baseline:string|null}|null>(null),[query,setQuery]=useState(''),[error,setError]=useState(''),[removed,setRemoved]=useState<DayProject|null>(null);
 const goal=diary.goal,hasGoal=!!goal.text.trim()&&(!goal.month||goal.month===day.slice(0,7));
 const open=(project?:DayProject)=>{setError('');setQuery('');setEditor({draft:project?{...project,taskIds:[...project.taskIds]}:{id:createRecordId(),title:'',outcome:'',dueOn:'',status:'active',taskIds:[],updatedAt:Date.now()},baseline:project?JSON.stringify(project):null});};
 const save=(value:ReturnType<typeof dayPreferences>)=>{if(!life.ready||life.conflicts.diary||!life.set('diary',{...diary,dayPlan:value,updatedAt:Date.now()}))throw new Error('Chưa lưu được kế hoạch. Giữ phần đang chỉnh và thử lại.');};
 const draft=editor?.draft;
 const patch=(patch:Partial<DayProject>)=>{if(editor){setEditor({...editor,draft:{...editor.draft,...patch}});setError('');}};
 const reorder=(index:number,delta:number)=>{if(!draft)return;const ids=[...draft.taskIds],to=index+delta;if(to<0||to>=ids.length)return;[ids[index],ids[to]]=[ids[to],ids[index]];patch({taskIds:ids});};
 const pickable=items.filter(task=>task.promoted&&!task.deletedAt&&!task.archivedAt&&task.text.toLocaleLowerCase('vi-VN').includes(query.toLocaleLowerCase('vi-VN')));
 return <>
  <details className="day-projects">
   <summary><span className="day-projects-symbol"><Route size={22}/></span><span><strong>Điều bạn muốn tiến thêm</strong><small>{prefs.projects.length?`${prefs.projects.length} kế hoạch · ${prefs.projects.filter(p=>p.status==='active').length} đang làm`:'Mục tiêu tháng & kế hoạch của bạn'}</small></span><ChevronDown size={18}/></summary>
   <div className="day-projects-body">
    {hasGoal&&<button className="day-goal-link" onClick={onGoal}><Flag size={20}/><span><small>{goal.month?`MỤC TIÊU THÁNG ${Number(goal.month.slice(5))}`:'MỤC TIÊU BẠN ĐÃ CHỌN'}</small><strong>{goal.text}</strong></span><ArrowRight size={17}/></button>}
    <div className="day-projects-heading"><h3>Kế hoạch nhiều bước</h3><button onClick={()=>open()} disabled={prefs.projects.length>=8}><Plus size={17}/>Thêm</button></div>
    {!prefs.projects.length&&<p className="day-projects-empty">Chọn một kết quả bạn muốn đạt, rồi liên kết và sắp xếp các việc đang có thành từng bước.</p>}
    {prefs.projects.map(project=>{const p=dayProjectProgress(project,items,day),next=p.next;return <article className={`day-project-card state-${project.status}`} key={project.id}>
     <button className="day-project-open" onClick={()=>open(project)}><span><small>{DAY_PROJECT_STATES[project.status]}{project.goalMonth?` · Mục tiêu tháng ${Number(project.goalMonth.slice(5))}`:''}</small><strong>{project.title}</strong>{project.outcome&&<span>{project.outcome}</span>}</span><Route size={23}/></button>
     <div className="day-project-progress"><span>{p.total?`${p.done}/${p.total} việc đã xác nhận xong`:'Chưa liên kết việc'}</span>{project.dueOn&&<small>Dự kiến {displayDay(project.dueOn)}</small>}{p.total>0&&<progress value={p.done} max={p.total} aria-label={`Tiến độ các việc của ${project.title}`}/>}</div>
     {project.status==='active'&&(next?.task&&next.state==='pending'?<button className="day-project-next" onClick={()=>onOpenTask(next.id)}><span><small>BƯỚC {project.taskIds.indexOf(next.id)+1}{next.task.hub?.stage==='waiting'?' · Đang chờ':next.task.hub?.stage==='intention'?' · Dự định':''}</small><strong>{next.task.text}</strong>{next.task.dueOn&&next.task.dueOn>day&&<small>Dự kiến {displayDay(next.task.dueOn)}</small>}</span><ArrowRight size={18}/></button>:next?.state==='missing'?<button className="day-project-review" onClick={()=>open(project)}>Có bước không còn hiển thị trong Việc. Rà lại kế hoạch.</button>:p.total>0?<button className="day-project-review" onClick={()=>open(project)}>Các bước đã ghi xong. Bạn tự xác nhận kết quả.</button>:null)}
    </article>;})}
    {removed&&<div className="day-action-receipt" role="status"><span>Đã gỡ kế hoạch. Các việc gốc vẫn giữ nguyên.</span><button onClick={()=>{try{save(restoreDayProject(prefs,removed));setRemoved(null);setError('');}catch(cause){setError((cause as Error).message);}}}><RotateCcw size={15}/>Hoàn tác</button></div>}
    {error&&!editor&&<p className="day-action-error" role="alert">{error}</p>}
    <button className="day-project-goal-button" onClick={onGoal}><Flag size={16}/>{hasGoal?'Chỉnh mục tiêu tháng':'Mở mục tiêu tháng'}</button>
   </div>
  </details>
  {editor&&draft&&<LifeDialog title={editor.baseline?'Kế hoạch của bạn':'Một kế hoạch nhiều bước'} onClose={()=>{setEditor(null);setError('');}} className="day-project-dialog">
   <label>Tên kế hoạch<input maxLength={80} value={draft.title} onChange={event=>patch({title:event.target.value})} placeholder="Ví dụ: chuẩn bị chỗ ở mới"/></label>
   <label>Kết quả bạn muốn đạt · tuỳ chọn<textarea maxLength={300} rows={2} value={draft.outcome} onChange={event=>patch({outcome:event.target.value})} placeholder="Một kết quả cụ thể để tự nhìn lại"/></label>
   <div className="day-project-form-pair"><label>Ngày dự kiến · tuỳ chọn<input type="date" value={draft.dueOn} onChange={event=>patch({dueOn:event.target.value})}/></label><label>Trạng thái<select value={draft.status} onChange={event=>patch({status:event.target.value as DayProject['status']})}>{Object.entries(DAY_PROJECT_STATES).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label></div>
   {hasGoal&&goal.month&&<label className="day-project-goal-check"><input type="checkbox" checked={draft.goalMonth===goal.month} onChange={event=>patch({goalMonth:event.target.checked?goal.month:undefined})}/><span>Liên kết với mục tiêu tháng {Number(goal.month.slice(5))}<small>{goal.text}</small></span></label>}
   <div className="day-project-steps-title"><Link2 size={18}/><strong>Các bước liên kết với Việc</strong><span>{draft.taskIds.length}/12</span></div>
   <p className="life-caption">Sắp thứ tự bạn muốn làm. Liên kết giữ nguyên việc gốc và ngày dự kiến.</p>
   {draft.taskIds.length>0&&<ol className="day-project-step-list">{draft.taskIds.map((id,index)=>{const task=items.find(t=>t.id===id&&t.promoted&&!t.deletedAt);return <li key={id}><span className="day-project-step-number">{index+1}</span><span>{task?.text||'Việc này không còn hiển thị'}{task?.done&&<small>Đã xác nhận xong</small>}</span><div><button aria-label={`Đưa bước ${index+1} lên`} disabled={index===0} onClick={()=>reorder(index,-1)}><ArrowUp size={16}/></button><button aria-label={`Đưa bước ${index+1} xuống`} disabled={index===draft.taskIds.length-1} onClick={()=>reorder(index,1)}><ArrowDown size={16}/></button><button aria-label={`Bỏ liên kết bước ${index+1}`} onClick={()=>patch({taskIds:draft.taskIds.filter(value=>value!==id)})}><X size={16}/></button></div></li>;})}</ol>}
   <label>Tìm việc để liên kết<input maxLength={120} value={query} onChange={event=>setQuery(event.target.value)} placeholder="Tìm trong những việc bạn đã ghi"/></label>
   <div className="day-project-pick-list">{pickable.map(task=><label key={task.id}><input type="checkbox" checked={draft.taskIds.includes(task.id)} disabled={!draft.taskIds.includes(task.id)&&draft.taskIds.length>=12} onChange={event=>patch({taskIds:event.target.checked?[...draft.taskIds,task.id]:draft.taskIds.filter(id=>id!==task.id)})}/><span>{task.text}<small>{task.done?'Đã xác nhận xong':task.dueOn?`Dự kiến ${displayDay(task.dueOn)}`:'Chưa đặt ngày'}</small></span></label>)}{!pickable.length&&<p>{query?'Chưa thấy việc phù hợp.':'Chưa có việc để liên kết. Bạn có thể lưu kế hoạch rồi thêm Việc ở Hôm nay.'}</p>}</div>
   <p className="life-caption">“Đã đạt” là kết quả bạn tự xác nhận. Đổi trạng thái kế hoạch không đánh dấu xong các việc bên trong.</p>
   {error&&<p className="day-action-error" role="alert">{error}</p>}
   <div className="life-actions"><button className="life-primary" disabled={!draft.title.trim()} onClick={()=>{try{save(saveDayProject(prefs,{...draft,title:draft.title.trim(),outcome:draft.outcome.trim(),updatedAt:Date.now()},editor.baseline));setEditor(null);setError('');setRemoved(null);}catch(cause){setError((cause as Error).message);}}}><Check size={17}/>Lưu kế hoạch</button>{editor.baseline&&<button className="life-secondary" onClick={()=>{try{const original=prefs.projects.find(p=>p.id===draft.id)!;save(removeDayProject(prefs,draft.id,editor.baseline));setRemoved(original);setEditor(null);setError('');}catch(cause){setError((cause as Error).message);}}}><Trash2 size={17}/>Gỡ kế hoạch</button>}</div>
  </LifeDialog>}
 </>;
}
