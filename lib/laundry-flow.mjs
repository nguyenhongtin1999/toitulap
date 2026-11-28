import {CLOTHING_PIECES} from '../content/clothing-catalog.ts';
import {buildLaundryPlan,buildLaundryDryPlan,validLaundryMinutes,laundryRemainingSeconds} from './laundry-tools.ts';
import {checkLaundryPair,laundryDose} from './laundry-extras.ts';
import {migrateClothing,wardrobeEntry,wardrobeIndex} from './wardrobe-domain.mjs';
import {laundryFlow,emptyLaundryFlow,validLaundryFlow,validLaundryRun,validLaundryMachine} from './laundry-flow-records.mjs';
export {laundryFlow,emptyLaundryFlow};
export const LAUNDRY_STAGES={preparing:'Đang chuẩn bị',washing:'Đang theo dõi giờ', 'awaiting-removal':'Chờ kiểm tra và lấy đồ',drying:'Đang phơi',checking:'Kiểm tra từng món',completed:'Đã kết thúc theo dõi',cancelled:'Đã huỷ theo dõi'};
const clone=v=>structuredClone(v),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),identity=v=>typeof v==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9:_-]{0,119}$/.test(v);
export const laundryOwned=s=>[...CLOTHING_PIECES,...s.personal||[]].filter(p=>p.kind!=='none'&&wardrobeEntry(s,p.id));
export function laundryPieceStamp(s,pieceId){const p=laundryOwned(s).find(p=>p.id===pieceId);return p?JSON.stringify({entry:wardrobeEntry(s,pieceId),placement:s.storage?.placements[pieceId]||null,name:p.name,color:p.color}):'';}
export const laundryRunStage=(r,at=Date.now())=>r.stage==='washing'&&at>=r.timing.expectedEndAt?'awaiting-removal':r.stage;
export const laundryTimerRun=s=>laundryFlow(s).runs.find(r=>['washing','awaiting-removal'].includes(r.stage))||null;
export const laundryRunSeconds=(r,at=Date.now())=>laundryRemainingSeconds(r.timing.expectedEndAt,at);
/** @returns {import('./laundry-flow-types').LaundryMachine} */
export const emptyLaundryMachine=(id,at=Date.now())=>({id,name:'Máy giặt của tôi',type:'front',brand:'',model:'',manualUrl:'',checked:false,note:'',revision:0,updatedAt:at,care:{afterAt:0,drumAt:0,filterAt:0,nextDay:''}});
/** @returns {import('./laundry-flow-types').LaundryRun} */
export function emptyLaundryRun(id,at=Date.now()){return {id,name:'Mẻ giặt của tôi',stage:'preparing',step:0,draftItemName:'',plannedMinutes:'',checkingItemId:'',machineId:'',machineRevision:0,method:'machine',items:[],matchedCare:false,pockets:false,stainsChecked:false,loadChecked:false,cycle:{programme:'',temperature:'',spin:'',reviewed:false},dose:{product:'',dose:'',cap:'',volume:'',price:'',conditions:'',omitted:false,confirmed:false,basis:''},timing:{startedAt:0,expectedEndAt:0,durationMinutes:0,removedAt:0},dryPlan:{place:'',weather:'',fabric:'',dryer:'',confirmed:false},follow:false,note:'',endNote:'',revision:0,createdAt:at,updatedAt:at,actionIds:[]};}
/** @returns {import('./laundry-flow-types').LaundryRunItem} */
export function emptyLaundryItem(id,pieceId=/** @type {string|null} */(null),state=/** @type {any} */(null),name=''){const p=state&&pieceId?laundryOwned(state).find(p=>p.id===pieceId):null;return {id,pieceId,name:p?.name||name,sourceStamp:p?laundryPieceStamp(state,pieceId):'',fabric:'',color:'',label:'',separate:false,special:false,small:false,strings:false,delicate:false,shape:false,bagReady:false,dryState:'unchecked',checkedAt:0,completion:'pending'};}
export const laundryDoseBasis=r=>JSON.stringify({machineId:r.machineId,machineRevision:r.machineRevision,method:r.method,items:r.items.map(i=>({id:i.id,fabric:i.fabric,color:i.color,label:i.label,separate:i.separate,special:i.special})),product:r.dose.product,dose:r.dose.dose,conditions:r.dose.conditions,omitted:r.dose.omitted});
export function laundryRunChecks(r){
 const items=r.items.filter(i=>!i.separate),issues=[],plans=[];
 if(r.draftItemName?.trim())issues.push('Còn mô tả chưa thêm. Về bước Chọn món để thêm hoặc xoá phần đang nhập trước khi bắt đầu.');
 if(!items.length)issues.push('Chọn ít nhất một món thực sự trong mẻ.');
 for(const i of items){const plan=buildLaundryPlan({fabric:i.fabric,label:i.label,color:i.color,machine:r.method==='hand'?'hand':'front'});if(!plan)issues.push(i.name+': còn thiếu nhãn, màu hoặc nhóm đồ.');else{plans.push({itemId:i.id,plan});if(plan.blocked)issues.push(i.name+': '+plan.title);}
  if(i.special)issues.push(i.name+': có yêu cầu vệ sinh riêng; để ngoài gợi ý ghép sinh hoạt.');
  if(i.label==='hand'&&r.method!=='hand')issues.push(i.name+': chỉ giặt tay, không chuyển vào máy vì đã dùng túi.');
  if((i.small||i.strings||i.delicate||i.shape)&&!i.bagReady)issues.push(i.name+': chưa tự kiểm tra cách bảo vệ phù hợp nhãn.');
 }
 for(let a=0;a<items.length;a++)for(let b=a+1;b<items.length;b++){const pair=checkLaundryPair(items[a],items[b],r.matchedCare);if(!pair)continue;if(pair.blocked)issues.push(items[a].name+' + '+items[b].name+': '+pair.steps.join(' '));}
 if(!r.matchedCare)issues.push('Đối chiếu cùng cách chăm cho những món đang giữ trong mẻ.');
 return {items,issues:[...new Set(issues)],plans,ok:!issues.length};
}
export function laundrySourceChanges(state,r){return r.items.filter(i=>i.pieceId&&i.completion==='pending'&&laundryPieceStamp(state,i.pieceId)!==i.sourceStamp).map(i=>({id:i.id,name:i.name,missing:!laundryPieceStamp(state,i.pieceId)}));}
function touchEntries(state,run,stage,at){let next={...state,entries:{...state.entries},storage:state.storage?clone(state.storage):undefined};for(const i of run.items.filter(i=>i.pieceId&&!i.separate)){const e=wardrobeEntry(state,i.pieceId);if(!e)throw Error('Món nguồn không còn; đối chiếu lại trước khi chuyển bước.');next.entries[i.pieceId]={...e,availability:'unavailable',careStage:stage,pendingCare:e.pendingCare.filter(k=>stage==='washing'?k!=='needsWash':true),revision:e.revision+1,updatedAt:at};const p=next.storage?.placements[i.pieceId];if(p)next.storage.placements[i.pieceId]={...p,state:'pending',confirmedAt:0};}
 if(next.storage){next.storage.revision++;if(run.items.some(i=>i.pieceId===next.storage.putaway?.pieceId))next.storage.putaway=null;}next.wardrobe=wardrobeIndex(next.entries);return next;}
