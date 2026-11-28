import {validTaskDate} from './task-records.mjs';
import {readAmount} from './everyday-math.mjs';
/** @type {Record<string,string>} */
export const HOUSING_TOPICS={exit:'Lối ra',rules:'Nội quy sinh hoạt',inventory:'Phòng và đồ',dayNight:'Ngày và tối',light:'Ánh sáng, thông gió',kitchen:'Chỗ nấu ăn',commute:'Đi lại'};
/** @type {Record<string,string>} */
export const HOUSING_RESULTS={notChecked:'Chưa kiểm tra',recorded:'Đã ghi nhận',needsClarification:'Còn cần làm rõ',issue:'Có vấn đề cần xem lại'};
/** @type {Record<string,string>} */
export const HOUSING_SOURCES={selfObserved:'Tự quan sát',landlordSaid:'Bên cho thuê nói',document:'Tài liệu'};
/** @type {Record<string,string>} */
export const HOUSING_REPLIES={selfRecorded:'Tự ghi nhận',drafted:'Đã soạn nội dung',sent:'Tôi đã gửi',replied:'Đã nhận phản hồi',differentViews:'Còn khác ý'};
/** @type {Record<string,string>} */
export const HOUSING_TERMS={parties:'Bên giao dịch và quyền cho thuê',duration:'Phòng và thời hạn',money:'Tiền, cọc và điều kiện hoàn',priceChange:'Điều kiện thay đổi giá',repairs:'Thiết bị và sửa chữa',rules:'Sinh hoạt và kết thúc'};
export const validHousingTarget=v=>!!v&&typeof v==='object'&&!Array.isArray(v)&&['room','visit','observation','commute','question','lease','session','inventory','meter'].includes(v.kind)&&typeof v.id==='string'&&/^[a-zA-Z0-9:_-]{1,120}$/.test(v.id);
export const HOUSING_KINDS=['visit','observation','commute','question','lease','session','inventory','meter'];
/** @param {import('./moving.ts').Moving} m @returns {import('./housing-types.ts').HousingState} */
export const housingView=m=>m.housing||{version:1,stage:'search',compareIds:[],records:[],drafts:[]};
/** @param {Partial<import('./moving.ts').Room>} r @returns {import('./housing-types.ts').HousingRoomReview} */
export const roomReview=r=>r.review||{sourceUrl:'',sourceNote:'',contactAlias:'',status:'considering',monthlyExtras:[]};
/** @param {import('./moving.ts').MoveCost} c @returns {import('./housing-types.ts').HousingLedger} */
export const housingLedger=c=>c.ledger||{revision:0,roomId:'',depositRef:'',initial:true,legacySettled:c.settled,payments:[],deductions:[]};
const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x),text=(x,n)=>typeof x==='string'&&x.length<=n,id=x=>text(x,120)&&!!x.trim(),day=x=>x===''||validTaskDate(x),num=(x,max=99999999999)=>Number.isSafeInteger(x)&&x>=0&&x<=max,nullable=x=>x===null||num(x),one=(x,options)=>Object.hasOwn(options,x),strEnum=(x,a)=>a.includes(x);
const rows=(x,max,check)=>Array.isArray(x)&&x.length<=max&&x.every(r=>check(r))&&new Set(x.map(r=>r.id)).size===x.length;
export function safeHousingUrl(url){if(url==='')return true;try{const u=new URL(url);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password&&url.length<=1500;}catch{return false;}}
export function validRoomReview(r){return obj(r)&&safeHousingUrl(r.sourceUrl)&&text(r.sourceNote,1000)&&text(r.contactAlias,120)&&strEnum(r.status,['considering','parked'])&&rows(r.monthlyExtras,12,x=>obj(x)&&id(x.id)&&text(x.title,100)&&typeof x.amount==='string'&&/^\d{0,11}$/.test(x.amount));}
export function validHousingLedger(l){return obj(l)&&num(l.revision,Number.MAX_SAFE_INTEGER)&&text(l.roomId,120)&&text(l.depositRef,120)&&typeof l.initial==='boolean'&&typeof l.legacySettled==='boolean'&&rows(l.payments,80,p=>obj(p)&&id(p.id)&&validTaskDate(p.day)&&num(p.amountVnd)&&p.amountVnd>0&&text(p.note,800))&&rows(l.deductions,40,d=>deduction(d)&&(!d.history||Array.isArray(d.history)&&d.history.length<=12&&d.history.every(deduction)));}
const deduction=d=>obj(d)&&id(d.id)&&day(d.day)&&text(d.title,120)&&!!d.title.trim()&&nullable(d.amountVnd)&&strEnum(d.status,['proposed','agreed','disputed'])&&text(d.note,1000);
export const validHousingKitchen=k=>obj(k)&&strEnum(k.stove,['unknown','induction','gas','radiant','none'])&&strEnum(k.allowed,['unknown','yes','no'])&&strEnum(k.cold,['unknown','yes','no'])&&strEnum(k.burners,['unknown',1,2]);
const term=t=>obj(t)&&one(t.key,HOUSING_TERMS)&&text(t.note,2000)&&one(t.result,HOUSING_RESULTS)&&one(t.source,HOUSING_SOURCES);
function snapshot(r){const copy={...r};delete copy.history;return copy;}
export function validHousingRecord(r,history=true){
 if(!obj(r)||!id(r.id)||!strEnum(r.kind,HOUSING_KINDS)||!id(r.roomId)||!num(r.revision,Number.MAX_SAFE_INTEGER)||!num(r.updatedAt,Number.MAX_SAFE_INTEGER))return false;
 if(r.history!==undefined&&(!history||!Array.isArray(r.history)||r.history.length>12||!r.history.every(s=>s.id===r.id&&s.kind===r.kind&&s.roomId===r.roomId&&validHousingRecord(s,false))))return false;
 const common=()=>text(r.note,2000),reply=()=>one(r.reply,HOUSING_REPLIES)&&text(r.replyNote,1500),follow=()=>typeof r.follow==='boolean';
 if(r.kind==='visit')return day(r.day)&&strEnum(r.period,['day','evening'])&&text(r.companion,120)&&common()&&follow()&&uuid(r.reminderId);
 if(r.kind==='observation')return text(r.visitId,120)&&one(r.topic,HOUSING_TOPICS)&&one(r.result,HOUSING_RESULTS)&&one(r.source,HOUSING_SOURCES)&&day(r.day)&&common()&&reply()&&follow()&&(r.kitchen===undefined||validHousingKitchen(r.kitchen));
 if(r.kind==='commute')return day(r.day)&&text(r.visitId,120)&&strEnum(r.direction,['out','back'])&&/^$|^([01]\d|2[0-3]):[0-5]\d$/.test(r.time)&&text(r.mode,80)&&(r.minutes===null||num(r.minutes,1440))&&common();
 if(r.kind==='question')return text(r.title,200)&&!!r.title.trim()&&day(r.day)&&common()&&one(r.source,HOUSING_SOURCES)&&strEnum(r.status,['open','answered','differentViews'])&&follow()&&uuid(r.reminderId);
 if(r.kind==='lease')return text(r.draftRef,1500)&&text(r.version,120)&&day(r.day)&&strEnum(r.status,['noDraft','reading','questions','recorded'])&&Array.isArray(r.terms)&&r.terms.length===6&&new Set(r.terms.map(t=>t.key)).size===6&&r.terms.every(term)&&common();
 if(r.kind==='session')return strEnum(r.sessionKind,['moveIn','moveOut'])&&day(r.day)&&reply()&&common()&&text(r.originalSessionRef,120)&&follow()&&(r.legacyRef===undefined||r.legacyRef===true);
 if(r.kind==='inventory')return id(r.sessionId)&&text(r.sourceRecordId,120)&&text(r.label,160)&&!!r.label.trim()&&(r.quantity===null||num(r.quantity,9999))&&strEnum(r.owner,['unknown','landlord','previousTenant','mine','shared'])&&strEnum(r.included,['unknown','yes','no'])&&text(r.condition,2000)&&text(r.originalPlace,1500)&&reply()&&typeof r.needToBuy==='boolean';
 if(r.kind==='meter')return id(r.sessionId)&&strEnum(r.meterKind,['electricity','water'])&&day(r.day)&&(r.reading===null||typeof r.reading==='number'&&Number.isFinite(r.reading)&&r.reading>=0&&r.reading<=1e12)&&r.unit===(r.meterKind==='electricity'?'kWh':'m³')&&common();
 return false;
}
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(x);
export function validHousingDraft(d){
 if(!obj(d)||!id(d.id)||!id(d.recordId)||!strEnum(d.kind,[...HOUSING_KINDS,'room','cost','payment','deduction','plan','legacy'])||!text(d.baseline,18000)||!text(d.data,22000)||!num(d.at,Number.MAX_SAFE_INTEGER))return false;
 try{const v=JSON.parse(d.data);if(!obj(v)||v.id!==d.recordId||Object.keys(v).length>60)return false;
  if(d.kind==='room')return ['name','area','rent','utilities','travel','deposit','minutes','note'].every(k=>text(v[k],k==='note'?1500:200))&&obj(v.ratings)&&['commute','privacy','noise','facilities','access','condition'].every(k=>strEnum(v.ratings[k],['yes','no','unknown']))&&(v.review===undefined||validRoomReview(v.review));
  if(d.kind==='cost')return text(v.title,120)&&text(v.amount,80)&&strEnum(v.kind,['expense','deposit','refund'])&&day(v.day)&&typeof v.settled==='boolean'&&(v.ledger===undefined||validHousingLedger(v.ledger));
  if(d.kind==='payment'||d.kind==='deduction')return id(v.costId)&&day(v.day)&&(v.amountVnd===null||typeof v.amountVnd==='number'&&Number.isFinite(v.amountVnd)||text(v.amountVnd,80))&&text(v.note,2000)&&(d.kind==='payment'?typeof v.confirmed==='boolean':text(v.title,120)&&strEnum(v.status,['proposed','agreed','disputed']));
  if(d.kind==='plan')return text(v.title,100)&&day(v.day)&&text(v.buy,2000);
  if(d.kind==='legacy')return text(v.title,200)&&text(v.note,1500)&&typeof v.done==='boolean';
  if(v.kind!==d.kind)return false;const copy={...v};for(const key of ['minutes','quantity','reading'])if(key in copy){if(copy[key]!==null&&typeof copy[key]!=='number'&&!text(copy[key],80))return false;copy[key]=null;}if(copy.kind==='question'&&!copy.title)copy.title='Bản nháp';if(copy.kind==='inventory'&&!copy.label)copy.label='Bản nháp';return validHousingRecord(copy);
 }catch{return false;}
}
export function validHousing(h){return obj(h)&&h.version===1&&strEnum(h.stage,['search','visit','sign','receive'])&&Array.isArray(h.compareIds)&&h.compareIds.length<=2&&h.compareIds.every(id)&&new Set(h.compareIds).size===h.compareIds.length&&rows(h.records,360,validHousingRecord)&&rows(h.drafts,12,validHousingDraft);}
export function housingSeed(kind,id,roomId='',sessionId='',dayValue='',reminderId=''){
 const r={id,kind,roomId,revision:0,updatedAt:0};
 const common={note:'',day:dayValue},reply={reply:'selfRecorded',replyNote:''};
 const fields={visit:{...common,period:'day',companion:'',follow:false,reminderId},observation:{...common,...reply,visitId:'',topic:'exit',result:'notChecked',source:'selfObserved',follow:false},commute:{...common,visitId:'',direction:'out',time:'',mode:'',minutes:null},question:{...common,title:'',source:'selfObserved',status:'open',follow:false,reminderId},lease:{...common,status:'noDraft',draftRef:'',version:'',terms:Object.keys(HOUSING_TERMS).map(key=>({key,note:'',result:'notChecked',source:'document'}))},session:{...common,...reply,sessionKind:'moveIn',originalSessionRef:'',follow:false},inventory:{...reply,sessionId,sourceRecordId:'',label:'',quantity:null,owner:'unknown',included:'unknown',condition:'',originalPlace:'',needToBuy:false},meter:{...common,sessionId,meterKind:'electricity',reading:null,unit:'kWh'}};
 return {...r,...fields[kind]};
}
export function housingMonthly(room){const a=[room.rent,room.utilities,room.travel,...roomReview(room).monthlyExtras.map(x=>x.amount)].map(readAmount);let known=0;for(const x of a)if(x!==null)known+=x;return {known,unknown:a.filter(x=>x===null).length};}
export function housingOutstanding(cost){const l=housingLedger(cost),amount=readAmount(cost.amount),paid=l.payments.reduce((s,p)=>s+p.amountVnd,0);return {amount,paid,legacySettled:l.legacySettled,remaining:l.legacySettled?0:amount===null?null:Math.max(0,amount-paid)};}
export function housingDeposit(m,cost){const l=housingLedger(cost),given=l.payments.length?l.payments.reduce((s,p)=>s+p.amountVnd,0):l.legacySettled?readAmount(cost.amount):0;const refunds=m.costs.filter(c=>c.kind==='refund'&&housingLedger(c).depositRef===cost.id);let received=0,unknownReceived=false;for(const c of refunds){const r=housingOutstanding(c);if(r.legacySettled){if(r.amount===null)unknownReceived=true;else received+=r.amount;}else received+=r.paid;}
 const agreed=l.deductions.filter(d=>d.status==='agreed'),unknownDeduction=agreed.some(d=>d.amountVnd===null),deducted=agreed.reduce((s,d)=>s+(d.amountVnd??0),0);
 return {given,received:unknownReceived?null:received,deducted,remaining:given===null||unknownReceived||unknownDeduction?null:Math.max(0,given-deducted-received),disputed:l.deductions.filter(d=>d.status!=='agreed')};}
