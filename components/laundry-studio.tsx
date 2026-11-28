'use client';
import {WardrobeLaundryScope} from './wardrobe-laundry-scope';
import {useState,useEffect,useRef,type ReactNode} from 'react';
import {ArrowLeft,ArrowUpRight,BookOpen,Bookmark,Check,ChevronDown,ChevronRight,ClipboardList,ExternalLink,Info,Search,Shirt,Sparkles,Tags,Coffee,CloudRain,RefreshCw} from 'lucide-react';
import {LifeDialog} from './life-dialog';
import {TextExport} from './everyday-shared';
import {money} from '../lib/everyday';
import {foldText} from '../lib/everyday-math.mjs';
import {buildLaundryPlan,buildLaundryDryPlan,laundryServiceQuote,laundryInventory,emptyLaundryInventory,laundryGuideText,laundryNextTool,LAUNDRY_ITEM_TYPES,LAUNDRY_ROUNDING,type LaundryPlanInput,type LaundryDryInput,type LaundryPlan} from '../lib/laundry-tools';
import {LAUNDRY_TOOLS,LAUNDRY_FABRICS,LAUNDRY_LABELS,LAUNDRY_COLORS,LAUNDRY_MACHINES,LAUNDRY_STAINS,LAUNDRY_SYMBOLS,LAUNDRY_MACHINE_CHECKS,LAUNDRY_MACHINE_ISSUES,LAUNDRY_SERVICE_CHECKS,LAUNDRY_SOURCES,type LaundryPanel,type LaundrySourceId,type LaundrySymbol,type LaundryGuide} from '../content/laundry-catalog';
import {LaundryMixTool,LaundryDoseTool,LaundryCareTool,type LaundryMixState,type LaundryCareState} from './laundry-extra-tools';
import {LaundryReceiptSave,LaundryReceipts} from './laundry-receipts';
import {emptyMixGarment,type LaundryDoseInput} from '../lib/laundry-extras';
import {LaundryUrgentTool,LaundryRescueTool,LaundryCompareTool,LaundryQuickSearch} from './laundry-situations';
import {useLaundryWebEditorial} from './use-laundry-editorial';
import {emptyLaundryRescue,emptyLaundryComparison,type UrgentLaundryInput,type LaundryRescueInput,type LaundryCompareInput} from '../lib/laundry-situations';
import {searchLaundry,type LaundrySearchHit} from '../lib/laundry-search';
import {LaundryMachineModel} from './laundry-machine-model';
import {DEFAULT_LAUNDRY_EDITORIAL,type LaundryEditorialEntry} from '../lib/laundry-editorial';

type ArtId='prepare'|'stain'|'dry'|'label'|'machine'|'service'|'mix'|'dose'|'care'|'urgent'|'rescue'|'compare';
const artPaths:Record<ArtId,string>={prepare:'/laundry-art/prepare-v2.webp',stain:'/laundry-art/stain-v2.webp',dry:'/laundry-art/dry-v2.webp',label:'/laundry-art/label-v2.webp',machine:'/laundry-art/machine-v2.webp',service:'/laundry-art/service-v2.webp',mix:'/laundry-art/mix-v3.webp',dose:'/laundry-art/dose-v3.webp',care:'/laundry-art/care-v3.webp',urgent:'/laundry-art/urgent-v4.webp',rescue:'/laundry-art/rescue-v4.webp',compare:'/laundry-art/compare-v4.webp'};
const panelArt:Record<Exclude<LaundryPanel,'sources'>,ArtId>={plan:'prepare',stains:'stain',dry:'dry',labels:'label',machine:'machine',service:'service',mix:'mix',dose:'dose',care:'care',receipts:'service',urgent:'urgent',rescue:'rescue',compare:'compare'};
export function LaundryArt({kind,className=''}:{kind:ArtId;className?:string}){
 return <span className={'la-art '+className} aria-hidden="true"><img src={artPaths[kind]} alt="" width={640} height={640} loading="lazy" decoding="async" draggable={false}/></span>;
}
function SourceLinks({ids}:{ids:readonly LaundrySourceId[]}){
 return <details className="la-sources"><summary><BookOpen size={14} aria-hidden="true"/>Nguồn hướng dẫn<ChevronDown size={14} aria-hidden="true"/></summary>{[...new Set(ids)].map(id=><a key={id} href={LAUNDRY_SOURCES[id].url} target="_blank" rel="noopener noreferrer">{LAUNDRY_SOURCES[id].name}<ExternalLink size={13} aria-hidden="true"/></a>)}</details>;
}
function Notice({children,tone='hint'}:{children:ReactNode;tone?:'hint'|'stop'}){return <div className="la-notice" data-tone={tone}><Info size={16} aria-hidden="true"/><div>{children}</div></div>;}
function Steps({lines}:{lines:readonly string[]}){return <ol className="la-steps" role="list">{lines.map((line,i)=><li key={line}><span aria-hidden="true">{String(i+1).padStart(2,'0')}</span><p>{line}</p></li>)}</ol>;}
function Result({result}:{result:LaundryPlan}){
 return <section className="la-result" aria-live="polite" data-blocked={result.blocked||undefined}><span className="la-eyebrow">{result.blocked?'ĐỌC NHÃN TRƯỚC KHI LÀM':'CÁCH LÀM CHO NHÓM ĐỒ NÀY'}</span><h3>{result.title}</h3><Steps lines={result.steps}/><Notice tone={result.blocked?'stop':'hint'}>{result.avoid}</Notice><SourceLinks ids={result.sources}/></section>;
}
type Choices=readonly(readonly[string,string])[];
function ChoiceField({label,value,options,onChange}:{label:string;value:string;options:Choices;onChange:(value:string)=>void}){
 return <div className="la-choice-field"><h4 tabIndex={-1}>{label}</h4><div className="la-choices" role="group" aria-label={label}>{options.map(([id,title])=><button key={id} type="button" data-value={id} aria-pressed={id===value} onClick={()=>onChange(id)}><span>{title}</span>{id===value&&<Check size={15} aria-hidden="true"/>}</button>)}</div></div>;
}
function Wizard({step,title,help,value,options,onChange,onBack,onNext,disabled,last,children}:{step:number;title:string;help:string;value:string;options:Choices;onChange:(value:string)=>void;onBack:()=>void;onNext:()=>void;disabled:boolean;last:boolean;children?:ReactNode}){
 const ref=useRef<HTMLElement>(null);
 useEffect(()=>{ref.current?.querySelector<HTMLElement>('h4')?.focus();},[step]);
 return <section className="la-wizard" ref={ref}><div className="la-progress-caption"><span>BƯỚC {step+1} / 4</span><span>{last?'Sắp có cách làm':'Chọn theo món đồ thật'}</span></div><div className="la-progress" role="progressbar" aria-label="Tiến trình chọn cách làm" aria-valuenow={step+1} aria-valuemin={1} aria-valuemax={4}>{[0,1,2,3].map(i=><span key={i} data-filled={i<=step||undefined}/>)}</div><ChoiceField label={title} value={value} options={options} onChange={onChange}/><p className="la-help">{help}</p>{children}<div className="la-wizard-actions">{step>0&&<button className="life-secondary" type="button" onClick={onBack}><ArrowLeft size={16}/>Quay lại</button>}<button className="life-primary" type="button" disabled={disabled} onClick={onNext}>{last?'Xem cách làm':'Tiếp tục'}<ChevronRight size={16}/></button></div></section>;
}
function GuideCard({guide,open,onNext}:{guide:LaundryGuide;open?:boolean;onNext:(target:LaundryPanel,guide:LaundryGuide)=>void}){
 const Icon=guide.category==='Ăn uống'?Coffee:guide.category==='Đi lại'?CloudRain:RefreshCw,next=laundryNextTool(guide.id);
 return <details className="la-guide" name="laundry-stain-guide" open={open||undefined}><summary><span className="la-guide-category" aria-hidden="true"><Icon size={17}/></span><span><strong>{guide.title}</strong><small>{guide.hint}</small></span><ChevronDown size={16} aria-hidden="true"/></summary><div className="la-guide-body"><Steps lines={guide.steps}/><p className="la-avoid"><b>Đừng làm:</b> {guide.avoid}</p><Notice tone="stop"><b>Dừng khi:</b> {guide.stop}</Notice><button type="button" className="life-secondary la-full" onClick={()=>onNext(next.panel,guide)}>{next.label}<ArrowUpRight size={15}/></button><TextExport title={'xu-ly-'+guide.id} text={laundryGuideText(guide)}/><SourceLinks ids={guide.sources}/></div></details>;
}

