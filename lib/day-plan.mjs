import {HOME_APP_NAME,homeAppSourceLabel} from './app-names.mjs';
import {actionCandidates,vietnamNow} from './quick-start.mjs';
import {checklistItemState,checklistReviewLabel,CHECKLIST_STATE_LABELS} from './checklists.mjs';
import {todayOverview} from './today-view.mjs';
import {daySurveyActions} from './day-context.mjs';
import {todayTasks} from './workspace-view.mjs';
import {dayPreferences,dayProjectPaths,dayFeedbackScore,validDayFeedback} from './day-preferences.mjs';
import {dayProfile,dayFocusBoost} from './day-profile.mjs';

/** @param {import('./task-board').PersonalTask[]} tasks @param {Date} now
 * @returns {{day:string,completed:import('./task-board').PersonalTask[],pending:import('./task-board').PersonalTask[]}} */
export function dayClosing(tasks=[],now=new Date()){
 const day=vietnamNow(now).day;
 const completed=tasks.filter(t=>t.promoted&&t.done&&!t.deletedAt&&Number.isFinite(t.completedAt)&&t.completedAt>0&&t.completedAt<=now.getTime()&&vietnamNow(new Date(t.completedAt)).day===day).sort((a,b)=>b.completedAt-a.completedAt);
 return {day,completed,pending:todayTasks(tasks,day)};
}

/** Only real completion timestamps enter a review; notes and future timestamps are excluded.
 * @param {import('./task-board').PersonalTask[]} tasks @param {string} first @param {Date} now */
export function dayReviewTasks(tasks,first,now=new Date()){
 const day=vietnamNow(now).day;
 return tasks.filter(t=>t.promoted&&t.done&&!t.deletedAt&&Number.isFinite(t.completedAt)&&t.completedAt>0&&t.completedAt<=now.getTime()&&vietnamNow(new Date(t.completedAt)).day>=first&&vietnamNow(new Date(t.completedAt)).day<=day).sort((a,b)=>b.completedAt-a.completedAt);
}

/** UI choices bound the next step, never claim to measure a person or task duration. */
/** @param {unknown} value */
export function dayBudget(value){
 if(typeof value==='number')return [2,5,10].includes(value)?value:null;
 if(typeof value!=='string')return null;
 const match=/^(2|5|10)(?:\s+phút)?$/i.exec(value.trim());
 return match?Number(match[1]):null;
}
/** @param {{values:import('./life-tools').LifeValues,tasks?:import('./task-board').PersonalTask[],checklists?:unknown,now?:Date,conflicts?:Record<string,unknown>,minutes?:number|null,energy?:'low'|'medium'|'high'|null,hidden?:string[],selected?:string|null,rotation?:number,useHistory?:boolean,feedback?:import('./everyday').DayFeedbackChoice[]|null,profile?:unknown,requested?:boolean}} options */
export function dayPlan({values,tasks=[],checklists=null,now=new Date(),conflicts={},minutes=null,energy=null,hidden=[],selected=null,rotation=0,useHistory=true,feedback=null,profile=null,requested=false}){
 const clock=vietnamNow(now),budget=dayBudget(minutes),gentle=energy==='low'||budget===2;
 const manualLight=values.diary.light.on&&values.diary.light.day===clock.day;
 const limit=gentle?1:budget===5||manualLight?2:3;
 const preference=dayProfile(profile,useHistory),completed=dayClosing(tasks,now).completed.length;
 if(preference.style==='on-request'&&!requested)return {day:clock.day,budget,gentle,limit,hero:null,supports:[],resume:[],candidates:[],completed,hiddenCount:0,profile:preference,awaitingRequest:true};
 const overview=todayOverview({items:tasks,checklists,now:now.getTime()});
 const light=values.diary.light;
 const candidates=actionCandidates(values,tasks,now,conflicts,true).filter(action=>{
  if(!useHistory&&!['task','reminder'].includes(action.kind))return false;
  return !(action.kind==='task'&&light.on&&light.day===clock.day&&!light.ids.includes(action.recordId));
 }).map(action=>({...action,source:(action.kind==='home'?homeAppSourceLabel(action.source):action.source)|| (action.kind==='task'?'Việc':action.kind==='reminder'?'Lịch':action.kind==='packing'?'Soạn đồ':action.kind==='home'?HOME_APP_NAME:action.kind==='writing'?'Soạn lời':action.kind==='money'?'Ví':'Cần mua')}));
 for(const entry of overview.running){
  const next=entry.run.items.find(item=>checklistItemState(item)==='needs_action')||entry.run.items.find(item=>checklistItemState(item)==='waiting')||entry.run.items.find(item=>!item.done);
  const nextItem=next?(entry.template.kind==='survey'||checklistItemState(next)==='unchecked'?next.label:CHECKLIST_STATE_LABELS[checklistItemState(next)]+': '+next.label):undefined;
  candidates.push({id:`checklist:${entry.run.context?entry.run.id:entry.template.id}`,kind:'checklist',recordId:entry.template.id,...(entry.run.context?{checklistRunId:entry.run.id}:{}),title:entry.run.title,reason:checklistReviewLabel(entry.run,entry.template),label:'Làm tiếp',appId:'checklist',source:entry.template.kind==='survey'?'Khảo sát':'Checklist',score:55,progress:entry.progress,nextItem});
 }
 for(const action of daySurveyActions(checklists,now.getTime(),useHistory))if(!candidates.some(existing=>existing.id===action.id))candidates.push(action);
 const prefs=dayPreferences(conflicts.diary?null:values.diary.dayPlan),paths=dayProjectPaths(prefs.projects,tasks,clock.day);
 const choices=(feedback??(useHistory&&prefs.remember?prefs.feedback:[])).filter(validDayFeedback);
 const rank=action=>{const score=dayFeedbackScore(action,choices)+dayFocusBoost(action,preference)+(action.kind==='task'&&action.score<90&&paths.has(action.recordId)?9:0);return action.score<90?Math.min(89,score):score;};
 for(const action of candidates){const path=action.kind==='task'?paths.get(action.recordId):null;if(path)Object.assign(action,path);if(dayFocusBoost(action,preference))Object.assign(action,{focusMatch:preference.focus});}
 candidates.sort((a,b)=>rank(b)-rank(a)||Number(b.kind==='task'&&paths.has(b.recordId))-Number(a.kind==='task'&&paths.has(a.recordId)));
 const available=candidates.filter(action=>!hidden.includes(action.id));
 const pinned=available.find(action=>action.id===selected);
 const offset=available.length?((Math.trunc(rotation)%available.length)+available.length)%available.length:0;
 const ordered=pinned?[pinned,...available.filter(action=>action.id!==pinned.id)]:[...available.slice(offset),...available.slice(0,offset)];
 const chosen=ordered.slice(0,limit);
 const chosenIds=new Set(chosen.map(action=>action.id));
 // Resuming is a direct view of unfinished records, not an inferred habit.
 const resume=candidates.filter(action=>['packing','home','writing','checklist'].includes(action.kind)&&!chosenIds.has(action.id)&&!hidden.includes(action.id)).slice(0,2);
 return {day:clock.day,budget,gentle,limit,hero:chosen[0]||null,supports:chosen.slice(1),resume,candidates:available,completed,hiddenCount:candidates.filter(action=>hidden.includes(action.id)).length,profile:preference,awaitingRequest:false};
}
