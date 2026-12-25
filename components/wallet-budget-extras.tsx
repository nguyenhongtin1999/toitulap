'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowUpRight,CalendarDays,Check,Download,FileText,Link2,ListTodo,StickyNote} from 'lucide-react';
import {PanelActions,PanelDay,PanelGroup,PanelList,PanelMoney,PanelNote,PanelPick,PanelText,WalletPanel} from './wallet-panel';
import {CollectionSaveButton} from './collection-save';
import {useLife} from './life-workspace';
import {useBudgetCommands} from './use-wallet-budget';
import {walletDate} from './wallet-budget-ui';
import {dueMark} from '../lib/wallet-due';
import {linePicture} from '../lib/wallet-picture';
import {localDay,validDay} from '../lib/task-board';
import {money,uid,type MoneyLine} from '../lib/everyday';
import {readAmount} from '../lib/everyday-math.mjs';
import {budgetText,findBudget} from '../lib/wallet-budget.mjs';
import {refundedAmount,refundEntries} from '../lib/wallet-ledger.mjs';
import {walletSourceState,WALLET_SOURCE_NAMES} from '../lib/wallet-sources.mjs';
import type {BudgetCycle,WalletSourceRef,WalletDocument} from '../lib/wallet-budget-types';
import type {PersonalTask} from '../lib/task-board';
import {findWalletTask,walletTaskStamp,type WalletTaskRequest,type WalletTaskResult} from '../lib/wallet-linked-work';
export type {WalletTaskRequest,WalletTaskResult} from '../lib/wallet-linked-work';
export type WalletOpenSource=(source:WalletSourceRef)=>void;

export function WalletRefundDialog({expense,onClose,notify}:{expense:MoneyLine;onClose:()=>void;notify:(text:string)=>void}){
 const {finance,error,run}=useBudgetCommands(),original=finance.lines.find(l=>l.id===expense.id),parent=finance.lines.find(l=>l.id===original?.paymentFor);
 const editableParent=!!parent&&!parent.carriedTo&&findBudget(finance,parent.budget?.cycleId)?.status==='active';
 const [amount,setAmount]=useState<number|null>(null),[date,setDate]=useState(localDay()),[note,setNote]=useState(''),[expected,setExpected]=useState<number|null>(parent?readAmount(parent.amount):null);
 const available=original?Math.max(0,(readAmount(original.amount)??0)-refundedAmount(finance,original.id)):0;
 const past=original?refundEntries(finance,original.id):[];
 return <WalletPanel title="Ghi khoản được hoàn" note={`Cho ${original?.title||expense.title}. Chỉ ghi khi tiền đã về.`} picture={linePicture({title:original?.title||expense.title,income:false})} tone="mint" onClose={onClose} error={error} footer={<PanelActions save="Đã nhận tiền hoàn" disabled={!amount||!original||amount>available} onSave={()=>run('refund',{expenseId:expense.id,amountVnd:amount,day:date,note,...(editableParent?{expectedVnd:expected}:{})},()=>{notify('Đã ghi khoản hoàn. Đối chiếu lại tiền hiện có.');onClose();})}/>}>
  <PanelMoney big income label="Số tiền thực nhận lại" value={amount} max={available} onChange={setAmount}/>
  <PanelPick hide label="Điền nhanh" value={amount} onChange={setAmount} options={available>0?[{id:available,label:`Hoàn đủ, ${money(available)}`}]:[]}/>
  <PanelDay label="Ngày nhận lại" side="past" max={localDay()} value={date} today={localDay()} onChange={setDate}/>
  {editableParent&&<PanelMoney label="Tổng phải trả của khoản gốc sau hoàn" value={expected} onChange={setExpected} hint="Vẫn phải trả đủ thì giữ số cũ. Đã huỷ hoặc giảm tiền thì sửa tổng mới."/>}
  {parent&&!editableParent&&<PanelNote tone="warn">Khoản gốc thuộc kỳ đã chốt. Lần hoàn vẫn gắn với khoản chi gốc; khoản chuyển tiếp được đánh dấu cần đối chiếu. Mở khoản đó trong kỳ đang dùng, xác nhận lại tổng phải trả trước khi ghi trả tiếp.</PanelNote>}
  <PanelText label="Lý do" optional rows={2} value={note} max={200} placeholder="Huỷ đơn, trả hàng, trả thừa…" onChange={setNote}/>
  {past.length>0&&<PanelGroup label="Các lần đã hoàn"><PanelList rows={past.map((row:MoneyLine)=>({key:row.id,title:money(Number(row.amount)),note:walletDate(row.day)+(row.note?', '+row.note:''),action:'Gỡ',onAction:()=>{run('remove-refund',{lineId:row.id},()=>notify('Đã gỡ lần hoàn. Kiểm tra lại tổng phải trả và đối chiếu tiền hiện có.'));}}))}/></PanelGroup>}
  <PanelNote>Tiền hoàn trừ vào khoản đã chi, không thành lương mới và không tự đổi tiền hiện có.</PanelNote>
 </WalletPanel>;
}

