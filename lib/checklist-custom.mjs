import {checklistActionSpec} from './checklist-outcomes.mjs';
import {checklistPeriod} from './checklists.mjs';

/** Keep each selected output with its line when the user renames or reorders it. */
export function reconcileChecklistDraftItems(previous,lines,makeId){
 const labels=lines.split('\n').map(label=>label.trim()).filter(Boolean),used=new Set();
 const matches=labels.map(label=>{const index=previous.findIndex((item,index)=>!used.has(index)&&item.label===label);if(index>=0)used.add(index);return index;});
 return labels.map((label,index)=>{
  let match=matches[index];
  if(match<0&&previous[index]&&!used.has(index)){match=index;used.add(index);}
  const prior=match>=0?previous[match]:undefined;
  return {key:prior?.key||makeId(),label,...(prior?.action?{action:prior.action}:{})};
 });
}

export function checklistDraftItems(items,makeId){
 return items.map(item=>{const kind=checklistActionSpec(item)?.kind;return {key:item.id||makeId(),label:item.label,...(['note','task','reminder'].includes(kind)?{action:kind}:{})};});
}

/** A different action starts a new review; historical marks and links stay intact. */
export function checklistCustomRuns(runs,previous,template,at){
 return runs.map(run=>{
  if(run.templateId!==template.id||run.archived||run.period!==checklistPeriod(previous.cadence,at))return run;
  const changedAction=run.items.some(item=>template.items.find(next=>next.id===item.id)?.action!==item.action);
  if(run.feedback||run.items.some(item=>item.note||item.outcome)||previous.cadence!==template.cadence||(previous.kind||'checklist')!==(template.kind||'checklist')||changedAction)return {...run,archived:true};
  const {confirmedAt,reviewedAt,...rest}=run;
  return {...rest,title:template.title,updatedAt:at,items:template.items.map(item=>{const prior=run.items.find(value=>value.id===item.id);return {...prior,...item,done:prior?.done||false};})};
 });
}
