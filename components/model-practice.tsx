'use client';
import {useEffect,useId,useRef,useState,type ReactNode} from 'react';
import {BookOpen,Check,ChevronDown,MessageCircle,RotateCcw,Volume2,VolumeX,X} from 'lucide-react';
import {practiceLessons} from '../content/model-practice';
import {MODEL_GUIDE_LESSONS,type ModelGuideKind} from '../content/model-guides';
import {emptyPractice,practiceEvent,type PracticeState} from '../lib/model-practice-state';
import {ModelFieldGuide} from './model-field-guide';
import {ModelGuideScene} from './model-guide-scenes';
import './model-practice.css';

export function useModelPractice(kind:ModelGuideKind){
 const [state,setState]=useState<PracticeState>(emptyPractice),latest=useRef(state);latest.current=state;
 const [hint,setHint]=useState('');
 const lesson=practiceLessons(kind).find(l=>l.id===state.id)||null,step=lesson&&!state.done?lesson.steps[state.at]:null;
 const start=(id:string)=>{if(!practiceLessons(kind).some(l=>l.id===id))return;const next={id,at:0,done:false,feedback:''};latest.current=next;setState(next);setHint('');};
 const exit=()=>{const next=emptyPractice();latest.current=next;setState(next);setHint('');};
 const send=(event:string,quiet=false)=>{const previous=latest.current,next=practiceEvent(previous,event,quiet);if(next!==previous){latest.current=next;setState(next);}return next!==previous&&(next.at!==previous.at||next.done!==previous.done);};
 const note=(text:string)=>{if(!latest.current.id)setHint(text);};
 const respond=(text:string)=>{if(!latest.current.id){setHint(text);return;}const next={...latest.current,feedback:text};latest.current=next;setState(next);};
 return {state,lesson,step,start,exit,send,observe:(event:string)=>send(event,true),note,respond,hint,active:!!lesson,target:step?.target||''};
}
export type ModelPracticeController=ReturnType<typeof useModelPractice>;
let voiceOwner:symbol|null=null;
function usePracticeVoice(text:string,suspended:boolean){
 const owner=useRef(Symbol('model-practice')),utterance=useRef<SpeechSynthesisUtterance|null>(null),latest=useRef(text);latest.current=text;
 const [available,setAvailable]=useState(false),[enabled,setEnabled]=useState(false),[error,setError]=useState('');
 const stop=()=>{utterance.current=null;if(voiceOwner===owner.current){window.speechSynthesis?.cancel();voiceOwner=null;}};
 const speak=(value:string)=>{const synth=window.speechSynthesis;if(!synth||!window.SpeechSynthesisUtterance)return;stop();const failed=()=>{setError('Chưa phát được lời dẫn. Bạn vẫn có thể theo bong bóng trên mô hình.');setEnabled(false);};try{const line=new SpeechSynthesisUtterance(value),voice=synth.getVoices().find(v=>/^vi(?:-|_)/i.test(v.lang));line.lang='vi-VN';line.rate=.95;if(voice)line.voice=voice;line.onerror=()=>{if(utterance.current!==line)return;failed();};utterance.current=line;voiceOwner=owner.current;synth.speak(line);}catch{stop();failed();}};
 useEffect(()=>{setAvailable(!!window.speechSynthesis&&!!window.SpeechSynthesisUtterance);const hidden=()=>{if(document.hidden){stop();setEnabled(false);}};document.addEventListener('visibilitychange',hidden);return()=>{stop();document.removeEventListener('visibilitychange',hidden);};},[]);
 useEffect(()=>{if(suspended){stop();setEnabled(false);}},[suspended]);
 useEffect(()=>{if(enabled&&!suspended&&!document.hidden)speak(text);},[text]);
 const toggle=()=>{setError('');if(enabled){stop();setEnabled(false);}else if(!suspended&&!document.hidden){setEnabled(true);speak(latest.current);}};
 return {available,enabled,toggle,error,stop:()=>{stop();setEnabled(false);}};
}