export function WalletSourceReview({line,catalog,unavailable,onOpen,onUpdate}:{line:MoneyLine;catalog:any[];unavailable:string[];onOpen?:WalletOpenSource;onUpdate:(candidate:any)=>void}){
 const state=walletSourceState(line,catalog,unavailable);if(state.status==='none')return null;
 const name=WALLET_SOURCE_NAMES[line.sourceRef!.app as keyof typeof WALLET_SOURCE_NAMES]||'Nguồn gốc';
 return <section className="wb-source-review" aria-label="Liên kết nguồn khoản tiền"><span><Link2 size={18}/>{name}</span>{state.status==='unavailable'?<p>Nguồn đang chờ kiểm tra dữ liệu. Khoản trong Ví vẫn được giữ.</p>:state.status==='removed'?<p>Nguồn không còn. Bản ghi tài chính vẫn được giữ; bạn có thể sửa tên và dự tính tại đây.</p>:<>{state.status==='changed'?<><strong>Nguồn đã thay đổi</strong><p>Trong Ví: {line.title} · {line.amount===''?'Chưa biết giá':money(Number(line.amount))}.<br/>Tại nguồn: {state.source!.title} · {state.source!.amountVnd===null?'Chưa biết giá':money(state.source!.amountVnd)}{state.source!.state?' · '+state.source!.state:''}.</p>{!line.paid&&<button type="button" className="wb-link" onClick={()=>onUpdate(state.source)}>Xem trước bản cập nhật<ArrowUpRight size={16}/></button>}<small>Không tự đổi tiền hoặc trạng thái trong Ví.</small></>:<p>Giữ tham chiếu để mở lại nội dung gốc.</p>}{onOpen&&<button type="button" className="life-secondary" onClick={()=>onOpen(line.sourceRef!)}>Mở {name}<ArrowUpRight size={16}/></button>}</>}</section>;
}

