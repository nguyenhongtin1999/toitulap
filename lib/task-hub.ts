import {HOME_APP_NAME,homeAppSourceLabel} from './app-names.mjs';
import {laundryFlow,laundryRunStage,LAUNDRY_STAGES} from './laundry-flow.mjs';
import {wardrobeCare} from './wardrobe-domain.mjs';
import {clothingStorage} from './clothing-storage.mjs';
import type {WardrobeCareState} from './wardrobe-types';
import {housingView,housingOutstanding,HOUSING_TOPICS} from './housing-domain.mjs';
import {walletPaymentLabel} from './wallet-ledger.mjs';
import type {LifeValues,LifeGroup} from './life-tools';
import type {PersonalTask} from './task-board';
import type {IncidentTicket} from './incident-types';
import {localDay,shiftDay,validDay} from './task-board';
import {foldText,calculateBill,readAmount} from './everyday-math.mjs';
import {occurrenceOnOrBefore} from './everyday-reminders.mjs';
import {checklistRunIsComplete,checklistPeriod} from './checklists.mjs';
import {incidentTicketEntries} from './incident-tickets';
import {PAPER_TEMPLATES} from '../content/papers-catalog';
import {HOUSE_CLEAN,HOUSE_ORGANIZE,HOUSE_LOOKS,HOUSE_ESSENTIALS} from '../content/house-catalog';
import {HOME_PLANS} from './life-tools';
import {TASK_HUB_APP_IDS} from './task-hub-records.mjs';
import {isRetiredApp,liveAppId} from './retired-apps.mjs';
import {GUIDES} from '../content/guides';
import {readChoreDraft,readProjectDraft} from './guide-plans';
import {PET_SCENARIOS} from '../content/pet-catalog';
import {PET_AWAY_CHECKS} from './pet-care.mjs';
import {portionReview} from './kitchen-domain.mjs';

export type HubStage='doing'|'intention'|'waiting'|'done'|'parked'|'trash';
export type HubFilter='all'|HubStage;
export type HubSort='smart'|'date'|'source';
export type HubSession={filter:HubFilter;app:string;query:string;sort:HubSort;visibleLimit?:number;railOffsets?:Record<string,number>};
export type HubLink={wardrobeLocationId?:string;app:string;view?:string;recordId?:string;kind?:string;incidentId?:string;runId?:string;petId?:string;status?:'need'|'later'};
export type HubEntry={id:string;title:string;detail:string;app:string;stage:HubStage;dueOn:string;link:HubLink;records?:PersonalTask[];done?:number;total?:number;updatedAt:number;waitingFor?:string};
export type HubExtras={checklists:{runs:any[];custom?:any[]}|null;laundry:{receipts:any[]}|null};
export const HUB_APP_NAMES:Record<string,string>={tasks:'Việc riêng',today:'Hôm nay',coach:'Trợ lý',explore:'Khám phá',profile:'Tôi',incident:'Sự cố',money:'Ví',meal:'Ăn uống',clothing:'Mặc gì',transport:'Đi lại',mood:'Tâm trạng',health:'Sức khoẻ',homecare:HOME_APP_NAME,message:'Soạn lời',laundry:'Giặt đồ',documents:'Giấy tờ',calendar:'Lịch',pack:'Soạn đồ',pausebuy:'Cân nhắc mua',roommate:'Ở ghép',shopping:'Mua sắm',notes:'Ghi chú',journal:'Nhật ký',mentalMath:'Tính nhanh',moving:'Chuyển phòng',pets:'Thú cưng',checklist:'Checklist'};
export const HUB_APP_IDS=(TASK_HUB_APP_IDS as string[]).filter(id=>!isRetiredApp(id));
export const HUB_STAGE_NAMES:Record<HubStage,string>={doing:'Đang dở',intention:'Dự định',waiting:'Đang chờ',done:'Đã xong',parked:'Tạm cất',trash:'Đã xoá'};
const list=<T,>(value:T[]|undefined|null):T[]=>Array.isArray(value)?value:[];
const date=(v:unknown)=>typeof v==='string'&&validDay(v)?v:'';
const source=(task:PersonalTask)=>{
 if(task.hub&&HUB_APP_IDS.includes(liveAppId(task.hub.app)))return liveAppId(task.hub.app);
 const name=foldText(task.source||'');
 const aliases:[string,string[]][]=[['laundry',['giat']],['documents',['giay to','ho so']],['shopping',['mua sam']],['meal',['an uong','bua an']],['moving',['chuyen phong','ra rieng']],['homecare',['nha','don']],['money',['vi','tien','hoa don']],['pack',['soan do']],['message',['soan loi','tin nhan']],['health',['suc khoe','di kham']],['incident',['su co']],['pets',['thu cung']],['clothing',['mac gi','trang phuc']],['checklist',['checklist']]];
 return aliases.find(([,words])=>words.some(word=>(' '+name+' ').includes(' '+word+' ')))?.[0]||'tasks';
};
const taskStage=(task:PersonalTask):HubStage=>task.deletedAt?'trash':task.archivedAt?'parked':task.done?'done':task.hub?.stage||(!task.promoted?'intention':'doing');
function reminderDay(r:any,today:string){
 if(!r.active||!date(r.day))return '';
 const current=occurrenceOnOrBefore(r,today);
 if(current&&r.ack<current)return current;
 if(r.repeat==='none')return r.ack<r.day?r.day:'';
 for(let offset=0;offset<=370;offset++){
  const day=new Date(today+'T12:00:00Z');day.setUTCDate(day.getUTCDate()+offset);
  const target=day.toISOString().slice(0,10);
  if(target>=r.day&&target>r.ack&&occurrenceOnOrBefore(r,target)===target)return target;
 }
 return '';
}

