'use client';
import {useSystemBack} from './use-system-back';
import {useCallback,useEffect,useMemo,useRef,useState,type CSSProperties,type ReactNode} from 'react';
import {ArrowLeftRight,Backpack,Bell,BellPlus,BookOpen,CalendarArrowUp,CalendarClock,CalendarDays,CalendarHeart,Check,ChevronDown,ChevronRight,ChevronUp,CircleAlert,CircleCheck,Clock3,Coffee,Compass,CookingPot,FolderOpen,GraduationCap,HeartPulse,House,Layers3,LayoutGrid,ListTodo,LockKeyhole,MapPinned,Music2,NotebookPen,Package,PenLine,PhoneCall,PiggyBank,Pin,Plus,Radio,RefreshCw,Search,Settings2,ShieldAlert,SlidersHorizontal,Smile,SmilePlus,Sparkles,Target,UserPlus,Users,UtensilsCrossed,WalletCards,Wrench,X,Zap,type LucideIcon} from 'lucide-react';
import {useAccount} from './account-provider';
import {useLife} from './life-workspace';
import {LifeDialog} from './life-dialog';
import {ExplorePanel} from './explore-panel';
import {CommunityGroups} from './community-groups';
import {useCommunityActivity} from './community-activity';
import {DeskSlip,QuickDesk,deskName,deskObject,type DeskArea,type DeskRingButton} from './quick-desk';
import {findAppQuickAction} from '../lib/app-quick-actions';
import {DESK_RING} from '../lib/desk-ring';
import {QuickWall,type TvBulletin,type TvState,type WallData} from './quick-wall';
import {QuickWallCustomize} from './quick-wall-custom';
import {useTvChannels} from './quick-tv-channels';
import {dayRhythm} from '../lib/day-rhythm.mjs';
import {chalkMenu,dayCanChi,dryingHint,lunarShort,quickWallChange,radioScript,readQuickWall,tetCountdown,tetDayName,tetShown,type QuickWallLook} from '../lib/quick-wall';
import {QuickViewCustomize} from './quick-view-custom';
import {useLifeSpace} from './use-life-space';
import type {ExploreLaunch} from './home-explore';
import {localDay,shiftDay,type PersonalTask} from '../lib/task-board';
import {appStorage,subscribeAppStorage} from '../lib/app-storage';
import {CHECKLIST_KEY,emptyChecklists,validChecklistRecord} from '../lib/checklists.mjs';
import {todayOverview} from '../lib/today-view.mjs';
import {quickSummary,type QuickStat} from '../lib/quick-summary';
import {mergeMeals} from '../lib/meal-merge';
import {BOARD_CORNERS,DESK_ONLY_CORNERS,QUICK_CORNERS} from '../lib/quick-corners';
import {ATTENTION_VISIBLE,areaLine,clockText,quickAttention,statLine,type AttentionItem} from '../lib/quick-attention';
import {useQuickChanges,useQuickSources} from './quick-view-sources';
import {isPlayEdition} from '../lib/store-edition';
import {QUICK_LAYOUT_SPACE,arrangeAreas,quickLayoutChange,readQuickLayout,type QuickLayout} from '../lib/quick-layout';
import {useWeatherCity} from './weather-city';
import {useMusic} from './music-provider';
import {communityRequest} from '../lib/community-request.mjs';
import {communityActivityChanged} from '../lib/community-activity.mjs';
import {COMMUNITY_OPEN,LOCKED_LABEL} from '../lib/launch-locks';
import {weatherName} from '../lib/home-widgets.mjs';
import {loadWidgetWeather,WEATHER_CITIES} from '../lib/widget-weather.mjs';
// Đợt 3: Xem nhanh tải riêng (components/quick-view-lazy.tsx), nên CSS của trang cũng đi cùng gói này thay vì gói chính.
import '../app/today-view.css';

type Props={
  ready:boolean;now:Date;items:PersonalTask[];unread:number;quickApps:{id:string;name:string;icon:ReactNode}[];
  onClose:()=>void;onNotifications:()=>void;onCapture:()=>void;onUtilities:()=>void;onLibrary:()=>void;
  appCatalog:{id:string;name:string;subtitle:string;icon:ReactNode}[];liveActivities:{id:string;title:string;detail:string;time:string;app:string;icon:ReactNode}[];runtimeStats:Record<string,QuickStat>;
  onOpen:(id:string,view?:string)=>void;onTask:(id:string)=>void;onReminder:(id:string)=>void;onChecklist:(id?:string)=>void;onExplore:(launch?:Omit<ExploreLaunch,'nonce'>)=>void;onCoach:(text?:string)=>void;
  /** Xong hoặc Để mai cho một việc ngay trong Nên làm tiếp; trả về false nếu chưa lưu được. */
  onTaskAction?:(action:TaskStep)=>boolean;
  /** Chạy một tác vụ nhanh của ứng dụng (như khi nhấn giữ biểu tượng), dùng cho nút làm ngay trong ngăn của góc. */
  onQuickAction?:(app:string,key:string)=>void;
};
export type TaskStep={type:'complete';id:string}|{type:'schedule';id:string;dueOn:string};
/** Lọc Cần để ý theo mốc: tất cả, trễ, hôm nay, sắp tới. */
const FILTERS=[['all','Tất cả'],['late','Trễ'],['now','Hôm nay'],['soon','Sắp tới']] as const;
type AttentionFilter=typeof FILTERS[number][0];
const VN='Asia/Ho_Chi_Minh';
const timeLabel=(at:number)=>new Intl.DateTimeFormat('vi-VN',{timeZone:VN,hour:'2-digit',minute:'2-digit'}).format(at);
// Mỗi góc sống một biểu tượng và một cặp màu, theo khoá của góc (lib/quick-corners.ts).
const AREA_LOOK:Record<string,{icon:LucideIcon;colors:readonly [string,string]}>={
  day:{icon:CalendarDays,colors:['#6FA8FF','#7C6BFF']},
  money:{icon:WalletCards,colors:['#3FD9A4','#1FA6A0']},
  home:{icon:House,colors:['#B07BFF','#7C8BFF']},
  care:{icon:HeartPulse,colors:['#FF8A5B','#FF6F9C']},
  notes:{icon:NotebookPen,colors:['#C98BFF','#FF7AC6']},
  mood:{icon:Smile,colors:['#F2B275','#C9774A']},
  growth:{icon:GraduationCap,colors:['#FFC94D','#FF8A1F']},
  travel:{icon:MapPinned,colors:['#5AB8FF','#4F6BFF']},
  fixes:{icon:Wrench,colors:['#FF9F5A','#FF5F6D']},
  connect:{icon:Users,colors:['#4FE3B0','#5AB8FF']},
};
const lookFor=(key:string)=>AREA_LOOK[key]??{icon:Layers3,colors:['#8FA2C7','#6F7FA6'] as const};
/** Nhãn tình trạng của một góc (Mẫu 200.6) theo việc gấp nhất của góc; có biểu tượng để không chỉ dựa vào màu. */
type CornerState='late'|'now'|'soon'|'calm';
const STATE_LABEL:Record<CornerState,string>={late:'Việc trễ',now:'Hôm nay',soon:'Sắp tới',calm:'Yên ổn'};
const STATE_ICON:Record<CornerState,LucideIcon>={late:CircleAlert,now:Clock3,soon:CalendarClock,calm:CircleCheck};
/** Biểu tượng mốc ở ba ô số của Cần để ý. */
const FILTER_ICON:Record<AttentionFilter,LucideIcon>={all:Layers3,late:CircleAlert,now:Clock3,soon:CalendarClock};
/** Biểu tượng của các nút làm ngay quanh đồ vật, theo ứng dụng và tác vụ nhanh trong DESK_RING. */
const RING_ICON:Record<string,LucideIcon>={'calendar:new':BellPlus,'tasks:mine':ListTodo,'growth:cards':BookOpen,'growth:goals':Target,'people:new':UserPlus,'people:dates':CalendarHeart,
  'money:cash':ArrowLeftRight,'money:budget':PiggyBank,'meal:plan':CookingPot,'health:daily':HeartPulse,'notes:new':PenLine,'journal:new':BookOpen,'mood:feelings':SmilePlus,'mood:relax':Coffee,
  'homecare:clean':Sparkles,'homecare:essentials':Package,'transport:prepare':Backpack,'documents:vault':FolderOpen,'incident:search':Search,'incident:help':PhoneCall};