export function WalletLinkedWorkDialog({cycle,line,onClose,onTask,tasks=[],notify}:{cycle:BudgetCycle;line?:MoneyLine;onClose:()=>void;onTask?:(request:WalletTaskRequest)=>WalletTaskResult;tasks?:PersonalTask[];notify:(text:string)=>void}){
 const life=useLife(),wallet={cycleId:cycle.id,...(line?{lineId:line.id}:{})};
 const existing=life.values.diary.reminders.find(r=>r.wallet?.cycleId===cycle.id&&r.wallet?.lineId===line?.id&&r.active),existingTask=findWalletTask(tasks,wallet);
 const fallbackTitle=line?'Xem khoản cần trả · '+line.title:'Đối chiếu tiền hiện có · '+cycle.title,fallbackDay=line?.day||localDay();
 const reminderStamp=existing?JSON.stringify([existing.id,existing.title,existing.day,existing.time,existing.repeat,existing.active]):null;
 const [mode,setMode]=useState<'task'|'reminder'>('reminder'),[drafts,setDrafts]=useState(()=>({reminder:{title:existing?.title||fallbackTitle,day:existing?.day||fallbackDay,time:existing?.time||'18:00'},task:{title:existingTask?.text||fallbackTitle,day:existingTask?.dueOn||fallbackDay,time:'18:00'}}));
 const [baseline,setBaseline]=useState(()=>({task:walletTaskStamp(existingTask),reminder:reminderStamp})),[error,setError]=useState(''),id=useRef(uid());
 const draft=drafts[mode],patch=(value:Partial<typeof draft>)=>setDrafts(current=>({...current,[mode]:{...current[mode],...value}}));
 const currentStamp=mode==='task'?walletTaskStamp(existingTask):reminderStamp,changed=currentStamp!==baseline[mode];
 const currentTitle=mode==='task'?existingTask?.text:existing?.title,currentDay=mode==='task'?existingTask?.dueOn:existing?.day;
 const today=localDay(),mark=dueMark(draft.day||today,today);
 const save=()=>{
  if(!draft.title.trim()||!validDay(draft.day)||mode==='reminder'&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(draft.time)){setError('Kiểm tra tên, ngày và giờ muốn nhớ.');return;}
  if(changed){setError('Nội dung liên kết đã thay đổi. So sánh hai bản trước khi chọn tiếp tục.');return;}
  if(mode==='task'){
   const result=onTask?.({...wallet,title:draft.title.trim(),day:draft.day,expectedTask:baseline.task});
   if(result?.ok){notify(result.status==='updated'?'Đã cập nhật tên và hạn của việc liên kết.':result.status==='unchanged'?'Việc liên kết đã có đúng nội dung này.':'Đã giữ việc có liên kết về đúng nội dung trong Ví.');onClose();}
   else setError(result&&!result.ok?result.message:'Chưa lưu được việc. Phần đang nhập vẫn ở đây.');return;
  }
  if(life.conflicts.diary){setError('Lịch đang có hai bản dữ liệu. Mở Lịch và chọn bản muốn tiếp tục trước.');return;}
  const reminder={id:existing?.id||id.current,title:draft.title.trim().slice(0,150),day:draft.day,time:draft.time,repeat:'none' as const,active:true,ack:'',wallet};
  const reminders=existing?life.values.diary.reminders.map(r=>r.id===existing.id?{...r,...reminder}:r):[...life.values.diary.reminders,reminder];
  if(life.set('diary',{...life.values.diary,reminders,updatedAt:Date.now()})){notify(existing?'Đã cập nhật mốc liên kết trong Lịch.':'Đã lưu mốc có liên kết trong Lịch.');onClose();}
  else setError('Chưa lưu được mốc. Phần đang nhập vẫn được giữ.');
 };
 return <WalletPanel title="Nhớ đúng khoản" note={`${line?line.title:cycle.title}. Mở mốc là trở lại đúng chỗ này.`} picture="due" ticket={{lines:mark.ticket,tone:mark.tone}} tone="violet" onClose={onClose} footer={<>{error&&<div className="wp-error" role="alert"><span>{error}{mode==='reminder'&&!life.conflicts.diary&&<button type="button" onClick={()=>{if(life.reload('diary'))setError('Đã mở bản Lịch đang lưu. Kiểm tra lại hai bản trước khi xác nhận.');}}>Xem bản Lịch đang lưu</button>}</span></div>}<PanelActions save={mode==='task'?(existingTask?'Cập nhật việc':'Giữ vào Việc'):existing?'Cập nhật mốc':'Lưu mốc vào Lịch'} onSave={save}/></>}>
  <PanelPick hide look="segment" label="Nơi giữ việc đối chiếu" value={mode} onChange={next=>{if(next==='task'&&!onTask)return;setMode(next);setError('');}} options={[{id:'reminder',label:'Lịch',icon:<CalendarDays size={18} aria-hidden="true"/>},...(onTask?[{id:'task' as const,label:'Việc cần làm',icon:<ListTodo size={18} aria-hidden="true"/>}]:[])] as {id:'task'|'reminder';label:string;icon:React.ReactNode}[]}/>
  {changed&&<div className="wp-note" data-tone="warn"><div><b>Bản đang lưu đã thay đổi</b><p>Đang lưu: {currentTitle||'Liên kết chưa có hoặc đã kết thúc'}{currentDay?', '+walletDate(currentDay):''}</p><p>Đang nhập: {draft.title}, {walletDate(draft.day)}</p><div className="wp-chips"><button type="button" onClick={()=>{patch({title:currentTitle||fallbackTitle,day:currentDay||fallbackDay,...(mode==='reminder'?{time:existing?.time||'18:00'}:{})});setBaseline(v=>({...v,[mode]:currentStamp}));setError('');}}>Dùng bản đang lưu</button><button type="button" onClick={()=>{setBaseline(v=>({...v,[mode]:currentStamp}));setError('Đã giữ phần đang nhập. Nhấn nút lưu để xác nhận.');}}>Giữ phần đang nhập</button></div></div></div>}
  <PanelText label="Điều muốn nhớ" rows={2} value={draft.title} max={150} onChange={title=>patch({title:title.replace(/\n/g,' ')})}/>
  <PanelDay label="Ngày nhắc" value={draft.day} today={localDay()} onChange={day=>patch({day})}/>
  {mode==='reminder'&&<div className="wp-group"><PanelText label="Giờ" type="time" value={draft.time} onChange={time=>patch({time})}/><PanelPick hide label="Giờ hay chọn" value={draft.time} onChange={time=>patch({time})} options={[{id:'08:00',label:'Sáng 8:00'},{id:'12:00',label:'Trưa 12:00'},{id:'18:00',label:'Chiều 18:00'},{id:'21:00',label:'Tối 21:00'}]}/></div>}
  <PanelNote>{mode==='task'&&existingTask&&!changed?`Đang chỉnh việc đã liên kết: ${existingTask.text}. Ghi chú và trạng thái hiện có vẫn giữ.`:'Mốc hiện khi mở ứng dụng. Muốn chuông trên máy, xuất tệp .ics ở Lịch rồi thêm vào ứng dụng lịch.'}</PanelNote>
 </WalletPanel>;
}