/** Read-only projections: the native source remains the owner of its work. */
export function collectTaskHub(input:{items:PersonalTask[];values:Partial<LifeValues>;extras?:HubExtras;tickets?:Record<string,IncidentTicket>;conflicts?:Partial<Record<LifeGroup,unknown>>;at?:number}):HubEntry[]{
 const at=input.at??Date.now(),today=localDay(new Date(at)),values=input.values,blocked=input.conflicts||{},entries:HubEntry[]=[],seen=new Set<string>();
 const add=(entry:HubEntry)=>{if(!entry.title.trim()||seen.has(entry.id))return;seen.add(entry.id);entries.push({...entry,dueOn:date(entry.dueOn)});};
 const native=(app:string,id:string,title:string,detail:string,stage:HubStage,link:Partial<HubLink>={},dueOn='',progress?:{done:number;total:number},updatedAt=0)=>add({id:app+':'+id,title,detail,app,stage,dueOn,link:{app,...link},updatedAt,...progress});
 const tasks=input.items.filter(t=>t.promoted||t.kind==='idea'||!!t.hub),plans=new Map<string,PersonalTask[]>();
 for(const item of tasks){
  if(item.plan){const key=item.plan.id+':'+(item.deletedAt?'trash':item.archivedAt?'parked':'kept');plans.set(key,[...(plans.get(key)||[]),item]);continue;}
  const walletLine=item.wallet?.lineId?values.finance?.lines.find(l=>l.id===item.wallet?.lineId):null,period=item.wallet?values.finance?.budget?.cycles.find(c=>c.id===item.wallet?.cycleId):null;
  const walletDetail=item.wallet?(blocked.finance?'Mở Ví để chọn bản dữ liệu':walletLine?(walletLine.paid?'Đã ghi trả trong Ví':walletPaymentLabel(values.finance,walletLine)):period?'Đối chiếu kỳ '+period.title:'Nguồn trong Ví không còn'):null;
  add({id:'task:'+item.id,title:item.text,detail:walletDetail||item.notes||(source(item)==='homecare'?homeAppSourceLabel(item.source):item.source)||'Một việc bạn đang giữ',app:item.wallet?'money':source(item),stage:taskStage(item),dueOn:item.dueOn||'',records:[item],link:item.wallet?{app:'money',kind:walletLine?'payment':'cycle',recordId:walletLine?.id||item.wallet.cycleId,view:'budget'}:{app:source(item)},updatedAt:item.hub?.updatedAt||item.completedAt||item.archivedAt||0,waitingFor:item.hub?.waitingFor});
 }
 for(const [id,records] of plans){
  records.sort((a,b)=>(a.plan?.step||0)-(b.plan?.step||0));
  const active=records.filter(t=>!t.done&&!t.deletedAt&&!t.archivedAt),first=active[0]||records[0],meta=first.plan!;
  const stage:HubStage=records.every(t=>t.deletedAt)?'trash':records.every(t=>t.archivedAt)?'parked':records.every(t=>t.done)?'done':active.every(t=>taskStage(t)==='waiting')?'waiting':active.every(t=>taskStage(t)==='intention')?'intention':'doing';
  add({id:'plan:'+id,title:meta.name,detail:active.length?'Bước tiếp: '+first.text:meta.outcome,app:source(first),stage,dueOn:active.map(t=>t.dueOn||'').filter(Boolean).sort()[0]||'',link:{app:source(first)},records,done:records.filter(t=>t.done).length,total:records.length,updatedAt:Math.max(...records.map(t=>t.hub?.updatedAt||t.completedAt||0))});
 }
 if(!blocked.shopping){
  const pending=list(values.shopping?.items).filter(i=>!i.bought&&!i.deletedAt);
  if(pending.length)native('shopping','list',pending.length+' món trong danh sách mua',pending.slice(0,3).map(i=>i.title).join(' · '),pending.some(i=>i.need==='now')?'doing':'intention',{},'',undefined,values.shopping?.updatedAt);
 }
 if(!blocked.pantry)for(const meal of list(values.pantry?.meals).filter(m=>m.status==='planned'))native('meal',meal.id,meal.title,({sang:'Bữa sáng',trua:'Bữa trưa',toi:'Bữa tối',phu:'Bữa phụ'} as Record<string,string>)[meal.slot||'']||'Bữa bạn đã chọn',meal.day>today?'intention':'doing',{kind:'meal',recordId:meal.id,view:'plan'},meal.day,undefined,values.pantry?.updatedAt);
 if(!blocked.pantry)for(const portion of values.pantry?.kitchen?.portions||[])if(portion.followUp){const review=portionReview(portion,values.pantry?.kitchen?.batches.find(b=>b.id===portion.batchId),at);native('meal','portion:'+portion.id,portion.title,review.label,portion.remaining?'doing':'done',{kind:'portion',recordId:portion.id,view:'plan'},'',undefined,portion.updatedAt);}
 if(!blocked.finance){
  const f=values.finance;
  for(const line of list(f?.lines).filter(l=>(l.kind==='expense'||l.kind==='reserve'&&!!l.budget&&l.budget.cycleId===f?.budget?.activeId)&&!l.paid))native('money',line.id,line.title,walletPaymentLabel(f,line),line.day>today?'intention':'doing',{kind:'payment',recordId:line.id,view:'cash'},line.day,undefined,f?.updatedAt);
  if(f?.compare.title.trim())native('pausebuy','compare',f.compare.title,'Món bạn đang cân nhắc trước khi mua','intention',{},'',undefined,f.updatedAt);
  if(f?.bill.lines.length){
   const bill=calculateBill(f.bill),missingPaid=f.bill.paid.some(v=>readAmount(v)===null);
   if(bill.error||missingPaid||bill.balance?.some((n:number)=>n!==0))native('money','bill','Bảng chia hoá đơn đang giữ',bill.error?'Cần bổ sung: '+bill.error:missingPaid?'Chưa ghi đủ phần đã trả của từng người':'Phần đã trả chưa khớp phần chia · mở bảng để đối chiếu',bill.error?'doing':'waiting',{view:'bill'},'',undefined,f.updatedAt);
  }
 }
 if(!blocked.packing&&values.packing){
  const p=values.packing,active=p.items.filter(i=>i.active),pending=active.filter(i=>!['PACKED','AVAILABLE_THERE','NOT_TAKING'].includes(i.state));
  if(p.updatedAt>0&&active.length&&!p.ready)native('pack','current',p.title||'Danh sách soạn đồ',pending.length?pending.slice(0,2).map(i=>i.title).join(' · '):'Các món đã chốt; mở lại để xác nhận sẵn sàng',pending.length&&pending.every(i=>i.state==='WAITING')?'waiting':'doing',{kind:'packing',recordId:pending[0]?.id},'',{done:active.length-pending.length,total:active.length},p.updatedAt);
 }
 if(!blocked.writing&&values.writing&&(values.writing.draft.trim()||values.writing.subject.trim()))native('message','draft',values.writing.subject.trim()||'Bản nháp tin nhắn','Bản nháp còn lưu · chưa xác nhận đã gửi','doing',{},'',undefined,values.writing.updatedAt);
 if(!blocked.guides&&values.guides){
  const g=values.guides;
  for(const guide of GUIDES){
   const checked=g.checks[guide.id]||[],note=g.notes[guide.id]||'',linked=tasks.some(t=>!t.deletedAt&&!t.archivedAt&&foldText(t.source||'')===foldText(guide.title));
   let title=guide.title,detail='Các bước bạn đang thử trong cẩm nang',total=guide.steps.length,done=guide.steps.filter((_,i)=>checked.includes(String(i))).length,started=done>0;
   if(guide.variant==='project'){const draft=readProjectDraft(note);if(draft.goal.trim()){title=draft.goal;total=draft.days.filter(s=>s.trim()).length;done=draft.days.filter((s,i)=>s.trim()&&checked.includes('day:'+i)).length;started=!linked;detail='Dự án bạn đang giữ trong cẩm nang';}}
   else if(guide.variant==='chores'){const rows=readChoreDraft(note).rows.filter(r=>r.result.trim());if(rows.length){started=!linked;total=rows.length;done=0;detail=rows.map(r=>r.result).slice(0,2).join(' · ');}}
   else if(guide.target==='tasks'&&note.trim()){started=!linked;total=0;done=0;detail=note.split('\n').filter(s=>s.trim()).slice(0,2).join(' · ');}
   else if(guide.target==='list'&&note.trim()){const lines=note.split('\n').filter(s=>s.trim()).slice(0,guide.variant==='recurring'?5:30);const key=(line:string)=>{let hash=2166136261;for(const char of line.trim())hash=Math.imul(hash^char.codePointAt(0)!,16777619);return 'item:'+(hash>>>0).toString(36)+':'+line.trim().length;};total=lines.length;done=lines.filter(s=>checked.includes(key(s))).length;started=true;detail='Danh sách bạn đang kiểm tra trong cẩm nang';}
   if(started&&(!total||done<total))native(guide.variant==='chores'?'roommate':'explore',guide.id,title,detail,done?'doing':'intention',{app:'explore',kind:'guide',recordId:guide.id},'',total?{done,total}:undefined,g.updatedAt);
  }
 }
 if(!blocked.home&&values.home){
  const h=values.home,os=h.os,plans=[...HOUSE_CLEAN,...HOUSE_ORGANIZE,...HOUSE_LOOKS];
  for(const run of h.cleaning?.runs||[])if(run.showInTasks&&run.stage!=='done')native('homecare','clean-run:'+run.id,run.region,'Lượt dọn'+(run.workTime?' · '+run.workTime:'')+' · '+run.steps[run.step].title,run.timer&&!run.timer.confirmed&&run.timer.deadline>at?'waiting':run.workDay&&run.workDay>today?'intention':'doing',{kind:'clean-run',recordId:run.id,view:'clean'},run.workDay,{done:run.checks.length,total:run.steps.length},run.updatedAt);
  if(os&&(os.project.name.trim()||os.project.note.trim()||os.project.budget.trim()||os.project.items.length))native('homecare','project',os.project.name.trim()||'Dự tính cho góc sống',os.project.note||os.project.items.slice(0,2).map(i=>i.name).join(' · ')||'Dự tính cho không gian sống',os.project.items.some(i=>!i.owned)?'doing':'intention',{kind:'project',view:'objects'},'',os.project.items.length?{done:os.project.items.filter(i=>i.owned).length,total:os.project.items.length}:undefined,h.updatedAt);
  const essentials=HOUSE_ESSENTIALS.filter(item=>os?.essentials[item.id]==='need'||os?.essentials[item.id]==='later');
  if(essentials.length){const needed=essentials.some(i=>os?.essentials[i.id]==='need');native('homecare','essentials',essentials.length+' đồ thiết yếu cần chuẩn bị',essentials.slice(0,3).map(i=>i.name).join(' · '),needed?'doing':'intention',{kind:'essentials',view:'essentials',status:needed?'need':'later'},'',undefined,h.updatedAt);}
  for(const [key,checked] of Object.entries(os?.checks||{})){const plan=plans.find(p=>p.id===key),done=plan?.steps.filter(s=>checked.includes(s)).length||0;if(plan&&done>0&&done<plan.steps.length)native('homecare','plan:'+key,plan.title,'Tiếp tục các bước bạn đang làm','doing',{kind:'plan',recordId:key,view:key.startsWith('clean-')?'clean':key.startsWith('organize-')?'organize':'decor'},'',{done,total:plan.steps.length},h.updatedAt);}
  for(const [key,session] of Object.entries(h.sessions)){const plan=HOME_PLANS.find(p=>p.id===key);if(plan&&session.checks.length&&!session.done)native('homecare','zone:'+key,plan.title,'Góc '+plan.label.toLowerCase()+' bạn đang dọn','doing',{kind:'zone',recordId:key,view:'chores'},'',{done:plan.steps.filter(s=>session.checks.includes(s)).length,total:plan.steps.length},h.updatedAt);}
 }
 if(!blocked.moving&&values.moving){
  for(const r of housingView(values.moving).records){if(!r.follow||!['visit','question','observation','session'].includes(r.kind))continue;const room=values.moving.rooms.find(x=>x.id===r.roomId);const title=r.kind==='question'?r.title:r.kind==='visit'?'Đi xem '+(room?.name||'phòng đã xóa'):r.kind==='session'?'Đối chiếu '+(r.sessionKind==='moveIn'?'nhận':'trả')+' phòng':HOUSING_TOPICS[r.topic];const done=r.kind==='question'&&r.status==='answered',waiting=r.kind==='question'&&r.status==='differentViews'||r.reply==='sent'||r.reply==='differentViews';native('moving','housing:'+r.id,title,room?.name||'Nguồn phòng không còn',done?'done':waiting?'waiting':'intention',{view:r.kind==='session'?'handover':'rooms',kind:'housing-'+r.kind,recordId:r.id},['visit','question'].includes(r.kind)?r.day||'':'',undefined,r.updatedAt);}
  const m=values.moving,started=!!(m.day||m.selected||m.costs.length||m.handover.some(i=>i.done||i.note.trim()));
  if(started){const remaining=m.handover.filter(i=>!i.done),unsettled=m.costs.filter(i=>housingOutstanding(i).remaining!==0);if(remaining.length||unsettled.length)native('moving','plan',m.title||'Kế hoạch chuyển phòng',remaining.length?remaining[0].title:unsettled.length+' khoản cần đối chiếu',!remaining.length?'waiting':m.day>today?'intention':'doing',{view:remaining.length?'handover':'plan'},m.day,{done:m.handover.filter(i=>i.done).length,total:m.handover.length},m.updatedAt);}
  else if(m.rooms.length)native('moving','rooms','Cân nhắc '+m.rooms.length+' chỗ ở','Các phòng bạn đang đối chiếu','intention',{view:'rooms',recordId:m.selected||m.rooms[0].id,kind:'room'},'',undefined,m.updatedAt);
 }
 if(!blocked.papers&&values.papers){
  const p=values.papers;
  for(const item of p.items.filter(i=>!i.archived&&i.state!=='have'))native('documents','paper:'+item.id,item.title,item.state==='lost'?'Bạn ghi bị mất · mở hướng xử lý':'Giấy tờ bạn cần chuẩn bị','doing',{kind:'paper',recordId:item.id,view:'vault'},'',undefined,p.updatedAt);
  for(const [id,record] of Object.entries(p.dossiers)){if(!record.saved)continue;const template=PAPER_TEMPLATES.find(t=>t.id===id);if(!template)continue;const stage=record.tracking?.stage;native('documents','dossier:'+id,template.title,({preparing:'Đang chuẩn bị hồ sơ',submitted:'Đã nộp · chờ kết quả',supplement:'Cần bổ sung hồ sơ',received:'Bạn đã ghi nhận kết quả'} as Record<string,string>)[stage||'preparing'],stage==='received'?'done':stage==='submitted'?'waiting':'doing',{kind:'dossier',recordId:id,view:'dossiers'},date(record.tracking?.followUp),undefined,p.updatedAt);}
 }
 if(!blocked.moving&&values.moving)for(const box of values.moving.boxes||[])if(box.state!=='arrived')native('moving','box:'+box.id,box.name,box.destination||'Ghi nơi sẽ đặt hộp','doing',{view:'plan',kind:'wardrobe-box',recordId:box.id,wardrobeLocationId:box.sourceLocationId},'',undefined,box.updatedAt);
 if(!blocked.clothing&&values.clothing){
  for(const r of laundryFlow(values.clothing).runs.filter((r:any)=>r.follow&&!['completed','cancelled'].includes(r.stage))){const stage=laundryRunStage(r,at);native('laundry','run:'+r.id,r.name,LAUNDRY_STAGES[stage as keyof typeof LAUNDRY_STAGES],'doing',{kind:'laundry-run',recordId:r.id},'',{done:r.items.filter((i:any)=>i.completion==='handled').length,total:r.items.length},r.updatedAt);}
  const c=values.clothing,pending=Object.values(c.wardrobe).filter(state=>state==='laundry');
  if(pending.length)native('clothing','laundry',pending.length+' món đồ chờ chăm','Từ trạng thái bạn ghi trong tủ đồ','doing',{view:'care'},'',undefined,c.updatedAt);
  for(const r of clothingStorage(c).runs.filter((r:any)=>r.status==='active'))native('clothing','organize:'+r.id,'Sắp lại · '+r.locationName,'Tiếp tục bước '+(r.step+1)+'/3','doing',{view:'capsule',kind:'wardrobe-organize',recordId:r.id},'',{done:r.step,total:3},r.updatedAt);
  for(const r of (wardrobeCare(c) as WardrobeCareState).sessions.filter(r=>r.follow&&r.state==='active'))native('clothing','care:'+r.id,'Phiên chăm đồ đang theo dõi','Tiếp tục bước '+(r.step+1)+'/4','doing',{view:'care',kind:'wardrobe-care',recordId:r.id},'',{done:r.step,total:4},r.updatedAt);
  if(c.mixEntered&&(c.name.trim()||c.planDay||c.note.trim()))native('clothing','outfit',c.name.trim()||'Bản phối đang chuẩn bị',c.note.trim()||'Bản phối bạn đang chuẩn bị','intention',{view:'mix'},c.planDay,undefined,c.updatedAt);
 }
 if(!blocked.pets&&values.pets){
  const p=values.pets,active=p.pets.filter(pet=>!pet.identity?.hidden&&pet.identity?.status!=='memorial'),ids=new Set(active.map(pet=>pet.id));
  for(const m of p.milestones.filter(m=>ids.has(m.petId)&&!m.done))native('pets','milestone:'+m.id,m.title,active.find(pet=>pet.id===m.petId)!.name+' · '+(m.time||'mốc bạn đã ghi'),m.day>today?'intention':'doing',{petId:m.petId,view:'milestones'},m.day,undefined,p.updatedAt);
  for(const pet of active){const supplies=p.supplies.filter(s=>s.petId===pet.id&&s.needed),daily=p.days.find(d=>d.petId===pet.id&&d.day===today);if(supplies.length)native('pets','supply:'+pet.id,'Đồ cần chuẩn bị cho '+pet.name,supplies.slice(0,3).map(s=>s.title).join(' · '),'intention',{petId:pet.id,view:'supplies'},'',undefined,p.updatedAt);if(daily?.items.some(i=>!i.done))native('pets','day:'+pet.id,'Nhịp chăm '+pet.name,daily.items.find(i=>!i.done)!.title,'doing',{petId:pet.id},today,{done:daily.items.filter(i=>i.done).length,total:daily.items.length},p.updatedAt);}
  for(const away of p.away.filter(a=>ids.has(a.petId)&&(a.until||a.from||a.title||a.carer||a.note)&&(!a.until||a.until>=today))){const done=PET_AWAY_CHECKS.filter(s=>away.checks.includes(s.id)).length;if(done<PET_AWAY_CHECKS.length)native('pets','away:'+away.petId,away.title||'Chuẩn bị đi vắng · '+active.find(pet=>pet.id===away.petId)!.name,'Phiếu dặn và các bước bàn giao bạn đang chuẩn bị','intention',{petId:away.petId,view:'away'},away.from,{done,total:PET_AWAY_CHECKS.length},p.updatedAt);}
  for(const plan of p.extras?.plans||[]){const scenario=PET_SCENARIOS.find(s=>s.id===plan.scenario);if(!scenario||!ids.has(plan.petId))continue;const done=scenario.steps.filter(s=>plan.checks.includes(s.id)).length;if(done&&done<scenario.steps.length)native('pets','plan:'+plan.petId+':'+plan.scenario,scenario.title,active.find(pet=>pet.id===plan.petId)!.name+' · bước chăm đang theo dõi','doing',{petId:plan.petId,view:'guide'},'',{done,total:scenario.steps.length},p.updatedAt);}
 }
 if(!blocked.diary&&values.diary){
  const d=values.diary;
  for(const r of d.reminders){const due=reminderDay(r,today);if(due)native('calendar',r.id,r.title,r.time+' · mốc bạn đã đặt, không phải xác nhận hoàn thành',due>today?'intention':'doing',{kind:'reminder',recordId:r.id},due,undefined,d.updatedAt);}
  for(const project of d.dayPlan?.projects||[])if(!['stopped','achieved'].includes(project.status)&&!project.taskIds.some(id=>tasks.some(t=>t.id===id&&!t.deletedAt&&!t.archivedAt)))native('today','project:'+project.id,project.title,project.outcome,project.status==='paused'?'waiting':'intention',{},project.dueOn,undefined,project.updatedAt);
 }
 for(const run of input.extras?.checklists?.runs||[]){
  if(run.archived||checklistRunIsComplete(run))continue;
  // Checklist lặp lại mở lượt mới mỗi kỳ. Lượt tích dở của kỳ đã qua ở lại Lịch sử Checklist, không thành việc quá hạn.
  // Chỉ giữ mục bạn tự ghi "Cần xử lý" hoặc "Đang chờ" mà chưa có kết quả lưu ở công cụ khác.
  const ended=run.period!==checklistPeriod(run.cadence,at),pending=run.items.filter((i:any)=>['needs_action','waiting'].includes(i.state)&&!i.outcome);
  if(ended&&!pending.length)continue;
  const waiting=run.items.filter((i:any)=>i.state==='waiting'),done=run.items.filter((i:any)=>checklistRunIsComplete({...run,items:[i]}));
  const periodDay=run.period.startsWith('d:')?run.period.slice(2):run.period.startsWith('w:')?shiftDay(run.period.slice(2),6):run.period.startsWith('m:')?new Date(Date.UTC(Number(run.period.slice(2,6)),Number(run.period.slice(7,9)),0,12)).toISOString().slice(0,10):'';
  native('checklist',run.id,run.title,waiting.length?waiting.length+' mục đang chờ':ended?pending.length+' mục cần xử lý từ lượt trước':'Tiếp tục lượt kiểm tra bạn đã mở',waiting.length>0&&waiting.length===run.items.length-done.length?'waiting':'doing',{recordId:run.templateId,runId:run.id},ended?'':periodDay,{done:done.length,total:run.items.length},run.updatedAt);
 }
 for(const receipt of input.extras?.laundry?.receipts||[])native('laundry','receipt:'+receipt.id,receipt.shop?'Nhận đồ ở '+receipt.shop:'Phiếu gửi giặt đang giữ',receipt.status==='done'?'Bạn đã đối chiếu số món và tình trạng':receipt.items.reduce((n:number,i:any)=>n+i.count,0)+' món đã gửi · mở phiếu để đối chiếu',receipt.status==='done'?'done':'waiting',{view:'receipts',recordId:receipt.id},receipt.pickupDate,undefined,Date.parse(receipt.createdAt)||0);
 for(const row of incidentTicketEntries(Object.keys(input.tickets||{}),input.tickets||{})){
  const follow=row.followup;if(row.ticket.safe&&!follow)continue;
  native('incident',row.incident.id,follow?.task||row.incident.title,follow?.contact?'Đang theo dõi với '+follow.contact:row.ticket.checkpoint||'Phiếu bạn đang xử lý',follow?.status==='reviewed'?'done':follow?.status==='waiting'?'waiting':'doing',{incidentId:row.incident.id},'',{done:row.done,total:row.incident.steps.length});
 }
 return entries;
}
export function hubDateLabel(day:string,today:string){if(!day)return 'Chưa đặt ngày';if(day===today)return 'Hôm nay';const tomorrow=new Date(today+'T12:00:00Z');tomorrow.setUTCDate(tomorrow.getUTCDate()+1);if(day===tomorrow.toISOString().slice(0,10))return 'Ngày mai';return(day<today?'Mốc đã qua · ':'')+day.slice(8)+'/'+day.slice(5,7);}
export function hubCounts(entries:HubEntry[]){return Object.fromEntries((['doing','intention','waiting','done','parked','trash'] as HubStage[]).map(stage=>[stage,entries.filter(e=>e.stage===stage).length])) as Record<HubStage,number>;}
const matchesHubContext=(entry:HubEntry,app:string,query:string)=>(app==='all'||entry.app===app)&&(!query||foldText([entry.title,entry.detail,entry.waitingFor,HUB_APP_NAMES[entry.app],...(entry.records||[]).flatMap(r=>[r.text,r.notes,r.hub?.waitingFor])].join(' ')).includes(query));
/** State chips count the same source/query context as the list, across every stage. */
export function hubFilterCounts(entries:HubEntry[],options:Pick<HubSession,'app'|'query'>):Record<HubFilter,number>{
 const query=foldText(options.query.trim()),counts=hubCounts(entries.filter(entry=>matchesHubContext(entry,options.app,query)));
 return {...counts,all:counts.doing+counts.intention+counts.waiting};
}
export function selectHubEntries(entries:HubEntry[],options:{filter:HubFilter;app:string;query:string;sort:HubSort;today:string}){
 const query=foldText(options.query.trim());
 const urgency=(e:HubEntry)=>e.dueOn?(e.dueOn<=options.today?0:1):2;
 return entries.filter(e=>(options.filter==='all'?!['done','parked','trash'].includes(e.stage):e.stage===options.filter)&&matchesHubContext(e,options.app,query)).sort((a,b)=>options.sort==='source'?HUB_APP_NAMES[a.app].localeCompare(HUB_APP_NAMES[b.app],'vi')||a.title.localeCompare(b.title,'vi'):options.sort==='date'?(a.dueOn||'9999').localeCompare(b.dueOn||'9999')||a.id.localeCompare(b.id):urgency(a)-urgency(b)||(a.dueOn||'9999').localeCompare(b.dueOn||'9999')||(['doing','waiting','intention'].indexOf(a.stage)-['doing','waiting','intention'].indexOf(b.stage))||b.updatedAt-a.updatedAt||a.id.localeCompare(b.id));
}