const VN_DAY=new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit'});
/** Ngày in trên phiếu, dạng 17/12. */
const dayMonth=(at:number)=>{const parts=VN_DAY.formatToParts(at),pick=(type:string)=>parts.find(part=>part.type===type)?.value??'';return `${pick('day')}/${pick('month')}`;};
/** Phiếu của góc không có việc để làm (Tâm trạng): ghé khi muốn, không nhắc phải ghi mỗi ngày. */
const SLIP_EMPTY:Record<string,string>={mood:'Góc này không có việc phải làm. Ghé khi bạn muốn.'};
/** Số việc in trên phiếu; việc còn lại xem trong Cả góc. */
const PEEK_ROWS=3;
/** Các góc có thẻ trong Tổng quan hôm nay và có dòng trong Tuỳ chỉnh bảng; tách cà phê Tâm trạng chỉ ở trên bàn. */
const AREA_KEYS=BOARD_CORNERS.map(corner=>corner.key);
/** Thời tiết cũ hơn mức này thì tự tải lại khi quay lại app. */
const WEATHER_FRESH_MS=30*60_000;
/** Nên làm tiếp: như một thẻ thông báo, mốc ở trên, tên việc, rồi nguồn. Việc thì có Xong và Để mai ngay tại đây; lời nhắc, checklist và mốc
 * của ứng dụng thì có nút Mở. Việc khác (nút chữ bên phải) đổi sang mục kế tiếp. */