export function housingOpenItems(m,roomId){const r=m.rooms.find(r=>r.id===roomId);if(!r)return ['Nguồn phòng không còn'];const h=housingView(m),obs=h.records.filter(x=>x.roomId===roomId&&x.kind==='observation'),lease=h.records.find(x=>x.roomId===roomId&&x.kind==='lease');const out=[];for(const k of ['exit','inventory','kitchen']){const latest=obs.filter(x=>x.topic===k).sort((a,b)=>b.updatedAt-a.updatedAt)[0];if(!latest||latest.result!=='recorded')out.push(HOUSING_TOPICS[k]+': còn cần hỏi hoặc kiểm tra');}if(r.deposit==='')out.push('Tiền cọc chưa rõ');for(const k of ['parties','money','priceChange'])if(!lease||lease.terms.find(t=>t.key===k)?.result!=='recorded')out.push(HOUSING_TERMS[k]+': chưa rõ');for(const q of h.records.filter(x=>x.kind==='question'&&x.roomId===roomId&&x.status!=='answered'))out.push(q.title);return out;}
const fail=message=>{throw new Error(message);};
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
/** Atomic commands. No mutation or inferred migration. Baselines refer to the record the user reviewed. */
export function housingChange(m,command,at=Date.now()){
 const h=housingView(m);let next={...m,housing:{...h,records:[...h.records],drafts:[...h.drafts]},updatedAt:at};
 if(command.type==='draft'){const d=command.draft;if(!validHousingDraft(d))fail('Bản nháp chưa đúng định dạng. Giữ trang mở và tải bản đang nhập.');next.housing.drafts=[...h.drafts.filter(x=>x.id!==d.id),d];}
 else if(command.type==='preferences'){if(command.stage)next.housing.stage=command.stage;if(command.compareIds)next.housing.compareIds=command.compareIds;}
 else if(command.type==='room'){
  const r=command.value,old=m.rooms.find(x=>x.id===r.id);if(JSON.stringify(old||null)!==command.baseline)fail('Phòng đã đổi sau khi mở. Bản đang nhập được giữ; tải lại nguồn để đối chiếu.');if(!r.name?.trim()||!validRoomReview(roomReview(r))||!old&&m.rooms.length>=6)fail('Kiểm tra tên, đường dẫn và giới hạn 6 phòng.');next.rooms=old?m.rooms.map(x=>x.id===r.id?r:x):[...m.rooms,r];
 }else if(command.type==='record'){
  const value=command.value,old=h.records.find(x=>x.id===value.id);if(JSON.stringify(old||null)!==command.baseline)fail('Bản gốc đã đổi. Bản đang nhập vẫn được giữ để đối chiếu.');if(!m.rooms.some(x=>x.id===value.roomId))fail('Phòng gốc không còn; chưa thể lưu bản ghi vào phòng khác.');if(old&&(old.kind!==value.kind||old.roomId!==value.roomId||old.sessionId!==value.sessionId))fail('Không đổi nguồn của một bản ghi đã lưu.');
  if(value.kind==='session'){if(old&&old.sessionKind!==value.sessionKind)fail('Nhận và trả là hai đợt riêng; hãy tạo đợt mới.');if(value.originalSessionRef){const parent=h.records.find(x=>x.id===value.originalSessionRef&&x.kind==='session'&&x.roomId===value.roomId&&x.sessionKind==='moveIn');if(value.sessionKind!=='moveOut'||!parent||parent.id===value.id)fail('Chọn đúng bản nhận phòng để đối chiếu.');}}
  if(['inventory','meter'].includes(value.kind)&&!h.records.some(x=>x.id===value.sessionId&&x.kind==='session'&&x.roomId===value.roomId))fail('Đợt bàn giao gốc không còn.');
  if(value.visitId&&!h.records.some(x=>x.id===value.visitId&&x.kind==='visit'&&x.roomId===value.roomId))fail('Lần xem được chọn không còn.');
  if(value.sourceRecordId&&!h.records.some(x=>x.id===value.sourceRecordId&&x.kind==='inventory'&&x.roomId===value.roomId&&x.id!==value.id))fail('Tài sản đối chiếu không còn.');
  const history=old?.history||[];if(old&&history.length>=12)fail('Đã có 12 phiên bản. Xuất bản này và tạo bản ghi mới để giữ lịch sử.');const r={...value,revision:(old?.revision||0)+1,updatedAt:at,...(old?{history:[...history,snapshot(old)]}:{})};if(!validHousingRecord(r))fail('Kiểm tra các trường, số tiền, ngày và độ dài nội dung.');next.housing.records=old?h.records.map(x=>x.id===r.id?r:x):[...h.records,r];
 }else if(command.type==='cost'){
  const c=command.value,old=m.costs.find(x=>x.id===c.id);if(JSON.stringify(old||null)!==command.baseline)fail('Khoản gốc đã đổi. Giữ bản đang nhập và đối chiếu lại.');const ledger=housingLedger(old||c);if(old&&(ledger.payments.length||ledger.legacySettled)&&(c.amount!==old.amount||c.kind!==old.kind))fail('Khoản đã có thanh toán được giữ nguyên số tiền và loại. Hãy thêm khoản điều chỉnh riêng.');next.costs=old?m.costs.map(x=>x.id===c.id?c:x):[...m.costs,c];
 }else if(command.type==='payment'||command.type==='deduction'){
  const old=m.costs.find(x=>x.id===command.costId);if(!old)fail('Khoản gốc không còn.');const l=housingLedger(old),v=command.value;if(command.type==='payment'&&l.payments.some(p=>p.id===v.id))return m;
  if(command.baseline!==JSON.stringify(old))fail('Khoản đã đổi sau khi mở. Bản đang nhập vẫn được giữ.');if(l.legacySettled&&command.type==='payment')fail('Khoản cũ đã hoàn tất không tạo thêm lịch sử thanh toán.');let ledger={...l,revision:l.revision+1};
  if(command.type==='payment')ledger.payments=[...l.payments,v];else {const d=l.deductions.find(d=>d.id===v.id);if(d?.history?.length>=12)fail('Đã đủ 12 phiên bản khấu trừ.');const value={...v,...(d?{history:[...(d.history||[]),snapshot(d)]}:{})};ledger.deductions=d?l.deductions.map(d=>d.id===v.id?value:d):[...l.deductions,value];}
  if(!validHousingLedger(ledger))fail('Kiểm tra ngày thực trả/nhận và số tiền nguyên dương.');next.costs=m.costs.map(c=>c.id===old.id?{...c,ledger}:c);
 }else if(command.type==='removeRoom'){next.rooms=m.rooms.filter(r=>r.id!==command.id);next.selected=m.selected===command.id?'':m.selected;next.housing.compareIds=h.compareIds.filter(id=>id!==command.id);}
 else if(command.type==='plan'){if(command.baseline!==JSON.stringify({title:m.title,day:m.day,buy:m.buy}))fail('Kế hoạch đã đổi; bản đang nhập được giữ.');next={...next,title:command.value.title,day:command.value.day,buy:command.value.buy};}
 else fail('Chưa nhận ra thao tác.');
 if(command.draftKey)next.housing.drafts=next.housing.drafts.filter(d=>d.id!==command.draftKey);
 if(!validHousing(next.housing)||JSON.stringify(next).length>140000)fail('Dung lượng hồ sơ đã đầy hoặc dữ liệu chưa hợp lệ. Xuất bản sao trước khi lưu thêm.');return next;
}
export function housingMessage(m,roomId,sessionId=''){const r=m.rooms.find(r=>r.id===roomId);if(!r)return '';const h=housingView(m),session=h.records.find(x=>x.id===sessionId&&x.kind==='session');const qs=h.records.filter(x=>x.roomId===roomId&&x.kind==='question'&&x.status!=='answered').map(x=>'• '+x.title);const items=session?h.records.filter(x=>x.kind==='inventory'&&x.sessionId===session.id).map(x=>'• '+x.label+': '+(x.condition||'Chưa ghi hiện trạng')+'; '+HOUSING_REPLIES[x.reply]):[];return `Chào anh/chị, em muốn hỏi và đối chiếu thêm về ${r.name}.\n${session?'Bản ghi '+(session.sessionKind==='moveIn'?'nhận':'trả')+' phòng ngày '+(session.day||'chưa chốt')+'\n'+items.join('\n'):qs.length?qs.join('\n'):'Anh/chị cho em xin dự thảo hợp đồng, các khoản tháng, điều kiện cọc, nội quy và danh sách đồ được giao để đọc trước nhé.'}\nAnh/chị xem giúp phần còn thiếu hoặc khác ý. Em cảm ơn.`;}
