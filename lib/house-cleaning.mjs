import {validTaskDate} from './task-records.mjs';
import {CLEANING_ISSUES,CLEANING_POINTS,defaultCleaningGuide,validCleaningGuide,validPointCare,validCleaningInputDraft} from './house-cleaning-guidance.mjs';

// Each saved run keeps its own step identities and labels. Earlier Home
// checklists remain separate; opening this feature never creates a run.
export const CLEANING_STEPS=[
 {id:'scope',title:'Chọn một vùng nhỏ'},
 {id:'surface',title:'Kiểm tra bề mặt và cách chăm'},
 {id:'collect',title:'Gom phần bẩn rời trước'},
 {id:'wipe',title:'Lau theo cách phù hợp'},
 {id:'after',title:'Làm bước sau theo hướng dẫn'},
 {id:'review',title:'Xem lại và cất đồ'}
];
const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const identifier=x=>typeof x==='string'&&/^[a-zA-Z0-9:_-]{1,120}$/.test(x);
const text=(x,n)=>typeof x==='string'&&x.length<=n;
const time=x=>Number.isSafeInteger(x)&&x>=0&&x<=8640000000000000;
const clock=x=>typeof x==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(x);
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(x);
const err=(ok,message)=>{if(!ok)throw new Error(message);};
const clone=x=>JSON.parse(JSON.stringify(x));
const materials=['unknown','tile','wood','other'],methods=['unknown','dry','label'];
const validPointMap=v=>obj(v)&&Object.keys(v).length<=7&&Object.entries(v).every(([id,c])=>CLEANING_POINTS.some(p=>p.id===id)&&validPointCare(c));
const validHistory=h=>obj(h)&&identifier(h.id)&&time(h.at)&&text(h.reason,80)&&text(h.region,80)&&materials.includes(h.material)&&methods.includes(h.method)&&typeof h.careConfirmed==='boolean'&&Number.isInteger(h.step)&&h.step>=0&&h.step<6&&Array.isArray(h.steps)&&h.steps.length===6&&h.steps.every((s,i)=>obj(s)&&s.id===CLEANING_STEPS[i].id&&text(s.title,120))&&Array.isArray(h.checks)&&h.checks.length<=6&&h.checks.every((s,i)=>s===CLEANING_STEPS[i].id)&&text(h.note,600)&&(h.labelSnapshot===null||validCleaningProfile(h.labelSnapshot))&&(h.timer===null||obj(h.timer)&&time(h.timer.deadline)&&Number.isInteger(h.timer.minutes)&&h.timer.minutes>=1&&h.timer.minutes<=720&&['label','dry'].includes(h.timer.purpose)&&typeof h.timer.confirmed==='boolean')&&(h.guide===undefined||validCleaningGuide(h.guide))&&(h.pointCare===undefined||validPointMap(h.pointCare));
const remember=(run,cmd,reason)=>{
 if(!run.checks.length&&!run.timer&&!run.labelSnapshot&&!run.note&&!run.guide&&!run.pointCare)return;
 const history=run.history||[];err(history.length<8,'Lịch sử lượt này đã đủ 8 lần thay đổi. Xuất bản sao rồi chủ động xóa lịch sử nếu muốn tiếp tục đổi; không tự xóa ghi nhận cũ.');
 history.push({id:cmd.operationId,at:cmd.at,reason,region:run.region,material:run.material,method:run.method,careConfirmed:run.careConfirmed,step:run.step,steps:clone(run.steps),checks:[...run.checks],note:run.note||'',labelSnapshot:run.labelSnapshot?clone(run.labelSnapshot):null,timer:run.timer?clone(run.timer):null,...(run.guide?{guide:clone(run.guide)}:{}),...(run.pointCare?{pointCare:clone(run.pointCare)}:{})});run.history=history;
};
export function validCleaningProfile(p){
 if(!obj(p)||!identifier(p.id)||!text(p.name,100)||!p.name.trim()||!text(p.bottle,60)||!p.bottle.trim()||!text(p.purpose,100)||!p.purpose.trim()||!text(p.notes,500)||!time(p.updatedAt)||!['ready','concentrate'].includes(p.kind)||!['ml','cap'].includes(p.unit)||!text(p.product,20)||!text(p.capMl,20)||!['','water','final'].includes(p.basis)||!text(p.base,20)||!['ml','l'].includes(p.baseUnit))return false;
 if(p.kind==='ready')return p.unit==='ml'&&!p.product&&!p.capMl&&!p.basis&&!p.base&&p.baseUnit==='ml';
 return calculateLabelDilution({...p,target:'1',targetUnit:'ml',confirmed:true}).ok;
}
const validCloths=v=>v===null||obj(v)&&[v.clean,v.used].every(x=>x===null||Number.isInteger(x)&&x>=0&&x<=999)&&(v.clean!==null||v.used!==null)&&time(v.updatedAt);
const clearCare=(run,detach=false)=>{run.method='unknown';run.careConfirmed=false;run.checks=run.checks.slice(0,1);run.step=Math.min(1,run.checks.length);if(run.guide){run.guide.reviewed=false;run.guide.checks=[];};run.timer=null;run.stage='doing';if(detach)run.labelSnapshot=null;};
export const emptyCleaning=()=>({version:1,revision:0,runs:[],operations:[]});
export function validCleaning(value){
 if(!obj(value)||value.version!==1||!Number.isSafeInteger(value.revision)||value.revision<0||!Array.isArray(value.runs)||value.runs.length>12||new Set(value.runs.map(r=>r?.id)).size!==value.runs.length||!Array.isArray(value.operations)||value.operations.length>64||new Set(value.operations).size!==value.operations.length||!value.operations.every(identifier))return false;
 if(value.profiles!==undefined&&(!Array.isArray(value.profiles)||value.profiles.length>8||new Set(value.profiles.map(p=>p?.id)).size!==value.profiles.length||!value.profiles.every(validCleaningProfile)))return false;
 if(value.cloths!==undefined&&!validCloths(value.cloths))return false;
 if(value.inputDraft!==undefined&&value.inputDraft!==null&&!validCleaningInputDraft(value.inputDraft))return false;
 if(new TextEncoder().encode(JSON.stringify(value)).length>32768)return false;
 return value.runs.every(r=>obj(r)&&(r.guide===undefined||validCleaningGuide(r.guide))&&(r.pointCare===undefined||validPointMap(r.pointCare))&&(r.note===undefined||text(r.note,600))&&(r.history===undefined||Array.isArray(r.history)&&r.history.length<=8&&new Set(r.history.map(h=>h.id)).size===r.history.length&&r.history.every(validHistory))&&identifier(r.id)&&identifier(r.planId)&&r.planVersion===1&&['table','floor'].includes(r.kind)&&text(r.region,80)&&!!r.region.trim()&&['unknown','tile','wood','other'].includes(r.material)&&['unknown','dry','label'].includes(r.method)&&typeof r.careConfirmed==='boolean'&&Array.isArray(r.steps)&&r.steps.length===CLEANING_STEPS.length&&r.steps.every((s,i)=>obj(s)&&s.id===CLEANING_STEPS[i].id&&text(s.title,120)&&!!s.title.trim())&&Array.isArray(r.checks)&&r.checks.length<=r.steps.length&&new Set(r.checks).size===r.checks.length&&r.checks.every((id,i)=>id===r.steps[i].id)&&Number.isInteger(r.step)&&r.step>=0&&r.step<r.steps.length&&r.step<=r.checks.length&&['doing','waiting','done'].includes(r.stage)&&['ready','changed','none'].includes(r.towel)&&(r.points===undefined||Array.isArray(r.points)&&r.points.length<=7&&new Set(r.points).size===r.points.length&&r.points.every(p=>['door','fridge','tap','rail','remote','phone','switch'].includes(p)))&&typeof r.showInTasks==='boolean'&&(r.workDay===''||validTaskDate(r.workDay))&&Number.isSafeInteger(r.revision)&&r.revision>=0&&time(r.createdAt)&&time(r.updatedAt)&&(r.completedAt===null||time(r.completedAt))&&(r.stage==='done'?(r.checks.length===r.steps.length&&r.completedAt!==null):r.completedAt===null)&&
  (r.timer===null||obj(r.timer)&&['label','dry'].includes(r.timer.purpose)&&Number.isInteger(r.timer.minutes)&&r.timer.minutes>=1&&r.timer.minutes<=720&&time(r.timer.deadline)&&typeof r.timer.confirmed==='boolean')&&(r.stage!=='waiting'||r.timer!==null&&!r.timer.confirmed)&&
  (r.labelSnapshot===undefined||r.labelSnapshot===null||validCleaningProfile(r.labelSnapshot))&&(r.workTime===undefined||r.workTime===''||!!r.workDay&&clock(r.workTime))&&(r.reminderId===undefined||r.reminderId===''||uuid(r.reminderId)));
}
export function cleaningStatus(run,now=Date.now()){
 if(run.stage==='done')return 'done';
 if(run.timer&&!run.timer.confirmed)return now>=run.timer.deadline?'review':'waiting';
 return 'doing';
}
export function cleaningStepText(run){return run.steps[Math.min(run.step,run.steps.length-1)]?.title||'Xem lại lượt dọn';}
export function applyCleaningCommand(current,cmd){
 const state=current||emptyCleaning();err(validCleaning(state),'Bản lượt dọn chưa hợp lệ. Bản đang lưu được giữ nguyên.');
 err(obj(cmd)&&identifier(cmd.operationId)&&time(cmd.at),'Thao tác chưa hợp lệ.');
 if(state.operations.includes(cmd.operationId))return state;
 err(cmd.expectedRevision===state.revision,'Lượt dọn đã thay đổi ở nơi khác. Giữ bản đang nhập và tải lại trước khi tiếp tục.');
 const next=clone(state);let run=next.runs.find(r=>r.id===cmd.runId);
 if(cmd.type==='draft-set'){
  err(validCleaningInputDraft(cmd.draft),'Bản đang nhập quá dài hoặc chưa đúng định dạng; nội dung trên màn hình được giữ để xuất.');
  const original=next.runs.find(r=>r.id===cmd.draft.runId);err(!cmd.draft.runId||original&&original.revision===cmd.draft.runRevision,'Lượt gốc đã thay đổi. Giữ bản nhập và mở lại trước khi lưu.');
  const sig=d=>JSON.stringify(d?{...d,updatedAt:0}:null);if(sig(next.inputDraft)===sig(cmd.draft))return state;next.inputDraft=clone(cmd.draft);
 }else if(cmd.type==='draft-clear'){next.inputDraft=null;
 }else if(cmd.type==='profile-save'){
  const p=cmd.profile||{},profile={id:p.id,kind:p.kind,name:p.name,bottle:p.bottle,purpose:p.purpose,notes:p.notes,unit:p.unit,product:p.product,capMl:p.capMl,basis:p.basis,base:p.base,baseUnit:p.baseUnit,updatedAt:cmd.at};err(validCleaningProfile(profile)&&cmd.confirmed===true,'Kiểm tra đúng chai, mục đích, cơ sở pha và thông tin trên nhãn trước khi lưu.');
  const profiles=next.profiles||[],previous=profiles.find(p=>p.id===profile.id);err(previous||profiles.length<8,'Đã đủ 8 hồ sơ nhãn. Xem lại hồ sơ hiện có trước khi thêm.');
  const comparable=p=>JSON.stringify({...p,updatedAt:0});
  if(previous&&comparable(previous)!==comparable(profile))for(const item of next.runs){if(item.stage!=='done'&&item.labelSnapshot?.id===profile.id){remember(item,cmd,'Đổi hồ sơ nhãn');clearCare(item,true);item.revision++;item.updatedAt=cmd.at;}}
  next.profiles=previous?profiles.map(p=>p.id===profile.id?profile:p):[profile,...profiles];
 }else if(cmd.type==='profile-delete'){
  const profiles=next.profiles||[];err(identifier(cmd.profileId)&&profiles.some(p=>p.id===cmd.profileId),'Hồ sơ này không còn trong bản đang mở.');next.profiles=profiles.filter(p=>p.id!==cmd.profileId);
  for(const item of next.runs){if(item.stage!=='done'&&item.labelSnapshot?.id===cmd.profileId){remember(item,cmd,'Xóa hồ sơ nhãn');clearCare(item,true);item.revision++;item.updatedAt=cmd.at;}}
 }else if(cmd.type==='cloth-set'){
  const cloths=cmd.value===null?null:{...cmd.value,updatedAt:cmd.at};err(validCloths(cloths),'Nhập số khăn từ 0 đến 999 hoặc để trống nếu chưa biết.');next.cloths=cloths;
 }else if(cmd.type==='start'){
  err(identifier(cmd.runId)&&!run&&['table','floor'].includes(cmd.kind),'Không thể bắt đầu lượt này.');
  err(cmd.planId===undefined||cmd.kind==='table'&&['clean-desk','clean-kitchen'].includes(cmd.planId)||cmd.kind==='floor'&&cmd.planId==='clean-floor','Kế hoạch nguồn chưa phù hợp lượt dọn.');
  err(next.runs.length<12,'Đã đủ 12 lượt. Xem lịch sử và xóa lượt không cần trước khi bắt đầu.');
  run={id:cmd.runId,planId:cmd.planId||(cmd.kind==='floor'?'clean-floor':'clean-desk'),planVersion:1,kind:cmd.kind,region:cmd.kind==='floor'?'Một góc sàn':cmd.planId==='clean-kitchen'?'Một vùng bếp đã nguội':'Một vùng bàn',material:'unknown',method:'unknown',careConfirmed:false,steps:clone(CLEANING_STEPS),checks:[],step:0,stage:'doing',towel:'ready',points:[],timer:null,showInTasks:false,workDay:'',revision:0,createdAt:cmd.at,updatedAt:cmd.at,completedAt:null};
  next.runs.unshift(run);
 }else{
  err(run&&cmd.expectedRunRevision===run.revision,'Lượt này đã thay đổi hoặc không còn. Hãy mở lại bản đang lưu.');
  if(cmd.type==='remove')next.runs=next.runs.filter(r=>r.id!==run.id);
  else if(cmd.type==='context'){
   err(run.stage!=='done'&&text(cmd.region,80)&&!!cmd.region.trim()&&['unknown','tile','wood','other'].includes(cmd.material)&&['unknown','dry','label'].includes(cmd.method)&&typeof cmd.careConfirmed==='boolean','Kiểm tra vùng và cách chăm trước khi lưu.');
   const regionChanged=run.region!==cmd.region.trim(),materialChanged=run.material!==cmd.material,changed=regionChanged||materialChanged||run.method!==cmd.method||run.careConfirmed!==cmd.careConfirmed;
   if(changed)remember(run,cmd,regionChanged?'Đổi vùng dọn':'Đổi bề mặt / cách chăm');
   run.region=cmd.region.trim();run.material=cmd.material;run.method=cmd.method;run.careConfirmed=cmd.careConfirmed;
   if(changed){const keep=1;if(run.guide&&(regionChanged||materialChanged)){run.guide.reviewed=false;run.guide.checks=[];}if(regionChanged&&run.pointCare)for(const care of Object.values(run.pointCare)){care.reviewed=false;care.checks=[];}if(run.checks.length>keep)run.checks=run.checks.slice(0,keep);run.step=Math.min(run.step,1);run.timer=null;run.stage='doing';}
  }else if(cmd.type==='reset-care'){
   err(run.stage!=='done','Không thể đổi cách chăm trong lượt đã hoàn thành.');
   // A different bottle can have the same method, so explicitly invalidate
   // the previous confirmation and any dependent wipe/timer state.
   remember(run,cmd,'Đổi sản phẩm / cách chăm');clearCare(run,true);
  }else if(cmd.type==='profile-select'){
   const profile=(next.profiles||[]).find(p=>p.id===cmd.profileId);err(run.stage!=='done'&&profile,'Hồ sơ nhãn không còn hoặc lượt này đã hoàn thành.');remember(run,cmd,'Chọn hồ sơ nhãn');clearCare(run);run.labelSnapshot=clone(profile);
  }else if(cmd.type==='guidance'){
   err(run.stage!=='done'&&validCleaningGuide(cmd.value),'Kiểm tra nhánh, dụng cụ và nguồn hướng dẫn.');
   if(JSON.stringify(run.guide)!==JSON.stringify(cmd.value)){remember(run,cmd,'Đổi tình huống / nguồn hướng dẫn');clearCare(run);run.guide=clone(cmd.value);run.guide.checks=[];run.steps[3].title=cmd.value.issue==='soft'?'Gom lông, xơ theo nhãn':'Lau theo cách phù hợp';}
  }else if(cmd.type==='branch-check'){
   const guide=run.guide||defaultCleaningGuide(),issue=CLEANING_ISSUES.find(i=>i.id===guide.issue);err(run.stage!=='done'&&issue.steps.some(([id])=>id===cmd.checkId)&&typeof cmd.checked==='boolean','Chọn đúng bước đã thực hiện.');run.guide={...guide,checks:cmd.checked?[...new Set([...guide.checks,cmd.checkId])]:guide.checks.filter(x=>x!==cmd.checkId)};
  }else if(cmd.type==='point-care'){
   err(run.stage!=='done'&&(run.points||[]).includes(cmd.pointId)&&validPointCare(cmd.value),'Chọn đúng điểm và hướng dẫn riêng của điểm đó.');
   const previous=run.pointCare?.[cmd.pointId],a=c=>JSON.stringify(c?{...c,checks:[]}:null);if(previous&&a(previous)!==a(cmd.value)){remember(run,cmd,'Đổi hướng dẫn điểm thường chạm');}
   const value=clone(cmd.value),device=['phone','remote','switch'].includes(cmd.pointId);err(!value.checks.length||value.reviewed&&!!value.sourceName.trim()&&(!device||!!value.model.trim())&&(cmd.pointId!=='phone'||value.maker!=='unknown'),'Đọc và ghi nguồn của đúng vật liệu / thiết bị trước khi đánh dấu.');
   if(previous&&a(previous)!==a(value))value.checks=[];run.pointCare={...run.pointCare,[cmd.pointId]:value};
  }else if(cmd.type==='note'){
   err(text(cmd.note,600),'Ghi chú tối đa 600 ký tự.');if(run.note&&run.note!==cmd.note)remember(run,cmd,'Sửa ghi chú');run.note=cmd.note;
  }else if(cmd.type==='history-clear'){
   err(cmd.confirmed===true,'Chỉ xóa lịch sử khi bạn đã chọn rõ.');run.history=[];
  }else if(cmd.type==='advance'){
   err(run.stage!=='done'&&cmd.step===run.step,'Bước đang làm đã thay đổi.');
   if(run.step===2||run.step===3)err(run.guide?.issue!=='hazard','Dừng luồng dọn thông thường và giữ lượt để tìm hướng dẫn riêng hoặc hỗ trợ.');
   if(run.step===3){if(run.kind==='floor'){err(run.guide?.tool&&run.guide.tool!=='unknown','Chọn dụng cụ sàn đang có trước khi lau.');}if(run.material==='wood')err(run.guide?.reviewed&&!!run.guide.sourceName.trim(),'Ghi nguồn và đọc hướng dẫn của hãng / lớp hoàn thiện trước khi chăm gỗ.');err(run.material!=='unknown'&&run.method!=='unknown'&&run.careConfirmed,'Hãy kiểm tra vật liệu và hướng dẫn phù hợp trước khi lau.');err(run.guide?.issue==='soft'||run.towel!=='none','Chọn mặt khăn phù hợp hoặc giữ lượt để chuẩn bị thêm.');}
   if(run.step===4)err(!run.timer||run.timer.confirmed,'Hẹn vẫn đang chờ hoặc cần bạn tự kiểm tra trước.');
   if(!run.checks.includes(run.steps[run.step].id))run.checks.push(run.steps[run.step].id);
   if(run.step===run.steps.length-1){run.stage='done';run.completedAt=cmd.at;run.showInTasks=false;}
   else {run.step++;run.stage='doing';}
  }else if(cmd.type==='back'){
   err(run.stage!=='done'&&run.step>0,'Không có bước trước trong lượt này.');run.step--;
  }else if(cmd.type==='towel'){
   err(run.stage!=='done'&&['ready','changed','none'].includes(cmd.value),'Chọn lại tình trạng khăn.');run.towel=cmd.value;
  }else if(cmd.type==='points'){
   err(run.stage!=='done'&&Array.isArray(cmd.values)&&cmd.values.length<=7&&new Set(cmd.values).size===cmd.values.length&&cmd.values.every(p=>['door','fridge','tap','rail','remote','phone','switch'].includes(p)),'Chọn lại các điểm phù hợp.');run.points=[...cmd.values];
  }else if(cmd.type==='timer-start'){
   err(run.stage!=='done'&&run.step===4&&(!run.timer||run.timer.confirmed)&&['label','dry'].includes(cmd.purpose)&&Number.isInteger(cmd.minutes)&&cmd.minutes>=1&&cmd.minutes<=720,'Nhập thời gian theo hướng dẫn hoặc nhu cầu kiểm tra, từ 1 đến 720 phút.');
   run.timer={purpose:cmd.purpose,minutes:cmd.minutes,deadline:cmd.at+cmd.minutes*60000,confirmed:false};run.stage='waiting';
  }else if(cmd.type==='timer-check'){
   err(run.step===4&&run.timer&&!run.timer.confirmed&&cmd.at>=run.timer.deadline&&cmd.confirmed===true,'Chỉ xác nhận ở bước đang chờ, sau thời điểm hẹn và sau khi tự kiểm tra.');run.timer.confirmed=true;run.stage='doing';
  }else if(cmd.type==='timer-clear'){
   err(run.timer&&!run.timer.confirmed,'Không có hẹn đang chờ.');run.timer=null;run.stage='doing';
  }else if(cmd.type==='work'){
   const workTime=cmd.clock??'';err(run.stage!=='done'&&typeof cmd.show==='boolean'&&(cmd.day===''||validTaskDate(cmd.day))&&(workTime===''||!!cmd.day&&clock(workTime)),'Chọn ngày và giờ hợp lệ hoặc để trống.');run.showInTasks=cmd.show;run.workDay=cmd.show?cmd.day:'';run.workTime=cmd.show?workTime:'';
  }else if(cmd.type==='reminder-id'){
   err(run.stage!=='done'&&run.showInTasks&&validTaskDate(run.workDay)&&clock(run.workTime)&&uuid(cmd.reminderId)&&(!run.reminderId||run.reminderId===cmd.reminderId),'Chọn ngày và giờ cho lượt dọn trước khi mở Lịch.');run.reminderId=cmd.reminderId;
  }else throw new Error('Thao tác chưa được hỗ trợ.');
  if(cmd.type!=='remove'){run.revision++;run.updatedAt=cmd.at;}
 }
 if(cmd.type==='remove'&&next.inputDraft?.runId===cmd.runId)next.inputDraft=null;
 next.revision++;next.operations=[...next.operations,cmd.operationId].slice(-64);err(validCleaning(next),'Không thể lưu lượt này. Bản gốc được giữ.');return next;
}

