'use client';
import {useState} from 'react';
import {ArrowDownLeft,ArrowUpRight,Check,Clock3,Layers,Link2,MapPin,PiggyBank,Plus,RefreshCw,Target,Trash2,WalletCards} from 'lucide-react';
import {TicketChips,type TicketSay} from './wallet-ticket';
import {TicketGoal,TicketStairs} from './wallet-ticket-parts';
import {TicketForm,dayField,noteField} from './wallet-ticket-form';
import {SavingsJars} from './commitments-workspace';
import {TextExport} from './everyday-shared';
import {useBudgetCommands} from './use-wallet-budget';
import {BudgetJar,BudgetStatus,walletDate,walletStamp} from './wallet-budget-ui';
import {activeBudget,budgetCycleSummary,fundBalance} from '../lib/wallet-budget.mjs';
import {money} from '../lib/everyday';
import type {FundEntry} from '../lib/wallet-budget-types';
import {readAmount} from '../lib/everyday-math.mjs';
import {localDay} from '../lib/task-board';
import {amountOf} from '../lib/ledger';
import {savingSteps} from '../lib/wallet-panel';
import {wordPicture,type PictureId} from '../lib/wallet-picture';
export function WalletFundWorkspace({notify,onTask}:{notify:(text:string)=>void;onTask:(title:string,source:string)=>void}){
 const {life,finance:f,error,setError,run,reset}=useBudgetCommands(),c=activeBudget(f),s=budgetCycleSummary(f),total=fundBalance(f),target=readAmount(f.fund.target),unknown=f.fund.entries.filter(e=>readAmount(e.amount)===null).length,progress=target!==null&&target>0?Math.min(100,Math.floor(total/target*100)):null,reserve=s?.envelopes.find(e=>e.key==='emergency');
 const [panel,setPanel]=useState<'entry'|'settings'|null>(null),[kind,setKind]=useState<'contribution'|'use'>('contribution'),[undo,setUndo]=useState<FundEntry|null>(null);
 const open=(kind:'contribution'|'use')=>{reset();setKind(kind);setPanel('entry');},openSettings=()=>{reset();setPanel('settings');};
 return <div className="wallet-budget-plan wb-fund"><section className="wb-fund-overview"><div className="wb-section-heading"><BudgetStatus>Sổ tiền thực sự để riêng</BudgetStatus><button type="button" className="wb-icon" aria-label="Sửa tên và mục tiêu quỹ" onClick={openSettings}><RefreshCw size={18}/></button></div><div className="wb-fund-main"><BudgetJar item={{key:'emergency',tone:'mint'}}/><div><h3>{f.fund.title||'Quỹ dự phòng'}</h3><span>{unknown?'Quỹ đã biết số tiền':'Quỹ đã ghi'}</span><strong>{money(total)}</strong></div></div>{progress!==null?<><div className="wb-fund-progress" role="progressbar" aria-label="Tiến độ theo sổ quỹ" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}><span style={{width:progress+'%'}}/></div><p>{progress}% mục tiêu {money(target!)} · còn {money(Math.max(0,target!-total))}</p></>:<p>Đặt mục tiêu khi bạn muốn. Các lần ghi vẫn được giữ.</p>}{f.fund.place&&<p>Nơi bạn ghi cất quỹ: {f.fund.place}</p>}{f.fund.reconciledAt&&<small>Đối chiếu ngày {walletStamp(f.fund.reconciledAt)}.</small>}<div className="wb-actions"><button type="button" className="life-primary" onClick={()=>open('contribution')}><Plus size={18}/>Đã để riêng</button><button type="button" className="life-secondary" disabled={total<=0||unknown>0} onClick={()=>open('use')}><ArrowUpRight size={18}/>Đã dùng quỹ</button></div></section>
 {reserve&&<section className="wb-fund-link"><Link2 size={21}/><div><strong>Dự kiến dành kỳ này</strong><b><BudgetMoney value={reserve.plannedVnd}/></b><p>Đã ghi để riêng có liên kết: {money(reserve.contributed)}. Kế hoạch và quỹ thực đã ghi là hai số khác nhau.</p></div></section>}
 <div className="wb-section-heading"><div><h3>Những lần đã ghi</h3><p>Đóng góp và sử dụng, không ghi thành thu nhập</p></div></div>{unknown>0&&<p className="wb-message">Có {unknown} lần ghi cũ chưa có tiền, tổng chưa đầy đủ. Xem lại trước khi ghi dùng quỹ.</p>}
 {undo&&<div className="wb-message"><span>Đã gỡ lần ghi quỹ.</span><button type="button" className="wb-link" onClick={()=>run('restore-fund',{entry:undo},()=>setUndo(null))}>Hoàn tác</button></div>}
 {f.fund.entries.map(entry=><article className="wb-fund-entry" key={entry.id}><span className="wb-fund-symbol" data-use={entry.kind==='use'||undefined}>{entry.kind==='use'?<ArrowUpRight size={20}/>:<ArrowDownLeft size={20}/>}</span><span><strong>{entry.kind==='use'?'Đã dùng quỹ':'Đã thực sự để riêng'}</strong><small>{walletDate(entry.day)}{entry.budget?' · Gắn với phần dành':''}</small>{entry.note&&<p>{entry.note}</p>}</span><b>{entry.kind==='use'?'−':'+'}{entry.amount===''?'Chưa biết':money(Number(entry.amount))}</b><button type="button" className="wb-icon" aria-label={'Gỡ lần ghi '+(entry.amount?money(Number(entry.amount)):'chưa có tiền')} onClick={()=>run('remove-fund',{entryId:entry.id},()=>{setUndo(entry);notify('Đã gỡ lần ghi quỹ. Có thể Hoàn tác.');})}><Trash2 size={17}/></button></article>)}
 {!f.fund.entries.length&&<div className="wb-empty"><BudgetJar item={{key:'emergency',tone:'mint'}} small/><h4>Quỹ nhỏ bắt đầu từ một lần để riêng.</h4><p>Chỉ ghi khi đã thực sự làm. Không có mức đóng góp bắt buộc.</p></div>}{error&&!panel&&<p className="wb-message" role="alert">{error}</p>}
 <details className="wb-details"><summary><Clock3 size={17}/>Đối chiếu và giữ bản ghi</summary><p>So tổng với tiền đang giữ riêng. Nếu chênh, kiểm tra lần ghi thiếu hoặc trùng trước khi thêm.</p><button type="button" className="life-secondary" onClick={()=>run('fund-reconcile',{},()=>notify('Đã ghi ngày bạn đối chiếu quỹ.'))}><Check size={17}/>Tôi đã đối chiếu sổ quỹ</button><TextExport title="so-quy" text={`TÔI TỰ LẬP · ${f.fund.title}\nMục tiêu: ${target===null?'Chưa đặt':money(target)}\n${f.fund.entries.map(e=>`${e.day} · ${e.kind==='use'?'Dùng quỹ −':'Để riêng +'}${e.amount===''?'Chưa biết':money(Number(e.amount))}${e.note?' · '+e.note:''}`).join('\n')}\nQuỹ đã biết: ${money(total)}\n${unknown} lần chưa biết số tiền. Sổ cá nhân, không xác nhận tiền ngân hàng.`}/><button type="button" className="wb-link" onClick={()=>onTask('Đối chiếu quỹ '+(f.fund.title||'dự phòng'),'Quỹ nhỏ')}>Thêm việc xem lại quỹ</button></details>
 <SavingsJars notify={notify}/>
 {panel==='entry'&&<FundEntryPanel key={kind} start={kind} name={f.fund.title||'Quỹ dự phòng'} total={total} target={target} stuck={unknown>0?`Còn ${unknown} lần ghi chưa có tiền. Bổ sung trước khi ghi dùng quỹ.`:total<=0?'Quỹ đang có 0 ₫, chưa lấy ra được.':null} envelopes={c?.envelopes??null} error={error} onClose={()=>setPanel(null)} onGoal={openSettings}
  onSave={entry=>run('fund',entry,()=>{setPanel(null);notify('Đã lưu sổ quỹ. Đối chiếu tiền hiện có của kỳ nếu thay đổi.');})}/>}
 {panel==='settings'&&<FundGoalPanel total={total} title={f.fund.title} target={target} place={f.fund.place||''} error={error} onClose={()=>setPanel(null)}
  onSave={next=>{if(life.set('finance',{...f,fund:{...f.fund,...next},updatedAt:Date.now()})){setPanel(null);notify('Đã cập nhật thông tin quỹ.');}else setError('Chưa lưu được. Phần đang nhập được giữ.');}}/>}
 </div>;
}
/** Cất vào hoặc lấy ra khỏi quỹ (mẫu 266). Chạm nhãn để đổi chiều; quỹ trống thì nói rõ vì sao chưa lấy ra được. */
function FundEntryPanel({start,name,total,target,stuck,envelopes,error,onSave,onGoal,onClose}:{start:'contribution'|'use';name:string;total:number;target:number|null;stuck:string|null;envelopes:readonly {id:string;name:string}[]|null;error:string;onSave:(entry:Record<string,unknown>)=>void;onGoal:()=>void;onClose:()=>void}){
 const today=localDay(),[use,setUse]=useState(start==='use'),[value,setValue]=useState(''),[day,setDay]=useState(today),[note,setNote]=useState(''),[envelope,setEnvelope]=useState(''),[tell,setTell]=useState<TicketSay|null>(null);
 const amount=amountOf(value)??0,after=total+(use?-amount:amount);
 return <TicketForm title={use?'Ghi đã dùng quỹ':'Ghi đã để riêng'} tag={use?'Đã dùng quỹ':'Đã để riêng'} Icon={use?ArrowUpRight:PiggyBank} tone={use?'blue':'green'} picture="savings" frame={[138,131]} onClose={onClose} error={error} tell={tell} onHush={()=>setTell(null)}
  swap={{label:use?'chạm để ghi đã để riêng':'chạm để ghi đã dùng quỹ',onSwap:()=>{if(!use&&stuck)setTell({text:stuck});else{setTell(null);setUse(!use);}}}}
  lead={`${use?'Lấy từ':'Cất vào'} ${name}`} amount={{label:use?'Số tiền đã dùng từ quỹ':'Số tiền vừa để riêng',value,onChange:setValue,max:use?total:undefined}}
  sub={amount?`Quỹ sẽ ${use?'còn':'có'} ${money(Math.max(0,after))}`:total?`Quỹ đang có ${money(total)}`:'Lần cất đầu tiên'}
  before={<TicketGoal before={total} change={use?-amount:amount} target={target} onSet={onGoal}/>}
  rows={[!use&&!!envelopes?.length&&{kind:'pick',name:'envelope',tone:'violet',Icon:Layers,label:'Phần dành của kỳ',value:envelope,onChange:setEnvelope,items:[{id:'',label:'Không gắn'},...envelopes.map(e=>({id:e.id,label:e.name}))]},
   dayField('Ngày',day,setDay,today,{side:'past',max:today}),noteField(note,setNote,use?'dùng cho việc gì…':'tiền từ đâu, cất ở đâu…')]}
  notes={[!!envelope&&'Lần ghi này thay phần cần giữ của hũ, không cộng hai lần.',!!envelopes&&'Tiền hiện có của kỳ vẫn cần bạn đối chiếu riêng.']}
  checks={[{bad:!amount,text:'Nhập số tiền trước khi lưu.',at:'amount'},{bad:use&&amount>total,text:`Quỹ chỉ còn ${money(total)}.`,at:'amount'}]}
  save={use?'Ghi đã dùng quỹ':'Ghi đã để riêng'} onSave={()=>onSave({kind:use?'use':'contribution',amountVnd:amount,day,note,...(!use&&envelope?{envelopeId:envelope}:{})})}/>;
}
const FUND_IDEAS:readonly (readonly [string,PictureId])[]=[['Quỹ dự phòng','savings'],['Quỹ sức khoẻ','health'],['Quỹ sửa xe','repair'],['Quỹ về quê','bus'],['Quỹ gia đình','family']];
/** Tên, mục tiêu và nơi cất quỹ (mẫu 271). Quỹ không hẹn ngày nên các bậc là mốc chia đều. */
function FundGoalPanel({total,title,target,place,error,onSave,onClose}:{total:number;title:string;target:number|null;place:string;error:string;onSave:(next:{title:string;target:string;place:string})=>void;onClose:()=>void}){
 const [name,setName]=useState(title),[value,setValue]=useState(target===null?'':String(target)),[where,setWhere]=useState(place),goal=amountOf(value)??0,left=goal-total;
 return <TicketForm title="Quỹ theo cách của bạn" tag="Quỹ của bạn" Icon={Target} tone="green" picture={wordPicture(name)??'savings'} onClose={onClose} error={error}
  lead={name.trim()||'Quỹ dự phòng'} amount={{label:'Mục tiêu tự đặt',value,onChange:setValue,steps:[500_000,1_000_000,5_000_000,10_000_000]}} sub={!goal?'Chưa có mục tiêu thì để trống':left>0?`Còn thiếu ${money(left)}`:'Quỹ đã đủ mục tiêu này'}
  before={<><TicketChips label="Quỹ dành cho" items={FUND_IDEAS.map(([label,picture])=>({key:label,label,picture,data:label}))} picked={FUND_IDEAS.some(([label])=>label===name)?name:null} onPick={item=>setName(item.data)}/><TicketStairs steps={savingSteps(total,goal,null)}/></>}
  rows={[{kind:'text',name:'name',tone:'yellow',Icon:PiggyBank,label:'Tên quỹ',value:name,onChange:setName,placeholder:'Quỹ dự phòng'},{kind:'fact',name:'now',tone:'mint',Icon:WalletCards,label:'Quỹ đang có',value:money(total)},{kind:'text',name:'place',tone:'sky',Icon:MapPin,label:'Nơi cất',value:where,onChange:setWhere,max:160,placeholder:'sổ tiết kiệm, ngăn tủ…'}]}
  notes={['Đổi mục tiêu không chuyển tiền. Đừng ghi mật khẩu hay mã truy cập.']}
  checks={[{bad:value!==''&&amountOf(value)===null,text:'Chưa đọc được số tiền. Ví dụ: 10000000 hoặc 10tr.',at:'amount'}]}
  save="Lưu thông tin quỹ" onSave={()=>onSave({title:name.trim()||'Quỹ dự phòng',target:goal?String(goal):'',place:where.trim()})}/>;
}
function BudgetMoney({value}:{value:number|null}){return <>{value===null?'Chưa biết':money(value)}</>;}
