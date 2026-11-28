// Voluntary reports are separate from checklist marks. Neither elapsed time nor
// a state change is evidence of time/money saved or having to prepare again.
const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const timestamp=x=>Number.isSafeInteger(x)&&x>=0&&x<=8640000000000000;
export const CHECKLIST_USEFULNESS={useful:'Có ích',partly:'Một phần',not_useful:'Chưa có ích'};
export const CHECKLIST_BENEFIT_LIMITS={reprepared:99,timeSavedMinutes:10080,moneySavedVnd:1000000000};
const keys=new Set(['version','updatedAt','usefulness','overlookedIds','resolvedIds','reprepared','timeSavedMinutes','moneySavedVnd','note']);
export function validChecklistFeedback(value,run){
 if(!object(value)||value.version!==1||!timestamp(value.updatedAt)||Object.keys(value).some(key=>!keys.has(key)))return false;
 if(value.usefulness!==undefined&&(typeof value.usefulness!=='string'||!Object.hasOwn(CHECKLIST_USEFULNESS,value.usefulness)))return false;
 for(const key of ['overlookedIds','resolvedIds'])if(value[key]!==undefined&&(
  run.kind==='survey'||!Array.isArray(value[key])||value[key].length>run.items.length||new Set(value[key]).size!==value[key].length||!value[key].every(id=>run.items.some(item=>item.id===id))
 ))return false;
 for(const [key,max] of Object.entries(CHECKLIST_BENEFIT_LIMITS))if(value[key]!==undefined&&(!Number.isSafeInteger(value[key])||value[key]<0||value[key]>max))return false;
 if(value.note!==undefined&&(typeof value.note!=='string'||!value.note.trim()||value.note.length>300))return false;
 return [...keys].some(key=>!['version','updatedAt'].includes(key)&&value[key]!==undefined);
}
export function setChecklistFeedback(state,runId,feedback,at=Date.now()){
 const run=state.runs.find(r=>r.id===runId);
 if(!run||!timestamp(at))return state;
 const value=feedback===null?null:{...feedback,version:1,updatedAt:at};
 if(value&&!validChecklistFeedback(value,run))return state;
 // Preserve the review's date, completion, wording, context and every mark.
 return {...state,updatedAt:at,runs:state.runs.map(r=>{
  if(r.id!==runId)return r;
  const {feedback:previous,...record}=r;
  return value?{...record,feedback:value}:record;
 })};
}
export function checklistBenefitSummary(state){
 const reports=state.runs.filter(run=>run.feedback&&validChecklistFeedback(run.feedback,run)).map(run=>run.feedback);
 const metric=(key,array=false)=>{
  const supplied=reports.filter(report=>report[key]!==undefined);
  return {value:supplied.length?supplied.reduce((sum,report)=>sum+(array?report[key].length:report[key]),0):null,reports:supplied.length};
 };
 return {reports:reports.length,usefulness:Object.fromEntries(Object.keys(CHECKLIST_USEFULNESS).map(key=>[key,reports.filter(r=>r.usefulness===key).length])),
  overlooked:metric('overlookedIds',true),resolved:metric('resolvedIds',true),reprepared:metric('reprepared'),time:metric('timeSavedMinutes'),money:metric('moneySavedVnd')};
}

// Blank means unknown; an explicitly entered zero is a report of zero.
export function checklistFeedbackFromDraft(draft,at=Date.now()){
 const feedback={version:1,updatedAt:at};
 if(draft.usefulness)feedback.usefulness=draft.usefulness;
 for(const key of ['overlookedIds','resolvedIds'])if(draft[key]?.length)feedback[key]=[...draft[key]];
 for(const [key,max] of Object.entries(CHECKLIST_BENEFIT_LIMITS)){
  const raw=String(draft[key]??'').trim();if(!raw)continue;
  if(!/^\d+$/.test(raw)||!Number.isSafeInteger(Number(raw))||Number(raw)>max)throw new Error('Điền số nguyên từ 0 đến '+max.toLocaleString('vi-VN')+', hoặc để trống nếu chưa biết.');
  feedback[key]=Number(raw);
 }
 if(draft.note?.trim())feedback.note=draft.note.trim();
 return feedback;
}
