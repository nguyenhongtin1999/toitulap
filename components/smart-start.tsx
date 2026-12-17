'use client';
import {useEffect,useId,useRef,useState,type RefObject} from 'react';
import {Bell,Check,Backpack,WalletCards,ShoppingBasket,FileText,House,ListTodo,Zap,Mic,X,Copy,Download,RotateCcw,ChevronDown,SquarePen,Info} from 'lucide-react';
import {LifeSaveStatus,useLife} from './life-workspace';
import {LifeDialog} from './life-dialog';
import {downloadText} from './everyday-shared';
import {nextActions,prepareQuickAction,quickBill,suggestQuickEnvelope} from '../lib/quick-start.mjs';
import {quickSavedDestination,quickReceiptLabel,quickCopyReceipt} from '../lib/quick-receipt.mjs';
import {sameQuickWrite,addQuickExpense,addQuickReminder,addQuickShopping,startQuickPacking,saveQuickBill,hasBillContent,quickPreparationErrors,type PreparedQuick,type QuickRoute,type QuickField} from '../lib/quick-actions';
import {activeBudget} from '../lib/wallet-budget.mjs';
import {assistantApp} from '../lib/assistant-catalog.mjs';
import {HOME_PLANS,patchPacking,resolvePacking,type LifeGroup,type LifeValues} from '../lib/life-tools';
import {money,uid,type Reminder} from '../lib/everyday';
import {reminderCalendar} from '../lib/everyday-reminders.mjs';
import {applyTaskAction,undoTaskAction,type PersonalTask,type TaskUndo} from '../lib/task-board';
import {normalizeTaskText} from '../lib/task-records.mjs';

type Props={tasks:PersonalTask[];onTasks:(items:PersonalTask[])=>boolean;onOpen:(action:QuickRoute)=>void;now:Date;ready:boolean;input:string;onInput:(value:string)=>void;inputRef?:RefObject<HTMLInputElement|null>;onVoice?:()=>void;listening?:boolean;assistant?:boolean;request?:{text:string;at:number};embedded?:boolean;presentation?:'inline'|'preview';onDismiss?:()=>void;retained?:SmartStartState;onRetain?:(state:SmartStartState)=>void};
type Next={id:string;kind:string;recordId?:string;occurrence?:string;title:string;reason:string;label:string;appId:string};
type Undo={kind:'tasks';value:TaskUndo}|{kind:'life';group:LifeGroup;before:LifeValues[LifeGroup];after:LifeValues[LifeGroup]};
export type SmartStartState={prepared:PreparedQuick|null;error:string;status:string;saved:boolean;undo:Undo|null;savedReminder:Reminder|null;savedRoute?:QuickRoute|null};
const icons:Record<string,typeof Bell>={reminder:Bell,task:ListTodo,note:FileText,bill:WalletCards,expense:WalletCards,packing:Backpack,money:WalletCards,shopping:ShoppingBasket,home:House,writing:FileText};
const groups:Partial<Record<PreparedQuick['kind'],LifeGroup>>={reminder:'diary',bill:'finance',expense:'finance',packing:'packing',home:'home',writing:'writing',shopping:'shopping'};
const repeatLabels={none:'Một lần',daily:'Mỗi ngày',weekly:'Mỗi tuần',monthly:'Mỗi tháng'};
// Mẫu 121: bản chuẩn bị trong trò chuyện dạng thẻ, sửa ngay ngày giờ, lưu bằng một nút.
const DRAFT_CARD:Partial<Record<PreparedQuick['kind'],{art:string;app:string;save:string}>>={
 reminder:{art:'/fix-art/t-alarm.webp',app:'Lịch',save:'Lưu vào Lịch'},task:{art:'/fix-art/t-planner.webp',app:'Việc',save:'Lưu vào Việc'},
 note:{art:'/fix-art/t-notepad.webp',app:'Ghi nhanh',save:'Lưu ghi chú'},shopping:{art:'/fix-art/t-groceries.webp',app:'Cần mua',save:'Thêm vào Cần mua'},
 writing:{art:'/writing-art/messages-v1.webp',app:'Soạn lời',save:'Sao chép'},
 // N2: ghi chi ngay trong trò chuyện.
 expense:{art:'/fix-art/t-shared-bill.webp',app:'Ví',save:'Lưu vào Ví'},
};
const DRAFT_REPEAT={none:'Không',daily:'Mỗi ngày',weekly:'Mỗi tuần',monthly:'Mỗi tháng'};
const WEEKDAY=['Chủ nhật','Thứ hai','Thứ ba','Thứ tư','Thứ năm','Thứ sáu','Thứ bảy'];
const draftDay=(day:string,now:Date)=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(day))return '';const d=new Date(day+'T12:00:00Z');if(Number.isNaN(d.getTime()))return '';const year=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric'}).format(now);return WEEKDAY[d.getUTCDay()]+', '+day.slice(8,10)+'/'+day.slice(5,7)+(day.slice(0,4)===year?'':'/'+day.slice(0,4));};
const openPicker=(input:HTMLInputElement|HTMLSelectElement)=>{try{(input as HTMLInputElement).showPicker?.();}catch{/* Không phải trình duyệt nào cũng mở bằng lệnh. */}};

