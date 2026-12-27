'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {ArrowUpRight,Bell,Check,Clock3,Copy,Download,FileText,FolderPlus,History,Link2,ListTodo,NotebookPen,RefreshCw,RotateCcw,StickyNote,Target,TriangleAlert} from 'lucide-react';
import {TicketLink,TicketList,TicketTear} from './wallet-ticket';
import {TicketFound,TicketSums} from './wallet-ticket-parts';
import {TicketForm,dayField,noteField,type TicketRows} from './wallet-ticket-form';
import {CollectionTicket} from './wallet-shared-panels';
import {RowInside} from './wallet-page-kit';
import {useMoneyText} from './wallet-amount';
import {downloadText} from './everyday-shared';
import {useCollectionCount} from './collection-save';
import {useLife} from './life-workspace';
import {useBudgetCommands} from './use-wallet-budget';
import {walletDate} from './wallet-budget-ui';
import {dueMark} from '../lib/wallet-due';
import {dayName} from '../lib/wallet-widget';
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
 const title=original?.title||expense.title,today=localDay(),[text,setText]=useMoneyText(amount,setAmount),[whole,setWhole]=useMoneyText(expected,setExpected),kept=Math.max(0,available-(amount||0));
 return <TicketForm title="Ghi khoản được hoàn" tag="Tiền được hoàn" Icon={RotateCcw} tone="green" picture={linePicture({title,income:false})} onClose={onClose} error={error}
  lead={`Hoàn lại từ ${title}`} amount={{label:'Số tiền thực nhận lại',value:text,digits:11,max:available,onChange:setText}} sub={amount?`Khoản này còn đã chi ${money(kept)}`:`Hoàn được tới ${money(available)}`}
  before={available>0?<TicketSums value={text} onPick={setText} items={[{label:'Hoàn đủ',sum:available},...(available>=2000?[{label:'Một nửa',sum:Math.ceil(available/2000)*1000}]:[])]}/>:undefined}
  rows={[
   dayField('Ngày nhận lại',date,next=>setDate(next||today),today,{side:'past',max:today}),
   editableParent&&{kind:'money',name:'whole',tone:'yellow',Icon:Target,label:'Tổng phải trả sau hoàn',value:whole,digits:11,placeholder:'chưa biết',onChange:setWhole},
   noteField(note,setNote,'huỷ đơn, trả hàng…',{label:'Lý do'}),
   past.length>0&&{kind:'page',name:'past',tone:'violet',Icon:History,label:'Các lần đã hoàn',value:`${past.length} lần`,body:<TicketFound label="Các lần đã hoàn" items={past.map((row:MoneyLine)=>({key:row.id,title:money(Number(row.amount)),detail:walletDate(row.day)+(row.note?', '+row.note:''),acts:[{label:'Gỡ',aria:`Gỡ lần hoàn ${money(Number(row.amount))}`,onClick:()=>{run('remove-refund',{lineId:row.id},()=>notify('Đã gỡ lần hoàn. Kiểm tra lại tổng phải trả và đối chiếu tiền hiện có.'));}}]}))}/>},
  ]}
  notes={[!!parent&&!editableParent&&{warn:'Khoản gốc thuộc kỳ đã chốt. Khoản chuyển tiếp được đánh dấu cần đối chiếu: mở khoản đó trong kỳ đang dùng, xác nhận lại tổng phải trả trước khi ghi trả tiếp.'},editableParent&&'Vẫn phải trả đủ thì giữ số cũ ở “Tổng phải trả sau hoàn”. Đã huỷ hoặc giảm tiền thì sửa tổng mới.','Tiền hoàn trừ vào khoản đã chi, không thành lương mới và không tự đổi tiền hiện có.']}
  checks={[{bad:!original,text:'Khoản gốc không còn trong Ví.'},{bad:available<=0,text:'Khoản này đã được hoàn đủ.'},{bad:!amount,text:'Nhập số tiền thực nhận lại.',at:'amount'},{bad:(amount||0)>available,text:`Chỉ hoàn được tới ${money(available)}.`,at:'amount'}]}
  save="Đã nhận tiền hoàn" onSave={()=>run('refund',{expenseId:expense.id,amountVnd:amount,day:date,note,...(editableParent?{expectedVnd:expected}:{})},()=>{notify('Đã ghi khoản hoàn. Đối chiếu lại tiền hiện có.');onClose();})}/>;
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
 const today=localDay(),task=mode==='task',when=draft.day?`${dayName(draft.day)}${task?'':` lúc ${draft.time}`}, ${dueMark(draft.day,today).label}`:'Chưa chọn ngày';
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
 const useSaved=()=>{patch({title:currentTitle||fallbackTitle,day:currentDay||fallbackDay,...(task?{}:{time:existing?.time||'18:00'})});setBaseline(v=>({...v,[mode]:currentStamp}));setError('');},keepTyped=()=>{setBaseline(v=>({...v,[mode]:currentStamp}));setError('Đã giữ phần đang nhập. Nhấn nút lưu để xác nhận.');};
 return <TicketForm title="Nhớ đúng khoản" tag={task?'Việc cần làm':'Nhắc trong Lịch'} Icon={task?ListTodo:Bell} tone="yellow" className="wt-ask" picture="due" view={mode} onClose={onClose} error={error}
  swap={onTask?{label:task?'chạm để đổi sang nhắc trong Lịch':'chạm để đổi sang việc cần làm',onSwap:()=>{setMode(task?'reminder':'task');setError('');}}:undefined}
  big={task?'Giữ thành việc?':'Nhắc vào lúc nào?'} sub={when}
  rows={[
   changed&&{kind:'page',name:'conflict',tone:'late',Icon:TriangleAlert,label:'Bản đang lưu đã đổi',bad:true,value:'So hai bản',body:<div className="wt-compare"><div><section><h5>Bản đang lưu</h5><p>{currentTitle||'Liên kết chưa có hoặc đã kết thúc'}</p>{currentDay&&<p>{walletDate(currentDay)}</p>}</section><section><h5>Phần đang nhập</h5><p>{draft.title}</p><p>{walletDate(draft.day)}</p></section></div><button type="button" className="wt-press" onClick={useSaved}>Dùng bản đang lưu</button><button type="button" className="wt-press" onClick={keepTyped}>Giữ phần đang nhập</button></div>},
   {kind:'text',name:'title',tone:'yellow',Icon:NotebookPen,label:'Điều muốn nhớ',value:draft.title,max:150,placeholder:'việc cần nhớ…',onChange:title=>patch({title})},
   dayField(task?'Hạn làm':'Ngày nhắc',draft.day,day=>patch({day}),today,{fold:true}),
   !task&&{kind:'time',name:'time',tone:'violet',Icon:Clock3,label:'Giờ nhắc',value:draft.time,ideas:[{id:'08:00',label:'8:00'},{id:'12:00',label:'12:00'},{id:'18:00',label:'18:00'},{id:'21:00',label:'21:00'}],onChange:time=>patch({time})},
   {kind:'fact',name:'about',tone:'mint',Icon:Link2,label:'Mở lại đúng chỗ',value:line?line.title:cycle.title},
  ]}
  after={error&&!task&&!life.conflicts.diary?<TicketList rows={1}><TicketLink tone="sky" Icon={RefreshCw} label="Xem bản Lịch đang lưu" onOpen={()=>{if(life.reload('diary'))setError('Đã mở bản Lịch đang lưu. Kiểm tra lại hai bản trước khi xác nhận.');}}/></TicketList>:undefined}
  notes={[task&&existingTask&&!changed?`Đang chỉnh việc đã liên kết: ${existingTask.text}. Ghi chú và trạng thái hiện có vẫn giữ.`:task?'Việc nằm ở mục Việc, chạm vào là mở lại khoản này trong Ví.':'Mốc hiện khi mở ứng dụng. Muốn chuông trên máy, xuất tệp .ics ở Lịch rồi thêm vào ứng dụng lịch.']}
  checks={[{bad:!draft.title.trim(),text:'Ghi điều muốn nhớ.',at:'title'},{bad:!validDay(draft.day),text:'Chọn ngày muốn nhớ.',at:'day'},{bad:changed,text:'Nội dung liên kết đã thay đổi. So hai bản trước khi lưu.',at:'conflict'}]}
  save={task?(existingTask?'Cập nhật việc':'Giữ vào Việc'):existing?'Cập nhật mốc':'Lưu mốc vào Lịch'} onSave={save}/>;
}

