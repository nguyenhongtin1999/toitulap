'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {ArrowUpRight,BarChart3,BriefcaseBusiness,Check,ChevronRight,Clock3,ExternalLink,GraduationCap,MapPin,Moon,Settings2,SlidersHorizontal,Sun,Sunrise,Sunset,Timer,Trash2,X} from 'lucide-react';
import {LifeDialog} from './life-dialog';
import {ControlMusicPlayer} from './control-music-player';
import {TodaySuggestionCard} from './today-suggestion-card';
import {TodayBoldHero,TodayBoldIllustration} from './today-bold';
import {RHYTHM_PHASES,RHYTHM_QUESTIONS,rhythmStats} from '../lib/day-rhythm.mjs';
import type {DayRhythm,RhythmAnswer,RhythmContext,RhythmCountdown,RhythmSettings} from '../lib/day-rhythm-types';
import type {TodayFeature} from '../content/today-content';
import type {RhythmGuide} from '../content/today-rhythm';
import type {DayAction} from './day-action-view';

type SaveAnswer=(question:string,answer:string,baseline:string|null,food?:string)=>boolean;
const phaseIcon=(phase:string)=>['overnight','winddown','dayrest'].includes(phase)?Moon:phase==='early'?Sunrise:phase==='homeward'?Sunset:Sun;
const answerLabel=(row:RhythmAnswer)=>RHYTHM_QUESTIONS.find(q=>q.id===row.question)?.options.find(([id])=>id===row.answer)?.[1]||'Đã bỏ qua';
const questionLabel=(id:string)=>({breakfast:'Bữa sáng',lunch:'Bữa trưa',dinner:'Bữa tối','sleep-quality':'Cảm nhận giấc ngủ','sleep-duration':'Khoảng thời lượng ngủ','night-intent':'Nhịp giữa đêm',afternoon:'Buổi chiều',evening:'Buổi tối',workday:'Nhịp học / làm',rest:'Khoảng nghỉ',movement:'Cách di chuyển','evening-actual':'Buổi tối đã diễn ra'}[id]||id);
const shortDate=(day:string)=>new Intl.DateTimeFormat('vi-VN',{day:'numeric',month:'numeric',timeZone:'Asia/Ho_Chi_Minh'}).format(new Date(day+'T12:00:00+07:00'));

export function RhythmHeader({context,preview,dateLabel,revision,onPreview,onSettings,onRefresh}:{context:RhythmContext;preview:string|null;dateLabel:string;revision:number;onPreview:(phase:string|null)=>void;onSettings:()=>void;onRefresh:()=>void}){
 return <section className="rhythm-intro" aria-label="Gợi ý theo nhịp 24 giờ">
  <div className="rhythm-clockline"><span><Clock3 size={15}/><time dateTime={context.day+'T'+context.time+':00+07:00'}>{context.time}</time><small>Giờ Việt Nam · {dateLabel}</small></span><button onClick={onSettings} aria-label="Chỉnh giờ sinh hoạt"><Settings2 size={17}/><span>Giờ sinh hoạt</span></button></div>
  <TodayBoldHero context={context} preview={preview} revision={revision} onRefresh={onRefresh}/>
  <RhythmRail context={context} preview={preview} onPreview={onPreview}/>
 </section>;
}

