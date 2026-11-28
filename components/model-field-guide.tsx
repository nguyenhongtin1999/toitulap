'use client';
import {useEffect,useId,useRef,useState,type KeyboardEvent} from 'react';
import {ArrowUpRight,Bookmark,BookOpen,Check,ChevronLeft,ChevronRight,Copy,ExternalLink,Info,Layers,Pause,Play,RotateCcw} from 'lucide-react';
import {LifeDialog} from './life-dialog';
import {ModelGuideScene} from './model-guide-scenes';
import {MODEL_GUIDE_CHECKED,MODEL_GUIDE_LESSONS,MODEL_GUIDE_SOURCES,modelGuideLessons,type ModelGuideKind} from '../content/model-guides';
import {MODEL_GUIDE_BOOKMARKS_KEY,MODEL_GUIDE_BOOKMARKS_EVENT,readModelGuideBookmarks,toggleModelGuideBookmark} from '../lib/model-guide-bookmarks.mjs';
import './model-field-guide.css';

type Props={kind:ModelGuideKind;suspended?:boolean;still?:boolean;onOpenChange?:(open:boolean)=>void;onTool?:(target:string)=>void;toolLabel?:string};
const names={laundry:'máy giặt',wardrobe:'tủ quần áo',packing:'vali'},known=MODEL_GUIDE_LESSONS.map(l=>l.id);