export function WalletPeriodFiles({cycle,notify,onDocument}:{cycle:BudgetCycle;notify:(text:string)=>void;onDocument:(id:string)=>void}){
 const {finance,error,run}=useBudgetCommands(),saved=finance.budget?.notes?.find(n=>n.cycleId===cycle.id),[review,setReview]=useState(saved?.text||''),[busy,setBusy]=useState(false),[localError,setLocalError]=useState(''),baseline=useRef(saved?.text||''),mounted=useRef(false);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
 const saveReview=()=>{if((saved?.text||'')!==baseline.current){setLocalError('Ghi chú đã được sửa ở nơi khác. So sánh hai bản bên dưới trước khi chọn bản muốn giữ.');return;}run('review',{cycleId:cycle.id,text:review},()=>{baseline.current=review;setLocalError('');notify('Đã lưu ghi chú tổng kết riêng.');});};
 const create=async()=>{if(busy)return;setBusy(true);setLocalError('');try{const text=budgetText(finance,cycle)+(saved?.text?'\n\nNHÌN LẠI KỲ\n'+saved.text:''),title='Kế hoạch · '+cycle.title;const {createWalletPdf}=await import('../lib/wallet-pdf.mjs');await createWalletPdf(title,text);if(!mounted.current)return;run('document',{cycleId:cycle.id,title,text},()=>{notify('Đã tạo bản tài liệu PDF riêng. Mở tài liệu mới để tải hoặc giữ vào thư mục Tệp.');},finance.budget?.revision||0);}catch(cause){if(mounted.current)setLocalError(cause instanceof Error?cause.message:'Chưa tạo được tài liệu. Giữ bản đang mở và thử lại.');}finally{if(mounted.current)setBusy(false);}};
 return <section className="wb-period-files" aria-label="Tổng kết và tài liệu kỳ"><h4><StickyNote size={18}/>Một điều muốn nhớ cho kỳ sau</h4><label className="wb-field">Ghi chú tổng kết<textarea rows={3} maxLength={1500} value={review} onChange={e=>setReview(e.target.value)} placeholder="Điều muốn giữ, khoản cần chỉnh, việc muốn làm khác…"/></label><div className="wb-actions"><button type="button" className="life-secondary" disabled={!review.trim()} onClick={saveReview}><Check size={17}/>Lưu ghi chú</button>{saved&&<CollectionSaveButton source={{kind:'record',refId:'wallet-review',runId:saved.id,title:saved.title}}/>}</div>{(saved?.text||'')!==baseline.current&&<div className="wb-message"><p>Bản đang lưu: {saved?.text||'Chưa có ghi chú'}</p><p>Bản đang nhập: {review||'Chưa có nội dung'}</p><div className="wb-actions"><button type="button" className="life-secondary" onClick={()=>{setReview(saved?.text||'');baseline.current=saved?.text||'';setLocalError('');}}>Dùng bản đang lưu</button><button type="button" className="life-secondary" onClick={()=>{baseline.current=saved?.text||'';setLocalError('Đã chọn bản đang nhập. Nhấn Lưu ghi chú để xác nhận.');}}>Giữ bản đang nhập</button></div></div>}{saved&&review!==saved.text&&<small>Phần vừa sửa chưa lưu; tài liệu dùng ghi chú đã lưu.</small>}<h4><FileText size={18}/>Bản tài liệu của kỳ</h4><button type="button" className="life-secondary full" disabled={busy} onClick={create}><FileText size={18}/>{busy?'Đang tạo tài liệu…':'Tạo bản PDF để giữ riêng'}</button>{finance.budget?.documents?.filter(d=>d.cycleId===cycle.id).map(d=><button className="wb-line" type="button" key={d.id} onClick={()=>onDocument(d.id)}><FileText size={19}/><span><strong>{d.title}</strong><small>PDF · bản chụp tại lúc tạo</small></span><ArrowUpRight size={17}/></button>)}{(error||localError)&&<p className="wb-message" role="alert">{error||localError}</p>}</section>;
}