/** Read-only suggestions from retained work; a waiting item is only a review at its recorded date. */
export function recommendHubEntries(entries:HubEntry[],today:string):{entry:HubEntry;reason:string}[]{
 const tomorrow=shiftDay(today,1),week=shiftDay(today,7);
 const candidates=entries.flatMap(entry=>{
  if(!['doing','intention','waiting'].includes(entry.stage))return [];
  let priority:number,reason:string;
  if(entry.dueOn&&entry.dueOn<=today){priority=0;reason=entry.stage==='waiting'?(entry.dueOn===today?'Mốc xem lại hôm nay':'Xem lại mốc đã qua'):(entry.dueOn===today?'Có mốc hôm nay':'Có mốc đã qua');}
  else if(entry.stage==='waiting')return [];
  else if(entry.dueOn===tomorrow){priority=1;reason='Chuẩn bị cho ngày mai';}
  else if(entry.stage==='doing'){priority=2;reason='Tiếp tục việc đang dở';}
  else if(entry.dueOn&&entry.dueOn<=week){priority=3;reason='Chuẩn bị mốc '+hubDateLabel(entry.dueOn,today);}
  else if(!entry.dueOn){priority=4;reason='Thử bắt đầu một dự định';}
  else return [];
  return [{entry,reason,priority}];
 });
 candidates.sort((a,b)=>a.priority-b.priority||(a.entry.dueOn||'9999').localeCompare(b.entry.dueOn||'9999')||(['doing','intention','waiting'].indexOf(a.entry.stage)-['doing','intention','waiting'].indexOf(b.entry.stage))||b.entry.updatedAt-a.entry.updatedAt||a.entry.id.localeCompare(b.entry.id));
 const seen=new Set<string>();
 return candidates.filter(({entry})=>{if(seen.has(entry.id))return false;seen.add(entry.id);return true;}).slice(0,5).map(({entry,reason})=>({entry,reason}));
}


