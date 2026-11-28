import {validChecklistContext,checklistContextKey,checklistContextTemplate} from './checklist-context.mjs';
import {validChecklistFeedback} from './checklist-benefits.mjs';
import {checklistActionSpec,validChecklistOutcome} from './checklist-outcomes.mjs';
export const CHECKLIST_KEY='ttl-os-checklists-v1';
const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const text=(x,max)=>typeof x==='string'&&x.trim().length>0&&x.length<=max;
const id=x=>typeof x==='string'&&/^[a-z0-9-]{1,90}$/.test(x);
const time=x=>Number.isSafeInteger(x)&&x>=0&&x<=8640000000000000;
const cadences=['day','week','month','once'];
const styles=['newspaper','paper','lined','folder','dark','ticket','widget','card','focus','planner','soft'];
const validKind=x=>x===undefined||['checklist','survey','reminder','event'].includes(x);
const validAnswer=x=>x===undefined||['yes','no','skip'].includes(x);
const validItemAction=(i,kind)=>i.action===undefined||kind!=='survey'&&['note','task','reminder'].includes(i.action);
export const CHECKLIST_ITEM_STATES=['unchecked','checked','needs_action','waiting','not_applicable'];
export const CHECKLIST_STATE_LABELS={unchecked:'Chưa kiểm tra',checked:'Đã kiểm tra',needs_action:'Cần xử lý',waiting:'Đang chờ',not_applicable:'Không áp dụng'};
const validItemState=(item,kind)=>item.state===undefined||(kind!=='survey'&&CHECKLIST_ITEM_STATES.includes(item.state)&&item.done===['checked','not_applicable'].includes(item.state));
const validItemMemory=(i,r)=>validItemAction(i,r.kind)&&(i.reviewedAt===undefined||time(i.reviewedAt)&&i.reviewedAt<=r.updatedAt)&&(i.note===undefined||typeof i.note==='string'&&i.note.length<=500)&&(i.outcome===undefined||r.kind!=='survey'&&validChecklistOutcome(i.outcome,i)&&i.outcome.savedAt<=r.updatedAt);
export function emptyChecklists(){return {version:1,updatedAt:0,saved:[],custom:[],runs:[]};}
export function validChecklistTemplate(t){return obj(t)&&(t.wardrobeLocationId===undefined||typeof t.wardrobeLocationId==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9-]{1,95}$/.test(t.wardrobeLocationId))&&id(t.id)&&t.id.startsWith('custom-')&&text(t.title,80)&&typeof t.description==='string'&&t.description.length<=180&&cadences.includes(t.cadence)&&styles.includes(t.style)&&validKind(t.kind)&&text(t.group,40)&&Number.isInteger(t.minutes)&&t.minutes>=0&&t.minutes<=60&&typeof t.tool==='string'&&t.tool.length<=30&&Array.isArray(t.items)&&t.items.length>=1&&t.items.length<=20&&new Set(t.items.map(i=>i?.id)).size===t.items.length&&t.items.every(i=>obj(i)&&id(i.id)&&text(i.label,160)&&validItemAction(i,t.kind));}
export function validChecklistRecord(value){
 return obj(value)&&value.version===1&&time(value.updatedAt)&&Array.isArray(value.saved)&&value.saved.length<=50&&new Set(value.saved).size===value.saved.length&&value.saved.every(id)&&Array.isArray(value.custom)&&value.custom.length<=20&&new Set(value.custom.map(t=>t?.id)).size===value.custom.length&&value.custom.every(validChecklistTemplate)&&Array.isArray(value.runs)&&value.runs.length<=150&&new Set(value.runs.map(r=>r?.id)).size===value.runs.length&&value.runs.every(r=>obj(r)&&id(r.id)&&id(r.templateId)&&text(r.title,80)&&cadences.includes(r.cadence)&&validKind(r.kind)&&(r.context===undefined||r.kind!=='survey'&&validChecklistContext(r.context,r.templateId))&&/^(d:\d{4}-\d{2}-\d{2}|w:\d{4}-\d{2}-\d{2}|m:\d{4}-\d{2}|once)$/.test(r.period)&&typeof r.archived==='boolean'&&time(r.updatedAt)&&(r.confirmedAt===undefined||(time(r.confirmedAt)&&r.confirmedAt<=r.updatedAt))&&(r.reviewedAt===undefined||time(r.reviewedAt)&&r.reviewedAt<=r.updatedAt)&&Array.isArray(r.items)&&r.items.length>=1&&r.items.length<=20&&new Set(r.items.map(i=>i?.id)).size===r.items.length&&r.items.every(i=>obj(i)&&id(i.id)&&text(i.label,160)&&typeof i.done==='boolean'&&validItemState(i,r.kind)&&validAnswer(i.answer)&&validItemMemory(i,r)&&(i.answer===undefined||(r.kind==='survey'&&i.done)))&&(r.feedback===undefined||validChecklistFeedback(r.feedback,r)))&&new Set(value.runs.filter(r=>r.context&&!r.archived).map(r=>r.templateId+'|'+r.period+'|'+checklistContextKey(r.context))).size===value.runs.filter(r=>r.context&&!r.archived).length&&JSON.stringify(value).length<=140000;
}
export function checklistDay(at=Date.now()){return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(at));}
export function checklistPeriod(cadence,at=Date.now()){
 const day=checklistDay(at);
 if(cadence==='day')return `d:${day}`;
 if(cadence==='month')return `m:${day.slice(0,7)}`;
 if(cadence==='week'){const date=new Date(`${day}T00:00:00Z`);date.setUTCDate(date.getUTCDate()-(date.getUTCDay()+6)%7);return `w:${date.toISOString().slice(0,10)}`;}
 return 'once';
}
export function currentChecklistRuns(state,template,at=Date.now()){const period=checklistPeriod(template.cadence,at);return state.runs.filter(r=>r.templateId===template.id&&r.period===period&&!r.archived);}
export function currentChecklistRun(state,template,at=Date.now(),context){const key=checklistContextKey(context);return currentChecklistRuns(state,template,at).find(r=>checklistContextKey(r.context)===key)||null;}
// Legacy marks are read in place: no migration rewrites a saved run or its wording.
export function checklistItemState(item){return item.state|| (item.done===true?'checked':'unchecked');}
export function checklistProgress(run,template){
 const items=run?.items||template?.items||[],survey=(run?.kind||template?.kind)==='survey';
 const counts={done:0,total:items.length,reviewed:0,needsAction:0,waiting:0,skipped:0,unreviewed:0};
 for(const item of items){
  if(survey){if(item.done&&['yes','no','skip'].includes(item.answer)){counts.done++;counts.reviewed++;if(item.answer==='no')counts.needsAction++;if(item.answer==='skip')counts.skipped++;}else counts.unreviewed++;continue;}
  const state=checklistItemState(item);
  if(state==='unchecked')counts.unreviewed++;
  else{counts.reviewed++;if(state==='checked')counts.done++;if(state==='needs_action')counts.needsAction++;if(state==='waiting')counts.waiting++;if(state==='not_applicable')counts.skipped++;}
 }
 return counts;
}
export function checklistRunIsReviewed(run){return !!run&&run.items.length>0&&checklistProgress(run).unreviewed===0;}
// This describes the review only. Live tool results and unfinished work are shown separately.
export function checklistRunIsComplete(run){return !!run&&run.items.length>0&&run.items.every(i=>run.kind==='survey'?i.done&&['yes','no','skip'].includes(i.answer):checklistItemState(i)==='not_applicable'||checklistItemState(i)==='checked'&&(!checklistActionSpec(i)?.required||!!i.outcome));}
export function checklistReviewLabel(run,template){
 const p=checklistProgress(run,template),survey=(run?.kind||template?.kind)==='survey';
 const parts=[survey?`Đã trả lời ${p.reviewed}/${p.total} câu`:`Đã xem ${p.reviewed}/${p.total} mục`];
 if(p.needsAction)parts.push(survey?`${p.needsAction} câu chọn “Chưa”`:`${p.needsAction} mục cần xử lý`);
 if(p.waiting)parts.push(`${p.waiting} mục đang chờ`);
 if(p.skipped)parts.push(`${p.skipped} không áp dụng`);
 return parts.join(' · ');
}
function newRun(template,at,runId,context){template=checklistContextTemplate(template,context);return {id:runId,templateId:template.id,title:context?.label||template.title,...(context?{context:structuredClone(context)}:{}),cadence:template.cadence,...(template.kind&&template.kind!=='checklist'?{kind:template.kind}:{}),period:checklistPeriod(template.cadence,at),archived:false,updatedAt:at,items:template.items.map(i=>({id:i.id,label:i.label,...(i.action?{action:i.action}:{}),done:false}))};}
function saveRun(state,existing,next,at){const {reviewedAt,...rest}=next,saved=checklistRunIsReviewed(next)?{...rest,reviewedAt:reviewedAt||at}:rest;return {...state,updatedAt:at,runs:existing?state.runs.map(r=>r.id===saved.id?saved:r):[saved,...state.runs]};}
export function ensureChecklistRun(state,template,at=Date.now(),runId,context){if(context&&!validChecklistContext(context,template.id))return state;return currentChecklistRun(state,template,at,context)?state:saveRun(state,null,newRun(template,at,runId,context),at);}
export function toggleChecklistItem(state,template,itemId,at=Date.now(),runId,context){
 const run=currentChecklistRun(state,template,at,context),item=run?.items.find(i=>i.id===itemId);
 return setChecklistItemState(state,template,itemId,item&&checklistItemState(item)==='checked'?'unchecked':'checked',at,runId,context);
}
export function setChecklistItemState(state,template,itemId,itemState,at=Date.now(),runId,context){
 if(template.kind==='survey')return state;
 if(!CHECKLIST_ITEM_STATES.includes(itemState)||(context&&!validChecklistContext(context,template.id)))return state;
 const existing=currentChecklistRun(state,template,at,context);
 const run=existing||newRun(template,at,runId,context);
 if(!run.items.some(i=>i.id===itemId))return state;
 if(itemState==='checked'&&checklistActionSpec(run.items.find(i=>i.id===itemId))?.required&&!run.items.find(i=>i.id===itemId)?.outcome)itemState='needs_action';
 const {confirmedAt,...unconfirmed}=run;
 const next={...unconfirmed,updatedAt:at,items:run.items.map(i=>i.id===itemId?{...i,state:itemState,done:['checked','not_applicable'].includes(itemState),reviewedAt:at}:i)};
 return saveRun(state,existing,next,at);
}
export function answerChecklistItem(state,template,itemId,answer,at=Date.now(),runId){
 if(template.kind!=='survey'||!['yes','no','skip'].includes(answer))return state;
 const existing=currentChecklistRun(state,template,at),run=existing||newRun(template,at,runId);
 if(!run.items.some(i=>i.id===itemId))return state;
 const {confirmedAt,...unconfirmed}=run;
 return saveRun(state,existing,{...unconfirmed,updatedAt:at,items:run.items.map(i=>i.id===itemId?{...i,done:true,answer,reviewedAt:at}:i)},at);
}
/** @param {*} state @param {string} runId @param {string} itemId @param {{note?:string,outcome?:any}} memory @param {number} at */
export function saveChecklistItemMemory(state,runId,itemId,{note,outcome},at=Date.now()){
 const run=state.runs.find(r=>r.id===runId&&!r.archived);
 const item=run?.items.find(i=>i.id===itemId);
 if(!run||!item||note!==undefined&&(typeof note!=='string'||note.length>500)||outcome!==undefined&&!validChecklistOutcome(outcome,item))return state;
 const {confirmedAt,...rest}=run;
 return saveRun(state,run,{...rest,updatedAt:at,items:run.items.map(i=>i.id===itemId?{...i,...(note!==undefined?{note:note.trim()}:{}),...(outcome?{outcome,...(checklistActionSpec(i)?.required?{state:'checked',done:true}:checklistItemState(i)==='unchecked'?{state:'waiting',done:false}:{}),reviewedAt:at}:{})}:i)},at);
}
export function confirmChecklistRun(state,template,at=Date.now()){
 const run=currentChecklistRun(state,template,at);
 if(!checklistRunIsComplete(run))return state;
 return saveRun(state,run,{...run,updatedAt:at,confirmedAt:at},at);
}
export function restartChecklist(state,template,at=Date.now(),context){
 const run=currentChecklistRun(state,template,at,context);
 return run?{...state,updatedAt:at,runs:state.runs.map(r=>r.id===run.id?{...r,archived:true}:r)}:state;
}
export function foldChecklist(text){return text.toLocaleLowerCase('vi-VN').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');}
export function checklistPeriodLabel(run){if(run.period==='once')return new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit'}).format(new Date(run.updatedAt));const value=run.period.slice(2);return run.cadence==='month'?`Tháng ${value.slice(5)}/${value.slice(0,4)}`:`${run.cadence==='week'?'Tuần từ ':''}${value.slice(8)}/${value.slice(5,7)}/${value.slice(0,4)}`;}

export function startChecklistContextRun(state,template,context,at=Date.now(),runId,replace=false){
 if(!validChecklistContext(context,template.id))return state;
 const existing=currentChecklistRun(state,template,at,context);
 if(existing&&!replace)return state;
 const previous=existing?restartChecklist(state,template,at,context):state;
 return saveRun(previous,null,newRun(template,at,runId,context),at);
}
