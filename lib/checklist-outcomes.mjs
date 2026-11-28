import {validLifeRecord} from './life-records.mjs';
import {validTaskDate,validTaskRecord,normalizeTaskText} from './task-records.mjs';
import {occurrenceOnOrBefore} from './everyday-reminders.mjs';

const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const string=(x,max)=>typeof x==='string'&&x.length<=max;
const stamp=x=>Number.isSafeInteger(x)&&x>=0&&x<=8640000000000000;
const kinds=['task','reminder','shopping','meal','room','packing','paper','note'];
const groups={task:'tasks',note:'tasks',reminder:'diary',shopping:'shopping',meal:'pantry',room:'moving',packing:'packing',paper:'papers'};
export const outcomeFingerprint=value=>{let n=2166136261;for(const c of JSON.stringify(value)){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}return (n>>>0).toString(16).padStart(8,'0');};
const spec=(kind,button,extra={})=>({kind,group:groups[kind],button,required:true,...extra});
const actions={
 'day-start-1':spec('task','Chọn việc hôm nay',{today:true}),
 'work-start-2':spec('task','Lưu kết quả cần làm'),
 'study-session-1':spec('task','Chọn phần sẽ học'),
 'study-session-3':spec('note','Ghi điều muốn hiểu'),
 'study-session-4':spec('reminder','Lưu giờ dừng và nghỉ'),
 'close-day-1':spec('task','Chọn việc để mai',{tomorrow:true,decision:true}),
 'close-day-2':spec('reminder','Lưu điều cần nhớ',{tomorrow:true}),
 'weekly-review-2':spec('task','Chọn việc ưu tiên',{multiple:true,limit:3}),
 'weekly-review-3':spec('reminder','Lưu hạn hoặc cuộc hẹn'),
 'weekly-review-4':spec('task','Dời hoặc tạm cất việc',{decision:true}),
 'weekly-reset-5':spec('reminder','Chọn giờ nghỉ'),
 'weekly-rest-1':spec('reminder','Lưu khoảng nghỉ'),
 'weekly-rest-2':spec('note','Ghi điều bạn chọn'),
 'roommates-2':spec('reminder','Lưu lịch việc nhà'),
 'roommates-4':spec('task','Ghi việc và thời điểm'),
 'meal-week-2':spec('meal','Chọn bữa vào Thực đơn',{multiple:true}),
 'meal-week-3':spec('shopping','Thêm món còn thiếu'),
 'quick-meal-3':spec('meal','Chọn món cho bữa này'),
 'quick-meal-1':spec('shopping','Thêm nguyên liệu còn thiếu',{required:false}),
 'view-room-1':spec('room','Lưu tiền thuê và phí'),
 'view-room-5':spec('room','Ghi câu hỏi của phòng',{field:'note'}),
 'view-room-6':spec('room','Ghi hiện trạng của phòng',{field:'note'}),
 'documents-check-2':spec('paper','Lưu ngày trên giấy tờ'),
 'documents-check-3':spec('note','Ghi hồ sơ cần bổ sung'),
 'before-appointment-1':spec('reminder','Lưu hoặc chọn cuộc hẹn'),
 'before-occasion-2':spec('task','Ghi việc cần chuẩn bị'),
 'before-occasion-3':spec('reminder','Lưu điều cần nhớ'),
 'week-ahead-3':spec('task','Ghi việc cần chuẩn bị'),
 'check-due-3':spec('task','Ghi bước chuẩn bị'),
 'interview-3':spec('note','Ghi ví dụ kinh nghiệm'),
 'interview-4':spec('note','Ghi câu hỏi phỏng vấn'),
 'interview-5':spec('reminder','Lưu hoặc chọn lịch phỏng vấn'),
 'care-day-3':spec('note','Ghi người có thể giúp'),
 'care-day-4':spec('note','Ghi điều cần hỏi'),
 'trip-bag-3':spec('packing','Ghi nhận từng món đã xếp',{required:false}),
 'trip-bag-4':spec('packing','Ghi nhận đồ cá nhân đã xếp',{required:false}),
 'before-appointment-2':spec('packing','Ghi nhận món đã xếp',{required:false}),
 'rainy-trip-2':spec('packing','Ghi nhận món đã xếp',{required:false}),
};
const customActions={note:spec('note','Ghi nhớ trong Ghi nhanh',{custom:true,limit:1}),task:spec('task','Tạo việc',{custom:true,limit:1}),reminder:spec('reminder','Đặt lịch',{custom:true,limit:1})};
export function checklistActionSpec(item){
 if(object(item)&&item.action!==undefined)return Object.hasOwn(customActions,item.action)?customActions[item.action]:null;
 const itemId=object(item)?item.id:item;
 return Object.hasOwn(actions,itemId)?actions[itemId]:null;
}
export function validChecklistOutcome(value,item){
 const action=checklistActionSpec(item);
 if(object(item)&&item.action!==undefined&&!Object.hasOwn(customActions,item.action))return false;
 return object(value)&&value.version===1&&kinds.includes(value.kind)&&(!action||action.kind===value.kind)&&stamp(value.savedAt)&&string(value.summary,500)&&!!value.summary.trim()&&Array.isArray(value.targets)&&value.targets.length>=1&&value.targets.length<=(action?.limit||40)&&new Set(value.targets.map(t=>(t?.scope||'')+'|'+t?.id)).size===value.targets.length&&value.targets.every(t=>object(t)&&string(t.id,120)&&!!t.id.trim()&&/^[a-f0-9]{8}$/.test(t.fingerprint)&&(value.kind==='reminder'?validTaskDate(t.scope):value.kind==='packing'?string(t.scope,120)&&!!t.scope.trim():t.scope===undefined));
}
export function checklistActionBaseline(kind,values,tasks){
 const data=groups[kind]==='tasks'?tasks:values[groups[kind]];
 if(Array.isArray(data))return outcomeFingerprint(data);
 const {updatedAt,activity,...rest}=data;
 return outcomeFingerprint(rest);
}
const fold=normalizeTaskText;
const packingIdentity=p=>outcomeFingerprint([p.title||'',p.context,p.templateVersion]);
export function checklistPackingSource(values,context){
 if(context?.kind==='trip'&&context.recordKind==='trip'){
  const trip=values.packing.trips?.find(t=>t.id===context.recordId);
  return trip?{scope:trip.id,name:trip.name,data:trip.data}:null;
 }
 return {scope:'current',name:values.packing.title||'Danh sách đang soạn',data:values.packing};
}
function recordFor(kind,target,values,tasks){
 if(kind==='task'||kind==='note')return tasks.find(t=>t.id===target.id&&!t.deletedAt);
 if(kind==='reminder')return values.diary.reminders.find(t=>t.id===target.id);
 if(kind==='shopping')return values.shopping.items.find(t=>t.id===target.id&&!t.deletedAt);
 if(kind==='meal')return values.pantry.meals.find(t=>t.id===target.id);
 if(kind==='room')return values.moving.rooms.find(t=>t.id===target.id);
 if(kind==='paper')return values.papers.items.find(t=>t.id===target.id&&!t.archived);
 if(kind==='packing'){
  const p=target.scope==='current'?values.packing:values.packing.trips?.find(t=>t.id===target.scope)?.data;
  const r=p?.items.find(t=>t.id===target.id&&t.active);return r?{...r,_packing:packingIdentity(p)}:undefined;
 }
}
function content(kind,r){
 if(kind==='task'||kind==='note')return {text:r.text,notes:r.notes||'',dueOn:r.dueOn||'',promoted:r.promoted,archivedAt:r.archivedAt||0};
 if(kind==='reminder')return {title:r.title,day:r.day,time:r.time,repeat:r.repeat,active:r.active};
 if(kind==='shopping')return {title:r.title,quantity:r.quantity,unit:r.unit,need:r.need};
 if(kind==='meal')return {title:r.title,day:r.day,slot:r.slot||'trua',ingredients:r.ingredients,recipeId:r.recipeId||'',note:r.note};
 if(kind==='room')return {name:r.name,rent:r.rent,utilities:r.utilities,deposit:r.deposit,note:r.note};
 if(kind==='paper')return {title:r.title,expiry:r.expiry,place:r.place};
 return {title:r.title,quantity:r.quantity,note:r.note,packing:r._packing};
}
function target(kind,r,scope){return {id:r.id,fingerprint:outcomeFingerprint(content(kind,r)),...(scope?{scope}:{})};}
function result(kind,records,at,summary,scope){return {version:1,kind,savedAt:at,summary,targets:records.map(r=>target(kind,r,scope))};}
export function checklistOutcomeFromIds(kind,ids,values,tasks,at,summary,scope){
 const records=ids.map(id=>recordFor(kind,{id,scope},values,tasks));
 if(records.some(r=>!r))throw new Error('Chưa tìm thấy bản ghi vừa lưu để liên kết.');
 return result(kind,records,at,summary,scope);
}
function stateOf(kind,r,target,at){
 if(kind==='task')return !r.promoted||r.archivedAt?'held':r.done?'done':'pending';
 if(kind==='note')return r.promoted?(r.archivedAt?'held':r.done?'done':'pending'):'recorded';
 if(kind==='reminder')return !r.active?'held':r.ack>=(target.scope||r.day)?'done':'pending';
 if(kind==='shopping')return r.bought?'done':'pending';
 if(kind==='meal')return r.status==='eaten'?'done':'pending';
 if(kind==='packing')return r.state==='PACKED'?'done':r.state==='NOT_TAKING'||r.state==='AVAILABLE_THERE'?'held':'pending';
 return 'recorded';
}
export function checklistOutcomeView(outcome,values,tasks,{ready=true,conflicts={},at=Date.now()}={}){
 if(!outcome)return null;
 const group=groups[outcome.kind];
 if(!ready||conflicts[group])return {state:!ready?'loading':'conflict',changed:false,pending:0,rows:[],summary:!ready?'Đang mở kết quả đã lưu…':'Có hai bản dữ liệu cần lựa chọn trong công cụ.'};
 const rows=outcome.targets.map(t=>{
  const r=recordFor(outcome.kind,t,values,tasks);
  if(!r)return {id:t.id,scope:t.scope,state:'missing',changed:false,label:'Bản ghi liên kết không có trong dữ liệu hiện tại.'};
  const changed=outcomeFingerprint(content(outcome.kind,r))!==t.fingerprint;
  return {id:t.id,scope:t.scope,state:stateOf(outcome.kind,r,t,at),changed,label:r.text||r.title||r.name,record:r};
 });
 const missing=rows.some(r=>r.state==='missing'),changed=rows.some(r=>r.changed),pending=rows.filter(r=>r.state==='pending').length;
 return {state:missing?'missing':changed?'changed':'live',changed,pending,rows,summary:missing?'Một kết quả không có trong bản đang mở. Kiểm tra công cụ hoặc thiết bị đã lưu trước khi tạo lại.':changed?'Nội dung liên kết đã đổi. Xem bản hiện tại và ghi nhận lại nếu phù hợp.':outcome.summary};
}
export function refreshChecklistOutcome(outcome,values,tasks,at=Date.now()){
 const records=outcome.targets.map(t=>recordFor(outcome.kind,t,values,tasks));
 if(records.some(r=>!r))throw new Error('Mở lại bản ghi liên kết trước khi xác nhận.');
 const labels={task:'việc trong Việc của tôi',note:'ghi chú trong Ghi nhanh',reminder:'lời nhắc trong Lịch',shopping:'món trong Đi chợ',meal:'bữa trong Thực đơn',room:'phòng trong So sánh phòng',paper:'giấy tờ',packing:'món trong Soạn đồ'};
 return {...outcome,savedAt:at,summary:'Đã ghi nhận bản hiện tại của '+records.length+' '+labels[outcome.kind]+'.',targets:records.map((r,i)=>target(outcome.kind,r,outcome.targets[i].scope))};
}
function requireText(value,max,label){if(!string(value,max)||!value.trim())throw new Error('Điền '+label+' (tối đa '+max+' ký tự).');return value.trim();}
function day(value){if(!validTaskDate(value))throw new Error('Chọn ngày hợp lệ.');return value;}
function number(value,max,label){const n=Number(value);if(!Number.isInteger(n)||n<1||n>max)throw new Error(label+' cần từ 1 đến '+max+'.');return n;}
/** Prepare one bounded write. The caller must save it successfully before saving the receipt.
 * @param {{itemId:string,item?:{id:string,action?:'note'|'task'|'reminder'},runId:string,title:string,draft:any,values:any,tasks:any[],context?:any,baseline:string,at?:number}} input
 */
