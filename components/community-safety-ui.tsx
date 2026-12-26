'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {ArrowUpRight,Ban,ChevronRight,Flag,UserX} from 'lucide-react';
import {ExplorePanel} from './explore-panel';
import {communityRequest} from '../lib/community-request.mjs';
import {COMMUNITY_MIN_AGE,TERMS_SECTIONS,TERMS_SUMMARY,TERMS_UPDATED_AT,TERMS_VERSION,TERMS_REVIEW_HOURS} from '../content/community-terms';
import {PRIVACY_PUBLICATION} from '../content/privacy-catalog';

export const REPORT_OPTIONS=[
 {id:'spam',label:'Rác hoặc quảng cáo',note:'Bán hàng, đường dẫn lạ, nội dung lặp lại'},
 {id:'abuse',label:'Quấy rối hoặc xúc phạm',note:'Bắt nạt, đe doạ, kỳ thị, lời lẽ thù ghét'},
 {id:'unsafe',label:'Nội dung không an toàn',note:'Khiêu dâm, bạo lực, tự làm hại, liên quan trẻ em'},
 {id:'privacy',label:'Lộ thông tin riêng tư',note:'Số điện thoại, địa chỉ, ảnh riêng của người khác'},
 {id:'underage',label:'Người dùng dưới 16 tuổi',note:'Tài khoản có vẻ của người chưa đủ 16 tuổi'},
 {id:'other',label:'Lý do khác',note:'Mô tả ngắn ở bên dưới'},
] as const;
export type SafetyTarget={kind:'post'|'comment'|'profile';id:string;authorId:string;authorName:string};
const reportPath=(t:SafetyTarget)=>t.kind==='post'?`/posts/${t.id}/report`:t.kind==='comment'?`/comments/${t.id}/report`:`/profiles/${t.id}/report`;
const kindName={post:'bài viết',comment:'bình luận',profile:'tài khoản'} as const;

/** Nút “…” trên nội dung của người khác: báo cáo nội dung, báo cáo tài khoản, chặn. */
export function SafetyMenuButton({label,onOpen}:{label:string;onOpen:()=>void}){
 return <button type="button" className="ex-icon cs-more" aria-label={label} onClick={onOpen}><span aria-hidden="true">•••</span></button>;
}

