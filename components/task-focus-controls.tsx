'use client';
import {ChevronUp,Play} from 'lucide-react';
import {hubFocusRecord,type HubEntry} from '../lib/task-hub';
import type {TaskFocusMinutes,TaskFocusState} from '../lib/task-focus';

/** Phần "Bắt đầu" của danh sách việc: việc nào đang có giờ chạy, dòng nào đang mở hai lựa chọn. */
export type TaskFocusRows={active:{taskId:string;state:TaskFocusState}|null;open:string|null;onToggle:(entryId:string)=>void;onStart:(entry:HubEntry,minutes:TaskFocusMinutes)=>void};
const CHOICES:{minutes:TaskFocusMinutes;label:string;hint:string}[]=[{minutes:2,label:'Chỉ 2 phút',hint:'Việc đang ngại'},{minutes:25,label:'25 phút',hint:'Làm một mạch'}];
const TAGS:Record<TaskFocusState,string>={running:'Đang làm',paused:'Tạm dừng',asking:'Hết giờ'};

const runningIn=(entry:HubEntry,focus?:TaskFocusRows)=>focus?.active&&entry.records?.some(record=>record.id===focus.active!.taskId)?focus.active.state:null;
/** Dòng đang mở hai lựa chọn thì cho phép xuống hàng. */
export const taskFocusOpen=(entry:HubEntry,focus?:TaskFocusRows)=>!!focus&&focus.open===entry.id&&!runningIn(entry,focus)&&!!hubFocusRecord(entry)||undefined;

export function TaskFocusControls({entry,focus,card=false}:{entry:HubEntry;focus?:TaskFocusRows;card?:boolean}){
 if(!focus)return null;
 const state=runningIn(entry,focus);
 if(state)return <span className="th-focus-tag" data-state={state}><i aria-hidden="true"/>{TAGS[state]}</span>;
 if(!hubFocusRecord(entry))return null;
 const open=focus.open===entry.id;
 return <>
  {!(card&&open)&&<button type="button" className="th-focus-go" aria-label={'Bắt đầu: '+entry.title} aria-expanded={open} onClick={()=>focus.onToggle(entry.id)}>{!open&&<Play size={14} strokeWidth={2.6} fill="currentColor" aria-hidden="true"/>}<span>Bắt đầu</span>{open&&<ChevronUp size={16} aria-hidden="true"/>}</button>}
  {open&&<div className="th-focus-pick" role="group" aria-label={'Bắt đầu trong bao lâu: '+entry.title}>{CHOICES.map(choice=><button type="button" key={choice.minutes} onClick={()=>focus.onStart(entry,choice.minutes)}><strong>{choice.label}</strong><small>{choice.hint}</small></button>)}</div>}
 </>;
}
/** Thẻ lớn: nút nằm ở chân thẻ. Thẻ của mini app khác không có nút này nên giữ nguyên. */
export function taskFocusFoot(entry:HubEntry,focus?:TaskFocusRows){
 return focus&&(runningIn(entry,focus)||hubFocusRecord(entry))?<div className="th-focus-foot"><TaskFocusControls entry={entry} focus={focus} card/></div>:undefined;
}