/** Learning state is separate from all real-life records. Only an explicit bookmark writes a public lesson ID. */
export function ModelFieldGuide({kind,suspended=false,still=false,onOpenChange,onTool,toolLabel}:Props){
 const scope='mfg-'+useId().replace(/[^a-zA-Z0-9_-]/g,''),lessons=modelGuideLessons(kind);
 const [lessonId,setLessonId]=useState<string|null>(null),[step,setStep]=useState(0),[playing,setPlaying]=useState(false),[peek,setPeek]=useState(false),[saved,setSaved]=useState<string[]>([]),[savedOnly,setSavedOnly]=useState(false),[message,setMessage]=useState(''),[reduced,setReduced]=useState(false),[reader,setReader]=useState<HTMLDivElement|null>(null);
 const lesson=lessons.find(l=>l.id===lessonId)||null,active=!!lesson,visibleLessons=savedOnly?lessons.filter(l=>saved.includes(l.id)):lessons;
 const currentLesson=useRef(lessonId);currentLesson.current=lessonId;
 const close=()=>{currentLesson.current=null;setPlaying(false);setLessonId(null);setMessage('');};
 const select=(value:number)=>{setPlaying(false);setStep(Math.max(0,Math.min((lesson?.steps.length||1)-1,value)));setPeek(false);setMessage('');};
 const start=(id:string)=>{setPlaying(false);setStep(0);setPeek(false);setMessage('');setLessonId(id);};
 const togglePeek=()=>{setPlaying(false);setPeek(v=>!v);};
 const canPeek=lesson?.scene==='store'&&step!==1||lesson?.scene==='access'&&step!==1;
 const stepKey=(e:KeyboardEvent<HTMLElement>)=>{if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.nativeEvent.isComposing)return;if(e.key==='ArrowRight'){e.preventDefault();select(step+1);}else if(e.key==='ArrowLeft'){e.preventDefault();select(step-1);}};
 useEffect(()=>{onOpenChange?.(active);},[active,onOpenChange]);
 useEffect(()=>()=>onOpenChange?.(false),[onOpenChange]);
 useEffect(()=>()=>{currentLesson.current=null;},[]);
 useEffect(()=>{const body=reader?.closest<HTMLElement>('.life-editor-scroll-body');if(body)body.scrollTop=0;},[reader,lessonId,step]);
 useEffect(()=>{
  const read=()=>{try{setSaved(readModelGuideBookmarks(window.localStorage.getItem(MODEL_GUIDE_BOOKMARKS_KEY),known));}catch{setSaved([]);}};
  read();const storage=(e:StorageEvent)=>{if(e.key===MODEL_GUIDE_BOOKMARKS_KEY||e.key===null)read();};window.addEventListener('storage',storage);window.addEventListener(MODEL_GUIDE_BOOKMARKS_EVENT,read);
  return()=>{window.removeEventListener('storage',storage);window.removeEventListener(MODEL_GUIDE_BOOKMARKS_EVENT,read);};
 },[]);
 useEffect(()=>{const media=window.matchMedia('(prefers-reduced-motion: reduce)'),change=()=>{setReduced(media.matches);if(media.matches)setPlaying(false);};change();media.addEventListener('change',change);return()=>media.removeEventListener('change',change);},[]);
 useEffect(()=>{if(suspended||still)setPlaying(false);},[suspended,still]);
 useEffect(()=>{const change=()=>{if(document.hidden)setPlaying(false);};document.addEventListener('visibilitychange',change);return()=>document.removeEventListener('visibilitychange',change);},[]);
 useEffect(()=>{if(!reader||!active||typeof IntersectionObserver==='undefined')return;const observer=new IntersectionObserver(entries=>{if(!entries.some(e=>e.isIntersecting))setPlaying(false);},{threshold:.02});observer.observe(reader);return()=>observer.disconnect();},[reader,active]);
 useEffect(()=>{
  if(!lesson||!playing||reduced||still||suspended||document.hidden)return;
  const timer=window.setTimeout(()=>{if(step+1<lesson.steps.length){setStep(step+1);setPeek(false);if(step+2===lesson.steps.length)setPlaying(false);}else setPlaying(false);},6000);
  return()=>window.clearTimeout(timer);
 },[lesson,step,playing,reduced,still,suspended]);
 const bookmark=()=>{
  if(!lesson)return;
  try{const current=readModelGuideBookmarks(window.localStorage.getItem(MODEL_GUIDE_BOOKMARKS_KEY),known),next=toggleModelGuideBookmark(current,lesson.id,known);window.localStorage.setItem(MODEL_GUIDE_BOOKMARKS_KEY,JSON.stringify(next));setSaved(next);setMessage(next.includes(lesson.id)?'Đã lưu bài trên thiết bị này.':'Đã bỏ lưu bài.');window.dispatchEvent(new Event(MODEL_GUIDE_BOOKMARKS_EVENT));}
  catch{setMessage('Chưa lưu được bài trên thiết bị. Bạn có thể thử lại.');}
 };
 const copy=async()=>{
  if(!lesson)return;const id=lesson.id,text=[lesson.title,lesson.context,...lesson.steps.map((s,i)=>`${i+1}. ${s.title}\n${s.text}\nVì sao: ${s.why}`),lesson.scope,...lesson.sources.map(id=>MODEL_GUIDE_SOURCES[id].url)].join('\n\n');
  try{await navigator.clipboard.writeText(text);if(currentLesson.current===id)setMessage('Đã sao chép hướng dẫn.');}catch{if(currentLesson.current===id)setMessage('Chưa sao chép được. Bạn vẫn có thể lưu bài để xem lại.');}
 };
 const controls=lesson&&<div className="model-field-guide mfg-controls" data-kind={kind} onKeyDown={stepKey}><div className="mfg-reader-footer"><div className="mfg-transport" role="group" aria-label="Điều khiển hướng dẫn từng bước"><button type="button" aria-label="Bước trước" disabled={step===0} onClick={()=>select(step-1)}><ChevronLeft size={18}/><span>Trước</span></button><div><button type="button" aria-label="Xem lại từ đầu" onClick={()=>select(0)}><RotateCcw size={17}/></button>{!reduced&&!still&&<button type="button" aria-label={playing?'Dừng hướng dẫn':'Tự chuyển từng bước'} aria-pressed={playing} disabled={suspended} onClick={()=>{if(!playing&&step===lesson.steps.length-1){setStep(0);setPeek(false);}setPlaying(v=>!v);}}>{playing?<Pause size={17}/>:<Play size={17}/>}</button>}</div><button type="button" aria-label="Bước tiếp theo" disabled={step===lesson.steps.length-1} onClick={()=>select(step+1)}><span>Sau</span><ChevronRight size={18}/></button></div>
  <div className="mfg-actions"><button type="button" aria-label={(saved.includes(lesson.id)?'Bỏ lưu bài: ':'Lưu bài: ')+lesson.title} aria-pressed={saved.includes(lesson.id)} onClick={bookmark}><Bookmark size={16} fill={saved.includes(lesson.id)?'currentColor':'none'}/>{saved.includes(lesson.id)?'Đã lưu':'Lưu bài'}</button><button type="button" className="mfg-copy-button" aria-label="Sao chép hướng dẫn" onClick={()=>void copy()}><Copy size={15}/></button>{onTool&&<button type="button" className="mfg-tool" onClick={()=>{close();onTool(lesson.tool.target);}}>{toolLabel||lesson.tool.label}<ArrowUpRight size={14}/></button>}{onTool&&lesson.additionalTools?.map(t=><button type="button" className="mfg-tool" key={t.target} onClick={()=>{close();onTool(t.target);}}>{t.label}<ArrowUpRight size={14}/></button>)}</div>
  </div><p className="mfg-message" role="status">{message}</p></div>;
 return <div className="model-field-guide" data-kind={kind}>
  <div className="mfg-entry"><div className="mfg-entry-top"><span><BookOpen size={15} aria-hidden="true"/><strong>Chạm để hiểu.</strong><small>{lessons.length} bài ngắn</small></span><button type="button" aria-label={'Xem bài đã lưu của '+names[kind]} aria-pressed={savedOnly} onClick={()=>setSavedOnly(v=>!v)}><Bookmark size={16} fill={savedOnly?'currentColor':'none'}/><span>{lessons.filter(l=>saved.includes(l.id)).length}</span></button></div>
   <div className="mfg-lesson-list" role="group" aria-label={'Cẩm nang '+names[kind]}>{visibleLessons.map(l=><button key={l.id} type="button" aria-label={'Xem bài: '+l.title} onClick={()=>start(l.id)}><span className="mfg-lesson-number">{String(lessons.indexOf(l)+1).padStart(2,'0')}{saved.includes(l.id)&&<Bookmark size={10} fill="currentColor"/>}</span><strong>{l.short}</strong><ArrowUpRight size={13}/></button>)}</div>
   {!visibleLessons.length&&<p className="mfg-empty">Chưa có bài đã lưu ở đây. <button type="button" onClick={()=>setSavedOnly(false)}>Xem 3 bài</button></p>}
  </div>
  {lesson&&<LifeDialog className="model-guide-dialog" title={'Cẩm nang '+names[kind]} initialFocus="first-control" scrollBody footer={controls} onClose={close}><div ref={setReader} className="model-field-guide mfg-reader" data-kind={kind} data-playing={playing||undefined} onKeyDown={stepKey}>
   <nav className="mfg-chapters" aria-label="Chọn bài cẩm nang">{lessons.map((l,i)=><button type="button" key={l.id} aria-label={'Đọc bài: '+l.title} aria-pressed={l.id===lesson.id} onClick={()=>start(l.id)}><span>{String(i+1).padStart(2,'0')}</span>{l.short}</button>)}</nav>
   <div className="mfg-lesson-heading"><span className="mfg-kicker">CẨM NANG · XEM & LÀM THEO</span><h3>{lesson.title}</h3><p>{lesson.context}</p></div>
   <div className="mfg-board" key={lesson.id} id={scope+'-board'} data-step={step}><ModelGuideScene lesson={lesson} step={step} scope={scope} peek={peek} onSelect={select} onPeek={togglePeek}/><span className="mfg-board-note">Minh hoạ · Chọn bước bên dưới để xem</span></div>
   {canPeek&&<button type="button" className="mfg-explore" aria-label="Tách lớp minh hoạ" aria-pressed={peek} aria-controls={scope+'-board'} onClick={togglePeek}>{peek?<RotateCcw size={16}/>:<Layers size={16}/>}<span>{peek?'Đặt lại hình':lesson.scene==='access'?'Tách lớp để thấy đường lấy sạc':'Thử lấy áo trong hình'}</span></button>}
   <div className="mfg-step-tabs" role="group" aria-label="Các bước trong bài">{lesson.steps.map((s,i)=><button type="button" key={s.label} aria-label={'Bước '+(i+1)+': '+s.label} aria-current={step===i?'step':undefined} onClick={()=>select(i)}><span>{String(i+1).padStart(2,'0')}</span>{s.label}</button>)}</div>
   <div className="mfg-step-copy" aria-live={playing?'off':'polite'}><span className="mfg-step-count">BƯỚC {step+1} / {lesson.steps.length}</span><h4>{lesson.steps[step].title}</h4><p>{lesson.steps[step].text}</p>{peek&&<p className="mfg-peek-note"><Check size={14}/>Đã tách lớp trong minh hoạ. Chạm lại để đặt về.</p>}</div>
   <details className="mfg-why" key={lesson.id+':'+step}><summary><Info size={15}/>Vì sao?<ChevronRight size={14}/></summary><p>{lesson.steps[step].why}</p></details>
   <details className="mfg-evidence"><summary><BookOpen size={14}/>Áp dụng & nguồn hướng dẫn<ChevronRight size={14}/></summary><p>{lesson.scope}</p>{lesson.sources.length?<><small>Đối chiếu nguồn: {MODEL_GUIDE_CHECKED}</small>{lesson.sources.map(id=><a key={id} href={MODEL_GUIDE_SOURCES[id].url} target="_blank" rel="noopener noreferrer">{MODEL_GUIDE_SOURCES[id].name}<ExternalLink size={13}/></a>)}</>:<small>Ví dụ do Tôi Tự Lập biên soạn để bạn đối chiếu và điều chỉnh theo hoàn cảnh.</small>}</details>
  </div></LifeDialog>}
 </div>;
}
