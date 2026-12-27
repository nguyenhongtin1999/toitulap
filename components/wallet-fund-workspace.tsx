'use client';
// Ví · Trang Quỹ, hai phần: Quỹ (tiền thật sự đã để riêng: đang có bao nhiêu, đủ chi bao lâu, từng tháng, từng lần ghi, đối chiếu) và Hũ mục tiêu (wallet-jars.tsx).
// Sổ quỹ nằm ở `finance.fund`, mọi lần ghi đi qua applyBudgetCommand; phép tính để trình bày ở lib/wallet-pages.ts, khung dùng chung ở wallet-page-kit.tsx.
import { useMemo, useState, type ReactNode } from 'react';
import { ArrowUpRight, Check, Copy, Layers, MapPin, Minus, Pencil, PiggyBank, Plus, Target, Trash2, WalletCards } from 'lucide-react';
import { TicketChips, type TicketSay } from './wallet-ticket';
import { TicketGoal, TicketStairs } from './wallet-ticket-parts';
import { TicketForm, dayField, noteField } from './wallet-ticket-form';
import { JarsTab } from './wallet-jars';
import { Agenda, HeroStats, HeroTag, HideButton, Meter, PageHero, PageTabs, Sum, WalletPage, WayRow, sized, type Notify } from './wallet-page-kit';
import { useFinanceBack } from './use-money-changes';
import { useBudgetCommands } from './use-wallet-budget';
import { useMoneyBook } from './use-money-book';
import { activeBudget, budgetCycleSummary, fundBalance } from '../lib/wallet-budget.mjs';
import { money } from '../lib/everyday';
import type { FundEntry } from '../lib/wallet-budget-types';
import { readAmount } from '../lib/everyday-math.mjs';
import { localDay } from '../lib/task-board';
import { amountOf, vnd } from '../lib/ledger';
import { firstDays, fundCover, fundMonths, fundPace, longText, takeFundTab, type FundTab } from '../lib/wallet-pages';
import { savingSteps, upperFirst } from '../lib/wallet-panel';
import { compactMoney, dayMonth, roundMoney } from '../lib/wallet-widget';
import { wordPicture, type PictureId } from '../lib/wallet-picture';

const monthText = (month: string, today: string) => `Th ${Number(month.slice(5))}${month.slice(0, 4) === today.slice(0, 4) ? '' : `/${month.slice(0, 4)}`}`;