export function WalletDocumentDialog({document,onClose}:{document:WalletDocument;onClose:()=>void}){
 const [url,setUrl]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),ref=useRef(''),mounted=useRef(false);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;const pendingUrl=ref.current;if(pendingUrl)window.setTimeout(()=>URL.revokeObjectURL(pendingUrl),60000);};},[]);
 const prepare=async()=>{setBusy(true);setError('');try{const {createWalletPdf,walletPdfUrl}=await import('../lib/wallet-pdf.mjs');const bytes=await createWalletPdf(document.title,document.text);if(!mounted.current)return;if(ref.current)URL.revokeObjectURL(ref.current);ref.current=walletPdfUrl(bytes);setUrl(ref.current);}catch(cause){if(mounted.current)setError(cause instanceof Error?cause.message:'Chưa chuẩn bị được PDF. Bản tài liệu vẫn được giữ.');}finally{if(mounted.current)setBusy(false);}};
 return <WalletPanel title="Tài liệu kế hoạch PDF" note={`${document.title}. Bản chụp lúc tạo.`} picture="files" tone="sky" onClose={onClose} error={error} footer={<div className="wp-actions"><CollectionSaveButton source={{kind:'record',refId:'wallet-document',runId:document.id,title:document.title}}/>{url?<a className="life-primary" href={url} download={'toi-tu-lap-ke-hoach-'+document.id+'.pdf'}><Download size={18}/>Tải PDF</a>:<button type="button" className="life-primary" disabled={busy} onClick={prepare}><Download size={18}/>{busy?'Đang chuẩn bị PDF…':'Chuẩn bị tải PDF'}</button>}</div>}>
  <pre className="wp-paper">{document.text}</pre>
  {url&&<a className="wp-link" href={url} target="_blank" rel="noopener noreferrer"><ArrowUpRight size={18}/>Mở PDF để xem</a>}
  <PanelNote>Giữ riêng trong Ví, chỉ lưu được vào thư mục Tệp. Thẻ kế hoạch trực tiếp vẫn ở thư mục Thẻ.</PanelNote>
 </WalletPanel>;
}
