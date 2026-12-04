import {ArrowUpRight,PenLine} from 'lucide-react';
import {TodayBoldIllustration} from './today-bold';
import type {DayStickerKind} from '../content/day-card-art';

export const WRITING_SCENARIOS:Array<{id:string;label:string;art:DayStickerKind}>=[
 {id:'roommate',label:'Ở cùng',art:'home'},
 {id:'landlord',label:'Chủ trọ',art:'keys'},
 {id:'work',label:'Báo trễ',art:'work'},
 {id:'decline',label:'Từ chối',art:'rest'},
 {id:'support',label:'Nhờ hỗ trợ',art:'words'},
 {id:'move',label:'Báo chuyển phòng',art:'pack'},
 {id:'leave',label:'Xin nghỉ',art:'planner'},
 {id:'cook',label:'Rủ nấu chung',art:'meal'},
 {id:'wish',label:'Lời chúc',art:'words'},
 {id:'reschedule',label:'Đổi lịch hẹn',art:'planner'},
];

const QUICK_STARTS=[
 {scenario:'roommate',label:'Nhắc nhẹ',art:'home' as DayStickerKind},
 {scenario:'work',label:'Báo chậm',art:'work' as DayStickerKind},
 {scenario:'support',label:'Nhờ hỗ trợ',art:'words' as DayStickerKind},
];

function WritingStamp(){
 return <span className="writing-genz-stamp" aria-hidden="true"><svg viewBox="0 0 112 100" fill="none" focusable="false"><path d="M27 17C38 7 54 11 61 17C76 5 92 15 93 29C110 34 110 54 98 62C105 79 89 94 74 87C63 100 43 95 37 84C20 91 5 77 12 62C-1 49 10 28 24 29Z" fill="#ffd51e" stroke="#fffdf7" strokeWidth="7" strokeLinejoin="round"/><path d="M37 30H74M37 74H74" stroke="#202227" strokeOpacity=".4" strokeDasharray="3 3"/></svg><span><strong>NÓI</strong><strong>RÕ Ý</strong></span></span>;
}

export function WritingGenzCover(){
 return <section className="writing-genz-cover" aria-label="Soạn lời theo giọng của bạn">
  <span className="writing-genz-tag">SOẠN LỜI · THEO GIỌNG BẠN</span>
  <div className="writing-genz-cover-focus"><div><h2>Lời của bạn.<br/><span>Rõ ý hơn.</span></h2><p>Chọn một câu mở, sửa cho hợp chuyện của mình.</p></div><div className="writing-genz-cover-art" aria-hidden="true"><img src="/writing-art/messages-v1.webp" alt="" width={1254} height={1254} decoding="async"/><WritingStamp/></div></div>
  <ol className="writing-genz-cover-steps" aria-label="Cách dùng Soạn lời"><li><span>01</span>Chọn mẫu</li><li><span>02</span>Chỉnh lời</li><li><span>03</span>Sao chép</li></ol>
 </section>;
}

/** Opening a starter only requests the existing preview; it never uses or saves it. */
export function WritingQuickStarts({onPreview}:{onPreview:(scenario:string)=>void}){
 return <section className="writing-genz-starters" aria-label="Mẫu để xem thử"><header><h3>Một câu để bắt đầu.</h3><span>Chọn rồi sửa</span></header><div>{QUICK_STARTS.map(item=><button key={item.scenario} type="button" aria-label={`Xem thử mẫu ${item.label}`} onClick={()=>onPreview(item.scenario)}><TodayBoldIllustration kind={item.art}/><strong>{item.label}</strong><ArrowUpRight size={15} aria-hidden="true"/></button>)}</div></section>;
}

export function WritingScenarioPicker({value,onChange}:{value:string;onChange:(scenario:string)=>void}){
 return <fieldset className="writing-genz-scenarios"><legend><span>01</span>Chọn tình huống</legend><div>{WRITING_SCENARIOS.map(item=><button type="button" key={item.id} aria-pressed={value===item.id} onClick={()=>onChange(item.id)}><TodayBoldIllustration kind={item.art}/><span>{item.label}</span></button>)}</div></fieldset>;
}

export function WritingDraftHeading({count,pending}:{count:number;pending:boolean}){
 return <header className="writing-genz-draft-heading"><span className="writing-genz-pen" aria-hidden="true"><PenLine size={23}/></span><div><span>{pending?'PHẦN ĐANG GÕ · CHƯA LƯU':'GÓC VIẾT CỦA BẠN'}</span><h3>Bản đang viết</h3></div><small aria-label={`${count} trên 3000 ký tự`}>{count}<span>/3000</span></small></header>;
}
