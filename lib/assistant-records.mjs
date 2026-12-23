import {foldText,readAmount} from './everyday-math.mjs';
import {mergeMeals} from './meal-merge.ts';
import {assistantApp} from './assistant-catalog.mjs';
import {taskPlanMeta} from './task-plan-view.ts';
import {taskAllowsAutomaticAction} from './task-hub-records.mjs';

const SOURCES=['tasks','calendar','meal','pack','documents','money'];
const rows=value=>Array.isArray(value)?value:[];
const short=(value,max=140)=>String(value??'').normalize('NFC').replace(/\s+/g,' ').trim().slice(0,max);
const normalized=value=>foldText(short(value,500)).replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim();
const day=value=>/^\d{4}-\d{2}-\d{2}$/.test(value||'')?value.split('-').reverse().join('/'):'chưa ghi ngày';
const nouns=[
 ['kế hoạch','tasks','plan'],['việc','tasks','task'],['lời nhắc','calendar','reminder'],['lịch hẹn','calendar','reminder'],['cuộc hẹn','calendar','reminder'],
 ['bữa ăn','meal','meal'],['bữa','meal','meal'],['đồ ăn đang có','meal','pantry'],['nguyên liệu','meal','pantry'],
 ['đồ mang theo','pack','packing'],['món đang soạn','pack','packing'],['món đồ','pack','packing'],
 ['giấy tờ','documents','paper'],['hồ sơ','documents','paper'],['khoản chi','money','payment'],['khoản tiền','money','payment'],['khoản','money','payment'],
];

/** Explicit read requests only. Creating/editing requests keep their existing draft flow. */
export function assistantRecordQuery(text){
 const raw=short(text,500),q=foldText(raw);
 const prefix=q.match(/^(?:tim(?: lai| giup toi)?|xem(?: lai| giup toi)?|mo|tra cuu|doi chieu)\s+/);
 if(!prefix)return null;
 if(/^tim(?: lai)? (?:muc|du lieu|ban ghi|noi dung)(?: da luu| cua toi)?[.!?…]*$/.test(q))return {term:'',sourceIds:SOURCES,kind:null};
 const quoted=raw.match(/[“"‘']([^”"’']{2,80})[”"’']/u)?.[1];
 const rest=q.slice(prefix[0].length),noun=nouns.find(([name])=>rest.startsWith(foldText(name)+' '));
 if(!noun&&!quoted)return null;
 let term=quoted||raw.slice(prefix[0].length+noun[0].length).trim();
 term=term.replace(/\s+(?:đã lưu|của tôi)[.!?…]*$/iu,'').replace(/[.!?…]+$/u,'').trim().slice(0,80);
 const needle=normalized(term);
 if(needle.length<2||['cua toi','da luu','hom nay','can nho','can xem lai','va lua chon','dang giu','truoc khi di','con thieu gi'].includes(needle))return null;
 return {term,sourceIds:noun?[noun[1]]:SOURCES,kind:noun?.[2]||null};
}

/** The same task description is used for priority selection and named lookup. */
export function describeAssistantTask(t,keptTasks,today){
 const meta=taskPlanMeta(t),state=t.done?'done':t.archivedAt?'archived':t.hub?.stage==='waiting'?'waiting':t.hub?.stage==='intention'?'intention':'pending';
 const members=meta?keptTasks.filter(row=>row.promoted&&taskPlanMeta(row)?.id===meta.id).sort((a,b)=>taskPlanMeta(a).step-taskPlanMeta(b).step):[];
 const waiting=members.filter(row=>!row.done&&!row.archivedAt&&row.hub?.stage==='waiting').length,intentions=members.filter(row=>!row.done&&!row.archivedAt&&row.hub?.stage==='intention').length;
 const task={title:short(t.text),dueOn:t.dueOn||'',state,...(meta?{plan:{name:short(meta.name,80),outcome:String(meta.outcome).slice(0,240),done:members.filter(row=>row.done).length,total:members.length,parked:members.filter(row=>row.archivedAt&&!row.done).length,...(waiting?{waiting}:{}),...(intentions?{intentions}:{}),remaining:members.filter(row=>!row.done&&!row.archivedAt&&taskAllowsAutomaticAction(row)).slice(0,4).map(row=>({id:row.id,title:short(row.text),dueOn:row.dueOn||''}))}}:{})};
 const note=state==='done'?'đã đánh dấu xong':state==='archived'?'đang tạm cất':state==='waiting'?'đang chờ · chưa chọn tiếp tục làm':state==='intention'?'dự định · chưa chọn bắt đầu':t.dueOn?(t.dueOn<today?'qua ngày bạn dự kiến ':'dự kiến ')+day(t.dueOn):'chưa đặt ngày';
 return {title:short(t.text,80),note,action:{label:'Xem việc này',appId:'tasks',recordId:t.id,recordKind:'task'},sourceId:'tasks',task};
}

const matchScore=(title,term)=>{
 const haystack=normalized(title),needle=normalized(term);
 if(!needle)return 0;
 if(haystack===needle)return 1000;
 if(haystack.startsWith(needle+' '))return 800;
 if((' '+haystack+' ').includes(' '+needle+' '))return 700;
 return needle.split(' ').every(word=>haystack.split(' ').includes(word))?600:0;
};
const sameRecord=(a,b)=>a?.recordId===b?.recordId&&a?.recordKind===b?.recordKind&&a?.appId===b?.appId;

/** Only titles and a few recorded states are searched. No storage/network/write,
 * note bodies, message drafts, ID numbers, locations or attachments are read.
 * @returns {import('./assistant-types').AssistantLookup|undefined} */
