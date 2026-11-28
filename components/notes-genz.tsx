import {Archive,ArrowUpRight,Lightbulb,Paintbrush,Pencil,Plus,RotateCcw,StickyNote,Type} from 'lucide-react';
import {noteStrokePath,paperNoteText} from '../lib/paper-note.mjs';
import type {PersonalTask,TaskFilter} from '../lib/task-board';
import type {PaperNote} from '../lib/paper-note-types';

function NotesStamp(){
 return <span className="notes-genz-stamp" aria-hidden="true"><svg viewBox="0 0 112 100" fill="none" focusable="false"><path d="M27 17C38 7 54 11 61 17C76 5 92 15 93 29C110 34 110 54 98 62C105 79 89 94 74 87C63 100 43 95 37 84C20 91 5 77 12 62C-1 49 10 28 24 29Z" fill="#ffd51e" stroke="#fffdf7" strokeWidth="7" strokeLinejoin="round"/></svg><span><strong>CỨ GHI</strong><strong>THÔI!</strong></span></span>;
}

/** Decorative cover; the action opens the existing paper editor, without saving a record. */
export function NotesCover({onNew}:{onNew:()=>void}){
 return <section className="notes-genz-cover" aria-label="Một chỗ cho điều bạn muốn ghi"><span className="notes-genz-tag">HỘP GHI NHANH</span><div className="notes-genz-cover-focus"><div><h2>Chợt nghĩ.<br/><span>Cứ ghi.</span></h2><p>Cất một điều khỏi đầu. Một dòng hay vài nét vẽ đều được.</p></div><div className="notes-genz-cover-art" aria-hidden="true"><img src="/notes-art/quick-thought-v1.webp" alt="" width={1254} height={1254} decoding="async"/><NotesStamp/></div></div><button type="button" className="notes-genz-new" onClick={onNew}><span><Plus size={20} aria-hidden="true"/>Ghi mới</span><ArrowUpRight size={19} aria-hidden="true"/></button><div className="notes-genz-tools" aria-label="Các cách ghi chú"><span><Type size={14} aria-hidden="true"/>Gõ chữ</span><span><Paintbrush size={14} aria-hidden="true"/>Vẽ tay</span><span><StickyNote size={14} aria-hidden="true"/>Giấy màu</span></div></section>;
}

export function NotesShelfHeading({count}:{count:number}){
 return <header className="notes-genz-shelf-heading"><div><span>GHI CHÚ CỦA BẠN</span><h2>Những điều đã cất.</h2></div><span className="notes-genz-count" aria-label={`${count} ghi chú đang giữ`}><strong>{count.toLocaleString('vi-VN')}</strong><small>đang giữ</small></span></header>;
}

export function NotesResultsHeading({filter,total,query}:{filter:TaskFilter;total:number;query:string}){
 const heading=filter==='ideas'?'Ý tưởng của bạn':filter==='archive'?'Đang lưu trữ':filter==='trash'?'Đã xoá':'Tất cả ghi chú';
 return <div className="notes-genz-results-heading"><h3>{heading}</h3><span role="status">{total} {query?'kết quả':'mục'}</span></div>;
}

function NoteSketch({note}:{note:PaperNote}){
 const bottom=note.strokes.reduce((max,stroke)=>stroke.points.reduce((value,point)=>Math.max(value,point[1]),max),350);
 return <svg className="notes-genz-sketch" viewBox={`0 0 1000 ${bottom+60}`} preserveAspectRatio="xMinYMin meet" role="img" aria-label={`Bản xem trước ${note.strokes.length} nét vẽ`}>{note.strokes.map((stroke,index)=><path key={index} d={noteStrokePath(stroke.points)} fill="none" stroke={stroke.color} strokeWidth={stroke.width} strokeLinecap="round" strokeLinejoin="round" opacity={stroke.tool==='marker'?.34:.94}/>)}</svg>;
}

