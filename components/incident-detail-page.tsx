'use client';
import {Fragment,useEffect,useRef,useState} from 'react';
import {AlertTriangle,BookOpen,Check,CheckCircle2,CircleHelp,ChevronDown,ChevronRight,ClipboardCheck,ClipboardList,Clock3,Download,FileText,Lightbulb,MessageCircle,Phone,Route,Search,ShieldAlert,ShieldCheck,Wrench,X} from 'lucide-react';
import {incidentArt} from '../lib/incident-art';
import {incidentFixes} from '../lib/incident-fix-links';
import {fixArtSrc,fixGroupLabel} from '../lib/quick-fixes';
import {incidentEvidence} from '../lib/action-boundaries.mjs';
import type {Incident,IncidentTab,IncidentTicket} from '../lib/incident-types';
import {INCIDENT_PLAYBOOKS} from '../content/incident-playbooks';
import {INCIDENT_LIFE_GUIDES} from '../content/incident-life-cases';
import type {IncidentToolTarget,IncidentMessageScenario} from '../lib/incident-playbook-types';
import {IncidentToolbox} from './incident-toolbox';
import {IncidentFlowToolbar,IncidentFlowStepAction,IncidentFlowFooter} from './incident-flow-controls';
import {IncidentSafetyPanel} from './incident-safety-panel';
import type {IncidentDetailActionFlow} from '../lib/incident-detail-action-flow';
import type {IncidentActionRecords} from '../lib/incident-action-types';
import {IncidentGuideProgress} from './incident-guide-progress';
import {incidentGuideFollowupDraft} from '../lib/incident-guide-followup';
import {incidentGuidePresentation,incidentGuideStageOrder,guideScrollMargin} from '../lib/incident-guide-presentation';
import {IncidentDetailSticker,IncidentDetailObject} from './incident-detail-artwork';
import {IncidentCaseContext} from './incident-case-context';
import {incidentTicketCaseId} from '../lib/incident-context-record.mjs';
import {IncidentSituation,IncidentSources} from './incident-playbook-sections';
import {emptyIncidentWorkspace,readIncidentFollowup,selectIncidentBranch,incidentFollowupProposalDraft,type IncidentWorkspace,type IncidentCaseView,type IncidentActionResult,type IncidentCaptureRequest,type IncidentReminderDraft,type IncidentFollowupEditor} from '../lib/incident-followup';
import {IncidentReminderComposer,type IncidentCalendarAccess} from './incident-followup-tools';
import {IncidentFollowupBoard} from './incident-followup-board';
import {IncidentFollowupProposal} from './incident-followup-proposal';
import {INCIDENT_FOLLOWUP_STATUS} from '../lib/incident-followup-record.mjs';
import {incidentBranchBook} from '../lib/incident-branch';
import {IncidentStageObstacles} from './incident-stage-obstacles';
import {incidentCaseMessage} from '../lib/incident-tools';
import {incidentGuideTargetKey,prepareIncidentGuideTarget,readIncidentGuideTarget,type IncidentGuideLaunch,type IncidentGuideTarget} from '../lib/incident-guide-target';

/** Số khẩn cấp có nêu trong dòng lưu ý; không có số nào thì không hiện nút gọi. */
const EMERGENCY_LABELS:Record<string,string>={'112':'cứu nạn','113':'công an','114':'cứu hỏa, cứu nạn','115':'cấp cứu'};
export const incidentEmergencyNumbers=(text:string)=>[...new Set([...text.matchAll(/(?<![\d.,])(11[2-5])(?![\d]|[.,]\d)/g)].map(match=>match[1]))];

type RouteTarget=`stage-${number}`|`obstacle-${string}`|'tool'|'message'|'result';

export type IncidentDetailPageProps={actionRecords?:IncidentActionRecords;actionFlow?:IncidentDetailActionFlow;incident:Incident;tab:IncidentTab;ticket?:IncidentTicket;ready:boolean;onTab:(tab:IncidentTab,caseId?:string,guideTarget?:IncidentGuideTarget)=>void;onCreate:(caseId?:string)=>void;onToggle:(step:string)=>void;onUpdate:(patch:Partial<IncidentTicket>)=>void;onSave:()=>Promise<void>;onDownload:(caseId:string)=>void;onHelp:()=>void;onDraft:(draft:string,scenario?:IncidentMessageScenario)=>void;onNote:(body:string)=>void;onOpenTool:(target:IncidentToolTarget)=>void;initialWorkspace?:IncidentWorkspace;onWorkspaceChange?:(workspace:IncidentWorkspace)=>void;onKeep?:(request:Omit<IncidentCaptureRequest,'incidentId'>)=>IncidentActionResult;onFollowupSave?:(request:IncidentFollowupEditor)=>IncidentActionResult;onReminder?:(draft:IncidentReminderDraft)=>void;calendar?:IncidentCalendarAccess;onDownloadTicket?:()=>void;guideLaunch?:IncidentGuideLaunch;onGuideLaunchHandled?:(nonce:number)=>void;/** Khối riêng do app chèn vào (vd. chuẩn bị sẵn khi mất đồ). */prep?:import('react').ReactNode;/** Mở một bài Gỡ rối nhanh liên quan. */onOpenFix?:(ref:string)=>void};

