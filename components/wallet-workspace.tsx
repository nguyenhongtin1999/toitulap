'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowDownLeft,ArrowUpRight,BookOpen,Check,Home,Layers3,NotebookPen,PiggyBank,ReceiptText,Search,ShieldCheck} from 'lucide-react';
import { BentoDock } from './bento-dock';
import type {WalletOpenSource,WalletTaskRequest,WalletTaskResult} from './wallet-budget-extras';
import {LifeDialog} from './life-dialog';
import {LifeSaveStatus,useLife} from './life-workspace';
import {WorkspaceAlert,WorkspaceFooter} from './everyday-shared';
import {FinanceWorkspace,type FinanceAction} from './finance-workspace';
import {LedgerWorkspace,LedgerHomeCard} from './ledger-workspace';
import {LedgerEntryDialog,entryOf,newEntry,type LedgerEntry} from './ledger-entry';
import {useMoneyBook} from './use-money-book';
import {TaxWorkspace,TetHomeCard,TetWorkspace} from './money-long';
import {SplitGroupWorkspace} from './split-groups';
import {DebtWorkspace,RecurringWorkspace,openDebtTab,openRecurringTab} from './commitments-workspace';
import {SavingWorkspace,WealthWorkspace,openSavingTab} from './saving-wealth';
import {EventBudgetWorkspace,SideJobWorkspace} from './sidejob-event';
import {money} from '../lib/everyday';
import {localDay} from '../lib/task-board';
import {billRemaining} from '../lib/wallet-budget.mjs';
import {walletView,walletInsights,searchWallet} from '../lib/wallet-os.mjs';
import {ledgerMatches,spendingBook} from '../lib/money-book';
import {dueSoon} from '../lib/commitments';
import {walletDueList,type WalletDue} from '../lib/wallet-due';
import {addDay,dayMonth,weekForecast} from '../lib/wallet-widget';
import {emotionNudge} from '../lib/money-insights';
import {WALLET_APPS,WALLET_GUIDES,PAYDAY_GUIDES,type WalletTool,type WalletGuide} from '../content/wallet-guides';
import {WalletPhoto} from './wallet-genz-art';
import {WalletBentoTop} from './wallet-bento';
import {useAppTool} from './use-app-tool';
import {DueCard,RecordsCard,WeekCard,type RecordRow} from './wallet-home-cards';
import {WalletGenZHeading,WalletGenZTools,WalletGenZGuides,WalletGenZGuideCover} from './wallet-genz';

export type WalletView='home'|WalletTool;
const titleOf=(v:string)=>WALLET_APPS.find(a=>a.id===v)?.title||'Ví';
const shortDate=(v:string)=>v?v.split('-').reverse().join('/'):'Chưa có ngày';
const sentence=(parts:(string|false)[])=>{const text=parts.filter(Boolean).join(', ');return text.charAt(0).toLocaleUpperCase('vi-VN')+text.slice(1);};
function Glyph({id,small=false}:{id:WalletTool;small?:boolean}){return <span className={`wallet-os-glyph wallet-genz-glyph${small?' small':''}`}><WalletPhoto id={id}/></span>;}

