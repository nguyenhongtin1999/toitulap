'use client';
import {useState} from 'react';
import {Check,ChevronRight} from 'lucide-react';
import {focusMinutes,FOCUS_SOUNDS} from '../lib/focus-session.mjs';
import {foldDesk} from '../lib/desk-workspace.mjs';
import type {FocusChoice,FocusGoal,FocusSound} from '../lib/focus-types';

export function FocusGoalEditor({value,onChange,choices}:{value:FocusGoal;onChange:(goal:FocusGoal)=>void;choices:FocusChoice[]}){
 const [query,setQuery]=useState(''),[picking,setPicking]=useState(false);
 const selected=value.source?choices.find(row=>row.source.id===value.source!.id):null;
 const candidates=choices.filter(row=>row.available&&foldDesk(row.source.title+' '+row.status).includes(foldDesk(query)));
 const patch=(patch:Partial<FocusGoal>)=>onChange({...value,...patch});
 return <div className="df-goal-editor">
  <label className="df-field">Một việc muốn làm<textarea maxLength={160} rows={3} value={value.objective} onChange={e=>patch({objective:e.target.value})} placeholder="Ví dụ: viết phần mở đầu bài thuyết trình"/><small>{value.objective.length}/160 · Có thể là việc ngoài ứng dụng.</small></label>
  <button className="df-source-picker" onClick={()=>setPicking(!picking)} aria-expanded={picking}><span><strong>{value.source?'Đổi việc đã chọn':'Chọn từ Việc & nguồn liên kết'}</strong><small>{value.source?.title||'Chọn đúng một việc bạn đã ghi'}</small></span><ChevronRight size={20}/></button>
  {value.source&&<div className="df-source-note"><span>{selected?.available?'Đang liên kết đúng nguồn.':selected?selected.status:'Nguồn không còn hoặc chưa mở được.'} Mục tiêu đã chọn vẫn được giữ.</span><button onClick={()=>patch({source:null})}>Giữ làm mục tiêu riêng</button></div>}
  {picking&&<section className="df-source-list" aria-label="Chọn việc thật"><label className="df-field">Tìm việc<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Tên việc hoặc nội dung nguồn…"/></label>{candidates.slice(0,30).map(row=><button key={row.source.id} onClick={()=>{patch({source:row.source,objective:row.source.title.slice(0,160)});setPicking(false);}}><strong>{row.source.title}</strong><small>{row.status}</small></button>)}{!candidates.length&&<p>Chưa có việc phù hợp. Bạn có thể nhập mục tiêu riêng ở trên.</p>}{candidates.length>30&&<p>Thêm từ khóa để tìm trong {candidates.length} việc.</p>}</section>}
  <fieldset className="df-options"><legend>Cách bắt đầu</legend>{[['focus','Đồng hồ trong app','Giữ một mục tiêu cùng đồng hồ trên đầu app.'],['external','Đồng hồ ngoài','Giữ việc đã chọn rồi dùng đồng hồ của bạn.'],['untimed','Làm ngay, không hẹn','Giữ mục tiêu; không tạo bộ đếm.']].map(([id,title,note])=><button key={id} type="button" aria-pressed={value.mode===id} onClick={()=>patch({mode:id as FocusGoal['mode']})}><span><strong>{title}</strong><small>{note}</small></span>{value.mode===id&&<Check size={18}/>}</button>)}</fieldset>
  {value.mode==='focus'&&<><label className="df-field">Thời lượng (phút)<input inputMode="numeric" maxLength={3} value={value.minutes} onChange={e=>patch({minutes:e.target.value})} aria-invalid={focusMinutes(value.minutes)===null}/>{focusMinutes(value.minutes)===null&&<small className="df-error">Nhập số phút nguyên từ 1 đến 120.</small>}</label><div className="df-chips">{[10,25,45].map(n=><button key={n} aria-pressed={value.minutes===String(n)} onClick={()=>patch({minutes:String(n)})}>{n} phút</button>)}</div><fieldset className="df-options"><legend>Âm nền tùy chọn</legend>{FOCUS_SOUNDS.map((sound:FocusSound)=><button key={sound} aria-pressed={value.sound===sound} onClick={()=>patch({sound})}>{sound}{value.sound===sound&&<Check size={17}/>}</button>)}</fieldset><p className="df-caption">Mưa nhẹ và Quán nhỏ là âm tổng hợp trên thiết bị. Âm không tự bật khi quay lại; có thể tắt bất cứ lúc nào.</p></>}
 </div>;
}