export function IncidentDetailPage({prep,onOpenFix,actionFlow,actionRecords,incident,tab,ticket,ready,onTab,onCreate,onToggle,onUpdate,onSave,onDownload,onHelp,onDraft,onNote,onOpenTool,initialWorkspace,onWorkspaceChange,onKeep,onFollowupSave,onReminder,calendar,onDownloadTicket,guideLaunch,onGuideLaunchHandled}:IncidentDetailPageProps){
 const heading=useRef<HTMLHeadingElement>(null),routeRoot=useRef<HTMLElement>(null),pendingJump=useRef<{incidentId:string;caseId:string;target:RouteTarget;search?:boolean}|null>(null),handledLaunch=useRef<number|null>(null),[saving,setSaving]=useState(false),[foundAt,setFoundAt]=useState<{caseId:string;target:IncidentGuideTarget;title:string;source?:'search'|'return'}|null>(null),Icon=incident.Icon;
 const book=INCIDENT_PLAYBOOKS[incident.id],life=INCIDENT_LIFE_GUIDES[incident.id],calls=incidentEmergencyNumbers(life.boundary),[workspace,setWorkspace]=useState(()=>initialWorkspace||emptyIncidentWorkspace(incident.id,incidentTicketCaseId(ticket))),{branchId,tool:toolWorkspace}=workspace;
 const [followupResume,setFollowupResume]=useState(0),[guideFollowupError,setGuideFollowupError]=useState('');
 const branch=book.branches.find(b=>b.id===branchId)||book.branches[0],fixLinks=incidentFixes(incident.id,branch.id);
 const view=workspace.views?.[branch.id]||{stages:[0],tool:false,message:false,related:false};
 const presentation=actionFlow&&tab==='guide'?incidentGuidePresentation(incident.id,branch.id):undefined,guided=!!presentation;
 const stageOrder=guided&&actionFlow?incidentGuideStageOrder(actionFlow.definition):(branch.workflow||[]).map((_,index)=>index);
 const workflowStages=stageOrder.flatMap(index=>branch.workflow?.[index]?[{step:branch.workflow[index],index}]:[]);
 const stageNumber=(index:number)=>workflowStages.findIndex(item=>item.index===index)+1;
 const remember=(next:IncidentWorkspace)=>{setWorkspace(next);onWorkspaceChange?.(next);};
 const setView=(patch:Partial<IncidentCaseView>)=>remember({...workspace,views:{...workspace.views,[branch.id]:{...view,...patch}}});
 const setBranchId=(branchId:string)=>{pendingJump.current=null;setFoundAt(null);remember(selectIncidentBranch(incident.id,workspace,branchId));};
 const openSavedGuide=(caseId?:string)=>{if(caseId)setBranchId(caseId);onTab('guide',caseId);};
 const setToolWorkspace=(tool:IncidentWorkspace['tool'])=>remember({...workspace,tool});
 const selectedBook=incidentBranchBook(book,branch.id),selectedMessage=incidentCaseMessage(incident.id,branch.id,book.message),targetId=(target:RouteTarget)=>'il-'+incident.id+'-'+branch.id+'-'+target;
 const openRoutePart=(target:RouteTarget)=>{
  const stage=target==='tool'||target==='message'?(branch.toolAt??1):target.startsWith('stage-')?Number(target.slice(6)):null;
  if(stage!==null&&(!Number.isInteger(stage)||!branch.workflow?.[stage]))return;
  setFoundAt(null);
  pendingJump.current={incidentId:incident.id,caseId:branch.id,target};
  setView({...(stage!==null?{stages:[...new Set([...view.stages,stage])]}:{}),...(target==='tool'?{tool:true}:target==='message'?{message:true}:{})});
 };
 useEffect(()=>{heading.current?.focus({preventScroll:true});},[incident.id,tab]);
 useEffect(()=>{
  if(!actionFlow?.ready||actionFlow.caseId!==branch.id||tab!=='guide')return;
  const tool=actionFlow.toolDraft;
  const shouldOpen=!guideLaunch&&!foundAt&&(!!actionFlow.session||actionFlow.definition.riskLevel==='priority');
  const next={...workspace,...(tool?{tool}:{}),...(shouldOpen?{views:{...workspace.views,[branch.id]:{...view,stages:[actionFlow.currentStage]}}}:{})};
  if(JSON.stringify(next)!==JSON.stringify(workspace))remember(next);
 },[actionFlow?.restoreKey,actionFlow?.ready,actionFlow?.session?.currentNodeId,tab]);

 useEffect(()=>{
  if(guideLaunch&&guideLaunch.nonce!==handledLaunch.current){
   handledLaunch.current=guideLaunch.nonce;
   pendingJump.current=null;setFoundAt(null);
   const target=tab==='guide'&&guideLaunch.incidentId===incident.id&&guideLaunch.caseId===branch.id&&Number.isSafeInteger(guideLaunch.nonce)&&guideLaunch.nonce>0?readIncidentGuideTarget(incident.id,branch.id,guideLaunch.target):undefined;
   onGuideLaunchHandled?.(guideLaunch.nonce);
   if(target){
    pendingJump.current={incidentId:incident.id,caseId:branch.id,target:incidentGuideTargetKey(target),search:true};
    setFoundAt({caseId:branch.id,target,source:guideLaunch.source,title:target.obstacleId?branch.obstacles!.find(item=>item.id===target.obstacleId)!.title:branch.workflow![target.stage].title});
    remember(prepareIncidentGuideTarget(incident.id,workspace,target));
   }
   return;
  }
  const jump=pendingJump.current;if(!jump)return;
  if(tab!=='guide'||jump.incidentId!==incident.id||jump.caseId!==branch.id){pendingJump.current=null;return;}
  const obstacle=jump.target.startsWith('obstacle-')?branch.obstacles?.find(item=>'obstacle-'+item.id===jump.target):undefined;
  const stage=obstacle?.stage??(jump.target==='tool'||jump.target==='message'?(branch.toolAt??1):jump.target.startsWith('stage-')?Number(jump.target.slice(6)):null);
  if(stage!==null&&!view.stages.includes(stage)||obstacle&&!view.obstacles?.includes(obstacle.id)){pendingJump.current=null;return;}
  const root=routeRoot.current;
  const move=()=>{
   if(pendingJump.current!==jump||routeRoot.current!==root)return;
   pendingJump.current=null;
   const target=root?.querySelector<HTMLElement>('[data-il-target="'+jump.target+'"]');if(!target)return;
   const tabsHeight=root?.querySelector<HTMLElement>('.incident-detail-tabs')?.getBoundingClientRect().height??0;
   target.style.scrollMarginTop=(guided&&root?guideScrollMargin(root,tabsHeight):Math.ceil(tabsHeight+16))+'px';
   target.focus({preventScroll:true});
   const reduceMotion=root?.ownerDocument.documentElement.dataset.reduceMotion==='true'||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
   target.scrollIntoView({block:'start',behavior:reduceMotion?'auto':'smooth'});
  };
  // The app restores its route scroll on the first frame; search lands after it.
  if(jump.search&&typeof window.requestAnimationFrame==='function'){
   let second:number|undefined;const first=window.requestAnimationFrame(()=>{second=window.requestAnimationFrame(move);});
   return()=>{window.cancelAnimationFrame(first);if(second!==undefined)window.cancelAnimationFrame(second);};
  }
  move();
 },[workspace,incident.id,branch.id,tab,guideLaunch]);
 const done=ticket?incident.steps.filter(step=>ticket.completedSteps.includes(step)).length:0,followup=readIncidentFollowup(ticket);
 const startGuideFollowup=(caseId:string)=>{
  if(!ready||actionFlow?.saving||actionFlow?.error||!actionRecords||!onFollowupSave||workspace.proposal)return;
  if(workspace.followup){setFollowupResume(value=>value+1);return;}
  try{const editing=incidentGuideFollowupDraft(incident.id,caseId,actionRecords,followup);setGuideFollowupError('');remember({...selectIncidentBranch(incident.id,workspace,caseId),followup:editing});}
  catch(cause){setGuideFollowupError((cause as Error).message);}
 };
 return <article ref={routeRoot} className="mini-app-content incident-detail il-page icx-page" data-tone={incident.tone} data-view={tab} data-action-board={actionFlow?true:undefined} data-guide-presentation={guided||undefined} aria-labelledby={'incident-title-'+incident.id}>
  <header className="incident-detail-hero">
   <div className="incident-detail-hero-top"><span className="incident-detail-category"><Icon size={13} aria-hidden="true"/>{incident.category}</span><span>{tab==='guide'?'GỠ VƯỚNG ĐỜI THƯỜNG':'PHIẾU CỦA BẠN'}</span></div>
   <div className="icx-cover-focus"><h1 ref={heading} tabIndex={-1} id={'incident-title-'+incident.id}>{incident.title}</h1><div className="incident-detail-art" aria-hidden="true"><span className="icx-photo-edge"/><img className="icx-subject" src={incidentArt(incident.id)} alt="" width={192} height={192} decoding="async" fetchPriority="high"/><IncidentDetailSticker kind={tab==='guide'?'steps':'record'}/></div></div>
   <p className="incident-detail-hero-intro">{tab==='guide'?book.intro:ticket?'Giữ kết quả trao đổi và một việc cần kiểm tra tiếp.':'Tạo phiếu khi cần theo dõi một việc chưa giải quyết xong.'}</p>
   {tab==='guide'&&<div className="incident-detail-meta"><span><Route size={14} aria-hidden="true"/>{guided?branch.label+' · 3 bước':'Chọn tình huống → 3 bước xử lý'}</span>{guided&&<button type="button" className="guide-jump" disabled={!actionFlow?.ready} onClick={()=>openRoutePart(actionFlow?.complete?'result':`stage-${actionFlow?.currentStage??0}`)}>{actionFlow?.complete?'Xem kết quả':actionFlow?.session?'Đến bước đang dở':'Xem việc đầu tiên'}<ChevronRight size={15} aria-hidden="true"/></button>}</div>}
  </header>
  <nav className="incident-detail-tabs" aria-label="Nội dung sự cố">
   <button type="button" aria-current={tab==='guide'?'page':undefined} onClick={()=>onTab('guide')}><FileText size={17} aria-hidden="true"/>Hướng dẫn</button>
   <button type="button" aria-current={tab==='ticket'?'page':undefined} onClick={()=>onTab('ticket')}><ClipboardCheck size={17} aria-hidden="true"/>Phiếu của tôi{followup&&<span><Clock3 size={12} aria-label="Có việc theo dõi"/></span>}</button>
  </nav>
  {tab==='guide'?<div className="incident-detail-body">
   {actionFlow?.problem?<IncidentFlowToolbar flow={actionFlow} onCase={setBranchId} onHelp={onHelp}/>:actionFlow?.safetyKind?<IncidentSafetyPanel kind={actionFlow.safetyKind} onSelect={actionFlow.safety} onLeave={()=>void actionFlow.leaveSafety()} onHelp={onHelp}/>:<>
   <aside className="il-boundary" data-calls={calls.length||undefined}><ShieldAlert size={17} aria-hidden="true"/><p>{life.boundary}</p>{calls.length>0&&<div className="il-calls" role="group" aria-label="Gọi khẩn cấp">{calls.map(number=><a key={number} href={'tel:'+number} aria-label={'Gọi '+number+' · '+EMERGENCY_LABELS[number]}><Phone size={15} aria-hidden="true"/>{number}</a>)}</div>}</aside>
   <IncidentSituation book={book} id={incident.id} selected={branchId} onSelect={setBranchId}/>
   {prep}
   <section className="il-route" key={'workflow:'+incident.id+':'+branch.id} aria-labelledby="il-route-title">
    <div className="ip-section-title"><div><span>{guided?'VIỆC CẦN LÀM LÚC NÀY':'MỞ BƯỚC BẠN ĐANG CẦN'}</span><h2 id="il-route-title">{presentation?.routeTitle||'3 bước xử lý'}</h2></div><span className="il-route-count">01—03</span></div>
    {actionFlow&&<IncidentFlowToolbar flow={actionFlow} onCase={setBranchId} onHelp={onHelp}/>}
    <div className="il-route-shortcuts" role="group" aria-label={'Mở nhanh cho '+branch.label}>
     <button type="button" aria-controls={targetId('tool')} aria-label={'Dùng công cụ: '+selectedBook.tool.title} title={selectedBook.tool.title} onClick={()=>openRoutePart('tool')}><Wrench size={17} aria-hidden="true"/> {presentation?.toolLabel||'Dùng công cụ'}</button>
     <button type="button" aria-controls={targetId('message')} aria-label={'Soạn tin: '+selectedMessage.title} title={selectedMessage.title} onClick={()=>openRoutePart('message')}><MessageCircle size={17} aria-hidden="true"/> {presentation?.messageLabel||'Soạn tin'}</button>
    </div>
    {foundAt&&foundAt.caseId===branch.id&&<div className="ig-found" role="status"><Search size={17} aria-hidden="true"/><span><small>{foundAt.source==='return'?'ĐÃ TRỞ LẠI ĐIỂM VƯỚNG':'ĐÃ MỞ TỪ TÌM KIẾM'} · BƯỚC {stageNumber(foundAt.target.stage)}</small><strong>{foundAt.title}</strong></span><button type="button" aria-label="Ẩn đánh dấu tìm kiếm" onClick={()=>setFoundAt(null)}><X size={16} aria-hidden="true"/></button></div>}
    <ol className="il-workflow">{workflowStages.map(({step,index},order)=>{const next=workflowStages[order+1];return <li key={step.title}><details id={targetId(`stage-${index}`)} className="il-stage ip-glass" data-action-current={actionFlow&&actionFlow.currentStage===index&&actionFlow.session?.status!=='resolved'||undefined} data-action-done={actionFlow?.session?.completedNodeIds.includes(`${incident.id}:${branch.id}:action-${index+1}`)||undefined} data-il-found={foundAt?.caseId===branch.id&&foundAt.target.stage===index&&!foundAt.target.obstacleId||undefined} open={view.stages.includes(index)} onToggle={event=>{if(event.target!==event.currentTarget)return;const open=event.currentTarget.open;if(open!==view.stages.includes(index))setView({stages:open?[...view.stages,index]:view.stages.filter(n=>n!==index)});}}>
     <summary data-il-target={'stage-'+index}><span className="il-stage-number" aria-hidden="true">{guided&&actionFlow?.session?.completedNodeIds.includes(`${incident.id}:${branch.id}:action-${index+1}`)?<Check size={18}/>:<>0{order+1}</>}</span><span><small>{foundAt?.caseId===branch.id&&foundAt.target.stage===index&&!foundAt.target.obstacleId?(foundAt.source==='return'?'ĐIỂM BẠN ĐANG THEO DÕI · ':'ĐOẠN BẠN TÌM · '):''}{guided?(actionFlow?.session?.completedNodeIds.includes(`${incident.id}:${branch.id}:action-${index+1}`)?'ĐÃ LÀM · ':actionFlow?.currentStage===index?'ĐANG LÀM · ':'XEM TRƯỚC · '):''}BƯỚC {order+1} / 3{index===(branch.toolAt??1)?' · CÓ CÔNG CỤ':''}</small><strong>{step.title}</strong></span><ChevronDown size={17} aria-hidden="true"/></summary>
     <div className="il-stage-body">{step.actions?<ul className="il-actions-list" aria-label="Việc cần làm">{step.actions.map(action=><li key={action}>{action}</li>)}</ul>:<p>{step.body}</p>}{guided?<details className="guide-criterion"><summary><CircleHelp size={16} aria-hidden="true"/><span>Khi nào đánh dấu bước này?</span><ChevronDown size={16} aria-hidden="true"/></summary><p>{step.check}</p></details>:<div className="il-step-result"><ClipboardCheck size={16} aria-hidden="true"/><span><strong>Xong bước này khi</strong>{step.check}</span></div>}
      {(!guided||actionFlow?.session?.unableNodeIds.includes(`${incident.id}:${branch.id}:action-${index+1}`)||(branch.obstacles||[]).some(item=>item.stage===index&&view.obstacles?.includes(item.id)))&&<IncidentStageObstacles stepNumber={order+1} incidentId={incident.id} caseId={branch.id} stage={index} items={branch.obstacles||[]} opened={view.obstacles||[]} ready={ready} scenario={selectedMessage.scenario} matchedId={foundAt?.caseId===branch.id?foundAt.target.obstacleId:undefined} matchedLabel={foundAt?.source==='return'?'ĐIỂM BẠN ĐANG THEO DÕI':undefined} onToggle={(id,open)=>setView({obstacles:open?[...new Set([...(view.obstacles||[]),id])]:(view.obstacles||[]).filter(value=>value!==id)})} onDraft={onDraft} onTrack={onFollowupSave?obstacleId=>{if(!ready||!branch.obstacles?.some(item=>item.id===obstacleId))return;remember({...workspace,proposal:{caseId:branch.id,obstacleId}});onTab('ticket',branch.id);}:undefined}/>}
      {index===(branch.toolAt??1)&&<IncidentToolbox deviceDraft={guided} key={incident.id+':'+branchId} incident={incident} book={book} branchId={branchId} ready={ready} workspace={toolWorkspace} onWorkspace={setToolWorkspace} onDraft={onDraft} onNote={onNote} onOpenTool={onOpenTool} ticketEvidence={ticket?.evidence??null} onKeep={onKeep} collapsed view={view} onView={setView}/>}
      {actionFlow&&<IncidentFlowStepAction flow={actionFlow} index={index} onConfirmed={next=>{if(next!==undefined){pendingJump.current={incidentId:incident.id,caseId:branch.id,target:`stage-${next}`};setView({stages:[next]});}else openRoutePart('result');}} onFallback={()=>setView({stages:[index],obstacles:[...new Set([...(view.obstacles||[]),...(branch.obstacles||[]).filter(item=>item.stage===index).map(item=>item.id)])]})}/>}
      {(!guided||!(branch.obstacles||[]).some(item=>item.stage===index))&&actionFlow?.session?.unableNodeIds.includes(`${incident.id}:${branch.id}:action-${index+1}`)&&!actionFlow.session.completedNodeIds.includes(`${incident.id}:${branch.id}:action-${index+1}`)&&<aside className="iflow-fallback"><span>HƯỚNG KHÁC KHI CHƯA LÀM ĐƯỢC</span><p>{branch.finish?.fallback}</p><button type="button" className="incident-detail-text-action" onClick={onHelp}><Phone size={16} aria-hidden="true"/>Tìm người hỗ trợ</button></aside>}
      {!next&&branch.finish&&<button type="button" className="il-route-next" aria-controls={targetId('result')} onClick={()=>openRoutePart('result')}><span><small>ĐỐI CHIẾU VIỆC ĐANG XỬ LÝ</small><strong>Xem kết quả cần có</strong></span><ChevronRight size={18} aria-hidden="true"/></button>}
      {!next&&<button type="button" className="il-inline-action" disabled={!ready} onClick={()=>onCreate(branch.id)}><ClipboardList size={16} aria-hidden="true"/>{ticket?'Ghi việc tiếp theo trong phiếu':'Tạo phiếu để theo dõi tiếp'}<ChevronRight size={15} aria-hidden="true"/></button>}
     </div>
    </details></li>;})}</ol>
   </section>
   {branch.finish&&<section id={targetId('result')} className="il-finish ip-glass" aria-labelledby="il-finish-title"><div className="ip-section-title"><div><span>KIỂM TRA KẾT QUẢ THỰC TẾ</span><h2 id="il-finish-title" tabIndex={-1} data-il-target="result">Kết quả cần có</h2></div><CheckCircle2 size={24} aria-hidden="true"/></div><p>{branch.finish.result}</p><details><summary><MessageCircle size={16} aria-hidden="true"/>Nếu chưa giải quyết được<ChevronDown size={16} aria-hidden="true"/></summary><p>{branch.finish.fallback}</p></details><div className="il-pitfall"><AlertTriangle size={16} aria-hidden="true"/><p>{branch.finish.avoid}</p></div></section>}
   {actionFlow&&<IncidentFlowFooter flow={actionFlow} onHelp={onHelp} onTicket={()=>onTab('ticket',branch.id)}/>}
   <section className="il-after" aria-label="Sau khi xử lý">
    <p className="il-after-label" aria-hidden="true">SAU KHI XỬ LÝ</p>
    <div className="incident-detail-followup il-keep">
     <div className="incident-detail-section-heading"><div><span>GHI VIỆC CÒN PHẢI HỎI LẠI</span><h2>{ticket?'Tiếp tục phiếu của bạn':'Có việc cần hỏi lại?'}</h2></div><IncidentDetailObject kind="followup" className="icx-followup-art"/></div>
     <p>Ghi ai đã trả lời, họ đồng ý gì và việc còn cần hỏi lại.</p>
     {followup&&<div className="ip-followup-peek" data-status={followup.status}><span>{INCIDENT_FOLLOWUP_STATUS[followup.status]}</span><p>{followup.task}</p></div>}
     <button type="button" className="incident-detail-primary" disabled={!ready} onClick={()=>onCreate(branch.id)}><ClipboardCheck size={18} aria-hidden="true"/>{ticket?'Mở phiếu của tôi':'Tạo phiếu theo dõi'}<ChevronRight size={17} aria-hidden="true"/></button>
    </div>
    <div className="il-after-list">
     {onOpenFix&&fixLinks.length>0&&<div className="il-fixes"><div className="il-after-head"><span>ĐỌC NHANH TRONG GỠ RỐI</span><h3 id={'il-fixes-title-'+incident.id}>Bài Gỡ rối liên quan</h3></div><ul aria-labelledby={'il-fixes-title-'+incident.id}>{fixLinks.map(fix=><li key={fix.ref}><button type="button" onClick={()=>onOpenFix(fix.ref)}><span className="il-fix-art" aria-hidden="true"><img src={fixArtSrc(fix)} alt="" width={44} height={44} loading="lazy" decoding="async" draggable={false}/></span><span><small>{fixGroupLabel(fix.group)} · khoảng {fix.time}</small><strong>{fix.title}</strong></span><ChevronRight size={16} aria-hidden="true"/></button></li>)}</ul></div>}
     <details className="il-later"><summary><Lightbulb size={17} aria-hidden="true"/>Giữ lại cho lần sau<ChevronDown size={16} aria-hidden="true"/></summary><p>{life.prevent}</p></details>
     <IncidentSources book={book}/>
     <button type="button" className="incident-detail-download" aria-label={"Tải hướng dẫn TXT: "+branch.label} onClick={()=>onDownload(branch.id)}><Download size={16} aria-hidden="true"/><span>Tải hướng dẫn này (TXT)<small>{branch.label}</small></span><ChevronRight size={16} aria-hidden="true"/></button>
    </div>
   </section>
   </>}
  </div>:<>
   {actionFlow&&actionRecords&&<IncidentGuideProgress incidentId={incident.id} records={actionRecords} ready={ready} saving={actionFlow.saving} error={actionFlow.error} onReload={()=>void actionFlow.reload()} onGuide={openSavedGuide} onFollowup={onFollowupSave&&!workspace.followup&&!workspace.proposal?startGuideFollowup:undefined} onResumeDraft={workspace.followup&&!workspace.proposal?()=>setFollowupResume(value=>value+1):undefined} draftLabel={book.branches.find(item=>item.id===workspace.followup?.value.caseId)?.label} followupError={guideFollowupError}/>}
   {!ticket&&!workspace.proposal&&!workspace.followup?<section className="incident-detail-empty"><IncidentDetailObject kind="followup" className="icx-empty-art"/><h2>Một chỗ ghi việc đang xử lý.</h2><p>Tạo phiếu khi cần giữ phản hồi và một việc muốn kiểm tra lại.</p><button type="button" className="incident-detail-primary" disabled={!ready} onClick={()=>onCreate(branch.id)}><ClipboardCheck size={18} aria-hidden="true"/>Tạo phiếu theo dõi</button><button type="button" className="incident-detail-text-action" onClick={()=>onTab('guide')}>Trở lại hướng dẫn</button></section>:<div className="incident-detail-body">
   {workspace.proposal?<IncidentFollowupProposal incidentId={incident.id} proposal={workspace.proposal} current={followup} draft={workspace.followup} ready={ready} onUse={()=>{if(!ready||!workspace.proposal)return;const editing=incidentFollowupProposalDraft(incident.id,workspace.proposal,followup),next=selectIncidentBranch(incident.id,workspace,workspace.proposal.caseId);remember({...next,proposal:undefined,followup:editing});}} onResume={()=>{if(!ready)return;const caseId=workspace.followup?.value.caseId,next=caseId?selectIncidentBranch(incident.id,workspace,caseId):workspace;remember({...next,proposal:undefined});}} onCancel={()=>{const proposal=workspace.proposal,source=book.branches.find(b=>b.id===proposal?.caseId)?.obstacles?.find(item=>item.id===proposal?.obstacleId);remember({...workspace,proposal:undefined});onTab('guide',proposal?.caseId,source?{stage:source.stage,obstacleId:source.id}:undefined);}}/>:<>
   {ticket&&<IncidentCaseContext ticket={ticket} onGuide={openSavedGuide}/>}
   {onFollowupSave&&<IncidentFollowupBoard incident={incident} branchId={branchId} followup={followup} editing={workspace.followup} ready={ready} creating={!ticket} resumeNonce={followupResume} onEditing={followup=>remember({...workspace,followup})} onSave={onFollowupSave} onDraft={onDraft}/>}
   {ticket&&<><fieldset className="incident-detail-record-fields"><legend>Kết quả trao đổi & thông tin đã giữ</legend><label>Nơi / người đã liên hệ<textarea rows={2} maxLength={2000} value={ticket.contact} disabled={!ready} onChange={event=>onUpdate({contact:event.target.value})} placeholder="Người hoặc bộ phận đã nhận · mã yêu cầu · nơi hỏi lại…"/></label><label>Thông tin & bằng chứng đã lưu<textarea rows={3} maxLength={2000} value={ticket.evidence} disabled={!ready} onChange={event=>onUpdate({evidence:event.target.value})} placeholder="Phản hồi, điều được đồng ý và nơi cất bản gốc…"/></label><p className="incident-detail-note">Chỉ ghi mô tả/nơi lưu; tệp bằng chứng gốc không được tải lên.</p></fieldset>
   {onReminder&&<IncidentReminderComposer key={'reminder:'+incident.id+':'+(incidentTicketCaseId(ticket)||'unlinked')} incident={incident} ready={ready} onReminder={onReminder} followup={followup} calendar={calendar} draft={workspace.reminders?.[incidentTicketCaseId(ticket)||'unlinked']} onDraftChange={draft=>{const key=incidentTicketCaseId(ticket)||'unlinked',reminders={...workspace.reminders};if(draft)reminders[key]=draft;else delete reminders[key];remember({...workspace,reminders});}}/>}
   {ticket.checkpoint&&<p className="il-old-checkpoint"><Clock3 size={14} aria-hidden="true"/>Mốc ghi trên phiếu: {ticket.checkpoint}. Đây là ghi chú, chưa phải lời nhắc trong Lịch.</p>}
   {done>0&&<details className="il-legacy"><summary><ClipboardCheck size={16} aria-hidden="true"/><span>Các bước đã lưu trước đây<small>{done} bước đã đánh dấu</small></span><ChevronDown size={17} aria-hidden="true"/></summary><div className="incident-detail-checks"><p className="ip-ticket-step-note">Giữ nguyên dấu tích của bản hướng dẫn trước; không tính là tiến độ lộ trình mới. Chỉ bỏ/chọn lại khi đúng việc bạn đã làm.</p>{incident.steps.map((step,index)=><Fragment key={step}><label><input type="checkbox" checked={ticket.completedSteps.includes(step)} disabled={!ready} onChange={()=>onToggle(step)}/><span aria-hidden="true">{ticket.completedSteps.includes(step)?<Check size={16}/>:index+1}</span><span className="ip-ticket-step-copy"><strong>{step}</strong></span></label></Fragment>)}</div></details>}
   <details className="il-safety-record"><summary><ShieldCheck size={16} aria-hidden="true"/>Ghi nhận an toàn riêng<ChevronDown size={16} aria-hidden="true"/></summary><p className="incident-detail-note">{incidentEvidence(ticket)}. Ghi nhận này độc lập với kết quả giải quyết và việc đang chờ.</p><button type="button" className="incident-detail-safety" aria-pressed={ticket.safe} disabled={!ready} onClick={()=>onUpdate({safe:!ticket.safe})}><span>{ticket.safe?<CheckCircle2 size={23}/>:<ShieldAlert size={23}/>}</span><span><strong>{ticket.safe?'Bạn ghi nhận đang an toàn':'Tôi tự nhận thấy đang an toàn'}</strong><small>Do bạn tự ghi nhận; chạm để thay đổi.</small></span></button></details>
   <div className="incident-detail-record-actions"><button type="button" className="incident-detail-primary" disabled={!ready||saving} onClick={async()=>{setSaving(true);try{await onSave();}finally{setSaving(false);}}}><Check size={18} aria-hidden="true"/>{saving?'Đang lưu…':'Lưu bản ghi'}</button>
   {onDownloadTicket&&<button type="button" className="incident-detail-secondary" disabled={!ready} onClick={onDownloadTicket}><Download size={17} aria-hidden="true"/>Tải phiếu TXT</button>}
   <button type="button" className="incident-detail-secondary" onClick={onHelp}><Phone size={17} aria-hidden="true"/>Danh bạ trợ giúp</button>
   <button type="button" className="incident-detail-secondary" onClick={()=>onTab('guide')}><FileText size={17} aria-hidden="true"/>Xem lại hướng dẫn xử lý</button></div></>}
   </>}
  </div>}
  </>}
 </article>;
}
