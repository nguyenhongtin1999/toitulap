'use client';
import {useEffect,useId,useRef,useState,type ReactNode} from 'react';
import {LoaderCircle,LockKeyhole,MessageCircle,RotateCw,Sparkles,ThumbsDown,ThumbsUp,X} from 'lucide-react';
import {useAccount} from './account-provider';
import {checklistAnalysisSnapshot,checklistAnalysisSpec,parseChecklistAnalysis} from '../lib/checklist-analysis.mjs';
import {createChecklistChatAttachment} from '../lib/checklist-chat.mjs';
import type {ChecklistChatAttachment} from '../lib/checklist-chat';

type AnalysisRun={id:string;templateId:string;updatedAt:number;archived?:boolean;kind?:string;feedback?:ChecklistChatAttachment['feedback'];items:{id:string;done?:boolean;state?:string;answer?:string;note?:string;outcome?:{summary:string}}[]};
type Mode='live'|'simulated';
type Access={plan:'free'|'plus'|'pro';enabled:boolean;canAnalyze:boolean;isAdmin:boolean;mode:Mode};
type Analysis={summary:string;observations:{text:string;itemIds:string[]}[];nextSteps:{text:string;itemIds:string[]}[]};
type Snapshot={templateId:string;runId:string;updatedAt:number;items:{id:string;state:string;answer:string;note:string;result:string}[]};
const membershipMessage='Phân tích AI chỉ dành cho thành viên của gói Plus hoặc Pro và trong thời gian còn hiệu lực.';
async function api(path:string,accountId:string,signal:AbortSignal,body?:unknown){
 const response=await fetch(path,{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',signal:AbortSignal.any([signal,AbortSignal.timeout(body?35000:12000)]),headers:{'X-TTL-Request':'1','X-TTL-Account':accountId,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
 const value=await response.json().catch(()=>({error:'Chưa nhận được phản hồi phù hợp.'}));
 if(!response.ok)throw new Error(value.error||'Chưa kết nối được Cò Vàng.');return value;
}
export function ChecklistAnalysis({templateId,run,ready,options,onChat}:{templateId:string;run:AnalysisRun|null;ready:boolean;options:ReactNode;onChat?:(attachment:ChecklistChatAttachment)=>boolean}){
 const account=useAccount(),owner=account.isMember?account.session.account?.id||'':'',id=useId(),spec=checklistAnalysisSpec(templateId);
 const snapshot=checklistAnalysisSnapshot(templateId,run) as Snapshot|null,snapshotKey=JSON.stringify(snapshot),[open,setOpen]=useState(false);
 const [access,setAccess]=useState<Access|null>(null),[accessError,setAccessError]=useState(''),[accessAttempt,setAccessAttempt]=useState(0);
 const [consent,setConsent]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[reply,setReply]=useState<{key:string;analysis:Analysis;mode:Mode;variant:number}|null>(null),[feedback,setFeedback]=useState<'like'|'dislike'|null>(null);
 const job=useRef<AbortController|null>(null),working=useRef(false),generation=useRef(0),trigger=useRef<HTMLButtonElement>(null),heading=useRef<HTMLHeadingElement>(null);
 const latest=useRef({owner,snapshotKey,open});latest.current={owner,snapshotKey,open};
 useEffect(()=>{job.current?.abort();working.current=false;generation.current++;setBusy(false);setConsent(false);setError('');setReply(null);setFeedback(null);return()=>{generation.current++;job.current?.abort();};},[owner,snapshotKey]);
 useEffect(()=>{if(open)heading.current?.focus({preventScroll:true});},[open]);
 useEffect(()=>{
  setAccess(null);setAccessError('');if(!open||!owner)return;
  const controller=new AbortController();let cancelled=false;
  void api('/api/assistant/checklist/access',owner,controller.signal).then(value=>{
   if(!['free','plus','pro'].includes(value.plan)||typeof value.enabled!=='boolean'||typeof value.canAnalyze!=='boolean'||typeof value.isAdmin!=='boolean'||!['live','simulated'].includes(value.mode)||(value.mode==='live')!==value.enabled||value.isAdmin&&value.plan!=='pro'||value.canAnalyze!==(value.plan!=='free'))throw new Error('Chưa xác nhận được quyền AI của tài khoản.');
   if(!cancelled)setAccess(value);
  }).catch(cause=>{if(!cancelled)setAccessError(cause instanceof Error?cause.message:'Chưa xác nhận được quyền AI.');});
  return()=>{cancelled=true;controller.abort();};
 },[open,owner,accessAttempt]);
 const close=()=>{generation.current++;job.current?.abort();working.current=false;setBusy(false);setOpen(false);requestAnimationFrame(()=>trigger.current?.focus({preventScroll:true}));};
 const analyze=async()=>{
  if(!snapshot||!ready||!owner||!access?.canAnalyze||access.mode==='live'&&!consent||working.current)return;
  const controller=new AbortController(),request=++generation.current,key=snapshotKey,variant=reply?.key===key?(reply.variant+1)%3:0;job.current?.abort();job.current=controller;working.current=true;setBusy(true);setError('');
  try{
   const value=await api('/api/assistant/checklist/analyze',owner,controller.signal,{consent:true,snapshot,mode:access.mode,variant});
   if(request!==generation.current||latest.current.owner!==owner||latest.current.snapshotKey!==key||!latest.current.open)return;
   if(value.runId!==snapshot.runId||value.updatedAt!==snapshot.updatedAt||value.mode!==access.mode)throw new Error('Lượt hoặc chế độ phân tích đã thay đổi. Hãy mở lại Cò Vàng.');
   setReply({key,analysis:parseChecklistAnalysis(value.analysis,snapshot) as Analysis,mode:access.mode,variant});setFeedback(null);
  }catch(cause){if(request===generation.current&&!controller.signal.aborted)setError(cause instanceof Error&&cause.name!=='TimeoutError'?cause.message:'Cò Vàng đang phản hồi chậm. Hãy thử lại sau.');}
  finally{if(request===generation.current){working.current=false;setBusy(false);}}
 };
 if(!spec)return <>{options}</>;
 const result=reply?.key===snapshotKey&&reply.mode===access?.mode?reply.analysis:null;
 const membershipGate=<><p><LockKeyhole size={16}/>{membershipMessage}</p><div className="ck-analysis-gate"><button type="button" className="ck-primary" onClick={()=>void account.navigate('plans')}><Sparkles size={17}/>Đăng ký gói</button>{!owner&&<button type="button" className="ck-secondary" onClick={()=>void account.navigate('login')}>Đăng nhập</button>}</div></>;
 return <>
  <div className="ck-detail-toolbar">{options}<button ref={trigger} type="button" className="ck-analysis-trigger" aria-label="Phân tích kết quả với Cò Vàng · Plus hoặc Pro" aria-expanded={open} aria-controls={id+'-panel'} title="Phân tích kết quả với Cò Vàng · Plus / Pro" onClick={()=>open?close():setOpen(true)}><Sparkles size={17} aria-hidden="true"/><span>Cò Vàng</span></button></div>
  {open&&<section id={id+'-panel'} className="ck-analysis-panel" aria-labelledby={id+'-title'} onKeyDown={event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();}}}>
   <header><div><span className="ck-analysis-kicker"><Sparkles size={15} aria-hidden="true"/>Plus / Pro</span><h4 ref={heading} tabIndex={-1} id={id+'-title'}>Cò Vàng nhìn lại cùng bạn</h4></div><button type="button" className="ck-icon" aria-label="Đóng phần phân tích" onClick={close}><X size={18}/></button></header>
   {!owner?membershipGate:accessError?<><p role="alert">{accessError}</p><button type="button" className="ck-secondary" onClick={()=>setAccessAttempt(value=>value+1)}>Kiểm tra lại quyền AI</button></>:!access?<p role="status"><LoaderCircle size={16}/>Đang kiểm tra quyền AI…</p>:access.plan==='free'?membershipGate:!snapshot?<p>Hãy trả lời hoặc kiểm tra đủ các mục trước khi nhờ Cò Vàng. Lượt chỉ có mục “Không áp dụng” sẽ không được phân tích.</p>:!ready?<p role="status">Hãy lưu lại lượt checklist trước khi phân tích.</p>:<>
    {result?<div className="ck-analysis-answer" aria-live="polite">
     <span className="ck-analysis-result-label">{reply?.mode==='simulated'?'Phân tích giả lập':'Phân tích AI'}</span><p>{result.summary}</p>
     <div className="ck-analysis-answer-actions">
     {onChat&&<button type="button" className="ck-analysis-chat" disabled={busy||!ready} onClick={()=>{
      if(!snapshot||!result||!reply||!ready||!owner||!access?.canAnalyze||latest.current.owner!==owner||latest.current.snapshotKey!==snapshotKey)return;
      try{if(!onChat(createChecklistChatAttachment(snapshot,result,reply.mode,run?.feedback) as ChecklistChatAttachment))setError('Chưa chuyển được vào chat. Nội dung phân tích vẫn được giữ tại đây.');}catch(cause){setError(cause instanceof Error?cause.message:'Chưa chuyển được vào chat.');}
     }}><MessageCircle size={16} aria-hidden="true"/><span>Chuyển vào đoạn chat</span></button>}
     <div className="ck-analysis-feedback" role="group" aria-label="Phản hồi về phân tích">
      <button type="button" aria-label="Thích phân tích" title="Thích" aria-pressed={feedback==='like'} disabled={busy} onClick={()=>setFeedback(value=>value==='like'?null:'like')}><ThumbsUp size={17} fill={feedback==='like'?'currentColor':'none'}/></button>
      <button type="button" aria-label="Không thích phân tích" title="Không thích" aria-pressed={feedback==='dislike'} disabled={busy} onClick={()=>setFeedback(value=>value==='dislike'?null:'dislike')}><ThumbsDown size={17} fill={feedback==='dislike'?'currentColor':'none'}/></button>
      <button type="button" aria-label="Làm lại phân tích" title="Làm lại" disabled={busy} onClick={()=>void analyze()}><RotateCw size={17}/></button>
     </div>
     </div>
     <span className="ck-result-status" role="status">{feedback==='like'?'Đã chọn thích phân tích.':feedback==='dislike'?'Đã chọn không thích phân tích.':''}</span>
    </div>:access.mode==='live'&&<label className="ck-analysis-consent"><input type="checkbox" checked={consent} disabled={busy||!access.canAnalyze} onChange={event=>setConsent(event.target.checked)}/><span>Đồng ý gửi câu trả lời, trạng thái, ghi chú và tên kết quả đã lưu của lượt này tới OpenAI để Cò Vàng phân tích.</span></label>}
    {error&&<p className="ck-error" role="alert">{error}</p>}
    {busy?<div className="ck-analysis-actions"><p role="status"><LoaderCircle size={17}/>Cò Vàng đang phân tích…</p><button type="button" className="ck-text-button" onClick={()=>{generation.current++;job.current?.abort();working.current=false;setBusy(false);setError('Đã dừng yêu cầu.');}}>Dừng</button></div>:!result&&<button type="button" className="ck-primary ck-full" disabled={access.mode==='live'&&!consent||!access.canAnalyze} onClick={()=>void analyze()}><Sparkles size={17}/>Phân tích kết quả</button>}
   </>}
  </section>}
 </>;
}
