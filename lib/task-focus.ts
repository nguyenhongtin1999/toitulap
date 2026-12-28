// Nút "Bắt đầu" ở trang Việc: phần tính toán thuần, không chạm bản lưu hay màn hình.
import type {PersonalTask} from './task-board';
import type {FocusGoal,FocusRecord,FocusSession,FocusSound} from './focus-types';
import {createRecordId} from './record-id.mjs';
import {TASK_FOCUS_PREFIX,isTaskFocus} from './focus-session.mjs';

export type TaskFocusMinutes=2|25;
export type TaskFocusState='running'|'paused'|'asking';
/** Phiên chạy cho một bước nhỏ: hết giờ mà xong thì chỉ xong bước đó, việc gốc vẫn mở. */
const SMALL_PREFIX=TASK_FOCUS_PREFIX+'buoc:';
const SMALL_LINE='Bước nhỏ: ';
export const SMALL_STEP_MAX=120;
/** Hết giờ đã lâu thì thôi hỏi; mở app hôm sau không gặp lại câu hỏi của hôm trước. */
const ASK_FOR=12*60*60*1000;

/** Bước nhỏ nằm ở dòng đầu ghi chú của việc, nên bản lưu giữ nguyên dạng cũ và người dùng sửa được bằng tay. */
export function smallStep(task:Pick<PersonalTask,'notes'>):string{
 const line=(task.notes||'').split('\n',1)[0];
 return line.startsWith(SMALL_LINE)?line.slice(SMALL_LINE.length).trim().slice(0,SMALL_STEP_MAX):'';
}
/** Chữ trống là bỏ bước nhỏ; phần ghi chú còn lại giữ nguyên. */
export function withSmallStep(task:PersonalTask,step:string):PersonalTask{
 const text=step.replace(/\s+/g,' ').trim().slice(0,SMALL_STEP_MAX),notes=task.notes||'';
 const rest=notes.startsWith(SMALL_LINE)?notes.split('\n').slice(1).join('\n'):notes;
 const next=[text&&SMALL_LINE+text,rest].filter(Boolean).join('\n');
 if(next.length>1000)throw new Error('Ghi chú của việc này đã đầy. Bỏ bớt vài chữ rồi thử lại.');
 return {...task,notes:next};
}

const clip=(text:string)=>{const all=text.replace(/\s+/g,' ').trim();return all.length<=160?all:all.slice(0,159).trimEnd()+'…';};
/** Mục tiêu và mã phiên cho một lần chạm "Bắt đầu". Có bước nhỏ thì chạy đúng bước đó. */
export function taskFocusPlan(task:PersonalTask,minutes:number,sound:FocusSound):{goal:FocusGoal;sessionId:string}{
 const small=smallStep(task);
 return {
  goal:{objective:clip(small||task.text),source:{id:'task:'+task.id,title:task.text,app:'tasks',taskId:task.id,link:{app:'tasks',recordId:task.id,kind:'task'}},mode:'focus',minutes:String(minutes),sound},
  sessionId:(small?SMALL_PREFIX:TASK_FOCUS_PREFIX)+createRecordId(),
 };
}
export const ranSmallStep=(session:Pick<FocusSession,'id'>)=>session.id.startsWith(SMALL_PREFIX);

/** Phiên đang giữ bị thay khi bắt đầu việc khác: đủ để đưa lại, ở trạng thái tạm dừng. */
export function heldFocus(record:FocusRecord,seconds:number):{goal:FocusGoal;sessionId:string;legacySeconds?:number}|null{
 const session=record.session;
 if(!session||!['ready','running','paused','review'].includes(session.state)||session.state==='running'&&seconds<1)return null;
 const left=session.state==='running'?seconds:session.remaining;
 return {
  goal:{objective:session.objective,source:session.source,mode:session.mode,minutes:String(Math.max(1,Math.min(120,Math.round(session.duration/60)||25))),sound:record.sound},
  sessionId:(session.id.match(/^viec:(?:buoc:)?/)?.[0]||'')+createRecordId(),
  ...(session.mode==='focus'&&session.state!=='ready'&&left>0?{legacySeconds:left}:{}),
 };
}

/** Hết giờ một phiên mở từ trang Việc (hoặc giờ máy bị vặn lùi): đồng hồ trên đầu hỏi việc tới đâu. */
export function asksAfter(session:FocusSession|null,at:number):session is FocusSession{
 return !!session&&isTaskFocus(session.id)&&!!session.source?.taskId&&['expired','review'].includes(session.state)&&at-session.updatedAt<ASK_FOR;
}
/** Việc nào đang có giờ chạy, để dòng việc hiện nhãn thay cho nút. */
export function taskFocusActive(session:FocusSession|null,at:number):{taskId:string;state:TaskFocusState}|null{
 const taskId=session?.source?.taskId;
 if(!session||!taskId||session.mode!=='focus')return null;
 if(session.state==='running'||session.state==='paused')return {taskId,state:session.state};
 return asksAfter(session,at)?{taskId,state:'asking'}:null;
}
