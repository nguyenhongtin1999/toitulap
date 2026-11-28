'use client';
import {ThumbsDown,ThumbsUp} from 'lucide-react';
import type {DayFeedbackChoice} from '../lib/everyday';

export function DayFeedback({kind,feedback,remember,onChoice}:{kind:string;feedback:DayFeedbackChoice[];remember:boolean;onChoice:(kind:string,choice:DayFeedbackChoice['choice'])=>void}){
 const value=feedback.find(f=>f.kind===kind)?.choice;
 return <details className="day-feedback"><summary>Gợi ý này có hợp với bạn?</summary><div className="day-feedback-choices" role="group" aria-label="Phản hồi về loại gợi ý"><button aria-pressed={value==='helpful'} onClick={()=>onChoice(kind,'helpful')}><ThumbsUp size={16}/>Hữu ích</button><button aria-pressed={value==='less'} onClick={()=>onChoice(kind,'less')}><ThumbsDown size={16}/>Ít phù hợp</button></div><p>{remember?'Nhớ lựa chọn gần nhất cho loại gợi ý này.':'Chỉ dùng trong lần mở Hôm nay này.'} Không đổi việc hay tiến độ của bạn.</p></details>;
}