/** Dải khung giờ để xem thử gợi ý của khung khác; dùng chung cho đầu trang cũ và bản Bento Sống. */
export function RhythmRail({context,preview,onPreview}:{context:RhythmContext;preview:string|null;onPreview:(phase:string|null)=>void}){
 const rail=useRef<HTMLDivElement>(null),[edges,setEdges]=useState({left:false,right:true});
 const measure=()=>{const el=rail.current;if(el)setEdges({left:el.scrollLeft>2,right:el.scrollLeft+el.clientWidth<el.scrollWidth-2});};
 useEffect(()=>{const el=rail.current;if(!el)return;measure();const observer=new ResizeObserver(measure);observer.observe(el);return()=>observer.disconnect();},[]);
 useEffect(()=>{const el=rail.current,chosen=el?.querySelector<HTMLElement>('button[aria-pressed="true"]');if(el&&chosen){const motion=window.matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.reduceMotion==='true';el.scrollTo({left:Math.max(0,chosen.offsetLeft-el.clientWidth/2+chosen.offsetWidth/2),behavior:motion?'instant':'smooth'});}measure();},[context.clockPhase,preview]);
 return <>
  <div className="rhythm-rail-wrap" data-left={edges.left||undefined} data-right={edges.right||undefined}><div ref={rail} className="rhythm-rail" role="group" aria-label="Xem gợi ý theo khung giờ" onScroll={measure}>{RHYTHM_PHASES.map(part=>{const selected=(preview||context.clockPhase)===part.id,Icon=phaseIcon(part.id);return <button key={part.id} aria-pressed={selected} onClick={()=>onPreview(part.id===context.clockPhase?null:part.id)}><Icon size={17} aria-hidden="true"/><span>{part.short}</span><b>{part.sample}</b>{part.id===context.clockPhase&&<i aria-label="Khung giờ hiện tại"/>}</button>;})}</div></div>
  {preview&&<button className="rhythm-back-now" onClick={()=>onPreview(null)}><Clock3 size={15}/>Về khung hiện tại<ChevronRight size={15}/></button>}
 </>;
}

export function RhythmCountdownCard({countdown,onOpen}:{countdown:RhythmCountdown;onOpen:(action:DayAction)=>void}){
 const seconds=countdown.departure?countdown.prepareRemaining:countdown.remaining;
 return <article className="rhythm-countdown"><span className="rhythm-timer-icon"><Timer size={23}/></span><div><small>{countdown.source}</small><strong>{countdown.departure&&seconds===0?'Đến giờ xuất phát bạn chọn':`Còn ${seconds<60?'dưới 1':Math.ceil(seconds/60)} phút${countdown.departure?' để chuẩn bị':''}`}</strong><p>{countdown.departure?'Đi lúc '+countdown.departure+' · ':''}{countdown.title} · {countdown.time}</p><button onClick={()=>onOpen(countdown.action)}>{countdown.action.label}<ArrowUpRight size={16}/></button></div></article>;
}

export function RhythmIdeas({features,onOpen}:{features:TodayFeature[];onOpen:(action:DayAction)=>void}){
 if(!features.length)return null;
 return <section className="rhythm-ideas" aria-label="Thêm lựa chọn cho khung này"><div className="today-section-heading"><h3>Cũng hợp lúc này</h3></div><div className="rhythm-idea-grid">{features.map(feature=><TodaySuggestionCard key={feature.key} feature={feature} onOpen={onOpen}/>)}</div></section>;
}

export function RhythmMoreIdeas({features,onOpen}:{features:TodayFeature[];onOpen:(action:DayAction)=>void}){
 if(!features.length)return null;
 return <section className="rhythm-more" aria-label="Các gợi ý còn lại trong khung giờ"><div className="today-section-heading"><h3>Thêm một chút hay</h3><span>Chọn điều hợp mình</span></div><div className="rhythm-more-list">{features.map(feature=><TodaySuggestionCard key={feature.key} feature={feature} onOpen={onOpen}/>)}</div></section>;
}

