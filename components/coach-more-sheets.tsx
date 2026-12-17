'use client';
import {useEffect,useId,useState} from 'react';
import {ArrowRight,Check,ChevronRight,Copy,Download,Lock,ShieldCheck,Trash2,Volume2} from 'lucide-react';
import {LifeDialog} from './life-dialog';
import {COACH_NEWS,COACH_NOTICE_OPTIONS,COACH_TIPS,COACH_VOICE_LANGS} from '../lib/coach-more.mjs';
import {COACH_THREAD_NAME_MAX,cleanCoachThreadName} from '../lib/coach-history.mjs';
import {coachSpeechSupported,coachVoices,speakCoach} from '../lib/coach-speech';

type NoticeSettings=Record<string,boolean>;
export type CoachVoiceSettings={lang:'vi-VN'|'en-US';autoSend:boolean;readAloud:boolean;voice:string};
type SummaryRow={id:string;title:string;note:string;prompt:string;art:string|null};
export type CoachTodaySummary={state:'loading'|'ready'|'empty'|'off';line:string;rows:SummaryRow[];week?:string[];weekRange?:string};

const Art=({src,size}:{src:string|null;size:number})=>src?<img className="cg-art" src={src} alt="" width={size} height={size} style={{width:size,height:size}} loading="lazy" decoding="async"/>:<span className="cg-more-art-empty" aria-hidden="true"/>;
const Switch=({label,note,on,onChange}:{label:string;note:string;on:boolean;onChange:(on:boolean)=>void})=>{
 const id=useId();
 return <div className="cg-more-row"><span><strong id={id}>{label}</strong><small>{note}</small></span><button type="button" role="switch" aria-checked={on} aria-labelledby={id} className="cg-more-switch" onClick={()=>onChange(!on)}><i/></button></div>;
};
const sheet='cg-sheet cg-more-sheet';

/** Mẫu 352: Mẹo đặt câu hỏi. Chạm “Dùng câu này” để điền vào ô nhắn. */
export function CoachTipsSheet({onClose,onPick}:{onClose:()=>void;onPick:(text:string)=>void}){
 return <LifeDialog className={sheet} title="Mẹo đặt câu hỏi" initialFocus="panel" onClose={onClose}>
  <ol className="cg-more-tips">{COACH_TIPS.map((tip,index)=><li key={tip.title}><span className="cg-more-tip-num" aria-hidden="true">{index+1}</span><span><strong>{tip.title}</strong><small>{tip.note}</small>
   {tip.example&&<button type="button" className="cg-more-example" onClick={()=>onPick(tip.example)}><span>“{tip.example}”</span><b>Dùng câu này</b></button>}</span></li>)}</ol>
 </LifeDialog>;
}

/** Mẫu 354: Thông báo từ Cò Vàng. Hiện trong mục Thông báo của app khi đến giờ. */
export function CoachNoticesSheet({settings,onChange,onClose}:{settings:NoticeSettings;onChange:(next:NoticeSettings)=>void;onClose:()=>void}){
 return <LifeDialog className={sheet} title="Thông báo từ Cò Vàng" initialFocus="panel" onClose={onClose}>
  <div className="cg-more-list">{COACH_NOTICE_OPTIONS.map(option=><Switch key={option.id} label={option.title} note={option.note} on={!!settings[option.id]} onChange={on=>onChange({...settings,[option.id]:on})}/>)}</div>
  <p className="cg-more-hint">Thông báo hiện trong mục Thông báo của app (chuông ở màn hình chính) khi đến giờ, lúc bạn đang mở app hoặc lần mở sau. App chưa gửi thông báo ra màn hình khoá của iPhone.</p>
 </LifeDialog>;
}