export function WalletWorkspace({view:rawView,onViewChange,notify,onTask,isDark,onAppearance,initialItem,onLaunchHandled,onOpenSource,onWalletTask,walletTasks=[]}:{view:string;onViewChange:(v:WalletView)=>void;notify:(s:string)=>void;onTask:(s:string,source:string)=>void;isDark:boolean;onAppearance:()=>void;initialItem?:{id:string;nonce:number}|null;onLaunchHandled?:()=>void;onOpenSource?:WalletOpenSource;onWalletTask?:(request:WalletTaskRequest)=>WalletTaskResult;walletTasks?:import('../lib/task-board').PersonalTask[]}){
 const life=useLife(),f=life.values.finance,today=localDay(),view=walletView(rawView) as WalletView;
 const [panel,setPanel]=useState<'search'|'switcher'|null>(null),[query,setQuery]=useState(''),[privateAmounts,setPrivateAmounts]=useState(false),[guide,setGuide]=useState<WalletGuide|null>(null),[action,setAction]=useState<FinanceAction>(),[guideFilter,setGuideFilter]=useState<WalletTool|'all'>('all'),[learnQuery,setLearnQuery]=useState('');
 const counter=useRef(0),pageRef=useRef<HTMLDivElement>(null),s=walletInsights(f,today),search=searchWallet(f,WALLET_APPS,WALLET_GUIDES,query);
 // Khoản đã chi, đã thu: ghi ở Sổ chi tiêu hay ở phần khác của Ví đều nằm chung trong một sổ (lib/money-book.ts).
 const ledger=useMoneyBook(),spending=spendingBook(f,ledger.own,today),found=ledgerMatches(ledger.own,query);
 const [entry,setEntry]=useState<LedgerEntry|null>(null),[nudge,setNudge]=useState<string|null>(null);
 const consumedLaunch=useRef<number|null>(null);
 useEffect(()=>{if(!life.ready||life.conflicts.finance||!initialItem||consumedLaunch.current===initialItem.nonce)return;consumedLaunch.current=initialItem.nonce;const line=f.lines.find(l=>l.id===initialItem.id);if(!line&&initialItem.id.startsWith('cycle:')){const id=initialItem.id.slice(6);if(f.budget?.cycles.some(c=>c.id===id)||id.startsWith('document:')&&f.budget?.documents?.some(d=>d.id===id.slice(9))||id.startsWith('review:')&&f.budget?.notes?.some(n=>n.id===id.slice(7))){setPanel(null);onViewChange('budget');setAction({id:++counter.current,type:'cycle',cycleId:id});}else notify('Kế hoạch này không còn trong Ví.');}else if(line){setPanel(null);setAction({id:++counter.current,type:'line',line:{...line}});}else notify('Khoản này không còn trong bản ghi Ví.');onLaunchHandled?.();},[life.ready,life.conflicts.finance,initialItem?.nonce,f.lines]);
 useAppTool('money',tool=>{if(tool==='search'){setQuery('');setPanel('search');}});
 useEffect(()=>{const scroll=pageRef.current?.closest('.mini-app-scroll');if(scroll)scroll.scrollTop=0;},[view]);
 const learnGuides=(learnQuery.trim()?searchWallet(f,WALLET_APPS,WALLET_GUIDES,learnQuery).guides:WALLET_GUIDES).filter((g:WalletGuide)=>guideFilter==='all'||g.app===guideFilter);
 const amount=(n:number|null)=>privateAmounts?'••••':n===null?'Chưa nhập':money(n);
 const open=(next:string)=>{const v=walletView(next) as WalletView;onViewChange(v);setPanel(null);const scroll=pageRef.current?.closest('.mini-app-scroll');if(scroll)scroll.scrollTop=0;};
 const edit=(type:FinanceAction['type'],line?:FinanceAction['line'])=>{setPanel(null);setAction({id:++counter.current,type,line});};
 const record=(kind:LedgerEntry['kind'])=>{setPanel(null);setEntry(newEntry(kind,today));};
 const openEntry=(id:string)=>{const item=ledger.own.find(i=>i.id===id);setPanel(null);if(item)setEntry(entryOf({...item,day:item.day??today}));};
 const openRecord=(id:string)=>{const line=f.lines.find(l=>l.id===id);if(line)edit('line',line);};
 const openGuide=(g:WalletGuide)=>{setPanel(null);setGuide(g);};
 const shelves=(app?:WalletTool)=><section className="wallet-guide-shelf"><div className="wallet-os-section"><h3>{app?'Dùng công cụ này rõ hơn':'Sổ tay tiền nhỏ'}</h3>{!app&&<button onClick={()=>open('learn')}>Xem sổ tay<ArrowUpRight size={15}/></button>}</div><WalletGenZGuides compact guides={WALLET_GUIDES.filter(g=>!app||g.app===app).slice(0,3)} onOpen={openGuide}/></section>;
 // Khoản có ngày trong kỳ: số dương là sắp thu, số âm là sắp chi, null là chưa có số tiền.
 const scheduled=s.pending.map((line:NonNullable<FinanceAction['line']>)=>({id:line.id,title:line.title,day:line.day,kind:line.kind,amount:line.kind==='reserve'?billRemaining(f,line):line.amount===''?null:Number(line.amount)}));
 const forecast=s.budget.balance===null?null:weekForecast(s.budget.balance,s.projection,scheduled.map(({id,title,day,kind,amount:sum}:(typeof scheduled)[number])=>({id,title,day,amount:sum===null?null:kind==='income'?sum:-sum})),today);
 const recurring=dueSoon(ledger.own,today,7),due=walletDueList(scheduled,recurring,today);
 // Dự tính chỉ cộng trừ khoản ở Dòng tiền. Hóa đơn, khoản định kỳ và nợ tới hạn trong tuần được nêu riêng để hai phần không như lệch nhau.
 const outside=recurring.length?{count:recurring.length,places:[...new Set(recurring.map(item=>titleOf(item.tool)))].join(', ')}:null;
 // Kỳ kết thúc trong tuần này mà sau đó còn khoản theo lịch: nói rõ số dự tính chưa gồm các khoản ấy.
 const weekEnd=addDay(today,7),cutoff=f.end&&f.end<weekEnd&&f.lines.some(l=>!l.paid&&l.kind!=='reserve'&&l.day>f.end&&l.day<=weekEnd)?f.end:null;
 // Chạm một khoản: khoản ở Dòng tiền sửa ngay tại chỗ, khoản định kỳ hay nợ mở đúng trang và đúng mục đã ghi.
 const openDue=(row:WalletDue)=>{
  const line=row.line&&s.pending.find((l:NonNullable<FinanceAction['line']>)=>l.id===row.line),kind=row.item?.kind;
  if(line){edit('line',line);return;}
  if(!row.item||!kind)return;
  if(kind==='owe'||kind==='lent')openDebtTab(kind);
  else openRecurringTab(kind==='trial'?'sub':kind==='installment'?'inst':kind);
  open(row.item.tool);
 };
 const records:RecordRow[]=[
  {id:'budget',name:'Kỳ này',amount:amount(s.budget.reserved),progress:s.reserveProgress??null,onOpen:()=>open('budget'),
   note:sentence([f.end&&`hết kỳ ${dayMonth(f.end)}`,s.budget.reserved?`cần dành ${s.reserveProgress?`bằng ${s.reserveProgress}% số dư`:'riêng'}`:!s.budget.unknown&&'chưa cần dành khoản nào',s.budget.unknown>0&&`${s.budget.unknown} khoản thiếu số tiền`])},
  {id:'fund',name:f.fund.title||'Quỹ nhỏ',amount:amount(s.saved),progress:s.progress??null,onOpen:()=>open('fund'),
   note:s.progress===null?'Chưa đặt mục tiêu cho quỹ':`Được ${s.progress}% mục tiêu ${amount(s.target)}`},
  {id:'small',name:`Chi tháng ${Number(today.slice(5,7))}`,amount:amount(spending.total),progress:null,onOpen:()=>open('small'),
   note:spending.count?`${spending.count} khoản đã chi${spending.unknown?`, ${spending.unknown} khoản thiếu số tiền`:''}`:'Chưa ghi khoản chi nào'},
 ];
 const remainingNegative=s.budget.remaining!==null&&s.budget.remaining<0;
 const home=<>
  <WalletBentoTop balance={s.budget.balance} hidden={privateAmounts} forecast={forecast} amount={amount}
   reserved={amount(s.budget.reserved)} remainingLabel={remainingNegative?'Còn thiếu':'Còn chưa phân'} remainingNegative={remainingNegative}
   remaining={s.budget.remaining===null&&f.budget?.activeId?(privateAmounts?'••••':'Chờ đối chiếu'):amount(s.budget.remaining===null?null:Math.abs(s.budget.remaining))}
   onToggleHidden={()=>setPrivateAmounts(!privateAmounts)} onEditBalance={()=>edit('balance')} onExpense={()=>record('expense')} onIncome={()=>record('income')}
   onReserve={()=>{open('budget');edit('reserve');}}>
   {forecast&&<WeekCard forecast={forecast} hidden={privateAmounts} amount={amount} cutoff={cutoff} outside={outside} shortfall={s.firstShortfall?{day:s.firstShortfall.day,amount:Math.abs(s.firstShortfall.balance)}:null} onOpenCash={()=>open('cash')}/>}
   <DueCard rows={due} amount={amount} unknown={s.budget.unknown} onOpen={openDue} onAdd={edit} onOpenBudget={()=>open('budget')}/>
   <TetHomeCard onOpen={()=>open('tet')}/>
   <LedgerHomeCard amount={amount} onOpen={()=>open('ledger')} onRecord={()=>record('expense')}/>
  </WalletBentoTop>
  <WalletGenZTools onNavigate={open}/>
  <RecordsCard rows={records}/>
  <div className="wallet-os-mini-widgets"><button onClick={()=>open('cash')}><WalletPhoto id="cash"/><span>Theo lịch đã nhập</span><strong>{s.pending.length} khoản</strong><small>{s.firstShortfall?'Có mốc dự tính thiếu tiền':'Mở để đối chiếu từng ngày'}</small><ArrowUpRight size={16}/></button><button onClick={()=>open('bill')}><WalletPhoto id="bill"/><span>Hóa đơn đang tính</span><strong>{f.bill.lines.length} món</strong><small>{f.bill.names.length} người · {f.bill.method==='equal'?'Chia đều':f.bill.method==='items'?'Theo món':'Theo tỷ lệ'}</small><ArrowUpRight size={16}/></button></div>
  {shelves()}
  <p className="wallet-os-note"><ShieldCheck size={16}/>Ví là sổ ghi chép của bạn. Không liên kết ngân hàng, giữ tiền hoặc thực hiện thanh toán.</p>
 </>;
 return <div ref={pageRef} className="mini-app-content life-app everyday-app workspace-v69 life-wallet-page wallet-os wallet-genz bento">
  <WorkspaceAlert/>
  {life.ready&&!life.conflicts.finance?<>
   <div className="wallet-os-page">{view==='home'?home:<>
    <WalletGenZHeading id={view}/>
    {view==='ledger'&&<LedgerWorkspace notify={notify} onEntry={setEntry} onOpenRecord={openRecord} nudge={nudge} onNudgeClose={()=>setNudge(null)} onOpenWish={()=>{openSavingTab('wish');open('saving');}} onOpenTool={tool=>open(tool)}/>}
    {view==='recurring'&&<RecurringWorkspace notify={notify}/>}
    {view==='debt'&&<DebtWorkspace notify={notify}/>}
    {view==='saving'&&<SavingWorkspace notify={notify}/>}
    {view==='wealth'&&<WealthWorkspace notify={notify}/>}
    {view==='sidejob'&&<SideJobWorkspace notify={notify}/>}
    {view==='event'&&<EventBudgetWorkspace notify={notify} onOpenPacking={onOpenSource?()=>onOpenSource({app:'pack',type:'trip',id:'',revision:0}):undefined}/>}
    {view==='group'&&<SplitGroupWorkspace notify={notify}/>}
    {view==='tax'&&<TaxWorkspace notify={notify}/>}
    {view==='tet'&&<TetWorkspace notify={notify} onOpen={tool=>open(tool)}/>}
    {view==='cash'&&<div className="wallet-os-quick"><button onClick={()=>edit('expense')}><ArrowUpRight size={19}/>Khoản sắp chi</button><button onClick={()=>edit('income')}><ArrowDownLeft size={19}/>Khoản sắp thu</button></div>}
    {view==='learn'&&<section className="wallet-handbook"><div className="wb-payday-series"><div className="wallet-os-section"><h3>Khi tiền vừa về</h3><span>8 bài thực hành</span></div><p className="wb-muted">Chia phần và xem lại theo nhịp nhận tiền của bạn.</p><WalletGenZGuides compact guides={PAYDAY_GUIDES} onOpen={openGuide}/></div><label className="wallet-os-search"><Search size={20}/><input value={learnQuery} maxLength={120} onChange={e=>setLearnQuery(e.target.value)} placeholder="Tìm một tình huống dùng Ví" aria-label="Tìm trong sổ tay Ví"/></label><nav className="wallet-handbook-filters" aria-label="Chủ đề sổ tay"><button aria-pressed={guideFilter==='all'} onClick={()=>setGuideFilter('all')}>Tất cả</button>{WALLET_APPS.filter(a=>a.id!=='learn').map(a=><button key={a.id} aria-pressed={guideFilter===a.id} onClick={()=>setGuideFilter(a.id)}>{a.title}</button>)}</nav><div className="wallet-os-section"><h3>{guideFilter==='all'?'Sổ tay dùng Ví':titleOf(guideFilter)}</h3><span>{learnGuides.length} hướng dẫn</span></div><WalletGenZGuides guides={learnGuides} onOpen={openGuide}/>{!learnGuides.length&&<div className="wallet-os-empty"><Search size={25}/><strong>Chưa có hướng dẫn phù hợp</strong><p>Thử từ khóa ngắn hơn hoặc chọn Tất cả.</p><button className="life-secondary" onClick={()=>{setLearnQuery('');setGuideFilter('all');}}>Xem tất cả hướng dẫn</button></div>}</section>}
   </>}</div>
   <FinanceWorkspace embedded view={view} onViewChange={open} action={action} notify={notify} onTask={onTask} onOpenSource={onOpenSource} onWalletTask={onWalletTask} walletTasks={walletTasks} onRecord={record} onOpenEntry={openEntry}/>
   {view!=='home'&&view!=='learn'&&shelves(view)}
   <WorkspaceFooter group="finance"/>
   <BentoDock label="Dock Ví" accent="mint" current={view} onPick={id=>open(id)} items={[{id:'home',label:'Ví',icon:Home},{id:'ledger',label:'Thu chi',icon:NotebookPen},{id:'bill',label:'Chia tiền',icon:ReceiptText},{id:'fund',label:'Quỹ',icon:PiggyBank},{id:'switch',label:'Chuyển hướng trang Ví',short:'Các trang',icon:Layers3,onClick:()=>setPanel('switcher')}]} add={{label:'Ghi chi',onClick:()=>record('expense')}}/>
  </>:<><LifeSaveStatus group="finance"/><p>{life.ready?'Hãy chọn bản ghi muốn tiếp tục trước khi chỉnh Ví.':'Đang mở dữ liệu Ví…'}</p></>}
  {panel==='search'&&<LifeDialog className="wallet-genz-sheet bento" title="Tìm kiếm trong Ví" onClose={()=>setPanel(null)}><div className="wallet-os-sheet"><label className="wallet-os-search"><Search size={20}/><input autoFocus value={query} maxLength={120} onChange={e=>setQuery(e.target.value)} placeholder="App, khoản tiền hoặc hướng dẫn" aria-label="Tìm app, khoản tiền và hướng dẫn"/></label>
   <h3>Mini app</h3>{search.apps.map((a:typeof WALLET_APPS[number])=><button className="wallet-guide-row" key={a.id} onClick={()=>open(a.id)}><Glyph id={a.id} small/><span><strong>{a.title}</strong><small>{a.note}</small></span></button>)}
   {!!(search.lines.length+found.length)&&<><h3>Khoản đã ghi</h3>{found.map(item=><button className="wallet-guide-row" key={item.id} onClick={()=>openEntry(item.id)}><ReceiptText size={21}/><span><strong>{item.title}</strong><small>{item.kind==='income'?'Đã thu':'Đã chi'} {amount(item.amount)} · {shortDate(item.day)}</small></span></button>)}{search.lines.map((line:NonNullable<FinanceAction['line']>)=><button className="wallet-guide-row" key={line.id} onClick={()=>{open(line.kind==='reserve'?'budget':'cash');edit('line',line);}}><ReceiptText size={21}/><span><strong>{line.title}</strong><small>{line.paid?(line.kind==='income'?'Đã thu':line.kind==='refund'?'Đã được hoàn':line.kind==='reserve'?'Đã trả':'Đã chi'):'Dự kiến / cần dành'} · {shortDate(line.day)}</small></span></button>)}</>}
   <h3>Sổ tay</h3>{search.guides.map((g:WalletGuide)=><button className="wallet-guide-row" key={g.id} onClick={()=>openGuide(g)}><BookOpen size={20}/><span><strong>{g.title}</strong><small>{g.note}</small></span></button>)}
   {!search.apps.length&&!search.lines.length&&!found.length&&!search.guides.length&&<div className="wallet-os-empty"><Search size={28}/><strong>Chưa tìm thấy</strong><p>Thử một tên khoản ngắn hơn. Có thể tìm không dấu.</p></div>}
  </div></LifeDialog>}
  {panel==='switcher'&&<LifeDialog className="wallet-genz-sheet bento" title="Chuyển hướng trang" onClose={()=>setPanel(null)}><div className="wallet-os-sheet wallet-os-switcher"><p className="wallet-switcher-note">Chọn trang trong Ví. Chuyển trang không xoá số tiền hay khoản đã ghi.</p>{WALLET_APPS.map(({id,note})=><button key={id} aria-current={view===id?'page':undefined} onClick={()=>open(id)}><Glyph id={id}/><strong>{titleOf(id)}</strong><small>{note}</small><span className="wallet-switcher-preview">{view===id?'Đang xem':id==='budget'?`${f.lines.filter(l=>l.kind==='reserve').length} khoản cần dành`:id==='cash'?`${s.pending.length} khoản theo lịch`:id==='bill'?`${f.bill.lines.length} món · ${f.bill.names.length} người`:id==='fund'?`${f.fund.entries.length} lần ghi quỹ`:id==='outing'?`${f.outing.lines.length} khoản dự tính`:id==='small'||id==='ledger'?`${spending.count} khoản chi tháng này`:id==='compare'?f.compare.title||'Chưa ghi món':id==='learn'?`${WALLET_GUIDES.length} hướng dẫn`:null}</span></button>)}</div></LifeDialog>}
  {entry&&<LedgerEntryDialog key={entry.id??`new-${entry.kind}`} entry={entry} today={today} notify={notify} onClose={()=>setEntry(null)} onSaved={saved=>{if(view==='ledger'&&saved.isNew&&saved.kind==='expense')setNudge(emotionNudge(saved));}}/>}
  {guide&&<LifeDialog className="wallet-genz-sheet bento" title={guide.title} onClose={()=>setGuide(null)}><article className="wallet-guide-reader"><span className="wallet-os-eyebrow">SỔ TAY · {titleOf(guide.app)}</span><WalletGenZGuideCover guide={guide}/><ol>{guide.steps.map(step=><li key={step}>{step}</li>)}</ol>{guide.source&&<a className="wb-link" href={guide.source.url} target="_blank" rel="noopener noreferrer"><BookOpen size={16}/>{guide.source.title}</a>}<h3>Kiểm tra nhanh</h3><ul>{guide.check.map(item=><li key={item}><Check size={17}/>{item}</li>)}</ul><button className="life-primary full" onClick={()=>{open(guide.app);setGuide(null);}}>Mở {titleOf(guide.app)}</button></article></LifeDialog>}
 </div>;
}