export function SafetySheet({target,owner,onClose,onBlocked,onReported}:{target:SafetyTarget;owner:string;onClose:()=>void;onBlocked:(authorId:string)=>void;onReported?:()=>void}){
 const [step,setStep]=useState<'menu'|'report'|'report-profile'|'block'|'done'>('menu'),[reason,setReason]=useState(''),[detail,setDetail]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[done,setDone]=useState('');
 const active=step==='report-profile'?{kind:'profile' as const,id:target.authorId,authorId:target.authorId,authorName:target.authorName}:target;
 const send=async()=>{setBusy(true);setError('');try{await communityRequest(reportPath(active),owner,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({reason,detail:detail.trim()})});setDone(`Đã gửi báo cáo ${kindName[active.kind]}. Chúng tôi xem xét trong vòng ${TERMS_REVIEW_HOURS} giờ. Bạn có thể chặn ${target.authorName} để không thấy nội dung của họ nữa.`);setStep('done');onReported?.();}catch(e){setError(e instanceof Error?e.message:'Chưa gửi được báo cáo. Hãy thử lại.');}finally{setBusy(false);}};
 const block=async()=>{setBusy(true);setError('');try{await communityRequest('/blocks',owner,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({accountId:target.authorId})});onBlocked(target.authorId);setDone(`Đã chặn ${target.authorName}. Bạn có thể bỏ chặn trong Cài đặt › Bảo mật và quyền riêng tư › Người đã chặn.`);setStep('done');}catch(e){setError(e instanceof Error?e.message:'Chưa chặn được. Hãy thử lại.');}finally{setBusy(false);}};
 const title=step==='menu'?'Tuỳ chọn':step==='block'?`Chặn ${target.authorName}?`:step==='done'?'Đã ghi nhận':`Báo cáo ${kindName[active.kind]}`;
 const back=()=>{setStep('menu');setError('');},reporting=step==='report'||step==='report-profile',problem=error&&<p className="ex-notice ex-error" role="alert">{error}</p>;
 const footer=reporting?<button type="button" className="ex-primary" disabled={busy||!reason} onClick={()=>void send()}>{busy?'Đang gửi…':'Gửi báo cáo'}<ArrowUpRight size={20} aria-hidden="true"/></button>
  :step==='block'?<div className="ex-actions"><button type="button" className="ex-secondary" onClick={back}>Huỷ</button><button type="button" className="ex-danger" disabled={busy} onClick={()=>void block()}>{busy?'Đang chặn…':'Chặn'}</button></div>
  :step==='done'?<div className="ex-actions">{done.startsWith('Đã gửi')&&<button type="button" className="ex-secondary" onClick={()=>setStep('block')}>Chặn {target.authorName}</button>}<button type="button" className="ex-primary" onClick={onClose}>Xong</button></div>:undefined;
 return <ExplorePanel art={step==='done'?'/fix-art/giayto-v4.webp':'/fix-art/suco-v4.webp'} title={title} onClose={onClose} onBack={reporting||step==='block'?back:undefined} footer={footer}>
  {step==='menu'&&<div className="cs-menu" role="list">
   <button type="button" role="listitem" onClick={()=>setStep('report')}><i><Flag size={19} aria-hidden="true"/></i><span><strong>Báo cáo {kindName[target.kind]}</strong><small>Nội dung vi phạm Quy tắc cộng đồng</small></span><ChevronRight size={18} aria-hidden="true"/></button>
   {target.kind!=='profile'&&<button type="button" role="listitem" onClick={()=>setStep('report-profile')}><i><UserX size={19} aria-hidden="true"/></i><span><strong>Báo cáo tài khoản {target.authorName}</strong><small>Tài khoản giả mạo, quấy rối hoặc spam</small></span><ChevronRight size={18} aria-hidden="true"/></button>}
   <button type="button" role="listitem" className="cs-danger" onClick={()=>setStep('block')}><i><Ban size={19} aria-hidden="true"/></i><span><strong>Chặn {target.authorName}</strong><small>Hai bạn sẽ không thấy nội dung của nhau</small></span><ChevronRight size={18} aria-hidden="true"/></button>
  </div>}
  {reporting&&<>
   <fieldset className="cs-reasons"><legend>Vì sao bạn báo cáo {kindName[active.kind]} này?</legend>{REPORT_OPTIONS.map(o=><label key={o.id}><input type="radio" name="cs-reason" value={o.id} checked={reason===o.id} onChange={()=>setReason(o.id)}/><span><strong>{o.label}</strong><small>{o.note}</small></span></label>)}</fieldset>
   <label className="ex-field"><span>Mô tả thêm (không bắt buộc)</span><textarea rows={3} maxLength={400} value={detail} onChange={e=>setDetail(e.target.value)} placeholder="Điều gì khiến bạn lo ngại?"/></label>
   <p className="ex-caption">Người bị báo cáo không biết ai đã báo cáo. Nếu có ai đang gặp nguy hiểm, hãy gọi 113 hoặc 115.</p>{problem}
  </>}
  {step==='block'&&<><ul className="cs-points"><li>Hai bạn không còn thấy bài viết, bình luận và trang cá nhân của nhau trong ứng dụng.</li><li>Kết nối bạn bè (nếu có) bị gỡ và người kia không gửi được lời mời mới.</li><li>{target.authorName} không nhận được thông báo nào.</li><li>Bỏ chặn bất cứ lúc nào trong Cài đặt › Bảo mật và quyền riêng tư › Người đã chặn.</li></ul>{problem}</>}
  {step==='done'&&<p className="ex-lead" role="status">{done}</p>}
 </ExplorePanel>;
}

export function TermsInformation({compact=false}:{compact?:boolean}){
 return <article className={'cs-terms'+(compact?' is-compact':'')}>
  {!compact&&<header><span>ĐIỀU KHOẢN · CẬP NHẬT {TERMS_UPDATED_AT}</span><h1>Điều khoản sử dụng & Quy tắc cộng đồng</h1><p>Cùng giữ Tôi Tự Lập là nơi an toàn để chia sẻ chuyện đời thường.</p></header>}
  {TERMS_SECTIONS.map(s=><section key={s.id} id={'terms-'+s.id}><h2>{s.title}</h2>{s.body.map(t=><p key={t}>{t}</p>)}{s.links&&<ul className="cs-terms-links">{s.links.map(l=><li key={l.href}><a href={l.href} target="_blank" rel="noopener noreferrer">{l.label}<ArrowUpRight size={16} aria-hidden="true"/></a></li>)}</ul>}</section>)}
  <p className="cs-terms-meta">Người vận hành: {PRIVACY_PUBLICATION.operatorName} · <a href={'mailto:'+PRIVACY_PUBLICATION.supportEmail}>{PRIVACY_PUBLICATION.supportEmail}</a> · Phiên bản {TERMS_VERSION}</p>
 </article>;
}

