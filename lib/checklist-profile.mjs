import {CHECKLIST_TEMPLATES} from '../content/checklist-catalog.mjs';
import {checklistItemState,checklistProgress,checklistReviewLabel,checklistRunIsComplete,currentChecklistRuns,currentChecklistRun} from './checklists.mjs';

// Each suggestion comes from an explicit answer to a known question. It is an
// optional next step, not a diagnosis, score or inference about the user's life.
const surveySteps={
 'life-pulse-1':['weekly-rest',[1],'Chọn một khoảng nghỉ thực sự trống trong lịch tuần.'],
 'life-pulse-2':['weekly-rest',[2],'Chọn một điều bạn thích và dành một khoảng nhỏ cho nó.'],
 'life-pulse-3':['weekly-rest',[3],'Nếu muốn, chọn một người và soạn lời hỏi thăm.'],
 'life-pulse-4':['weekly-rest',[4],'Xem một việc có thể giảm, dời hoặc nhờ hỗ trợ.'],
 'workspace-ready-1':['work-start',[3],'Đặt tài liệu và dụng cụ cần dùng ở gần trước khi bắt đầu.'],
 'workspace-ready-2':['work-start',[],'Điều chỉnh ánh sáng và chỗ ngồi, rồi chuẩn bị phiên làm việc.'],
 'workspace-ready-3':['work-start',[4],'Giảm những thông báo không cần trong phiên làm việc.'],
 'workspace-ready-4':['work-start',[2],'Viết một kết quả cụ thể muốn hoàn thành trong phiên này.'],
 'home-ready-1':['weekly-reset',[2],'Bắt đầu từ lối đi và cửa ra vào cần dọn thông thoáng.'],
 'home-ready-2':['meal-week',[1,3],'Xem đồ đang có và ghi phần còn thiếu trước khi mua.'],
 'home-ready-3':['documents-check',[1],'Chọn một chỗ dễ nhớ để cất giấy tờ thường dùng.'],
 'home-ready-4':['weekly-reset',[],'Ghi việc cần sửa trước, rồi chọn một phần nhỏ có thể xử lý.'],
 'spending-pulse-1':['monthly-bills',[1,2],'Đối chiếu các khoản cần trả và hạn ghi trên hóa đơn.'],
 'spending-pulse-2':['money-week',[1],'Ghi những khoản còn bỏ sót rồi đối chiếu lại tuần này.'],
 'spending-pulse-3':['buy-smart',[1,3],'Xem nhu cầu và tổng chi phí của món định mua.'],
 'spending-pulse-4':['monthly-bills',[4],'Nhìn các khoản thiết yếu trước khi cân nhắc phần phát sinh.'],
};
export function checklistSurveyNextSteps(run){
 if(run?.kind!=='survey')return [];
 const original=CHECKLIST_TEMPLATES.find(t=>t.id===run.templateId&&t.kind==='survey');
 if(!original)return [];
 return run.items.flatMap(item=>{
  const step=surveySteps[item.id];
  if(!item.done||item.answer!=='no'||!step||!original.items.some(q=>q.id===item.id&&q.label===item.label))return [];
  const [templateId,positions,action]=step;
  return [{questionId:item.id,question:item.label,templateId,focusIds:positions.map(n=>templateId+'-'+n),action,reason:'Bạn chọn “Chưa”: '+item.label}];
 });
}

export function surveyAnswerCounts(run){
 const counts={yes:0,no:0,skip:0,unanswered:0,total:run.items.length};
 for(const item of run.items)counts[item.done&&['yes','no','skip'].includes(item.answer)?item.answer:'unanswered']++;
 return counts;
}