export function RhythmPulse({rhythm,day,question,onSave,onStats,onSettings,disabled,storageLabel}:{rhythm:DayRhythm;day:string;question:string;onSave:SaveAnswer;onStats:()=>void;onSettings:()=>void;disabled:boolean;storageLabel:string}){
 const [editing,setEditing]=useState(false),[extra,setExtra]=useState<string|null>(null),[food,setFood]=useState(''),[foodOpen,setFoodOpen]=useState(false),[pending,setPending]=useState<string|null>(null);
 const qid=extra||question,q=RHYTHM_QUESTIONS.find(row=>row.id===qid)!,row=rhythm.answers.find(value=>value.day===day&&value.question===qid);
 const baseline=row?JSON.stringify(row):null;
 const answered=!!row&&!editing;
 const save=(answer:string)=>{if(onSave(qid,answer,baseline)){setEditing(false);setFoodOpen(false);setFood('');setPending(null);}else setPending(answer);};
 const meal=['breakfast','lunch','dinner'].includes(qid);
 return <section className="rhythm-pulse" aria-label="Ghi nhịp ngày, tuỳ chọn">
  <div className="rhythm-pulse-top"><span><span className="rhythm-paper-dot"/>GHI CHO MÌNH</span><button onClick={onStats}><BarChart3 size={16}/>Xem lại</button></div>
  {!rhythm.settings.questions?<div className="rhythm-pulse-paused"><strong>Góc này theo ý bạn.</strong><p>Câu hỏi ngắn đang tắt. Bạn vẫn xem lại được những lần đã ghi.</p><button onClick={onSettings}>Tuỳ chỉnh câu hỏi<Settings2 size={15}/></button></div>:<>
   <div className="today-bold-pulse-heading"><h3>{q.title}</h3><TodayBoldIllustration kind={meal?'meal':qid.startsWith('sleep')||qid==='rest'?'rest':'work'}/></div>
   {answered?<><p className="rhythm-answer-receipt"><Check size={17}/>{row.answer==='skip'?'Đã bỏ qua câu này.':answerLabel(row)}{row.food&&<span> · {row.food}</span>}</p><div className="rhythm-pulse-links"><button disabled={disabled} onClick={()=>{setEditing(true);setPending(null);setFood(row.food||'');}}>Chọn lại</button>{meal&&row.answer==='eaten'&&<button disabled={disabled} onClick={()=>{setFood(row.food||'');setFoodOpen(value=>!value);}}>{row.food?'Sửa món đã ăn':'Ghi món đã ăn'}</button>}</div></>:<><p className="rhythm-pulse-note">{q.note}</p><div className="rhythm-answer-options" role="group" aria-label={q.title}>{q.options.map(([answer,label])=><button key={answer} disabled={disabled} aria-pressed={(pending||row?.answer)===answer} onClick={()=>save(answer)}>{label}</button>)}</div><div className="rhythm-pulse-links"><button disabled={disabled} onClick={()=>save('skip')}>Bỏ qua câu này</button>{editing&&<button onClick={()=>{setEditing(false);setPending(null);}}>Giữ câu đã ghi</button>}</div>{pending&&<p className="rhythm-storage-note" role="status">Lựa chọn chưa lưu. Chạm lại để thử lưu sau khi xử lý lỗi bản dữ liệu.</p>}</>}
   {foodOpen&&row?.answer==='eaten'&&<form className="rhythm-food-form" onSubmit={event=>{event.preventDefault();if(onSave(qid,'eaten',baseline,food)){setFoodOpen(false);}}}><label>Món đã ăn <span>(không bắt buộc)</span><input maxLength={80} value={food} onChange={e=>setFood(e.target.value)} placeholder="Ví dụ: bánh mì trứng"/></label><div><button type="button" onClick={()=>setFoodOpen(false)}>Để sau</button><button disabled={disabled} type="submit">Lưu món<Check size={15}/></button></div></form>}
   <div className="rhythm-pulse-extra">{extra?<button onClick={()=>{setExtra(null);setEditing(false);setFoodOpen(false);setPending(null);}}>Về câu trong khung này</button>:qid!=='sleep-quality'&&<button onClick={()=>{setExtra('sleep-quality');setEditing(false);setFoodOpen(false);setPending(null);}}>Ghi cảm nhận giấc ngủ<Moon size={14}/></button>}{qid==='sleep-quality'&&answered&&row.answer!=='skip'&&<button onClick={()=>{setExtra('sleep-duration');setEditing(false);setFoodOpen(false);setPending(null);}}>Ghi khoảng thời lượng ngủ<Clock3 size={14}/></button>}</div>
  </>}
  <p className="rhythm-storage-note">{disabled?'Bản lưu Nhật ký đang cần đối chiếu. Lựa chọn mới chưa thể lưu.':storageLabel}</p>
 </section>;
}

