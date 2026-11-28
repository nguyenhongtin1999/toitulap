import {WORK_PLAN_TEMPLATES as TASK_TEMPLATES} from '../content/work-plans.ts';
import {LEGACY_TASK_TEMPLATES} from '../content/task-template-legacy.ts';
import {validTaskPlan} from './task-records.mjs';
import {taskBoardView} from './task-comfort.mjs';
import type {PersonalTask,TaskFilter,TaskPlanMeta} from './task-board';

function legacyPlan(item:PersonalTask){
 if(!item.id.startsWith('template-')||!item.notes||!item.source)return null;
 const match=item.notes.match(/(?:^|\n\n)Bước (\d{1,2})\/(\d{1,2}) · ([^\n]+)\n\nĐích đến: ([^\n]+)$/u);
 if(!match||item.source!==`Mẫu · ${match[3]}`)return null;
 const template=LEGACY_TASK_TEMPLATES.find(t=>t.outcome===match[4]);
 if(!template)return null;
 const meta={id:`legacy:${match[3]}:${template.id}`,templateId:template.id,category:template.category,name:match[3],outcome:match[4],step:Number(match[1]),total:Number(match[2])};
 return validTaskPlan(meta)?{meta,start:match.index!}:null;
}
export function taskPlanMeta(item:PersonalTask):TaskPlanMeta|null{
 return item.plan&&validTaskPlan(item.plan)?item.plan:legacyPlan(item)?.meta||null;
}
/** Remove only the old, recognised provenance footer from the displayed note. */
export function taskPlanNote(item:PersonalTask){
 const old=!item.plan&&legacyPlan(item);
 return old?item.notes!.slice(0,old.start).trimEnd():item.notes||'';
}
export type TaskPlanGroup={id:string;meta:TaskPlanMeta;members:PersonalTask[];records:PersonalTask[];done:number;total:number;parked:number;filtered:boolean;template:typeof TASK_TEMPLATES[number]|undefined};
export type TaskPlanSection={kind:'task';item:PersonalTask}|{kind:'plan';plan:TaskPlanGroup};

function planGroup(meta:TaskPlanMeta,members:PersonalTask[],records:PersonalTask[]):TaskPlanGroup{
 const ordered=[...records].sort((a,b)=>taskPlanMeta(a)!.step-taskPlanMeta(b)!.step);
 return {id:meta.id,meta,members,records:ordered,done:members.filter(row=>row.done).length,total:members.length,parked:members.filter(row=>row.archivedAt).length,filtered:ordered.length<members.length,template:TASK_TEMPLATES.find(t=>t.id===meta.templateId)};
}

/** Old plans keep their original purpose even when the catalogue has been edited. */
export function taskPlanToolLabel(plan:TaskPlanGroup){
 const template=plan.template;
 if(!template?.tool)return '';
 if(plan.meta.outcome===template.outcome)return template.toolLabel||'';
 return {meal:'Mở Bữa ăn',message:'Mở Soạn lời',money:'Mở Chia tiền',pack:'Mở Soạn đồ'}[template.tool];
}

/** Pagination counts whole plans. Old imports are source cohorts because v74 did
 * not store run IDs; their actual records, custom names and progress are retained. */
export function taskPlanBoardView(options:{items:PersonalTask[];filter:TaskFilter;today:string;notes?:boolean;query?:string;focusId?:string|null;focusPlanId?:string|null;limit?:number}){
 const individual=options.notes||options.filter==='notes'||options.filter==='ideas';
 const raw=taskBoardView({...options,limit:individual?options.limit:1000});
 if(individual){
  return {...raw,focusedPlan:false,sections:raw.rows.map((item:PersonalTask)=>({kind:'task',item} as TaskPlanSection))};
 }
 const groups=new Map<string,{meta:TaskPlanMeta;members:PersonalTask[]}>();
 for(const item of options.items){
  const meta=item.promoted?taskPlanMeta(item):null;if(!meta)continue;
  const group=groups.get(meta.id);
  if(group)group.members.push(item);else groups.set(meta.id,{meta,members:[item]});
 }
 if(options.focusPlanId){
  const group=groups.get(options.focusPlanId),members=group?.members.filter(item=>!item.deletedAt)||[];
  const sections:TaskPlanSection[]=group&&members.length?[{kind:'plan',plan:planGroup(group.meta,members,members)}]:[];
  return {...raw,rows:members,sections,total:sections.length,more:0,focused:false,focusedPlan:true};
 }
 const sections:TaskPlanSection[]=[],seen=new Set<string>();
 for(const item of raw.rows as PersonalTask[]){
  const meta=item.promoted?taskPlanMeta(item):null;
  if(!meta){sections.push({kind:'task',item});continue;}
  if(seen.has(meta.id))continue;seen.add(meta.id);
  const group=groups.get(meta.id)!;
  const members=group.members.filter(row=>!row.deletedAt),visible=(raw.rows as PersonalTask[]).filter(row=>row.promoted&&taskPlanMeta(row)?.id===meta.id);
  const records=options.filter==='active'&&!options.query&&!raw.focused?members.filter(row=>!row.archivedAt):visible;
  sections.push({kind:'plan',plan:planGroup(group.meta,members,records)});
 }
 const limit=Number.isInteger(options.limit)?Math.max(1,Math.min(1000,options.limit!)):5;
 return {...raw,focusedPlan:false,sections:sections.slice(0,limit),total:sections.length,more:Math.max(0,sections.length-limit)};
}
