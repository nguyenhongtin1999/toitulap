'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowDownLeft,ArrowUpRight,BookOpen,CalendarDays,Check,Eye,EyeOff,Home,Layers3,Moon,PiggyBank,Plus,ReceiptText,Search,Settings2,ShieldCheck,Sun,WalletCards,type LucideIcon} from 'lucide-react';
import type {WalletOpenSource,WalletTaskRequest,WalletTaskResult} from './wallet-budget-extras';
import {LifeDialog} from './life-dialog';
import {LifeSaveStatus,useLife} from './life-workspace';
import {WorkspaceAlert,WorkspaceFooter} from './everyday-shared';
import {FinanceWorkspace,type FinanceAction} from './finance-workspace';
import {LedgerWorkspace,LedgerHomeCard} from './ledger-workspace';
import {TaxWorkspace,TetHomeCard,TetWorkspace} from './money-long';
import {SplitGroupWorkspace} from './split-groups';
import {DebtWorkspace,DueSoonCard,RecurringWorkspace} from './commitments-workspace';
import {SavingWorkspace,WealthWorkspace,openSavingTab} from './saving-wealth';
import {EventBudgetWorkspace,SideJobWorkspace} from './sidejob-event';
import {localDay as todayKey} from '../lib/task-board';
import {money} from '../lib/everyday';
import {localDay} from '../lib/task-board';
import {billRemaining} from '../lib/wallet-budget.mjs';
import {walletView,walletInsights,searchWallet} from '../lib/wallet-os.mjs';
import {WALLET_APPS,WALLET_GUIDES,PAYDAY_GUIDES,type WalletTool,type WalletGuide} from '../content/wallet-guides';
import {WalletIllustration,WalletDeskArt,WalletSticker} from './wallet-genz-art';
import {LiveBalanceWidget} from './motion-widgets-plan';
import {WalletStackWidget,type WalletCard} from './motion-cards';
import {WalletGenZHeading,WalletGenZTools,WalletGenZGuides,WalletGenZGuideCover} from './wallet-genz';

export type WalletView='home'|WalletTool;
const titleOf=(v:string)=>WALLET_APPS.find(a=>a.id===v)?.title||'Ví';
const shortDate=(v:string)=>v?v.split('-').reverse().join('/'):'Chưa có ngày';
function Glyph({id,small=false}:{id:WalletTool;small?:boolean}){return <span className={`wallet-os-glyph wallet-genz-glyph${small?' small':''}`}><WalletIllustration id={id}/></span>;}