const ACTIVE_STAGES:HubStage[]=['doing','intention','waiting'];
const dayGap=(from:string,to:string)=>Math.round((Date.parse(to+'T12:00:00Z')-Date.parse(from+'T12:00:00Z'))/86_400_000);
export type HubDue={tone:'overdue'|'today';label:string;days:number};
/** Mốc đã qua hoặc đúng hôm nay của một việc còn giữ. Việc đang chờ dùng chữ "mốc xem lại" thay cho "hạn". */
export function hubDue(entry:{dueOn:string;stage:HubStage},today:string):HubDue|null{
 if(!validDay(entry.dueOn)||!ACTIVE_STAGES.includes(entry.stage))return null;
 const waiting=entry.stage==='waiting';
 if(entry.dueOn===today)return {tone:'today',label:waiting?'Xem lại hôm nay':'Hôm nay',days:0};
 if(entry.dueOn>today)return null;
 const days=dayGap(entry.dueOn,today);
 return {tone:'overdue',label:(waiting?'Quá mốc ':'Quá hạn ')+days+' ngày',days};
}
/** Việc quá hạn trước (lâu nhất trước), rồi việc đến hạn hôm nay; giữ thứ tự sẵn có khi cùng ngày. */
export function hubDueEntries(entries:HubEntry[],today:string):HubEntry[]{
 return entries.map((entry,index)=>({entry,index,due:hubDue(entry,today)})).filter(row=>row.due).sort((a,b)=>a.entry.dueOn.localeCompare(b.entry.dueOn)||a.index-b.index).map(row=>row.entry);
}
export function hubDueCounts(entries:HubEntry[],today:string){
 let overdue=0,dueToday=0;
 for(const entry of entries){const due=hubDue(entry,today);if(due?.tone==='overdue')overdue++;else if(due?.tone==='today')dueToday++;}
 return {overdue,today:dueToday};
}
/** Việc tự ghi một bước, còn mở: được đánh dấu xong ngay trên thẻ. */
export const hubQuickRecord=(entry:HubEntry)=>entry.records?.length===1&&ACTIVE_STAGES.includes(entry.stage)&&!entry.records[0].done&&!entry.records[0].archivedAt&&!entry.records[0].deletedAt?entry.records[0]:null;
/** Bản ghi mà nút "Bắt đầu" sẽ chạy: chính việc đó, hoặc bước còn mở đầu tiên của kế hoạch. Việc đang chờ thì chưa có gì để làm. */
export const hubFocusRecord=(entry:HubEntry)=>entry.stage!=='doing'&&entry.stage!=='intention'?null:entry.records?.find(record=>!record.done&&!record.archivedAt&&!record.deletedAt&&record.hub?.stage!=='waiting')||null;
/** Ngày gợi nhanh khi đặt hạn: hôm nay, ngày mai, thứ Bảy gần nhất (đang cuối tuần thì sang thứ Bảy tuần sau). */
export function hubQuickDays(today:string):{id:'today'|'tomorrow'|'weekend';label:string;day:string}[]{
 const weekday=new Date(today+'T12:00:00Z').getUTCDay(),weekend=weekday===6||weekday===0;
 const toSaturday=weekday===6?7:weekday===0?6:6-weekday;
 return [{id:'today',label:'Hôm nay',day:today},{id:'tomorrow',label:'Ngày mai',day:shiftDay(today,1)},{id:'weekend',label:weekend?'Cuối tuần sau':'Cuối tuần',day:shiftDay(today,toSaturday)}];
}