const intros={laundry:'Chạm cửa, ngăn kéo hoặc nút chạy. Tôi sẽ giải thích ngay khi bạn thử.',wardrobe:'Chạm cửa, áo hoặc ngăn kéo. Thử một bài ngắn cùng đồ mẫu trong tủ.',packing:'Chạm vali, chọn và thử xếp món. Tôi sẽ dẫn từng thao tác bằng đồ mẫu.'};
export function ModelPracticeCoach({kind,practice,onStart,onExit,onChoice,suspended=false,children,action}:{kind:ModelGuideKind;practice:ModelPracticeController;onStart:(id:string)=>void;onExit:()=>void;onChoice?:(id:string)=>void;suspended?:boolean;children?:ReactNode;action?:{label:string;run:()=>void}}){
 const ref=useRef<HTMLDivElement>(null),[visible,setVisible]=useState(true),scope='mp-'+useId().replace(/[^a-zA-Z0-9_-]/g,''),{lesson,step,state}=practice;
 const line=state.done?lesson?.done||'':step?.prompt||practice.hint||intros[kind],voice=usePracticeVoice(state.feedback&&!state.done?state.feedback+' '+line:line,suspended||!visible);
 useEffect(()=>{if(!ref.current||typeof IntersectionObserver==='undefined')return;const observer=new IntersectionObserver(entries=>setVisible(entries.some(e=>e.isIntersecting)),{threshold:.02});observer.observe(ref.current.closest('section')||ref.current);return()=>observer.disconnect();},[]);
 const inset=step?.inset||(state.done?lesson?.steps.at(-1)?.inset:undefined),guide=inset?MODEL_GUIDE_LESSONS.find(l=>l.id===inset.id):null;
 return <div ref={ref} className="model-practice" data-kind={kind} data-active={practice.active||undefined} data-target={practice.target||undefined}>
  <div className="mp-bubble"><div className="mp-top"><span><MessageCircle size={16}/><b>Cò Vàng · {lesson?'Thử cùng bạn':'Chạm để khám phá'}</b></span><div>{voice.available&&<button type="button" aria-label={voice.enabled?'Tắt lời dẫn':'Nghe lời dẫn'} aria-pressed={voice.enabled} disabled={suspended} onClick={voice.toggle}>{voice.enabled?<VolumeX size={17}/>:<Volume2 size={17}/>}</button>}{lesson&&<button type="button" aria-label="Kết thúc thực hành" onClick={()=>{voice.stop();onExit();}}><X size={17}/></button>}</div></div>
   <div className="mp-message" role="status" aria-live="polite" aria-atomic="true">{state.feedback&&!state.done&&<p>{state.feedback}</p>}<strong>{state.done&&<Check size={16}/>} {line}</strong></div>
   {lesson?<div className="mp-progress"><span>{lesson.title} · {state.done?'Đã thử xong':`${state.at+1}/${lesson.steps.length}`}</span><button type="button" aria-label="Thực hành lại từ đầu" disabled={suspended} onClick={()=>{voice.stop();onStart(lesson.id);}}><RotateCcw size={13}/>Thử lại</button></div>:<div className="mp-topics" role="group" aria-label="Chọn bài thực hành trên mô hình">{practiceLessons(kind).map(l=><button type="button" key={l.id} disabled={suspended} aria-label={'Thực hành: '+l.title} onClick={()=>onStart(l.id)}>{l.title}</button>)}</div>}
   {voice.error&&<p className="mp-voice-error" role="status">{voice.error}</p>}
  </div>
  {guide&&inset&&<div className="mp-closeup" aria-hidden="true" inert><span>CẬN CẢNH · {guide.title}</span><ModelGuideScene lesson={guide} step={inset.step} scope={scope} peek={false} onSelect={()=>{}} onPeek={()=>{}}/></div>}
  {step?.choices&&<div className="mp-choices" role="group" aria-label="Thao tác thực hành">{step.choices.map(c=><button type="button" key={c.id} disabled={suspended} onClick={()=>onChoice?.(c.id)}>{c.label}</button>)}</div>}
  {step&&action&&<div className="mp-choices"><button type="button" className="mp-native-action" disabled={suspended} onClick={action.run}>{action.label}</button></div>}
  {children}
  {state.done&&<button type="button" className="mp-leave" onClick={()=>{voice.stop();onExit();}}>Tiếp tục tự khám phá</button>}
 </div>;
}

export function ModelPracticeReference({kind,onOpenChange,onTool,suspended,still}:{kind:ModelGuideKind;onOpenChange?:(open:boolean)=>void;onTool?:(target:string)=>void;suspended?:boolean;still?:boolean}){
 return <details className="model-practice-reference"><summary><BookOpen size={14}/><span>Đọc thêm khi cần</span><ChevronDown size={14}/></summary><ModelFieldGuide kind={kind} suspended={suspended} still={still} onOpenChange={onOpenChange} onTool={onTool}/></details>;
}

export function ModelPracticeDose({amount,onChange,onConfirm,disabled=false}:{amount:number;onChange:(amount:number)=>void;onConfirm:()=>void;disabled?:boolean}){
 return <div className="mp-dose"><div><svg viewBox="0 0 90 85" role="img" aria-label={'Cốc đong mẫu: '+amount+' ml'}><path d="M14 10H75L68 75H21Z" fill="#f1f3e9" stroke="#7b8f7b" strokeWidth="2"/><path d={`M19 ${74-amount}H70L68 74H21Z`} fill="#9fbdc2"/>{[10,20,30,40,50].map(n=><g key={n}><path d={`M58 ${74-n}h11`} stroke={n===30?'#946746':'#7b8f7b'} strokeWidth={n===30?2:1}/><text x="53" y={77-n} textAnchor="end" fontSize="7" fill="#485e53">{n}</text></g>)}</svg><span><strong>{amount} ml / 30 ml mẫu</strong><p>Nhãn bài tập: 30 ml.<br/>Mỗi lần thêm: 10 ml.</p></span></div><div className="mp-dose-controls"><button type="button" disabled={disabled||amount===0} onClick={()=>onChange(Math.max(0,amount-10))}>Bớt 10 ml</button><button type="button" disabled={disabled||amount===50} onClick={()=>onChange(Math.min(50,amount+10))}>Thêm 10 ml</button><button type="button" disabled={disabled} onClick={onConfirm}>Đã đong</button></div></div>;
}
