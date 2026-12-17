'use client';
import {useEffect,useRef,type KeyboardEvent,type ReactNode} from 'react';
import {Bell,CircleHelp,Copy,Download,Gift,Globe,History,Lightbulb,Pencil,Pin,PinOff,Route,Sun,Trash2} from 'lucide-react';

/** Cuộc gần nhất để “Mở lại cuộc trước”. */
export type CoachPreviousThread={id:string;title:string;updatedAt:number};
/** Cuộc đang mở (đã lưu trong Lịch sử) cho nhóm “Cuộc này”. */
export type CoachOpenThread={id:string;title:string;pinned:boolean};

const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit',hourCycle:'h23'});
/** “20:17 hôm nay” hoặc “20:17, 15/12” theo giờ Việt Nam. */
export function coachMoreWhen(at:number,now:number){
 const part=(value:number)=>Object.fromEntries(clock.formatToParts(value).map(item=>[item.type,item.value]));
 const a=part(at),b=part(now),time=a.hour+':'+a.minute;
 return a.day===b.day&&a.month===b.month&&Math.abs(now-at)<2*86_400_000?time+' hôm nay':time+', '+a.day+'/'+a.month;
}

/**
 * Menu “…” trên thanh trên cùng của Trợ lý (bảng xổ xuống từ nút “…”).
 * Nhóm: Cuộc này (N3, chỉ khi đang mở một cuộc đã lưu) · Bắt đầu (359, chỉ khi có cuộc trước) · Hôm nay (364, 362) · Hướng dẫn (352, 384) · Cài đặt (354, 360) · Lịch sử (356).
 * Cuộc riêng tư không nằm trong menu: bật bằng nút khoá trên thanh công cụ của Trợ lý.
 */
export function CoachMoreMenu({thread=null,previous,privateMode,newsUnseen,noticeCount,voiceLabel,historyCount,oldCount,now,onClose,onRenameThread,onPinThread,onCopyThread,onDeleteThread,onReopen,onToday,onNews,onTour,onTips,onData,onNotices,onVoice,onDownload,onCleanup}:{
 thread?:CoachOpenThread|null;previous:CoachPreviousThread|null;privateMode:boolean;newsUnseen:boolean;noticeCount:number;voiceLabel:string;historyCount:number;oldCount:number;now:number;
 onClose:()=>void;onRenameThread?:()=>void;onPinThread?:()=>void;onCopyThread?:()=>void;onDeleteThread?:()=>void;onReopen:()=>void;onToday:()=>void;onNews:()=>void;onTour:()=>void;onTips:()=>void;onData:()=>void;onNotices:()=>void;onVoice:()=>void;onDownload:()=>void;onCleanup:()=>void;
}){
 const ref=useRef<HTMLDivElement>(null);
 // Mở menu thì đưa tiêu điểm vào chính menu (không tô viền mục đầu); phím mũi tên đi tới từng mục.
 useEffect(()=>{ref.current?.focus({preventScroll:true});},[]);
 const keys=(event:KeyboardEvent<HTMLDivElement>)=>{
  if(event.key==='Escape'){event.preventDefault();onClose();return;}
  if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;
  const items=[...(ref.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)')||[])];
  if(!items.length)return;
  event.preventDefault();
  const at=items.indexOf(document.activeElement as HTMLButtonElement);
  const next=event.key==='Home'||at<0&&event.key==='ArrowDown'?0:event.key==='End'||at<0?items.length-1:event.key==='ArrowDown'?(at+1)%items.length:(at-1+items.length)%items.length;
  items[next].focus();
 };
 const item=(label:ReactNode,icon:ReactNode,run:()=>void,{note,disabled,tone}:{note?:string;disabled?:boolean;tone?:'news'|'danger'}={})=>
  <button type="button" role="menuitem" className="cg-pop-item" disabled={disabled} data-tone={tone} onClick={run}>
   <span className="cg-pop-label">{label}{note&&<small>{note}</small>}</span>{icon}
  </button>;
 const group=(title:string)=><p className="cg-pop-group" role="presentation">{title}</p>;
 return <div className="cg-pop-layer">
  <button type="button" className="cg-pop-backdrop" aria-label="Đóng menu" tabIndex={-1} onClick={onClose}/>
  <div ref={ref} className="cg-pop" role="menu" aria-label="Tuỳ chọn Trợ lý" tabIndex={-1} onKeyDown={keys}>
   {thread&&!privateMode&&onRenameThread&&onPinThread&&onCopyThread&&onDeleteThread&&<>{group('Cuộc này')}
    {item('Đổi tên',<Pencil size={19} aria-hidden="true"/>,onRenameThread,{note:thread.title})}
    {item(thread.pinned?'Bỏ ghim':'Ghim lên đầu lịch sử',thread.pinned?<PinOff size={19} aria-hidden="true"/>:<Pin size={19} aria-hidden="true"/>,onPinThread)}
    {item('Sao chép cả cuộc',<Copy size={19} aria-hidden="true"/>,onCopyThread)}
    {item('Xóa cuộc này',<Trash2 size={19} aria-hidden="true"/>,onDeleteThread,{tone:'danger'})}</>}
   {previous&&!privateMode&&<>{group('Bắt đầu')}{item('Mở lại cuộc trước',<History size={19} aria-hidden="true"/>,onReopen,{note:previous.title+' · '+coachMoreWhen(previous.updatedAt,now)})}</>}
   {group('Hôm nay')}
   {item('Tóm tắt hôm nay',<Sun size={19} aria-hidden="true"/>,onToday)}
   {item(<>Có gì mới{newsUnseen&&<span className="cg-pop-new">Mới</span>}</>,<Gift size={19} aria-hidden="true"/>,onNews,{tone:newsUnseen?'news':undefined})}
   {group('Hướng dẫn')}
   {item('Xem hướng dẫn nhanh',<CircleHelp size={19} aria-hidden="true"/>,onTour)}
   {item('Mẹo đặt câu hỏi',<Lightbulb size={19} aria-hidden="true"/>,onTips)}
   {item('Cò Vàng dùng dữ liệu thế nào',<Route size={19} aria-hidden="true"/>,onData)}
   {group('Cài đặt')}
   {item('Thông báo từ Cò Vàng',<Bell size={19} aria-hidden="true"/>,onNotices,{note:noticeCount?'Đang bật '+noticeCount+' mục':'Đang tắt'})}
   {item('Ngôn ngữ và giọng nói',<Globe size={19} aria-hidden="true"/>,onVoice,{note:voiceLabel})}
   {group('Lịch sử')}
   {item('Tải bản sao tất cả',<Download size={19} aria-hidden="true"/>,onDownload,{disabled:!historyCount,note:historyCount?historyCount+' cuộc đã lưu':'Chưa có cuộc nào được lưu'})}
   {item('Dọn cuộc cũ hơn 30 ngày',<Trash2 size={19} aria-hidden="true"/>,onCleanup,{disabled:!oldCount,note:oldCount?oldCount+' cuộc · trừ cuộc đã ghim':'Chưa có cuộc nào cũ hơn 30 ngày'})}
  </div>
 </div>;
}
