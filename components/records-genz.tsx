import type {ReactNode} from 'react';
import {ArrowUpRight,PenLine} from 'lucide-react';
import {TodayBoldIllustration} from './today-bold';
import type {DayStickerKind} from '../content/day-card-art';

/** Decorative stickers carry no dates, progress or user records. */
export function RecordSticker({kind}:{kind:'journal'|'calendar'}){
 const path=kind==='journal'?'M29 20C38 6 58 7 69 17C88 2 110 12 113 26C136 25 146 49 128 65C140 87 117 105 99 95C83 111 59 108 49 96C25 106 7 85 17 68C-1 50 9 25 29 20Z':'M19 18H125Q133 18 133 26V43C114 43 114 69 133 69V86Q133 94 125 94H19Q11 94 11 86V69C30 69 30 43 11 43V26Q11 18 19 18Z';
 return <span className={'records-genz-sticker sticker-'+kind} aria-hidden="true"><svg viewBox="0 0 144 112" fill="none" focusable="false"><path d={path} fill={kind==='journal'?'#ffd51e':'#345bdd'} stroke="white" strokeWidth="7" strokeLinejoin="round"/><path d={path} stroke="#202227" strokeOpacity=".35" strokeWidth="1.2"/></svg><span>{(kind==='journal'?['GIỮ','LẠI']:['ĐÚNG','LÚC']).map(word=><strong key={word}>{word}</strong>)}</span></span>;
}

export function RecordRecapCover({day,title,description,calendar=false,onNote,disabled=false}:{day:string;title:string;description:ReactNode;calendar?:boolean;onNote?:()=>void;disabled?:boolean}){
 return <header className="activity-recap-cover records-genz-cover" data-cover={calendar?'calendar':'journal'}>
  <span className="records-genz-tag">{calendar?'XEM LẠI NGÀY NÀY':'NHẬT KÝ CỦA BẠN'}</span>
  <div className="records-genz-cover-focus"><div className="activity-cover-copy"><h2>{title}</h2><p>{description}</p></div><div className="records-genz-cover-art" aria-hidden="true"><img src="/record-art/journal-desk-v1.webp" alt="" width={1254} height={1254} decoding="async"/><RecordSticker kind="journal"/></div></div>
  <div className="records-genz-cover-footer"><span className="records-genz-date-ticket"><strong>{Number(day.slice(-2))}</strong><span>tháng {Number(day.slice(5,7))}<small>{day.slice(0,4)}</small></span></span>{onNote&&<button type="button" className="records-genz-note-shortcut" disabled={disabled} onClick={onNote}><PenLine size={16}/><span>Ghi chú riêng</span><ArrowUpRight size={15}/></button>}</div>
 </header>;
}

export function RecordCalendarHeading({year,month}:{year:string;month:number}){
 return <div className="records-genz-calendar-cover"><div><span className="records-genz-tag">LỊCH CỦA BẠN · {year}</span><h2>Tháng <strong>{month}</strong></h2><p>Giữ những mốc mình muốn nhớ.</p></div><div className="records-genz-calendar-art" aria-hidden="true"><img src="/record-art/calendar-desk-v1.webp" alt="" width={1254} height={1254} decoding="async"/><RecordSticker kind="calendar"/></div></div>;
}

const appKinds:Record<string,DayStickerKind>={meal:'meal',shopping:'home',pack:'keys',homecare:'home',money:'money',calendar:'event',tasks:'work',work:'work',checklist:'planner',today:'work',journal:'planner'};
export function RecordActivityArt({app}:{app:string}){
 return <span className="records-genz-source-art" aria-hidden="true"><TodayBoldIllustration kind={appKinds[app]||'planner'}/></span>;
}
export function RecordQuestionArt({question}:{question:string}){
 const kind:DayStickerKind=question.startsWith('sleep')||question==='rest'?'rest':['breakfast','lunch','dinner'].includes(question)?'meal':question==='movement'?'keys':question==='evening-actual'?'home':'work';
 return <span className="records-genz-question-art" aria-hidden="true"><TodayBoldIllustration kind={kind}/></span>;
}
