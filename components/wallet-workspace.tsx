'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowDownLeft,ArrowUpRight,Home,Layers3,NotebookPen,PiggyBank,ReceiptText,Search,ShieldCheck} from 'lucide-react';
import { BentoDock } from './bento-dock';
import type {WalletOpenSource,WalletTaskRequest,WalletTaskResult} from './wallet-budget-extras';
import {LifeSaveStatus,useLife} from './life-workspace';
import {WorkspaceAlert,WorkspaceFooter} from './everyday-shared';
import {FinanceWorkspace,type FinanceAction} from './finance-workspace';
import {LedgerWorkspace} from './ledger-workspace';
import {BillWorkspace} from './bill-workspace';
import {WalletFundWorkspace} from './wallet-fund-workspace';
import {LedgerEntryDialog,entryOf,newEntry,type LedgerEntry} from './ledger-entry';
import {useMoneyBook} from './use-money-book';
import {TaxWorkspace,TetWorkspace} from './money-long';
import {SplitGroupWorkspace} from './split-groups';
import {DebtWorkspace,RecurringWorkspace,openDebtTab,openRecurringTab} from './commitments-workspace';
import {SavingWorkspace,WealthWorkspace,openSavingTab} from './saving-wealth';
import {EventBudgetWorkspace,SideJobWorkspace} from './sidejob-event';
import {money,type MoneyLine} from '../lib/everyday';
import {localDay} from '../lib/task-board';
import {billRemaining} from '../lib/wallet-budget.mjs';
import {walletView,walletInsights,searchWallet} from '../lib/wallet-os.mjs';
import {isWalletRecord,ledgerMatches,ledgerRecent,spendingBook,walletRecordLine} from '../lib/money-book';
import {debtViews} from '../lib/commitments';
import {walletDueList,type WalletDue} from '../lib/wallet-due';
import {addDay,dayMonth,weekForecast} from '../lib/wallet-widget';
import {emotionNudge} from '../lib/money-insights';
import {WALLET_APPS,WALLET_GUIDES,PAYDAY_GUIDES,type WalletTool,type WalletGuide} from '../content/wallet-guides';
import {WalletPhoto} from './wallet-genz-art';
import {WalletBentoTop} from './wallet-bento';
import {WalletHomeCards,useHomeBook} from './wallet-home-cards';
import {useAppTool} from './use-app-tool';
import {WalletGenZHeading,WalletGenZTools,WalletGenZGuides} from './wallet-genz';
import {PageTips} from './wallet-page-kit';
import {WalletGuidePanel,WalletPagesPanel,WalletSearchPanel,type FoundRow} from './wallet-browse-panels';

export type WalletView='home'|WalletTool;
// Ba trang tự có thẻ đầu trang và phần mẹo riêng (wallet-page-kit.tsx), nên không dùng thẻ tiêu đề và kệ hướng dẫn chung của các trang khác.
const OWN_PAGES:readonly string[]=['ledger','bill','fund'];
const titleOf=(v:string)=>WALLET_APPS.find(a=>a.id===v)?.title||'Ví';

