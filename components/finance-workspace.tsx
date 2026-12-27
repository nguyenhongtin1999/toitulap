'use client';
// Ví · Nơi giữ bảng tiền (số dư, khoản sắp thu, sắp chi, khoản dành, dự tính đi chơi) và các bảng ghi, sửa. Phần nhìn thấy của từng trang nằm ở tệp riêng.
import {useEffect,useState,type ReactNode} from 'react';
import {WalletRefundDialog,type WalletOpenSource,type WalletTaskRequest,type WalletTaskResult} from './wallet-budget-extras';
import {WalletBudgetWorkspace} from './wallet-budget-workspace';
import {activeBudget,applyBudgetCommand} from '../lib/wallet-budget.mjs';
import {CashWorkspace} from './cash-workspace';
import {SpentWorkspace} from './spent-workspace';
import {OutingWorkspace} from './outing-workspace';
import {CompareWorkspace} from './compare-workspace';
import {DoneLine,type Notify} from './wallet-page-kit';
import {useFinanceBack} from './use-money-changes';
import {BalancePanel,LinePanel} from './wallet-line-panels';
import {CostPanel} from './share-panels';
import {appStorage} from '../lib/app-storage';
import {useLife} from './life-workspace';
import {budgetSummary,cashProjection,readAmount} from '../lib/everyday-math.mjs';
import {uid,type Finance,type MoneyLine,type CostLine} from '../lib/everyday';
import {localDay} from '../lib/task-board';
import {useLifeSpace} from './use-life-space';
import {guessExpenseCategory,vnd} from '../lib/ledger';
import {repeatChanges} from '../lib/commitments';
import {whyNotSaved} from '../lib/money-undo';
import {balanceAfter,upperFirst} from '../lib/wallet-panel';
import {regularPictures} from '../lib/wallet-due';
import {linePicture} from '../lib/wallet-picture';
/** Trang tự đặt lời báo hoàn tác cạnh danh sách của mình; trang khác (như trang chính của Ví) thì báo bằng thông báo chung của app, cũng có nút Hoàn tác. */
const DONE_INSIDE:readonly string[]=['budget','cash','small','outing','compare'];
// `start`: phần điền sẵn khi mở biểu mẫu từ một ngày hoặc một ô gợi ý (tên khoản, ngày); người dùng vẫn sửa và bấm Lưu.
export type FinanceAction={id:number;type:'balance'|'reserve'|'income'|'expense'|'line'|'cycle';line?:MoneyLine;cycleId?:string;start?:Partial<Pick<MoneyLine,'title'|'day'>>};
type Props={notify:Notify;/** Trang đang mở; trang không thuộc nhóm này thì chỉ giữ các bảng. */view:string;onViewChange:(v:string)=>void;/** Đang ẩn số tiền ở trang Ví. */hidden:boolean;/** Nút ẩn, hiện số tiền trên thẻ đầu trang. */eye:ReactNode;/** Ba bài mẹo của trang đang mở. */tips:ReactNode;action?:FinanceAction;onOpenSource?:WalletOpenSource;onWalletTask?:(request:WalletTaskRequest)=>WalletTaskResult;walletTasks?:import('../lib/task-board').PersonalTask[];onRecord?:(kind:'expense'|'income')=>void;onOpenEntry?:(id:string)=>void};
/** Các trang đọc chung bảng tiền của Ví (Kỳ này, Dòng tiền, Chi đã ghi, Đi chơi, Cân nhắc mua) và những bảng ghi, sửa đi cùng. */
export function FinanceWorkspace({notify,view:tab,onViewChange:setTab,hidden,eye,tips,action,onOpenSource,onWalletTask,walletTasks=[],onRecord,onOpenEntry}:Props){
 const life=useLife(),f=life.values.finance,ledger=useLifeSpace('money'),back=useFinanceBack(notify),[undo,setUndo]=useState<{text:string;run:()=>void;turn:number}|null>(null),[seen,setSeen]=useState(tab);
 if(seen!==tab){setSeen(tab);setUndo(null);}
 const [budgetCycleLaunch,setBudgetCycleLaunch]=useState<{id:string;nonce:number}|null>(null),[budgetLineLaunch,setBudgetLineLaunch]=useState<{id:string;nonce:number}|null>(null);
 const [lineEditor,setLineEditor]=useState<MoneyLine|null>(null),[costEditor,setCostEditor]=useState<CostLine|null>(null),[balanceEditor,setBalanceEditor]=useState(false),[refundExpense,setRefundExpense]=useState<MoneyLine|null>(null);
 const [legacy,setLegacy]=useState<{moneyAvailable?:string;daysLeft?:string;buyName?:string;buyPrice?:string}>({});
 useEffect(()=>{try{setLegacy(JSON.parse(appStorage.getItem('ttl-os-tool-state')||'{}'));}catch{}},[]);
 /** Lưu; có `text` thì báo vừa làm gì, kèm nút Hoàn tác chỉ trả lại đúng phần vừa đổi. `away`: lưu xong sẽ sang trang khác, nên báo bằng thông báo chung. */
 const save=(next:Finance,text?:string,away=false)=>{
  const after={...next,updatedAt:Date.now()};if(!life.set('finance',after))return false;
  const run=back(f,after,()=>setUndo(null));
  if(!text||away||!DONE_INSIDE.includes(tab)){setUndo(null);if(text)notify(text,run);}else setUndo(old=>({text,run,turn:(old?.turn??0)+1}));
  return true;
 };
 const called=(l:{title:string},plain:string)=>l.title.trim()?upperFirst(l.title.trim()):plain;
 const put=(next:Finance,text?:string,away?:boolean)=>{if(!save(next,text,away)){notify(whyNotSaved(next));return false;}return true;};
 /** Cho các bảng tự báo lỗi ngay trong bảng: lưu được thì true, không thì lời giải thích. */
 const keep=(next:Finance,text:string)=>save(next,text)||whyNotSaved(next);
 const summary=budgetSummary(f),done=undo&&<DoneLine key={undo.turn} text={undo.text} onUndo={undo.run} notify={notify}/>;
 const openLine=(line:MoneyLine)=>{if(line.kind==='refund'){const original=f.lines.find(l=>l.id===line.refundFor);if(original)setRefundExpense(original);return;}if(line.paymentFor||line.kind==='reserve'&&line.budget){setBudgetLineLaunch({id:line.id,nonce:Date.now()});setTab('budget');}else setLineEditor({...line});};
 const newLine=(kind:MoneyLine['kind'],start?:FinanceAction['start'])=>setLineEditor({id:uid(),title:'',amount:'',day:kind==='reserve'?'':localDay(),kind,paid:false,...start});
 useEffect(()=>{if(!action)return;if(action.type==='cycle'&&action.cycleId){setTab('budget');setBudgetCycleLaunch({id:action.cycleId,nonce:action.id});}else if(action.type==='balance'){setBalanceEditor(true);}else if(action.type==='line'&&action.line)openLine(action.line);else if(action.type==='reserve'&&activeBudget(f)){setTab('budget');setBudgetLineLaunch({id:'new',nonce:action.id});}else if(['reserve','income','expense'].includes(action.type))newLine(action.type as MoneyLine['kind'],action.start);},[action]);
 const today=localDay(),cycle=activeBudget(f),known=(id:string)=>f.lines.some(l=>l.id===id),waiting=f.lines.filter(l=>!l.paid&&l.day&&(l.kind==='expense'||l.kind==='income'));
 return <div className="wallet-tool-body" data-wallet-tool={tab}>{tab==='budget'&&<WalletBudgetWorkspace notify={notify} hidden={hidden} eye={eye} tips={tips} done={done} onEditLine={openLine} initialCycle={budgetCycleLaunch} initialLine={budgetLineLaunch} onLaunchHandled={()=>{setBudgetCycleLaunch(null);setBudgetLineLaunch(null);}} onOpenSource={onOpenSource} onWalletTask={onWalletTask} walletTasks={walletTasks}/>}
 {tab==='outing'&&<OutingWorkspace finance={f} hidden={hidden} eye={eye} tips={tips} done={done} notify={notify} onSave={put} onEdit={setCostEditor} onOpen={setTab}/>}
 {tab==='cash'&&<CashWorkspace finance={f} today={today} hidden={hidden} eye={eye} tips={tips} done={done} onBalance={()=>setBalanceEditor(true)} onNew={(kind,title)=>newLine(kind,title?{title}:undefined)} onOpen={openLine} onSettle={line=>put({...f,lines:f.lines.map(l=>l.id===line.id?line:l)},`Đã ghi ${line.kind==='income'?'đã nhận':'đã chi'} ${called(line,'khoản này')}.`)}/>}
 {tab==='small'&&<SpentWorkspace finance={f} items={ledger.items} today={today} hidden={hidden} eye={eye} tips={tips} done={done} onOpenLine={openLine} onOpenEntry={id=>onOpenEntry?.(id)} onRecord={onRecord&&(()=>onRecord('expense'))}/>}
 {tab==='compare'&&<CompareWorkspace finance={f} hidden={hidden} eye={eye} tips={tips} done={done} legacy={legacy} notify={notify} onSave={put} onOpen={setTab}/>}
 {balanceEditor&&<BalancePanel balance={f.balance} end={f.end} reserved={summary.reserved} cycle={!!cycle} today={today} onClose={()=>setBalanceEditor(false)} onSave={draft=>{try{return save(cycle?applyBudgetCommand(f,{type:'reconcile',id:uid(),at:Date.now(),expectedRevision:f.budget?.revision||0,amountVnd:readAmount(draft.balance),excludesFund:draft.excludesFund}):{...f,balance:draft.balance,end:draft.end},draft.balance===''?'Đã bỏ số tiền hiện có.':`Đã ghi đang có ${vnd(readAmount(draft.balance)??0)}.`);}catch(cause){notify((cause as Error).message);return false;}}}/>}
 {lineEditor&&<LinePanel key={lineEditor.id} line={lineEditor} isNew={!known(lineEditor.id)} today={today} hidden={hidden} envelopes={cycle?cycle.envelopes:null} remaining={summary.remaining===null?null:summary.remaining+(lineEditor.kind==='reserve'&&!lineEditor.paid&&known(lineEditor.id)?readAmount(lineEditor.amount)??0:0)}
  taken={new Set([...waiting.map(l=>linePicture({title:l.title,income:l.kind==='income'})),...regularPictures(ledger.items)])} marks={new Set(f.lines.filter(l=>l.id!==lineEditor.id&&l.day&&l.kind!=='reserve').map(l=>l.day))} after={line=>balanceAfter(readAmount(f.balance),cashProjection({...f,end:''}),line)} onClose={()=>setLineEditor(null)}
  onSave={(line,envelopeId)=>{const next=cycle&&envelopeId!==undefined&&line.kind==='expense'?{...line,budget:{cycleId:cycle.id,envelopeId}}:line;return keep({...f,lines:known(next.id)?f.lines.map(l=>l.id===next.id?next:l):[...f.lines,next]},`${known(next.id)?'Đã lưu':'Đã thêm'} ${called(next,'khoản này')}.`);}}
  onRepeat={!known(lineEditor.id)&&ledger.ready?draft=>{const guess=guessExpenseCategory(draft.title),result=ledger.apply(repeatChanges(draft,guess==='Khác'?'Hóa đơn':guess,today));notify(result.ok?`Đã thêm ${draft.title}, lặp lại ${{week:'mỗi tuần',month:'mỗi tháng',year:'mỗi năm'}[draft.every]}. Xem ở Hóa đơn & định kỳ.`:result.reason);return result.ok;}:null}
  onDelete={()=>{if(f.lines.some(l=>l.refundFor===lineEditor.id))return 'Khoản này có tiền được hoàn. Bấm “Ghi tiền được hoàn”, gỡ lần hoàn rồi hãy xoá.';if(f.lines.some(l=>l.paymentFor===lineEditor.id))return 'Khoản này có lần trả đã ghi. Gỡ lần trả ở Kỳ này rồi hãy xoá.';if(put({...f,lines:f.lines.filter(l=>l.id!==lineEditor.id)},`Đã xoá ${called(lineEditor,'khoản này')}.`))setLineEditor(null);return null;}} onRefund={lineEditor.paid&&known(lineEditor.id)?()=>{setRefundExpense(lineEditor);setLineEditor(null);}:null}/>}
 {refundExpense&&<WalletRefundDialog expense={refundExpense} notify={notify} onClose={()=>setRefundExpense(null)}/>}
 {costEditor&&<CostPanel key={costEditor.id} type="outing" line={costEditor} isNew={!f.outing.lines.some(l=>l.id===costEditor.id)} names={null} count={f.outing.people} onClose={()=>setCostEditor(null)}
  onSave={line=>{const rows=f.outing.lines;const old=rows.some(l=>l.id===line.id);return put({...f,outing:{...f.outing,lines:old?rows.map(l=>l.id===line.id?line:l):[...rows,line]}},`${old?'Đã lưu':'Đã thêm'} ${called(line,'khoản này')}.`);}}
  onDelete={()=>{if(put({...f,outing:{...f.outing,lines:f.outing.lines.filter(l=>l.id!==costEditor.id)}},`Đã xoá ${called(costEditor,'khoản này')}.`))setCostEditor(null);}}/>}
 </div>;
}
