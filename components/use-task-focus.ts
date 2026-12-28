'use client';
// Nối nút "Bắt đầu" ở trang Việc với đồng hồ của app: bắt đầu, hỏi khi hết giờ, chuông.
import {useCallback,useEffect,useRef,useState} from 'react';
import type {FocusController} from './use-focus-session';
import type {FocusRecord} from '../lib/focus-types';
import {isTaskFocus} from '../lib/focus-session.mjs';
import {createRecordId} from '../lib/record-id.mjs';
import {createTaskBell} from '../lib/task-bell.mjs';
import {applyTaskAction,undoTaskAction,type PersonalTask,type TaskUndo} from '../lib/task-board';
import {heldFocus,ranSmallStep,smallStep,taskFocusActive,taskFocusPlan,withSmallStep,type TaskFocusMinutes,type TaskFocusState} from '../lib/task-focus';

export type TaskFocusNotice={id:string;message:string;undo:()=>void};
export type TaskFocusUi={active:{taskId:string;state:TaskFocusState}|null;start:(record:PersonalTask,app:string,minutes:TaskFocusMinutes)=>void;notice:TaskFocusNotice|null;onNoticeClose:()=>void};
/** Trả lời câu hỏi khi hết giờ. Chuỗi trống là đã xong; có chữ là lời báo để người dùng thử lại. */
export type TaskFocusAnswers={done:()=>Promise<string>;more:()=>Promise<string>;split:(step:string)=>Promise<string>};
type Options={
 controller:FocusController;items:PersonalTask[];at:number;
 save:(items:PersonalTask[])=>boolean;
 /** Lệnh đồng hồ kèm âm nền của app; âm nền phải được mở ngay trong cú chạm nên đưa vào từ ngoài. */
 command:(command:Record<string,unknown>,primed?:AudioContext|null)=>Promise<FocusRecord|null>;
 prime:()=>AudioContext|null;
 /** Trang Việc đang mở: lời báo hiện ngay trong trang; ở trang khác thì dùng lời báo chung của app. */
 inHub:boolean;say:(message:string,undo?:TaskUndo|null)=>void;
};
const FAILED='Chưa lưu được. Hãy thử lại.';
const reason=(cause:unknown)=>cause instanceof Error?cause.message:FAILED;