/** Mẫu 360: Ngôn ngữ và giọng nói. */
export function CoachVoiceSheet({settings,onChange,onClose}:{settings:CoachVoiceSettings;onChange:(next:CoachVoiceSettings)=>void;onClose:()=>void}){
 const [voices,setVoices]=useState<{name:string;label:string}[]>([]),langId=useId(),voiceId=useId(),speech=coachSpeechSupported();
 useEffect(()=>{
  if(!speech)return;
  const load=()=>setVoices(coachVoices().map(voice=>({name:voice.name,label:voice.name.replace(/\s*\(.*\)$/,'')})));
  const frame=window.requestAnimationFrame(load);
  window.speechSynthesis.addEventListener?.('voiceschanged',load);
  return()=>{window.cancelAnimationFrame(frame);window.speechSynthesis.removeEventListener?.('voiceschanged',load);};
 },[speech]);
 return <LifeDialog className={sheet} title="Ngôn ngữ và giọng nói" initialFocus="panel" onClose={onClose}>
  <p className="cg-more-cap" id={langId}>Ngôn ngữ khi nói với Cò Vàng</p>
  <div className="cg-more-seg" role="radiogroup" aria-labelledby={langId}>{COACH_VOICE_LANGS.map(item=><button key={item.id} type="button" role="radio" aria-checked={settings.lang===item.id} onClick={()=>onChange({...settings,lang:item.id as CoachVoiceSettings['lang']})}>{item.label}</button>)}</div>
  <p className="cg-more-hint">Đây là ngôn ngữ app nghe khi bạn chạm mic. Cò Vàng vẫn trả lời bằng tiếng Việt.</p>
  <div className="cg-more-list">
   <Switch label="Tự gửi khi ngừng nói" note="Nói xong là gửi, không cần chạm nút gửi" on={settings.autoSend} onChange={autoSend=>onChange({...settings,autoSend})}/>
   <Switch label="Đọc to câu trả lời" note={speech?'Đọc tiêu đề và lời trả lời bằng giọng trên máy':'Trình duyệt này chưa đọc to được'} on={settings.readAloud&&speech} onChange={readAloud=>{if(!speech)return;onChange({...settings,readAloud});if(readAloud)speakCoach('Mình sẽ đọc to câu trả lời.',settings.voice);}}/>
  </div>
  {speech&&<div className="cg-more-voice">
   <label htmlFor={voiceId}>Giọng đọc</label>
   <select id={voiceId} value={voices.some(voice=>voice.name===settings.voice)?settings.voice:''} onChange={event=>onChange({...settings,voice:event.target.value})}>
    <option value="">Giọng mặc định của máy</option>
    {voices.map(voice=><option key={voice.name} value={voice.name}>{voice.label}</option>)}
   </select>
   <button type="button" onClick={()=>speakCoach('Chào bạn, mình là Cò Vàng.',settings.voice)}><Volume2 size={18} aria-hidden="true"/>Nghe thử</button>
   {!voices.length&&<p className="cg-more-hint">Máy chưa có giọng tiếng Việt riêng; app dùng giọng mặc định.</p>}
  </div>}
 </LifeDialog>;
}

/** Mẫu 362: Có gì mới ở Cò Vàng. */
export function CoachNewsSheet({onClose,onTry}:{onClose:()=>void;onTry:(prompt:string)=>void}){
 return <LifeDialog className={sheet} title="Có gì mới ở Cò Vàng" initialFocus="panel" onClose={onClose}>
  <ul className="cg-more-news">{COACH_NEWS.map(item=><li key={item.title}><Art src={item.art} size={42}/><span><strong>{item.title}</strong><small>{item.note}</small>
   {item.prompt&&<button type="button" className="cg-more-link" onClick={()=>onTry(item.prompt!)}>Thử ngay<ArrowRight size={15} aria-hidden="true"/></button>}</span></li>)}</ul>
 </LifeDialog>;
}