/** Only displays the saved text, paper colour and drawing. Opening a card never promotes it. */
export function NotesCard({item,onOpen,onRestore}:{item:PersonalTask;onOpen:()=>void;onRestore?:()=>void}){
 const title=item.paper?.title.trim()||item.text;
 const raw=item.paper?paperNoteText(item.paper).trim():item.notes?.trim()||'';
 const preview=raw===title?'':raw.startsWith(title+'\n')?raw.slice(title.length).trim():raw;
 const label=item.promoted?'Việc đã chọn':item.kind==='idea'?'Ý tưởng':'Ghi nhanh';
 const Icon=item.promoted?ArrowUpRight:item.kind==='idea'?Lightbulb:Pencil;
 return <article className="notes-genz-card" data-paper={item.paper?.paper||(item.kind==='idea'?'mint':'cream')} data-state={item.deletedAt?'trash':item.archivedAt?'archive':'saved'}><span className="notes-genz-tape" aria-hidden="true"/><button type="button" className="notes-genz-card-open" onClick={onOpen} aria-label={(item.deletedAt?'Xem mục đã xoá: ':'Mở ghi chú: ')+title}><span className="notes-genz-card-kind"><Icon size={13} aria-hidden="true"/>{label}</span><strong className="notes-genz-card-title">{title}</strong>{preview&&<span className="notes-genz-card-preview">{preview.slice(0,220)}</span>}{!!item.paper?.strokes.length&&<NoteSketch note={item.paper}/>}<span className="notes-genz-card-meta"><span>{item.source||item.createdAt}</span><ArrowUpRight size={15} aria-hidden="true"/></span></button>{onRestore&&<button type="button" className="notes-genz-card-restore" onClick={onRestore} aria-label={(item.deletedAt?'Khôi phục: ':'Đưa lại danh sách: ')+title}><RotateCcw size={14} aria-hidden="true"/>{item.deletedAt?'Khôi phục':'Đưa lại'}</button>}</article>;
}

function EmptyNotesArt(){
 return <svg className="notes-genz-empty-art" viewBox="0 0 120 100" fill="none" aria-hidden="true" focusable="false"><ellipse cx="62" cy="88" rx="43" ry="5" fill="#202227" fillOpacity=".1"/><path d="M18 23L82 15L91 77L27 85Z" fill="#ddd1fc" stroke="#fffdf7" strokeWidth="6" strokeLinejoin="round"/><path d="M38 9L104 18L96 83L30 74Z" fill="#ffd51e" stroke="#fffdf7" strokeWidth="6" strokeLinejoin="round"/><path d="M49 31L84 36M47 43L76 47M45 55L69 59" stroke="#263a9d" strokeWidth="2.3" strokeLinecap="round"/><path d="M25 64L61 17L72 26L36 73L23 80Z" fill="#345bdd" stroke="#fffdf7" strokeWidth="4" strokeLinejoin="round"/><path d="M25 64L36 73L23 80Z" fill="#fffdf7"/><path d="M22 79L26 70L31 75Z" fill="#202227"/><path d="M60 19L69 26" stroke="#ffd51e" strokeWidth="3"/></svg>;
}

export function NotesEmpty({filter,query,onNew}:{filter:TaskFilter;query:string;onNew:()=>void}){
 const searching=!!query;
 const heading=searching?'Chưa tìm thấy ghi chú':filter==='trash'?'Thùng rác đang trống.':filter==='archive'?'Chưa có mục lưu trữ.':filter==='ideas'?'Cho ý tưởng một chỗ ở.':'Bắt đầu bằng một dòng.';
 const description=searching?'Thử vài từ trong tiêu đề hoặc nội dung.':filter==='trash'?'Các mục bạn xoá sẽ xuất hiện ở đây.':filter==='archive'?'Những điều bạn cất để xem sau sẽ ở đây.':filter==='ideas'?'Đổi nhãn thành Ý tưởng trong Chi tiết ghi chú để dễ tìm lại.':'Điều cần nhớ, một ý tưởng hay, hoặc vài nét vẽ. Ghi theo cách của bạn.';
 return <section className="notes-genz-empty"><EmptyNotesArt/><h3>{heading}</h3><p>{description}</p>{!searching&&filter==='notes'&&<button type="button" className="notes-genz-empty-new" onClick={onNew}><Plus size={17} aria-hidden="true"/>Ghi điều đầu tiên</button>}{!searching&&filter==='archive'&&<Archive size={17} className="notes-genz-empty-corner" aria-hidden="true"/>}</section>;
}