/** All drawers use the existing dialog focus trap and a reduced-motion-aware exit. */
export function RhythmDialog({title,onClose,children,className=''}:{title:string;onClose:()=>void;children:ReactNode;className?:string}){
 const [closing,setClosing]=useState(false),timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);},[]);
 const close=()=>{if(closing||timer.current)return;if(window.matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.reduceMotion==='true'){onClose();return;}setClosing(true);timer.current=setTimeout(onClose,180);};
 return <LifeDialog title={title} onClose={close} closing={closing} initialFocus="panel" className={'rhythm-dialog today-bold-sheet '+className}>{children}</LifeDialog>;
}

export function RhythmSettingsDialog({value,onSave,onClose,storageLabel}:{value:RhythmSettings;onSave:(settings:RhythmSettings,baseline:string)=>boolean;onClose:()=>void;storageLabel:string}){
 return <RhythmDialog title="Giờ sinh hoạt" className="rhythm-settings-dialog" onClose={onClose}><RhythmSettingsForm value={value} onSave={onSave} onClose={onClose} storageLabel={storageLabel}/></RhythmDialog>;
}

export function RhythmSettingsForm({value,onSave,onClose,storageLabel}:{value:RhythmSettings;onSave:(settings:RhythmSettings,baseline:string)=>boolean;onClose:()=>void;storageLabel:string}){
 const [draft,setDraft]=useState<RhythmSettings>(()=>({...value,days:[...value.days]})),[commute,setCommute]=useState(String(value.commuteMinutes)),[error,setError]=useState('');
 const baseline=useRef(JSON.stringify(value));
 const profiles=[['general','Thông thường',Sun],['student','Đi học',GraduationCap],['worker','Đi làm',BriefcaseBusiness],['flexible','Linh hoạt',SlidersHorizontal],['night','Làm ca đêm',Moon]] as const;
 const change=<K extends keyof RhythmSettings>(key:K,next:RhythmSettings[K])=>setDraft(row=>({...row,[key]:next}));
 return <form className="rhythm-settings-form" onSubmit={e=>{e.preventDefault();if(!/^\d{1,3}$/.test(commute)||Number(commute)>180){setError('Thời gian di chuyển cần từ 0 đến 180 phút.');return;}if((draft.startAt&&draft.startAt===draft.endAt)||(draft.sleepAt&&draft.sleepAt===draft.wakeAt)){setError('Giờ bắt đầu và kết thúc cần khác nhau.');return;}if(onSave({...draft,commuteMinutes:Number(commute)},baseline.current))onClose();else setError('Chưa lưu được. Phần đang chỉnh vẫn được giữ để bạn thử lại.');}}>
  <div className="rhythm-settings-body">
   <p className="rhythm-settings-intro">Gợi ý theo giờ học, làm và nghỉ của bạn. Các giờ đều có thể để trống.</p>
   <fieldset className="rhythm-settings-group"><legend>Lịch thường ngày</legend><div className="rhythm-profile-options">{profiles.map(([id,label,Icon])=><button type="button" key={id} aria-pressed={draft.mode===id} onClick={()=>change('mode',id)}><Icon size={18} aria-hidden="true"/><span>{label}</span>{draft.mode===id&&<Check size={14} aria-hidden="true"/>}</button>)}</div></fieldset>
   <fieldset className="rhythm-settings-group"><legend>Giờ ngủ & thức</legend><div className="rhythm-time-fields">{([['wakeAt','Thức dậy',Sunrise],['sleepAt','Đi ngủ',Moon]] as const).map(([key,label,Icon])=><div className="rhythm-time-row" key={key}><label htmlFor={'rhythm-time-'+key}><Icon size={18} aria-hidden="true"/>{label}</label><div className="rhythm-time-control"><input id={'rhythm-time-'+key} type="time" value={draft[key]} onChange={e=>change(key,e.target.value)} aria-label={'Giờ '+label.toLowerCase()}/><button type="button" className="rhythm-clear-time" disabled={!draft[key]} aria-label={'Bỏ giờ '+label.toLowerCase()} onClick={()=>change(key,'')}><X size={16}/></button></div></div>)}</div></fieldset>
   <fieldset className="rhythm-settings-group"><legend>{draft.mode==='night'?'Giờ làm ca':draft.mode==='student'?'Giờ học':'Giờ học / làm'}</legend><div className="rhythm-time-fields">{([['startAt',draft.mode==='student'?'Có mặt ở lớp':draft.mode==='night'?'Bắt đầu ca':'Bắt đầu'],['endAt',draft.mode==='night'?'Kết thúc ca':'Kết thúc']] as const).map(([key,label])=><div className="rhythm-time-row" key={key}><label htmlFor={'rhythm-time-'+key}><Clock3 size={18} aria-hidden="true"/>{label}</label><div className="rhythm-time-control"><input id={'rhythm-time-'+key} type="time" value={draft[key]} onChange={e=>change(key,e.target.value)} aria-label={'Giờ '+label.toLowerCase()}/><button type="button" className="rhythm-clear-time" disabled={!draft[key]} aria-label={'Bỏ giờ '+label.toLowerCase()} onClick={()=>change(key,'')}><X size={16}/></button></div></div>)}</div>
    <div className="rhythm-days-title">Ngày áp dụng</div><div className="rhythm-weekdays" role="group" aria-label="Ngày áp dụng giờ học hoặc làm">{([['T2',1],['T3',2],['T4',3],['T5',4],['T6',5],['T7',6],['CN',0]] as const).map(([label,id])=><button type="button" key={id} aria-label={id===0?'Chủ nhật':'Thứ '+(id+1)} aria-pressed={draft.days.includes(id)} onClick={()=>change('days',draft.days.includes(id)?draft.days.filter(day=>day!==id):[...draft.days,id])}>{label}</button>)}</div>
    <p className="rhythm-caption">{draft.days.length?'Đếm ngược theo giờ và ngày bạn đã chọn.':'Chọn ngày để dùng đếm ngược trước giờ đi.'}{draft.mode==='night'?' Ca qua đêm tính theo ngày bắt đầu.':''}</p>
    <div className="rhythm-commute-row"><label htmlFor="rhythm-commute"><MapPin size={18} aria-hidden="true"/><span>Thời gian đi đường<small>Bạn tự ước tính</small></span></label><div className="rhythm-commute-control"><input id="rhythm-commute" type="number" min={0} max={180} inputMode="numeric" value={commute} onChange={e=>setCommute(e.target.value)}/><span>phút</span></div></div>
   </fieldset>
   <label className="rhythm-question-toggle"><span><strong>Câu hỏi ngắn trong ngày</strong><small>Ghi bữa ăn, khoảng nghỉ khi bạn muốn.</small></span><input type="checkbox" role="switch" aria-checked={draft.questions} checked={draft.questions} onChange={e=>change('questions',e.target.checked)}/><span className="rhythm-switch-track" aria-hidden="true"/></label>
   <p className="rhythm-settings-storage">{storageLabel}</p>
  </div>
  <div className="rhythm-settings-footer">{error&&<p className="rhythm-error" role="alert">{error}</p>}<div className="rhythm-settings-actions"><button type="button" onClick={onClose}>Huỷ</button><button type="submit" className="primary"><Check size={18}/>Lưu thay đổi</button></div></div>
 </form>;
}

