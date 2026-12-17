'use client';
import {useSystemBack} from './use-system-back';
import {useCallback,useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {Bell,CalendarDays,Check,ChevronLeft,Clock3,CloudSun,FileText,Layers3,ListChecks,ListTodo,MapPin,Plus,RefreshCw,Settings2,ShieldAlert,Users,Grid2X2,Radio,Music2,Zap,CloudCheck,CloudOff,UtensilsCrossed,WalletCards} from 'lucide-react';
import {useAccount} from './account-provider';
import {UserAvatar} from './user-avatar';
import {useLife} from './life-workspace';
import {LifeDialog} from './life-dialog';
import {CommunityGroups} from './community-groups';
import {useCommunityActivity} from './community-activity';
import type {ExploreLaunch} from './home-explore';
import type {PersonalTask} from '../lib/task-board';
import {appStorage,subscribeAppStorage} from '../lib/app-storage';
import {CHECKLIST_KEY,emptyChecklists,validChecklistRecord} from '../lib/checklists.mjs';
import {todayOverview} from '../lib/today-view.mjs';
import {quickSummary,type QuickStat} from '../lib/quick-summary';
import {useQuickSources} from './quick-view-sources';
import {useWeatherCity} from './weather-city';
import {useMusic} from './music-provider';
import {communityRequest} from '../lib/community-request.mjs';
import {communityActivityChanged} from '../lib/community-activity.mjs';
import {postAge} from '../lib/explore-feed.mjs';
import {RECIPES,type Recipe} from '../content/meal-catalog';
import {filterRecipes} from '../lib/meal-os.mjs';
import {weatherName,widgetMealPeriod,widgetMealRecipes} from '../lib/home-widgets.mjs';
import {loadWidgetWeather,WEATHER_CITIES} from '../lib/widget-weather.mjs';

type Props={
  ready:boolean;now:Date;items:PersonalTask[];unread:number;quickApps:{id:string;name:string;icon:ReactNode}[];
  onClose:()=>void;onNotifications:()=>void;onCapture:()=>void;onUtilities:()=>void;onLibrary:()=>void;
  appCatalog:{id:string;name:string;subtitle:string;icon:ReactNode}[];liveActivities:{id:string;title:string;detail:string;time:string;app:string;icon:ReactNode}[];runtimeStats:Record<string,QuickStat>;
  onOpen:(id:string,view?:string)=>void;onTask:(id:string)=>void;onReminder:(id:string)=>void;onChecklist:(id?:string)=>void;onExplore:(launch?:Omit<ExploreLaunch,'nonce'>)=>void;onCoach:(text?:string)=>void;
};
const VN='Asia/Ho_Chi_Minh';
const timeLabel=(at:number)=>new Intl.DateTimeFormat('vi-VN',{timeZone:VN,hour:'2-digit',minute:'2-digit'}).format(at);
const shortDate=(at:number)=>new Intl.DateTimeFormat('vi-VN',{timeZone:VN,day:'2-digit',month:'2-digit'}).format(at);
export function TodayView(props:Props) {
  const account=useAccount(),life=useLife(),music=useMusic(),owner=account.session.account?.id||'guest';
  const root=useRef<HTMLDivElement>(null),closeTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const [closing,setClosing]=useState(false),[groupPanel,setGroupPanel]=useState<{id?:string}|null>(null),[preferences,setPreferences]=useState(false),[savingPreference,setSavingPreference]=useState(false),[preferenceError,setPreferenceError]=useState('');
  const [checklists,setChecklists]=useState<ReturnType<typeof emptyChecklists>|null>(null),[checklistError,setChecklistError]=useState(false);
  const activity=useCommunityActivity(props.ready);
  const [refreshing,setRefreshing]=useState(false),[refreshMessage,setRefreshMessage]=useState(''),[checkedAt,setCheckedAt]=useState(props.now.getTime()),[expanded,setExpanded]=useState(false);
  const refreshLock=useRef(false),mounted=useRef(true),weatherRequest=useRef<AbortController|null>(null);
  const at=Math.max(checkedAt,props.now.getTime());
  const [cityId,setCityId]=useWeatherCity(life.values.clothing?.cityId),[weather,setWeather]=useState<Awaited<ReturnType<typeof loadWidgetWeather>>|null>(null),[weatherLoading,setWeatherLoading]=useState(false),[weatherError,setWeatherError]=useState('');
  const readChecklists=useCallback(()=>{
    try{const value=JSON.parse(appStorage.getItem(CHECKLIST_KEY)||'null')||emptyChecklists();if(!validChecklistRecord(value))throw new Error();setChecklists(value);setChecklistError(false);return true;}catch{setChecklists(null);setChecklistError(true);return false;}
  },[]);
  useEffect(()=>{if(!props.ready)return;readChecklists();return subscribeAppStorage(key=>{if(key===CHECKLIST_KEY)readChecklists();});},[props.ready,owner,readChecklists]);
  const reloadWeather=useCallback(async()=>{
    weatherRequest.current?.abort();const controller=new AbortController();weatherRequest.current=controller;
    setWeatherLoading(true);setWeatherError('');
    try{const value=await loadWidgetWeather(cityId,{signal:controller.signal});if(controller.signal.aborted)return false;setWeather(value);return true;
    }catch{if(!controller.signal.aborted)setWeatherError('Chưa cập nhật được thời tiết.');return false;
    }finally{if(!controller.signal.aborted)setWeatherLoading(false);}
  },[cityId]);
  useEffect(()=>{if(props.ready)void reloadWeather();return()=>weatherRequest.current?.abort();},[props.ready,reloadWeather]);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;weatherRequest.current?.abort();};},[]);
  const refreshAll=async()=>{
    if(refreshLock.current)return;refreshLock.current=true;setRefreshing(true);setRefreshMessage('');
    const localOK=readChecklists();setCheckedAt(Date.now());
    try{const [socialOK,weatherOK]=await Promise.all([activity.reload(),reloadWeather(),new Promise(resolve=>setTimeout(resolve,850))]);
      if(mounted.current){setCheckedAt(Date.now());setRefreshMessage(localOK&&socialOK&&weatherOK?'Đã làm mới nội dung.':'Một số nội dung chưa cập nhật được. Bạn có thể thử lại.');}
    }finally{refreshLock.current=false;if(mounted.current)setRefreshing(false);}
  };
  const overview=useMemo(()=>todayOverview({items:props.items,reminders:life.values.diary.reminders,checklists,now:at}),[props.items,life.values.diary.reminders,checklists,at]);
  const ready=props.ready&&life.ready;
  const sources=useQuickSources(overview.today);
  const summary=useMemo(()=>quickSummary(life.values,props.items,at,{...sources.extras,schedule:overview.schedule}),[life.values,props.items,at,sources.extras,overview.schedule]);
  // Cần xem trước: tối đa 5 mục tính cả mục ưu tiên, phần còn lại mở bằng Xem thêm.
  const [allAlerts,setAllAlerts]=useState(false);
  const alertLimit=overview.priority?4:5,alertsShown=allAlerts?summary.alerts:summary.alerts.slice(0,alertLimit);
  const stats:Record<string,QuickStat>={...summary.stats,...props.runtimeStats,
    profile:{value:account.isMember?'Đã đăng nhập':'Khách',label:'không gian của bạn',detail:account.isMember?account.session.account?.name||'Tài khoản của bạn':'Dùng ứng dụng không cần tài khoản'},
    explore:{value:activity.fresh?String((activity.data?.friends?.new_posts||0)+(activity.data?.groups.reduce((n,g)=>n+g.new_posts,0)||0)):'—',label:'bài mới trong vòng tròn',detail:'Bạn bè, nhóm và nội dung cộng đồng'},
  };
  const primaryIds=['money','meal','homecare','pack','shopping','documents','mood','notes'];
  const primaryApps=primaryIds.flatMap(id=>props.appCatalog.filter(app=>app.id===id));
  const otherApps=props.appCatalog.filter(app=>!primaryIds.includes(app.id));
  const moduleCard=(app:Props['appCatalog'][number])=>{
    const stat=stats[app.id];return <button key={app.id} className={'qv-app-card'+(stat?.active?' has-activity':'')} onClick={()=>finish(()=>props.onOpen(app.id,stat?.view))}>
      <span className="qv-app-head">{app.icon}<strong>{app.name}</strong></span>
      <span className="qv-app-value">{!ready?'—':stat?.value||'Sẵn sàng'}</span><span className="qv-app-label">{stat?.label||'mở khi cần'}</span><small>{stat?.detail||app.subtitle}</small>
      {stat?.progress&&<span className="qv-app-progress" role="progressbar" aria-label={app.name} aria-valuemin={0} aria-valuemax={stat.progress.total} aria-valuenow={stat.progress.done}><i style={{width:stat.progress.done/stat.progress.total*100+'%'}}/></span>}
    </button>;
  };
  const period=widgetMealPeriod(props.now);
  const recipes=widgetMealRecipes(filterRecipes(RECIPES,life.values.pantry,{today:overview.today}),period.id) as Recipe[];
  const recipe=recipes.length?recipes[(Number(overview.today.replaceAll('-',''))+period.id.length)%recipes.length]:null;
  const w=weather?.cityId===cityId?weather:null,weatherOld=!!w&&(w.status==='cached'||props.now.getTime()-w.observedAt>4*3600000);
  const social=activity.data,groups=social?.groups||[],friends=social?.friends;
  const groupNew=groups.reduce((sum,g)=>sum+g.new_posts,0);
  const dateLabel=new Intl.DateTimeFormat('vi-VN',{timeZone:VN,weekday:'long',day:'numeric',month:'long'}).format(new Date(at));
  const finish=(action:()=>void)=>{
    if(closeTimer.current!==null)return;
    setClosing(true);
    const reduced=document.documentElement.dataset.reduceMotion==='true'||window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    closeTimer.current=setTimeout(()=>{closeTimer.current=null;action();},reduced?0:220);
  };
  useSystemBack(root,()=>finish(props.onClose));
  useEffect(()=>()=>{if(closeTimer.current!==null)clearTimeout(closeTimer.current);},[]);
  useEffect(()=>{
    const section=root.current;if(!section)return;
    const previous=document.activeElement as HTMLElement|null;
    const siblings=Array.from(section.parentElement?.children||[]).filter((element):element is HTMLElement=>element instanceof HTMLElement&&element!==section&&!element.contains(section));
    const inert=siblings.map(element=>element.inert);
    siblings.forEach(element=>{element.inert=true;});
    section.focus();
    const key=(event:KeyboardEvent)=>{
      if(document.querySelector('.life-editor-backdrop'))return;
      if(event.key==='Escape'){event.preventDefault();finish(props.onClose);}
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
  const openPriority=()=>{
    const priority=overview.priority;
    if(priority?.kind==='task')finish(()=>props.onTask(priority.id));
    else if(priority?.kind==='reminder')finish(()=>props.onReminder(priority.id));
    else finish(()=>props.onChecklist(priority?.kind==='checklist'?priority.id:undefined));
  };
  const updatePreference=async(enabled:boolean)=>{
    if(savingPreference)return;setSavingPreference(true);setPreferenceError('');
    try{await communityRequest('/activity/preferences',account.session.account?.id||'',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({enabled})});communityActivityChanged();activity.refresh();}catch(e){setPreferenceError((e as Error).message);}finally{setSavingPreference(false);}
  };
  return <div ref={root} tabIndex={-1} className="system-overlay today-hub-overlay quick-view-overlay" data-closing={closing||undefined} role="dialog" aria-modal="true" aria-labelledby="today-hub-title" onPointerDown={event=>event.stopPropagation()} onPointerUp={event=>event.stopPropagation()}>
    <header className="tv-header qv-header"><button className="tv-icon" aria-label="Về màn hình chính" onClick={()=>finish(props.onClose)}><ChevronLeft size={21}/></button><h2 id="today-hub-title">Xem nhanh</h2><button className={'tv-icon qv-refresh'+(refreshing?' is-refreshing':'')} aria-label="Làm mới nội dung Xem nhanh" aria-busy={refreshing} disabled={refreshing||!props.ready} onClick={()=>void refreshAll()}><RefreshCw size={20}/></button><button className="tv-icon tv-notification" aria-label={'Thông báo, '+props.unread+' chưa xem'} onClick={()=>finish(props.onNotifications)}><Bell size={20}/>{props.unread>0&&<b>{props.unread>99?'99+':props.unread}</b>}</button></header>
    <div className="tv-scroll qv-scroll">
      <div className="qv-date"><span>{dateLabel}</span><span>{refreshing?'Đang cập nhật…':'Cập nhật '+timeLabel(checkedAt)}</span></div>
      <p className="qv-refresh-message" role="status" aria-live="polite">{refreshMessage}</p>
      <section className="qv-overview" aria-label="Tổng quan hoạt động"><div className="qv-overview-heading"><span className="qv-overview-icon"><Zap size={22}/></span><div><span>TỔNG QUAN</span><h3>Tổng quan hôm nay</h3></div><button className="qv-overview-coach" aria-label="Nhờ trợ lý Cò Vàng" onClick={()=>finish(()=>props.onCoach())}><img src="/co-vang-icon.webp" alt="" width={56} height={56}/></button></div>
        <div className="qv-totals"><button onClick={()=>finish(()=>props.onOpen('tasks'))}><b>{ready?summary.pending:'—'}</b><span>việc chưa xong</span></button><button onClick={()=>finish(()=>props.onChecklist())}><b>{ready&&!checklistError?overview.running.length:'—'}</b><span>nội dung đang dở</span></button><button onClick={()=>finish(()=>props.onOpen('calendar'))}><b>{ready?overview.due.length:'—'}</b><span>lời nhắc đến hạn</span></button></div>
        <div className="qv-overview-foot"><span>{!ready?'Đang mở dữ liệu':summary.alerts.length?summary.alerts.length+' mục cần xem trước':'Chưa có mục cần xem trước'}</span>{overview.completed>0&&<span><Check size={14}/>{overview.completed} việc xong hôm nay</span>}</div>
      </section>
      <section className="qv-section qv-priority"><div className="qv-section-head"><div><span>TRƯỚC MẮT</span><h3>Cần xem trước</h3></div><button onClick={()=>finish(()=>props.onOpen('today'))}>Hôm nay</button></div>
        {overview.priority&&<button className="qv-priority-item" onClick={openPriority}><span className="qv-priority-glyph">{overview.priority.kind==='reminder'?<CalendarDays size={21}/>:overview.priority.kind==='task'?<ListTodo size={21}/>:<ListChecks size={21}/>}</span><span><small>{overview.priority.kind==='reminder'?'Lời nhắc đến hạn':overview.priority.kind==='task'?'Tiếp tục công việc':'Checklist đang dở'}</small><strong>{overview.priority.title}</strong></span><span className="qv-action-label">Mở</span></button>}
        <div className="qv-attention-list">{alertsShown.map(alert=><button key={alert.id} onClick={()=>finish(()=>props.onOpen(alert.app,alert.view))}><span className="qv-attention-mark"><Clock3 size={15}/></span><span><strong>{alert.title}</strong><small>{[alert.detail,alert.when].filter(Boolean).join(' · ')}</small></span></button>)}</div>
        {summary.alerts.length>alertLimit&&<button className="qv-attention-more" aria-expanded={allAlerts} onClick={()=>setAllAlerts(value=>!value)}>{allAlerts?'Thu gọn':'Xem thêm '+(summary.alerts.length-alertLimit)+' mục'}</button>}
        {!overview.priority&&!summary.alerts.length&&ready&&<div className="qv-clear"><Check size={20}/><div><strong>Chưa có nội dung đến hạn</strong><span>Các kế hoạch và dữ liệu của bạn vẫn ở bên dưới.</span></div></div>}
        {checklistError&&<p className="tv-helper">Chưa đọc được tiến độ Checklist. Mở Checklist để kiểm tra.</p>}
      </section>
      {(props.liveActivities.length>0||music.playing||life.values.pantry.os?.timer.running)&&<section className="qv-section"><div className="qv-section-head"><div><span>NGAY LÚC NÀY</span><h3>Đang diễn ra</h3></div><Radio size={19}/></div><div className="qv-live-list">{props.liveActivities.map(item=><button key={item.id} onClick={()=>finish(()=>props.onOpen(item.app))}>{item.icon}<span><strong>{item.title}</strong><small>{item.detail}</small></span><b>{item.time}</b></button>)}{music.playing&&music.current&&<button onClick={()=>finish(props.onUtilities)}><span className="qv-live-music"><Music2 size={23}/></span><span><strong>{music.current.title}</strong><small>Đang phát nhạc · {music.current.artist}</small></span><b>Đang phát</b></button>}{life.values.pantry.os?.timer.running&&<button onClick={()=>finish(()=>props.onOpen('meal'))}><span className="qv-live-music"><UtensilsCrossed size={22}/></span><span><strong>{life.values.pantry.os.timer.end>at?'Hẹn giờ trong bếp':'Hẹn giờ đã kết thúc'}</strong><small>{life.values.pantry.os.timer.end>at?'Đang chạy từ Ăn uống':'Đã tới mốc hẹn trong Ăn uống'}</small></span><b>{Math.max(0,Math.ceil((life.values.pantry.os.timer.end-at)/1000/60))} phút</b></button>}</div></section>}
      {!!overview.running.length&&<section className="qv-section"><div className="qv-section-head"><div><span>CHECKLIST & KHẢO SÁT</span><h3>Tiếp tục từ dấu tích cuối</h3></div><button onClick={()=>finish(()=>props.onChecklist())}>Checklist</button></div><div className="qv-checklists">{overview.running.slice(0,2).map(({template,progress})=><button key={template.id} className={template.kind==='survey'?'is-survey':''} onClick={()=>finish(()=>props.onChecklist(template.id))}><span className="tv-checklist-sticker" aria-hidden="true"/><span>{template.kind==='survey'?'KHẢO SÁT':'CHECKLIST'}</span><strong>{template.title}</strong><small>{progress.done}/{progress.total} {template.kind==='survey'?'câu đã trả lời':'mục đã kiểm tra'}</small><i><b style={{width:progress.done/progress.total*100+'%'}}/></i></button>)}</div></section>}
      <section className="tv-section tv-social qv-social"><div className="tv-section-head"><div><span className="tv-overline">CÙNG NHAU TỰ LẬP</span><h3>Kết nối & cộng đồng</h3></div><div>{account.isMember&&social?.profile&&<button className="tv-icon" aria-label="Tuỳ chỉnh trạng thái hoạt động" onClick={()=>setPreferences(true)}><Settings2 size={18}/></button>}</div></div>
        <div className="tv-social-grid"><button className="tv-friends-card" onClick={()=>finish(()=>props.onExplore({filter:'friends',connect:!friends?.total}))}><span className="tv-social-symbol"><Users size={23}/></span><h4>Bạn bè</h4><div className="tv-social-count"><b>{account.isMember&&activity.fresh?friends?.active||0:'—'}</b><span>{account.isMember?'đang hoạt động':'Kết nối bạn bè'}</span></div><div className="tv-avatar-row">{activity.fresh&&friends?.people.map(person=><UserAvatar key={person.account_id} accountId={person.account_id} name={person.display_name} className="tv-friend-avatar" version={social?.checkedAt}/>)}<small>{account.isMember&&friends?friends.total+' đã kết nối':'Đăng nhập để xem'}</small></div><span className="tv-social-new">{account.isMember&&activity.fresh?(friends?.new_posts||0)+' bài mới':'Mở vòng tròn của bạn'}</span></button>
          <button className="tv-groups-card" onClick={()=>setGroupPanel({})}><span className="tv-social-symbol"><Layers3 size={23}/></span><h4>Nhóm của bạn</h4><div className="tv-social-count"><b>{account.isMember&&activity.fresh?social?.groups_active||0:'—'}</b><span>{account.isMember?'thành viên đang hoạt động':'Cùng nhau chia sẻ'}</span></div><div className="tv-avatar-row"><small>{account.isMember?groups.length+' nhóm đã tham gia':'Tạo hoặc tham gia nhóm'}</small></div><span className="tv-social-new">{account.isMember&&activity.fresh?groupNew+' bài mới':'Mở nhóm của bạn'}</span></button></div>
        {activity.error&&<div className="tv-inline-error" role="status"><span>Chưa cập nhật được hoạt động.</span><button onClick={activity.refresh}>Thử lại</button></div>}{activity.loading&&!social&&<p className="tv-helper" role="status">Đang cập nhật vòng tròn của bạn…</p>}
        {!!friends?.pending&&activity.fresh&&<button className="tv-invitation" onClick={()=>finish(()=>props.onExplore({connect:true,filter:'friends'}))}><Users size={18}/><span>{friends.pending} lời mời kết nối đang chờ</span><b>Xem lời mời</b></button>}
        {!!groups.length&&<div className="tv-group-list">{groups.slice(0,3).map(group=><button key={group.id} onClick={()=>setGroupPanel({id:group.id})}><span className="tv-group-glyph"><Layers3 size={19}/></span><span><strong>{group.name}</strong><small>{group.members} thành viên · {activity.fresh?group.active+' đang hoạt động':'Chưa cập nhật hoạt động'}</small></span>{activity.fresh&&group.new_posts>0&&<b>{group.new_posts} bài mới</b>}</button>)}</div>}
        <div className="tv-community-link"><img src="/assets/mood-friends.webp" alt="" width={74} height={74}/><div><strong>Chuyện nhỏ quanh bạn</strong><span>{activity.fresh?social?.community.new_posts||0:'—'} bài cộng đồng mới hôm nay</span><button onClick={()=>finish(()=>props.onExplore({filter:'community'}))}>Ghé cộng đồng</button></div></div>
        {!!social?.community.recent.length&&<div className="tv-story-list">{social.community.recent.slice(0,1).map(post=><button key={post.id} onClick={()=>finish(()=>props.onExplore({filter:'community',postId:post.id}))}><UserAvatar className="tv-story-avatar" accountId={post.author_id} name={post.author_name} version={social?.checkedAt}/><span><small>{post.author_name} · {postAge(post.created_at,props.now.getTime())}</small><strong>{post.body}</strong><em>{post.topic}</em></span></button>)}</div>}
      </section>
      <section className="qv-section qv-apps"><div className="qv-section-head"><div><span>TRẠNG THÁI ĐÃ LƯU</span><h3>Đời sống của bạn</h3></div><Grid2X2 size={20}/></div><div className="qv-app-grid">{primaryApps.map(moduleCard)}</div><button className="qv-expand" aria-expanded={expanded} aria-controls="quick-other-apps" onClick={()=>setExpanded(value=>!value)}><Grid2X2 size={18}/>{expanded?'Thu gọn ứng dụng':'Xem '+otherApps.length+' ứng dụng còn lại'}</button><div id="quick-other-apps" hidden={!expanded} className="qv-app-grid qv-other-apps">{otherApps.map(moduleCard)}</div></section>
      <section className="tv-section"><div className="tv-section-head"><div><span className="tv-overline">CÁC MỐC BẠN ĐÃ CHỌN</span><h3>Lịch & nhắc nhở</h3></div><button className="tv-text-button" onClick={()=>finish(()=>props.onOpen('calendar'))}>Mở lịch</button></div><div className="tv-schedule">{overview.schedule.slice(0,3).map(reminder=><button key={reminder.id} onClick={()=>finish(()=>props.onReminder(reminder.id))}><span className={'tv-time'+(reminder.due?' is-due':'')}><b>{timeLabel(reminder.at)}</b><small>{reminder.occurrence===overview.today?'Hôm nay':shortDate(reminder.at)}</small></span><span><strong>{reminder.title}</strong><small>{reminder.due?'Đến hạn · chưa xem':reminder.repeat==='none'?'Mốc sắp tới':'Lời nhắc lặp lại'}</small></span></button>)}{ready&&!overview.schedule.length&&<div className="tv-empty-schedule"><CalendarDays size={25}/><div><strong>Chưa có mốc cần nhớ</strong><span>Thêm một lịch hẹn hoặc lời nhắc của bạn.</span></div><button className="tv-icon" aria-label="Thêm lời nhắc" onClick={()=>finish(()=>props.onOpen('calendar'))}><Plus size={21}/></button></div>}</div></section>
      <section className="tv-section"><div className="tv-section-head"><div><span className="tv-overline">PHÙ HỢP VỚI NHỊP HÔM NAY</span><h3>Mở đúng thứ đang cần</h3></div></div><div className="tv-context-grid">
        <button className="tv-meal-card" onClick={()=>finish(()=>props.onOpen('meal','recipes'))}><span className="tv-card-overline"><UtensilsCrossed size={14}/>{period.label}</span>{recipe?.image?<img src={recipe.image} alt="" width={105} height={105}/>:<span className="tv-food-emoji" aria-hidden="true">{recipe?.emoji||'🍲'}</span>}<h4>{recipe?.title||'Bữa tới ăn gì?'}</h4><p>{recipe?'~'+recipe.minutes+' phút dự kiến':'Xem món theo bữa và đồ đang có'}</p><span className="tv-card-action">Vào bếp</span></button>
        <div className="tv-weather-card"><label><MapPin size={13}/><select aria-label="Thành phố xem thời tiết" value={cityId} onChange={e=>setCityId(e.target.value)}>{Object.entries(WEATHER_CITIES).map(([id,city])=><option key={id} value={id}>{city.name}</option>)}</select></label><button onClick={()=>finish(props.onUtilities)}><CloudSun size={33} strokeWidth={1.65}/><strong>{w?Math.round(w.temperature)+'℃':'—'}</strong><span>{w?weatherName(w.code):weatherLoading?'Đang cập nhật':'Chưa có dữ liệu'}</span><small>{w?(weatherOld?'Bản gần nhất · ':'Cập nhật ')+timeLabel(w.observedAt):weatherError||'Thời tiết & tiện ích'}</small></button></div>
        <button className="tv-tool-card tv-wallet-card" onClick={()=>finish(()=>props.onOpen('money'))}><span><WalletCards size={21}/></span><div><strong>Ví của bạn</strong><small>Chi tiêu, khoản cần trả và kế hoạch</small></div></button><button className="tv-tool-card tv-prepare-card" onClick={()=>finish(()=>props.onOpen('pack'))}><span><ListChecks size={21}/></span><div><strong>Chuẩn bị ra ngoài</strong><small>Soạn đồ đúng chuyến, đỡ quên</small></div></button>
      </div></section>
      <section className="qv-capture"><span><FileText size={24}/></span><div><strong>Cất một điều khỏi đầu</strong><small>{overview.notes.length} ghi chú đang được giữ</small></div><button aria-label="Ghi nhanh một điều cần nhớ" onClick={()=>finish(props.onCapture)}><Plus size={21}/></button></section>
      <button className="qv-sync" onClick={()=>{finish(()=>{props.onClose();void account.navigate(account.isMember?'account':'login');});}}>{account.isMember&&account.status==='saved'?<CloudCheck size={18}/>:<CloudOff size={18}/>}<span><strong>{account.isMember?account.status==='saved'?'Tài khoản đã đồng bộ':account.status==='saving'||account.status==='pending'?'Đang chờ đồng bộ tài khoản':account.status==='conflict'?'Có bản dữ liệu cần lựa chọn':'Cần kiểm tra kết nối tài khoản':'Đang dùng chế độ khách'}</strong><small>{account.isMember?'Xem trạng thái và quản lý tài khoản':'Nội dung đang lưu trên thiết bị này'}</small></span></button>
      <section className="tv-section"><div className="tv-section-head"><h3>Bộ nhanh của bạn</h3><button className="tv-text-button" onClick={()=>finish(props.onLibrary)}>Tất cả ứng dụng</button></div>{!props.quickApps.length&&<p className="tv-helper">Chọn các ứng dụng thường dùng để ghim vào Bộ nhanh.</p>}<div className="tv-quick-apps">{props.quickApps.map(app=><button key={app.id} onClick={()=>finish(()=>props.onOpen(app.id))}>{app.icon}<span>{app.name}</span></button>)}</div></section>
      <button className="tv-help-link" onClick={()=>finish(()=>props.onOpen('incident'))}><ShieldAlert size={19}/><span>Có sự cố cần xử lý?<strong>Mở Sự Cố</strong></span></button><p className="tv-footer">Tóm tắt từ hoạt động và nội dung bạn đã ghi.</p>
    </div>
    {groupPanel&&<CommunityGroups initialGroupId={groupPanel.id} onClose={()=>setGroupPanel(null)} onChange={activity.refresh}/>}
    {preferences&&<LifeDialog title="Trạng thái hoạt động" onClose={()=>setPreferences(false)} initialFocus="panel"><div className="ex-dialog"><p>Bạn bè đã kết nối và các nhóm bạn tham gia có thể thấy bạn đang hoạt động khi đang sử dụng ứng dụng.</p><label className="tv-presence-setting"><span>Hiển thị trạng thái hoạt động</span><input type="checkbox" role="switch" disabled={savingPreference} checked={!!social?.profile?.show_activity} onChange={event=>void updatePreference(event.target.checked)}/></label><p className="ex-caption">Có thể ẩn trạng thái của bạn bất cứ lúc nào.</p>{preferenceError&&<p className="ex-notice ex-error" role="alert">{preferenceError}</p>}<button className="ex-primary ex-full" onClick={()=>setPreferences(false)}>Xong</button></div></LifeDialog>}
  </div>;
}