export function LaundrySymbolArt({symbol}:{symbol:LaundrySymbol}){
 const cross=symbol.detail==='cross';
 return <svg viewBox="0 0 72 64" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
  {symbol.kind==='wash'||symbol.kind==='hand'?<><path d="M12 19L17 49H55L60 19M14 28Q20 23 26 28T38 28T50 28T59 28"/>{symbol.detail==='30'&&<text x="36" y="43" textAnchor="middle" fill="currentColor" stroke="none" fontSize="15" fontWeight="750">30</text>}{symbol.detail==='bar'||symbol.detail==='double'?<path d={symbol.detail==='double'?'M18 55H54M18 60H54':'M18 55H54'}/>:null}{symbol.kind==='hand'&&<path d="M30 29L32 13Q33 9 36 12L37 25L40 15Q42 12 44 16L44 30L48 25Q52 22 53 26L47 40H33L27 33Q24 29 27 27Z"/>}</>:null}
  {symbol.kind==='bleach'&&<><path d="M36 11L62 53H10Z"/>{symbol.detail==='oxygen'&&<path d="M24 50L43 20M35 51L49 30"/>}</>}
  {symbol.kind==='dryer'&&<><rect x="13" y="10" width="46" height="44" rx="1"/><circle cx="36" cy="32" r="18"/>{symbol.detail==='dot'&&<circle cx="36" cy="32" r="3" fill="currentColor"/>}</>}
  {symbol.kind==='flat'&&<><rect x="13" y="10" width="46" height="44"/><path d="M20 32H52"/></>}
  {symbol.kind==='shade'&&<><rect x="13" y="10" width="46" height="44"/><path d="M14 26L29 11M14 36L39 11"/></>}
  {symbol.kind==='iron'&&<path d="M12 48L24 27H51L61 48ZM26 27V20H45Q50 20 51 27"/>}
  {symbol.kind==='professional'&&<><circle cx="36" cy="32" r="23"/><text x="36" y="41" textAnchor="middle" fill="currentColor" stroke="none" fontSize="27">P</text></>}
  {cross&&<path d="M9 8L63 56M63 8L9 56" strokeWidth="3.5"/>}
 </svg>;
}