export function prepareChecklistAction({itemId,item=undefined,runId,title,draft,values,tasks,context,baseline,at=Date.now()}){
 if(item&&item.id!==itemId)throw new Error('Mở lại đúng mục checklist trước khi lưu.');
 const action=checklistActionSpec(item||itemId);if(!action)throw new Error('Mục này chỉ ghi nhận kiểm tra trực tiếp.');
 if(!string(runId,90)||!runId.trim()||!stamp(at))throw new Error('Mở lại lượt checklist trước khi lưu.');
 if(baseline!==checklistActionBaseline(action.kind,values,tasks))throw new Error('Dữ liệu công cụ vừa thay đổi. Tải lại bản hiện tại trước khi lưu; nội dung đang điền vẫn được giữ.');
 const {kind,group}=action,source=('Checklist · '+title).slice(0,150);
 const key=input=>'ck-'+outcomeFingerprint([runId,itemId,input])+'-'+outcomeFingerprint([input,itemId,runId]);
 let data,records=[],scope,summary='';
 if(kind==='task'||kind==='note'){
  const selected=draft.recordIds?.length?draft.recordIds:draft.recordId?[draft.recordId]:[];
  if(new Set(selected).size!==selected.length||selected.length>(action.limit||1))throw new Error('Chọn tối đa '+(action.limit||1)+' việc khác nhau.');
  let next=tasks.slice();
  if(selected.length){
   records=selected.map(id=>{const record=next.find(t=>t.id===id&&!t.deletedAt&&!t.archivedAt&&!t.done&&(kind==='note'?!t.promoted:t.promoted));if(!record)throw new Error(kind==='note'?'Ghi chú đã đổi hoặc không còn trong Ghi nhanh. Chọn lại ghi chú hiện tại.':'Việc đã đổi hoặc không còn đang làm. Chọn lại việc hiện tại.');return record;});
   if(kind==='note')summary='Đã liên kết ghi chú đang có trong Ghi nhanh.';
   else if(draft.decision==='park'){records=records.map(r=>({...r,archivedAt:at}));summary='Đã tạm cất '+records.length+' việc trong Việc của tôi.';}
   else if(draft.day){const dueOn=day(draft.day);records=records.map(r=>({...r,dueOn,promoted:true}));summary='Đã chọn '+records.length+' việc cho '+dueOn.split('-').reverse().join('/')+'.';}
   else summary='Đã chọn '+records.length+' việc trong Việc của tôi.';
   next=next.map(r=>records.find(x=>x.id===r.id)||r);
  }else{
   if(action.decision)throw new Error('Chọn việc đang có trước khi dời hoặc tạm cất.');
   const text=requireText(draft.text,kind==='note'?500:150,kind==='note'?'điều muốn ghi':'kết quả cần làm'),dueOn=kind==='task'&&draft.day?day(draft.day):'';
   const id=key([kind,fold(text),dueOn]),prior=next.find(r=>r.id===id)||next.find(r=>!r.deletedAt&&!r.archivedAt&&r.promoted===(kind==='task')&&fold(r.text)===fold(text)&&(r.dueOn||'')===dueOn&&!r.done);
   const record=prior||{id,text,createdAt:new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit'}).format(new Date(at)),promoted:kind==='task',done:false,source,...(dueOn?{dueOn}:{}),...(draft.note?.trim()?{notes:requireText(draft.note,1000,'ghi chú')}:{})};
   if(prior?.deletedAt||prior?.archivedAt||prior?.done)throw new Error('Mục đã xong, đã cất hoặc đã xóa. Mở Việc của tôi trước khi dùng lại.');
   if(prior&&(fold(prior.text)!==fold(text)||(prior.dueOn||'')!==dueOn||prior.promoted!==(kind==='task')))throw new Error('Nội dung của mục đã thay đổi. Mở bản ghi hiện tại trước khi dùng lại.');
   records=[record];if(!prior)next=[record,...next];summary=kind==='note'?'Đã lưu ghi chú trong Ghi nhanh.':'Đã lưu việc trong Việc của tôi; việc chưa được đánh dấu xong.';
  }
  if(next.length>1000||JSON.stringify(next).length>140000||!next.every(validTaskRecord))throw new Error('Khay việc đã đầy hoặc nội dung chưa hợp lệ.');
  data=next;
 }else if(kind==='reminder'){
  const diary=values.diary;
  if(draft.recordId){const record=diary.reminders.find(r=>r.id===draft.recordId&&r.active);if(!record)throw new Error('Lời nhắc không còn hoạt động. Chọn lại trong Lịch.');records=[record];data=diary;}
  else{
   const name=requireText(draft.text,150,'điều cần nhớ'),date=day(draft.day),time=draft.time;
   if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time||''))throw new Error('Chọn giờ hợp lệ.');
   const id=key([fold(name),date,time]),prior=diary.reminders.find(r=>r.id===id)||diary.reminders.find(r=>r.active&&fold(r.title)===fold(name)&&r.day===date&&r.time===time&&r.repeat==='none');
   if(prior&&(!prior.active||fold(prior.title)!==fold(name)||prior.day!==date||prior.time!==time||prior.repeat!=='none'))throw new Error('Lời nhắc này đã tắt hoặc đã đổi. Mở Lịch để kiểm tra trước khi dùng lại.');
   const record=prior||{id,title:name,day:date,time,repeat:'none',active:true,ack:''};records=[record];data=prior?diary:{...diary,updatedAt:at,reminders:[record,...diary.reminders]};
  }
  scope=draft.recordId?day(draft.day):records[0].day;
  if(occurrenceOnOrBefore(records[0],scope)!==scope)throw new Error('Ngày đã chọn không phải một lần của lời nhắc này. Đối chiếu ngày lặp trong Lịch.');
  summary='Đã lưu trong Lịch: '+records[0].title+' · '+scope.split('-').reverse().join('/')+', '+records[0].time+'.';
 }else if(kind==='shopping'){
  if(!Array.isArray(draft.lines)||!draft.lines.length||draft.lines.length>20)throw new Error('Điền từ 1 đến 20 món cần mua.');
  const seen=new Set(),items=values.shopping.items.slice();
  for(const line of draft.lines){const name=requireText(line.title,120,'tên món'),quantity=number(line.quantity,999,'Số lượng'),unit=requireText(line.unit,30,'đơn vị'),identity=fold(name)+'|'+fold(unit);if(seen.has(identity))throw new Error('Mỗi món và đơn vị chỉ ghi một dòng.');seen.add(identity);
   const id=key(identity),prior=items.find(r=>r.id===id)||items.find(r=>!r.deletedAt&&!r.bought&&fold(r.title)===fold(name)&&fold(r.unit)===fold(unit));
   if(prior?.deletedAt||prior?.bought)throw new Error('Món '+name+' đã mua hoặc đã xóa. Kiểm tra Đi chợ trước khi thêm lại.');
   if(prior&&(fold(prior.title)!==fold(name)||fold(prior.unit)!==fold(unit)))throw new Error('Món đã lưu có nội dung khác. Mở Đi chợ để kiểm tra trước khi thêm lại.');
   // An existing amount is never added to or overwritten by a second click.
   const record=prior||{id,title:name,quantity,unit,price:'',need:'soon',bought:false,source};if(!prior)items.push(record);records.push(record);
  }
  data={...values.shopping,items,updatedAt:at};summary='Đã giữ '+records.length+' món trong Đi chợ; chưa đánh dấu đã mua.';
 }else if(kind==='meal'){
  const name=requireText(draft.text,120,'tên món'),date=day(draft.day),slot=draft.slot;
  if(!['sang','trua','toi','phu'].includes(slot))throw new Error('Chọn bữa sáng, trưa, tối hoặc phụ.');
  const id=key([fold(name),date,slot]),prior=values.pantry.meals.find(m=>m.id===id)||values.pantry.meals.find(m=>fold(m.title)===fold(name)&&m.day===date&&(m.slot||'trua')===slot);
  if(prior&&(fold(prior.title)!==fold(name)||prior.day!==date||(prior.slot||'trua')!==slot))throw new Error('Bữa đã lưu có nội dung khác. Mở Thực đơn để kiểm tra trước khi dùng lại.');
  const record=prior||{id,title:name,day:date,slot,status:'planned',ingredients:(draft.ingredients||'').slice(0,1000),note:(draft.note||'').slice(0,1000),...(draft.recipeId?{recipeId:requireText(draft.recipeId,80,'mã công thức')}:{})};records=[record];data=prior?values.pantry:{...values.pantry,updatedAt:at,meals:[...values.pantry.meals,record]};summary=prior?.status==='eaten'?'Bữa '+name+' đã có trong Thực đơn; bạn đã xác nhận ăn trong Ăn uống.':'Đã lưu '+name+' vào Thực đơn ngày '+date.split('-').reverse().join('/')+'; chưa xác nhận đã ăn.';
 }else if(kind==='room'){
  const selected=context?.kind==='room'&&context.recordKind==='room'?context.recordId:draft.recordId,prior=values.moving.rooms.find(r=>r.id===selected);
  if(selected&&!prior)throw new Error('Phòng liên kết không còn trong So sánh phòng. Chọn lại phòng trước khi lưu.');
  const name=prior?.name||requireText(draft.text,80,'tên phòng'),id=prior?.id||key(fold(name));
  const existing=prior||values.moving.rooms.find(r=>r.id===id)||values.moving.rooms.find(r=>fold(r.name)===fold(name));
  if(existing&&!prior)throw new Error('Phòng đã có trong danh sách. Chọn phòng đó để cập nhật.');
  const rent=draft.rent??prior?.rent??'',utilities=draft.utilities??prior?.utilities??'',deposit=draft.deposit??prior?.deposit??'',note=draft.note??prior?.note??'';
  if(!string(rent,11)||!/^\d*$/.test(rent)||!string(utilities,11)||!/^\d*$/.test(utilities)||!string(deposit,11)||!/^\d*$/.test(deposit)||!string(note,1500))throw new Error('Tiền thuê, tổng phí và cọc dùng số; ghi chú tối đa 1.500 ký tự.');
  if(action.field==='note'?!note.trim():!rent.trim())throw new Error(action.field==='note'?'Ghi điều đã hỏi hoặc quan sát.':'Điền tiền thuê đã hỏi. Phí chưa biết có thể để trống.');
  const record=prior?{...prior,rent,utilities,deposit,note}:{id,name,area:'',rent,utilities,deposit,travel:'',minutes:'',ratings:Object.fromEntries(['commute','privacy','noise','facilities','access','condition'].map(k=>[k,'unknown'])),note};records=[record];data={...values.moving,updatedAt:at,rooms:prior?values.moving.rooms.map(r=>r.id===id?record:r):[...values.moving.rooms,record]};summary='Đã cập nhật '+name+' trong So sánh phòng.';
 }else if(kind==='packing'){
  const sourcePacking=checklistPackingSource(values,context);if(!sourcePacking)throw new Error('Chuyến đi không còn trong Soạn đồ.');
  const p=sourcePacking.data,record=p.items.find(i=>i.id===draft.recordId&&i.active&&i.round!==2);
  if(!record)throw new Error('Chọn đúng một món đang mang trong chuyến này.');
  if(draft.confirmPacked!==true)throw new Error('Xác nhận bạn đã xếp món đã chọn.');
  const packed={...record,state:'PACKED',edited:true},next={...p,updatedAt:at,ready:false,items:p.items.map(i=>i.id===packed.id?packed:i)};
  scope=sourcePacking.scope;records=[{...packed,_packing:packingIdentity(next)}];data=scope==='current'?next:{...values.packing,updatedAt:at,trips:values.packing.trips.map(t=>t.id===scope?{...t,data:next}:t)};summary='Bạn xác nhận đã xếp '+packed.title+' · '+sourcePacking.name+'.';
 }else if(kind==='paper'){
  const record=values.papers.items.find(p=>p.id===draft.recordId&&!p.archived);if(!record)throw new Error('Chọn giấy tờ đang lưu.');
  const expiry=day(draft.day);if(draft.confirmDate!==true)throw new Error('Đối chiếu ngày với giấy tờ trước khi lưu.');
  const next={...record,expiry};records=[next];data={...values.papers,updatedAt:at,items:values.papers.items.map(p=>p.id===next.id?next:p)};summary='Đã lưu ngày '+expiry.split('-').reverse().join('/')+' cho '+record.title+'; chưa tạo lời nhắc.';
 }
 if(group!=='tasks'&&!validLifeRecord('ttl-life-'+group+'-v1',data))throw new Error('Công cụ đã đầy hoặc dữ liệu chưa hợp lệ. Nội dung đang điền vẫn được giữ.');
 return {group,data,outcome:result(kind,records,at,summary,scope)};
}
export function mergeChecklistOutcome(previous,next,itemId,replace=false){
 const action=checklistActionSpec(itemId);
 if(replace||!previous||previous.kind!==next.kind||!action?.multiple&&next.kind!=='packing')return next;
 const targets=[...previous.targets.filter(t=>!next.targets.some(n=>n.id===t.id&&n.scope===t.scope)),...next.targets];
 if(targets.length>Math.min(40,action?.limit||40))throw new Error('Lượt này đã đủ số mục có thể liên kết. Mở công cụ để xem các mục đã lưu.');
 return {...next,targets,summary:next.kind==='meal'?'Đã lưu '+targets.length+' bữa trong Thực đơn; chưa xác nhận đã ăn.':next.kind==='task'?'Đã chọn '+targets.length+' việc ưu tiên trong Việc của tôi.':next.summary};
}
export function checklistOutcomeCounts(run,values,tasks,options={}){
 const counts={saved:0,pending:0,missing:0,changed:0,required:0,unresolved:0},saved=new Set(),pending=new Set(),missing=new Set(),changed=new Set(),unresolved=new Set();
 for(const item of run?.items||[]){
  const action=checklistActionSpec(item);
  const needsResult=action?.required&&item.state!=='not_applicable'&&!item.outcome;
  if(needsResult)counts.required++;
  if(!item.outcome){if(needsResult||['needs_action','waiting'].includes(item.state))unresolved.add('item:'+item.id);continue;}
  for(const t of item.outcome.targets)saved.add(groups[item.outcome.kind]+':'+(t.scope||'')+':'+t.id);
  const view=checklistOutcomeView(item.outcome,values,tasks,options);
  for(const row of view.rows){const key=groups[item.outcome.kind]+':'+(row.scope||'')+':'+row.id;if(row.state==='pending')pending.add(key);if(row.state==='missing')missing.add(key);if(row.changed)changed.add(key);if(row.state==='pending'||row.state==='missing'||row.changed)unresolved.add(key);}
  if(!view.rows.length&&view.state!=='live'||['needs_action','waiting'].includes(item.state)&&!view.pending)unresolved.add('item:'+item.id);
 }
 counts.saved=saved.size;counts.pending=pending.size;counts.missing=missing.size;counts.changed=changed.size;counts.unresolved=unresolved.size;
 return counts;
}
