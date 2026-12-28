// A device-local session. A timer reaching its deadline never completes a task.
export const FOCUS_DEVICE_KEY='ttl-os-focus-session-v1';
/** @type {import('./focus-types').FocusSound[]} */
export const FOCUS_SOUNDS=['Không âm thanh','Mưa nhẹ','Quán nhỏ'];
export const FOCUS_STATES={ready:'Sẵn sàng',running:'Đang chạy',paused:'Tạm dừng',expired:'Đã hết phiên',ended:'Đã kết thúc',review:'Cần xem lại giờ'};
/** Phiên mở bằng nút "Bắt đầu" ở trang Việc mang tiền tố này trong mã phiên. */
export const TASK_FOCUS_PREFIX='viec:';
export const isTaskFocus=id=>typeof id==='string'&&id.startsWith(TASK_FOCUS_PREFIX);
const obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const str=(v,n)=>typeof v==='string'&&v.length<=n;
const id=v=>str(v,160)&&!!v.trim();
const time=v=>Number.isSafeInteger(v)&&v>=0&&v<=8640000000000000;
const bytes=v=>{try{return new TextEncoder().encode(JSON.stringify(v)).length;}catch{return Infinity;}};
const keys=(v,allowed)=>Object.keys(v).every(k=>allowed.includes(k));
const ensure=(test,message)=>{if(!test)throw new Error(message);};
export function validFocusSource(v){return v===null||obj(v)&&keys(v,['id','title','app','link','taskId'])&&id(v.id)&&str(v.title,500)&&!!v.title.trim()&&id(v.app)&&obj(v.link)&&id(v.link.app)&&Object.keys(v.link).every(k=>['app','view','recordId','kind','incidentId','runId','petId','status'].includes(k)&&str(v.link[k],160))&&(v.taskId===undefined||id(v.taskId));}
/** @returns {import('./focus-types').FocusGoal} */
export const emptyFocusGoal=()=>({objective:'',source:null,mode:'focus',minutes:'25',sound:'Không âm thanh'});
export function validFocusGoal(v){return obj(v)&&keys(v,['objective','source','mode','minutes','sound'])&&str(v.objective,160)&&validFocusSource(v.source)&&['focus','external','untimed'].includes(v.mode)&&str(v.minutes,3)&&FOCUS_SOUNDS.includes(v.sound);}
export function focusMinutes(raw){return typeof raw==='string'&&/^\d{1,3}$/.test(raw)&&Number(raw)>=1&&Number(raw)<=120?Number(raw):null;}
/** @returns {import('./focus-types').FocusRecord} */
export const emptyFocus=()=>({version:1,revision:0,updatedAt:0,sound:'Không âm thanh',draft:null,session:null,ops:[]});
export function validFocus(v){
 if(!obj(v)||!keys(v,['version','revision','updatedAt','sound','draft','session','ops'])||v.version!==1||!Number.isSafeInteger(v.revision)||v.revision<0||!time(v.updatedAt)||!FOCUS_SOUNDS.includes(v.sound)||!(v.draft===null||validFocusGoal(v.draft))||!Array.isArray(v.ops)||v.ops.length>32||!v.ops.every(id)||bytes(v)>16384)return false;
 const s=v.session;if(s===null)return true;
 if(!obj(s)||!keys(s,['id','objective','source','mode','state','duration','remaining','deadline','startedAt','createdAt','updatedAt'])||!id(s.id)||!str(s.objective,160)||!s.objective.trim()||!validFocusSource(s.source)||!['focus','external','untimed'].includes(s.mode)||!Object.hasOwn(FOCUS_STATES,s.state)||!time(s.createdAt)||!time(s.updatedAt)||!(s.startedAt===null||time(s.startedAt))||!Number.isInteger(s.duration)||!Number.isInteger(s.remaining))return false;
 if(s.mode!=='focus')return s.duration===0&&s.remaining===0&&s.deadline===null&&s.state==='ready';
 if(s.duration<60||s.duration>7200||s.remaining<0||s.remaining>s.duration)return false;
 return s.state==='running'?s.remaining===0&&time(s.deadline)&&s.deadline>0&&s.startedAt!==null:s.deadline===null&&(['expired','ended'].includes(s.state)?s.remaining===0:true);
}
export function focusRemaining(record,at=Date.now()){const s=record?.session;if(!s||s.mode!=='focus')return 0;return s.state==='running'?Math.max(0,Math.min(s.duration,Math.ceil((s.deadline-at)/1000))):s.remaining;}
export function focusClockJump(wallElapsed,monoElapsed){return !Number.isFinite(wallElapsed)||!Number.isFinite(monoElapsed)||Math.abs(wallElapsed-monoElapsed)>60000;}
export function legacyFocusSeconds(v){return obj(v)&&Number.isInteger(v.focusSeconds)&&v.focusSeconds>0&&v.focusSeconds<=7200?v.focusSeconds:null;}
export function reduceFocus(record,command,at=Date.now()){
 ensure(validFocus(record),'Đồng hồ đã lưu chưa hợp lệ; bản cũ được giữ nguyên.');
 ensure(obj(command)&&id(command.opId),'Thiếu mã thao tác.');
 if(record.ops.includes(command.opId))return record;
 ensure(command.revision===record.revision,'Phiên đã đổi ở cửa sổ khác. Hãy mở bản mới trước khi tiếp tục.');
 ensure(time(at),'Giờ thiết bị chưa hợp lệ.');
 const next=structuredClone(record),s=next.session;
 const session=()=>{ensure(s&&s.mode==='focus','Chưa có phiên hẹn giờ.');return s;};
 switch(command.type){
  case 'draft':ensure(validFocusGoal(command.goal),'Mục tiêu chưa hợp lệ.');next.draft=structuredClone(command.goal);break;
  case 'prepare':{
   const g=command.goal;ensure(validFocusGoal(g)&&g.objective.trim(),'Hãy chọn hoặc nhập một việc muốn làm.');
   ensure(!s||!['running','paused','ready','review'].includes(s.state)||command.replace===true,'Hãy xác nhận trước khi thay phiên đang giữ.');
   const minutes=focusMinutes(g.minutes);ensure(g.mode!=='focus'||minutes!==null,'Nhập số phút nguyên từ 1 đến 120.');ensure(id(command.sessionId)&&command.sessionId!==s?.id,'Phiên mới cần mã riêng.');
   const legacy=command.legacySeconds;ensure(legacy===undefined||Number.isInteger(legacy)&&legacy>=1&&legacy<=7200,'Phần giờ cũ chưa hợp lệ.');
   next.session={id:command.sessionId,objective:g.objective.trim(),source:structuredClone(g.source),mode:g.mode,state:legacy?'paused':'ready',duration:g.mode==='focus'?Math.max(60,legacy||minutes*60):0,remaining:g.mode==='focus'?(legacy||minutes*60):0,deadline:null,startedAt:null,createdAt:at,updatedAt:at};
   next.sound=g.sound;next.draft=null;break;
  }
  case 'sound':ensure(FOCUS_SOUNDS.includes(command.sound),'Âm nền chưa hợp lệ.');next.sound=command.sound;break;
  case 'start':session();ensure(['ready','paused'].includes(s.state)&&s.remaining>0,'Phiên này chưa thể chạy.');s.deadline=at+s.remaining*1000;s.remaining=0;s.startedAt=s.startedAt??at;s.state='running';break;
  case 'pause':session();ensure(s.state==='running','Phiên không đang chạy.');s.remaining=focusRemaining(next,at);s.deadline=null;s.state=s.remaining?'paused':'expired';break;
  case 'reconcile':session();if(s.state!=='running')return record;if(at<s.updatedAt-1000){s.remaining=Math.max(1,Math.min(s.duration,Math.ceil((s.deadline-s.updatedAt)/1000)));s.deadline=null;s.state='review';}else if(focusRemaining(next,at)===0){s.deadline=null;s.remaining=0;s.state='expired';}else return record;break;
  case 'clock-review':session();ensure(s.state==='running','Phiên không đang chạy.');s.remaining=Math.max(1,Math.min(s.duration,command.seconds||focusRemaining(next,s.updatedAt)));s.deadline=null;s.state='review';break;
  case 'review-accept':session();ensure(s.state==='review'&&Number.isInteger(command.seconds)&&command.seconds>=1&&command.seconds<=s.duration,'Chọn phần còn phù hợp trước khi tiếp tục.');s.remaining=command.seconds;s.state='paused';break;
  case 'add5':session();ensure(['ready','paused','running'].includes(s.state)&&s.duration+300<=7200,'Tổng thời lượng tối đa 120 phút.');ensure(s.state!=='running'||focusRemaining(next,at)>0,'Phiên đã đến hạn; hãy xem lại trước.');s.duration+=300;if(s.state==='running')s.deadline+=300000;else s.remaining+=300;break;
  case 'reset':session();ensure(command.confirm===true&&id(command.sessionId)&&command.sessionId!==s.id,'Hãy xác nhận tạo lượt mới.');next.session={...s,id:command.sessionId,state:'ready',remaining:s.duration,deadline:null,startedAt:null,createdAt:at,updatedAt:at};break;
  case 'end':session();ensure(command.confirm===true,'Hãy xác nhận kết thúc phiên.');s.state='ended';s.remaining=0;s.deadline=null;break;
  case 'disconnect-source':ensure(!!s,'Chưa có mục tiêu.');s.source=null;break;
  default:throw new Error('Thao tác đồng hồ chưa được hỗ trợ.');
 }
 if(next.session)next.session.updatedAt=at;
 next.revision++;next.updatedAt=at;next.ops=[...record.ops,command.opId].slice(-32);
 ensure(validFocus(next),'Phiên vượt giới hạn lưu; nội dung trước đó được giữ.');return next;
}