/** Mẫu 364: Tóm tắt hôm nay, từ dữ liệu Cò Vàng đang được xem. */
export function CoachTodaySheet({summary,dayLabel,privateMode,onAsk,onOpenData,onClose}:{summary:CoachTodaySummary;dayLabel:string;privateMode:boolean;onAsk:(prompt:string)=>void;onOpenData:()=>void;onClose:()=>void}){
 return <LifeDialog className={sheet} title="Hôm nay của bạn" initialFocus="panel" onClose={onClose}>
  <p className="cg-more-hint cg-more-day">{dayLabel}{summary.line&&!privateMode?' · '+summary.line:''}</p>
  {privateMode?<p className="cg-more-note"><Lock size={17} aria-hidden="true"/>Đang trò chuyện riêng tư nên Cò Vàng không xem dữ liệu để tóm tắt.</p>
  :summary.state==='loading'?<p className="cg-more-note">Đang mở dữ liệu…</p>
  :summary.state==='off'?<><p className="cg-more-note"><ShieldCheck size={17} aria-hidden="true"/>Bạn đang tắt hết dữ liệu Cò Vàng được xem.</p><button type="button" className="cg-more-secondary" onClick={onOpenData}>Chọn dữ liệu được xem</button></>
  :summary.rows.length?<div className="cg-more-list">{summary.rows.map(row=><button key={row.id} type="button" className="cg-more-row is-button" onClick={()=>onAsk(row.prompt||row.title)}><Art src={row.art} size={34}/><span><strong>{row.title}</strong>{row.note&&<small>{row.note}</small>}</span><ChevronRight size={17} aria-hidden="true"/></button>)}</div>
  :<p className="cg-more-note">Hôm nay chưa có việc, lời nhắc hay khoản nào cần để ý.</p>}
  {!privateMode&&!!summary.week?.length&&<section className="cg-more-week" aria-labelledby="cg-more-week-title"><h3 id="cg-more-week-title">Tuần này{summary.weekRange?<small>{summary.weekRange}</small>:null}</h3><ul>{summary.week.map(row=><li key={row}>{row}</li>)}</ul><button type="button" className="cg-more-link" onClick={()=>onAsk('Tóm tắt tuần này của mình')}>Hỏi Cò Vàng về tuần này</button></section>}
  {!privateMode&&<button type="button" className="cg-more-primary" onClick={()=>onAsk('Hôm nay nên làm gì trước?')}>Hỏi Cò Vàng nên làm gì trước</button>}
 </LifeDialog>;
}

/** Mẫu 384: Cò Vàng dùng dữ liệu thế nào. */
export function CoachDataUseSheet({watching,ready,off,accountSaved,onOpenData,onClose}:{watching:string[];ready:string[];off:string[];accountSaved:boolean;onOpenData:()=>void;onClose:()=>void}){
 const list=(names:string[])=>names.length>5?names.slice(0,5).join(', ')+' và '+(names.length-5)+' nguồn khác':names.join(', ');
 return <LifeDialog className={sheet} title="Cò Vàng dùng dữ liệu thế nào" initialFocus="panel" onClose={onClose}>
  <ol className="cg-more-flow" aria-label="Đường đi của dữ liệu">
   <li><Art src="/fix-art/t-documents.webp" size={34}/>Dữ liệu bạn lưu trong app</li>
   <li><Art src="/co-vang-head-v1.webp" size={34}/>Cò Vàng đọc phần bạn cho phép</li>
   <li><Art src="/fix-art/t-notepad.webp" size={34}/>Câu trả lời cho bạn</li>
  </ol>
  <ul className="cg-more-facts">
   <li><strong>{watching.length?watching.length+' nguồn được phép xem':'Chưa cho xem nguồn nào'}</strong>{!!watching.length&&<small>{ready.length?ready.length+' nguồn đang có dữ liệu: '+list(ready):'Các nguồn này chưa có dữ liệu.'}</small>}</li>
   {!!off.length&&<li><strong>{off.length} nguồn đang tắt</strong><small>{list(off)}</small></li>}
   <li><strong>Câu trả lời được tạo ngay trong app</strong><small>Cò Vàng không gửi dữ liệu của bạn ra ngoài để trả lời.</small></li>
   <li><strong>Cuộc riêng tư không xem nguồn nào</strong><small>Và không được lưu vào Lịch sử.</small></li>
   <li><strong>Lịch sử trò chuyện</strong><small>{accountSaved?'Lưu trong tài khoản của bạn, mở được trên máy khác khi đăng nhập.':'Lưu trên máy này. Đổi máy sẽ không còn, trừ khi bạn lưu vào tài khoản.'}</small></li>
  </ul>
  <button type="button" className="cg-more-secondary" onClick={onOpenData}>Chọn dữ liệu được xem</button>
 </LifeDialog>;
}