// Only editor metadata can travel with another explicit action. Physical state,
// source snapshots and item decisions must still use their own guarded command.
function applyRunDraft(run,draft){
 if(!draft||typeof draft!=='object'||Array.isArray(draft)||Object.keys(draft).some(k=>!['note','endNote','dryPlan','draftItemName'].includes(k)))throw Error('Bản đang chỉnh chứa trường không được gộp vào thao tác này.');
 for(const key of ['note','endNote','draftItemName'])if(Object.hasOwn(draft,key))run[key]=draft[key];
 if(draft.dryPlan!==undefined){const value=draft.dryPlan;if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Bản cách phơi chưa hợp lệ.');const changed=['place','weather','fabric','dryer'].some(k=>value[k]!==run.dryPlan[k]);run.dryPlan={...clone(value),confirmed:!changed&&run.dryPlan.confirmed===true&&value.confirmed===true};}
}
export function changeLaundryFlow(input,command,expectedRevision,at=Date.now()){
 try{
  if(!Number.isSafeInteger(at)||at<=0)throw Error('Thời điểm chưa hợp lệ.');const state=migrateClothing(input),flow=laundryFlow(state);if(!validLaundryFlow(flow))throw Error('Bản mẻ đang lưu chưa đọc được; giữ bản gốc để khôi phục.');
  if(!identity(command.actionId))throw Error('Chưa có mã thao tác hợp lệ.');let next={...state,laundryFlow:clone(flow)},f=next.laundryFlow,run=f.runs.find(r=>r.id===command.id);
  if(run?.actionIds.includes(command.actionId))return {ok:true,value:state,duplicate:true};
  if(expectedRevision!==flow.revision)throw Error('Bản mẻ đã đổi. Nội dung đang nhập được giữ; xem bản mới để đối chiếu.');
  if(command.type==='machine-save'){
   const old=f.machines.find(m=>m.id===command.value.id);if(command.baseline!==JSON.stringify(old||null))throw Error('Hồ sơ máy đã đổi; đọc lại trước khi lưu.');const machine={...clone(command.value),revision:(old?.revision||0)+1,updatedAt:at};if(!validLaundryMachine(machine))throw Error('Kiểm tra tên và đường dẫn HTTPS của đúng máy.');if(!old&&f.machines.length>=3)throw Error('Giữ tối đa 3 hồ sơ máy; xuất và chỉnh hồ sơ đang có trước.');f.machines=old?f.machines.map(m=>m.id===machine.id?machine:m):[...f.machines,machine];
  }else if(command.type==='machine-care'){
   const m=f.machines.find(m=>m.id===command.id);if(!m||!command.confirmed||!['afterAt','drumAt','filterAt'].includes(command.kind))throw Error('Chọn đúng máy và việc bạn tự xác nhận.');if(command.kind!=='afterAt'&&(!m.model.trim()||!m.manualUrl||!m.checked||m.type==='shared'||m.type==='hand'))throw Error('Đối chiếu sách đúng model; máy chung cần trao đổi với quản lý, không tự mở lọc.');m.care[command.kind]=at;if(command.nextDay!==undefined)m.care.nextDay=command.nextDay;m.revision++;m.updatedAt=at;
  }else if(command.type==='save-preparation'){
   if(run&&run.stage!=='preparing')throw Error('Mẻ đã bắt đầu; không thay danh sách và liều bằng bản chuẩn bị.');let value=clone(command.value);if(value.id!==command.id||value.stage!=='preparing'||value.actionIds?.length)throw Error('Bản chuẩn bị chưa hợp lệ.');if(run&&command.runRevision!==run.revision)throw Error('Mẻ đã đổi; đọc lại trước khi lưu.');if(!run&&f.runs.length>=20)throw Error('Đã giữ 20 mẻ; xuất và chọn xử lý lịch sử trước khi thêm.');
   const machine=f.machines.find(m=>m.id===value.machineId);if(value.machineId&&!machine)throw Error('Máy nguồn không còn. Chọn lại máy hoặc dùng chế độ không lưu hồ sơ.');if(value.machineRevision!==(machine?.revision||0)&&(value.cycle.reviewed||value.dose.confirmed))throw Error('Hồ sơ máy đã đổi; nhận bản máy mới rồi xem lại chương trình và liều.');value.machineRevision=machine?.revision||0;
   for(const i of value.items){if(i.pieceId){const stamp=laundryPieceStamp(state,i.pieceId);if(!stamp||i.sourceStamp!==stamp)throw Error(i.name+': món nguồn đã đổi hoặc bị bỏ; đối chiếu lại.');}i.dryState='unchecked';i.checkedAt=0;i.completion='pending';}
   if(value.dose.confirmed)value.dose.basis=laundryDoseBasis(value);else value.dose.basis='';
   value={...value,revision:(run?.revision||0)+1,createdAt:run?.createdAt||at,updatedAt:at,actionIds:[...(run?.actionIds||[]),command.actionId]};if(!validLaundryRun(value))throw Error('Mẻ chưa hợp lệ hoặc vượt giới hạn 32 mục / 512 thao tác.');f.runs=run?f.runs.map(r=>r.id===value.id?value:r):[...f.runs,value];run=null;
  }else{
   if(!run)throw Error('Mẻ gốc không còn. Không mở mẻ khác thay bạn.');if(command.runRevision!==run.revision)throw Error('Mẻ đã đổi; giữ nội dung và đọc lại bản mới.');if(run.actionIds.length>=512)throw Error('Mẻ đã đạt 512 thao tác; xuất bản theo dõi trước khi mở lượt mới.');
   const stage=laundryRunStage(run,at),changed=laundrySourceChanges(state,run);if(['end','cancel','dry-plan'].includes(command.type)){if(command.noteText!==undefined)run.note=String(command.noteText);if(command.draft!==undefined)applyRunDraft(run,command.draft);}
   
   if(command.type==='rebase'){
    if(!command.confirmed)throw Error('Xem từng nguồn mới trước khi xác nhận đối chiếu.');for(const i of run.items){if(!i.pieceId)continue;const stamp=laundryPieceStamp(state,i.pieceId);if(!stamp&&run.stage==='preparing')throw Error(i.name+': nguồn đã bỏ; tách hoặc gỡ món khỏi bản chuẩn bị.');if(stamp!==i.sourceStamp){i.sourceStamp=stamp;i.dryState='unchecked';i.checkedAt=0;}}run.dose.confirmed=false;run.dose.basis='';run.cycle.reviewed=false;
   }else if(command.type==='start'){
    if(run.stage!=='preparing'||!command.confirmed||!validLaundryMinutes(command.minutes))throw Error('Xác nhận đã bắt đầu giặt thật và nhập 1–240 phút.');if(command.legacyActive||laundryTimerRun(state))throw Error('Đã có một hẹn giờ giặt đang được theo dõi. Kết thúc hẹn cũ trước.');if(changed.length)throw Error('Món nguồn đã đổi; đối chiếu lại.');const checks=laundryRunChecks(run);if(!checks.ok)throw Error(checks.issues[0]);if(!run.pockets||!run.stainsChecked||!run.loadChecked||!run.cycle.reviewed)throw Error('Tự kiểm tra chuẩn bị và chương trình theo nhãn / sách máy trước.');const machine=f.machines.find(m=>m.id===run.machineId);if(run.machineId&&machine?.revision!==run.machineRevision)throw Error('Hồ sơ máy đã đổi; xem lại chương trình và liều.');
    if(!run.dose.confirmed||run.dose.basis!==laundryDoseBasis(run)||!run.dose.omitted&&(!run.dose.product.trim()||!run.dose.conditions.trim()||laundryDose(run.dose).status!=='ready'))throw Error('Đối chiếu liều đúng mẻ theo nhãn chai, hoặc xác nhận rõ chưa ghi liều; không tự điền số.');
    const occupied=f.runs.filter(r=>r.id!==run.id&&['washing','awaiting-removal','drying','checking'].includes(r.stage)).flatMap(r=>r.items.filter(i=>i.pieceId&&i.completion==='pending').map(i=>i.pieceId));if(checks.items.some(i=>i.pieceId&&occupied.includes(i.pieceId)))throw Error('Một món còn trong mẻ đang theo dõi khác.');
    next=touchEntries(next,run,'washing',at);f=next.laundryFlow;run=f.runs.find(r=>r.id===command.id);run.items=run.items.filter(i=>!i.separate).map(i=>({...i,sourceStamp:i.pieceId?laundryPieceStamp(next,i.pieceId):''}));run.stage='washing';run.timing={startedAt:at,expectedEndAt:at+command.minutes*60000,durationMinutes:command.minutes,removedAt:0};
   }else if(command.type==='reschedule'){
    if(!['washing','awaiting-removal'].includes(stage)||!command.confirmed||!validLaundryMinutes(command.minutes)||!['from-start','from-now'].includes(command.basis))throw Error('Chọn giờ mới theo lúc bắt đầu hoặc từ bây giờ.');run.timing.expectedEndAt=(command.basis==='from-start'?run.timing.startedAt:at)+command.minutes*60000;run.timing.durationMinutes=command.minutes;run.stage=run.timing.expectedEndAt<=at?'awaiting-removal':'washing';
   }else if(command.type==='removed'){
    if(!['washing','awaiting-removal'].includes(stage)||!command.confirmed)throw Error('Chỉ chuyển phơi khi bạn đã lấy đồ thật ra.');if(changed.length)throw Error('Món nguồn đã đổi; đối chiếu lại trước khi xác nhận lấy cả mẻ.');next=touchEntries(next,run,'drying',at);f=next.laundryFlow;run=f.runs.find(r=>r.id===command.id);run.stage='drying';run.timing.removedAt=at;run.items=run.items.map(i=>({...i,sourceStamp:i.pieceId?laundryPieceStamp(next,i.pieceId):''}));
   }else if(command.type==='dry-plan'){
    if(!['drying','checking'].includes(stage)||!buildLaundryDryPlan(command.value))throw Error('Chọn đủ chỗ phơi và điều kiện theo nhãn.');run.dryPlan={...command.value,confirmed:true};
   }else if(command.type==='check-item'){
    if(!['drying','checking'].includes(stage)||!command.confirmed||!['damp','dry-care','dry-clear'].includes(command.dryState))throw Error('Kiểm tra món thật và chọn kết quả của riêng món.');const i=run.items.find(i=>i.id===command.itemId);if(!i||i.completion==='handled')throw Error('Mục đang chọn không còn chờ kiểm tra.');if(i.pieceId&&changed.some(c=>c.id===i.id))throw Error('Món nguồn đã đổi; đọc và đối chiếu lại, kiểm tra cũ hết hiệu lực.');i.dryState=command.dryState;i.checkedAt=at;run.stage='checking';run.checkingItemId=i.id;
   }else if(command.type==='handled-item'){
    const i=run.items.find(i=>i.id===command.itemId);if(!['drying','checking'].includes(stage)||!i||!command.confirmed)throw Error('Chọn đúng mục đã xử lý.');if(i.pieceId&&laundryPieceStamp(state,i.pieceId))throw Error('Món trong tủ cần mở bước cất và tự xác nhận; không đánh dấu thay.');i.completion='handled';
   }else if(command.type==='select-item'){if(!['drying','checking'].includes(stage)||!run.items.some(i=>i.id===command.itemId))throw Error('Chọn đúng món trong mẻ.');run.checkingItemId=command.itemId;
   }else if(command.type==='note'){applyRunDraft(run,{note:String(command.note||''),...(command.dryPlan!==undefined?{dryPlan:command.dryPlan}:{}),...(command.endNote!==undefined?{endNote:command.endNote}:{})});
   }else if(command.type==='follow'){run.follow=command.value===true;
   }else if(command.type==='end'){
    if(!['drying','checking'].includes(stage)||!command.confirmed)throw Error('Chỉ kết thúc sau khi đã lấy đồ ra.');const pending=run.items.filter(i=>i.completion==='pending');if(pending.length&&!String(command.note||'').trim())throw Error('Ghi rõ phần còn chờ trước khi kết thúc theo dõi.');run.stage='completed';run.endNote=String(command.note||'');
   }else if(command.type==='cancel'){
    if(['completed','cancelled'].includes(stage)||!command.confirmed||!String(command.note||'').trim())throw Error('Xác nhận huỷ và ghi phần còn chờ.');run.stage='cancelled';run.endNote=String(command.note); // Garment state never rolls back.
   }else if(command.type==='delete'){
    if(!['completed','cancelled'].includes(stage)||!command.confirmed)throw Error('Chỉ bỏ lịch sử đã kết thúc sau khi bạn xác nhận.');f.runs=f.runs.filter(r=>r.id!==run.id);run=null;
   }else if(command.type==='split'){
    if(run.stage!=='preparing'||!identity(command.newId)||f.runs.some(r=>r.id===command.newId)||f.runs.length>=20||!Array.isArray(command.itemIds)||!command.itemIds.length)throw Error('Chọn món và mẻ chuẩn bị mới hợp lệ.');const selected=run.items.filter(i=>command.itemIds.includes(i.id));if(selected.length!==command.itemIds.length||selected.length===run.items.length)throw Error('Giữ ít nhất một món ở mỗi bản chuẩn bị.');const other={...emptyLaundryRun(command.newId,at),name:(run.name+' · tách riêng').slice(0,80),items:selected.map(i=>({...i,separate:false})),method:run.method,actionIds:[command.actionId],revision:1};run.items=run.items.filter(i=>!command.itemIds.includes(i.id));run.dose.confirmed=false;run.dose.basis='';run.cycle.reviewed=false;f.runs.push(other);
   }else throw Error('Chưa nhận ra thao tác với mẻ.');
   if(run){run.revision++;run.updatedAt=at;run.actionIds.push(command.actionId);}
  }
  f.revision++;next.updatedAt=at;if(!validLaundryFlow(f)||JSON.stringify(next).length>140000)throw Error('Nội dung chưa hợp lệ hoặc đầy dung lượng; giữ bản nhập và xuất dữ liệu, không tự cắt lịch sử.');return {ok:true,value:next};
 }catch(e){return {ok:false,error:e instanceof Error?e.message:'Chưa lưu được; giữ bản đang nhập.'};}
}
export function undoLaundryFlow(state,before,after,at=Date.now()){if(JSON.stringify(state)!==after)return {ok:false,error:'Dữ liệu đã đổi; hoàn tác cũ không được đè bản mới.'};return {ok:true,value:{...before,updatedAt:at,laundryFlow:{...laundryFlow(before),revision:laundryFlow(state).revision+1}}};}