export function RhythmStatsDialog({rhythm,day,onDelete,onClose}:{rhythm:DayRhythm;day:string;onDelete:(row:RhythmAnswer)=>boolean;onClose:()=>void}){
 const [window,setWindow]=useState<7|30>(7),[confirm,setConfirm]=useState<RhythmAnswer|null>(null),[error,setError]=useState(''),[archiveLimit,setArchiveLimit]=useState(30);
 const stats=rhythmStats(rhythm,day,window);
 const archive=[...rhythm.answers].sort((a,b)=>a.at-b.at);
 const metricLabels=[['rested','Khá ngon'],['light','Chập chờn'],['difficult','Khó ngủ'],['unsure','Chưa rõ']] as const;
 return <RhythmDialog title="Nhịp đã ghi" onClose={onClose}><div className="rhythm-sheet rhythm-stats"><div className="rhythm-stats-tabs" role="group" aria-label="Khoảng thống kê">{([7,30] as const).map(days=><button key={days} aria-pressed={window===days} onClick={()=>setWindow(days)}>{days} ngày</button>)}</div><p className="rhythm-caption">{shortDate(stats.start)} – {shortDate(day)} · {stats.recordedDays} ngày có câu trả lời. Ngày chưa ghi và câu đã bỏ qua không được tính là bữa bỏ hoặc giấc ngủ kém.</p>
  {!stats.total?<div className="rhythm-stats-empty"><BarChart3 size={32}/><h4>Chưa có nhịp để xem lại</h4><p>Trả lời một câu khi bạn muốn. Thống kê sẽ có dữ liệu từ những lần tự ghi.</p></div>:<>
   <section><h4>Bữa ăn đã ghi</h4><div className="rhythm-meal-table"><div><span>Bữa</span><span>Ăn rồi</span><span>Ăn sau</span><span>Bỏ bữa</span></div>{stats.meals.map(row=><div key={row.question}><strong>{questionLabel(row.question)}</strong><span>{row.total?row.eaten:'—'}</span><span>{row.total?row.later:'—'}</span><span>{row.total?row.skipped:'—'}</span></div>)}</div><p className="rhythm-caption">Số lần bạn chọn; “ăn sau” chưa có nghĩa là đã ăn. Không tính lượng ăn hoặc điểm dinh dưỡng.</p></section>
   <section><h4>Cảm nhận giấc ngủ <small>{stats.sleep.total} lần ghi</small></h4>{metricLabels.map(([key,label])=><div className="rhythm-stat-bar" key={key}><span>{label}</span><i aria-hidden="true"><b style={{width:(stats.sleep.total?stats.sleep[key]/stats.sleep.total*100:0)+'%'}}/></i><strong>{stats.sleep[key]}</strong></div>)}</section>
   <section><h4>Khoảng thời lượng ngủ</h4>{stats.durations.map(row=><div className="rhythm-duration-row" key={row.answer}><span>{row.label}</span><strong>{row.count} lần</strong></div>)}<p className="rhythm-caption">Thời lượng và cảm nhận được hỏi riêng. Đây là khoảng bạn ước tính, không phải số đo hay chẩn đoán.</p></section>
   <section><h4>Những lần gần đây</h4><div className="rhythm-recent">{stats.rows.slice(0,30).map(row=><div key={row.day+row.question}><span><small>{shortDate(row.day)} · {questionLabel(row.question)}</small><strong>{answerLabel(row)}{row.food?' · '+row.food:''}</strong></span><button aria-label={'Xoá bản ghi '+questionLabel(row.question)+' ngày '+shortDate(row.day)} onClick={()=>{setConfirm(row);setError('');}}><Trash2 size={17}/></button></div>)}</div><p className="rhythm-caption">Hiện tối đa 30 bản gần nhất trong khoảng đã chọn. Bản sao đầy đủ có trong phần lưu Nhật ký ở cuối trang.</p></section>
  </>}
  {!!rhythm.answers.filter(row=>row.day>=stats.start&&row.day<=day&&row.answer==='skip').length&&<details className="rhythm-skipped"><summary>Câu đã bỏ qua</summary>{rhythm.answers.filter(row=>row.day>=stats.start&&row.day<=day&&row.answer==='skip').map(row=><div key={row.day+row.question}><span>{shortDate(row.day)} · {questionLabel(row.question)}</span><button aria-label={'Xoá lần bỏ qua '+questionLabel(row.question)+' ngày '+shortDate(row.day)} onClick={()=>setConfirm(row)}><Trash2 size={16}/></button></div>)}</details>}
  {archive.length>0&&<details className="rhythm-archive"><summary>Quản lý toàn bộ {archive.length} bản ghi</summary><p className="rhythm-caption">Từ cũ đến mới, gồm cả câu bỏ qua. Bạn tự chọn từng bản để xoá; dữ liệu không tự bị dọn.</p><div className="rhythm-recent">{archive.slice(0,archiveLimit).map(row=><div key={row.day+row.question}><span><small>{shortDate(row.day)}/{row.day.slice(0,4)} · {questionLabel(row.question)}</small><strong>{answerLabel(row)}{row.food?' · '+row.food:''}</strong></span><button aria-label={'Xoá bản ghi cũ '+questionLabel(row.question)+' ngày '+row.day} onClick={()=>{setConfirm(row);setError('');}}><Trash2 size={17}/></button></div>)}</div>{archive.length>archiveLimit&&<button className="rhythm-archive-more" onClick={()=>setArchiveLimit(limit=>limit+30)}>Xem thêm 30 bản<ChevronRight size={16}/></button>}</details>}
  {confirm&&<div className="rhythm-delete-confirm" role="group" aria-label="Xác nhận xoá bản ghi"><strong>Xoá lần ghi này?</strong><p>{shortDate(confirm.day)} · {questionLabel(confirm.question)} · {answerLabel(confirm)}</p><div><button onClick={()=>setConfirm(null)}>Giữ lại</button><button onClick={()=>{if(onDelete(confirm)){setConfirm(null);setError('');}else setError('Chưa xoá được. Bản ghi được giữ lại.');}}>Xoá bản ghi</button></div></div>}{error&&<p className="rhythm-error" role="alert">{error}</p>}
 </div></RhythmDialog>;
}