// One latest complete run per survey; a new draft never replaces the last result.
export function checklistSurveyProfile(state,at=Date.now()){
 const templates=[...CHECKLIST_TEMPLATES,...state.custom],latest=new Map();
 for(const run of [...state.runs].sort((a,b)=>(b.confirmedAt||b.updatedAt)-(a.confirmedAt||a.updatedAt))){
  if(run.kind==='survey'&&checklistRunIsComplete(run)&&!latest.has(run.templateId))latest.set(run.templateId,run);
 }
 const entries=[...latest.values()].map(run=>({run,counts:surveyAnswerCounts(run),tool:templates.find(t=>t.id===run.templateId)?.tool||''}));
 const totals={yes:0,no:0,skip:0,total:0};
 for(const entry of entries)for(const key of Object.keys(totals))totals[key]+=entry.counts[key];
 const currentSurveyIds=new Set(templates.filter(t=>t.kind==='survey').map(t=>currentChecklistRun(state,t,at)?.id).filter(Boolean));
 return {entries,totals,completed:state.runs.filter(r=>r.kind==='survey'&&checklistRunIsComplete(r)).length,drafts:state.runs.filter(r=>currentSurveyIds.has(r.id)&&!checklistRunIsComplete(r)).length};
}

export function latestSurveyForTool(state,tool){return checklistSurveyProfile(state).entries.find(entry=>entry.tool===tool)||null;}

export function checklistRecommendations(state,templates,at=Date.now(),useHistory=true,limit=2){
 const available=templates.filter(t=>currentChecklistRuns(state,t,at).some(run=>!checklistRunIsComplete(run))||!checklistRunIsComplete(currentChecklistRun(state,t,at))),picks=[];
 const add=(id,reason,runId,focusIds)=>{if(picks.length>=limit||picks.some(p=>p.id===id))return;const t=available.find(t=>t.id===id);if(t)picks.push({id,reason,...(runId?{runId}:{}),...(focusIds?.length?{focusIds}:{})});};
 if(useHistory){
  const started=available.flatMap(t=>currentChecklistRuns(state,t,at).map(run=>({t,run}))).filter(({t,run})=>!checklistRunIsComplete(run)&&(run.context||checklistProgress(run,t).reviewed>0)).sort((a,b)=>{
   const ap=checklistProgress(a.run,a.t),bp=checklistProgress(b.run,b.t);
   return Number(bp.needsAction+bp.waiting>0)-Number(ap.needsAction+ap.waiting>0)||b.run.updatedAt-a.run.updatedAt;
  });
  for(const {t,run} of started)add(t.id,(run.context?run.title+' · ':'Bạn đã bắt đầu · ')+checklistReviewLabel(run,t).replace(/^Đã/,'đã')+'.',run.context?run.id:undefined);
  const surveys=CHECKLIST_TEMPLATES.filter(t=>t.kind==='survey').map(t=>currentChecklistRun(state,t,at)).filter(Boolean).sort((a,b)=>b.updatedAt-a.updatedAt);
  for(const run of surveys)for(const step of checklistSurveyNextSteps(run)){
   const existing=picks.find(pick=>pick.id===step.templateId);
   if(existing?.reason.startsWith('Bạn chọn “Chưa”')&&step.focusIds.length)existing.focusIds=[...new Set([...(existing.focusIds||[]),...step.focusIds])];
   else add(step.templateId,step.reason,undefined,step.focusIds);
  }
 }
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',hour:'numeric',day:'numeric',weekday:'short',hourCycle:'h23'}).formatToParts(new Date(at)).map(p=>[p.type,p.value]));
 if(Number(parts.day)<=7)add('monthly-bills','Đầu tháng · kiểm tra các khoản và hạn bạn đã biết.');
 if(['Sat','Sun'].includes(parts.weekday))add('weekly-reset','Cuối tuần · chuẩn bị cho tuần tới.');
 const hour=Number(parts.hour);
 if(hour<10){add('day-start','Buổi sáng · nhìn nhanh lịch và đồ cần mang.');add('leave-home','Trước khi đi · đỡ phải quay về lấy đồ.');}
 else if(hour<17){add('work-start','Trong ngày · chọn điểm bắt đầu cho việc đang làm.');add('workspace-ready','Một lần kiểm tra góc làm việc trước khi tập trung.');}
 else{add('close-day','Buổi tối · cất vài việc cho sáng mai.');add('life-pulse','Nhìn lại tuần này theo cảm nhận của bạn.');}
 for(const t of available)add(t.id,t.description);
 return picks;
}