export function WalletWorkspace({view:rawView,onViewChange,notify,onTask,isDark,onAppearance,initialItem,onLaunchHandled,onOpenSource,onWalletTask,walletTasks=[]}:{view:string;onViewChange:(v:WalletView)=>void;notify:(s:string)=>void;onTask:(s:string,source:string)=>void;isDark:boolean;onAppearance:()=>void;initialItem?:{id:string;nonce:number}|null;onLaunchHandled?:()=>void;onOpenSource?:WalletOpenSource;onWalletTask?:(request:WalletTaskRequest)=>WalletTaskResult;walletTasks?:import('../lib/task-board').PersonalTask[]}){
 const life=useLife(),f=life.values.finance,today=localDay(),view=walletView(rawView) as WalletView;
 const [panel,setPanel]=useState<'search'|'control'|'switcher'|null>(null),[query,setQuery]=useState(''),[privateAmounts,setPrivateAmounts]=useState(false),[stack,setStack]=useState(-1),[recents,setRecents]=useState<WalletTool[]>([]),[guide,setGuide]=useState<WalletGuide|null>(null),[action,setAction]=useState<FinanceAction>(),[guideFilter,setGuideFilter]=useState<WalletTool|'all'>('all'),[learnQuery,setLearnQuery]=useState('');
 const counter=useRef(0),pageRef=useRef<HTMLDivElement>(null),s=walletInsights(f,today),search=searchWallet(f,WALLET_APPS,WALLET_GUIDES,query);
 const consumedLaunch=useRef<number|null>(null);
 useEffect(()=>{if(!life.ready||life.conflicts.finance||!initialItem||consumedLaunch.current===initialItem.nonce)return;consumedLaunch.current=initialItem.nonce;const line=f.lines.find(l=>l.id===initialItem.id);if(!line&&initialItem.id.startsWith('cycle:')){const id=initialItem.id.slice(6);if(f.budget?.cycles.some(c=>c.id===id)||id.startsWith('document:')&&f.budget?.documents?.some(d=>d.id===id.slice(9))||id.startsWith('review:')&&f.budget?.notes?.some(n=>n.id===id.slice(7))){setPanel(null);onViewChange('budget');setAction({id:++counter.current,type:'cycle',cycleId:id});}else notify('Kế hoạch này không còn trong Ví.');}else if(line){setPanel(null);setAction({id:++counter.current,type:'line',line:{...line}});}else notify('Khoản này không còn trong bản ghi Ví.');onLaunchHandled?.();},[life.ready,life.conflicts.finance,initialItem?.nonce,f.lines]);
 useEffect(()=>{const scroll=pageRef.current?.closest('.mini-app-scroll');if(scroll)scroll.scrollTop=0;if(view!=='home')setRecents(prev=>[view,...prev.filter(a=>a!==view)].slice(0,6));},[view]);
 const learnGuides=(learnQuery.trim()?searchWallet(f,WALLET_APPS,WALLET_GUIDES,learnQuery).guides:WALLET_GUIDES).filter((g:WalletGuide)=>guideFilter==='all'||g.app===guideFilter);
 const amount=(n:number|null)=>privateAmounts?'••••':n===null?'Chưa nhập':money(n);
 const open=(next:string)=>{const v=walletView(next) as WalletView;onViewChange(v);setPanel(null);if(v!=='home')setRecents(prev=>[v,...prev.filter(a=>a!==v)].slice(0,6));const scroll=pageRef.current?.closest('.mini-app-scroll');if(scroll)scroll.scrollTop=0;};
 const edit=(type:FinanceAction['type'],line?:FinanceAction['line'])=>{setPanel(null);setAction({id:++counter.current,type,line});};
 const openGuide=(g:WalletGuide)=>{setPanel(null);setGuide(g);};
 const shelves=(app?:WalletTool)=><section className="wallet-guide-shelf"><div className="wallet-os-section"><h3>{app?'Dùng công cụ này rõ hơn':'Sổ tay tiền nhỏ'}</h3>{!app&&<button onClick={()=>open('learn')}>Xem sổ tay<ArrowUpRight size={15}/></button>}</div><WalletGenZGuides compact guides={WALLET_GUIDES.filter(g=>!app||g.app===app).slice(0,3)} onOpen={openGuide}/></section>;
 const stackNames=['Kỳ này','Quỹ nhỏ','Chi tháng này'];
 const stackCards:WalletCard[]=[
  {id:'budget',name:'Kỳ này',amount:amount(s.budget.reserved),note:`Cần dành riêng trong kỳ${s.budget.unknown?` · ${s.budget.unknown} khoản còn thiếu số tiền`:''}`,meta:f.end?`Kỳ đến ${shortDate(f.end)}`:'Chưa chọn ngày cuối kỳ',progress:s.reserveProgress??null,tone:'sun',icon:<WalletCards size={15}/>,openLabel:'Mở Kỳ này',onOpen:()=>open('budget')},
  {id:'fund',name:f.fund.title||'Quỹ nhỏ',amount:amount(s.saved),note:s.progress===null?'Chưa đặt mục tiêu cho quỹ':`Đã ghi ${s.progress}% mục tiêu tự đặt`,meta:'Quỹ dự phòng & hũ tiết kiệm',progress:s.progress??null,tone:'violet',icon:<PiggyBank size={15}/>,openLabel:'Mở Quỹ nhỏ',onOpen:()=>open('fund')},
  {id:'small',name:`Chi tháng ${Number(today.slice(5,7))}`,amount:amount(s.spent),note:`${s.spentCount} khoản đã phát sinh${s.spentUnknown?` · ${s.spentUnknown} khoản thiếu tiền`:''}`,meta:'Chỉ những khoản đã ghi',progress:null,tone:'graphite',icon:<ReceiptText size={15}/>,openLabel:'Mở Chi đã ghi',onOpen:()=>open('small')},
 ];
 const stackWidget=<section className="wallet-widget-stack mc-wallet-shell" aria-label="Chồng thẻ Ví">
  <div className="wallet-os-section"><span className="wallet-os-eyebrow"><Layers3 size={15}/> THEO GHI CHÉP</span>{stack>=0?<button onClick={()=>setStack(-1)}>Xoè cả 3</button>:<span className="mc-wallet-tip">Chạm một thẻ</span>}</div>
  <WalletStackWidget cards={stackCards} selected={stack>=0?stack:null} onSelect={i=>setStack(i===null?-1:i)}/>
 </section>;
 const home=<>
  <section className="wallet-os-balance"><div className="wallet-os-balance-top"><span className="wallet-genz-tag">VÍ TỰ LẬP</span><button aria-label={privateAmounts?'Hiện số tiền trên widget':'Ẩn số tiền trên widget'} aria-pressed={privateAmounts} onClick={()=>setPrivateAmounts(!privateAmounts)}>{privateAmounts?<EyeOff size={19}/>:<Eye size={19}/>}</button></div>
   <div className="wallet-genz-balance-heading"><div><h2>Tiền rõ.<br/>Đầu nhẹ<span>.</span></h2><p>Từ những khoản bạn ghi.</p></div><div className="wallet-genz-desk"><WalletDeskArt/><WalletSticker/></div></div>
   {s.budget.balance===null?<><div className="wallet-genz-balance-paper"><span className="wallet-balance-label">Tiền thực có của bạn</span>
   {s.budget.balance===null?<button className="wallet-os-start" onClick={()=>edit('balance')}><Plus size={20}/>Nhập số tiền hiện có</button>:<button className="wallet-os-hero-value wallet-os-value" aria-label="Sửa số tiền hiện có" onClick={()=>edit('balance')}>{amount(s.budget.balance)}</button>}
   <div className="wallet-balance-foot"><span>{f.end?`Kỳ đến ${shortDate(f.end)}`:'Chưa chọn ngày cuối kỳ'}</span><button onClick={()=>edit('balance')}>Chỉnh sửa<ArrowUpRight size={14}/></button></div></div>
   <div className="wallet-os-balance-metrics"><div><span>Cần dành riêng</span><strong className="wallet-os-value">{amount(s.budget.reserved)}</strong></div><div><span>{s.budget.remaining!==null&&s.budget.remaining<0?'Còn thiếu':'Còn chưa phân'}</span><strong className={`wallet-os-value${s.budget.remaining!==null&&s.budget.remaining<0?' money-negative':''}`}>{s.budget.remaining===null&&f.budget?.activeId?(privateAmounts?'••••':'Chờ đối chiếu'):amount(s.budget.remaining===null?null:Math.abs(s.budget.remaining))}</strong></div></div></>:<LiveBalanceWidget balance={s.budget.balance} hidden={privateAmounts} format={money} today={today} end={f.end||null} projection={s.projection} onToggleHidden={()=>setPrivateAmounts(!privateAmounts)} onEdit={()=>edit('balance')} back={{reserved:amount(s.budget.reserved),remainingLabel:s.budget.remaining!==null&&s.budget.remaining<0?'Còn thiếu':'Còn chưa phân',remaining:s.budget.remaining===null&&f.budget?.activeId?(privateAmounts?'••••':'Chờ đối chiếu'):amount(s.budget.remaining===null?null:Math.abs(s.budget.remaining)),period:f.end?`Kỳ đến ${shortDate(f.end)}`:'Chưa chọn cuối kỳ',pending:s.pending.length}}/>}
  </section>
  <TetHomeCard onOpen={()=>open('tet')}/>
  <LedgerHomeCard onOpen={()=>open('ledger')}/>
  <DueSoonCard today={todayKey()} horizon={7} onOpen={tool=>open(tool)}/>
  <div className="wallet-os-quick"><button onClick={()=>{open('cash');edit('expense');}}><ArrowUpRight size={19}/>Ghi chi</button><button onClick={()=>{open('cash');edit('income');}}><ArrowDownLeft size={19}/>Ghi thu</button><button onClick={()=>{open('budget');edit('reserve');}}><Plus size={19}/>Dành riêng</button></div>
  <WalletGenZTools onNavigate={open}/>
  {stackWidget}
  <div className="wallet-os-mini-widgets"><button onClick={()=>open('cash')}><WalletIllustration id="cash"/><span>Theo lịch đã nhập</span><strong>{s.pending.length} khoản</strong><small>{s.firstShortfall?'Có mốc dự tính thiếu tiền':'Mở để đối chiếu từng ngày'}</small><ArrowUpRight size={16}/></button><button onClick={()=>open('bill')}><WalletIllustration id="bill"/><span>Hóa đơn đang tính</span><strong>{f.bill.lines.length} món</strong><small>{f.bill.names.length} người · {f.bill.method==='equal'?'Chia đều':f.bill.method==='items'?'Theo món':'Theo tỷ lệ'}</small><ArrowUpRight size={16}/></button></div>
  <section className="wallet-os-priority"><div className="wallet-os-section"><h3>Cần xem lại</h3><span>Theo ghi chép của bạn</span></div>
   {s.firstShortfall&&<button className="wallet-os-priority-row warning" onClick={()=>open('cash')}><CalendarDays size={22}/><span><strong>Dự tính còn thiếu tiền</strong><small>{shortDate(s.firstShortfall.day)} · <span className="wallet-os-value">{amount(Math.abs(s.firstShortfall.balance))}</span></small></span></button>}
   {s.budget.unknown>0&&<button className="wallet-os-priority-row" onClick={()=>open('budget')}><WalletCards size={22}/><span><strong>{s.budget.unknown} khoản cần bổ sung số tiền</strong><small>Phần chưa biết chưa được trừ khỏi tiền có</small></span></button>}
   {s.pending.slice(0,3).map((line:FinanceAction['line'])=>line&&<button className="wallet-os-priority-row" key={line.id} onClick={()=>{open('cash');edit('line',line);}}>{line.kind==='income'?<ArrowDownLeft size={22}/>:<ArrowUpRight size={22}/>}<span><strong>{line.title||'Khoản chưa đặt tên'}</strong><small>{shortDate(line.day)}{line.day<today?' · Ngày đã qua, cần đối chiếu':''} · <span className="wallet-os-value">{line.amount!==''?amount(line.kind==='reserve'?billRemaining(f,line):Number(line.amount)):'Chưa nhập tiền'}</span></small></span></button>)}
   {!s.pending.length&&!s.budget.unknown&&!s.firstShortfall&&<div className="wallet-os-empty"><WalletIllustration id="budget"/><strong>Chưa có khoản cần đối chiếu</strong><p>Ghi khoản cần dành hoặc lịch thu, chi để Ví sắp xếp chúng tại đây.</p></div>}
  </section>
  {shelves()}
  <p className="wallet-os-note"><ShieldCheck size={16}/>Ví là sổ ghi chép của bạn. Không liên kết ngân hàng, giữ tiền hoặc thực hiện thanh toán.</p>
 </>;
 return <div ref={pageRef} className="mini-app-content life-app everyday-app workspace-v69 life-wallet-page wallet-os wallet-genz">
  <WorkspaceAlert/>
  {life.ready&&!life.conflicts.finance?<>
   <div className="wallet-os-page">{view==='home'?home:<>
    <WalletGenZHeading id={view}/>
    {view==='ledger'&&<LedgerWorkspace notify={notify} onOpenWish={()=>{openSavingTab('wish');open('saving');}} onOpenTool={tool=>open(tool)}/>}
    {view==='recurring'&&<RecurringWorkspace notify={notify}/>}
    {view==='debt'&&<DebtWorkspace notify={notify}/>}
    {view==='saving'&&<SavingWorkspace notify={notify}/>}
    {view==='wealth'&&<WealthWorkspace notify={notify}/>}
    {view==='sidejob'&&<SideJobWorkspace notify={notify}/>}
    {view==='event'&&<EventBudgetWorkspace notify={notify} onOpenPacking={onOpenSource?()=>onOpenSource({app:'pack',type:'trip',id:'',revision:0}):undefined}/>}
    {view==='group'&&<SplitGroupWorkspace notify={notify}/>}
    {view==='tax'&&<TaxWorkspace notify={notify}/>}
    {view==='tet'&&<TetWorkspace notify={notify} onOpen={tool=>open(tool)}/>}
    {view==='cash'&&<div className="wallet-os-quick"><button onClick={()=>edit('expense')}><ArrowUpRight size={19}/>Thêm chi</button><button onClick={()=>edit('income')}><ArrowDownLeft size={19}/>Thêm thu</button></div>}
    {view==='learn'&&<section className="wallet-handbook"><div className="wb-payday-series"><div className="wallet-os-section"><h3>Khi tiền vừa về</h3><span>8 bài thực hành</span></div><p className="wb-muted">Chia phần và xem lại theo nhịp nhận tiền của bạn.</p><WalletGenZGuides compact guides={PAYDAY_GUIDES} onOpen={openGuide}/></div><label className="wallet-os-search"><Search size={20}/><input value={learnQuery} maxLength={120} onChange={e=>setLearnQuery(e.target.value)} placeholder="Tìm một tình huống dùng Ví" aria-label="Tìm trong sổ tay Ví"/></label><nav className="wallet-handbook-filters" aria-label="Chủ đề sổ tay"><button aria-pressed={guideFilter==='all'} onClick={()=>setGuideFilter('all')}>Tất cả</button>{WALLET_APPS.filter(a=>a.id!=='learn').map(a=><button key={a.id} aria-pressed={guideFilter===a.id} onClick={()=>setGuideFilter(a.id)}>{a.title}</button>)}</nav><div className="wallet-os-section"><h3>{guideFilter==='all'?'Sổ tay dùng Ví':titleOf(guideFilter)}</h3><span>{learnGuides.length} hướng dẫn</span></div><WalletGenZGuides guides={learnGuides} onOpen={openGuide}/>{!learnGuides.length&&<div className="wallet-os-empty"><Search size={25}/><strong>Chưa có hướng dẫn phù hợp</strong><p>Thử từ khóa ngắn hơn hoặc chọn Tất cả.</p><button className="life-secondary" onClick={()=>{setLearnQuery('');setGuideFilter('all');}}>Xem tất cả hướng dẫn</button></div>}</section>}
   </>}</div>
   <FinanceWorkspace embedded view={view} onViewChange={open} action={action} notify={notify} onTask={onTask} onOpenSource={onOpenSource} onWalletTask={onWalletTask} walletTasks={walletTasks}/>
   {view!=='home'&&view!=='learn'&&shelves(view)}
   <WorkspaceFooter group="finance"/>
   <div className="wallet-os-navigation"><div className="wallet-os-tools" role="group" aria-label="Công cụ Ví"><button aria-label="Tìm kiếm trong Ví" onClick={()=>{setQuery('');setPanel('search');}}><Search size={20}/></button><button aria-label="Trung tâm điều khiển Ví" onClick={()=>setPanel('control')}><Settings2 size={20}/></button></div>
    <nav className="wallet-os-dock" aria-label="Dock Ví">{[['home','Ví',Home],['cash','Thu chi',CalendarDays],['bill','Chia tiền',ReceiptText],['fund','Quỹ',PiggyBank]].map(([id,label,Icon])=>{const GlyphIcon=Icon as LucideIcon;return <button key={String(id)} aria-current={view===id?'page':undefined} onClick={()=>open(String(id))}><GlyphIcon size={22}/><span>{String(label)}</span></button>;})}<button onClick={()=>setPanel('switcher')} aria-label="Các app Ví gần đây"><Layers3 size={22}/><span>Gần đây</span></button></nav>
   </div>
  </>:<><LifeSaveStatus group="finance"/><p>{life.ready?'Hãy chọn bản ghi muốn tiếp tục trước khi chỉnh Ví.':'Đang mở dữ liệu Ví…'}</p></>}
  {panel==='search'&&<LifeDialog className="wallet-genz-sheet" title="Tìm kiếm trong Ví" onClose={()=>setPanel(null)}><div className="wallet-os-sheet"><label className="wallet-os-search"><Search size={20}/><input autoFocus value={query} maxLength={120} onChange={e=>setQuery(e.target.value)} placeholder="App, khoản tiền hoặc hướng dẫn" aria-label="Tìm app, khoản tiền và hướng dẫn"/></label>
   <h3>Mini app</h3>{search.apps.map((a:typeof WALLET_APPS[number])=><button className="wallet-guide-row" key={a.id} onClick={()=>open(a.id)}><Glyph id={a.id} small/><span><strong>{a.title}</strong><small>{a.note}</small></span></button>)}
   {!!search.lines.length&&<><h3>Khoản đã ghi</h3>{search.lines.map((line:NonNullable<FinanceAction['line']>)=><button className="wallet-guide-row" key={line.id} onClick={()=>{open(line.kind==='reserve'?'budget':'cash');edit('line',line);}}><ReceiptText size={21}/><span><strong>{line.title}</strong><small>{line.paid?'Đã phát sinh / đã trả':'Dự kiến / cần dành'} · {shortDate(line.day)}</small></span></button>)}</>}
   <h3>Sổ tay</h3>{search.guides.map((g:WalletGuide)=><button className="wallet-guide-row" key={g.id} onClick={()=>openGuide(g)}><BookOpen size={20}/><span><strong>{g.title}</strong><small>{g.note}</small></span></button>)}
   {!search.apps.length&&!search.lines.length&&!search.guides.length&&<div className="wallet-os-empty"><Search size={28}/><strong>Chưa tìm thấy</strong><p>Thử một tên khoản ngắn hơn. Có thể tìm không dấu.</p></div>}
  </div></LifeDialog>}
  {panel==='control'&&<LifeDialog className="wallet-genz-sheet" title="Trung tâm điều khiển Ví" onClose={()=>setPanel(null)}><div className="wallet-os-sheet"><div className="wallet-control-grid">
   <button aria-pressed={privateAmounts} onClick={()=>setPrivateAmounts(!privateAmounts)}>{privateAmounts?<EyeOff size={26}/>:<Eye size={26}/>}<strong>{privateAmounts?'Đang ẩn tiền':'Đang hiện tiền'}</strong><small>Số tiền trên các thẻ tổng quan</small></button>
   <button onClick={onAppearance}>{isDark?<Moon size={26}/>:<Sun size={26}/>}<strong>{isDark?'Dark mode':'Light mode'}</strong><small>Đổi giao diện toàn app</small></button>
   <button onClick={()=>edit('balance')}><WalletCards size={26}/><strong>Số tiền & kỳ</strong><small>Nhập số dư thực tế</small></button>
   <button onClick={()=>{setStack((stack+1)%3);open('home');}}><Layers3 size={26}/><strong>Đổi widget</strong><small>{stackNames[(stack+1)%3]}</small></button>
  </div><h3>Ghi nhanh</h3><div className="wallet-control-actions"><button onClick={()=>{open('cash');edit('income');}}><ArrowDownLeft size={21}/>Khoản thu</button><button onClick={()=>{open('cash');edit('expense');}}><ArrowUpRight size={21}/>Khoản chi</button><button onClick={()=>{open('budget');edit('reserve');}}><Plus size={21}/>Khoản cần dành</button><button onClick={()=>open('fund')}><PiggyBank size={21}/>Ghi vào quỹ</button></div><p className="life-caption">Ẩn widget chỉ là cách trình bày, không thay thế khóa màn hình. Trạng thái này không sửa dữ liệu tiền của bạn.</p><LifeSaveStatus group="finance"/></div></LifeDialog>}
  {panel==='switcher'&&<LifeDialog className="wallet-genz-sheet" title="Các app Ví gần đây" onClose={()=>setPanel(null)}><div className="wallet-os-sheet wallet-os-switcher">{!recents.length?<div className="wallet-os-empty"><Layers3 size={29}/><strong>Chưa mở mini app nào</strong><p>Các app bạn mở sẽ xuất hiện tại đây trong phiên này.</p><button className="life-secondary" onClick={()=>open('budget')}>Mở Kỳ này</button></div>:recents.map(id=><button key={id} onClick={()=>open(id)}><Glyph id={id}/><strong>{titleOf(id)}</strong><small>{WALLET_APPS.find(a=>a.id===id)!.note}</small><span className="wallet-switcher-preview">{id==='budget'?`${f.lines.filter(l=>l.kind==='reserve').length} khoản cần dành`:id==='cash'?`${s.pending.length} khoản theo lịch`:id==='bill'?`${f.bill.lines.length} món · ${f.bill.names.length} người`:id==='fund'?`${f.fund.entries.length} lần ghi quỹ`:id==='outing'?`${f.outing.lines.length} khoản dự tính`:id==='small'?`${s.spentCount} khoản chi tháng này`:id==='compare'?f.compare.title||'Chưa ghi món' :`${WALLET_GUIDES.length} hướng dẫn`}</span></button>)}</div></LifeDialog>}
  {guide&&<LifeDialog className="wallet-genz-sheet" title={guide.title} onClose={()=>setGuide(null)}><article className="wallet-guide-reader"><span className="wallet-os-eyebrow">SỔ TAY · {titleOf(guide.app)}</span><WalletGenZGuideCover guide={guide}/><ol>{guide.steps.map(step=><li key={step}>{step}</li>)}</ol>{guide.source&&<a className="wb-link" href={guide.source.url} target="_blank" rel="noopener noreferrer"><BookOpen size={16}/>{guide.source.title}</a>}<h3>Kiểm tra nhanh</h3><ul>{guide.check.map(item=><li key={item}><Check size={17}/>{item}</li>)}</ul><button className="life-primary full" onClick={()=>{open(guide.app);setGuide(null);}}>Mở {titleOf(guide.app)}</button></article></LifeDialog>}
 </div>;
}
