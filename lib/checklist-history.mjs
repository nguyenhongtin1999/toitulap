import {CHECKLIST_KEY,checklistDay,checklistPeriod,checklistPeriodLabel,checklistRunIsComplete,checklistRunIsReviewed,foldChecklist,validChecklistRecord} from './checklists.mjs';
const dayFormatter=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'});
const dateFormatter=new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
export function checklistHistoryStatus(run,at=Date.now()){
 if(checklistRunIsReviewed(run))return 'done';
 return !run.archived&&run.period===checklistPeriod(run.cadence,at)?'active':'past';
}
export function checklistHistoryMonth(run){return dayFormatter.format(new Date(run.reviewedAt??run.confirmedAt??run.updatedAt)).slice(0,7);}
export function checklistHistoryDate(run){return dateFormatter.format(new Date(run.reviewedAt??run.confirmedAt??run.updatedAt));}
export function checklistHistoryRows(state,{query='',status='all',kind='all',month='all',doneOnly=false}={},at=Date.now()){
 const needle=foldChecklist(query.trim());
 return state.runs.filter(run=>{
  if(doneOnly&&!checklistRunIsReviewed(run)||status!=='all'&&checklistHistoryStatus(run,at)!==status||kind!=='all'&&(run.kind||'checklist')!==kind||month!=='all'&&checklistHistoryMonth(run)!==month)return false;
  // Only the Checklist snapshot is searched; no live tool records are read.
  return !needle||foldChecklist([run.title,run.context?.label||'',checklistPeriodLabel(run),checklistHistoryDate(run),...run.items.flatMap(item=>[item.label,item.note||'',item.outcome?.summary||'']),...Object.values(run.context?.fields||{}),run.feedback?.note||''].join(' ')).includes(needle);
 }).sort((a,b)=>(b.reviewedAt??b.confirmedAt??b.updatedAt)-(a.reviewedAt??a.confirmedAt??a.updatedAt)||b.id.localeCompare(a.id));
}
export function checklistBackup(state,at=Date.now()){
 if(!validChecklistRecord(state))throw new Error('Chưa xuất được bản Checklist không hợp lệ. Hãy giữ bản dự phòng hiện có.');
 return {name:'checklist-toi-tu-lap-'+checklistDay(at)+'.json',text:JSON.stringify({app:'Tôi Tự Lập',formatVersion:1,exportedAt:new Date(at).toISOString(),data:{[CHECKLIST_KEY]:JSON.stringify(state)}},null,2)};
}