type PeriodFiles={cycle:BudgetCycle;notify:(text:string)=>void;onDocument:(id:string)=>void};
/** Ghi chú tổng kết và bản PDF của một kỳ; dùng cho thẻ trong trang Kỳ này lẫn các dòng trong bảng tấm vé. `cycle` null khi chưa mở kỳ nào. */
function usePeriodFiles(cycle:BudgetCycle|null,notify:(text:string)=>void){
 const {finance,error,run}=useBudgetCommands(),saved=cycle?finance.budget?.notes?.find(n=>n.cycleId===cycle.id):undefined,[seen,setSeen]=useState(cycle?.id),[review,setReview]=useState(saved?.text||''),[busy,setBusy]=useState(false),[localError,setLocalError]=useState(''),[baseline,setBaseline]=useState(saved?.text||''),mounted=useRef(false);
 if(seen!==cycle?.id){setSeen(cycle?.id);setReview(saved?.text||'');setBaseline(saved?.text||'');setLocalError('');}
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
 const changed=(saved?.text||'')!==baseline;
 const saveReview=()=>{if(!cycle)return;if(changed){setLocalError('Ghi chú đã được sửa ở nơi khác. So sánh hai bản bên dưới trước khi chọn bản muốn giữ.');return;}run('review',{cycleId:cycle.id,text:review},()=>{setBaseline(review);setLocalError('');notify('Đã lưu ghi chú tổng kết riêng.');});};
 const takeSaved=()=>{setReview(saved?.text||'');setBaseline(saved?.text||'');setLocalError('');},keepTyped=()=>{setBaseline(saved?.text||'');setLocalError('Đã chọn bản đang nhập. Nhấn Lưu ghi chú để xác nhận.');};
 const create=async()=>{if(busy||!cycle)return;setBusy(true);setLocalError('');try{const text=budgetText(finance,cycle)+(saved?.text?'\n\nNHÌN LẠI KỲ\n'+saved.text:''),title='Kế hoạch · '+cycle.title;const {createWalletPdf}=await import('../lib/wallet-pdf.mjs');await createWalletPdf(title,text);if(!mounted.current)return;run('document',{cycleId:cycle.id,title,text},()=>{notify('Đã tạo bản tài liệu PDF riêng. Mở tài liệu mới để tải hoặc giữ vào thư mục Tệp.');},finance.budget?.revision||0);}catch(cause){if(mounted.current)setLocalError(cause instanceof Error?cause.message:'Chưa tạo được tài liệu. Giữ bản đang mở và thử lại.');}finally{if(mounted.current)setBusy(false);}};
 return {saved,review,setReview,saveReview,changed,takeSaved,keepTyped,busy,create,documents:finance.budget?.documents?.filter(d=>d.cycleId===cycle?.id)||[],error:error||localError,text:cycle?budgetText(finance,cycle):''};
}
/** Thẻ trong phần Nhìn lại: ghi chú cho kỳ sau và các bản PDF của kỳ. */
export function WalletPeriodFiles({cycle,notify,onDocument}:PeriodFiles){
 const {saved,review,setReview,saveReview,changed,takeSaved,keepTyped,busy,create,documents,error}=usePeriodFiles(cycle,notify),[keeping,setKeeping]=useState(false),dirty=review!==(saved?.text||'');
 return <section className="wh-card" aria-labelledby="wq-memo"><div className="wh-head"><h3 className="wh-title" id="wq-memo">Điều muốn nhớ cho kỳ sau</h3>{saved&&<button type="button" className="wh-new" data-plain="" aria-label="Giữ ghi chú vào bộ sưu tập" onClick={()=>setKeeping(true)}><FolderPlus size={16} aria-hidden="true"/>Giữ</button>}</div>
  <textarea className="wq-area" rows={3} maxLength={1500} value={review} aria-label="Ghi chú tổng kết của kỳ" placeholder="Khoản nào nên chỉnh, việc gì muốn làm khác…" onChange={e=>setReview(e.target.value)}/>
  {changed&&<div className="wq-read"><p>Bản đang lưu: {saved?.text||'chưa có ghi chú'}</p><div className="wq-do"><button type="button" onClick={takeSaved}>Dùng bản đang lưu</button><button type="button" onClick={keepTyped}>Giữ bản đang nhập</button></div></div>}
  <div className="wq-do"><button type="button" data-main={dirty&&review.trim()?'':undefined} disabled={!review.trim()||!dirty} onClick={saveReview}><Check size={17} strokeWidth={2.5} aria-hidden="true"/>{saved&&!dirty?'Đã lưu':'Lưu ghi chú'}</button><button type="button" disabled={busy} onClick={()=>void create()}><FileText size={17} strokeWidth={2.3} aria-hidden="true"/>{busy?'Đang tạo…':'Tạo bản PDF'}</button></div>
  {error&&<p className="wq-note" data-bad="" role="alert"><span>{error}</span></p>}
  {documents.length>0&&<ul className="wq-rows">{documents.map(d=><li key={d.id}><button type="button" className="wq-row" onClick={()=>onDocument(d.id)}><RowInside picture="files" tone="sky" title={d.title.replace(' · ',': ')} detail="PDF, bản chụp lúc tạo" value={<ArrowUpRight size={18} aria-hidden="true"/>}/></button></li>)}</ul>}
  {keeping&&saved&&<CollectionTicket source={{kind:'record',refId:'wallet-review',runId:saved.id,title:saved.title}} onClose={()=>setKeeping(false)}/>}</section>;
}
/** Ba dòng dẫn tới phần giữ lại của một kỳ, đặt trong bảng Các kỳ đã lưu và Kết thúc kỳ. */
export function PeriodRows({cycle,notify,onDocument,children}:{cycle:BudgetCycle|null;notify:PeriodFiles['notify'];onDocument:PeriodFiles['onDocument'];children:(rows:TicketRows)=>ReactNode}){
 const {saved,review,setReview,saveReview,changed,takeSaved,keepTyped,busy,create,documents,error,text}=usePeriodFiles(cycle,notify),[keeping,setKeeping]=useState(false),source={kind:'record' as const,refId:'wallet-cycle',runId:cycle?.id||'',title:cycle?.title||''},{count}=useCollectionCount(source);
 const copy=()=>void navigator.clipboard?.writeText(text).then(()=>notify('Đã chép bản tổng kết.'),()=>notify('Chưa chép được. Giữ ngón tay lên chữ để chọn.')),download=()=>{try{downloadText(`toi-tu-lap-ky-${cycle?.id}.txt`,text);notify('Đã yêu cầu tải tệp .txt. Kiểm tra mục Tải xuống của trình duyệt.');}catch{notify('Chưa tạo được tệp. Dùng Chép thay thế.');}};
 const rows:TicketRows=!cycle?[]:[
  {kind:'link',name:'keep',tone:'yellow',Icon:FolderPlus,label:'Giữ vào bộ sưu tập',value:count?`${count} bộ`:undefined,onOpen:()=>setKeeping(true)},
  {kind:'page',name:'review',tone:'violet',Icon:StickyNote,label:'Điều muốn nhớ',value:saved?.text?'Đã ghi':undefined,tall:270,body:<div className="wt-lines"><textarea className="wt-area" rows={6} maxLength={1500} value={review} aria-label="Ghi chú tổng kết của kỳ" placeholder="Điều muốn giữ, khoản cần chỉnh, việc muốn làm khác…" onChange={e=>setReview(e.target.value)}/>
   {changed&&<div className="wt-compare"><p>Bản đang lưu: {saved?.text||'Chưa có ghi chú'}</p><button type="button" className="wt-press" onClick={takeSaved}>Dùng bản đang lưu</button><button type="button" className="wt-press" onClick={keepTyped}>Giữ bản đang nhập</button></div>}<button type="button" className="wt-press" disabled={!review.trim()} onClick={saveReview}><Check size={17} aria-hidden="true"/>Lưu ghi chú</button>{error&&<p className="wt-note" data-warn="" role="alert">{error}</p>}</div>},
  {kind:'page',name:'text',tone:'sky',Icon:FileText,label:'Bản chép, tải, PDF',value:documents.length?`${documents.length} bản PDF`:undefined,tall:300+documents.length*62,body:<div className="wt-lines">
   {documents.length>0&&<TicketFound label="Bản PDF của kỳ" end={<ArrowUpRight size={17} aria-hidden="true"/>} items={documents.map(d=>({key:d.id,picture:'files' as const,title:d.title,detail:'PDF, bản chụp tại lúc tạo',onClick:()=>onDocument(d.id)}))}/>}
   <pre className="wt-paper">{text}</pre><div className="wt-presses" data-three=""><button type="button" className="wt-press" onClick={copy}><Copy size={16} aria-hidden="true"/>Chép</button><button type="button" className="wt-press" onClick={download}><Download size={16} aria-hidden="true"/>Tải .txt</button><button type="button" className="wt-press" disabled={busy} aria-label="Tạo bản PDF để giữ riêng" onClick={()=>void create()}><FileText size={16} aria-hidden="true"/>{busy?'Đang tạo…':'Tạo PDF'}</button></div>{error&&<p className="wt-note" data-warn="" role="alert">{error}</p>}</div>},
 ];
 return <>{children(rows)}{keeping&&cycle&&<CollectionTicket source={source} onClose={()=>setKeeping(false)}/>}</>;
}