// This is only arithmetic for one verified product label, not a recommended recipe.
const decimal=s=>typeof s==='string'&&/^\d{1,7}(?:[.,]\d{1,4})?$/.test(s.trim())?Number(s.trim().replace(',','.')):null;
export function cleaningLabelErrors(v,{profile=false}={}){
 const errors={};if(!['ready','concentrate'].includes(v.kind))errors.kind='Chọn chai pha sẵn hoặc chai cần pha.';
 if(profile){if(!v.name?.trim())errors.name='Ghi tên đúng chai / phiên bản.';if(!v.bottle?.trim())errors.bottle='Ghi dung tích hoặc phiên bản trên chai.';if(!v.purpose?.trim())errors.purpose='Ghi mục đích trên nhãn.';}
 if(v.kind==='concentrate'){
  if(!['ml','cap'].includes(v.unit))errors.unit='Chọn ml hoặc nắp.';
  if(decimal(v.product)===null||decimal(v.product)<=0)errors.product='Nhập số dương; không dùng số âm, ký pháp mũ hoặc tỷ lệ 1:10.';
  if(v.unit==='cap'&&(decimal(v.capMl)===null||decimal(v.capMl)<=0))errors.capMl='Cần số ml của một nắp đúng chai này.';
  if(!['water','final'].includes(v.basis))errors.basis='Chọn lượng nước thêm vào hoặc tổng dung dịch cuối.';
  if(decimal(v.base)===null||decimal(v.base)<=0)errors.base='Lượng trên nhãn phải lớn hơn 0.';
  if(!['ml','l'].includes(v.baseUnit))errors.baseUnit='Chọn ml hoặc lít.';
  if(!profile&&(decimal(v.target)===null||decimal(v.target)<=0))errors.target='Lượng muốn chuẩn bị phải là số dương, không dùng ký pháp mũ.';
  if(!['ml','l'].includes(v.targetUnit||'ml'))errors.targetUnit='Chọn ml hoặc lít.';
  if(!errors.product&&!errors.base&&!errors.capMl&&v.basis==='final'&&decimal(v.product)*(v.unit==='cap'?decimal(v.capMl):1)>decimal(v.base)*(v.baseUnit==='l'?1000:1))errors.product='Sản phẩm không thể vượt tổng dung dịch cuối trên nhãn.';
 }
 return errors;
}
export function calculateLabelDilution(input){
 if(!obj(input)||input.confirmed!==true)return {ok:false,error:'Xác nhận đúng nhãn, mục đích và vật liệu trước khi tính.'};
 if(input.kind==='ready')return {ok:false,error:'Chai pha sẵn: làm theo nhãn, không dùng phép tính pha.'};
 if(input.kind!=='concentrate'||!['water','final'].includes(input.basis))return {ok:false,error:'Chọn loại sản phẩm và cơ sở ghi trên nhãn.'};
 const quantity=decimal(input.product),baseValue=decimal(input.base),targetValue=decimal(input.target),cap=input.unit==='cap'?decimal(input.capMl):1;
 if(!['ml','l'].includes(input.baseUnit||'ml')||!['ml','l'].includes(input.targetUnit||'ml'))return {ok:false,error:'Chọn đơn vị ml hoặc lít.'};
 const base=baseValue===null?null:baseValue*(input.baseUnit==='l'?1000:1),target=targetValue===null?null:targetValue*(input.targetUnit==='l'?1000:1);
 if(!['ml','cap'].includes(input.unit)||quantity===null||quantity<=0)return {ok:false,error:'Nhập lượng sản phẩm dương bằng ml hoặc số nắp.'};
 if(input.unit==='cap'&&(cap===null||cap<=0))return {ok:false,error:'Nhập số ml của một nắp đúng chai này.'};
 if(base===null||base<=0||target===null||target<=0)return {ok:false,error:'Nhập cơ sở và lượng muốn chuẩn bị lớn hơn 0 bằng ml.'};
 const productMl=quantity*cap;if(input.basis==='final'&&productMl>base)return {ok:false,error:'Lượng sản phẩm không thể vượt tổng dung dịch trên nhãn.'};
 const product=productMl*target/base,water=input.basis==='water'?target:target-product;
 if(!Number.isFinite(product)||!Number.isFinite(water)||product>10000000||water>10000000)return {ok:false,error:'Số quá lớn, hãy kiểm tra lại nhãn và đơn vị.'};
 return {ok:true,product,water,total:water+product,...(input.unit==='cap'?{caps:product/cap}:{})};
}
