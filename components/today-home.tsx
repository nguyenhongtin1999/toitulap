'use client';
import {useEffect,useMemo,useState,type ReactNode} from 'react';
import {ArrowUpRight,CalendarDays,ChevronRight,RefreshCw,Sun,X,CookingPot,Headphones,Music2,MessageCircle,Backpack,House} from 'lucide-react';
import {useAccount} from './account-provider';
import {useLife} from './life-workspace';
import {DaySticker} from './day-card-art';
import {TodayBoldIllustration,TodayBoldStamp} from './today-bold';
import {appStorage,subscribeAppStorage} from '../lib/app-storage';
import {CHECKLIST_KEY,emptyChecklists,validChecklistRecord} from '../lib/checklists.mjs';
import {todayPriority} from '../lib/today-content';
import {dayMarks} from '../lib/calendar-widget.mjs';
import {todayRhythmFeatures} from '../lib/today-rhythm';
import {todayChoiceDeck} from '../lib/today-choices';
import {dayRhythm,emptyDayRhythm,rhythmContext,rhythmCountdown,rhythmQuestion,recordRhythmAnswer,saveRhythmSettings,deleteRhythmAnswer} from '../lib/day-rhythm.mjs';
import {rhythmGuide,type RhythmGuide} from '../content/today-rhythm';
import {RhythmCountdownCard,RhythmIdeas,RhythmMoreIdeas,RhythmPulse,RhythmSettingsDialog,RhythmStatsDialog,RhythmGuideDialog,RhythmMusicDialog} from './today-rhythm';
import type {RhythmAnswer,RhythmSettings} from '../lib/day-rhythm-types';
import {vietnamNow} from '../lib/quick-start.mjs';
import type {TodayFeature} from '../content/today-content';
import type {PersonalTask} from '../lib/task-board';
import type {DayAction} from './day-action-view';
import {TodayDailyCards,EveningCard} from './today-life-cards';
import type {BookPart} from '../lib/today-book';

type Props={/** Mở từ tấm Sổ ghi thì chỉ hiện đúng phần này; null là cả sổ. Phần nào chưa có thẻ thì vẫn hiện cả sổ (app/today-bold.css). */part?:BookPart|null;onAll?:()=>void;items:PersonalTask[];now:Date;ready:boolean;useHistory:boolean;onOpen:(action:DayAction)=>void;notify:(message:string)=>void};
const sameTarget=(a:DayAction,b:DayAction)=>a.kind===b.kind&&a.appId===b.appId&&a.recordId===b.recordId;
const choiceGlyphs={meal:CookingPot,rest:Headphones,music:Music2,words:MessageCircle,pack:Backpack,home:House};

export function TodayFeatureCard({feature,onOpen,onSkip}:{feature:TodayFeature;onOpen:(action:DayAction)=>void;onSkip:()=>void}){
 return <article className="today-feature" data-tone={feature.tone} data-feature={feature.key} data-layout={feature.presentation} key={feature.key}>
  <div className="today-bold-feature-top"><span className="today-bold-tag">{feature.topic}</span><span>{feature.choices?.length?feature.choices.length+' lựa chọn':'Mở khi cần'}</span></div>
  <div className="today-bold-feature-focus"><div className="today-bold-feature-copy">{feature.reason.startsWith('Từ ')&&<p className="today-feature-source">{feature.reason}</p>}<h2>{feature.title}</h2><p className="today-feature-value">{feature.value}</p><span className="today-bold-feature-label">{feature.tag}</span></div><div className="today-bold-feature-art" aria-hidden="true">{feature.presentation==='photo'||!feature.presentation?<><img src={feature.photo} alt="" width={320} height={360} decoding="async"/><DaySticker kind={feature.sticker}/></>:<TodayBoldIllustration kind={feature.sticker}/>}<TodayBoldStamp kind={feature.sticker}/></div></div>
  <div className="today-feature-copy">
   {feature.choices?.length?<><div className="today-choice-list" role="group" aria-label={'Lựa chọn: '+feature.title}>{feature.choices.map((choice,index)=>{const Icon=choiceGlyphs[choice.glyph];return <button type="button" key={choice.id} className="today-choice" data-choice-id={choice.id} data-recommended={choice.recommended||undefined} onClick={()=>onOpen(choice.action)}><span className="today-choice-glyph" aria-hidden="true">{feature.presentation==='menu'?<b>{String(index+1).padStart(2,'0')}</b>:<Icon size={21} strokeWidth={1.8}/>}</span><span className="today-choice-copy"><strong>{choice.title}</strong><span>{choice.detail}</span></span><span className="today-bold-choice-end">{choice.recommended&&<span className="today-choice-badge">Gợi ý</span>}<ArrowUpRight size={16} aria-hidden="true"/></span></button>;})}</div>{feature.choiceNote&&<p className="today-choice-note">{feature.choiceNote}</p>}<button type="button" className="today-choice-change" onClick={onSkip}><RefreshCw size={15}/>Đổi gợi ý nổi bật</button></>:<div className="today-feature-actions"><button className="today-feature-open" onClick={()=>onOpen(feature.action)}>{feature.label}<ArrowUpRight size={19}/></button><button className="today-feature-skip" onClick={onSkip}>Đổi gợi ý nổi bật</button></div>}
  </div>
 </article>;
}