export function WalletDocumentDialog({document,onClose}:{document:WalletDocument;onClose:()=>void}){
 const [url,setUrl]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[keeping,setKeeping]=useState(false),ref=useRef(''),mounted=useRef(false);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;const pendingUrl=ref.current;if(pendingUrl)window.setTimeout(()=>URL.revokeObjectURL(pendingUrl),60000);};},[]);
 const prepare=async()=>{setBusy(true);setError('');try{const {createWalletPdf,walletPdfUrl}=await import('../lib/wallet-pdf.mjs');const bytes=await createWalletPdf(document.title,document.text);if(!mounted.current)return;if(ref.current)URL.revokeObjectURL(ref.current);ref.current=walletPdfUrl(bytes);setUrl(ref.current);}catch(cause){if(mounted.current)setError(cause instanceof Error?cause.message:'Chưa chuẩn bị được PDF. Bản tài liệu vẫn được giữ.');}finally{if(mounted.current)setBusy(false);}};
 return <><TicketForm title="Tài liệu kế hoạch PDF" tag="Tài liệu PDF" Icon={FileText} tone="lilac" className="wt-guide" picture="files" onClose={onClose} error={error} big={document.title.replace(' · ',': ')} sub="Bản chụp lúc tạo" long
  before={<><pre className="wt-paper">{document.text}</pre>{url&&<div className="wt-list"><a className="wt-row wt-link" href={url} target="_blank" rel="noopener noreferrer"><i className="wt-ic" data-tone="sky" aria-hidden="true"><ArrowUpRight size={18} strokeWidth={2.3}/></i><span>Mở PDF để xem</span></a></div>}</>}
  notes={['Giữ riêng trong Ví, chỉ lưu được vào thư mục Tệp. Thẻ kế hoạch trực tiếp vẫn ở thư mục Thẻ.']}
  tear={<TicketTear save={url?'Tải PDF':busy?'Đang chuẩn bị…':'Chuẩn bị PDF'} Icon={Download} link={url?{href:url,download:'toi-tu-lap-ke-hoach-'+document.id+'.pdf'}:undefined} onSave={()=>{if(!busy)void prepare();}} side={{label:'Bộ sưu tập',Icon:FolderPlus,aria:'Giữ tài liệu vào bộ sưu tập',onClick:()=>setKeeping(true)}}/>}/>
  {keeping&&<CollectionTicket source={{kind:'record',refId:'wallet-document',runId:document.id,title:document.title}} onClose={()=>setKeeping(false)}/>}</>;
}
