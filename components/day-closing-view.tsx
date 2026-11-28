'use client';
import {useState} from 'react';
import {ArrowRight,BookOpen,Check,ChevronDown,Leaf,MoonStar} from 'lucide-react';
import {dayClosing} from '../lib/day-plan.mjs';
import type {PersonalTask} from '../lib/task-board';

export function DayClosingView({items,now,paused,onJournal,onMove,onRest}:{items:PersonalTask[];now:Date;paused:boolean;onJournal:()=>void;onMove:(id:string)=>void;onRest:()=>void}){
 const review=dayClosing(items,now),[selected,setSelected]=useState('');
 const selectedTask=review.pending.find(task=>task.id===selected);
 return <details className="day-closing">
  <summary><span className="day-closing-moon"><MoonStar size={24}/></span><span><small>MỘT ĐIỂM DỪNG</small><strong>Khép ngày theo cách bạn chọn</strong><span>Nhìn lại, để dành một việc, hoặc nghỉ thôi.</span></span><ChevronDown size={19}/></summary>
  <div className="day-closing-body">
   <div className="day-closing-note"><span>HÔM NAY, BẠN ĐÃ GHI</span><h3>{review.completed.length?`${review.completed.length} việc đã làm xong.`:'Chưa ghi việc hoàn thành.'}</h3><p>Chỉ tính những việc bạn tự xác nhận. Không có bản ghi không có nghĩa là bạn chưa làm được gì.</p>{review.completed.length>0&&<ul>{review.completed.slice(0,3).map(task=><li key={task.id}><Check size={16}/><span>{task.text}</span></li>)}</ul>}{review.completed.length>3&&<small>Và {review.completed.length-3} việc khác trong Việc.</small>}</div>
   <button className="day-closing-journal" onClick={onJournal}><BookOpen size={20}/><span><strong>Giữ lại một điều hôm nay</strong><small>Nhật ký tuỳ chọn. Chưa tự lưu điều gì.</small></span><ArrowRight size={18}/></button>
   {review.pending.length>0&&<div className="day-closing-tomorrow"><label htmlFor="day-tomorrow-task">Để một việc cho ngày mai · tuỳ chọn</label><select id="day-tomorrow-task" value={selectedTask?selected:''} onChange={event=>setSelected(event.target.value)}><option value="">Tự chọn một việc đang có</option>{review.pending.map(task=><option value={task.id} key={task.id}>{task.text}</option>)}</select><button disabled={!selectedTask} onClick={()=>{if(selectedTask)onMove(selectedTask.id);}}>Xem & xác nhận đổi ngày <ArrowRight size={16}/></button><small>Giữ nguyên việc gốc. Không tạo bản sao hay bật nhắc nhở.</small></div>}
   <button className="day-closing-rest" onClick={onRest} disabled={paused}><Leaf size={18}/>{paused?'Bạn đang tạm nghỉ':'Hôm nay dừng ở đây cũng được'}</button>
  </div>
 </details>;
}