export function WalletFundWorkspace({ notify, onTask, hidden, onToggleHidden, onOpen, tips }: { notify: Notify; onTask: (title: string, source: string) => void; hidden: boolean; onToggleHidden: () => void; onOpen: (tool: string) => void; tips?: ReactNode }) {
  const { life, finance: f, error, setError, run, reset } = useBudgetCommands(notify), undo = useFinanceBack(notify), book = useMoneyBook(), today = localDay(), fund = f.fund, entries = fund.entries;
  const cycle = activeBudget(f), summary = budgetCycleSummary(f), reserve = summary?.envelopes.find(e => e.key === 'emergency');
  const total = fundBalance(f), target = readAmount(fund.target), goal = target !== null && target > 0 ? target : null, unknown = entries.filter(e => readAmount(e.amount) === null).length, left = goal === null ? null : Math.max(0, goal - total), name = fund.title || 'Quỹ dự phòng';
  const [tab, setTab] = useState<FundTab>(takeFundTab), [panel, setPanel] = useState<'entry' | 'settings' | null>(null), [kind, setKind] = useState<'contribution' | 'use'>('contribution'), [editing, setEditing] = useState<FundEntry | null>(null), [all, setAll] = useState(false);
  const open = (next: 'contribution' | 'use', entry: FundEntry | null = null) => { reset(); setKind(next); setEditing(entry); setPanel('entry'); }, settings = () => { reset(); setPanel('settings'); };
  const amount = (n: number) => hidden ? '••••' : vnd(n), brief = (n: number) => hidden ? '••••' : roundMoney(n), tiny = (n: number) => hidden ? '••' : compactMoney(n).join('');

  const months = useMemo(() => fundMonths(entries, today), [entries, today]), pace = useMemo(() => fundPace(entries, total, goal, today), [entries, total, goal, today]), cover = useMemo(() => fundCover(book.items, total, today), [book.items, total, today]);
  const tall = Math.max(1, ...months.flatMap(m => [m.in, m.out])), saved = months.reduce((n, m) => n + m.in - m.out, 0), used = months.some(m => m.out > 0), now = months[months.length - 1]!, text = amount(total);
  const remove = (entry: FundEntry) => run('remove-fund', { entryId: entry.id }, back => { setPanel(null); notify('Đã xoá một lần ghi quỹ.', back); });
  const said = (entry: { amountVnd: number; kind: string }) => entry.kind === 'use' ? `lấy ${vnd(entry.amountVnd)} khỏi quỹ` : `cất ${vnd(entry.amountVnd)} vào quỹ`;
  // Các lần ghi xếp mới nhất trước; cùng ngày thì giữ thứ tự đã ghi.
  const groups = useMemo(() => { const days = new Map<string, FundEntry[]>(); for (const e of [...entries].sort((a, b) => b.day.localeCompare(a.day))) days.set(e.day, [...(days.get(e.day) ?? []), e]); return [...days].map(([day, rows]) => ({ day, rows })); }, [entries]);
  const shown = all ? groups : firstDays(groups, 5), more = entries.length - shown.reduce((n, g) => n + g.rows.length, 0);
  const copyBook = async () => {
    const lines = [`TÔI TỰ LẬP, ${name}`, `Mục tiêu: ${goal === null ? 'chưa đặt' : money(goal)}`, ...entries.map(e => `${e.day.split('-').reverse().join('/')}: ${e.kind === 'use' ? 'dùng quỹ −' : 'để riêng +'}${e.amount === '' ? 'chưa biết' : money(Number(e.amount))}${e.note ? `, ${e.note}` : ''}`), `Quỹ đã biết: ${money(total)}`, ...(unknown ? [`${unknown} lần chưa biết số tiền.`] : []), 'Sổ cá nhân, không xác nhận tiền ngân hàng.'];
    try { await navigator.clipboard.writeText(lines.join('\n')); notify('Đã chép sổ quỹ.'); } catch { notify('Chưa chép được. Thử lại sau khi mở app bằng trình duyệt khác.'); }
  };

  return <WalletPage name="fund">
    <PageTabs label="Phần của trang Quỹ" value={tab} onPick={setTab} items={[{ id: 'fund', label: 'Quỹ', Icon: PiggyBank }, { id: 'jars', label: 'Hũ mục tiêu', Icon: Target }]} />
    {tab === 'jars' ? <JarsTab today={today} hidden={hidden} notify={notify} eye={<HideButton hidden={hidden} onToggle={onToggleHidden} />} /> : <>
      <PageHero hue="green" label={name} picture="savings" tag={<HeroTag Icon={PiggyBank} label={`${name}, sửa tên, mục tiêu và nơi cất`} end={<Pencil size={14} strokeWidth={2.5} aria-hidden="true" />} onClick={settings}>{name}</HeroTag>} lead={<>Đang có<HideButton hidden={hidden} onToggle={onToggleHidden} /></>} value={text} size={sized(text)}
        sub={cover ? <>Đủ chi khoảng <b>{longText(cover.days)}</b> nếu không có thu nhập</> : total ? 'Ghi Thu chi đều để biết quỹ đủ dùng bao lâu' : 'Ghi lần đầu khi bạn đã thật sự để riêng tiền'}>
        <Meter value={goal === null ? 0 : Math.min(1, total / goal)} label={goal === null ? 'Chưa đặt mục tiêu' : `Đã được ${Math.floor(total / goal * 100)}% mục tiêu`} />
        <p className="wq-ends">{goal === null ? <><span>Chưa đặt mục tiêu</span><button type="button" onClick={settings}>Đặt mục tiêu</button></> : <><span><b>{Math.floor(total / goal * 100)}%</b> của {brief(goal)}</span><span>{left ? <>còn thiếu <b>{brief(left)}</b></> : <b>Đã đủ mục tiêu</b>}</span></>}</p>
        <div className="wq-do"><button type="button" data-main="" onClick={() => open('contribution')}><Plus size={18} strokeWidth={2.6} aria-hidden="true" />Cất vào</button><button type="button" disabled={total <= 0 || unknown > 0} onClick={() => open('use')}><Minus size={18} strokeWidth={2.6} aria-hidden="true" />Lấy ra</button></div>
        <HeroStats items={[[`${now.in - now.out < 0 ? '−' : ''}${brief(now.in - now.out)}`, 'Tháng này', now.in - now.out < 0], [brief(pace.perMonth), 'Mỗi tháng'], [left === 0 ? 'Đã đủ' : pace.doneBy ? monthText(pace.doneBy, today) : 'Chưa rõ', 'Dự kiến đủ']]} />
      </PageHero>

      {error && !panel && <p className="wq-alert" role="alert"><span>{error}</span></p>}
      {unknown > 0 && <p className="wq-alert" role="status"><span>Có {unknown} lần ghi cũ chưa có số tiền nên tổng chưa đầy đủ. Chạm vào lần ghi ấy để thêm số tiền rồi mới lấy ra được.</span></p>}

      <section className="wh-card" aria-labelledby="wq-months">
        <div className="wh-head"><h3 className="wh-title" id="wq-months">Sáu tháng qua</h3>{saved !== 0 && <span className="wq-side">{saved > 0 ? '+' : '−'}{brief(saved)}</span>}</div>
        <ol className="wq-columns" aria-label="Tiền cất vào và lấy ra từng tháng">{months.map(m => <li key={m.month} data-now={m === now || undefined}><span className="wq-hear">Tháng {Number(m.month.slice(5))}: cất vào {amount(m.in)}{m.out ? `, lấy ra ${amount(m.out)}` : ''}</span><b aria-hidden="true">{m.in ? tiny(m.in) : '0'}</b><i aria-hidden="true"><u style={{ height: `${m.in ? Math.max(6, m.in / tall * 100) : 0}%` }} />{m.out > 0 && <u data-out="" style={{ height: `${Math.max(6, m.out / tall * 100)}%` }} />}</i><span aria-hidden="true">Th {Number(m.month.slice(5))}</span></li>)}</ol>
        {used ? <p className="wq-keys" aria-hidden="true"><span><i />Cất vào</span><span><i data-out="" />Lấy ra</span></p> : <p className="wq-note">{entries.length ? 'Mỗi cột là số tiền bạn đã cất trong tháng ấy.' : 'Mỗi lần cất tiền, cột của tháng ấy cao thêm.'}</p>}
      </section>

      <section className="wh-card" aria-labelledby="wq-entries">
        <div className="wh-head"><h3 className="wh-title" id="wq-entries">Các lần ghi{entries.length > 0 && <small>{entries.length} lần</small>}</h3></div>
        <Agenda label="Các lần cất vào và lấy ra" today={today} withMonth days={entries.length ? shown.map(g => ({ day: g.day, rows: g.rows.map(e => { const use = e.kind === 'use', note = e.note?.trim(); return { id: e.id, picture: (use ? wordPicture(note ?? '') ?? 'wallet' : 'savings') as PictureId, tone: use ? 'peach' as const : 'mint' as const, title: note ? upperFirst(note) : use ? 'Lấy ra dùng' : 'Cất vào quỹ', detail: [note ? use ? 'Lấy ra dùng' : 'Cất vào quỹ' : '', e.budget ? 'gắn phần dành của kỳ' : ''].filter(Boolean).join(', ') || undefined,
          value: e.amount === '' ? 'Chưa có tiền' : <Sum>{`${hidden ? '' : use ? '−' : '+'}${amount(Number(e.amount))}`}</Sum>, income: !use && e.amount !== '', soft: e.amount === '', label: `Sửa lần ghi ${e.amount ? amount(Number(e.amount)) : 'chưa có tiền'} ngày ${dayMonth(e.day)}`, onOpen: () => open(use ? 'use' : 'contribution', e), act: { Icon: Trash2, label: `Gỡ lần ghi ${e.amount ? amount(Number(e.amount)) : 'chưa có tiền'} ngày ${dayMonth(e.day)}`, onClick: () => remove(e) } }; }) })) : [{ day: today, rows: [], ask: <><span>Chưa cất lần nào</span><button type="button" onClick={() => open('contribution')}>Cất vào</button></> }]} />
        {more > 0 && <button type="button" className="wq-more" onClick={() => setAll(true)}>Xem cả {entries.length} lần ghi</button>}
      </section>

      <section className="wh-card" aria-labelledby="wq-check">
        <div className="wh-head"><h3 className="wh-title" id="wq-check">Khớp với tiền thật</h3></div>
        <p className="wq-note">So {amount(total)} với tiền bạn đang giữ. Lệch thì xem lại lần ghi thiếu hoặc ghi trùng.</p>
        <dl className="wq-facts"><div><dt>Nơi cất</dt><dd><button type="button" onClick={settings}>{fund.place || 'Thêm nơi cất'}</button></dd></div><div><dt>Lần đối chiếu gần nhất</dt><dd>{fund.reconciledAt ? new Date(fund.reconciledAt).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }) : 'Chưa có'}</dd></div></dl>
        <div className="wq-do"><button type="button" data-main="" data-once="" disabled={unknown > 0} onClick={() => run('fund-reconcile', {}, back => notify('Đã ghi ngày bạn đối chiếu quỹ.', back))}><Check size={18} strokeWidth={2.8} aria-hidden="true" />Đã khớp hôm nay</button><button type="button" onClick={() => void copyBook()}><Copy size={17} strokeWidth={2.3} aria-hidden="true" />Chép sổ</button></div>
        <ul className="wq-ways">{reserve && <li><WayRow picture="wallet" tone="violet" title="Phần dành của kỳ này" text={reserve.plannedVnd === null ? `Đã cất ${amount(reserve.contributed)}` : `Dự kiến ${brief(reserve.plannedVnd)}, đã cất ${brief(reserve.contributed)}`} onClick={() => onOpen('budget')} /></li>}<li><WayRow picture="due" tone="peach" title="Nhắc tôi xem lại quỹ" text="Thêm một việc vào danh sách Việc" onClick={() => onTask(`Đối chiếu quỹ ${name}`, 'Quỹ nhỏ')} /></li></ul>
      </section>
      {tips}
    </>}

    {panel === 'entry' && <FundEntryPanel key={editing?.id ?? kind} start={kind} editing={editing} name={name} total={total} target={target} stuck={unknown > 0 ? `Còn ${unknown} lần ghi chưa có tiền. Bổ sung trước khi ghi dùng quỹ.` : total <= 0 ? 'Quỹ đang có 0 ₫, chưa lấy ra được.' : null} envelopes={cycle?.envelopes ?? null} error={error} onClose={() => setPanel(null)} onGoal={settings}
      onSave={entry => run(editing ? 'edit-fund' : 'fund', editing ? { ...entry, entryId: editing.id } : entry, back => { setPanel(null); notify(editing ? 'Đã sửa lần ghi quỹ.' : `Đã ${said(entry)}.`, back); })}
      onRemove={editing ? () => { remove(editing); } : undefined} />}
    {panel === 'settings' && <FundGoalPanel total={total} title={fund.title} target={target} place={fund.place || ''} error={error} onClose={() => setPanel(null)}
      onSave={next => { const after = { ...f, fund: { ...fund, ...next }, updatedAt: Date.now() }; if (life.set('finance', after)) { setPanel(null); notify('Đã cập nhật thông tin quỹ.', undo(f, after)); } else setError('Chưa lưu được. Phần đang nhập được giữ.'); }} />}
  </WalletPage>;
}