/** Mẫu 356: xác nhận dọn cuộc cũ hơn 30 ngày. */
export function CoachCleanupSheet({count,onDownload,onConfirm,onClose}:{count:number;onDownload:()=>void;onConfirm:()=>void;onClose:()=>void}){
 return <LifeDialog className={sheet} title={'Dọn '+count+' cuộc cũ?'} initialFocus="panel" onClose={onClose}>
  <p className="cg-more-hint">Các cuộc không có tin nhắn mới trong 30 ngày sẽ bị xoá và không khôi phục được. Cuộc đã ghim và cuộc đang mở vẫn giữ.</p>
  <button type="button" className="cg-more-secondary" onClick={onDownload}><Download size={18} aria-hidden="true"/>Tải bản sao trước</button>
  <div className="cg-more-buttons"><button type="button" onClick={onClose}>Huỷ</button><button type="button" className="is-danger" onClick={onConfirm}><Trash2 size={18} aria-hidden="true"/>Dọn {count} cuộc</button></div>
 </LifeDialog>;
}

/** N3: Đổi tên cuộc đang mở từ menu “…”. Để trống thì quay về tên tự động. */
export function CoachRenameSheet({title,named,onSave,onClose}:{title:string;named:boolean;onSave:(name:string)=>void;onClose:()=>void}){
 const [name,setName]=useState(title),id=useId(),clean=cleanCoachThreadName(name);
 const unchanged=clean===title||(!named&&!clean);
 return <LifeDialog className={sheet} title="Đổi tên cuộc này" initialFocus="panel" onClose={onClose}>
  <form className="cg-more-rename" onSubmit={event=>{event.preventDefault();if(!unchanged)onSave(name);}}>
   <label className="cg-more-field"><span>Tên mới</span><input value={name} maxLength={COACH_THREAD_NAME_MAX} enterKeyHint="done" placeholder={named?'Để trống để dùng tên tự động':title} onFocus={event=>event.currentTarget.select()} onChange={event=>setName(event.target.value)} aria-describedby={id}/><small aria-hidden="true">{name.length}/{COACH_THREAD_NAME_MAX}</small></label>
   <p id={id} className="cg-more-hint">Tên mới chỉ đổi trong Lịch sử; nội dung trò chuyện giữ nguyên.</p>
   <div className="cg-more-buttons"><button type="button" onClick={onClose}>Huỷ</button><button type="submit" className="is-primary" disabled={unchanged}>Lưu tên</button></div>
  </form>
 </LifeDialog>;
}

/** N3: Xóa cuộc đang mở. Không khôi phục được, nên luôn hỏi lại và cho sao chép trước. */
export function CoachDeleteSheet({title,onCopy,onConfirm,onClose}:{title:string;onCopy:()=>Promise<boolean>;onConfirm:()=>void;onClose:()=>void}){
 // Kết quả sao chép hiện ngay trên nút (không dùng thông báo nổi, để không che hai nút bên dưới).
 const [copied,setCopied]=useState<null|boolean>(null);
 return <LifeDialog className={sheet} title="Xóa cuộc này?" initialFocus="panel" onClose={onClose}>
  <p className="cg-more-hint">Cuộc “{title}” sẽ bị xóa khỏi Lịch sử và không khôi phục được.</p>
  <button type="button" className="cg-more-secondary" aria-live="polite" onClick={()=>{void onCopy().then(setCopied);}}>{copied?<><Check size={18} aria-hidden="true"/>Đã sao chép cả cuộc</>:<><Copy size={18} aria-hidden="true"/>{copied===false?'Chưa sao chép được, thử lại':'Sao chép trước'}</>}</button>
  <div className="cg-more-buttons"><button type="button" onClick={onClose}>Huỷ</button><button type="button" className="is-danger" onClick={onConfirm}><Trash2 size={18} aria-hidden="true"/>Xóa cuộc này</button></div>
 </LifeDialog>;
}