/** Presentation has no writes to tasks, checklists or other account records. */
/** `feature` bỏ trống (sổ ghi) thì không vẽ thẻ gợi ý nổi bật; null là đã xem hết gợi ý. */
export function TodayHomeContent({feature,priority,dateLabel,revision,onRefresh,onSkip,onHidePriority,onOpen,notice,intro,countdown,pulse,daily,evening,suggestions=[],ideasTitle,quiet=false}:{feature?:TodayFeature|null;priority:DayAction|null;dateLabel:string;revision:number;onRefresh:()=>void;onSkip:()=>void;onHidePriority:()=>void;onOpen:Props['onOpen'];notice?:string;intro?:ReactNode;countdown?:ReactNode;pulse?:ReactNode;daily?:ReactNode;evening?:ReactNode;suggestions?:TodayFeature[];ideasTitle?:string;quiet?:boolean}){
 return <div className="today-home today-bold" data-quiet={quiet||undefined}>
  {intro||<div className="today-home-topline"><span><Sun size={17}/>{dateLabel}</span><button type="button" onClick={onRefresh} aria-label="Đổi gợi ý Hôm nay"><RefreshCw key={revision} size={17} data-turn={revision>0||undefined}/><span>Đổi gợi ý</span></button></div>}
  {notice&&<p className="today-load-note" role="status">{notice}</p>}
  {priority&&<div className="today-near-date"><button className="today-date-open" onClick={()=>onOpen(priority)}><span className="today-date-glyph"><CalendarDays size={21}/></span><span><small>{priority.source} · {priority.reason}</small><strong>{priority.title}</strong></span><ChevronRight size={18}/></button><button className="today-date-dismiss" onClick={onHidePriority} aria-label="Ẩn mốc này trong lần xem"><X size={16}/></button></div>}
  {countdown}
  {daily}
  {feature===undefined?null:feature?<TodayFeatureCard feature={feature} onOpen={onOpen} onSkip={onSkip}/>:<section className="today-choice-empty"><RefreshCw size={25}/><h3>Đã xem hết gợi ý cho khung này</h3><button type="button" onClick={onRefresh}>Xem lại gợi ý</button></section>}
  {feature!==undefined&&<span className="day-visually-hidden" role="status" aria-live="polite">{feature?'Gợi ý: '+feature.title:'Đã xem hết gợi ý.'}</span>}
  <RhythmIdeas features={suggestions.slice(0,2)} title={ideasTitle} onOpen={onOpen}/>
  {pulse}
  {evening}
  {suggestions.length>2&&<RhythmMoreIdeas key={feature?.key||'empty'} features={suggestions.slice(2)} onOpen={onOpen}/>}
 </div>;
}

/** Sổ ghi hôm nay: các thẻ để ghi và xem lại (bản tin, ghi nhanh, nước, thói quen, việc nhà, bữa ăn, viết buổi tối…), mở từ nút hình quyển sổ của trang Hôm nay.
 * Gợi ý theo khung giờ nằm ở today-picks.tsx; ở đây chỉ giữ gợi ý lấy từ chính dữ liệu của người dùng: bữa đã chọn, đồ trong tủ lạnh, danh sách mua. */