/** Một lần cất vào hoặc lấy ra khỏi quỹ (mẫu 266), ghi mới hoặc sửa lại lần đã ghi. Chạm nhãn để đổi chiều; quỹ trống thì nói rõ vì sao chưa lấy ra được. */
function FundEntryPanel({start,editing,name,total:whole,target,stuck,envelopes,error,onSave,onRemove,onGoal,onClose}:{start:'contribution'|'use';editing:FundEntry|null;name:string;total:number;target:number|null;stuck:string|null;envelopes:readonly {id:string;name:string}[]|null;error:string;onSave:(entry:{kind:'use'|'contribution';amountVnd:number;day:string;note:string;envelopeId?:string|null})=>void;onRemove?:()=>void;onGoal:()=>void;onClose:()=>void}){
 const today=localDay(),[use,setUse]=useState(start==='use'),[value,setValue]=useState(editing?.amount??''),[day,setDay]=useState(editing?.day??today),[note,setNote]=useState(editing?.note??''),held=editing?.budget?.envelopeId??'',[envelope,setEnvelope]=useState(held),[tell,setTell]=useState<TicketSay|null>(null);
 // Sửa lần cũ thì tính lại từ quỹ khi chưa có lần ấy. Hũ của kỳ đã kết thúc không còn trong danh sách, nhưng vẫn giữ nguyên nếu người dùng không đổi.
 const total=whole-(editing?(editing.kind==='use'?-1:1)*Number(editing.amount||0):0),amount=amountOf(value)??0,after=total+(use?-amount:amount),jars=[...(envelopes??[]),...(held&&!envelopes?.some(e=>e.id===held)?[{id:held,name:'Hũ của kỳ trước'}]:[])];
 return <TicketForm title={editing?'Sửa lần ghi quỹ':use?'Ghi đã dùng quỹ':'Ghi đã để riêng'} tag={use?'Đã dùng quỹ':'Đã để riêng'} Icon={use?ArrowUpRight:PiggyBank} tone={use?'blue':'green'} picture="savings" frame={[138,131]} onClose={onClose} error={error} tell={tell} onHush={()=>setTell(null)}
  swap={{label:use?'chạm để ghi đã để riêng':'chạm để ghi đã dùng quỹ',onSwap:()=>{if(!use&&stuck&&!editing)setTell({text:stuck});else{setTell(null);setUse(!use);}}}}
  lead={`${use?'Lấy từ':'Cất vào'} ${name}`} amount={{label:use?'Số tiền đã dùng từ quỹ':'Số tiền vừa để riêng',value,onChange:setValue,max:use?total:undefined}}
  sub={amount?after<0?`Quỹ sẽ thiếu ${money(-after)}`:`Quỹ sẽ ${use?'còn':'có'} ${money(after)}`:total?`Quỹ đang có ${money(total)}`:'Lần cất đầu tiên'}
  before={<TicketGoal before={total} change={use?-amount:amount} target={target} onSet={onGoal}/>}
  rows={[!use&&!!jars.length&&{kind:'pick',name:'envelope',tone:'violet',Icon:Layers,label:'Phần dành của kỳ',value:envelope,onChange:setEnvelope,items:[{id:'',label:'Không gắn'},...jars.map(e=>({id:e.id,label:e.name}))]},
   dayField('Ngày',day,setDay,today,{side:'past',max:today}),noteField(note,setNote,use?'dùng cho việc gì…':'tiền từ đâu, cất ở đâu…')]}
  notes={[!!envelope&&'Lần ghi này thay phần cần giữ của hũ, không cộng hai lần.',!!envelopes&&'Tiền hiện có của kỳ vẫn cần bạn đối chiếu riêng.']}
  checks={[{bad:!amount,text:'Nhập số tiền trước khi lưu.',at:'amount'},{bad:use&&amount>total,text:`Quỹ chỉ còn ${money(Math.max(0,total))}.`,at:'amount'},{bad:!use&&after<0,text:`Quỹ đã lấy ra ${money(-total)}, cất vào ít nhất chừng ấy.`,at:'amount'}]}
  save={editing?'Lưu thay đổi':use?'Ghi đã dùng quỹ':'Ghi đã để riêng'} onSave={()=>onSave({kind:use?'use':'contribution',amountVnd:amount,day,note:note.trim(),...(use?{}:editing?{envelopeId:envelope||null}:envelope?{envelopeId:envelope}:{})})}
  remove={onRemove&&{ask: 'Chạm vào đây để xoá lần ghi này.',run:onRemove}}/>;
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