export function WalletWorkspace({view:rawView,onViewChange,notify,onTask,isDark,onAppearance,initialItem,onLaunchHandled,onOpenSource,onWalletTask,walletTasks=[]}:{view:string;onViewChange:(v:WalletView)=>void;notify:(s:string)=>void;onTask:(s:string,source:string)=>void;isDark:boolean;onAppearance:()=>void;initialItem?:{id:string;nonce:number}|null;onLaunchHandled?:()=>void;onOpenSource?:WalletOpenSource;onWalletTask?:(request:WalletTaskRequest)=>WalletTaskResult;walletTasks?:import('../lib/task-board').PersonalTask[]}){
 const life=useLife(),f=life.values.finance,today=localDay(),view=walletView(rawView) as WalletView;
 const [panel,setPanel]=useState<'search'|'switcher'|null>(null),[query,setQuery]=useState(''),[privateAmounts,setPrivateAmounts]=useState(false),[guide,setGuide]=useState<WalletGuide|null>(null),[action,setAction]=useState<FinanceAction>(),[guideFilter,setGuideFilter]=useState<WalletTool|'all'>('all'),[learnQuery,setLearnQuery]=useState('');
 const counter=useRef(0),pageRef=useRef<HTMLDivElement>(null),s=walletInsights(f,today),search=searchWallet(f,WALLET_APPS,WALLET_GUIDES,query);
 // Khoản đã chi, đã thu: ghi ở Sổ chi tiêu hay ở phần khác của Ví đều nằm chung trong một sổ (lib/money-book.ts).
 const ledger=useMoneyBook(),{recurring,regular,month,week,tet}=useHomeBook(ledger.own,ledger.items,today),spending=spendingBook(f,ledger.own,today),found=ledgerMatches(ledger.items,query);
 const [entry,setEntry]=useState<LedgerEntry|null>(null),[nudge,setNudge]=useState<string|null>(null);
 const consumedLaunch=useRef<number|null>(null);
 useEffect(()=>{if(!life.ready||life.conflicts.finance||!initialItem||consumedLaunch.current===initialItem.nonce)return;consumedLaunch.current=initialItem.nonce;const line=f.lines.find(l=>l.id===initialItem.id);if(!line&&initialItem.id.startsWith('cycle:')){const id=initialItem.id.slice(6);if(f.budget?.cycles.some(c=>c.id===id)||id.startsWith('document:')&&f.budget?.documents?.some(d=>d.id===id.slice(9))||id.startsWith('review:')&&f.budget?.notes?.some(n=>n.id===id.slice(7))){setPanel(null);onViewChange('budget');setAction({id:++counter.current,type:'cycle',cycleId:id});}else notify('Kế hoạch này không còn trong Ví.');}else if(line){setPanel(null);setAction({id:++counter.current,type:'line',line:{...line}});}else notify('Khoản này không còn trong bản ghi Ví.');onLaunchHandled?.();},[life.ready,life.conflicts.finance,initialItem?.nonce,f.lines]);
 useAppTool('money',tool=>{if(tool==='search'){setQuery('');setPanel('search');}});
 useEffect(()=>{const scroll=pageRef.current?.closest('.mini-app-scroll');if(scroll)scroll.scrollTop=0;},[view]);
 const learnGuides=(learnQuery.trim()?searchWallet(f,WALLET_APPS,WALLET_GUIDES,learnQuery).guides:WALLET_GUIDES).filter((g:WalletGuide)=>guideFilter==='all'||g.app===guideFilter);
 const amount=(n:number|null)=>privateAmounts?'••••':n===null?'Chưa nhập':money(n);
 const open=(next:string)=>{const v=walletView(next) as WalletView;onViewChange(v);setPanel(null);const scroll=pageRef.current?.closest('.mini-app-scroll');if(scroll)scroll.scrollTop=0;};
 const edit=(type:FinanceAction['type'],line?:FinanceAction['line'],start?:FinanceAction['start'])=>{setPanel(null);setAction({id:++counter.current,type,line,start});};
 const record=(kind:LedgerEntry['kind'],start?:Partial<Pick<LedgerEntry,'category'>>)=>{setPanel(null);setEntry({...newEntry(kind,today),...start});};
 const openEntry=(id:string)=>{const item=ledger.own.find(i=>i.id===id);setPanel(null);if(item)setEntry(entryOf({...item,day:item.day??today}));};
 const openRecord=(id:string)=>{const line=f.lines.find(l=>l.id===id);if(line)edit('line',line);};
 const openGuide=(g:WalletGuide)=>{setPanel(null);setGuide(g);};
 const nextGuide=(g:WalletGuide)=>{const same=WALLET_GUIDES.filter(x=>x.app===g.app&&x.series===g.series);const here=WALLET_GUIDES.findIndex(x=>x.id===g.id);return same[same.findIndex(x=>x.id===g.id)+1]??WALLET_GUIDES.find((x,i)=>i>here&&x.app!==g.app)??WALLET_GUIDES[0]!;};
 // Dòng trong bảng tìm kiếm: khoản đã ghi mở lại đúng nơi đã ghi, khoản sắp tới mở ngay bảng chỉnh khoản.
 const onDay=(day:string)=>day?dayMonth(day)+(day.slice(0,4)===today.slice(0,4)?'':'/'+day.slice(0,4)):'chưa có ngày';
 const bookRow=(r:{id:string;kind:'expense'|'income';title:string;day:string;amount:number}):FoundRow=>({id:r.id,title:r.title,detail:`${r.kind==='income'?'Đã thu':'Đã chi'} ${r.day===today?'hôm nay':onDay(r.day)}`,value:(privateAmounts?'':r.kind==='income'?'+':'−')+amount(r.amount),income:r.kind==='income',onOpen:()=>isWalletRecord(r.id)?openRecord(walletRecordLine(r.id)):openEntry(r.id)});
 const lineRow=(l:MoneyLine):FoundRow=>{const income=l.kind==='income',late=!l.paid&&l.kind!=='reserve'&&!!l.day&&l.day<today,left=l.kind==='reserve'?billRemaining(f,l):l.amount===''?null:Number(l.amount);return {id:l.id,title:l.title||'Khoản chưa đặt tên',detail:l.kind==='reserve'?(l.paid?'Đã trả':'Cần dành'+(l.day?', hạn '+onDay(l.day):'')):`${l.paid?(income?'Đã thu':l.kind==='refund'?'Được hoàn':'Đã chi'):income?'Sắp thu':'Sắp chi'} ${onDay(l.day)}${late?', đã trễ':''}`,value:left===null?'Chưa nhập':amount(left),income:income||l.kind==='refund',late,onOpen:()=>{open(l.kind==='reserve'?'budget':'cash');edit('line',l);}};};
 const recent=ledgerRecent(ledger.items,3).map(bookRow);
 // Mỗi trang một dòng tình trạng, đếm từ chính những gì đã ghi; không nêu số tiền nên không phải che khi đang ẩn số.
 const pageStatus=():Record<WalletTool,string>=>{
  const count=(kind:string,ok:(data:Record<string,unknown>)=>boolean=()=>true)=>ledger.own.filter(i=>i.kind===kind&&ok(i.data)).length,say=(n:number,some:string,none:string)=>n?`${n} ${some}`:none;
  const regularCount=count('bill')+count('sub',d=>d.status!=='cancelled')+count('installment',d=>Number(d.paidPeriods)<Number(d.periods))+count('ccard');
  return {ledger:say(spending.count,'khoản chi','Chưa ghi khoản'),small:say(spending.count,'khoản đã chi','Chưa có khoản'),cash:say(s.pending.length,'khoản theo lịch','Chưa có khoản'),budget:say(f.lines.filter(l=>l.kind==='reserve'&&!l.paid).length,'khoản dành',f.budget?.activeId?'Đang có kỳ':'Chưa có kỳ nào'),
   recurring:say(regularCount,'khoản mỗi kỳ','Chưa có hóa đơn'),debt:say(debtViews(ledger.own,today).filter(d=>!d.done).length,'khoản đang mở','Không còn khoản'),bill:f.bill.lines.length?`${f.bill.lines.length} món, ${f.bill.names.length} người`:'Chưa có món nào',group:say(count('sgroup'),'nhóm','Chưa có nhóm'),
   fund:say(f.fund.entries.length,'lần ghi quỹ','Chưa ghi lần nào'),saving:say(count('jar')+count('bigbuy',d=>!d.boughtDay),'mục tiêu','Chưa có mục tiêu'),wealth:say(count('asset')+count('invest',d=>d.status==='active'),'tài sản','Chưa ghi tài sản'),sidejob:say(ledger.own.filter(i=>i.kind==='shift'&&i.day?.startsWith(today.slice(0,7))).length,'ca tháng này',say(count('side'),'nguồn thu','Chưa ghi ca nào')),
   event:say(count('event',d=>!d.closed),'sự kiện','Chưa có sự kiện'),tet:tet?(tet.during?'Đang trong Tết':`Còn ${tet.days} ngày`):'Mở lại gần Tết',outing:say(f.outing.lines.length,'khoản dự tính','Chưa có dự tính'),compare:f.compare.title||'Chưa ghi món nào',tax:'Ước tính từ lương',learn:`${WALLET_GUIDES.length} hướng dẫn`};
 };
 const shelves=(app?:WalletTool)=><section className="wallet-guide-shelf"><div className="wallet-os-section"><h3>{app?'Dùng công cụ này rõ hơn':'Sổ tay tiền nhỏ'}</h3>{!app&&<button onClick={()=>open('learn')}>Xem sổ tay<ArrowUpRight size={15}/></button>}</div><WalletGenZGuides compact guides={WALLET_GUIDES.filter(g=>!app||g.app===app).slice(0,3)} onOpen={openGuide}/></section>;
 const tips=(app:WalletTool)=><PageTips tool={app} onOpen={openGuide} onAll={()=>{setGuideFilter(app);setLearnQuery('');open('learn');}}/>;
 // Khoản có ngày trong kỳ; null là chưa có số tiền.
 const scheduled=s.pending.map((line:NonNullable<FinanceAction['line']>)=>({id:line.id,title:line.title,day:line.day,kind:line.kind,amount:line.kind==='reserve'?billRemaining(f,line):line.amount===''?null:Number(line.amount)}));
 // Chưa nhập số dư thì vẫn xếp được các khoản vào từng ngày; chỉ chưa nói được còn bao nhiêu, nên `forecast` là null.
 const plan=weekForecast(s.budget.balance??0,s.projection,scheduled.map(({id,title,day,kind,amount:sum}:(typeof scheduled)[number])=>({id,title,day,amount:sum===null?null:kind==='income'?sum:-sum,income:kind==='income'})),today),forecast=s.budget.balance===null?null:plan;
 const due=walletDueList(scheduled,recurring,today),weekEnd=addDay(today,7);
 // Dự tính chỉ cộng trừ khoản ở Dòng tiền. Hóa đơn, khoản định kỳ và nợ tới hạn trong tuần được nêu riêng để hai phần không như lệch nhau.
 const outside=recurring.length;
 // Kỳ kết thúc trong tuần này mà sau đó còn khoản theo lịch: nói rõ số dự tính chưa gồm các khoản ấy.
 const cutoff=forecast&&f.end&&f.end<weekEnd&&f.lines.some(l=>!l.paid&&l.kind!=='reserve'&&l.day>f.end&&l.day<=weekEnd)?f.end:null;
 const later=s.firstShortfall&&s.firstShortfall.day>weekEnd?{day:s.firstShortfall.day,amount:Math.abs(s.firstShortfall.balance)}:null;
 // Chạm một khoản: khoản ở Dòng tiền sửa ngay tại chỗ, khoản định kỳ hay nợ mở đúng trang và đúng mục đã ghi.
 const openDue=(row:WalletDue)=>{
  const line=row.line&&s.pending.find((l:NonNullable<FinanceAction['line']>)=>l.id===row.line),kind=row.item?.kind;
  if(line){edit('line',line);return;}
  if(!row.item||!kind)return;
  if(kind==='owe'||kind==='lent')openDebtTab(kind);
  else openRecurringTab(kind==='trial'?'sub':kind==='installment'?'inst':kind==='recur'?'auto':kind);
  open(row.item.tool);
 };
 const remainingNegative=s.budget.remaining!==null&&s.budget.remaining<0;
 const home=<>
  <WalletBentoTop balance={s.budget.balance} hidden={privateAmounts} forecast={forecast} amount={amount}
   reserved={amount(s.budget.reserved)} remainingLabel={remainingNegative?'Còn thiếu':'Còn chưa phân'} remainingNegative={remainingNegative}
   remaining={s.budget.remaining===null&&f.budget?.activeId?(privateAmounts?'••••':'Chờ đối chiếu'):amount(s.budget.remaining===null?null:Math.abs(s.budget.remaining))}
   onToggleHidden={()=>setPrivateAmounts(!privateAmounts)} onEditBalance={()=>edit('balance')} onExpense={()=>record('expense')} onIncome={()=>record('income')}
   onReserve={()=>{open('budget');edit('reserve');}}>
   <WalletHomeCards today={today} hidden={privateAmounts} amount={amount} plan={plan} known={forecast!==null} later={later} cutoff={cutoff} outside={outside} due={due} regular={regular} unknown={s.budget.unknown} tet={tet}
    ledger={ledger.ready?{month:Number(today.slice(5,7)),count:month.count,income:month.income,spent:month.spent,unknown:spending.unknown,over:month.overBudget,weekLeft:week?week.remaining:null,categories:month.categories}:null}
    fund={{title:f.fund.title||'Quỹ nhỏ',saved:s.saved,target:Number(f.fund.target)||null,progress:s.progress}} reserved={s.budget.reserved} end={f.end||null}
    onOpen={open} onOpenDue={openDue} onEditBalance={()=>edit('balance')} onAddDue={start=>edit('expense',undefined,start)} onRecord={category=>record('expense',category&&{category})}/>
  </WalletBentoTop>
  <WalletGenZTools onNavigate={open}/>
  <div className="wallet-os-mini-widgets"><button onClick={()=>open('cash')}><WalletPhoto id="cash"/><span>Theo lịch đã nhập</span><strong>{s.pending.length} khoản</strong><small>{s.firstShortfall?'Có mốc dự tính thiếu tiền':'Mở để đối chiếu từng ngày'}</small><ArrowUpRight size={16}/></button><button onClick={()=>open('bill')}><WalletPhoto id="bill"/><span>Hóa đơn đang tính</span><strong>{f.bill.lines.length} món</strong><small>{f.bill.names.length} người · {f.bill.method==='equal'?'Chia đều':f.bill.method==='items'?'Theo món':'Theo tỷ lệ'}</small><ArrowUpRight size={16}/></button></div>
  {shelves()}
  <p className="wallet-os-note"><ShieldCheck size={16}/>Ví là sổ ghi chép của bạn. Không liên kết ngân hàng, giữ tiền hoặc thực hiện thanh toán.</p>
 </>;
 return <div ref={pageRef} className="mini-app-content life-app everyday-app workspace-v69 life-wallet-page wallet-os wallet-genz bento">
  <WorkspaceAlert/>
  {life.ready&&!life.conflicts.finance?<>
   <div className="wallet-os-page">{view==='home'?home:<>
    {!OWN_PAGES.includes(view)&&<WalletGenZHeading id={view}/>}
    {view==='ledger'&&<LedgerWorkspace notify={notify} hidden={privateAmounts} onToggleHidden={()=>setPrivateAmounts(!privateAmounts)} tips={tips('ledger')} onEntry={setEntry} onOpenRecord={openRecord} nudge={nudge} onNudgeClose={()=>setNudge(null)} onOpenWish={()=>{openSavingTab('wish');open('saving');}} onOpenTool={tool=>open(tool)}/>}
    {view==='bill'&&<BillWorkspace notify={notify} hidden={privateAmounts} onToggleHidden={()=>setPrivateAmounts(!privateAmounts)} tips={tips('bill')} onEntry={setEntry} onOpen={open}/>}
    {view==='fund'&&<WalletFundWorkspace notify={notify} onTask={onTask} hidden={privateAmounts} onToggleHidden={()=>setPrivateAmounts(!privateAmounts)} tips={tips('fund')} onOpen={open}/>}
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
   <FinanceWorkspace embedded hidden={privateAmounts} view={view} onViewChange={open} action={action} notify={notify} onTask={onTask} onOpenSource={onOpenSource} onWalletTask={onWalletTask} walletTasks={walletTasks} onRecord={record} onOpenEntry={openEntry}/>
   {view!=='home'&&view!=='learn'&&!OWN_PAGES.includes(view)&&shelves(view)}
   <WorkspaceFooter group="finance"/>
   <BentoDock label="Dock Ví" accent="mint" current={view} onPick={id=>open(id)} items={[{id:'home',label:'Ví',icon:Home},{id:'ledger',label:'Thu chi',icon:NotebookPen},{id:'bill',label:'Chia tiền',icon:ReceiptText},{id:'fund',label:'Quỹ',icon:PiggyBank},{id:'switch',label:'Chuyển hướng trang Ví',short:'Các trang',icon:Layers3,onClick:()=>setPanel('switcher')}]} add={{label:'Ghi chi',onClick:()=>record('expense')}}/>
  </>:<><LifeSaveStatus group="finance"/><p>{life.ready?'Hãy chọn bản ghi muốn tiếp tục trước khi chỉnh Ví.':'Đang mở dữ liệu Ví…'}</p></>}
  {panel==='search'&&<WalletSearchPanel query={query} onQuery={setQuery} apps={search.apps} guides={search.guides} rows={[...search.lines.filter((l:MoneyLine)=>!found.some(r=>isWalletRecord(r.id)&&walletRecordLine(r.id)===l.id)).map(lineRow),...found.map(bookRow)]} recent={recent} onOpen={open} onGuide={openGuide} onPages={()=>setPanel('switcher')} onClose={()=>setPanel(null)}/>}
  {panel==='switcher'&&<WalletPagesPanel view={view} status={pageStatus()} onOpen={open} onSearch={()=>{setQuery('');setPanel('search');}} onClose={()=>setPanel(null)}/>}
  {entry&&<LedgerEntryDialog key={entry.id??`new-${entry.kind}`} entry={entry} today={today} hidden={privateAmounts} notify={notify} onClose={()=>setEntry(null)} onSaved={saved=>{if(view==='ledger'&&saved.isNew&&saved.kind==='expense')setNudge(emotionNudge(saved));}}/>}
  {guide&&<WalletGuidePanel guide={guide} next={nextGuide(guide)} onOpen={()=>{open(guide.app);setGuide(null);}} onNext={()=>setGuide(nextGuide(guide))} onClose={()=>setGuide(null)}/>}
 </div>;
}