export function RhythmGuideDialog({guide,onClose,onOpen}:{guide:RhythmGuide;onClose:()=>void;onOpen:(action:DayAction)=>void}){
 return <RhythmDialog title={guide.title} onClose={onClose}><div className="rhythm-sheet rhythm-guide"><img src={guide.photo} alt={guide.alt} width={600} height={400}/><p className="rhythm-guide-intro">{guide.intro}</p><ul>{guide.points.map((point,i)=><li key={point}><b>{i+1}</b><span>{point}</span></li>)}</ul>{guide.note&&<p className="rhythm-caption">{guide.note}</p>}{guide.source?<div className="rhythm-guide-sources"><span>Nguồn tham khảo · đối chiếu 06/10/2026</span>{guide.source.map(source=><a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.title}<ExternalLink size={14}/></a>)}</div>:<p className="rhythm-caption">Tôi Tự Lập biên tập · Gợi ý đời sống</p>}<div className="rhythm-sheet-actions"><button onClick={onClose}>Đã xem</button><button className="primary" onClick={()=>{onClose();onOpen(guide.action);}}>{guide.label}<ArrowUpRight size={17}/></button></div></div></RhythmDialog>;
}
export function RhythmMusicDialog({onClose}:{onClose:()=>void}){return <RhythmDialog title="Nhạc của bạn" onClose={onClose}><div className="uw-music-sheet"><ControlMusicPlayer initialLibraryOpen/></div></RhythmDialog>;}
