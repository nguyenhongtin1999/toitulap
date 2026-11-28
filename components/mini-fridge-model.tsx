'use client';
import {useEffect,useId,useMemo,useRef,useState} from 'react';
import {ArrowUpRight,Check,ChevronDown,DoorOpen,Fish,Leaf,ListChecks,MessageCircle,Refrigerator,RotateCcw,Snowflake,Soup,Thermometer,Volume2,VolumeX,Wind,X} from 'lucide-react';
import {advanceMiniFridge,createMiniFridge,FRIDGE_LESSONS,FRIDGE_QUESTIONS,FRIDGE_ZONES,fridgeBusy,fridgeLesson,fridgeStep,miniFridgeAction,type FridgeState} from '../lib/mini-fridge-state';
import {createMiniFridgeFigure} from '../lib/mini-fridge-figure.mjs';
import {MiniFridge3DViewport} from './mini-fridge-3d-viewport';
import {MiniFridgeAppearance,useMiniFridgeAppearance} from './mini-fridge-appearance';
import {FRIDGE_SOURCES,FRIDGE_TOPICS,fridgeLearningGuide,topicForFridgeAction,type FridgeTopic} from '../lib/mini-fridge-learning';
import './mini-fridge-model.css';

function useFridgeNarration(text:string,suspended:boolean,introduction:string){
 const [available,setAvailable]=useState(false),[enabled,setEnabled]=useState(false),[error,setError]=useState('');
 const line=useRef<SpeechSynthesisUtterance|null>(null),owns=useRef(false),latest=useRef({text,introduction});latest.current={text,introduction};
 const stop=()=>{line.current=null;if(owns.current){window.speechSynthesis?.cancel();owns.current=false;}};
 const speak=(value:string)=>{stop();try{
  if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return;
  const utterance=new SpeechSynthesisUtterance(value),voice=window.speechSynthesis.getVoices().find(v=>/^vi(?:-|_)/i.test(v.lang));utterance.lang='vi-VN';utterance.rate=.95;if(voice)utterance.voice=voice;
  utterance.onerror=()=>{if(line.current!==utterance)return;stop();setEnabled(false);setError('Chưa phát được lời dẫn. Bạn vẫn có thể theo bong bóng bên dưới.');};
  line.current=utterance;owns.current=true;window.speechSynthesis.speak(utterance);
 }catch{stop();setEnabled(false);setError('Chưa phát được lời dẫn. Bạn vẫn có thể theo bong bóng bên dưới.');}};
 useEffect(()=>{setAvailable(!!window.speechSynthesis&&!!window.SpeechSynthesisUtterance);return()=>stop();},[]);
 useEffect(()=>{if(suspended){stop();setEnabled(false);}},[suspended]);
 useEffect(()=>{if(enabled&&!suspended)speak(text);},[text]);
 return {available,enabled,error,toggle:()=>{setError('');if(enabled){stop();setEnabled(false);}else if(!suspended){setEnabled(true);speak(latest.current.introduction+'. '+latest.current.text);}},stop:()=>{stop();setEnabled(false);}};
}