/** Bước đồng ý Điều khoản & Quy tắc cộng đồng, không bỏ qua được, trước lần chia sẻ đầu tiên. */
export function TermsGate({owner,onAccepted,onClose}:{owner:string;onAccepted:()=>void;onClose:()=>void}){
 const [checked,setChecked]=useState(false),[adult,setAdult]=useState(false),[full,setFull]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const accept=async()=>{setBusy(true);setError('');try{await communityRequest('/terms',owner,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({version:TERMS_VERSION,accept:true,ageConfirmed:true})});onAccepted();}catch(e){setError(e instanceof Error?e.message:'Chưa lưu được. Hãy thử lại.');}finally{setBusy(false);}};
 return <ExplorePanel art="/fix-art/giayto-v4.webp" title={full?'Điều khoản & Quy tắc cộng đồng':'Trước khi chia sẻ'} note={full?undefined:'Bài viết, bình luận và nhóm hiển thị với người khác. Hãy đọc và đồng ý Quy tắc cộng đồng.'} onClose={onClose} onBack={full?()=>setFull(false):undefined} footer={<div className="cs-consent">
   <label className="cs-agree"><input type="checkbox" checked={adult} onChange={e=>setAdult(e.target.checked)}/><span>Tôi đủ {COMMUNITY_MIN_AGE} tuổi trở lên.</span></label>
   <label className="cs-agree"><input type="checkbox" checked={checked} onChange={e=>setChecked(e.target.checked)}/><span>Tôi đã đọc và đồng ý Điều khoản sử dụng & Quy tắc cộng đồng.</span></label>
   {error&&<p className="ex-notice ex-error" role="alert">{error}</p>}
   <button type="button" className="ex-primary" disabled={!checked||!adult||busy} onClick={()=>void accept()}>{busy?'Đang lưu…':'Đồng ý và tiếp tục'}<ArrowUpRight size={20} aria-hidden="true"/></button></div>}>
  {full?<TermsInformation compact/>:<><ul className="cs-points">{TERMS_SUMMARY.map(t=><li key={t}>{t}</li>)}</ul><button type="button" className="ex-secondary ex-full" onClick={()=>setFull(true)}>Đọc toàn bộ điều khoản và quy tắc</button><p className="ex-caption">Chưa đủ {COMMUNITY_MIN_AGE} tuổi? Bạn vẫn dùng được các công cụ khác của Tôi Tự Lập.</p></>}
 </ExplorePanel>;
}

/** Hook: chạy việc chia sẻ sau khi chắc chắn người dùng đã đồng ý điều khoản (hỏi máy chủ một lần mỗi phiên). */
export function useTermsGate(owner:string){
 const [open,setOpen]=useState(false),accepted=useRef(false),pending=useRef<(()=>void)|null>(null),cancel=useRef<(()=>void)|null>(null);
 useEffect(()=>{accepted.current=false;},[owner]);
 const withTerms=useCallback(async(work:()=>void)=>{
  if(accepted.current){work();return;}
  try{const r=await communityRequest('/terms',owner);if(r.accepted){accepted.current=true;work();return;}}catch{/* hỏi lại khi đăng */}
  pending.current=work;setOpen(true);
 },[owner]);
 /** Promise: true khi đã đồng ý (hoặc vừa đồng ý), false khi người dùng đóng bảng. */
 const ensure=useCallback(()=>new Promise<boolean>(resolve=>{cancel.current=()=>resolve(false);void withTerms(()=>{cancel.current=null;resolve(true);});}),[withTerms]);
 const needTerms=useCallback((error:unknown,retry?:()=>void)=>{if((error as {status?:number})?.status===428){accepted.current=false;pending.current=retry||null;setOpen(true);return true;}return false;},[]);
 const gate=open?<TermsGate owner={owner} onClose={()=>{setOpen(false);pending.current=null;const c=cancel.current;cancel.current=null;c?.();}} onAccepted={()=>{accepted.current=true;setOpen(false);const next=pending.current;pending.current=null;next?.();}}/>:null;
 return {withTerms,ensure,needTerms,gate};
}

/** Danh sách người đã chặn, trong Cài đặt › Bảo mật và quyền riêng tư. */
export function BlockedList({owner}:{owner:string}){
 const [rows,setRows]=useState<{account_id:string;display_name:string;created_at:number}[]|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState('');
 useEffect(()=>{if(!owner)return;let live=true;communityRequest('/blocks',owner).then(r=>{if(live)setRows(r.blocks);}).catch(e=>{if(live)setError(e instanceof Error?e.message:'Chưa tải được danh sách.');});return()=>{live=false;};},[owner]);
 const unblock=async(id:string)=>{setBusy(id);setError('');try{await communityRequest('/blocks/'+id,owner,{method:'DELETE'});setRows(list=>list?.filter(r=>r.account_id!==id)||null);}catch(e){setError(e instanceof Error?e.message:'Chưa bỏ chặn được.');}finally{setBusy('');}};
 if(!owner)return <p className="cs-blocked-empty">Đăng nhập để quản lý người đã chặn.</p>;
 return <div className="cs-blocked">{error&&<p className="ex-notice ex-error" role="alert">{error}</p>}{rows===null&&!error?<p role="status">Đang tải…</p>:rows&&rows.length?<ul>{rows.map(r=><li key={r.account_id}><span><strong>{r.display_name}</strong><small>Đã chặn {new Date(r.created_at).toLocaleDateString('vi-VN')}</small></span><button type="button" disabled={busy===r.account_id} onClick={()=>void unblock(r.account_id)}>{busy===r.account_id?'Đang bỏ…':'Bỏ chặn'}</button></li>)}</ul>:<p className="cs-blocked-empty">Bạn chưa chặn ai. Chặn một người từ nút “…” trên bài viết hoặc bình luận của họ.</p>}</div>;
}