export function findAssistantRecords(input,sources,today){
 const query=assistantRecordQuery(input.query||'');if(!query)return;
 const values=input.values||{},candidates=[],kept=rows(input.tasks).filter(t=>!t.deletedAt&&t.promoted);
 const blockedIds=query.sourceIds.filter(id=>!['ready','empty'].includes(sources.find(s=>s.id===id)?.state));
 const allowed=id=>query.sourceIds.includes(id)&&!blockedIds.includes(id);
 const add=(sourceId,title,note,action,extra={})=>candidates.push({sourceId,title:short(title,80),note:short(note,240),action,...extra,searchTitle:short(title,500)});
 if(allowed('tasks')){
  if(query.kind==='plan'){
   const groups=new Map();for(const t of kept){const meta=taskPlanMeta(t);if(meta){const group=groups.get(meta.id)||[];group.push(t);groups.set(meta.id,group);}}
   for(const group of groups.values()){
    const ordered=[...group].sort((a,b)=>taskPlanMeta(a).step-taskPlanMeta(b).step),next=ordered.find(t=>!t.done&&!t.archivedAt&&taskAllowsAutomaticAction(t))||ordered.find(t=>!t.done&&!t.archivedAt)||ordered[0];
    const described=describeAssistantTask(next,kept,today);candidates.push({...described,title:short(described.task.plan.name,80)});
   }
  }else for(const t of kept)candidates.push({...describeAssistantTask(t,kept,today),searchTitle:short(t.text,500)});
 }
 if(allowed('calendar'))for(const r of rows(values.diary?.reminders))add('calendar',r.title,(r.active?'Lời nhắc đang bật':'Lời nhắc đã tắt')+' · '+day(r.day)+(r.time?' · '+r.time:'')+(r.repeat&&r.repeat!=='none'?' · lặp '+({daily:'hằng ngày',weekly:'hằng tuần',monthly:'hằng tháng'}[r.repeat]||'theo lựa chọn đã lưu'):''),{label:'Xem lời nhắc',appId:'calendar',recordId:r.id,recordKind:'reminder'});
 if(allowed('meal')){
  if(query.kind!=='pantry')for(const m of mergeMeals(rows(values.pantry?.meals),rows(input.kitchen)))add('meal',m.title,({sang:'Bữa sáng',trua:'Bữa trưa',toi:'Bữa tối',phu:'Bữa phụ'}[m.slot]||'Bữa đã lưu')+' · '+day(m.day)+' · '+(m.status==='eaten'?'bạn ghi đã ăn':'bạn ghi dự kiến'),{label:'Xem bữa này',appId:'meal',variant:'plan',recordId:m.id,recordKind:'meal'},{meal:{title:short(m.title),slot:m.slot||'',status:m.status}});
  if(query.kind!=='meal')for(const item of rows(values.pantry?.items))add('meal',item.title,(item.used?'Bạn đã đánh dấu dùng':'Bạn ghi đang có')+(item.quantity?' · '+short(item.quantity,40):'')+(item.expiry?' · mốc '+day(item.expiry)+' bạn ghi':''),{label:'Xem đồ ăn này',appId:'meal',variant:'pantry',recordId:item.id,recordKind:'pantry'});
 }
 if(allowed('pack'))for(const item of rows(values.packing?.items).filter(item=>item.active))add('pack',item.title,({UNDECIDED:'Chưa chọn trạng thái',PACKED:'Bạn ghi đã xếp',NEEDS_PREP:'Cần chuẩn bị',AVAILABLE_THERE:'Bạn ghi có ở nơi đến',NOT_TAKING:'Bạn chọn không mang',WAITING:'Bạn chọn để chờ'}[item.state]||'Chưa chốt')+(values.packing.title?' · '+short(values.packing.title,80):''),{label:'Xem món này',appId:'pack',recordId:item.id,recordKind:'packing'});
 if(allowed('documents'))for(const item of rows(values.papers?.items).filter(item=>!item.archived))add('documents',item.title,({have:'Bạn ghi đang có',prepare:'Bạn ghi cần chuẩn bị',lost:'Bạn ghi bị mất'}[item.state]||'Giấy tờ bạn đã lưu')+(item.expiry?' · mốc '+day(item.expiry)+' bạn nhập':''),{label:'Xem giấy tờ này',appId:'documents',recordId:item.id,recordKind:'paper'});
 if(allowed('money'))for(const item of rows(values.finance?.lines).filter(item=>item.kind==='expense')){
  const amount=readAmount(item.amount);add('money',item.title,(item.paid?'Bạn đã đánh dấu trả':'Chưa đánh dấu trả')+' · '+(amount===null?'chưa nhập số tiền':new Intl.NumberFormat('vi-VN',{style:'currency',currency:'VND',maximumFractionDigits:0}).format(amount))+(item.day?' · ngày '+day(item.day)+' bạn ghi':''),{label:'Xem khoản này',appId:'money',variant:'cash',recordId:item.id,recordKind:'payment'});
 }
 const focus=input.focusRecord;
 const score=row=>matchScore(row.searchTitle||row.title,query.term);
 const matched=query.term?candidates.filter(row=>focus?sameRecord(row.action,focus):score(row)>0).sort((a,b)=>score(b)-score(a)):[];
 return {...query,blockedIds,total:matched.length,matches:matched.slice(0,3).map(({searchTitle,...row})=>row),...(focus?{focused:true}:{})};
}

export const assistantRecordSourceTitle=id=>assistantApp(id)?.title||'Ứng dụng';