export function SmartStart(props:Props){
 const {tasks,onTasks,onOpen,now,ready,input,onInput,inputRef,onVoice,listening,assistant,request,embedded,onDismiss,retained,onRetain}=props;
 const life=useLife(),[prepared,setPrepared]=useState<PreparedQuick|null>(()=>retained?retained.prepared:request?prepareQuickAction(request.text,new Date(request.at)) as PreparedQuick:null),[error,setError]=useState(retained?.error||''),[status,setStatus]=useState(retained?.status||''),[saved,setSaved]=useState(retained?.saved||false),[undo,setUndo]=useState<Undo|null>(retained?.undo||null),[savedReminder,setSavedReminder]=useState<Reminder|null>(retained?.savedReminder||null),[savedRoute,setSavedRoute]=useState<QuickRoute|null>(retained?.savedRoute||null);
 const isPreview=(props.presentation||(embedded?'preview':'inline'))==='preview';
 const [editorOpen,setEditorOpen]=useState(false);
 const retainRef=useRef(onRetain);retainRef.current=onRetain;
 useEffect(()=>{retainRef.current?.({prepared,error,status,saved,undo,savedReminder,savedRoute});},[prepared,error,status,saved,undo,savedReminder,savedRoute]);
 const heading=useRef<HTMLHeadingElement>(null),busy=useRef(false),receiptEpoch=useRef(0);
 const formId=useId();
 useEffect(()=>()=>{receiptEpoch.current++;},[]);
 const available=ready&&life.ready;
 const candidates=available?nextActions(life.values,tasks,now,life.conflicts) as Next[]:[];
 const group=prepared?groups[prepared.kind]:undefined;
 const attempt=(action:()=>void)=>{if(busy.current)return;busy.current=true;setError('');try{action();}catch(e){setError(e instanceof Error?e.message:'Chưa thực hiện được. Bạn thử lại nhé.');}finally{busy.current=false;}};
 const write=<G extends LifeGroup>(key:G,value:LifeValues[G])=>{if(!life.set(key,value))throw new Error('Chưa lưu được. Giữ nội dung này và xem trạng thái lưu bên dưới.');const receipt:Undo={kind:'life',group:key,before:life.values[key],after:value};setUndo(receipt);return receipt;};
 const writeTask=(action:Parameters<typeof applyTaskAction>[1])=>{const next=applyTaskAction(tasks,action);if(!onTasks(next.items))throw new Error('Chưa lưu được trên thiết bị. Nội dung vẫn được giữ để bạn thử lại.');if(next.undo)setUndo({kind:'tasks',value:next.undo});};
 const prepare=(value=input)=>{if(!available||!value.trim())return;receiptEpoch.current++;onInput(value);setPrepared(prepareQuickAction(value,new Date()) as PreparedQuick);setError('');setStatus('');setSaved(false);setSavedReminder(null);setSavedRoute(null);setUndo(null);window.setTimeout(()=>heading.current?.focus(),0);};
 const edit=(next:PreparedQuick)=>{if(saved)return;receiptEpoch.current++;setPrepared(next);setError('');setStatus('');};
 const finish=(message:string,action=quickSavedDestination(prepared))=>{receiptEpoch.current++;setSaved(true);setSavedRoute(action);setStatus(message);if(isPreview)setEditorOpen(false);onInput('');};
 const finishAndOpen=(message:string,receipt:Undo,action:QuickRoute)=>{
  finish(message,action);
  // Navigation may unmount this form before its state effect runs.
  retainRef.current?.({prepared,error:'',status:message,saved:true,undo:receipt,savedReminder:null,savedRoute:action});
  onOpen(action);
 };
 const copy=async(text:string)=>{const epoch=++receiptEpoch.current;try{await navigator.clipboard.writeText(text);if(epoch!==receiptEpoch.current)return;setUndo(null);setStatus(quickCopyReceipt(prepared?.kind));setError('');}catch{if(epoch===receiptEpoch.current)setError('Chưa sao chép được. Bạn có thể chọn văn bản hoặc tải bản bên dưới.');}};
 const save=()=>attempt(()=>{
  if(!prepared||!available||saved)return;
  const issue=prepared.error||Object.values(quickPreparationErrors(prepared))[0];if(issue)throw new Error(issue);
  receiptEpoch.current++;
  const p=prepared,at=Date.now();
  if(p.kind==='reminder'){const next=addQuickReminder(life.values.diary,p,uid(),at);write('diary',next.value);setSavedReminder(next.reminder);finish('Đã thêm vào Lịch.',quickSavedDestination(p,{reminderId:next.reminder.id}));}
  else if(p.kind==='shopping'){const next=addQuickShopping(life.values.shopping,p.titles,uid,at);write('shopping',next.value);finish(`Đã thêm ${next.count} món cần mua.`);}
  else if(p.kind==='task'||p.kind==='note'){
   const promoted=p.kind==='task',day=p.kind==='task'?p.day:'';
   if(tasks.some(t=>!t.deletedAt&&!t.archivedAt&&!t.done&&t.promoted===promoted&&normalizeTaskText(t.text)===normalizeTaskText(p.title)&&(!promoted||(t.dueOn||'')===day)))throw new Error('Nội dung này đã có. Không tạo thêm bản trùng.');
   const id=uid();
   writeTask({type:'save',item:{id,text:p.title,createdAt:new Date().toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit'}),promoted,done:false,source:'Dùng nhanh',...(promoted?{dueOn:day}:{kind:'note'})}});finish(promoted?'Đã thêm vào Việc.':'Đã lưu trong Ghi nhanh.',quickSavedDestination(p,promoted?{taskId:id}:{}));
  }
  else if(p.kind==='packing'){const receipt=write('packing',startQuickPacking(life.values.packing,p,uid(),at));finishAndOpen('Đã lưu danh sách Soạn đồ.',receipt,quickSavedDestination(p)!);}
  else if(p.kind==='home'){const receipt=write('home',{...life.values.home,zone:p.zone,light:p.light,updatedAt:at});finishAndOpen('Đã chọn góc cần dọn.',receipt,quickSavedDestination(p)!);}
  else if(p.kind==='bill'){write('finance',saveQuickBill(life.values.finance,p.amount,p.people,uid(),at));finish('Đã lưu bảng chia tiền vào Ví.');}
  else if(p.kind==='expense'){write('finance',addQuickExpense(life.values.finance,{...p,envelopeId:expenseEnvelope},uid(),at));finish('Đã ghi khoản chi vào Ví.');}
  else if(p.kind==='writing'){
   if(life.values.writing.draft.trim()&&life.values.writing.draft.trim()!==p.draft.trim())throw new Error('Bạn đang có một bản nháp khác. Sao chép hoặc tải bản mới để giữ cả hai.');
   if(!p.draft.trim())throw new Error('Nhập nội dung bản nháp trước.');
   write('writing',{...life.values.writing,scenario:p.scenario,draft:p.draft,subject:'',impact:'',when:'',updatedAt:at});finish('Đã lưu trong Soạn lời.');
  }
 });
 const act=(item:Next)=>attempt(()=>{
  if(item.kind==='task'&&item.recordId){writeTask({type:'complete',id:item.recordId});setStatus('Đã đánh dấu việc bạn vừa làm.');}
  else if(item.kind==='reminder'&&item.recordId){write('diary',{...life.values.diary,updatedAt:Date.now(),reminders:life.values.diary.reminders.map(r=>r.id===item.recordId?{...r,ack:item.occurrence!}:r)});setStatus('Đã ghi nhận bạn xem lời nhắc.');}
  else if(item.kind==='packing'&&item.recordId){write('packing',patchPacking(life.values.packing,item.recordId,{state:'PACKED'}));setStatus(item.label==='Đã kiểm tra'?'Đã ghi nhận bạn kiểm tra.':'Đã ghi nhận món bạn xếp.');}
  else onOpen({label:item.label,appId:item.appId});
 });
 const undoLast=()=>attempt(()=>{
  if(!undo)return;
  if(undo.kind==='tasks'){if(!onTasks(undoTaskAction(tasks,undo.value)))throw new Error('Chưa lưu được hoàn tác. Bạn thử lại nhé.');}
  else {if(!sameQuickWrite(life.values[undo.group],undo.after))throw new Error('Dữ liệu đã thay đổi tiếp. Mở công cụ để kiểm tra trước khi sửa.');if(!life.set(undo.group,undo.before))throw new Error('Chưa lưu được hoàn tác. Bạn thử lại nhé.');}
  receiptEpoch.current++;setUndo(null);setSaved(false);setSavedReminder(null);setSavedRoute(null);setStatus('Đã hoàn tác.');
 });
 const renderAction=(item:Next,primary=false)=>{const Icon=icons[item.kind]||Zap;const inline=['task','reminder','packing'].includes(item.kind);return <article key={item.id} className={`quick-next ${primary?'is-primary':''}`}><div className={`quick-symbol kind-${item.kind}`}><Icon size={primary?23:19}/></div><div className="quick-next-copy"><span>{primary?'Tiếp tục ở đây':item.kind==='task'?'Việc của bạn':'Đang chờ bạn'}</span><h3>{item.title}</h3><p>{item.reason}</p><div className="quick-actions"><button className={primary?'quick-primary':'quick-secondary'} onClick={()=>act(item)}>{inline&&<Check size={16}/>} {item.label}</button>{inline&&<button className="quick-text" onClick={()=>onOpen({label:'Mở chi tiết',appId:item.appId})}>Chi tiết</button>}</div></div></article>;};
 const bill=prepared?.kind==='bill'?quickBill(prepared.amount,prepared.people):null;
 const PreparedIcon=prepared?icons[prepared.kind]||Zap:Zap;
 const billText=bill?`Chia đều ${money(bill.total)} cho ${bill.people} người\n${bill.shares.map((share:number,i:number)=>`${i===0?'Bạn':`Người ${i+1}`}: ${money(share)}`).join('\n')}\nChưa ghi nhận ai đã trả.`:'';
 const homePlan=prepared?.kind==='home'?HOME_PLANS.find(h=>h.id===prepared.zone):null;
 // Home navigation seeds the selected zone: use its live selection on a return
 // visit so a stale receipt cannot silently select the previous zone again.
 const homeChanged=saved&&prepared?.kind==='home'&&(prepared.zone!==life.values.home.zone||prepared.light!==life.values.home.light);
 const destination=prepared?.kind==='home'?quickSavedDestination(prepared,{homeZone:life.values.home.zone}):savedRoute||quickSavedDestination(prepared,{reminderId:savedReminder?.id});
 const fieldErrors=prepared&&!saved?quickPreparationErrors(prepared):{};
 const invalid=Object.keys(fieldErrors).length>0;
 const fieldProps=(field:QuickField)=>fieldErrors[field]?{'aria-invalid':true as const,'aria-describedby':formId+'-'+field+'-error'}:{};
 const fieldError=(field:QuickField)=>fieldErrors[field]&&<small className="quick-field-error" id={formId+'-'+field+'-error'}>{fieldErrors[field]}</small>;
 const saveDestination=quickSavedDestination(prepared),saveApp=saveDestination?assistantApp(saveDestination.appId):null;
 const openSaved=()=>{if(saved&&destination)onOpen(destination);};
 const budgetCycle=prepared?.kind==='expense'&&life.ready?activeBudget(life.values.finance):null;
 // Hũ của khoản chi: hũ người dùng đã chọn, hoặc hũ đoán theo nội dung khi chưa chọn (đổi được).
 const expenseEnvelope:string|null=prepared?.kind==='expense'&&budgetCycle?(prepared.envelopeChosen?prepared.envelopeId:suggestQuickEnvelope(prepared.title,budgetCycle.envelopes)):null;
 const guessedEnvelope=prepared?.kind==='expense'&&!prepared.envelopeChosen&&expenseEnvelope?budgetCycle?.envelopes.find((item:{id:string})=>item.id===expenseEnvelope)?.name||'':'';
 const preparedTitle=prepared?(prepared.kind==='expense'?'Khoản chi':prepared.kind==='reminder'?'Lời nhắc của bạn':prepared.kind==='task'?'Việc cần làm':prepared.kind==='note'?'Giữ lại một ý':prepared.kind==='home'?'Bắt đầu từ một góc':prepared.title):'Bản chuẩn bị';
 const content=<section className={`quick-start workspace-v69 ${assistant?'quick-assistant':''} ${embedded?'quick-embedded':''}`} aria-label={embedded?'Bản chuẩn bị trong cuộc trò chuyện':'Dùng nhanh'}>
  {!available?<p className="quick-hint" role="status">Đang mở nội dung của bạn…</p>:<>
   {!embedded&&!prepared&&candidates.length>0&&renderAction(candidates[0],true)}
   {!embedded&&<form className="quick-entry" onSubmit={e=>{e.preventDefault();prepare();}}>
    <label htmlFor={assistant?'quick-assistant-input':'quick-home-input'}>{candidates.length&&!prepared?'Còn việc gì cần chuẩn bị?':'Bạn cần làm gì?'}</label>
    <div className="quick-input-row"><input id={assistant?'quick-assistant-input':'quick-home-input'} ref={inputRef} value={input} maxLength={500} onChange={e=>onInput(e.target.value)} placeholder="Ví dụ: mai 8h nhắc mang hồ sơ" autoComplete="off"/>{onVoice&&<button type="button" className="quick-icon" aria-label={listening?'Dừng nhập giọng nói':'Nhập bằng giọng nói'} aria-pressed={!!listening} onClick={onVoice}><Mic size={20}/></button>}<button className="quick-submit" type="submit" disabled={!input.trim()} aria-label="Chuẩn bị từ nội dung đã nhập"><Zap size={20}/></button></div>
    {!prepared&&!input&&<div className="quick-examples" aria-label="Thử một câu"><button type="button" onClick={()=>prepare('Chia 360k cho 3 người')}>Chia tiền ăn</button><button type="button" onClick={()=>prepare('Soạn đồ du lịch 2 ngày')}>Soạn đồ đi chơi</button></div>}
   </form>}
   {prepared&&<section className="quick-result" aria-label="Nội dung đã chuẩn bị">
    {isPreview?<span className="quick-eyebrow" data-saved={saved}>{quickReceiptLabel(prepared,saved)}</span>:<header><div className="quick-result-title">{embedded&&<span className={`quick-result-symbol kind-${prepared.kind}`} aria-hidden="true"><PreparedIcon size={19}/></span>}<div><span className="quick-eyebrow" data-saved={saved}>{saved&&<Check size={14} aria-hidden="true"/>}{quickReceiptLabel(prepared,saved)}</span><h3 ref={heading} tabIndex={-1}>{preparedTitle}</h3></div></div><button type="button" className="quick-icon" aria-label="Thu gọn bản chuẩn bị" onClick={()=>{if(embedded&&onDismiss){onDismiss();return;}receiptEpoch.current++;setPrepared(null);onInput('');setError('');setStatus('');setSaved(false);setSavedReminder(null);setSavedRoute(null);setUndo(null);onDismiss?.();}}><X size={20}/></button></header>}
    <fieldset disabled={saved}>
     {(prepared.kind==='reminder'||prepared.kind==='task'||prepared.kind==='note')&&<label>Nội dung<textarea rows={2} value={prepared.title} maxLength={prepared.kind==='reminder'?150:500} {...fieldProps('title')} onChange={e=>edit({...prepared,assumptions:undefined,title:e.target.value})}/>{fieldError('title')}</label>}
     {(prepared.kind==='reminder'||prepared.kind==='task')&&<div className="quick-fields"><label>{prepared.kind==='task'?'Ngày dự kiến (tùy chọn)':'Ngày'}<input type="date" value={prepared.day} {...fieldProps('day')} onChange={e=>edit({...prepared,assumptions:undefined,day:e.target.value,error:undefined})}/>{fieldError('day')}</label>{prepared.kind==='reminder'&&<label>Giờ · Việt Nam<input type="time" value={prepared.time} {...fieldProps('time')} onChange={e=>edit({...prepared,assumptions:undefined,time:e.target.value,error:undefined})}/>{fieldError('time')}</label>}</div>}
     {prepared.kind==='reminder'&&<label>Lặp lại<select value={prepared.repeat} {...fieldProps('repeat')} onChange={e=>edit({...prepared,assumptions:undefined,repeat:e.target.value as Reminder['repeat']})}>{Object.entries(repeatLabels).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select>{fieldError('repeat')}</label>}
     {prepared.kind==='bill'&&<><div className="quick-fields"><label>Tổng tiền (đ)<input inputMode="numeric" value={prepared.amount} maxLength={11} {...fieldProps('amount')} onChange={e=>edit({...prepared,assumptions:undefined,amount:e.target.value.replace(/\D/g,'')})}/>{fieldError('amount')}</label><label>Số người<input type="number" inputMode="numeric" min={1} max={30} step={1} value={prepared.people||''} {...fieldProps('people')} onChange={e=>edit({...prepared,assumptions:undefined,people:Number(e.target.value)})}/>{fieldError('people')}</label></div>{bill?<div className="quick-bill"><strong>{money(bill.shares[0])}</strong><span>{bill.shares.every((n:number)=>n===bill.shares[0])?'mỗi người':`phần của bạn · ${bill.people} người`}</span><details><summary>Xem các phần chia</summary><pre tabIndex={0}>{billText}</pre></details></div>:<p className="quick-hint">Nhập số tiền và từ 1 đến 30 người để tính.</p>}</>}
     {prepared.kind==='packing'&&<><label>Tên chuyến<input value={prepared.title} maxLength={80} {...fieldProps('title')} onChange={e=>edit({...prepared,assumptions:undefined,title:e.target.value})}/>{fieldError('title')}</label><div className="quick-fields"><label>Số ngày<input type="number" inputMode="numeric" min={1} max={30} step={1} value={prepared.context.days||''} {...fieldProps('days')} onChange={e=>edit({...prepared,assumptions:undefined,context:{...prepared.context,days:Number(e.target.value)}})}/>{fieldError('days')}</label><label>Chuyến đi<select value={prepared.context.purpose} onChange={e=>edit({...prepared,assumptions:undefined,context:{...prepared.context,purpose:e.target.value as typeof prepared.context.purpose}})}><option value="personal">Đi chơi</option><option value="work">Công tác</option><option value="visit">Về quê</option><option value="everyday">Hằng ngày</option><option value="move">Chuyển phòng</option></select></label></div><p className="quick-hint">{resolvePacking(prepared.context).filter(i=>i.active&&i.round!==2).length} món gợi ý + phần kiểm tra trước khi ra cửa.</p><div className="quick-preview-list">{resolvePacking(prepared.context).filter(i=>i.round===0).slice(0,4).map(i=><span key={i.id}><Backpack size={15}/>{i.title}</span>)}</div>{life.values.packing.items.length>0&&<p className="quick-hint">Danh sách đang soạn sẽ được giữ trong Chuyến đã lưu.</p>}</>}
     {prepared.kind==='home'&&<><label>Góc cần dọn<select value={prepared.zone} {...fieldProps('zone')} onChange={e=>edit({...prepared,assumptions:undefined,zone:e.target.value})}>{HOME_PLANS.map(h=><option key={h.id} value={h.id}>{h.label}</option>)}</select>{fieldError('zone')}</label><label className="quick-check"><input type="checkbox" checked={prepared.light} onChange={e=>edit({...prepared,assumptions:undefined,light:e.target.checked})}/>Chỉ làm một bước nhẹ</label><ol className="quick-home-steps">{(prepared.light?homePlan?.light:homePlan?.steps)?.map(step=><li key={step}>{step}</li>)}</ol></>}
     {prepared.kind==='writing'&&<label>Bản nháp có thể sửa<textarea className="quick-draft" rows={6} maxLength={3000} value={prepared.draft} {...fieldProps('draft')} onChange={e=>edit({...prepared,assumptions:undefined,draft:e.target.value})}/>{fieldError('draft')}</label>}
     {prepared.kind==='expense'&&<><label>Nội dung<input value={prepared.title} maxLength={120} placeholder="Ví dụ: ăn trưa" {...fieldProps('title')} onChange={e=>edit({...prepared,assumptions:undefined,title:e.target.value})}/>{fieldError('title')}</label><div className="quick-fields"><label>Số tiền đã chi (đ)<input inputMode="numeric" value={prepared.amount} maxLength={11} placeholder="45000" {...fieldProps('amount')} onChange={e=>edit({...prepared,assumptions:undefined,amount:e.target.value.replace(/\D/g,'')})}/>{fieldError('amount')}</label><label>Ngày<input type="date" value={prepared.day} {...fieldProps('day')} onChange={e=>edit({...prepared,assumptions:undefined,day:e.target.value})}/>{fieldError('day')}</label></div>{budgetCycle&&<label>Hũ của kỳ “{budgetCycle.title}”<select value={expenseEnvelope||''} onChange={e=>edit({...prepared,envelopeId:e.target.value||null,envelopeChosen:true})}><option value="">Chưa gán hũ</option>{budgetCycle.envelopes.map((item:{id:string;name:string})=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}</>}
     {prepared.kind==='shopping'&&<label>Mỗi dòng một món<textarea rows={Math.min(6,Math.max(3,prepared.titles.length))} maxLength={4000} value={prepared.titles.join('\n')} {...fieldProps('titles')} onChange={e=>edit({...prepared,assumptions:undefined,titles:e.target.value.split('\n')})}/>{fieldError('titles')}</label>}
    </fieldset>
    {prepared.error&&<p className="quick-error" role="alert">{prepared.error}</p>}
    {prepared.assumptions?.map(note=><p key={note} className="quick-assumption">{note}</p>)}
    <p className="quick-hint">{prepared.note}</p>
    {homeChanged&&<p className="quick-hint">Lựa chọn trong Nhà ở đã thay đổi. Nút bên dưới mở các bước đang chọn, không chọn lại góc cũ.</p>}
    <div className={embedded&&!saved&&prepared.kind!=='route'?'quick-confirmation':undefined}>
     {embedded&&!saved&&saveApp&&<div className="quick-confirmation-destination"><span><PreparedIcon size={20} aria-hidden="true"/></span><div><small>{prepared.kind==='bill'||prepared.kind==='writing'?'Lưu tùy chọn vào':'Nơi lưu'}</small><strong>{saveApp.title}</strong></div></div>}
     {embedded&&!saved&&invalid&&<p className="quick-confirmation-hint">Sửa các ô được đánh dấu để lưu.</p>}
     {group&&life.conflicts[group]?<LifeSaveStatus group={group}/>:prepared.kind==='route'?<button className="quick-primary" onClick={()=>onOpen(prepared.action)}>{prepared.action.label}</button>:saved?<div className="quick-actions"><button className="quick-secondary" onClick={openSaved} disabled={!destination}>{destination?.label||'Mở ứng dụng'}</button>{savedReminder&&<button className="quick-secondary" onClick={()=>downloadText('toi-tu-lap-loi-nhac.ics',reminderCalendar([savedReminder]),'text/calendar;charset=utf-8')}><Download size={17}/>Tải sang lịch điện thoại</button>}</div>:<div className={'quick-actions'+(embedded?' quick-prepared-actions':'')}>
      {(prepared.kind==='bill'||prepared.kind==='writing')&&<div className={embedded?'quick-copy-actions':'quick-copy-inline'}><button className="quick-primary" disabled={prepared.kind==='bill'?!bill:!prepared.draft.trim()} onClick={()=>void copy(prepared.kind==='bill'?billText:prepared.draft)}><Copy size={17}/>Sao chép {prepared.kind==='bill'?'kết quả':'bản nháp'}</button><button className="quick-icon" aria-label="Tải bản văn bản" disabled={prepared.kind==='bill'?!bill:!prepared.draft.trim()} onClick={()=>downloadText('toi-tu-lap-ban-chuan-bi.txt',prepared.kind==='bill'?billText:prepared.draft)}><Download size={19}/></button></div>}
      <button className={['bill','writing'].includes(prepared.kind)?'quick-secondary':'quick-primary'} onClick={save} disabled={invalid||!!prepared.error||(prepared.kind==='bill'&&(!bill||hasBillContent(life.values.finance)))||(prepared.kind==='writing'&&!!life.values.writing.draft.trim()&&life.values.writing.draft.trim()!==prepared.draft.trim())}>{({reminder:'Lưu lời nhắc',task:'Thêm vào Việc',note:'Lưu ghi chú',shopping:'Thêm vào Cần mua',packing:'Lưu & mở danh sách',home:'Chọn & mở các bước',bill:'Lưu vào Ví',writing:'Lưu trong Soạn lời',expense:'Lưu vào Ví'} as Record<string,string>)[prepared.kind]}</button>
     </div>}
    </div>
    {prepared.kind==='bill'&&!saved&&hasBillContent(life.values.finance)&&<p className="quick-hint">Ví đang có một bảng chia tiền. Bạn vẫn có thể sao chép kết quả mới.</p>}
    {prepared.kind==='writing'&&!saved&&life.values.writing.draft.trim()&&life.values.writing.draft.trim()!==prepared.draft.trim()&&<p className="quick-hint">Bản nháp đang có được giữ lại. Sao chép hoặc tải bản mới để dùng ngay.</p>}
    {group&&!life.conflicts[group]&&(saved||life.localError)&&<LifeSaveStatus group={group}/>}
   </section>}
   {error&&<p className="quick-error" role="alert">{error}</p>}
   {life.localError&&!prepared&&<p className="quick-error" role="alert">{life.localError}</p>}
   {status&&<div className="quick-receipt" role="status"><span>{status}</span>{undo&&<button onClick={undoLast}><RotateCcw size={15}/>Hoàn tác</button>}</div>}
   {!embedded&&!prepared&&candidates.length>1&&<details className="quick-more"><summary>Còn {candidates.length-1} việc có thể tiếp tục</summary>{candidates.slice(1).map(item=>renderAction(item))}</details>}
   {!embedded&&!prepared&&Object.keys(life.conflicts).length>0&&<p className="quick-hint">Một số công cụ có hai bản lưu cần bạn chọn trước khi tiếp tục.</p>}
  </>}
 </section>;
 if(!isPreview)return content;
 if(!prepared)return available?<p className="cg-sheet-caption">Chưa có bản chuẩn bị để mở.</p>:<p className="cg-loading" role="status">Đang mở nội dung của bạn…</p>;
 const cardSpec=DRAFT_CARD[prepared.kind];
 if(cardSpec&&(prepared.kind==='reminder'||prepared.kind==='task'||prepared.kind==='note'||prepared.kind==='shopping'||prepared.kind==='writing'||prepared.kind==='expense')){
  const p=prepared,locked=saved||!available,items=p.kind==='shopping'?p.titles.filter(title=>title.trim()):[];
  const row=(field:QuickField,label:string,value:string,control:React.ReactNode)=><div className="quick-draft-row" data-field={field}><span className="quick-draft-label">{label}</span><span className="quick-draft-value"><strong>{value}</strong>{!locked&&<ChevronDown size={18} aria-hidden="true"/>}</span>{!locked&&control}{fieldError(field)}</div>;
  const conflict=!!(group&&life.conflicts[group]);
  return <section className="quick-preparation-preview quick-draft-card-wrap" aria-label="Bản chuẩn bị trong cuộc trò chuyện" data-draft-kind={p.kind}>
   <div className="quick-draft-card" data-saved={saved||undefined}>
    <header className="quick-draft-head"><img src={cardSpec.art} alt="" width={56} height={56} decoding="async"/><span><small className="quick-eyebrow" data-saved={saved}>{saved&&<Check size={14} aria-hidden="true"/>}{saved?(p.kind==='writing'?'Đã lưu trong Soạn lời':'Đã lưu vào '+cardSpec.app):'Bản chuẩn bị, chưa lưu'}</small><strong>{p.kind==='shopping'?'Món cần mua':p.kind==='writing'?'Tin nhắn soạn sẵn':p.title.trim()||'Chưa có nội dung'}</strong></span></header>
    {p.kind==='reminder'&&<>
     {row('day','Ngày',draftDay(p.day,now)||'Chọn ngày',<input type="date" className="quick-draft-native" aria-label="Ngày" value={p.day} {...fieldProps('day')} onClick={e=>openPicker(e.currentTarget)} onChange={e=>edit({...p,assumptions:undefined,day:e.target.value,error:undefined})}/>)}
     {row('time','Giờ',p.time||'Chọn giờ',<input type="time" className="quick-draft-native" aria-label="Giờ" value={p.time} {...fieldProps('time')} onClick={e=>openPicker(e.currentTarget)} onChange={e=>edit({...p,assumptions:undefined,time:e.target.value,error:undefined})}/>)}
     {row('repeat','Nhắc lại',DRAFT_REPEAT[p.repeat]||'Không',<select className="quick-draft-native" aria-label="Nhắc lại" value={p.repeat} {...fieldProps('repeat')} onChange={e=>edit({...p,assumptions:undefined,repeat:e.target.value as Reminder['repeat']})}>{Object.entries(DRAFT_REPEAT).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select>)}
    </>}
    {p.kind==='expense'&&<>
     <div className="quick-draft-row" data-field="amount"><span className="quick-draft-label">Số tiền</span><span className="quick-draft-value"><strong>{p.amount?money(Number(p.amount)):'Chưa có số tiền'}</strong></span>{fieldError('amount')}</div>
     {row('day','Ngày',draftDay(p.day,now)||'Chọn ngày',<input type="date" className="quick-draft-native" aria-label="Ngày đã chi" value={p.day} {...fieldProps('day')} onClick={e=>openPicker(e.currentTarget)} onChange={e=>edit({...p,assumptions:undefined,day:e.target.value})}/>)}
     {budgetCycle&&row('envelope','Hũ',budgetCycle.envelopes.find((item:{id:string})=>item.id===expenseEnvelope)?.name||'Chưa gán hũ',<select className="quick-draft-native" aria-label="Hũ của kỳ" value={expenseEnvelope||''} onChange={e=>edit({...p,envelopeId:e.target.value||null,envelopeChosen:true})}><option value="">Chưa gán hũ</option>{budgetCycle.envelopes.map((item:{id:string;name:string})=><option key={item.id} value={item.id}>{item.name}</option>)}</select>)}
    </>}
    {p.kind==='task'&&row('day','Ngày dự kiến',draftDay(p.day,now)||'Chưa đặt',<input type="date" className="quick-draft-native" aria-label="Ngày dự kiến" value={p.day} {...fieldProps('day')} onClick={e=>openPicker(e.currentTarget)} onChange={e=>edit({...p,assumptions:undefined,day:e.target.value,error:undefined})}/>)}
    {p.kind==='shopping'&&<ul className="quick-draft-items">{items.slice(0,6).map((title,index)=><li key={index}>{title}</li>)}{items.length>6&&<li className="is-more">và {items.length-6} món khác</li>}</ul>}
    {p.kind==='writing'&&<p className="quick-draft-text">{p.draft}</p>}
    {(p.kind==='reminder'||p.kind==='task'||p.kind==='note'||p.kind==='expense')&&fieldErrors.title&&<p className="quick-error" role="alert">{fieldErrors.title}</p>}
    {(p.kind==='shopping'&&fieldErrors.titles||p.kind==='writing'&&fieldErrors.draft)&&<p className="quick-error" role="alert">{fieldErrors.titles||fieldErrors.draft}</p>}
    {(error||p.error)&&<p className="quick-error" role="alert">{error||p.error}</p>}
    {conflict&&<LifeSaveStatus group={group!}/>}
    <div className="quick-draft-actions">{saved?<button type="button" className="quick-draft-primary is-quiet" disabled={!available||!destination} onClick={openSaved}>{destination?.label||'Mở ứng dụng'}</button>
     :<><button type="button" className="quick-draft-primary" disabled={!available||conflict||(p.kind==='writing'?!p.draft.trim():invalid||!!p.error)} onClick={()=>p.kind==='writing'?void copy(p.draft):save()}>{p.kind==='writing'&&<Copy size={18} aria-hidden="true"/>}{cardSpec.save}</button><button type="button" className="quick-draft-edit" disabled={!available} onClick={()=>setEditorOpen(true)}><SquarePen size={19} aria-hidden="true"/>Sửa</button></>}</div>
   </div>
   {!available&&<p className="cg-loading" role="status">Đang mở nội dung của bạn…</p>}
   {!saved&&<p className="quick-draft-note"><Info size={16} aria-hidden="true"/><span>{p.kind==='writing'?'Chưa gửi đi. Bạn sao chép rồi tự gửi; lưu vào Soạn lời trong phần Sửa.':'Chỉ lưu khi bạn bấm '+cardSpec.save+'.'+(p.kind==='expense'?(guessedEnvelope?' Hũ “'+guessedEnvelope+'” chọn theo nội dung, bạn đổi được.':'')+' Số dư hiện có trong Ví không tự trừ.':'')}{p.assumptions?.length?' '+p.assumptions.join(' '):''}</span></p>}
   {status&&<div className="quick-receipt" role="status"><span>{status}</span>{undo&&<button type="button" onClick={undoLast}><RotateCcw size={15}/>Hoàn tác</button>}</div>}
   {group&&!life.conflicts[group]&&life.localError&&<LifeSaveStatus group={group}/>}
   {editorOpen&&<LifeDialog className="cg-sheet cg-draft-sheet" title={preparedTitle} initialFocus="panel" onClose={()=>setEditorOpen(false)}>{content}</LifeDialog>}
  </section>;
 }
 const summaryText=prepared.kind==='reminder'||prepared.kind==='task'||prepared.kind==='note'?prepared.title:prepared.kind==='writing'?prepared.draft:prepared.kind==='shopping'?prepared.titles.filter(title=>title.trim()).join(' · '):prepared.kind==='bill'?bill?money(bill.shares[0])+(bill.shares.every((share:number)=>share===bill.shares[0])?' mỗi người':' phần của bạn'):'Cần bổ sung số tiền và số người':prepared.kind==='home'?homePlan?.label||'Chọn góc cần dọn':prepared.title;
 const summaryMeta=prepared.kind==='reminder'?[prepared.day&&prepared.day.split('-').reverse().join('/'),prepared.time,repeatLabels[prepared.repeat]].filter(Boolean).join(' · '):prepared.kind==='task'?prepared.day?'Dự kiến '+prepared.day.split('-').reverse().join('/'):'Chưa đặt ngày dự kiến':prepared.kind==='bill'?bill?money(bill.total)+' · '+bill.people+' người':'':prepared.kind==='packing'?prepared.context.days+' ngày · '+resolvePacking(prepared.context).filter(item=>item.active&&item.round!==2).length+' món gợi ý':prepared.kind==='home'?prepared.light?'Một bước nhẹ':'Các bước dọn góc này':prepared.kind==='shopping'?prepared.titles.filter(title=>title.trim()).length+' món cần mua':'';
 const previewTitle=prepared.kind==='packing'?'Danh sách Soạn đồ':prepared.kind==='writing'?'Bản nháp Soạn lời':prepared.kind==='shopping'?'Món cần mua':preparedTitle;
 return <section className="quick-preparation-preview" aria-label="Bản chuẩn bị trong cuộc trò chuyện" data-draft-kind={prepared.kind}>
  <div className="quick-preview-heading"><span className="quick-preview-symbol"><PreparedIcon size={20} aria-hidden="true"/></span><span className="quick-eyebrow" data-saved={saved}>{saved&&<Check size={14} aria-hidden="true"/>}{quickReceiptLabel(prepared,saved)}</span></div>
  <h3>{previewTitle}</h3><p className="quick-preview-content">{summaryText}</p>{summaryMeta&&<p className="quick-preview-meta">{summaryMeta}</p>}
  {prepared.assumptions?.map(note=><p key={note} className="quick-assumption">{note}</p>)}
  <p className="quick-preview-note">{prepared.note}</p>
  {!saved&&saveApp&&<p className="quick-preview-destination">{prepared.kind==='bill'||prepared.kind==='writing'?'Lưu tùy chọn vào':'Nơi lưu'} <strong>{saveApp.title}</strong></p>}
  {homeChanged&&<p className="quick-preview-note">Lựa chọn trong Nhà ở đã thay đổi. Nút bên dưới mở các bước đang chọn.</p>}
  {(!available)&&<p className="cg-loading" role="status">Đang mở nội dung của bạn…</p>}
  {(error||prepared.error)&&<p className="quick-error" role="alert">{error||prepared.error}</p>}
  {invalid&&<p className="quick-preview-note">Có mục cần sửa. Mở bản chuẩn bị để kiểm tra.</p>}
  {group&&life.conflicts[group]&&<LifeSaveStatus group={group}/>}
  <div className="quick-preview-actions">{saved?<><button type="button" className="coach-open-action" disabled={!available||!destination} onClick={openSaved}>{destination?.label||'Mở ứng dụng'}</button><button type="button" className="quick-preview-edit" onClick={()=>setEditorOpen(true)}>Xem nội dung</button></>:prepared.kind==='route'?<button type="button" className="coach-open-action" disabled={!available} onClick={()=>onOpen(prepared.action)}>{prepared.action.label}</button>:<button type="button" className="coach-open-action" disabled={!available} onClick={()=>setEditorOpen(true)}>{prepared.kind==='bill'?'Kiểm tra kết quả':prepared.kind==='writing'?'Mở bản nháp':'Kiểm tra & chỉnh sửa'}</button>}</div>
  {status&&<div className="quick-receipt" role="status"><span>{status}</span>{undo&&<button type="button" onClick={undoLast}><RotateCcw size={15}/>Hoàn tác</button>}</div>}
  {group&&!life.conflicts[group]&&life.localError&&<LifeSaveStatus group={group}/>}
  {editorOpen&&<LifeDialog className="cg-sheet cg-draft-sheet" title={preparedTitle} initialFocus="panel" onClose={()=>setEditorOpen(false)}>{content}</LifeDialog>}
 </section>;
}