const planQuestions:{key:keyof LaundryPlanInput;title:string;help:string;options:Choices}[]=[
 {key:'fabric',title:'Bạn muốn xem cách giặt cho đồ gì?',help:'Chọn nhóm của món đồ bạn đang cần tra. Không cần thêm đồ vào tủ hoặc tạo bản theo dõi.',options:LAUNDRY_FABRICS},
 {key:'label',title:'Nhãn cho phép giặt thế nào?',help:'Xem nhãn gắn ở sườn áo, cổ áo hoặc cạp quần. Chưa rõ thì tra trước.',options:LAUNDRY_LABELS},
 {key:'color',title:'Đồ thuộc nhóm màu nào?',help:'Món mới chưa biết có ra màu nên được tách riêng.',options:LAUNDRY_COLORS},
 {key:'machine',title:'Bạn định giặt bằng gì?',help:'Nhãn yêu cầu giặt tay thì vẫn giặt tay, dù máy có chế độ nhẹ.',options:LAUNDRY_MACHINES},
];
const dryQuestions:{key:keyof LaundryDryInput;title:string;help:string;options:Choices}[]=[
 {key:'place',title:'Bạn có chỗ phơi nào?',help:'Chọn chỗ bạn đang dùng, kể cả khi chỉ có một góc phòng trọ.',options:[['balcony','Ban công / sân có mái che'],['room','Trong phòng trọ / không có sân']]},
 {key:'weather',title:'Chỗ bạn lúc này thế nào?',help:'Dùng tình trạng bạn nhìn thấy; đây không phải dự báo thời tiết.',options:[['wet','Mưa / nồm / đồ lâu khô'],['dry','Khô ráo, thông thoáng']]},
 {key:'fabric',title:'Đồ cần phơi thuộc loại nào?',help:'Đồ len, đồ đan cần được đỡ để tránh giãn khi còn nặng nước.',options:[['normal','Đồ thông thường'],['wool','Len / đồ đan dễ giãn']]},
 {key:'dryer',title:'Bạn có thể dùng máy sấy không?',help:'Máy có sẵn chưa đủ: nhãn của món đồ cũng phải cho phép sấy.',options:[['allowed','Có máy và nhãn cho phép sấy'],['forbidden','Nhãn cấm sấy'],['none','Không có máy sấy'],['unknown','Chưa biết nhãn sấy']]},
];
type LaundryTrailEntry={panel:LaundryPanel;label:string;scrollTop:number;guideId?:string};
type Props={rescueSaved?:boolean;onToggleRescueSave?:()=>void;tracking?:ReactNode;flowTool?:'plan'|'dose'|'dry'|null;onFlowResult?:(value:any)=>void;onManageMachine?:()=>void;onWardrobeReturn?:(id:string)=>void;onWardrobeReceived?:(id:string)=>void;initialTool?:{tool:'plan'|'dose'|'dry'|'stains'|'rescue';nonce:number;pieceId?:string}|null;onToolHandled?:()=>void;initialReceipt?:{id:string;nonce:number}|null;onReceiptHandled?:()=>void;timer?:ReactNode;onTask?:(title:string)=>void;onOpen?:(id:'clothing'|'shopping'|'homecare')=>void};
export function LaundryStudio({editorial=DEFAULT_LAUNDRY_EDITORIAL.entry,rescueSaved,onToggleRescueSave,tracking,flowTool,onFlowResult,onManageMachine,timer,onTask,onOpen,initialReceipt,onReceiptHandled,initialTool,onToolHandled,onWardrobeReceived,onWardrobeReturn}:Props&{editorial?:LaundryEditorialEntry}){
 const [panel,setPanel]=useState<LaundryPanel|null>(null);
 const [planInput,setPlanInput]=useState<LaundryPlanInput>({fabric:'',label:'',color:'',machine:''});
 const [plan,setPlan]=useState<LaundryPlan|null>(null);
 const [query,setQuery]=useState(''),[category,setCategory]=useState('Tất cả'),[stainLabel,setStainLabel]=useState('');
 const [symbolId,setSymbolId]=useState('wash30');
 const [dryInput,setDryInput]=useState<LaundryDryInput>({place:'',weather:'',fabric:'',dryer:''}),[dry,setDry]=useState<LaundryPlan|null>(null);
 const [machine,setMachine]=useState<keyof typeof LAUNDRY_MACHINE_CHECKS>('front');
 const [checks,setChecks]=useState<Record<string,string[]>>({});
 const [quoteInput,setQuoteInput]=useState({kg:'',minimum:'',rate:'',extra:'',rounding:''});
 const [serviceNote,setServiceNote]=useState('');
 const [planStep,setPlanStep]=useState(0),[dryStep,setDryStep]=useState(0);
 const [itemCounts,setItemCounts]=useState(emptyLaundryInventory);
 const inventory=laundryInventory(itemCounts);
 const [trail,setTrail]=useState<LaundryTrailEntry[]>([]),[openGuide,setOpenGuide]=useState<string|null>(null);
 const [mixInput,setMixInput]=useState<LaundryMixState>({a:emptyMixGarment(),b:emptyMixGarment(),matchedCare:false,revealed:false});
 const [doseInput,setDoseInput]=useState<LaundryDoseInput>({dose:'',cap:'',volume:'',price:''});
 const [careInput,setCareInput]=useState<LaundryCareState>({id:'sport',label:''});
 const [receiptId,setReceiptId]=useState<string|null>(null);
 const [savedReceiptId,setSavedReceiptId]=useState<string|null>(null);
 const [stainLaunchId,setStainLaunchId]=useState<string|null>(null);
 const [homeQuery,setHomeQuery]=useState('');
 const [spotlight,setSpotlight]=useState<'urgent'|'rescue'|'compare'>('urgent');
 const [urgentInput,setUrgentInput]=useState<UrgentLaundryInput>({condition:'',deadline:'',route:''});
 const [urgentStep,setUrgentStep]=useState(0);
 const [rescueInput,setRescueInput]=useState<LaundryRescueInput>(emptyLaundryRescue);
 const [rescueStep,setRescueStep]=useState(0);
 const [compareInput,setCompareInput]=useState<LaundryCompareInput>(emptyLaundryComparison);
 const [compareStep,setCompareStep]=useState(0);
 const [homeSearchLimit,setHomeSearchLimit]=useState(6);
 const [wardrobePiece,setWardrobePiece]=useState<string|null>(null);
 const editorialEdits=useLaundryWebEditorial();
 const consumedReceipt=useRef<number|null>(null);
 useEffect(()=>{if(!initialReceipt||consumedReceipt.current===initialReceipt.nonce)return;consumedReceipt.current=initialReceipt.nonce;setPanel('receipts');setReceiptId(initialReceipt.id);setTrail([]);onReceiptHandled?.();},[initialReceipt?.nonce,onReceiptHandled]);
 const sheetRef=useRef<HTMLDivElement|null>(null),pendingScroll=useRef<number|null>(null);
 const scroller=()=>sheetRef.current?.closest<HTMLElement>('.life-editor-scroll-body');
 const restoreScroll=()=>{const body=scroller();if(body&&pendingScroll.current!==null){body.scrollTop=pendingScroll.current;pendingScroll.current=null;}};
 const bindSheet=(element:HTMLDivElement|null)=>{sheetRef.current=element;restoreScroll();};
 useEffect(restoreScroll,[panel,plan,planStep,dry,dryStep,urgentStep,rescueStep,compareStep]);

 const quote=laundryServiceQuote(quoteInput),machinePlan=LAUNDRY_MACHINE_CHECKS[machine],checked=checks[machine]||[];
 const visible=LAUNDRY_STAINS.filter(g=>stainLabel==='wool'?g.id==='shrink':g.id!=='shrink'&&(category==='Tất cả'||g.category===category)&&foldText(g.title+' '+g.hint).includes(foldText(query)));
 const selectedSymbol=LAUNDRY_SYMBOLS.find(s=>s.id===symbolId)||LAUNDRY_SYMBOLS[0];
 const tool=LAUNDRY_TOOLS.find(t=>t.id===panel),panelTitle=panel==='sources'?'Căn cứ & nguồn hướng dẫn':tool?.title||'';
 const planQuestion=planQuestions[planStep],dryQuestion=dryQuestions[dryStep];
 const blockedLabel=planStep===1&&['unknown','no-water'].includes(planInput.label);
 const closePanel=()=>{setPanel(null);setTrail([]);setOpenGuide(null);setStainLaunchId(null);pendingScroll.current=null;};
 const preparePanel=(id:LaundryPanel)=>{if(id==='plan'){setPlanStep(0);setPlan(null);}if(id==='dry'){setDryStep(0);setDry(null);}if(id==='stains'){setStainLabel('');setQuery('');setCategory('Tất cả');setOpenGuide(null);setStainLaunchId(null);}if(id==='mix')setMixInput(current=>({...current,revealed:false}));if(id==='receipts')setReceiptId(null);if(id==='urgent')setUrgentStep(0);if(id==='rescue')setRescueStep(0);if(id==='compare')setCompareStep(0);};
 const openPanel=(id:LaundryPanel,pieceId:string|null=null)=>{setWardrobePiece(pieceId);setTrail([]);preparePanel(id);pendingScroll.current=0;setPanel(id);};
 const consumedTool=useRef<number|null>(null);
 useEffect(()=>{if(!initialTool||consumedTool.current===initialTool.nonce)return;consumedTool.current=initialTool.nonce;openPanel(initialTool.tool,initialTool.pieceId||null);onToolHandled?.();},[initialTool?.nonce]);
 const followPanel=(id:LaundryPanel,guide?:LaundryGuide)=>{
  if(!panel){openPanel(id);return;}if(id===panel)return;
  const entry:LaundryTrailEntry={panel,label:guide?.title||panelTitle,scrollTop:scroller()?.scrollTop||0,guideId:guide?.id};
  setTrail(current=>{const last=current.at(-1);return last?.panel===entry.panel&&last.guideId===entry.guideId?current:[...current,entry];});
  preparePanel(id);pendingScroll.current=0;setPanel(id);
 };
 const returnToSource=()=>{const previous=trail.at(-1);if(!previous){closePanel();return;}pendingScroll.current=previous.scrollTop;setTrail(current=>current.at(-1)===previous?current.slice(0,-1):current);setOpenGuide(previous.guideId||null);setPanel(previous.panel);};
 const back=()=>{
  if(panel==='urgent'&&urgentStep>0){pendingScroll.current=0;setUrgentStep(step=>step===3&&['dry','odor','stain'].includes(urgentInput.condition)?0:step-1);return;}
  if(panel==='rescue'&&rescueStep>0){pendingScroll.current=0;setRescueStep(step=>step===4&&rescueInput.risk!=='normal'?1:step-1);return;}
  if(panel==='compare'&&compareStep>0){pendingScroll.current=0;setCompareStep(step=>step-1);return;}
  if(panel==='mix'&&mixInput.revealed){pendingScroll.current=0;setMixInput(current=>({...current,revealed:false}));return;}
  if(panel==='receipts'&&receiptId){pendingScroll.current=0;setReceiptId(null);return;}
  if(panel==='plan'&&plan){pendingScroll.current=0;setPlan(null);setPlanStep(plan.blocked?1:3);return;}
  if(panel==='plan'&&planStep>0){pendingScroll.current=0;setPlanStep(step=>step-1);return;}
  if(panel==='dry'&&dry){pendingScroll.current=0;setDry(null);setDryStep(3);return;}
  if(panel==='dry'&&dryStep>0){pendingScroll.current=0;setDryStep(step=>step-1);return;}
  if(trail.length){returnToSource();return;}closePanel();
 };
 const returnEntry=trail.at(-1);
 const task=(title:string)=>{closePanel();onTask?.(title);};
 const open=(id:'clothing'|'shopping'|'homecare')=>{closePanel();onOpen?.(id);};
 const changePlan=(key:keyof LaundryPlanInput,value:string)=>{setPlanInput(current=>({...current,[key]:value}));setPlan(null);};
 const changeDry=(key:keyof LaundryDryInput,value:string)=>{setDryInput(current=>({...current,[key]:value}));setDry(null);};
 const searchHits=searchLaundry(homeQuery,editorial,editorialEdits),spotlightTool=LAUNDRY_TOOLS.find(t=>t.id===spotlight)!;
 const pickSearch=(hit:LaundrySearchHit)=>{openPanel(hit.panel);if(hit.kind==='care')setCareInput({id:hit.id,label:''});if(hit.kind==='stain'){setStainLaunchId(hit.id);setQuery(hit.title);setOpenGuide(hit.id);}};
 const changeStainLabel=(value:string)=>{const target=stainLaunchId?LAUNDRY_STAINS.find(g=>g.id===stainLaunchId):null,keep=target&&(value==='wool'?target.id==='shrink':value==='washable'&&target.id!=='shrink');setStainLabel(value);setQuery(keep?target.title:'');setOpenGuide(keep?target.id:null);setCategory('Tất cả');setStainLaunchId(null);};
 const planText=plan?['TÔI TỰ LẬP · MẺ GIẶT',...planQuestions.map(q=>q.options.find(([id])=>id===planInput[q.key])?.[1]),'',plan.title,...plan.steps.map((step,i)=>`${i+1}. ${step}`),'Lưu ý: '+plan.avoid].join('\n'):'';
 const inventoryLines=inventory.status==='ready'?[`Danh sách giao: ${inventory.total} món.`,...inventory.items.map(item=>`${item.label}: ${item.count} chiếc.`)]:[];
 const serviceText=[quote?`Mình muốn gửi giặt ${quoteInput.kg} kg.`:'Mình muốn gửi giặt đồ, nhờ tiệm cân và xác nhận trước.',...inventoryLines,quote?`Theo giá đã nhập: ${money(Number(quoteInput.rate))}/kg, tối thiểu ${quoteInput.minimum} kg, ${LAUNDRY_ROUNDING.find(([id])=>id===quoteInput.rounding)?.[1].toLowerCase()}. Tạm tính ${money(quote.total)} (tính ${new Intl.NumberFormat('vi-VN').format(quote.billedKg)} kg + ${money(quote.extra)} phí đã nhập).`:'','Nhờ tiệm xác nhận số kg tối thiểu, cách làm tròn và tổng phí giặt / sấy / giao nhận trước khi nhận đồ. Món cần giặt riêng hoặc xử lý thêm vui lòng báo giá trước.',serviceNote.trim(),'Nhờ tiệm chốt ngày nhận và đếm món khi giao trả.'].filter(Boolean).join('\n');
 const pickupTask=inventory.status==='ready'?`Nhận lại ${inventory.total} món đồ giặt (${inventory.items.map(item=>item.count+' '+item.label.toLowerCase()).join(', ')}): kiểm tra đủ món, khô và đúng thoả thuận trước khi rời tiệm`:'Nhận lại đồ giặt: kiểm tra đủ món, khô và đúng thoả thuận trước khi rời tiệm';

 return <section className="laundry-studio" aria-labelledby="la-heading">
  <header className="la-section-heading"><span className="la-eyebrow">MỘT MẺ ĐỒ, TỪNG BƯỚC RÕ RÀNG</span><h3 id="la-heading">Bạn đang cần làm gì?</h3></header>
  <LaundryQuickSearch editorial={editorial} editorialEdits={editorialEdits} value={homeQuery} onChange={value=>{setHomeQuery(value);setHomeSearchLimit(6);}} hits={searchHits} limit={homeSearchLimit} onMore={()=>setHomeSearchLimit(searchHits.length)} onPick={pickSearch}/>
  <div className="la-home-tools" hidden={!!homeQuery.trim()}>
  <button className="la-feature" type="button" onClick={()=>openPanel('plan')}><span className="la-feature-copy"><span className="la-pill"><Sparkles size={12} aria-hidden="true"/>TRƯỚC KHI BẤM MÁY</span><strong>Chuẩn bị<br/>một mẻ giặt</strong><small>Chọn đồ, đọc nhãn,<br/>biết cách giặt phù hợp.</small><span className="la-card-action">Chọn mẻ đồ<ArrowUpRight size={16} aria-hidden="true"/></span></span><LaundryArt kind="prepare"/></button>
  <div className="la-story-grid"><button className="la-story" data-tone="peach" type="button" onClick={()=>openPanel('stains')}><span className="la-eyebrow">VỪA DÍNH BẨN?</span><LaundryArt kind="stain"/><strong>Cứu vết bẩn</strong><small>Cà phê, dầu mỡ,<br/>bùn và lem màu…</small><span className="la-card-arrow" aria-hidden="true"><ArrowUpRight size={16}/></span></button><button className="la-story" data-tone="sage" type="button" onClick={()=>openPanel('dry')}><span className="la-eyebrow">MƯA / NỒM / PHÒNG TRỌ</span><LaundryArt kind="dry"/><strong>Phơi sao cho khô?</strong><small>Theo chỗ phơi<br/>và loại đồ đang có.</small><span className="la-card-arrow" aria-hidden="true"><ArrowUpRight size={16}/></span></button></div>
  <LaundryMachineModel suspended={!!panel||!!homeQuery.trim()} onFollow={openPanel}/>
  {timer&&<div className="la-timer-slot">{timer}</div>}
  <section className="la-situation-spotlight" aria-labelledby="la-situation-heading"><header className="la-section-heading la-secondary-heading"><span className="la-eyebrow">ĐANG VƯỚNG Ở ĐÂU?</span><h3 id="la-situation-heading">Chọn đúng bước tiếp theo</h3></header><div className="la-situation-tabs" role="group" aria-label="Chọn tình huống giặt đồ">{([['urgent','Cần mặc gấp'],['rescue','Máy dừng'],['compare','So chi phí']] as const).map(([id,label])=><button type="button" key={id} aria-pressed={spotlight===id} aria-controls="la-situation-feature" onClick={()=>setSpotlight(id)}>{label}</button>)}</div><button type="button" className="la-situation-card" id="la-situation-feature" data-kind={spotlight} onClick={()=>openPanel(spotlight)}><span className="la-situation-copy"><small>{spotlightTool.tag}</small><strong>{spotlightTool.title}</strong><span>{spotlightTool.note}</span><b>Mở công cụ<ArrowUpRight size={15}/></b></span><LaundryArt kind={spotlight}/></button></section>
  <section className="la-new-tools" aria-labelledby="la-smart-heading"><header className="la-section-heading la-secondary-heading"><span className="la-eyebrow">GỠ RỐI TRƯỚC MẺ GIẶT</span><h3 id="la-smart-heading">Đỡ đoán, đỡ làm hỏng đồ</h3></header><button type="button" className="la-wide-tool" onClick={()=>openPanel('mix')}><LaundryArt kind="mix"/><span><small>HAI MÓN · MỘT LẦN KIỂM TRA</small><strong>Giặt chung<br/>được không?</strong><span>So màu, loại đồ và nhãn trước khi ghép mẻ.</span><b>Đối chiếu hai món<ArrowUpRight size={15}/></b></span></button><button type="button" className="la-wide-tool" data-tone="sage" onClick={()=>openPanel('dose')}><LaundryArt kind="dose"/><span><small>ML → NẮP · PHÍ / MẺ</small><strong>Đong nước giặt</strong><span>Đúng liều trên chai, biết lượng cần đong và tiền mỗi mẻ.</span><b>Tính lượng cần đong<ArrowUpRight size={15}/></b></span></button></section>
  <button type="button" className="la-care-feature" onClick={()=>openPanel('care')}><span><small>8 NHÓM ĐỒ HAY DÙNG</small><strong>Chăm đúng<br/>từng món</strong><span>Đồ tập, jean, đồng phục,<br/>khăn, ga và đồ mỏng…</span><b>Mở tủ hướng dẫn<ArrowUpRight size={15}/></b></span><LaundryArt kind="care"/></button>
  <header className="la-section-heading la-secondary-heading"><span className="la-eyebrow">CHĂM ĐỒ & CHĂM MÁY</span><h3>Những lúc cần biết thêm</h3></header>
  <div className="la-utility-list">
   <button type="button" className="la-utility" onClick={()=>followPanel('labels')}><LaundryArt kind="label"/><span><strong>Đọc nhãn giặt</strong><small>14 ký hiệu, giải thích bằng lời dễ hiểu.</small></span><ArrowUpRight size={18} aria-hidden="true"/></button>
   <button type="button" className="la-utility" onClick={()=>openPanel('machine')}><LaundryArt kind="machine"/><span><strong>Máy sạch, đồ đỡ hôi</strong><small>Máy riêng, máy chung ở trọ / KTX.</small></span><ArrowUpRight size={18} aria-hidden="true"/></button>
   <button type="button" className="la-utility" onClick={()=>openPanel('service')}><LaundryArt kind="service"/><span><strong>Mang đồ ra tiệm</strong><small>Tính phí, đếm món, dặn rõ trước khi giao.</small></span><ArrowUpRight size={18} aria-hidden="true"/></button>
  </div>
  <button type="button" className="la-receipt-entry" onClick={()=>openPanel('receipts')}><ClipboardList size={24} aria-hidden="true"/><span><strong>Phiếu gửi & nhận đồ</strong><small>Mở lại danh sách đã gửi, kiểm tra số món khi nhận.</small></span><ArrowUpRight size={18} aria-hidden="true"/></button>
  {onOpen&&<nav className="la-related" aria-label="Công cụ liên quan"><button type="button" onClick={()=>open('clothing')}><Shirt size={17} aria-hidden="true"/><span>Mở Mặc gì</span><ArrowUpRight size={14}/></button><button type="button" onClick={()=>open('shopping')}><Tags size={17} aria-hidden="true"/><span>Mở Cần mua</span><ArrowUpRight size={14}/></button></nav>}
  </div>
  {tracking}
  {panel&&<LifeDialog title={panelTitle} className="laundry-atelier-dialog" scrollBody initialFocus={panel==='service'?'field':'panel'} onClose={closePanel} onBack={back}><div className="la-sheet" ref={bindSheet}><WardrobeLaundryScope pieceId={wardrobePiece} onReturn={onWardrobeReturn}>
   {returnEntry&&<button type="button" className="la-return-context" onClick={returnToSource}><ArrowLeft size={17} aria-hidden="true"/><span><small>TRỞ LẠI PHẦN ĐANG XEM</small><strong>{returnEntry.label}</strong></span></button>}
   {tool&&<div className="la-tool-cover" data-tool={panel}><div><span className="la-eyebrow">{tool.tag}</span><p>{tool.note}</p></div><LaundryArt kind={panelArt[tool.id]}/></div>}
   {panel==='plan'&&<>
    {!plan?<Wizard step={planStep} title={planQuestion.title} help={planQuestion.help} value={planInput[planQuestion.key]} options={planQuestion.options} onChange={value=>changePlan(planQuestion.key,value)} onBack={()=>setPlanStep(step=>Math.max(0,step-1))} disabled={!planInput[planQuestion.key]||blockedLabel} last={planStep===3} onNext={()=>{if(blockedLabel||!planInput[planQuestion.key])return;if(planStep<3)setPlanStep(step=>step+1);else setPlan(buildLaundryPlan(planInput));}}>{blockedLabel&&<Notice tone="stop"><b>{planInput.label==='no-water'?'Món này không giặt nước.':'Chưa rõ nhãn: tra trước khi chọn cách giặt.'}</b><p>{planInput.label==='no-water'?'Để riêng và đưa nhãn cho tiệm chăm đồ xem.':'Túi giặt và nước mát không thay cho việc đọc nhãn.'}</p><button type="button" className="life-text-button" onClick={()=>followPanel('labels')}>Mở Đọc nhãn giặt<ArrowUpRight size={14}/></button></Notice>}</Wizard>:<><div className="la-summary-chips">{planQuestions.map(q=><span key={q.key}>{q.options.find(([id])=>id===planInput[q.key])?.[1]}</span>)}</div><Result result={plan}/>{plan.blocked?<button type="button" className="life-secondary la-full" onClick={()=>followPanel('labels')}>Mở Đọc nhãn giặt<Tags size={16}/></button>:<>{onTask&&<button type="button" className="life-primary la-full" onClick={()=>task('Giặt '+(LAUNDRY_FABRICS.find(([id])=>id===planInput.fabric)?.[1]||'nhóm đồ đã chọn')+' theo nhãn, rồi phơi ngay khi máy kết thúc')}>Tạo việc giặt mẻ này<ArrowUpRight size={16}/></button>}<TextExport title="me-giat" text={planText}/><div className="la-next-actions"><h4>Tiếp theo, bạn có thể cần</h4><button type="button" className="life-secondary la-full" onClick={()=>followPanel('stains')}>Xử lý vết bẩn trước khi giặt<ArrowUpRight size={15}/></button><button type="button" className="life-secondary la-full" onClick={()=>followPanel('dry')}>Chọn cách phơi / sấy<ArrowUpRight size={15}/></button></div></>}<button type="button" className="life-text-button" onClick={()=>{setPlan(null);setPlanStep(0);}}><ArrowLeft size={15}/>Chỉnh lựa chọn</button></>}
   </>}
   {panel==='stains'&&<>
    {stainLaunchId&&<Notice>Đang tìm: <b>{LAUNDRY_STAINS.find(g=>g.id===stainLaunchId)?.title}</b>. Chọn tình trạng nhãn trước khi xem cách làm.</Notice>}
    <ChoiceField label="Món đồ của bạn thuộc trường hợp nào?" value={stainLabel} options={[["washable","Đồ thường, nhãn cho giặt nước"],["wool","Áo len bị co / giãn sau giặt"],["special","Len / lụa dính bẩn, cấm giặt hoặc chưa rõ nhãn"]]} onChange={changeStainLabel}/>
    {!['washable','wool'].includes(stainLabel)?<Notice>{stainLabel==='special'?'Chưa tự tẩy: chụp nhãn và vết, hỏi nơi bán / tiệm chăm đồ.':'Chọn tình trạng nhãn để xem cách xử lý. Hướng dẫn đồ thường không áp dụng cho len / lụa.'}<button type="button" className="life-text-button" onClick={()=>followPanel('labels')}>Tra nhãn trước<ArrowUpRight size={14}/></button></Notice>:<>
     {stainLabel==='washable'?<><p className="la-help">Các bước dưới dành cho đồ thường, không phải len / lụa.</p><label className="la-search"><Search size={18} aria-hidden="true"/><input aria-label="Tìm vết bẩn" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Tìm dầu mỡ, cà phê, bùn…"/></label><div className="la-chips" role="group" aria-label="Nhóm tình huống">{['Tất cả','Ăn uống','Đi lại','Sau khi giặt'].map(c=><button type="button" key={c} aria-pressed={c===category} onClick={()=>setCategory(c)}>{c}</button>)}</div><Notice>Thử chất xử lý ở chỗ khuất theo nhãn sản phẩm. Không trộn Javel với giấm, axit hoặc chất tẩy khác.</Notice></>:<Notice>Chỉ xem cách dừng làm hỏng thêm. Không dùng cách tẩy của đồ thường cho len.</Notice>}
     <div className="la-guide-list">{visible.map(guide=><GuideCard key={guide.id} guide={guide} open={openGuide===guide.id} onNext={followPanel}/>)}</div>{!visible.length&&<div className="la-empty"><Search size={24} aria-hidden="true"/><h3>Chưa thấy vết này</h3><p>Thử tên ngắn hơn hoặc xoá bộ lọc.</p><button type="button" className="life-secondary" onClick={()=>{setQuery('');setCategory('Tất cả');}}>Xoá tìm kiếm & bộ lọc</button></div>}
    </>}
   </>}
   {panel==='labels'&&<>
    <p className="la-intro">Đối chiếu với nhãn thật. Các hình dưới để đọc ký hiệu, không nhận diện từ ảnh.</p><button type="button" className="life-secondary la-full" onClick={()=>followPanel('plan')}>Xem cách giặt cho món này<ArrowUpRight size={16}/></button><section className="la-label-explanation" id="laundry-label-explanation" aria-live="polite"><LaundrySymbolArt symbol={selectedSymbol}/><div><h4>{selectedSymbol.name}</h4><p>{selectedSymbol.meaning}</p></div></section><div className="la-symbol-grid">{LAUNDRY_SYMBOLS.map(symbol=><button key={symbol.id} type="button" aria-pressed={symbolId===symbol.id} aria-controls="laundry-label-explanation" onClick={()=>setSymbolId(symbol.id)}><LaundrySymbolArt symbol={symbol}/><strong>{symbol.name}</strong></button>)}</div><Notice>Mỗi món phải đáp ứng tất cả ký hiệu trên nhãn. Cấm sấy khác với cấm giặt nước. Không tự dùng dung môi theo ký hiệu của tiệm.</Notice><SourceLinks ids={['labels']}/>
   </>}
   {panel==='dry'&&<>
    {returnEntry?.panel==='stains'&&<Notice>Vết còn thấy rõ: chưa sấy / ủi. Chỉ chọn cách sấy sau khi kiểm tra vết và nhãn.</Notice>}
    {!dry?<Wizard step={dryStep} title={dryQuestion.title} help={dryQuestion.help} value={dryInput[dryQuestion.key]} options={dryQuestion.options} onChange={value=>changeDry(dryQuestion.key,value)} onBack={()=>setDryStep(step=>Math.max(0,step-1))} disabled={!dryInput[dryQuestion.key]} last={dryStep===3} onNext={()=>{if(!dryInput[dryQuestion.key])return;if(dryStep<3)setDryStep(step=>step+1);else setDry(buildLaundryDryPlan(dryInput));}}/>:<><Result result={dry}/>{flowTool==='dry'&&onFlowResult&&<button type="button" className="life-primary la-full" onClick={()=>{closePanel();onFlowResult(dryInput);}}>Điền cách phơi vào đúng mẻ đang xem</button>}{onTask&&<button type="button" className="life-primary la-full" onClick={()=>task('Kiểm tra đồ đang phơi: cạp, túi và đường may phải khô trước khi cất')}>Tạo việc kiểm tra đồ phơi<ArrowUpRight size={16}/></button>}<TextExport title="cach-phoi" text={[dry.title,...dry.steps,dry.avoid].join('\n')}/><button type="button" className="life-text-button" onClick={()=>{setDry(null);setDryStep(0);}}><ArrowLeft size={15}/>Chỉnh chỗ phơi / loại đồ</button>{onOpen&&<button type="button" className="life-text-button" onClick={()=>open('clothing')}>Chọn đồ dự phòng trong Mặc gì<ArrowUpRight size={15}/></button>}</>}
   </>}
   {panel==='machine'&&<>{onManageMachine&&<button type="button" className="life-primary la-full" onClick={()=>{closePanel();onManageMachine();}}>Hồ sơ máy và lần chăm đã ghi</button>}
    <button type="button" className="life-secondary la-full" onClick={()=>followPanel('rescue')}>Máy đang dừng / không lấy đồ được?<ArrowUpRight size={16}/></button>
    <p className="la-intro">Chọn loại máy rồi xem sách của đúng mã máy trước khi vệ sinh.</p><div className="la-chips" role="group" aria-label="Loại máy cần chăm">{Object.entries(LAUNDRY_MACHINE_CHECKS).map(([id,value])=><button key={id} type="button" aria-pressed={id===machine} onClick={()=>setMachine(id as typeof machine)}>{value.title}</button>)}</div><section className="la-checklist"><header><h4>{machinePlan.title}</h4><span>{checked.length}/{machinePlan.items.length} đã đánh dấu</span></header>{machinePlan.items.map((line,i)=>{const id=String(i),done=checked.includes(id);return <label key={id}><input type="checkbox" checked={done} onChange={()=>setChecks(current=>({...current,[machine]:done?(current[machine]||[]).filter(value=>value!==id):[...(current[machine]||[]),id]}))}/><span>{line}</span></label>;})}<p className="la-help">Dấu chọn chỉ ở lần mở này, không xác nhận máy đã sạch hoặc hoạt động tốt.</p></section>{onTask&&<button type="button" className="life-primary la-full" onClick={()=>task(machine==='shared'?'Báo quản lý kiểm tra / vệ sinh máy giặt dùng chung':'Vệ sinh máy giặt theo hướng dẫn đúng mã máy')}>Tạo việc cần làm<ArrowUpRight size={16}/></button>}<TextExport title="kiem-tra-may-giat" text={[machinePlan.title,...machinePlan.items.map((line,i)=>(checked.includes(String(i))?'✓ ':'□ ')+line)].join('\n')}/><h4 className="la-section-title">Gặp vấn đề với máy?</h4>{LAUNDRY_MACHINE_ISSUES.map(issue=><details className="la-guide" key={issue.id}><summary><span><strong>{issue.title}</strong></span><ChevronDown size={16} aria-hidden="true"/></summary><div className="la-guide-body"><p>{issue.action}</p><SourceLinks ids={[issue.source]}/></div></details>)}<Notice tone="stop">Có mùi khét, nước rò vào điện hoặc rung bất thường: dừng dùng, báo chủ nhà / kỹ thuật. Không cố mở cửa khoá hay tự tháo vỏ máy.</Notice><SourceLinks ids={['maintenance','load']}/>
   </>}
   {panel==='service'&&<>
    <button type="button" className="life-secondary la-full" onClick={()=>followPanel('compare')}>So chi phí với máy chung<ArrowUpRight size={16}/></button>
    <section className="la-price" aria-live="polite"><span className="la-eyebrow">TẠM TÍNH · CHƯA ĐẶT DỊCH VỤ</span><strong>{quote?money(quote.total):'— ₫'}</strong><p>{quote?`Tính tiền ${new Intl.NumberFormat('vi-VN').format(quote.billedKg)} kg${quote.minimumApplied?' · đã áp dụng kg tối thiểu':''}${quote.roundingApplied?' · đã làm tròn lên':''}.`:'Nhập bảng giá tiệm báo để tính.'}</p></section><p className="la-intro">Dành cho đồ tính theo kg. Chăn, áo khoác hoặc món tính theo chiếc cần hỏi giá riêng.</p><div className="la-money-fields">{([['kg','Đồ của bạn · kg'],['minimum','Kg tính tối thiểu'],['rate','Giá / kg · đồng'],['extra','Phụ phí · đồng']] as const).map(([key,label])=><label key={key} className="la-field">{label}<input aria-label={label} inputMode={key==='kg'||key==='minimum'?'decimal':'numeric'} maxLength={key==='kg'||key==='minimum'?7:10} value={quoteInput[key]} placeholder={key==='minimum'?'0 nếu không có':key==='extra'?'Chưa nhập phí':'Nhập theo tiệm báo'} onChange={e=>setQuoteInput(current=>({...current,[key]:e.target.value}))}/></label>)}</div><label className="la-field">Tiệm làm tròn kg thế nào?<select value={quoteInput.rounding} onChange={e=>setQuoteInput(current=>({...current,rounding:e.target.value}))}><option value="">Chọn theo cách tiệm tính…</option>{LAUNDRY_ROUNDING.map(([id,title])=><option key={id} value={id}>{title}</option>)}</select></label>{quote?<Notice>Tiền giặt {money(quote.base)} + phí đã nhập {money(quote.extra)}. Tính kg tối thiểu trước rồi làm tròn. Chưa gồm phí chưa nhập; hỏi tổng cuối cùng trước khi giao.</Notice>:<p className="la-help">Cần kg lớn hơn 0, kg tối thiểu, giá / kg và cách làm tròn. Kg dùng dấu phẩy hoặc chấm; tiền nhập số nguyên, không dấu phân cách.</p>}<details className="la-inventory"><summary><span><strong>Đếm món trước khi giao</strong><small>{inventory.status==='ready'?`${inventory.total} món để đối chiếu khi nhận`:inventory.status==='invalid'?'Có số món cần sửa':'Thêm danh sách theo từng loại đồ'}</small></span><ChevronDown size={17} aria-hidden="true"/></summary><div className="la-inventory-body"><p className="la-help">Bỏ trống loại không gửi. Đếm từng chiếc, kể cả ga và vỏ gối; không đổi số món thành kg.</p><div className="la-money-fields">{LAUNDRY_ITEM_TYPES.map(([id,label])=><label key={id} className="la-field">{label} · chiếc<input aria-label={label+' · chiếc'} inputMode="numeric" pattern="[0-9]*" maxLength={2} value={itemCounts[id]} placeholder="0" aria-invalid={itemCounts[id].trim()!==''&&!/^\d{1,2}$/.test(itemCounts[id].trim())||undefined} onChange={e=>setItemCounts(current=>({...current,[id]:e.target.value}))}/></label>)}</div><div className="la-inventory-total" aria-live="polite"><strong>{inventory.status==='ready'?`${inventory.total} món đã đếm`:inventory.status==='invalid'?'Chưa tính được tổng':'Chưa có món nào để đếm'}</strong><button type="button" className="life-text-button" onClick={()=>setItemCounts(emptyLaundryInventory())}>Xoá số món</button></div>{inventory.status==='invalid'&&<p className="la-inventory-error" role="alert">Mỗi loại nhập số nguyên từ 0 đến 99, hoặc để trống nếu không gửi.</p>}<p className="la-help">Danh sách chưa tự lưu. Khi đã giao đồ, dùng Lưu phiếu bên dưới để đối chiếu lúc nhận; hoặc sao chép / tải lời dặn.</p></div></details><button type="button" className="life-text-button" onClick={()=>followPanel('labels')}>Đọc nhãn món cần giặt riêng<ArrowUpRight size={15}/></button><details className="la-guide"><summary><span><strong>5 điều cần chốt trước khi giao</strong><small>Mở khi cần kiểm tra giá, số món và ngày nhận.</small></span><ChevronDown size={16} aria-hidden="true"/></summary><div className="la-guide-body"><Steps lines={LAUNDRY_SERVICE_CHECKS}/></div></details><label className="la-field">Dặn riêng / ngày muốn nhận<textarea rows={3} maxLength={600} value={serviceNote} onChange={e=>setServiceNote(e.target.value)} placeholder="Ví dụ: 1 áo trắng dính cà phê; không sấy áo len…"/></label><LaundryReceiptSave linkedId={savedReceiptId} onSaved={setSavedReceiptId} onNew={()=>setSavedReceiptId(null)} items={inventory.status==='ready'?inventory.items:null} note={serviceNote} estimatedTotal={quote?.total??null} onOpen={id=>{followPanel('receipts');setReceiptId(id);}}/>{inventory.status==='invalid'?<Notice tone="stop">Sửa hoặc xoá số món chưa hợp lệ trước khi sao chép lời dặn / tạo việc nhận đồ.</Notice>:<TextExport title="dan-tiem-giat" text={serviceText}/>}<p className="la-help">Lời dặn chưa được gửi cho tiệm. Nếu tạo việc nhận đồ, bạn còn một bước xác nhận trước khi lưu.</p>{onTask&&<button type="button" className="life-primary la-full" disabled={inventory.status==='invalid'} onClick={()=>{if(inventory.status!=='invalid')task(pickupTask);}}>Tạo việc nhận lại đồ<ArrowUpRight size={16}/></button>}
   </>}
   {panel==='mix'&&<LaundryMixTool value={mixInput} onChange={setMixInput} onFollow={followPanel} onTask={onTask?task:undefined}/>}
   {panel==='dose'&&<LaundryDoseTool onApply={flowTool==='dose'&&onFlowResult?value=>{closePanel();onFlowResult(value);}:undefined} value={doseInput} onChange={setDoseInput} onFollow={followPanel}/>}
   {panel==='care'&&<LaundryCareTool value={careInput} onChange={setCareInput} onFollow={followPanel}/>}
   {panel==='receipts'&&<LaundryReceipts onWardrobeReceived={onWardrobeReceived?id=>{setPanel(null);setTrail([]);onWardrobeReceived(id);}:undefined} selectedId={receiptId} onSelect={setReceiptId} onCreate={()=>followPanel('service')} onTask={onTask?task:undefined}/>}
   {panel==='urgent'&&<LaundryUrgentTool value={urgentInput} onChange={setUrgentInput} step={urgentStep} onStep={step=>{pendingScroll.current=0;setUrgentStep(step);}} onFollow={followPanel} onClothing={onOpen?()=>open('clothing'):undefined} onTask={onTask?task:undefined}/>}
   {panel==='rescue'&&<><LaundryRescueTool value={rescueInput} onChange={setRescueInput} step={rescueStep} onStep={step=>{pendingScroll.current=0;setRescueStep(step);}} onFollow={followPanel} onTask={onTask?task:undefined}/>{onToggleRescueSave&&<div className="la-editorial-save"><button type="button" className="life-secondary" aria-pressed={rescueSaved===true} onClick={onToggleRescueSave}><Bookmark size={16} fill={rescueSaved?'currentColor':'none'} aria-hidden="true"/>{rescueSaved?'Đã lưu hướng dẫn':'Lưu hướng dẫn'}</button></div>}</>}
   {panel==='compare'&&<LaundryCompareTool value={compareInput} onChange={setCompareInput} step={compareStep} onStep={step=>{pendingScroll.current=0;setCompareStep(step);}} shopEstimate={quote?.total??null} onFollow={followPanel}/>}
   {panel==='sources'&&<><p className="la-intro">Đối chiếu nguồn ngày 17/10/2026. Ưu tiên nhãn món đồ, nhãn sản phẩm giặt và sách của đúng mã máy.</p><div className="la-source-directory">{Object.values(LAUNDRY_SOURCES).map(source=><a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer">{source.name}<ExternalLink size={15}/></a>)}</div><Notice>Không cam kết tẩy sạch, phục hồi form hoặc đoán giờ khô. Giá tiệm do bạn nhập. Không yêu cầu mua đúng thương hiệu trong bài nguồn.</Notice></>}
   {panel!=='sources'&&<details className="la-session-note"><summary>Lưu kết quả thế nào?</summary><p>{panel==='receipts'?'Chỉ thay đổi phiếu khi bấm Lưu hoặc Xác nhận. Có thể sao chép / tải phiếu để giữ thêm một bản.':panel==='service'?'Lời dặn và số món đang nhập là bản nháp. Muốn giữ qua lần mở sau, dùng Lưu phiếu để đối chiếu khi nhận.':'Lựa chọn và dấu chọn chỉ ở lần mở trang này. Dùng bản sao chép / tải nếu muốn giữ.'} “Tạo việc” mở bước xác nhận trước khi thêm.</p></details>}
  </WardrobeLaundryScope></div></LifeDialog>}
 </section>;
}