export function TodayHome(props:Props){
 const life=useLife(),account=useAccount(),owner=account.session.account?.id||'guest',day=vietnamNow(props.now).day;
 const [snapshot,setSnapshot]=useState<{owner:string;value:ReturnType<typeof emptyChecklists>|null;error:boolean}|null>(null);
 const [hiddenDate,setHiddenDate]=useState<string|null>(null),[panel,setPanel]=useState<'settings'|'stats'|'music'|null>(null),[guide,setGuide]=useState<RhythmGuide|null>(null),[saveError,setSaveError]=useState('');
 useEffect(()=>{if(!props.ready||!life.ready)return;const read=()=>{try{const raw=appStorage.getItem(CHECKLIST_KEY),value=raw===null?emptyChecklists():JSON.parse(raw);if(!validChecklistRecord(value))throw new Error('invalid');setSnapshot({owner,value,error:false});}catch{setSnapshot({owner,value:null,error:true});}};read();return subscribeAppStorage(key=>{if(key===CHECKLIST_KEY)read();});},[owner,props.ready,life.ready]);
 const checklists=snapshot?.owner===owner?snapshot.value:null;
 const ownedReady=snapshot?.owner===owner;
 const rhythm=ownedReady?dayRhythm(life.values.diary.rhythm):emptyDayRhythm();
 const contextRhythm=life.conflicts.diary?emptyDayRhythm():props.useHistory?rhythm:{...rhythm,answers:[]};
 const context=rhythmContext(props.now.getTime(),contextRhythm,null);
 useEffect(()=>{setHiddenDate(null);},[day,owner,props.useHistory]);
 useEffect(()=>{setPanel(null);setGuide(null);setSaveError('');},[owner]);
 const own=useMemo(()=>todayChoiceDeck(todayRhythmFeatures(props.items,life.values,checklists,props.now.getTime(),context,contextRhythm,life.conflicts,props.useHistory&&ownedReady,false),life.values,context,contextRhythm,life.conflicts,props.useHistory&&ownedReady,false).filter(row=>row.reason.startsWith('Từ ')),[props.items,life.values,life.conflicts,checklists,props.now,props.useHistory,ownedReady,context.phase]);
 const countdown=ownedReady&&!life.conflicts.diary?rhythmCountdown(props.now.getTime(),rhythm,life.values.diary.reminders):null;
 const priority=!context.quiet&&ownedReady?todayPriority(props.items,life.values,props.now.getTime(),life.conflicts):null;
 const marks=useMemo(()=>dayMarks({reminders:life.conflicts.diary?[]:life.values.diary.reminders,tasks:props.items,now:props.now.getTime()}),[props.items,props.now,life.values.diary.reminders,life.conflicts.diary]);
 if(!props.ready||!life.ready)return <p className="today-load-note" role="status">Đang mở sổ ghi…</p>;
 const dateLabel=new Intl.DateTimeFormat('vi-VN',{weekday:'long',day:'numeric',month:'numeric',timeZone:'Asia/Ho_Chi_Minh'}).format(props.now);
 const open=(action:DayAction)=>{if(action.kind==='rhythm-guide'){const next=rhythmGuide(action.id);if(next)setGuide(next);else props.notify('Chưa tìm được nội dung này.');}else if(action.kind==='rhythm-music'&&action.id==='rhythm:music')setPanel('music');else props.onOpen(action);};
 const persist=(next:ReturnType<typeof dayRhythm>)=>{if(!ownedReady||!life.ready||life.conflicts.diary){setSaveError('Bản lưu đang cần đối chiếu. Câu trả lời hiện tại được giữ để bạn chọn lại sau.');return false;}if(!life.set('diary',{...life.values.diary,rhythm:next,updatedAt:Date.now()})){setSaveError('Chưa lưu được vào bản dữ liệu. Giữ lựa chọn và thử lại sau khi kiểm tra phần lưu bên dưới.');return false;}setSaveError('');return true;};
 const answer=(question:string,value:string,baseline:string|null,food?:string)=>{try{const at=Date.now();if(vietnamNow(new Date(at)).day!==day)throw new Error('Đã sang ngày mới. Xem câu của ngày hiện tại rồi chọn lại.');return persist(recordRhythmAnswer(dayRhythm(life.values.diary.rhythm),question,value,at,baseline,food));}catch(cause){setSaveError((cause as Error).message);return false;}};
 const saveSettings=(settings:RhythmSettings,baseline:string)=>{try{return persist(saveRhythmSettings(dayRhythm(life.values.diary.rhythm),settings,baseline));}catch(cause){setSaveError((cause as Error).message);return false;}};
 const remove=(row:RhythmAnswer)=>{try{return persist(deleteRhythmAnswer(dayRhythm(life.values.diary.rhythm),row.day,row.question,JSON.stringify(row)));}catch(cause){setSaveError((cause as Error).message);return false;}};
 const question=context.clockPhase==='overnight'?'night-intent':rhythmQuestion(context.phase);
 const storageLabel=account.isMember&&life.consent.diary?'Lưu cùng Nhật ký theo lựa chọn đồng bộ hiện tại.':'Lưu riêng trên trình duyệt này, theo bản Nhật ký của bạn.';
 const localDay=`${props.now.getFullYear()}-${String(props.now.getMonth()+1).padStart(2,'0')}-${String(props.now.getDate()).padStart(2,'0')}`;
 const openApp=(appId:string,kind:string,title:string)=>props.onOpen({id:appId,kind,title,reason:'',label:'Mở '+title,appId,source:title});
 return <div className="today-book" data-part={props.part||undefined}><TodayHomeContent daily={<TodayDailyCards onOpenApp={(app,view)=>openApp(app,'life:'+(view||''),'Mở')} today={localDay} marks={marks} onOpenMark={(kind,id)=>props.onOpen({id:'brief:'+kind+':'+id,kind,recordId:id,title:'',label:'Mở',reason:'Ngày bạn đã chọn',appId:kind==='task'?'tasks':'calendar',source:'Bản tin'})} onOpenHabits={()=>openApp('habits','app','Thói quen')} onOpenChores={()=>openApp('homecare','house-chores','Việc nhà')} onOpenMoney={target=>target==='garage'?openApp('transport','transport:garage','Xe của tôi'):target==='home'?openApp('homecare','house:homebook','Sổ nhà'):target==='papers'?openApp('documents','papers:warranty','Bảo hành & thẻ'):openApp('money','wallet:'+target,target==='debt'?'Nợ & cho vay':'Hóa đơn & định kỳ')} onOpenHealth={()=>openApp('health','health:records','Sổ sức khoẻ')} onOpenPeople={view=>openApp('people',view?'people:'+view:'app','Giữ liên lạc')} onOpenGrowth={()=>openApp('growth','app','Học & mục tiêu')} onOpenReflect={view=>openApp('reflect',view?'reflect:'+view:'app','Ký ức & bài học')} onOpenProgress={()=>openApp('progress','app','Điểm Tự Lập')} onOpenQuit={()=>openApp('habits','habits:quit','Cai thói quen')}/>} evening={<EveningCard today={localDay} notify={props.notify}/>} priority={priority&&priority.id!==hiddenDate&&(!countdown||!sameTarget(priority,countdown.action))?priority:null} dateLabel={dateLabel} revision={0} onRefresh={()=>undefined} onSkip={()=>undefined} onHidePriority={()=>setHiddenDate(priority?.id||null)} onOpen={open} quiet={context.quiet} suggestions={own} ideasTitle="Từ dữ liệu của bạn" intro={<header className="today-book-head"><h2>Sổ ghi hôm nay</h2><p>{dateLabel}</p></header>} countdown={countdown?<RhythmCountdownCard countdown={countdown} onOpen={open}/>:undefined} pulse={<RhythmPulse key={owner+day+question} rhythm={rhythm} day={day} question={question} onSave={answer} onStats={()=>setPanel('stats')} onSettings={()=>setPanel('settings')} disabled={!ownedReady||!!life.conflicts.diary} storageLabel={storageLabel}/>} notice={saveError||(snapshot?.owner===owner&&snapshot.error?'Chưa đọc được lượt Checklist đã lưu. Bản lưu vẫn được giữ; các công cụ khác có thể mở bình thường.':undefined)}/>
 {props.part&&<button type="button" className="today-book-all" onClick={props.onAll}>Xem cả sổ ghi<ChevronRight size={18} aria-hidden="true"/></button>}
 {panel==='settings'&&<RhythmSettingsDialog value={rhythm.settings} onSave={saveSettings} onClose={()=>setPanel(null)} storageLabel={storageLabel}/>}
 {panel==='stats'&&<RhythmStatsDialog rhythm={rhythm} day={day} onDelete={remove} onClose={()=>setPanel(null)}/>}
 {panel==='music'&&<RhythmMusicDialog onClose={()=>setPanel(null)}/>}
 {guide&&<RhythmGuideDialog guide={guide} onClose={()=>setGuide(null)} onOpen={open}/>}
 </div>;
}
