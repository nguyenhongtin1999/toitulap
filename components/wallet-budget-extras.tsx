'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowUpRight,CalendarDays,Check,Download,FileText,Link2,ListTodo,RotateCcw,StickyNote} from 'lucide-react';
import {LifeDialog} from './life-dialog';
import {CollectionSaveButton} from './collection-save';
import {useLife} from './life-workspace';
import {useBudgetCommands} from './use-wallet-budget';
import {BudgetMoneyField,walletDate} from './wallet-budget-ui';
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
 return <LifeDialog className="wallet-genz-sheet wb-panel" title="Ghi khoản được hoàn" onClose={onClose} scrollBody footer={<><button type="button" className="life-primary full" disabled={!amount||!original||amount>available} onClick={()=>run('refund',{expenseId:expense.id,amountVnd:amount,day:date,note,...(editableParent?{expectedVnd:expected}:{})},()=>{notify('Đã ghi khoản hoàn. Đối chiếu lại tiền hiện có.');onClose();})}><Check size={18}/>Xác nhận tiền đã được hoàn</button>{error&&<p role="alert" className="wb-message">{error}</p>}</>}>
  <div className="wb-form"><p><strong>{original?.title||expense.title}</strong></p><p>Có thể ghi hoàn thêm {money(available)}. Chỉ ghi khi tiền đã thực sự được hoàn về.</p><BudgetMoneyField label="Số tiền thực nhận lại" value={amount} onChange={setAmount}/><label className="wb-field">Ngày nhận lại<input type="date" max={localDay()} value={date} onInput={e=>setDate(e.currentTarget.value)} onChange={e=>setDate(e.target.value)}/></label>{editableParent&&<><BudgetMoneyField label="Tổng phải trả của khoản gốc sau hoàn" value={expected} onChange={setExpected}/><p className="wb-muted">Giữ số cũ nếu vẫn phải trả đủ. Nếu đã hủy hoặc giảm tiền khoản gốc, sửa tổng mới để phần còn phải trả được tính đúng.</p></>}{parent&&!editableParent&&<p className="wb-message">Khoản gốc thuộc kỳ đã chốt. Lần hoàn vẫn liên kết với khoản chi gốc; khoản chuyển tiếp sẽ được đánh dấu cần đối chiếu. Mở khoản đó trong kỳ đang dùng, xác nhận lại tổng phải trả trước khi ghi trả tiếp.</p>}<label className="wb-field">Lý do · tùy chọn<textarea maxLength={200} rows={2} value={note} onChange={e=>setNote(e.target.value)}/></label><p className="wb-muted">Khoản hoàn giảm chi ròng và giữ liên kết khoản gốc; không thành lương mới, không tự sửa tiền hiện có.</p>{original&&refundEntries(finance,original.id).map((row:MoneyLine)=><div className="wb-line" key={row.id}><span><strong>Đã hoàn {money(Number(row.amount))}</strong><small>{walletDate(row.day)}{row.note?' · '+row.note:''}</small></span><button type="button" className="wb-icon" aria-label={'Gỡ lần hoàn '+money(Number(row.amount))} onClick={()=>run('remove-refund',{lineId:row.id},()=>notify('Đã gỡ lần hoàn. Kiểm tra lại tổng phải trả và đối chiếu tiền hiện có.'))}><RotateCcw size={18}/></button></div>)}</div>
 </LifeDialog>;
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
 return <LifeDialog className="wallet-genz-sheet wb-panel" title="Nhớ đúng khoản, mở đúng chỗ" onClose={onClose} scrollBody footer={<><button type="button" className="life-primary full" onClick={save}><Check size={18}/>{mode==='task'?(existingTask?'Cập nhật việc liên kết':'Giữ vào Việc'):existing?'Cập nhật mốc trong Lịch':'Lưu mốc vào Lịch'}</button>{error&&<div className="wb-message" role="alert"><p>{error}</p>{mode==='reminder'&&!life.conflicts.diary&&<button type="button" className="wb-link" onClick={()=>{if(life.reload('diary'))setError('Đã mở bản Lịch đang lưu. Kiểm tra lại hai bản trước khi xác nhận.');}}>Xem bản Lịch đang lưu</button>}</div>}</>}>
  <div className="wb-form"><div className="wb-switch" role="group" aria-label="Nơi giữ việc đối chiếu"><button type="button" aria-pressed={mode==='reminder'} onClick={()=>{setMode('reminder');setError('');}}><CalendarDays size={18}/>Lịch</button><button type="button" disabled={!onTask} aria-pressed={mode==='task'} onClick={()=>{setMode('task');setError('');}}><ListTodo size={18}/>Việc</button></div>
   <p>Liên kết tới {line?line.title:cycle.title}. Mở mốc hoặc việc để trở lại đúng nội dung, không tự xác nhận đã trả.</p>
   {mode==='task'&&existingTask&&!changed&&<p className="wb-muted">Đang chỉnh việc đã liên kết: {existingTask.text}. Lần lưu này cập nhật cùng một việc, giữ ghi chú và trạng thái hiện có.</p>}
   {changed&&<div className="wb-message"><strong>Bản đang lưu đã thay đổi</strong><p>Đang lưu: {currentTitle||'Liên kết chưa có hoặc đã kết thúc'}{currentDay?' · '+walletDate(currentDay):''}</p><p>Đang nhập: {draft.title} · {walletDate(draft.day)}</p><div className="wb-actions"><button type="button" className="life-secondary" onClick={()=>{patch({title:currentTitle||fallbackTitle,day:currentDay||fallbackDay,...(mode==='reminder'?{time:existing?.time||'18:00'}:{})});setBaseline(v=>({...v,[mode]:currentStamp}));setError('');}}>Dùng bản đang lưu</button><button type="button" className="life-secondary" onClick={()=>{setBaseline(v=>({...v,[mode]:currentStamp}));setError('Đã giữ phần đang nhập. Nhấn nút lưu để xác nhận.');}}>Giữ phần đang nhập</button></div></div>}
   <label className="wb-field">Điều muốn nhớ<input maxLength={150} value={draft.title} onChange={e=>patch({title:e.target.value})}/></label><label className="wb-field">Ngày<input type="date" value={draft.day} onInput={e=>patch({day:e.currentTarget.value})} onChange={e=>patch({day:e.target.value})}/></label>{mode==='reminder'&&<label className="wb-field">Giờ<input type="time" value={draft.time} onInput={e=>patch({time:e.currentTarget.value})} onChange={e=>patch({time:e.target.value})}/></label>}
   <p className="wb-muted">Mốc hiện khi mở ứng dụng. Lịch có thể xuất .ics để bạn tự nhập vào ứng dụng lịch và kiểm tra thông báo.</p>
  </div>
 </LifeDialog>;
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
 return <LifeDialog className="wallet-genz-sheet wb-panel" title="Tài liệu kế hoạch PDF" onClose={onClose} scrollBody footer={<><div className="wb-actions">{url?<a className="life-primary" href={url} download={'toi-tu-lap-ke-hoach-'+document.id+'.pdf'}><Download size={18}/>Tải PDF</a>:<button type="button" className="life-primary" disabled={busy} onClick={prepare}><Download size={18}/>{busy?'Đang chuẩn bị PDF…':'Chuẩn bị tải PDF'}</button>}{url&&<a className="life-secondary" href={url} target="_blank" rel="noopener noreferrer"><ArrowUpRight size={18}/>Mở PDF</a>}<CollectionSaveButton source={{kind:'record',refId:'wallet-document',runId:document.id,title:document.title}}/></div>{error&&<p className="wb-message" role="alert">{error}</p>}</>}><div className="wb-form"><h4>{document.title}</h4><p className="wb-muted">Bản chụp nội dung lúc tạo, giữ riêng trong Ví. Chỉ lưu vào thư mục Tệp; thẻ kế hoạch trực tiếp vẫn ở thư mục Thẻ.</p><pre className="wb-document-preview">{document.text}</pre></div></LifeDialog>;
}