function NextCard({item,icon,oldest,canSave,more,onOpen,onDone,onLater,onOther}:{item:AttentionItem;icon?:ReactNode;oldest:boolean;canSave:boolean;more:boolean;onOpen:()=>void;onDone:()=>void;onLater:()=>void;onOther:()=>void}) {
  const tone=item.days<0?'late':item.days>0?'soon':'now',Mark=item.days<0?CircleAlert:item.days>0?CalendarClock:Clock3;
  return <div className="qv-next" data-tone={tone}><p className="qv-next-kicker"><Compass size={15} aria-hidden="true"/>Nên làm tiếp</p>
    <button type="button" className="qv-next-row" onClick={onOpen}>{icon??<span className="qv-area-mark"><Layers3 size={18}/></span>}<span className="qv-next-text"><small data-tone={tone}><Mark size={13} strokeWidth={2.3} aria-hidden="true"/>{item.when}{oldest?', lâu nhất trong các việc trễ':''}</small><strong>{item.title}</strong>{item.sub&&<span>{item.sub}</span>}</span></button>
    <div className="qv-next-actions">{canSave?<><button type="button" className="is-primary" onClick={onDone}><Check size={17} strokeWidth={2.8} aria-hidden="true"/>Xong</button><button type="button" onClick={onLater}><CalendarArrowUp size={17} aria-hidden="true"/>Để mai</button></>:<button type="button" className="is-primary" onClick={onOpen}>Mở<ChevronRight size={16} aria-hidden="true"/></button>}{more&&<button type="button" className="qv-next-other" onClick={onOther}>Việc khác</button>}</div>
  </div>;
}
export function TodayView(props:Props) {
  const account=useAccount(),life=useLife(),music=useMusic(),owner=account.session.account?.id||'guest';
  const root=useRef<HTMLDivElement>(null),closeTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const [closing,setClosing]=useState(false),[groupPanel,setGroupPanel]=useState<{id?:string}|null>(null),[preferences,setPreferences]=useState(false),[savingPreference,setSavingPreference]=useState(false),[preferenceError,setPreferenceError]=useState('');
  const [checklists,setChecklists]=useState<ReturnType<typeof emptyChecklists>|null>(null),[checklistError,setChecklistError]=useState(false);
  const activity=useCommunityActivity(props.ready);
  const [refreshing,setRefreshing]=useState(false),[refreshMessage,setRefreshMessage]=useState(''),[checkedAt,setCheckedAt]=useState(props.now.getTime());
  const refreshLock=useRef(false),mounted=useRef(true),weatherRequest=useRef<AbortController|null>(null),weatherAt=useRef(0);
  const at=Math.max(checkedAt,props.now.getTime());
  // Đổi thành phố ở trang Tiện ích; Xem nhanh dùng chung lựa chọn đó.
  const [cityId]=useWeatherCity(life.values.clothing?.cityId),[weather,setWeather]=useState<Awaited<ReturnType<typeof loadWidgetWeather>>|null>(null),[weatherLoading,setWeatherLoading]=useState(false),[weatherError,setWeatherError]=useState('');
  // Tivi: vừa mở thì màn hình tối; tải lâu hơn khoảng một giây mới hiện sọc màu, để lần mở nhanh không nháy hình.
  // Đã hiện sọc màu một lần thì những lần tải lại sau (Thử lại) hiện sọc màu ngay.
  const [slowWeather,setSlowWeather]=useState(false),hasWeather=!!weather;
  useEffect(()=>{if(!weatherLoading||hasWeather||slowWeather)return;const timer=setTimeout(()=>setSlowWeather(true),1000);return()=>clearTimeout(timer);},[weatherLoading,hasWeather,slowWeather]);
  const readChecklists=useCallback(()=>{
    try{const value=JSON.parse(appStorage.getItem(CHECKLIST_KEY)||'null')||emptyChecklists();if(!validChecklistRecord(value))throw new Error();setChecklists(value);setChecklistError(false);return true;}catch{setChecklists(null);setChecklistError(true);return false;}
  },[]);
  useEffect(()=>{if(!props.ready)return;readChecklists();return subscribeAppStorage(key=>{if(key===CHECKLIST_KEY)readChecklists();});},[props.ready,owner,readChecklists]);
  const reloadWeather=useCallback(async()=>{
    weatherRequest.current?.abort();const controller=new AbortController();weatherRequest.current=controller;
    setWeatherLoading(true);setWeatherError('');
    try{const value=await loadWidgetWeather(cityId,{signal:controller.signal});if(controller.signal.aborted)return false;setWeather(value);weatherAt.current=Date.now();return true;
    }catch{if(!controller.signal.aborted)setWeatherError('Chưa cập nhật được thời tiết.');return false;
    }finally{if(!controller.signal.aborted)setWeatherLoading(false);}
  },[cityId]);
  useEffect(()=>{if(props.ready)void reloadWeather();return()=>weatherRequest.current?.abort();},[props.ready,reloadWeather]);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;weatherRequest.current?.abort();};},[]);
  // Tự cập nhật: quay lại app thì làm mới lặng lẽ (checklist, thời tiết nếu đã cũ); có mạng lại thì thử lại thời tiết.
  useEffect(()=>{
    if(!props.ready)return;
    const stale=()=>Date.now()-weatherAt.current>WEATHER_FRESH_MS;
    const back=()=>{if(document.visibilityState!=='visible')return;readChecklists();if(stale())void reloadWeather();setCheckedAt(Date.now());};
    const online=()=>{if(stale())void reloadWeather();setCheckedAt(Date.now());};
    document.addEventListener('visibilitychange',back);window.addEventListener('pageshow',back);window.addEventListener('online',online);
    return()=>{document.removeEventListener('visibilitychange',back);window.removeEventListener('pageshow',back);window.removeEventListener('online',online);};
  },[props.ready,readChecklists,reloadWeather]);
  // Dữ liệu đổi trong lúc đang mở (máy này, cửa sổ khác hoặc tài khoản): số liệu đã tự hiện mới, ghi lại giờ cập nhật.
  useQuickChanges(()=>setCheckedAt(Date.now()));
  const refreshAll=async()=>{
    if(refreshLock.current)return;refreshLock.current=true;setRefreshing(true);setRefreshMessage('');
    const localOK=readChecklists();setCheckedAt(Date.now());
    try{const [socialOK,weatherOK]=await Promise.all([!COMMUNITY_OPEN||activity.reload(),reloadWeather(),new Promise(resolve=>setTimeout(resolve,850))]);
      if(mounted.current){setCheckedAt(Date.now());setRefreshMessage(localOK&&socialOK&&weatherOK?'Đã làm mới nội dung.':'Một số nội dung chưa cập nhật được. Bạn có thể thử lại.');}
    }finally{refreshLock.current=false;if(mounted.current)setRefreshing(false);}
  };
  const overview=useMemo(()=>todayOverview({items:props.items,reminders:life.values.diary.reminders,checklists,now:at}),[props.items,life.values.diary.reminders,checklists,at]);
  const ready=props.ready&&life.ready;
  const sources=useQuickSources(overview.today);
  const summary=useMemo(()=>quickSummary(life.values,props.items,at,{...sources.extras,schedule:overview.schedule,checks:overview.running}),[life.values,props.items,at,sources.extras,overview.schedule,overview.running]);
  const stats:Record<string,QuickStat>={...summary.stats,...props.runtimeStats,
    profile:{value:account.isMember?'Đã đăng nhập':'Khách',label:'không gian của bạn',detail:account.isMember?account.session.account?.name||'Tài khoản của bạn':'Dùng ứng dụng không cần tài khoản'},
    explore:!COMMUNITY_OPEN?{value:'—',label:'bài đọc, video và podcast',detail:''}:{value:activity.fresh?String((activity.data?.friends?.new_posts||0)+(activity.data?.groups.reduce((n,g)=>n+g.new_posts,0)||0)):'—',label:activity.fresh?'bài mới trong vòng tròn':account.isMember?'chưa cập nhật bài mới':'chủ đề và chuyện cộng đồng',detail:'Bạn bè, nhóm và nội dung cộng đồng'},
  };
  const w=weather?.cityId===cityId?weather:null,weatherOld=!!w&&(w.status==='cached'||props.now.getTime()-w.observedAt>4*3600000);
  const city=WEATHER_CITIES[cityId as keyof typeof WEATHER_CITIES]?.name??'Cần Thơ';
  const social=activity.data,groups=social?.groups||[],friends=social?.friends;
  const groupNew=groups.reduce((sum,g)=>sum+g.new_posts,0);
  // Cần để ý: lời nhắc hôm nay, việc tới hạn, checklist đang dở và mọi mốc tới hạn từ các ứng dụng, cái gần nhất lên trước.
  const attention=useMemo(()=>quickAttention({today:overview.today,schedule:overview.schedule,tasks:overview.tasks as PersonalTask[],running:overview.running,alerts:summary.alerts,
    appName:id=>props.appCatalog.find(app=>app.id===id)?.name??''}),[overview,summary.alerts,props.appCatalog]);
  const [allAttention,setAllAttention]=useState(false),[filter,setFilter]=useState<AttentionFilter>('all'),[skip,setSkip]=useState(0);
  // Mẫu 100: lọc nhanh theo mốc, thẻ Nên làm tiếp (việc trễ lâu nhất, chạm Việc khác để đổi), rồi các dòng còn lại.
  const byFilter:Record<AttentionFilter,AttentionItem[]>={all:attention,late:attention.filter(item=>item.days<0),now:attention.filter(item=>item.days===0),soon:attention.filter(item=>item.days>0)};
  const listed=byFilter[filter],next=filter==='all'&&listed.length?listed[skip%listed.length]:null;
  const rest=next?listed.filter(item=>item.key!==next.key):listed,restLimit=next?2:ATTENTION_VISIBLE;
  const attentionShown=allAttention?rest:rest.slice(0,restLimit);
  const oldestLate=byFilter.late.length>1&&next!==null&&next.days<0&&next.days===Math.min(...byFilter.late.map(item=>item.days));
  const taskStep=(action:TaskStep,done:string)=>{if(!props.onTaskAction)return;const saved=props.onTaskAction(action);setRefreshMessage(saved?done:'Chưa lưu được thay đổi. Bạn có thể thử lại.');if(saved)setSkip(0);};
  // Mẫu 4 "Bảng widget": mỗi dòng có biểu tượng ứng dụng, tên việc, nguồn và mốc; màu trạng thái chỉ nằm ở biểu tượng nhỏ cạnh mốc.
  const attentionRow=(item:AttentionItem,inCorner=false)=>{
    const Mark=item.days<0?CircleAlert:item.days>0?CalendarClock:Clock3,icon=props.appCatalog.find(app=>app.id===item.app)?.icon;
    return <button type="button" className="qv-attn-row" onClick={()=>inCorner?pick(()=>openAttention(item)):finish(()=>openAttention(item))}>{icon??<span className="qv-area-mark"><Layers3 size={18}/></span>}<span className="qv-attn-text"><strong>{item.title}</strong><small>{item.sub}</small></span><span className="qv-attn-when" data-tone={item.days<0?'late':item.days>0?'soon':'now'}><Mark size={14} strokeWidth={2.3} aria-hidden="true"/>{item.when}</span><ChevronRight className="qv-attn-go" size={16} aria-hidden="true"/></button>;
  };
  // Một dòng trên tờ phiếu: tên việc và nguồn bên trái, mốc bên phải; chạm để mở đúng việc đó.
  const slipRow=(item:AttentionItem)=>{
    const Mark=item.days<0?CircleAlert:item.days>0?CalendarClock:Clock3;
    return <button type="button" className="qv-slip-row" onClick={()=>finish(()=>openAttention(item))}><span><b>{item.title}</b><small>{item.sub}</small></span><em data-tone={item.days<0?'late':item.days>0?'soon':'now'}><Mark size={14} strokeWidth={2.3} aria-hidden="true"/>{item.when}</em></button>;
  };
  const openAttention=(item:AttentionItem)=>item.kind==='reminder'?props.onReminder(item.ref):item.kind==='task'?props.onTask(item.ref):item.kind==='checklist'?props.onChecklist(item.ref):props.onOpen(item.app,item.view);
  const finish=(action:()=>void)=>{
    if(closeTimer.current!==null)return;
    setClosing(true);
    const reduced=document.documentElement.dataset.reduceMotion==='true'||window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    closeTimer.current=setTimeout(()=>{closeTimer.current=null;action();},reduced?0:220);
  };
  // Mở một góc trên mặt bàn: hộp thoại liệt kê việc cần để ý của góc và từng ứng dụng. Chọn một mục thì đóng hộp thoại rồi mới mở.
  const [corner,setCorner]=useState<string|null>(null);
  const pick=(action:()=>void)=>{setCorner(null);finish(action);};
  // Ngăn của đồ vật trên bàn (Mẫu 62.2) đang mở; nút quay lại và phím Esc đóng ngăn trước, rồi mới đóng Xem nhanh.
  const [peek,setPeek]=useState<string|null>(null),peekRef=useRef<string|null>(null);
  useEffect(()=>{peekRef.current=peek;},[peek]);
  const closePeek=()=>{const key=peekRef.current;setPeek(null);if(key)document.querySelector<HTMLElement>(`.qv-desk-spot[data-key="${key}"]`)?.focus({preventScroll:true});};
  useSystemBack(root,()=>{if(peekRef.current){closePeek();return;}finish(props.onClose);});
  useEffect(()=>()=>{if(closeTimer.current!==null)clearTimeout(closeTimer.current);},[]);
  useEffect(()=>{
    const section=root.current;if(!section)return;
    const previous=document.activeElement as HTMLElement|null;
    const siblings=Array.from(section.parentElement?.children||[]).filter((element):element is HTMLElement=>element instanceof HTMLElement&&element!==section&&!element.contains(section));
    const inert=siblings.map(element=>element.inert);
    siblings.forEach(element=>{element.inert=true;});
    section.focus();
    const key=(event:KeyboardEvent)=>{
      if(document.querySelector('.life-editor-backdrop,.pn-backdrop'))return;
      if(event.key==='Escape'){event.preventDefault();if(peekRef.current){closePeek();return;}finish(props.onClose);}
      if(event.key==='Tab'){
        const items=Array.from(section.querySelectorAll<HTMLElement>('button:not([disabled]),select,input,a[href],[tabindex="0"]')).filter(element=>element.getClientRects().length>0);
        const first=items[0],last=items.at(-1),current=document.activeElement;
        if(!first){event.preventDefault();return;}
        if(event.shiftKey&&(current===first||current===section)){event.preventDefault();last?.focus();}
        else if(!event.shiftKey&&(current===last||current===section)){event.preventDefault();first.focus();}
      }
    };
    document.addEventListener('keydown',key);
    return()=>{document.removeEventListener('keydown',key);siblings.forEach((element,index)=>{element.inert=inert[index];});if(previous?.isConnected)previous.focus();};
  },[]);
  // Chạm ra ngoài phiếu và vòng thao tác (trừ đồ vật khác trên bàn) thì cất phiếu; mở thì đưa phiếu vào tầm nhìn và chuyển tiêu điểm tới nút đầu tiên quanh đồ vật.
  useEffect(()=>{
    if(!peek)return;
    const slip=document.getElementById('qv-peek'),first=document.querySelector<HTMLElement>('.qv-ring-btn')??slip,reduce=document.documentElement.dataset.reduceMotion==='true'||(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches);
    first?.focus({preventScroll:true});slip?.scrollIntoView({block:'nearest',behavior:reduce?'auto':'smooth'});
    const down=(event:PointerEvent)=>{if((event.target as Element|null)?.closest?.('#qv-peek,.qv-desk-spot,.qv-ring'))return;setPeek(null);};
    document.addEventListener('pointerdown',down,true);
    return()=>document.removeEventListener('pointerdown',down,true);
  },[peek]);
  const updatePreference=async(enabled:boolean)=>{
    if(savingPreference)return;setSavingPreference(true);setPreferenceError('');
    try{await communityRequest('/activity/preferences',account.session.account?.id||'',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({enabled})});communityActivityChanged();activity.refresh();}catch(e){setPreferenceError((e as Error).message);}finally{setSavingPreference(false);}
  };
  const row=(app:Props['appCatalog'][number])=>{
    const stat=stats[app.id];
    return <li key={app.id}><button type="button" className={stat?.active?'is-active':undefined} onClick={()=>pick(()=>props.onOpen(app.id,stat?.view))}>
      {app.icon}<span className="qv-area-text"><strong>{app.name}</strong><small>{!ready?'Đang mở dữ liệu':stat?statLine(stat):app.subtitle}</small>{ready&&stat?.detail&&<small className="qv-area-detail">{stat.detail}</small>}</span><ChevronRight size={16} aria-hidden="true"/>
    </button></li>;
  };
  // Bạn bè, nhóm và cộng đồng nằm trong góc Khám phá & kết nối thay vì chiếm gần một màn.
  const socialRows=!COMMUNITY_OPEN?<li><div className="qv-area-soon"><span className="qv-area-mark"><LockKeyhole size={18}/></span><span className="qv-area-text"><strong>Góc cộng đồng, bạn bè và nhóm</strong><small>{LOCKED_LABEL}</small></span></div></li>:<>
    {account.isMember?<>
      <li><button type="button" onClick={()=>pick(()=>props.onExplore({filter:'friends',connect:!friends?.total}))}><span className="qv-area-mark"><Users size={18}/></span><span className="qv-area-text"><strong>Bạn bè</strong><small>{activity.fresh?`${friends?.active||0} đang hoạt động · ${friends?.new_posts||0} bài mới`:'Chưa cập nhật hoạt động'}</small></span><ChevronRight size={16} aria-hidden="true"/></button></li>
      <li><button type="button" onClick={()=>{setCorner(null);setGroupPanel({});}}><span className="qv-area-mark"><Layers3 size={18}/></span><span className="qv-area-text"><strong>Nhóm của bạn</strong><small>{activity.fresh?`${groups.length} nhóm · ${groupNew} bài mới`:groups.length?groups.length+' nhóm':'Tạo hoặc tham gia nhóm'}</small></span><ChevronRight size={16} aria-hidden="true"/></button></li>
      {!!friends?.pending&&activity.fresh&&<li><button type="button" className="is-active" onClick={()=>pick(()=>props.onExplore({connect:true,filter:'friends'}))}><span className="qv-area-mark"><Users size={18}/></span><span className="qv-area-text"><strong>{friends.pending} lời mời kết nối</strong><small>Đang chờ bạn xem</small></span><ChevronRight size={16} aria-hidden="true"/></button></li>}
    </>:<li><button type="button" onClick={()=>pick(()=>props.onExplore({filter:'friends',connect:true}))}><span className="qv-area-mark"><Users size={18}/></span><span className="qv-area-text"><strong>Bạn bè và nhóm</strong><small>Đăng nhập để thấy bạn bè, nhóm và bài mới</small></span><ChevronRight size={16} aria-hidden="true"/></button></li>}
    <li><button type="button" onClick={()=>pick(()=>props.onExplore({filter:'community'}))}><span className="qv-area-mark"><Radio size={18}/></span><span className="qv-area-text"><strong>Chuyện nhỏ quanh bạn</strong><small>{activity.fresh?`${social?.community.new_posts||0} bài cộng đồng mới hôm nay`:'Ghé cộng đồng'}</small></span><ChevronRight size={16} aria-hidden="true"/></button></li>
    {account.isMember&&social?.profile&&<li><button type="button" onClick={()=>{setCorner(null);setPreferences(true);}}><span className="qv-area-mark"><Settings2 size={18}/></span><span className="qv-area-text"><strong>Trạng thái hoạt động</strong><small>{social.profile.show_activity?'Bạn bè và nhóm thấy bạn đang hoạt động':'Đang ẩn với bạn bè và nhóm'}</small></span><ChevronRight size={16} aria-hidden="true"/></button></li>}
    {activity.error&&<li className="qv-area-note" role="status"><span>Chưa cập nhật được hoạt động.</span><button type="button" onClick={activity.refresh}>Thử lại</button></li>}
  </>;
  const apps=new Map(props.appCatalog.map(app=>[app.id,app]));
  // Các góc sống theo cách bạn ghim, ẩn và sắp xếp (lưu trên máy; lên tài khoản khi bạn chọn).
  const layoutSpace=useLifeSpace(QUICK_LAYOUT_SPACE),layout=useMemo(()=>readQuickLayout(layoutSpace.items),[layoutSpace.items]);
  const [customizing,setCustomizing]=useState(false),[layoutError,setLayoutError]=useState('');
  const saveLayout=(next:QuickLayout)=>{const result=layoutSpace.apply([quickLayoutChange(next)]);setLayoutError(result.ok?'':result.reason);};
  const arranged=arrangeAreas(layout,AREA_KEYS),hiddenCount=arranged.filter(area=>area.hidden).length;
  const groupByKey=new Map(QUICK_CORNERS.map(corner=>[corner.key,corner]));
  // Mặt bàn: mỗi góc là một đồ vật. Số đỏ là số mục cần để ý của góc; món có việc quá hạn hoặc trong hôm nay hơi phát sáng.
  const cornerItems=(key:string)=>{const ids=(groupByKey.get(key)?.ids??[]) as readonly string[];return attention.filter(item=>ids.includes(item.app));};
  const cornerState=(key:string):CornerState=>{const items=cornerItems(key);return items.some(item=>item.days<0)?'late':items.some(item=>item.days===0)?'now':items.length?'soon':'calm';};
  const toArea=(key:string,pinned:boolean):DeskArea=>{
    const group=groupByKey.get(key)!,items=cornerItems(key);
    return {key,title:group.title,pinned,count:items.length,hot:items.some(item=>item.days<=0),line:!ready?'Đang mở dữ liệu':areaLine(group.ids as readonly string[],stats,group.note)};
  };
  // Thẻ của Tổng quan hôm nay: các góc đang hiện, theo cách ghim và sắp xếp. Mặt bàn bày thêm tách cà phê Tâm trạng, luôn ở trên bàn.
  const areas:DeskArea[]=arranged.filter(area=>!area.hidden).map(({key,pinned})=>toArea(key,pinned));
  const deskAreas:DeskArea[]=[...areas,...DESK_ONLY_CORNERS.map(corner=>toArea(corner.key,false))];
  const open=corner?groupByKey.get(corner):undefined,openIds=(open?.ids??[]) as readonly string[];
  const peekArea=peek?deskAreas.find(area=>area.key===peek):undefined,peekItems=peekArea?cornerItems(peekArea.key):[];
  const ringPlan=peekArea?DESK_RING[peekArea.key]:undefined,peekMain=((isPlayEdition()&&ringPlan?.play)||ringPlan?.main)?.map(id=>apps.get(id)).find(app=>!!app);
  // Vòng thao tác (Mẫu 62.2.11): mở ứng dụng chính, các việc làm ngay có trong máy, Cả góc.
  const ringButtons:DeskRingButton[]=peekArea&&ringPlan?[
    ...(peekMain?[{key:'main',label:`Mở ${peekMain.name.replace(/ /g,'\u00a0')}`,main:true,icon:(()=>{const Icon=lookFor(peekArea.key).icon;return <Icon size={21} strokeWidth={2.3}/>;})(),onClick:()=>finish(()=>props.onOpen(peekMain.id))}]:[]),
    ...ringPlan.quick.filter(quick=>props.onQuickAction&&apps.has(quick.app)&&findAppQuickAction(quick.app,quick.key)).map(quick=>{const Icon=RING_ICON[`${quick.app}:${quick.key}`]??Sparkles;
      return {key:`${quick.app}:${quick.key}`,label:quick.label,icon:<Icon size={21} strokeWidth={2.3}/>,onClick:()=>finish(()=>props.onQuickAction?.(quick.app,quick.key))};}),
    {key:'all',label:'Cả góc',popup:true,icon:<LayoutGrid size={21} strokeWidth={2.3}/>,onClick:()=>{setPeek(null);setCorner(peekArea.key);}},
  ]:[];
  // Dòng tóm tắt cuối phiếu: còn việc trễ thì ghi việc trễ lâu nhất, không thì ghi mốc gần nhất.
  const lateDays=Math.min(0,...peekItems.map(item=>item.days)),nearest=[...peekItems].sort((a,b)=>a.days-b.days)[0];
  const peekSum:readonly [string,string]|undefined=!nearest?undefined:lateDays<0?['Việc trễ lâu nhất',`${-lateDays} ngày`]:['Mốc gần nhất',nearest.when];
  const dayOfMonth=new Intl.DateTimeFormat('vi-VN',{timeZone:VN,day:'numeric'}).format(new Date(at));
  const sync=account.isMember?account.status==='saved'?'Đã đồng bộ':account.status==='saving'||account.status==='pending'?'Đang đồng bộ':account.status==='conflict'?'Cần chọn bản dữ liệu':'Kiểm tra kết nối':'Chế độ khách';
  // Bức tường (bản thử Mẫu 100.4.72.19): đồng hồ chỉ giờ máy, chữ dưới là đồng bộ và giờ cập nhật; tivi theo tình trạng bản tin; tờ lịch.
  const [clockHour=0,clockMinute=0]=clockText(props.now.getTime()).split(':').map(Number);
  const tvState:TvState=w?(weatherOld?'old':'live'):weatherError?'off':weatherLoading&&slowWeather?'bars':'warm';
  const bulletin:TvBulletin|null=w?{city,temp:Math.round(w.temperature),code:w.code,isDay:w.isDay,max:Math.round(w.max),min:Math.round(w.min),name:weatherName(w.code),time:timeLabel(w.observedAt)}:null;
  const today=localDay(new Date(at)),monthNumber=String(Number(today.slice(5,7)));
  const weekdayText=new Intl.DateTimeFormat('vi-VN',{timeZone:VN,weekday:'long'}).format(new Date(at)),weekday=weekdayText.charAt(0).toLocaleUpperCase('vi')+weekdayText.slice(1);
  // Chữ dưới đồng hồ: đang làm mới thì "Đang cập nhật"; chế độ khách thì "Đồng bộ lúc …" (hai dòng "Đồng bộ" và "lúc 08:05" cho vừa cột).
  const clockTop=refreshing?'Đang cập nhật':account.isMember?sync:'Đồng bộ',clockBottom=refreshing?'':(account.isMember?'':'lúc ')+timeLabel(checkedAt);
  const clockLabel=`${account.isMember?sync:'Chế độ khách'}. ${refreshing?'Đang cập nhật':'Đồng bộ lúc '+timeLabel(checkedAt)}. ${account.isMember?'Mở Tài khoản để xem đồng bộ':'Đăng nhập để lưu vào tài khoản'}`;
  // Bảng Tuỳ chỉnh bức tường: kiểu tường và đồ treo trên tường, lưu cùng sổ với cách sắp xếp Các góc sống.
  const wallLook=useMemo(()=>readQuickWall(layoutSpace.items),[layoutSpace.items]);
  // Mẫu 9: nút Ghi nhanh mở Ghi chú ý tưởng; số trên nút là số ghi chú ý tưởng đã lưu (như thẻ Ý tưởng ở Tiện ích). Biểu tượng trên thẻ là
  // Bộ nhanh, trừ Sự Cố (đã có dòng Mở Sự Cố ngay dưới thẻ); khi bức tường có Kệ treo Bộ nhanh thì ứng dụng đã nằm trên kệ.
  const ideasSaved=props.items.filter(item=>item.kind==='idea'&&!item.deletedAt&&!item.archivedAt&&!item.promoted).length,footApps=wallLook.top==='shelf'?[]:props.quickApps.filter(app=>app.id!=='incident');
  const [wallEditing,setWallEditing]=useState(false),[wallError,setWallError]=useState('');
  const saveWall=(next:QuickWallLook)=>{const result=layoutSpace.apply([quickWallChange(next)]);setWallError(result.ok?'':result.reason);};
  const tetOn=tetShown(wallLook,today);
  const showAttention=()=>{setFilter('all');setAllAttention(false);const reduce=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;document.getElementById('qv-attention-title')?.scrollIntoView({block:'start',behavior:reduce?'auto':'smooth'});};
  const timed=attention.filter(item=>item.days===0&&/^\d{2}:\d{2}$/.test(item.when)).map(item=>({title:item.title,time:item.when}));
  const tetCount=tetCountdown(today);
  // Kênh thông tin của tivi: Giá xăng, Giờ nên đi ngủ, Việc trước Tết, Ngày đặc biệt và các kênh người quản trị đã đưa lên tivi; chạy sau Bản tin thời tiết và Đếm ngày Tết.
  const tvChannels=useTvChannels({today,hour:clockHour,minute:clockMinute,weather:w,rhythm:dayRhythm(life.values.diary.rhythm).settings,open:(id,view)=>finish(()=>props.onOpen(id,view)),utilities:()=>finish(props.onUtilities)});
  const wallData:WallData={
    hour:clockHour,minute:clockMinute,
    sync:{top:clockTop,bottom:clockBottom,label:clockLabel,onOpen:()=>{finish(()=>{props.onClose();void account.navigate(account.isMember?'account':'login');});}},
    weather:{state:tvState,bulletin,hint:w?dryingHint(w):null,onOpen:()=>finish(props.onUtilities),onRetry:()=>{setSlowWeather(true);void reloadWeather();},onLaundry:()=>finish(()=>props.onOpen('laundry'))},
    date:{month:'Tháng '+monthNumber,day:dayOfMonth,monthNumber,weekday,lunar:lunarShort(today),canChi:dayCanChi(today),tet:tetDayName(today),onOpen:()=>finish(()=>props.onOpen('calendar'))},
    newYear:tetCount?{...tetCount,onOpen:()=>finish(()=>props.onOpen('calendar'))}:null,
    channels:tvChannels,
    counts:{late:byFilter.late.length,now:byFilter.now.length,soon:byFilter.soon.length,onOpen:showAttention},
    radio:{script:radioScript({date:`${weekday.toLocaleLowerCase('vi')}, ngày ${dayOfMonth} tháng ${monthNumber}`,weather:bulletin,late:byFilter.late.length,now:byFilter.now.length,soon:byFilter.soon.length,next:attention[0]?{title:attention[0].title,when:attention[0].when}:null,timed}),onNote:setRefreshMessage},
    shelf:{apps:props.quickApps,onOpen:id=>finish(()=>props.onOpen(id)),onAll:()=>finish(props.onLibrary)},
    chalk:{...chalkMenu({...life.values.pantry,meals:mergeMeals(life.values.pantry.meals,sources.extras.books?.kitchen)},today),onOpen:()=>finish(()=>props.onOpen('meal'))},
  };
  return <div ref={root} tabIndex={-1} className="system-overlay today-hub-overlay quick-view-overlay" data-closing={closing||undefined} role="dialog" aria-modal="true" aria-labelledby="today-hub-title" onPointerDown={event=>event.stopPropagation()} onPointerUp={event=>event.stopPropagation()}>
    <header className="tv-header qv-header"><span className="qv-emblem" aria-hidden="true"><Zap size={21} strokeWidth={2}/></span><h2 id="today-hub-title">Xem nhanh</h2><button className={'tv-icon qv-refresh'+(refreshing?' is-refreshing':'')} aria-label="Làm mới nội dung Xem nhanh" aria-busy={refreshing} disabled={refreshing||!props.ready} onClick={()=>void refreshAll()}><RefreshCw size={20}/></button><button className="tv-icon tv-notification" aria-label={'Thông báo, '+props.unread+' chưa xem'} onClick={()=>finish(props.onNotifications)}><Bell size={20}/>{props.unread>0&&<b>{props.unread>99?'99+':props.unread}</b>}</button><button className="tv-icon qv-close" aria-label="Đóng Xem nhanh" onClick={()=>finish(props.onClose)}><X size={20}/></button></header>
    <div className="tv-scroll qv-scroll">
      <section className="qv-room" data-wall={wallLook.style} data-peek={peekArea?'':undefined} aria-label="Hôm nay">
        <QuickWall look={wallLook} tet={tetOn} data={wallData} onCustomize={()=>setWallEditing(true)}/>
        <div className="qv-sill" aria-hidden="true"/>
        <QuickDesk areas={deskAreas} day={dayOfMonth} today={today} ready={ready} play={isPlayEdition()} open={peek} ring={peekArea?{label:`Thao tác cho góc ${peekArea.title}`,buttons:ringButtons}:undefined} onOpen={key=>setPeek(current=>current===key?null:key)}/>
      </section>
      {peekArea&&<DeskSlip key={peekArea.key} title={peekArea.title} printed={`${dayMonth(at)}, ${timeLabel(at)}`} onClose={closePeek}
        note={`${deskObject(peekArea.key,isPlayEdition())??peekArea.title} trên bàn, ${peekArea.line.charAt(0).toLocaleLowerCase('vi')+peekArea.line.slice(1)}`}
        more={Math.max(0,peekItems.length-PEEK_ROWS)} sum={peekSum}>
        {peekItems.length?<ul className="qv-slip-list">{peekItems.slice(0,PEEK_ROWS).map(item=><li key={item.key}>{slipRow(item)}</li>)}</ul>
          :<p className="qv-slip-empty"><CircleCheck size={18} strokeWidth={2.4} aria-hidden="true"/>{SLIP_EMPTY[peekArea.key]??'Góc này chưa có việc cần để ý.'}</p>}
      </DeskSlip>}
      <p className="qv-refresh-message" role="status" aria-live="polite">{refreshMessage}</p>
      <section className="qv-section qv-attention" aria-labelledby="qv-attention-title">
        <div className="qv-attn-head"><h3 id="qv-attention-title">Cần để ý</h3><button type="button" className="qv-attn-today" onClick={()=>finish(()=>props.onOpen('today'))}>Mở Hôm nay<ChevronRight size={16} aria-hidden="true"/></button></div>
        {attention.length>0&&<div className="qv-filters" role="group" aria-label="Lọc việc cần để ý theo mốc">{FILTERS.map(([key,label])=>{const Mark=FILTER_ICON[key];return <button key={key} type="button" data-tone={key} aria-pressed={filter===key} aria-label={`${label}, ${byFilter[key].length} mục`} onClick={()=>{setFilter(key);setAllAttention(false);}}><b>{byFilter[key].length}</b><span>{label}</span><Mark size={15} strokeWidth={2.3} aria-hidden="true"/></button>;})}</div>}
        {next&&<NextCard item={next} icon={props.appCatalog.find(app=>app.id===next.app)?.icon} oldest={oldestLate} canSave={next.kind==='task'&&!!props.onTaskAction} more={listed.length>1}
          onOpen={()=>finish(()=>openAttention(next))} onOther={()=>setSkip(value=>value+1)}
          onDone={()=>taskStep({type:'complete',id:next.ref},`Đã đánh dấu xong: ${next.title}.`)} onLater={()=>taskStep({type:'schedule',id:next.ref,dueOn:shiftDay(today,1)},`Đã dời sang ngày mai: ${next.title}.`)}/>}
        {attentionShown.length>0&&<ul className="qv-attn-list">{attentionShown.map(item=><li key={item.key}>{attentionRow(item)}</li>)}</ul>}
        {ready&&attention.length>0&&!listed.length&&<p className="qv-filter-empty">Không có mục nào trong nhóm này.</p>}
        {ready&&!attention.length&&<p className="qv-clear qv-clear-done"><CircleCheck size={20} strokeWidth={2.3} aria-hidden="true"/><strong>Chưa có việc cần để ý</strong><span>Đồ vật trên bàn vẫn cập nhật theo dữ liệu của bạn.</span></p>}
        {checklistError&&<p className="tv-helper">Chưa đọc được tiến độ Checklist. Mở Checklist để kiểm tra.</p>}
        {rest.length>restLimit&&<button type="button" className="qv-attention-more" aria-expanded={allAttention} onClick={()=>setAllAttention(value=>!value)}>{allAttention?'Thu gọn':'Xem cả '+listed.length+' mục'}{allAttention?<ChevronUp size={16} aria-hidden="true"/>:<ChevronDown size={16} aria-hidden="true"/>}</button>}
      </section>
      {(props.liveActivities.length>0||music.playing||life.values.pantry.os?.timer.running)&&<section className="qv-section" aria-labelledby="qv-live-title"><div className="qv-section-head"><h3 id="qv-live-title">Đang diễn ra</h3><Radio size={19} aria-hidden="true"/></div><div className="qv-live-list">{props.liveActivities.map(item=><button key={item.id} onClick={()=>finish(()=>props.onOpen(item.app))}>{item.icon}<span><strong>{item.title}</strong><small>{item.detail}</small></span><b>{item.time}</b></button>)}{music.playing&&music.current&&<button onClick={()=>finish(props.onUtilities)}><span className="qv-live-music"><Music2 size={23}/></span><span><strong>{music.current.title}</strong><small>Đang phát nhạc · {music.current.artist}</small></span><b>Đang phát</b></button>}{life.values.pantry.os?.timer.running&&<button onClick={()=>finish(()=>props.onOpen('meal'))}><span className="qv-live-music"><UtensilsCrossed size={22}/></span><span><strong>{life.values.pantry.os.timer.end>at?'Hẹn giờ trong bếp':'Hẹn giờ đã kết thúc'}</strong><small>{life.values.pantry.os.timer.end>at?'Đang chạy từ Ăn uống':'Đã tới mốc hẹn trong Ăn uống'}</small></span><b>{Math.max(0,Math.ceil((life.values.pantry.os.timer.end-at)/1000/60))} phút</b></button>}</div></section>}
      <section className="qv-section qv-corners" aria-labelledby="qv-corners-title">
        <div className="qv-corners-head"><h3 id="qv-corners-title">Tổng quan hôm nay</h3><button type="button" aria-haspopup="dialog" onClick={()=>setCustomizing(true)}><SlidersHorizontal size={16} aria-hidden="true"/>Tuỳ chỉnh</button></div>
        {areas.length>0?<ul className="qv-tiles">{areas.map(area=>{const look=lookFor(area.key),Icon=look.icon,state=cornerState(area.key),State=STATE_ICON[state];return <li key={area.key}><button type="button" aria-label={`${area.title}${ready&&area.count?`, ${area.count} mục cần để ý`:''}. ${area.line}${ready?`. ${STATE_LABEL[state]}`:''}`} onClick={()=>setCorner(area.key)}>
          <span className="qv-tile-name" style={{'--qv-c':look.colors[1]} as CSSProperties}><Icon size={16} strokeWidth={2.3} aria-hidden="true"/><b>{deskName(area.key)??area.title}</b>{area.pinned&&<Pin size={14} strokeWidth={2.4} aria-hidden="true"/>}</span>
          <strong>{ready?(area.count>99?'99+':area.count):'–'}</strong><small>{area.line}</small>{ready&&<span className="qv-tile-state" data-state={state}><State size={13} strokeWidth={2.4} aria-hidden="true"/>{STATE_LABEL[state]}</span>}</button></li>;})}</ul>:<p className="qv-clear"><strong>Bạn đang ẩn mọi góc sống</strong><span>Chạm Tuỳ chỉnh để chọn lại góc muốn xem.</span></p>}
        {hiddenCount>0&&areas.length>0&&<p className="qv-areas-note">Đang ẩn {hiddenCount} góc. Chạm Tuỳ chỉnh để hiện lại.</p>}
        {layoutError&&<p className="qv-areas-note" role="alert">{layoutError}</p>}
      </section>
      {/* Bộ nhanh theo Mẫu 9 "Bảng số liệu": một thẻ ở cuối trang, nút Ghi nhanh màu vàng (kèm số ghi chú đang giữ) và biểu tượng các ứng dụng
          trong Bộ nhanh; dưới thẻ là dòng mở Sự Cố. Khi bức tường có Kệ treo Bộ nhanh thì ứng dụng đã nằm trên kệ, thẻ chỉ còn nút Ghi nhanh. */}
      <section className="qv-quick" aria-label="Bộ nhanh">
        <div className="qv-foot" data-count={footApps.length}><button type="button" className="qv-foot-note" aria-label={ideasSaved?`Ghi nhanh, ${ideasSaved} ghi chú ý tưởng đã lưu`:'Ghi nhanh'} onClick={props.onCapture}><Plus size={19} strokeWidth={2.6} aria-hidden="true"/>Ghi nhanh{ideasSaved>0&&<small>{ideasSaved}</small>}</button>{footApps.map(app=><button key={app.id} type="button" className="qv-foot-app" aria-label={app.name} onClick={()=>finish(()=>props.onOpen(app.id))}>{app.icon}</button>)}</div>
        <p className="qv-sos"><ShieldAlert size={17} aria-hidden="true"/>Có sự cố cần xử lý?<button type="button" onClick={()=>finish(()=>props.onOpen('incident'))}>Mở Sự Cố</button></p>
      </section>
    </div>
    {open&&<LifeDialog title={open.title} onClose={()=>setCorner(null)} scrollBody className="qv-corner-dialog">
      <p className="life-caption">{!ready?'Đang mở dữ liệu':areaLine(openIds,stats,open.note)}</p>
      {ready&&cornerItems(open.key).length>0&&<><h4 className="qv-corner-sub">Cần để ý</h4><ul className="qv-attn-list qv-attn-card">{cornerItems(open.key).map(item=><li key={item.key}>{attentionRow(item,true)}</li>)}</ul></>}
      <h4 className="qv-corner-sub">Ứng dụng trong góc này</h4>
      <ul className="qv-area-list">{openIds.flatMap(id=>apps.has(id)?[row(apps.get(id)!)]:[])}{openIds.includes('explore')&&socialRows}</ul>
    </LifeDialog>}
    {wallEditing&&<QuickWallCustomize look={wallLook} today={today} page={root} space={layoutSpace} error={wallError} onChange={saveWall} onClose={()=>setWallEditing(false)}
      preview={<div className="qv-room" data-wall={wallLook.style}><QuickWall look={wallLook} tet={tetOn} data={wallData}/><div className="qv-sill"/></div>}/>}
    {customizing&&<QuickViewCustomize areas={AREA_KEYS.map(key=>({key,title:groupByKey.get(key)!.title,...lookFor(key)}))} layout={layout} space={layoutSpace} onChange={saveLayout} onClose={()=>setCustomizing(false)}/>}
    {COMMUNITY_OPEN&&groupPanel&&<CommunityGroups initialGroupId={groupPanel.id} onClose={()=>setGroupPanel(null)} onChange={activity.refresh}/>}
    {preferences&&<ExplorePanel title="Trạng thái hoạt động" art="/assets/mood-friends.webp" onClose={()=>setPreferences(false)} footer={<button type="button" className="ex-primary" onClick={()=>setPreferences(false)}>Xong</button>}><p className="ex-lead">Bạn bè đã kết nối và các nhóm bạn tham gia có thể thấy bạn đang hoạt động khi đang sử dụng ứng dụng.</p><label className="tv-presence-setting"><span>Hiển thị trạng thái hoạt động</span><input type="checkbox" role="switch" disabled={savingPreference} checked={!!social?.profile?.show_activity} onChange={event=>void updatePreference(event.target.checked)}/></label><p className="ex-caption">Có thể ẩn trạng thái của bạn bất cứ lúc nào.</p>{preferenceError&&<p className="ex-notice ex-error" role="alert">{preferenceError}</p>}</ExplorePanel>}
  </div>;
}