/** A separate in-memory practice card. It has no access to pantry saves or inventory mutations. */
export function MiniFridgeModel({onOpenPantry,suspended=false}:{onOpenPantry:()=>void;suspended?:boolean}){
 const root=useRef<HTMLElement>(null),scope='mini-fridge-'+useId().replace(/[^a-zA-Z0-9_-]/g,''),figure=useMemo(createMiniFridgeFigure,[]);
 const [state,setState]=useState<FridgeState>(createMiniFridge),{look,chooseLook}=useMiniFridgeAppearance();
 const [visible,setVisible]=useState(true),[hidden,setHidden]=useState(false),[reduced,setReduced]=useState(false);
 const [topic,setTopic]=useState<FridgeTopic>('raw'),[catalogue,setCatalogue]=useState(false),previousTopic=useRef<FridgeTopic>('raw');
 const previous=useRef<FridgeState|null>(null),tap=useRef<{id:number;x:number;y:number;action:string}|null>(null);
 const canRun=visible&&!hidden&&!suspended,busy=fridgeBusy(state),lesson=fridgeLesson(state),step=fridgeStep(state),selected=state.items.find(i=>i.id===state.selected);
 const guide=fridgeLearningGuide(state,topic),outcome=guide.outcome,prompt=guide.instruction;
 const speech=(state.feedback&&!busy&&!state.done?state.feedback+' ':'')+prompt+(guide.takeaway?' Dùng với tủ thật: '+guide.takeaway:''),voice=useFridgeNarration(speech,!canRun,outcome);
 const drawing=useMemo(()=>({__html:figure.render({...state,targetEvent:step?.event||''},scope,look.colour,look.decoration)}),[state,look,figure,scope,step?.event]);

 useEffect(()=>{
  const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>setVisible(!!entries[0]?.isIntersecting),{threshold:.03});if(root.current)observer?.observe(root.current);
  const preference=window.matchMedia('(prefers-reduced-motion: reduce)'),sync=()=>setHidden(document.hidden),motion=()=>setReduced(preference.matches);sync();motion();
  document.addEventListener('visibilitychange',sync);preference.addEventListener('change',motion);
  return()=>{observer?.disconnect();document.removeEventListener('visibilitychange',sync);preference.removeEventListener('change',motion);};
 },[]);
 useEffect(()=>{if(!canRun)tap.current=null;},[canRun]);
 useEffect(()=>{
  if(!canRun||!busy)return;
  if(reduced){setState(s=>advanceMiniFridge(s,0,true));return;}
  let frame=0,last=0,lastPaint=0,cancelled=false;
  const animate=(now:number)=>{if(cancelled)return;if(!last)last=now;if(!lastPaint||now-lastPaint>=32){const dt=(now-last)/1000;last=now;lastPaint=now;setState(s=>advanceMiniFridge(s,dt));}frame=requestAnimationFrame(animate);};
  frame=requestAnimationFrame(animate);return()=>{cancelled=true;cancelAnimationFrame(frame);};
 },[canRun,busy,reduced]);
 const act=(event:string)=>{if(!canRun)return;setTopic(t=>topicForFridgeAction(event,t));setState(s=>miniFridgeAction(s,event));};
 const start=(id:string)=>{if(!canRun)return;voice.stop();if(!state.lesson){previous.current=state;previousTopic.current=topic;}setCatalogue(false);setState(createMiniFridge(id));};
 const leave=()=>{voice.stop();setState(previous.current||createMiniFridge());previous.current=null;setTopic(previousTopic.current);setCatalogue(false);};
 const reset=()=>{if(!canRun)return;voice.stop();setState(createMiniFridge(state.lesson));};
 const expected=step?.event,next=guide.next,question=expected?FRIDGE_QUESTIONS[expected]:null;
 const pickTopic=(value:FridgeTopic)=>{if(!canRun||lesson)return;setTopic(value);setState(s=>({...s,feedback:''}));setCatalogue(false);};
 const icons={fish:Fish,rice:Soup,leaf:Leaf,thermometer:Thermometer,snowflake:Snowflake,wind:Wind};
 const perform=(event:string)=>event.startsWith('lesson:')?start(event.slice(7)):act(event);
 const inFridge=state.items.filter(i=>i.place!=='counter').length;
 const guidance=<div className="fm-learning-dock">
  <div className="fm-coach"><div className="fm-coach-top"><span><MessageCircle size={15}/><b>Cò Vàng · {state.done?'Bạn vừa làm được':lesson?'Làm cùng bạn':'Thử trên mô hình'}</b></span><div>{voice.available&&<button type="button" disabled={!canRun} aria-label={voice.enabled?'Tắt lời dẫn tủ lạnh':'Nghe lời dẫn tủ lạnh'} aria-pressed={voice.enabled} onClick={voice.toggle}>{voice.enabled?<VolumeX size={17}/>:<Volume2 size={17}/>}</button>}{lesson&&<button type="button" disabled={!canRun} aria-label="Kết thúc thực hành tủ lạnh" onClick={leave}><X size={17}/></button>}</div></div>
   <div className="fm-message" role="status" aria-live="polite" aria-atomic="true">{state.feedback&&!state.done&&<p>{state.feedback}</p>}<strong>{state.done&&<Check size={16}/>} {prompt}</strong></div>
   {guide.takeaway&&<p className="fm-takeaway"><b>Dùng với tủ thật</b>{guide.takeaway}</p>}
   {lesson&&<div className="fm-progress"><span>{state.done?'Đã thử xong':`Bước ${state.step+1}/${lesson.steps.length}`}</span><progress className="fm-step-meter" max={lesson.steps.length} value={state.step+(state.done?1:0)} aria-label="Tiến trình bài thực hành tủ lạnh"/></div>}
   {question&&!state.done&&<div className="fm-answer" role="group" aria-label="Chọn cách xử lý">{question.options.map(o=><button type="button" disabled={!canRun||busy} key={o.event} onClick={()=>act(o.event)}>{o.label}</button>)}</div>}
   {(busy||next)&&!state.done&&<button type="button" className="fm-next" disabled={!canRun||busy} onClick={()=>{if(next)perform(next.event);}}>{busy?'Đang hoàn tất thao tác…':next!.label}<ArrowUpRight size={15}/></button>}
   {state.done&&<button type="button" className="fm-next" disabled={!canRun} onClick={leave}>Tiếp tục tự khám phá<ArrowUpRight size={15}/></button>}
   <details className="fm-knowledge" key={(state.lesson||'explore')+':'+guide.topic+':'+state.done}>
    <summary>Cách áp dụng trong bếp thật<ChevronDown size={15}/></summary>
    <div className="fm-knowledge-content"><h5>{state.done?'Mang điều vừa thử ra bếp thật':'Hiểu thêm về cách này'}</h5><p>{state.done?lesson?.done:guide.body}</p><h5>Ba việc dễ nhớ</h5><ol>{guide.checks.map(check=><li key={check}>{check}</li>)}</ol><p className="fm-apply">{guide.apply}</p>
     {lesson&&<button className="fm-retry" type="button" disabled={!canRun} onClick={()=>start(lesson.id)}><RotateCcw size={14}/>Thực hành lại từ đầu</button>}
     <a className="fm-guide-source" href={guide.source.url} target="_blank" rel="noopener noreferrer">{guide.source.name}<ArrowUpRight size={13}/></a>
    </div>
   </details>
   {voice.error&&<p className="fm-voice-error" role="status">{voice.error}</p>}
  </div>
 </div>;
 return <section ref={root} className="mini-fridge-model" data-fridge-colour={look.colour} data-fridge-decoration={look.decoration} data-fridge-lesson={state.lesson||undefined} data-fridge-step={step?.event||undefined} data-fridge-door={state.door.toFixed(3)} data-fridge-freezer={state.freezer.toFixed(3)} data-fridge-busy={busy||undefined} aria-labelledby={scope+'-heading'}>
  <header className="fm-heading"><div><span className="fm-eyebrow"><Refrigerator size={13} aria-hidden="true"/>GÓC BẾP TƯƠNG TÁC</span><h3 id={scope+'-heading'}>Tủ lạnh mini</h3><p>Tập cất đồ, kiểm tra độ lạnh và chọn chỗ rã đông.</p></div><span className="fm-stamp">BẾP NHỎ<br/>3D</span></header>
  <div className="fm-learning-mode" role="group" aria-label="Cách khám phá tủ lạnh"><button type="button" disabled={!canRun} aria-pressed={!lesson&&!catalogue} onClick={()=>{if(lesson)leave();else setCatalogue(false);}}>Tự khám phá</button><button type="button" disabled={!canRun} aria-pressed={!!lesson||catalogue} aria-expanded={catalogue} onClick={()=>setCatalogue(v=>!v)}><ListChecks size={15}/>Thực hành<span>{FRIDGE_LESSONS.length} bài</span></button></div>
  {!lesson&&!catalogue&&<div className="fm-topics" role="group" aria-label="Chủ đề học cùng tủ lạnh">{FRIDGE_TOPICS.map(t=>{const Icon=icons[t.icon as keyof typeof icons];return <button type="button" key={t.id} disabled={!canRun} aria-label={'Khám phá tủ lạnh: '+t.name} aria-pressed={guide.topic===t.id} onClick={()=>pickTopic(t.id)}><Icon size={14}/>{t.name}</button>;})}</div>}
  {catalogue&&<div className="fm-lesson-catalogue"><div className="fm-section-label"><b>Chọn điều muốn làm được</b><span>Thử trên tủ mẫu</span></div><div className="fm-lessons" role="group" aria-label="Bài thực hành tủ lạnh">{FRIDGE_LESSONS.map(l=><button type="button" key={l.id} disabled={!canRun} aria-label={'Thực hành tủ lạnh: '+l.title} onClick={()=>start(l.id)}><b>{l.title}</b><span>{l.summary}</span><small>{l.steps.length} bước · Có hướng dẫn</small></button>)}</div></div>}
  <div className="fm-stage"><div className="fm-scene-meta"><span>TỦ HAI NGĂN · ĐỒ MẪU</span><span>{inFridge}/{state.items.length} hộp trong tủ</span></div>
   <div className="fm-result"><h4>{outcome}</h4></div>
   <div className="fm-cold-reference"><span>MỐC THAM KHẢO</span><b>Mát ≤4°C</b><b>Đông ≤−18°C</b></div>
   <MiniFridge3DViewport guidance={guidance} marker={guide.marker} fallbackAnchor={figure.guideAnchor(state,guide.marker?.target)} frame={{...state,...look}} suspended={!canRun} onAction={act}><svg viewBox={figure.viewBox} role="img" aria-label={`Tủ lạnh mini hai cửa, hai tay nắm bên trái. Ngăn mát ${state.door===0?'đóng':state.door===1?'mở':'đang chuyển động'}, ngăn đông ${state.freezer===0?'đóng':state.freezer===1?'mở':'đang chuyển động'}. Bên cạnh có bàn thực phẩm mẫu.`}
    onPointerDown={e=>{if(e.button!==0||!canRun)return;const action=(e.target as Element).closest('[data-fridge-act]')?.getAttribute('data-fridge-act');if(!action)return;tap.current={id:e.pointerId,x:e.clientX,y:e.clientY,action};try{e.currentTarget.setPointerCapture(e.pointerId);}catch{}}}
    onPointerMove={e=>{if(tap.current&&Math.hypot(e.clientX-tap.current.x,e.clientY-tap.current.y)>10)tap.current=null;}}
    onPointerUp={e=>{const t=tap.current;tap.current=null;if(t&&t.id===e.pointerId&&Math.hypot(e.clientX-t.x,e.clientY-t.y)<=10)act(t.action);}}
    onPointerCancel={()=>{tap.current=null;}} onLostPointerCapture={()=>{tap.current=null;}}><g dangerouslySetInnerHTML={drawing}/></svg></MiniFridge3DViewport>
   <div className="fm-stage-bottom"><span>{state.lid?'Nắp đang khép vào hộp…':state.flight?'Hộp đang di chuyển…':state.door!==state.target||state.freezer!==state.freezerTarget?'Cửa đang chuyển động…':'Chạm hai tay nắm để mở từng ngăn'}</span></div>
  </div>
  <div className="fm-hardware"><button type="button" disabled={!canRun} aria-pressed={state.target===1} onClick={()=>act('door')}><DoorOpen size={16}/>{state.target===1?'Đóng ngăn mát':'Mở ngăn mát'}</button><button type="button" className="fm-freezer-switch" disabled={!canRun} title="Ngăn đông" aria-label={state.freezerTarget?'Đóng ngăn đông':'Mở ngăn đông'} aria-pressed={state.freezerTarget===1} onClick={()=>act('freezer')}><Snowflake size={17}/></button><button type="button" disabled={!canRun} onClick={()=>act('thermometer')}><Thermometer size={16}/>{state.readTemperature?state.temperature+'°C · mẫu':'Nhiệt kế'}</button><button type="button" disabled={!canRun} aria-label="Đặt lại tủ lạnh mẫu" onClick={reset}><RotateCcw size={15}/></button></div>
  {state.door>0&&<div className="fm-food-tools"><div className="fm-section-label"><b>Thực phẩm mẫu</b><button type="button" disabled={!canRun} aria-label="Thử núm chỉnh tủ lạnh" onClick={()=>act('dial')}>Núm cài đặt · mức {state.dial}<RotateCcw size={12}/></button></div><div className="fm-foods" role="group" aria-label="Chọn thực phẩm mẫu">{state.items.map(i=><button type="button" key={i.id} disabled={!canRun} aria-label={'Chọn '+i.name} aria-pressed={state.selected===i.id} onClick={()=>act('select:'+i.id)}><span className={'fm-food-dot fm-kind-'+i.kind}/><span><b>{i.name}</b><small>{i.place==='counter'?'Trên bàn':FRIDGE_ZONES.find(z=>z.id===i.place)?.name} · {i.kind==='rice'?i.label:i.covered?'Đã có nắp':'Chưa đậy nắp'}</small></span>{state.selected===i.id&&<Check size={14}/>}</button>)}</div>
   {selected&&<><div className="fm-selected"><span><b>{selected.name}</b><small>{selected.label} · {selected.covered?'Hộp đã đậy':'Hộp chưa đậy'}</small></span>{!selected.covered&&<button type="button" disabled={!canRun} onClick={()=>act('cover')}>Đậy kín hộp</button>}{selected.place!=='counter'&&<button type="button" disabled={!canRun} onClick={()=>act('take')}>Lấy ra bàn</button>}</div>
   <div className="fm-zones" role="group" aria-label="Chọn ngăn để cất thực phẩm">{FRIDGE_ZONES.map(z=><button type="button" key={z.id} disabled={!canRun} aria-pressed={selected.place===z.id} onClick={()=>act('place:'+z.id)}><b>{z.name}</b><small>{z.note}</small></button>)}</div></>}
  </div>}
  <MiniFridgeAppearance look={look} onChange={chooseLook} disabled={!canRun}/>
  <footer className="fm-footer"><span>Thực hành với đồ mẫu</span><button type="button" disabled={suspended} onClick={onOpenPantry}>Nguyên liệu của tôi<ArrowUpRight size={14}/></button></footer>
  <details className="fm-sources"><summary>Nguồn &amp; cách dùng<ChevronDown size={13}/></summary><p>Mô hình dùng đồ mẫu; không đo nhiệt độ, thời gian bảo quản hay độ an toàn của món thật. Xếp theo nguyên tắc sống dưới, chín trên; điều chỉnh theo thiết kế tủ và nhãn thực phẩm.</p>{Object.values(FRIDGE_SOURCES).map(source=><a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer">{source.name}</a>)}</details>
 </section>;
}