export function useTaskFocus(options:Options):{ui:TaskFocusUi;answers:TaskFocusAnswers}{
 const latest=useRef(options);latest.current=options;
 const {controller,items,at}=options,session=controller.record.session,ready=controller.ready;
 const [notice,setNotice]=useState<TaskFocusNotice|null>(null);
 const bell=useRef<ReturnType<typeof createTaskBell>|null>(null),busy=useRef(false);
 if(!bell.current)bell.current=createTaskBell();
 useEffect(()=>()=>bell.current?.close(),[]);
 useEffect(()=>{if(!notice)return;const timer=setTimeout(()=>setNotice(null),8000);return()=>clearTimeout(timer);},[notice]);

 const tell=(message:string,undo:TaskUndo|null)=>{
  if(!latest.current.inHub||!undo){latest.current.say(message,undo);return;}
  setNotice({id:createRecordId(),message,undo:()=>{
   setNotice(null);
   try{if(!latest.current.save(undoTaskAction(latest.current.items,undo)))throw new Error(FAILED);latest.current.say('Đã hoàn tác.');}catch(cause){latest.current.say(reason(cause));}
  }});
 };
 const begin=async(id:string,app:string,minutes:TaskFocusMinutes)=>{
  if(busy.current)return'';busy.current=true;
  // Hai dòng này phải chạy ngay trong cú chạm, trước mọi lần chờ, nếu không iPhone chặn tiếng.
  bell.current!.wake();let primed=latest.current.prime();
  try{
   const now=latest.current,task=now.items.find(item=>item.id===id),before=now.controller.record.session;
   if(!task||task.done||task.deletedAt||task.archivedAt)throw new Error('Việc này không còn trong danh sách đang làm.');
   if(!now.controller.ready)throw new Error(now.controller.error||'Đồng hồ chưa sẵn sàng. Hãy thử lại sau một chút.');
   const held=before?.source?.taskId===id?null:heldFocus(now.controller.record,now.controller.seconds);
   const plan=taskFocusPlan(task,minutes,now.controller.record.sound);
   if(!await now.controller.send({type:'prepare',...plan,replace:true}))throw new Error('Chưa chạy được giờ. Hãy thử lại.');
   const opened=primed;primed=null;
   if((await now.command({type:'start'},opened))?.session?.state!=='running')throw new Error('Chưa chạy được giờ. Hãy thử lại.');
   setNotice(held?{id:createRecordId(),message:'Đã chuyển sang việc này.',undo:()=>{
    setNotice(null);const current=latest.current.controller;
    if(current.record.session?.id!==plan.sessionId){latest.current.say('Phiên đã đổi nên chưa quay lại được.');return;}
    void current.send({type:'prepare',...held,replace:true}).then(result=>latest.current.say(result?'Đã đưa việc trước lại, đang tạm dừng.':FAILED));
   }}:null);
   // Đang là dự định thì từ lúc này thành đang dở.
   const started=applyTaskAction(latest.current.items,{type:'start',id,app});
   if(started.undo&&!latest.current.save(started.items))latest.current.say('Giờ đang chạy, nhưng chưa lưu được việc này là đang dở.');
   return'';
  }finally{busy.current=false;if(primed)void primed.close();}
 };
 const answer=async(run:(id:string)=>Promise<string>)=>{
  const id=latest.current.controller.record.session?.source?.taskId;
  try{return id?await run(id):'Phiên này không còn. Hãy mở lại từ trang Việc.';}catch(cause){return reason(cause);}
 };
 const end=()=>latest.current.command({type:'end',confirm:true});
 const answers:TaskFocusAnswers={
  done:()=>answer(async id=>{
   const now=latest.current,task=now.items.find(item=>item.id===id),current=now.controller.record.session!;
   if(!task||task.done||task.deletedAt||task.archivedAt){await end();now.say('Việc này không còn trong danh sách đang làm.');return'';}
   const small=ranSmallStep(current),clears=small&&smallStep(task)===current.objective;
   if(!small||clears){
    const next=applyTaskAction(now.items,small?{type:'save',item:withSmallStep(task,'')}:{type:'complete',id});
    if(!now.save(next.items))throw new Error(FAILED);
    const stepsLeft=!!task.plan&&next.items.some(item=>item.plan?.id===task.plan!.id&&!item.done&&!item.deletedAt&&!item.archivedAt);
    await end();tell(small?'Xong bước nhỏ. Làm tiếp khi bạn muốn.':stepsLeft?'Xong một bước của kế hoạch.':'Đã ghi nhận hoàn thành.',next.undo);
   }else{await end();now.say('Xong bước nhỏ. Làm tiếp khi bạn muốn.');}
   return'';
  }),
  more:()=>answer(id=>begin(id,'tasks',25)),
  split:step=>answer(async id=>{
   if(!step.trim())return'Ghi một bước thật nhỏ trước đã.';
   const now=latest.current,task=now.items.find(item=>item.id===id);
   if(!task)throw new Error('Việc này không còn trong danh sách đang làm.');
   const next=applyTaskAction(now.items,{type:'save',item:withSmallStep(task,step)});
   if(!now.save(next.items))throw new Error(FAILED);
   await end();tell('Đã giữ bước nhỏ. Chạm Bắt đầu khi sẵn sàng.',next.undo);return'';
  }),
 };

 // Chuông chỉ kêu khi vừa hết giờ; mở lại app sau đó thì chỉ thấy câu hỏi.
 const seen=useRef<{id:string;deadline:number}|null>(null);
 useEffect(()=>{
  const before=seen.current;seen.current=session?.state==='running'&&session.deadline?{id:session.id,deadline:session.deadline}:null;
  if(!before||session?.state!=='expired'||session.id!==before.id)return;
  if(isTaskFocus(session.id)){if(Date.now()-before.deadline<20_000)void bell.current?.ring();}
  // Phiên cũ không gắn với việc nào: không có gì để hỏi, chỉ báo là đã hết giờ.
  else latest.current.say(`Hết ${Math.round(session.duration/60)} phút: ${session.objective}`);
 },[session?.id,session?.state,session?.deadline]);
 // Đánh dấu xong, tạm cất hay xoá việc ở chỗ khác thì đồng hồ của việc đó cũng dừng.
 const task=session&&isTaskFocus(session.id)?items.find(item=>item.id===session.source?.taskId):undefined;
 const over=ready&&!!session&&session.state!=='ended'&&!!task&&!!(task.done||task.deletedAt||task.archivedAt);
 useEffect(()=>{if(over)void latest.current.command({type:'end',confirm:true});},[over]);

 const onNoticeClose=useCallback(()=>setNotice(null),[]);
 const active=ready?taskFocusActive(session,at):null;
 return {
  ui:{active,notice,onNoticeClose,start:(record,app,minutes)=>{void begin(record.id,app,minutes).catch(cause=>latest.current.say(reason(cause)));}},
  answers,
 };
}
