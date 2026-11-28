import {HOME_APP_NAME} from './app-names.mjs';
import {walletPaymentLabel} from './wallet-ledger.mjs';
import {validTaskDate} from './task-records.mjs';
import {PAPER_TEMPLATES} from '../content/papers-catalog.ts';
import {CHECKLIST_TEMPLATES} from '../content/checklist-catalog.mjs';
import {validChecklistRecord,currentChecklistRun,checklistRunIsComplete} from './checklists.mjs';

const dateLabel=day=>day.split('-').reverse().join('/');
const dated=day=>!!day&&validTaskDate(day);
const shift=(day,n)=>{const d=new Date(`${day}T12:00:00Z`);d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};

// Read-only views of saved records. A displayed date is never an official status.
export function dayContextActions(values,day,conflicts={}){
 const actions=[],weekEnd=shift(day,7);
 if(!conflicts.finance){
  const line=values.finance?.lines.filter(l=>(l.kind==='expense'||l.kind==='reserve'&&!!l.budget&&!!values.finance.budget?.activeId&&l.budget.cycleId===values.finance.budget.activeId)&&!l.paid&&dated(l.day)&&l.day<=day).sort((a,b)=>a.day.localeCompare(b.day))[0];
  if(line)actions.push({id:`payment:${line.id}`,kind:'payment',recordId:line.id,title:line.title||'Khoản chi bạn đã ghi',reason:`${line.day<day?'Qua ngày dự kiến':'Dự kiến hôm nay'} · ${dateLabel(line.day)} · ${walletPaymentLabel(values.finance,line)}`,label:'Đối chiếu khoản này',appId:'money',source:'Ví · khoản đã ghi',score:95});
 }
 if(!conflicts.home){
  const run=values.home?.cleaning?.runs.find(r=>r.showInTasks&&r.stage!=='done'&&r.workDay===day);
  if(run)actions.push({id:`clean-run:${run.id}`,kind:'clean-run',recordId:run.id,title:run.region,reason:'Lượt dọn bạn chọn cho hôm nay'+(run.workTime?' · '+run.workTime:'')+' · '+run.steps[run.step].title,label:'Tiếp tục lượt dọn',appId:'homecare',source:HOME_APP_NAME+' · Vệ sinh',score:66});
 }
 if(!conflicts.pantry){
  const pantry=values.pantry;
  const item=pantry?.items.filter(i=>!i.used&&dated(i.expiry)&&i.expiry<=day).sort((a,b)=>a.expiry.localeCompare(b.expiry))[0];
  if(item)actions.push({id:`pantry:${item.id}`,kind:'pantry',recordId:item.id,title:`Xem lại ${item.title||'nguyên liệu đã ghi'}`,reason:`Ngày bạn ghi: ${dateLabel(item.expiry)}${item.place?' · '+item.place:''}. Kiểm tra thực tế trước khi dùng.`,label:'Mở đúng nguyên liệu',appId:'meal',source:'Bếp · tủ lạnh',score:73});
  const meal=pantry?.meals.filter(m=>m.day===day&&m.status==='planned')[0];
  if(meal)actions.push({id:`meal:${meal.id}`,kind:'meal',recordId:meal.id,title:meal.title||'Bữa đã lên kế hoạch',reason:'Bữa bạn đã lên kế hoạch cho hôm nay · chưa ghi là đã ăn.',label:'Xem bữa đã chọn',appId:'meal',source:'Bếp · thực đơn',score:62,recipeId:meal.recipeId});
 }
 if(!conflicts.papers){
  const papers=values.papers;
  const item=papers?.items.filter(i=>!i.archived&&dated(i.expiry)&&i.expiry<=weekEnd).sort((a,b)=>a.expiry.localeCompare(b.expiry))[0];
  if(item)actions.push({id:`paper:${item.id}`,kind:'paper',recordId:item.id,title:item.title||'Giấy tờ bạn đã ghi',reason:`Mốc do bạn ghi: ${dateLabel(item.expiry)} · ${item.expiry<=day?'đến ngày xem lại':'trong 7 ngày tới'}. Chưa xác minh hiệu lực giấy tờ.`,label:'Mở giấy tờ này',appId:'documents',source:'Giấy tờ · mốc đã ghi',score:item.expiry<=day?75:52});
  const record=Object.entries(papers?.dossiers||{}).filter(([id,d])=>d.saved&&d.tracking&&d.tracking.stage!=='received'&&dated(d.tracking.followUp)&&d.tracking.followUp<=weekEnd&&PAPER_TEMPLATES.some(t=>t.id===id)).sort((a,b)=>a[1].tracking.followUp.localeCompare(b[1].tracking.followUp))[0];
  if(record){const [id,dossier]=record,t=PAPER_TEMPLATES.find(t=>t.id===id),tracking=dossier.tracking;actions.push({id:`dossier:${id}`,kind:'dossier',recordId:id,title:t.title,reason:`Bạn hẹn xem lại: ${dateLabel(tracking.followUp)}. Tiến độ này do bạn ghi, không phải cập nhật từ nơi tiếp nhận.`,label:'Xem phiếu theo dõi',appId:'documents',source:'Giấy tờ · hồ sơ',score:tracking.followUp<=day?76:51});}
 }
 return actions.sort((a,b)=>b.score-a.score);
}

// Only a fully answered current-period survey with an explicit "Chưa" can drive a suggestion.
export function daySurveyActions(state,at=Date.now(),useHistory=true){
 if(!useHistory||!validChecklistRecord(state))return [];
 const related={'life-pulse':'weekly-rest','workspace-ready':'work-start','home-ready':'weekly-reset','spending-pulse':'money-week'},actions=[];
 for(const [sourceId,targetId] of Object.entries(related)){
  const source=CHECKLIST_TEMPLATES.find(t=>t.id===sourceId),target=CHECKLIST_TEMPLATES.find(t=>t.id===targetId);
  if(!source||!target)continue;
  const run=currentChecklistRun(state,source,at);
  const reviewedAt=run?.reviewedAt??run?.confirmedAt;
  if(!run||!Number.isFinite(reviewedAt)||reviewedAt<=0||reviewedAt>at||!checklistRunIsComplete(run)||!run.items.some(i=>i.answer==='no')||checklistRunIsComplete(currentChecklistRun(state,target,at)))continue;
  actions.push({id:`checklist:${target.id}`,kind:'survey-step',recordId:target.id,title:target.title,reason:`Bạn chọn “Chưa” trong “${run.title}”. Đây là gợi ý để bạn tự chọn, không phải kết luận về bạn.`,label:'Xem checklist gợi ý',appId:'checklist',source:'Từ câu trả lời của bạn',score:35,originRunId:run.id});
 }
 return actions;
}
