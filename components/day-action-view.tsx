'use client';
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {CalendarDays,Check,CheckCircle2,Clock3,FileText,FolderOpen,House,Leaf,Link2,ListChecks,ListTodo,MessageCircle,PackageCheck,Plus,Refrigerator,RotateCcw,Settings2,Shuffle,ShoppingBag,Sun,UtensilsCrossed,WalletCards,X} from 'lucide-react';
import {DayClosingView} from './day-closing-view';
import {DayReliefTools,DayReliefView} from './day-relief-view';
import {DaySticker} from './day-card-art';
import type {DayStickerKind} from '../content/day-card-art';
import {DayFeedback} from './day-feedback';
import {DayProjectsView} from './day-projects-view';
import {DAY_FEEDBACK_LABELS,dayPreferences,recordDayFeedback,rememberDayFeedback} from '../lib/day-preferences.mjs';
import type {DayFeedbackChoice,DayPreferences} from '../lib/everyday';
import {RECIPES} from '../content/meal-catalog';
import {MEAL_COVERS} from '../content/meal-guides';
import {useLife} from './life-workspace';
import {LifeDialog} from './life-dialog';
import {appStorage,subscribeAppStorage} from '../lib/app-storage';
import {CHECKLIST_KEY,emptyChecklists,validChecklistRecord} from '../lib/checklists.mjs';
import {dayBudget,dayPlan} from '../lib/day-plan.mjs';
import {dayRequestScope} from '../lib/day-profile.mjs';
import {dayActionValue} from '../lib/day-value.mjs';
import {HOME_PLANS} from '../lib/life-tools';
import {commitDayTask} from '../lib/day-task-action';
import {createRecordId} from '../lib/record-id.mjs';
import {displayDay,localDay,shiftDay,undoTaskAction,type PersonalTask,type TaskAction,type TaskUndo} from '../lib/task-board';

export type DayEnergy='low'|'medium'|'high';
export type DayAction={id:string;kind:string;recordId?:string;checklistRunId?:string;title:string;reason:string;label:string;appId:string;source:string;progress?:{done:number;total:number};nextItem?:string;recipeId?:string;mealSlot?:'sang'|'trua'|'toi'|'phu';projectTitle?:string;projectStep?:number;projectTotal?:number;focusMatch?:string};
type Props={items:PersonalTask[];onChange:(items:PersonalTask[])=>boolean;notify:(message:string)=>void;now:Date;ready:boolean;timeBudget:string;focusArea:string;supportStyle:string;useHistory:boolean;energy:DayEnergy;onEnergy:(energy:DayEnergy)=>void;onOpen:(action:DayAction)=>void;onOpenTasks:()=>void;onCapture:()=>void;onJournal:()=>void;onGoal:()=>void;onProfile:()=>void;onChooseLight:()=>void};
const icons:Record<string,typeof Sun>={task:ListTodo,reminder:CalendarDays,checklist:ListChecks,'survey-step':ListChecks,packing:PackageCheck,home:House,writing:MessageCircle,money:WalletCards,payment:WalletCards,shopping:ShoppingBag,meal:UtensilsCrossed,pantry:Refrigerator,paper:FileText,dossier:FolderOpen};

function ContextArtwork({action}:{action:DayAction}){
 const visuals:Record<string,{sticker:DayStickerKind;label:string}>={task:{sticker:'work',label:'Việc bạn đã chọn'},reminder:{sticker:'event',label:'Mốc bạn đã đặt'},checklist:{sticker:'work',label:'Tiếp phần đang dở'},'survey-step':{sticker:'words',label:'Tuỳ bạn chọn bước tiếp'},packing:{sticker:'pack',label:'Đồ trong danh sách'},home:{sticker:'home',label:'Góc nhà đang dọn'},writing:{sticker:'words',label:'Bản nháp của bạn'},money:{sticker:'money',label:'Khoản bạn đã ghi'},payment:{sticker:'money',label:'Khoản bạn đã ghi'},shopping:{sticker:'pack',label:'Đồ bạn muốn mua'},meal:{sticker:'meal',label:'Bữa bạn đã chọn'},pantry:{sticker:'meal',label:'Nguyên liệu đã ghi'},paper:{sticker:'papers',label:'Giấy tờ đang chuẩn bị'},dossier:{sticker:'papers',label:'Hồ sơ đang chuẩn bị'}};
 const visual=action.kind==='checklist'&&action.source==='Khảo sát'?{sticker:'words' as const,label:'Trả lời theo ý mình'}:visuals[action.kind]||{sticker:'work' as const,label:'Nội dung bạn đã ghi'};
 const photo=action.kind==='meal'||action.kind==='pantry';
 const cover=photo?MEAL_COVERS[action.kind==='meal'?'plan':'pantry']:null,recipe=action.recipeId?RECIPES.find(r=>r.id===action.recipeId):null;
 return <div className={`day-context-art day-context-collage${photo?' has-photo':''}`}>
  {cover&&<div className="day-context-print"><img src={recipe?.image||cover.image} alt="Ảnh minh hoạ bữa ăn và nguyên liệu" width={420} height={280} loading="lazy" decoding="async"/></div>}
  <DaySticker kind={visual.sticker}/><span className="day-paper-tag">{visual.label}</span>
 </div>;
}

function firstStep(action:DayAction,items:PersonalTask[],home:ReturnType<typeof useLife>['values']['home'],gentle:boolean,style:string){
 if(style==='facts')return {step:action.nextItem||null,done:null};
 if(style==='brief'){
  const steps:Record<string,string>={task:'Bắt đầu phần bạn chọn.',reminder:'Xem ngày, giờ và nội dung lời nhắc.',packing:'Mở món đồ này để kiểm tra.',home:'Tiếp tục phần chưa dọn.',writing:'Đọc và sửa bản nháp.',shopping:'Xem các món cần mua.',payment:'Đối chiếu khoản bạn đã ghi.',meal:'Xem bữa ăn đã lên kế hoạch.',pantry:'Kiểm tra nguyên liệu và ngày đã ghi.',paper:'Xem lại mốc giấy tờ.',dossier:'Xem bước tiếp trong hồ sơ.',money:'Xem các khoản đã nhập.','survey-step':'Mở checklist để chọn mục phù hợp.'};
  return {step:action.nextItem||steps[action.kind]||'Mở mục này để làm tiếp.',done:action.kind==='task'?items.find(item=>item.id===action.recordId)?.notes||null:null};
 }
 if(action.kind==='task')return {step:gentle?'Chọn một phần nhỏ của việc này để bắt đầu.':'Mở việc, xem ghi chú rồi bắt đầu từ phần cần làm trước.',done:items.find(item=>item.id===action.recordId)?.notes||'Bạn tự xác nhận khi việc này đã thực sự xong.'};
 if(action.kind==='reminder')return {step:'Xem lại mốc hẹn và điều bạn cần chuẩn bị.',done:'Đã xem lời nhắc không có nghĩa là đã làm xong việc.'};
 if(action.kind==='checklist')return {step:action.nextItem||'Tiếp tục từ mục chưa kiểm tra.',done:action.source==='Khảo sát'?'Trả lời theo trải nghiệm của bạn; có thể bỏ qua câu không muốn trả lời.':'Đánh dấu từng mục sau khi đã kiểm tra thực tế.'};
 if(action.kind==='home'){const plan=HOME_PLANS.find(item=>item.id===home.zone);return {step:plan?(home.light?plan.light:plan.steps).find(step=>!home.sessions[home.zone]?.checks.includes(step))||plan.title:'Tiếp tục góc đang dọn.',done:home.light?'Một khoảng nhỏ đã dùng được; bạn có thể dừng.':plan?.done||'Bạn tự chọn mức đủ dùng.'};}
 if(action.kind==='packing')return {step:`Kiểm tra “${action.title}” trong danh sách đang soạn.`,done:'Chỉ đánh dấu đã xếp hoặc đã kiểm tra sau khi tự làm.'};
 if(action.kind==='writing')return {step:'Đọc lại bản nháp và chỉnh một câu cần nói rõ hơn.',done:'Bản nháp đã theo ý bạn. App không tự gửi tin nhắn.'};
 if(action.kind==='shopping')return {step:'Xem lại món cần mua ngay, chọn món cần trước.',done:'Danh sách đã rõ; chưa có đơn hàng hay thanh toán nào.'};
 if(action.kind==='payment')return {step:'Đối chiếu khoản dự kiến với ghi chép hoặc giao dịch thực tế của bạn.',done:'Chỉ ghi đã trả khi bạn đã tự đối chiếu. Mở thẻ không xác nhận thanh toán.'};
 if(action.kind==='meal')return {step:'Xem bữa đã chọn và nguyên liệu, điều chỉnh nếu hôm nay đổi kế hoạch.',done:'Kế hoạch có thể thay đổi. Chỉ ghi đã ăn sau khi bạn đã ăn, không phải khi mở thẻ.'};
 if(action.kind==='pantry')return {step:'Mở nguyên liệu, xem nơi cất và ngày bạn đã ghi.',done:'Ngày đã ghi là mốc để bạn kiểm tra. App không kết luận thực phẩm còn an toàn để dùng.'};
 if(action.kind==='paper'||action.kind==='dossier')return {step:'Đọc lại ngày xem và phần cần làm tiếp trong bản ghi này.',done:'Bạn biết điều cần kiểm tra tiếp. Dấu tích chuẩn bị không có nghĩa hồ sơ đã được nộp hoặc duyệt.'};
 if(action.kind==='survey-step')return {step:'Xem checklist được gợi ý từ câu trả lời “Chưa”, rồi chọn mục phù hợp.',done:'Bạn có thể bỏ qua. App không tự tạo việc hoặc suy ra điểm sức khoẻ từ câu trả lời.'};
 return {step:'Mở các khoản đã nhập, xem phần cần điều chỉnh.',done:'Bạn đã biết khoản nào cần xem lại; không tự chuyển tiền.'};
}

export function DayActionView(props:Props){
 const life=useLife(),diary=life.values.diary;
 const finishRef=useRef<HTMLElement>(null);
 const [mode,setMode]=useState<'browse'|'help'>('browse');
 const [minutes,setMinutes]=useState<number|null>(()=>props.useHistory?dayBudget(props.timeBudget):null);
 const requestScope=dayRequestScope(localDay(props.now),props,props.useHistory);
 const [requestedScope,setRequestedScope]=useState<string|null>(null);
 useEffect(()=>{setRequestedScope(null);},[requestScope]);
 useEffect(()=>{setMinutes(props.useHistory?dayBudget(props.timeBudget):null);},[props.timeBudget,props.useHistory]);
 const [energySkipped,setEnergySkipped]=useState(false),[hidden,setHidden]=useState<string[]>([]),[selected,setSelected]=useState<string|null>(null),[rotation,setRotation]=useState(0);
 const [sessionFeedback,setSessionFeedback]=useState<DayFeedbackChoice[]>([]),[feedbackMessage,setFeedbackMessage]=useState('');
 const prefs=dayPreferences(diary.dayPlan),remember=props.useHistory&&prefs.remember;
 const choices=useMemo(()=>[...sessionFeedback,...(remember?prefs.feedback.filter(f=>!sessionFeedback.some(s=>s.kind===f.kind)):[])],[sessionFeedback,remember,diary.dayPlan]);
 const [checklists,setChecklists]=useState<ReturnType<typeof emptyChecklists>|null>(null),[checklistError,setChecklistError]=useState(false);
 const [taskStep,setTaskStep]=useState<string|null>(null),[newTask,setNewTask]=useState<PersonalTask|null>(null),[schedule,setSchedule]=useState<{id:string;day:string}|null>(null);
 const [receipt,setReceipt]=useState<{undo:TaskUndo|null;text:string;completed:boolean}|null>(null),[paused,setPaused]=useState(false),[error,setError]=useState('');
 useEffect(()=>{if(paused)finishRef.current?.focus({preventScroll:true});},[paused]);
 const readChecklists=useCallback(()=>{try{const raw=appStorage.getItem(CHECKLIST_KEY);const value=raw===null?emptyChecklists():JSON.parse(raw);if(!validChecklistRecord(value))throw new Error();setChecklists(value);setChecklistError(false);}catch{setChecklists(null);setChecklistError(true);}},[]);
 useEffect(()=>{if(!props.ready)return;readChecklists();return subscribeAppStorage(key=>{if(key===CHECKLIST_KEY)readChecklists();});},[props.ready,readChecklists]);
 const energy=energySkipped?null:props.energy;
 const plan=useMemo(()=>dayPlan({values:life.values,tasks:props.items,checklists,now:props.now,conflicts:life.conflicts,minutes,energy,hidden,selected,rotation,useHistory:props.useHistory,feedback:choices,profile:props,requested:requestedScope===requestScope}),[life.values,life.conflicts,props.items,checklists,props.now,minutes,energy,hidden,selected,rotation,props.useHistory,props.focusArea,props.supportStyle,choices,requestedScope,requestScope]);
 const light=diary.light.on&&diary.light.day===plan.day;
 const activeTask=props.items.find(item=>item.id===taskStep&&!item.done&&!item.deletedAt&&!item.archivedAt&&item.promoted);
 useEffect(()=>{if(taskStep&&!activeTask)setTaskStep(null);},[taskStep,activeTask]);
 useEffect(()=>{setMode('browse');setHidden([]);setSelected(null);setRotation(0);setPaused(false);setReceipt(null);setSchedule(null);setTaskStep(null);setSessionFeedback([]);setFeedbackMessage('');},[plan.day]);
 const savePreferences=(value:DayPreferences)=>{if(!life.ready||life.conflicts.diary||!life.set('diary',{...diary,dayPlan:value,updatedAt:Date.now()})){setError('Chưa lưu được lựa chọn. Thử lại sau khi kiểm tra bản lưu.');return false;}setError('');return true;};
 const feedback=(kind:string,choice:DayFeedbackChoice['choice'])=>{const next=recordDayFeedback(prefs,kind,choice);if(remember&&!savePreferences(next))return;setSessionFeedback(recordDayFeedback({feedback:sessionFeedback},kind,choice).feedback);setSelected(null);setRotation(0);setFeedbackMessage(remember?'Đã nhớ lựa chọn gần nhất cho loại gợi ý này.':'Đã dùng lựa chọn cho lần mở Hôm nay này.');};
 const commit=(action:TaskAction,text:string,completed=false)=>{
  try{const undo=commitDayTask(props.items,action,props.onChange);setError('');setReceipt({undo,text,completed});if(completed)setPaused(true);props.notify(text);return true;}catch(cause){setError((cause as Error).message);return false;}
 };
 const open=(action:DayAction)=>{setError('');if(action.kind==='task')setTaskStep(action.recordId||null);else props.onOpen(action);};
 const addTask=()=>{setError('');setNewTask({id:`capture-${createRecordId()}`,text:'',createdAt:new Intl.DateTimeFormat('vi-VN',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Ho_Chi_Minh'}).format(props.now),promoted:true,done:false,source:'Hôm nay'});};
 const startAnother=()=>{setRequestedScope(requestScope);setPaused(false);setSelected(null);setRotation(0);};
 const hero=plan.hero as DayAction|null;
 const due=plan.candidates.find(action=>action.score>=90) as DayAction|undefined;
 const dateLabel=new Intl.DateTimeFormat('vi-VN',{weekday:'short',day:'numeric',month:'numeric',timeZone:'Asia/Ho_Chi_Minh'}).format(props.now);
 const renderCompact=(action:DayAction,resume=false)=>{const Icon=icons[action.kind]||ListChecks;return <button className={`day-action-mini kind-${action.kind}`} key={action.id} onClick={()=>{if(resume)open(action);else{setSelected(action.id);setRotation(0);}}}><span className="day-action-mini-icon"><Icon size={22}/></span><span className="day-action-mini-copy"><small>{action.source}{resume?' · đang dở':''}</small><strong>{action.title}</strong><span>{action.reason}</span>{action.progress&&<span className="day-action-progress" role="progressbar" aria-label="Mục đã kiểm tra" aria-valuenow={action.progress.done} aria-valuemin={0} aria-valuemax={action.progress.total}><i style={{width:`${action.progress.done/action.progress.total*100}%`}}/></span>}</span><span className="day-action-mini-label">{resume?'Mở tiếp':'Chọn'}</span></button>;};
 if(!props.ready)return <p role="status">Đang mở Hôm nay…</p>;
 return <div className="day-action-view">
  <div className="day-action-date"><span><Sun size={18}/>{dateLabel}</span><button onClick={props.onOpenTasks}><ListTodo size={16}/>Xem Việc</button></div>
  <DayReliefView mode={mode} showTools={!hero||paused||plan.awaitingRequest} onMode={value=>{setMode(value);if(value==='help')startAnother();else setRequestedScope(null);}} onOpen={props.onOpen} onCapture={props.onCapture} notify={props.notify}>{mode==='browse'&&due&&<button className="day-saved-date" onClick={()=>open(due)}><CalendarDays size={18}/><span><small>Mốc bạn đã đặt · {due.source}</small><strong>{due.title}</strong><span>{due.reason}</span></span><span>Xem lại</span></button>}</DayReliefView>
  {mode==='help'&&<details className="day-context">
   <summary><span><Clock3 size={17}/><span><small>Nhịp lúc này</small><strong>{minutes?`${minutes} phút`:'Chưa chọn thời gian'} · {energy==='low'?'Ít sức':energy==='high'?'Còn sức':energy==='medium'?'Vừa sức':'Chưa chọn mức sức'}</strong></span></span><Settings2 size={20}/></summary>
   <div className="day-context-row"><span><Clock3 size={16}/>Thời gian</span><div className="day-choice" role="group" aria-label="Thời gian bạn muốn dành">{[2,5,10].map(value=><button key={value} aria-pressed={minutes===value} onClick={()=>{setMinutes(value);setRotation(0);}}>{value} phút</button>)}<button className="day-choice-skip" aria-label="Bỏ qua lựa chọn thời gian" aria-pressed={minutes===null} onClick={()=>setMinutes(null)}><X size={15}/></button></div></div>
   <div className="day-context-row"><span><Leaf size={16}/>Mức sức</span><div className="day-choice" role="group" aria-label="Nhịp bạn muốn chọn">{([['low','Ít sức'],['medium','Vừa sức'],['high','Còn sức']] as const).map(([value,label])=><button key={value} aria-pressed={energy===value} onClick={()=>{setEnergySkipped(false);props.onEnergy(value);setRotation(0);}}>{label}</button>)}<button className="day-choice-skip" aria-label="Bỏ qua lựa chọn mức sức" aria-pressed={energySkipped} onClick={()=>setEnergySkipped(true)}><X size={15}/></button></div></div>
   <div className="day-profile-setting"><div><small>Hồ sơ hành động</small><strong>{plan.profile.focus||'Không ưu tiên chủ đề'} · {plan.profile.styleLabel||'Cách hỗ trợ mặc định'}</strong><p>{props.useHistory?(plan.profile.detail?`${plan.profile.detail}. Chỉ ưu tiên nhẹ khi có nội dung phù hợp.`:'Bạn chưa chọn chủ đề ưu tiên.'):'Đã tắt dùng lịch sử. Không dùng chủ đề đã lưu để ưu tiên gợi ý.'}</p></div><button onClick={props.onProfile}><Settings2 size={16}/>Chỉnh</button></div>
   <p>{plan.gentle?'Giữ trước mắt một bước nhỏ thôi.':plan.limit===2?'Một bước chính và một lựa chọn khác.':'Một bước chính, tối đa hai lựa chọn khác.'} Đây không phải chỉ tiêu cần hoàn thành.</p>
   <button className="day-context-pick" onClick={props.onChooseLight}><ListTodo size={16}/>{light?'Đổi việc nhịp nhẹ':'Tự chọn việc hôm nay'}</button>
   <div className="day-memory-setting"><label><input type="checkbox" checked={remember} disabled={!props.useHistory} onChange={event=>{if(savePreferences(rememberDayFeedback(prefs,event.target.checked))){setSessionFeedback([]);setFeedbackMessage(event.target.checked?'Đã bật nhớ các phản hồi bạn chọn từ lúc này.':'Đã tắt nhớ và xoá phản hồi đã lưu.');}}}/><span>Nhớ phản hồi của tôi<small>{props.useHistory?'Chỉ nhớ lựa chọn gần nhất theo loại gợi ý. Bạn có thể tắt và xoá.':'Đã tắt dùng lịch sử trong Hồ sơ. Chỉ áp dụng phản hồi trong lần mở này.'}</small></span></label><p>{remember?`Lưu cùng Nhật ký & Lịch theo lựa chọn hiện tại: ${life.consent.diary?'tài khoản':'thiết bị này'}.`: 'Mặc định không lưu phản hồi cho lần sau.'} Việc và lời nhắc đến hạn giữ mức ưu tiên.</p>{(prefs.remember||prefs.feedback.length>0)&&<button onClick={()=>{if(savePreferences(rememberDayFeedback(prefs,false))){setSessionFeedback([]);setFeedbackMessage('Đã tắt nhớ và xoá phản hồi đã lưu.');}}}>Tắt nhớ & xoá phản hồi</button>}</div>
   {prefs.feedback.length>0&&<ul className="day-memory-list" aria-label="Phản hồi đã chọn nhớ">{prefs.feedback.map(entry=><li key={entry.kind}><span>{DAY_FEEDBACK_LABELS[entry.kind as keyof typeof DAY_FEEDBACK_LABELS]} · {entry.choice==='helpful'?'Hữu ích':'Ít phù hợp'}</span><button aria-label={`Xoá phản hồi ${DAY_FEEDBACK_LABELS[entry.kind as keyof typeof DAY_FEEDBACK_LABELS]}`} onClick={()=>{if(savePreferences({...prefs,feedback:prefs.feedback.filter(f=>f.kind!==entry.kind)})){setSessionFeedback(current=>current.filter(f=>f.kind!==entry.kind));setFeedbackMessage('Đã xoá phản hồi này.');}}}><X size={15}/></button></li>)}</ul>}
  </details>}
  {mode==='help'&&plan.profile.style==='on-request'&&!plan.awaitingRequest&&!paused&&<button className="day-request-hide" onClick={()=>{setMode('browse');setRequestedScope(null);setSelected(null);setRotation(0);}}>Về khám phá nhẹ</button>}
  {error&&<p className="day-action-error" role="alert">{error}</p>}
  {feedbackMessage&&<p className="day-feedback-message" role="status">{feedbackMessage}<button aria-label="Ẩn trạng thái phản hồi" onClick={()=>setFeedbackMessage('')}><X size={14}/></button></p>}
  {receipt&&<div className="day-action-receipt" role="status"><CheckCircle2 size={18}/><span>{receipt.text}</span>{receipt.undo&&<button onClick={()=>{try{const next=undoTaskAction(props.items,receipt.undo!);if(!props.onChange(next))throw new Error('Chưa lưu được thao tác hoàn tác.');setReceipt(null);setPaused(false);setError('');}catch(cause){setError((cause as Error).message);}}}><RotateCcw size={15}/>Hoàn tác</button>}</div>}
  {mode==='help'&&(paused?<section className="day-finish" ref={finishRef} tabIndex={-1} aria-label="Bạn có thể dừng ở đây"><span className="day-finish-symbol"><Check size={26}/></span><div><h3>{receipt?.completed?'Đã ghi nhận việc này.':'Đã cất lại phần đang làm.'}</h3><p>Phần còn lại vẫn được giữ để bạn xem khi cần.</p></div><button onClick={()=>setMode('browse')}>Xem một chút điều hay</button>{receipt?.completed&&<DayFeedback kind="task" feedback={choices} remember={remember} onChoice={feedback}/>}</section>:<>
   {plan.awaitingRequest?<section className="day-request-card"><span className="day-request-symbol"><MessageCircle size={25}/></span><div><span className="day-next-kicker">Theo cách hỗ trợ trong Hồ sơ</span><h3>Gợi ý khi bạn cần.</h3><p>Chạm để xem một bước phù hợp lúc này. Bạn vẫn có thể mở Việc, kế hoạch và nhật ký bên dưới.</p></div><button onClick={startAnother}><Plus size={18}/>Xem gợi ý cho lúc này</button></section>:hero?(()=>{
    const Icon=icons[hero.kind]||ListTodo,detail=firstStep(hero,props.items,life.values.home,plan.gentle,plan.profile.style||'gentle'),value=dayActionValue(hero,props.items);
    const labels:Record<string,string>={task:'Mở việc này',checklist:'Xem phần đang dở',writing:'Sửa bản nháp',packing:'Mở đúng món đồ',reminder:'Xem lời nhắc',home:'Xem góc này',money:'Xem các khoản',shopping:'Mở danh sách'};
    return <section className={`day-next-card kind-${hero.kind}`} key={hero.id} aria-label="Bước tiếp theo">
     <header><span className="day-next-kicker"><Sun size={16}/>{plan.profile.style==='facts'?'Nội dung đã ghi':'Từ nội dung của bạn'}</span><span className="day-next-source"><Icon size={15}/>{hero.source}</span></header>
     {hero.projectTitle&&<div className="day-project-path"><Link2 size={16}/><span>Bước {hero.projectStep}/{hero.projectTotal} · {hero.projectTitle}</span></div>}
     {plan.profile.style!=='facts'&&<ContextArtwork action={hero}/>}<h3>{hero.title}</h3><div className="day-benefit"><small>{value.label}</small><p>{value.text}</p></div><p className="day-next-reason">{hero.reason}</p>
     {hero.focusMatch&&<p className="day-profile-reason"><Settings2 size={13}/>Theo Hồ sơ hành động · {hero.focusMatch}</p>}
     {hero.progress&&<div className="day-progress-block"><span><strong>{hero.progress.done}<small>/{hero.progress.total}</small></strong><span>{hero.source==='Khảo sát'?'mục đã trả lời':'mục đã kiểm tra'}</span></span><div className="day-next-progress" role="progressbar" aria-label={hero.source==='Khảo sát'?'Mục đã trả lời':'Mục đã kiểm tra'} aria-valuenow={hero.progress.done} aria-valuemin={0} aria-valuemax={hero.progress.total}><i style={{width:`${hero.progress.done/hero.progress.total*100}%`}}/></div></div>}
     {detail.step&&<details className="day-next-definition day-first-step"><summary>{plan.profile.style==='facts'?'Mục chưa kiểm tra':'Nếu muốn bắt đầu'}</summary><p>{detail.step}</p></details>}
     {detail.done&&<details className="day-next-definition"><summary>{plan.profile.style==='brief'?'Kết quả bạn đã ghi':hero.kind==='reminder'?'Phân biệt xem và làm':'Thế nào là đủ?'}</summary><p>{detail.done}</p></details>}
     <button className="day-next-primary" onClick={()=>open(hero)}><Icon size={19}/>{labels[hero.kind]||hero.label}</button>
     <footer><button disabled={plan.candidates.length<2} onClick={()=>{setSelected(null);setRotation(plan.candidates.findIndex(action=>action.id===hero.id)+1);}}><Shuffle size={16}/>Xem gợi ý khác</button><button onClick={()=>{setHidden(current=>[...current,hero.id]);setSelected(null);setRotation(0);}}>Ẩn gợi ý này</button></footer>
     <DayFeedback kind={hero.kind} feedback={choices} remember={remember} onChoice={feedback}/>
    </section>;
   })():<section className="day-empty-card"><span className="day-empty-sticker"><img src="/tro-ly-mascot-transparent.webp" alt="" width={72} height={82}/></span><span className="day-next-kicker">Bắt đầu từ điều của bạn</span><h3>{plan.hiddenCount?'Bạn đã để các gợi ý sang bên.':light?'Chọn việc cho nhịp nhẹ.':'Chưa có bước nào cho lúc này.'}</h3><p>{plan.hiddenCount?'Các mục gốc vẫn được giữ, không bị xoá.':light?'Danh sách Việc của bạn vẫn nguyên vẹn.':'Thêm một việc cụ thể, hoặc chỉ ghi lại điều muốn nhớ.'}</p><button className="day-next-primary" onClick={light&&!plan.hiddenCount?props.onChooseLight:addTask}><Plus size={19}/>{light&&!plan.hiddenCount?'Chọn việc':'Thêm một việc'}</button></section>}
   {plan.supports.length>0&&<details className="day-action-options day-more-options"><summary>Xem các lựa chọn khác<Plus size={17}/></summary>{(plan.supports as DayAction[]).map(action=>renderCompact(action))}</details>}
   {plan.resume.length>0&&<details className="day-action-resume"><summary><strong>Tiếp chỗ đang dở</strong><span>{plan.resume.length} nội dung · tiến độ được giữ</span><Plus size={17}/></summary>{(plan.resume as DayAction[]).map(action=>renderCompact(action,true))}</details>}
  </>)}
  {(plan.hiddenCount>0||light)&&<div className="day-hidden-actions">{plan.hiddenCount>0&&<button onClick={()=>{setHidden([]);setRotation(0);}}>Hiện lại {plan.hiddenCount} gợi ý</button>}{light&&<><button onClick={props.onChooseLight}>Đổi việc nhịp nhẹ</button><button onClick={()=>life.set('diary',{...diary,light:{...diary.light,on:false},updatedAt:Date.now()})}>Xem mọi việc</button></>}</div>}
  {mode==='help'&&hero&&!paused&&!plan.awaitingRequest&&<DayReliefTools onOpen={props.onOpen}/>}
  {mode==='help'&&checklistError&&<p className="day-action-error">Chưa đọc được tiến độ checklist. Bản gốc không bị thay đổi.</p>}
  {mode==='help'&&<div className="day-capture-actions"><button onClick={addTask}><span><Plus size={22}/></span><strong>Thêm việc đã chọn</strong><small>Điều bạn muốn làm</small></button><button onClick={props.onCapture}><span><FileText size={21}/></span><strong>Cất một ghi chú</strong><small>Xem lại khi cần</small></button></div>}
  <DayProjectsView items={props.items} day={plan.day} onGoal={props.onGoal} onOpenTask={id=>{setError('');setTaskStep(id);}}/>
  <DayClosingView key={plan.day} items={props.items} now={props.now} paused={paused} onJournal={props.onJournal} onRest={()=>setPaused(true)} onMove={id=>{setError('');setSchedule({id,day:shiftDay(plan.day,1)});}}/>
  <button className="day-all-tasks" onClick={props.onOpenTasks}><ListTodo size={18}/>Mở toàn bộ Việc</button>
  {activeTask&&<LifeDialog title="Xem lại việc của bạn" initialFocus="panel" onClose={()=>setTaskStep(null)} className="day-step-dialog"><span className="day-dialog-source"><ListTodo size={17}/>Việc của bạn</span><h2>{activeTask.text}</h2>{activeTask.dueOn&&<p className="day-dialog-date"><CalendarDays size={16}/>{activeTask.dueOn===plan.day?'Dự kiến hôm nay':`Dự kiến ${displayDay(activeTask.dueOn)}`}</p>}{activeTask.notes&&<p className="day-dialog-notes">{activeTask.notes}</p>}<div className="day-dialog-boundary"><Clock3 size={20}/><p>{mode==='help'&&plan.budget?`Dành ${plan.budget} phút cho phần bạn chọn. Thời gian này không phải ước tính để làm xong cả việc.`:'Bạn có thể chỉ xem lại, hoặc chọn một phần phù hợp để làm.'}</p></div><div className="life-actions"><button className="life-primary" onClick={()=>{if(commit({type:'complete',id:activeTask.id},'Đã ghi nhận việc hoàn thành.',true))setTaskStep(null);}}><Check size={18}/>Đã làm xong</button><button className="life-secondary" onClick={()=>{setSchedule({id:activeTask.id,day:shiftDay(plan.day,1)});setTaskStep(null);}}><CalendarDays size={17}/>Chọn ngày khác</button></div><button className="life-text-button" onClick={()=>{const action:DayAction={id:`task:${activeTask.id}`,recordId:activeTask.id,kind:'task',appId:'tasks',title:activeTask.text,source:'Việc',label:'Chi tiết',reason:''};setTaskStep(null);props.onOpen(action);}}>Chi tiết & chỉnh sửa</button><p className="life-caption">Chỉ đánh dấu xong sau khi bạn đã thực hiện, không phải khi mở thẻ.</p>{error&&<p className="day-action-error" role="alert">{error}</p>}</LifeDialog>}
  {newTask&&<LifeDialog title="Thêm một việc" onClose={()=>setNewTask(null)} initialFocus="field" className="task-capture-editor"><label>Việc bạn muốn làm<textarea autoFocus rows={2} maxLength={500} value={newTask.text} onChange={event=>setNewTask({...newTask,text:event.target.value})} placeholder="Ví dụ: hỏi chủ trọ về vòi nước"/></label><details className="life-details task-optional-fields"><summary>Thêm ghi chú hoặc ngày · tuỳ chọn</summary><label>Điều muốn gỡ bớt / ghi chú<textarea rows={2} maxLength={1000} value={newTask.notes||''} onChange={event=>setNewTask({...newTask,notes:event.target.value})} placeholder="Một kết quả cụ thể bạn muốn đạt"/></label><label>Ngày dự kiến · tuỳ chọn<input type="date" value={newTask.dueOn||''} onChange={event=>setNewTask({...newTask,dueOn:event.target.value})}/></label></details><p className="life-caption">Lưu vào Việc. Không tự bật thông báo.</p><button className="life-primary full" disabled={!newTask.text.trim()} onClick={()=>{if(commit({type:'save',item:newTask},'Đã thêm vào Việc.')){setSelected(`task:${newTask.id}`);setHidden([]);setPaused(false);setNewTask(null);}}}><Plus size={18}/>Thêm vào Việc</button>{error&&<p className="day-action-error" role="alert">{error}</p>}</LifeDialog>}
  {schedule&&<LifeDialog title="Chọn ngày khác" onClose={()=>setSchedule(null)}><p>{props.items.find(item=>item.id===schedule.id)?.text}</p><label>Ngày dự kiến mới<input type="date" min={plan.day} value={schedule.day} onChange={event=>setSchedule({...schedule,day:event.target.value})}/></label><p className="life-caption">Chỉ đổi ngày của việc này. Không tạo bản sao, không bật thông báo.</p><button className="life-primary full" disabled={!schedule.day||schedule.day<plan.day} onClick={()=>{if(commit({type:'schedule',id:schedule.id,dueOn:schedule.day},`Đã đổi ngày sang ${displayDay(schedule.day)}.`))setSchedule(null);}}>Xác nhận đổi ngày</button>{error&&<p className="day-action-error" role="alert">{error}</p>}</LifeDialog>}
 </div>;
}
