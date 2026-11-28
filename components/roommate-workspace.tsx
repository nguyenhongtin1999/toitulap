import {ArrowRight,ArrowUpRight,Check,Download,LockKeyhole,MessageCircle,Plus,ReceiptText,Sparkles} from 'lucide-react';

type RoommateTopic={id:string;title:string;note:string};
type RoommateWorkspaceProps={
 topics:readonly RoommateTopic[];
 agreements:readonly string[];
 onToggle:(id:string)=>void;
 onDraft:(id:string)=>void;
 onExport:()=>void;
 onBills:()=>void;
 onChores:()=>void;
};

/** Decorative objects; completion is shown separately by the user's own controls. */
export function RoommateTopicArt({id}:{id:string}){
 const body=id==='quiet'?<>
  <path d="M26 101V43C26 2 99 2 99 43V101Z" fill="#fffdf7" stroke="#263a9d" strokeWidth="2"/>
  <path d="M35 92V44C35 14 90 14 90 44V92Z" fill="#345bdd"/>
  <path d="M66 29C55 44 67 62 84 57C78 75 49 72 48 51C48 40 56 31 66 29Z" fill="#ffd51e"/>
  <path d="M63 77V93M35 77H90M19 102H106" stroke="#263a9d" strokeWidth="4" strokeLinecap="round"/>
  <circle cx="78" cy="38" r="2" fill="#fffdf7"/>
 </>:id==='kitchen'?<>
  <path d="M28 51H93V84Q93 101 77 101H44Q28 101 28 84Z" fill="#345bdd" stroke="#263a9d" strokeWidth="2"/>
  <path d="M28 62H16V76H28M94 62H106V76H94" stroke="#263a9d" strokeWidth="5" strokeLinejoin="round"/>
  <path d="M23 49Q28 32 60 32Q92 32 98 49Z" fill="#fffdf7" stroke="#263a9d" strokeWidth="2"/>
  <path d="M52 30V23H69V30" stroke="#263a9d" strokeWidth="4" strokeLinejoin="round"/>
  <path d="M42 13Q36 19 42 25M81 11Q75 18 81 25" stroke="#263a9d" strokeWidth="2" strokeLinecap="round"/>
  <path d="M41 64V85" stroke="#bedcff" strokeWidth="4" strokeLinecap="round"/>
 </>:id==='bills'?<>
  <path d="M29 14L38 20L47 14L56 20L65 14L74 20L83 14L92 20V99L83 105L74 99L65 105L56 99L47 105L38 99L29 105Z" fill="#fffdf7" stroke="#263a9d" strokeWidth="2" strokeLinejoin="round"/>
  <path d="M43 37H77M43 49H67M43 62H77M43 74H58" stroke="#263a9d" strokeWidth="3" strokeLinecap="round"/>
  <circle cx="91" cy="85" r="21" fill="#ffd51e" stroke="#263a9d" strokeWidth="2"/>
  <circle cx="91" cy="85" r="13" stroke="#263a9d" strokeWidth="2"/>
  <path d="M86 85H96M91 80V90" stroke="#263a9d" strokeWidth="3" strokeLinecap="round"/>
 </>:<>
  <path d="M29 103V17H91V103" fill="#fffdf7" stroke="#263a9d" strokeWidth="3"/>
  <path d="M38 26L82 34V103H38Z" fill="#345bdd"/>
  <path d="M46 35L74 40V65L46 63Z" fill="#ddd1fc"/>
  <path d="M20 105H103" stroke="#263a9d" strokeWidth="4" strokeLinecap="round"/>
  <circle cx="73" cy="78" r="3" fill="#ffd51e"/>
  <rect x="99" y="40" width="15" height="27" rx="7" fill="#ffd51e" stroke="#263a9d" strokeWidth="2"/>
  <circle cx="106.5" cy="52" r="3" fill="#263a9d"/>
 </>;
 return <svg className="roommate-genz-topic-art" viewBox="0 0 128 120" fill="none" aria-hidden="true" focusable="false"><ellipse cx="66" cy="111" rx="44" ry="5" fill="#202227" fillOpacity=".12"/><g stroke="#fffdf7" strokeWidth="7" strokeLinejoin="round" paintOrder="stroke">{body}</g></svg>;
}

function SharedHomeSticker(){
 return <span className="roommate-genz-sticker" aria-hidden="true"><Sparkles size={14}/><span>CHUNG NHÀ<br/><strong>RIÊNG CHẤT</strong></span></span>;
}

export function RoommateWorkspace({topics,agreements,onToggle,onDraft,onExport,onBills,onChores}:RoommateWorkspaceProps){
 // Count only displayed topics. Legacy duplicate or unknown IDs never inflate progress.
 const selectedCount=topics.filter(topic=>agreements.includes(topic.id)).length;
 return <div className="mini-app-content roommate-app roommate-genz">
  <section className="roommate-genz-cover" aria-labelledby="roommate-genz-title">
   <span className="roommate-genz-tag">MỘT NHÀ · NHIỀU CÁ TÍNH</span>
   <div className="roommate-genz-cover-focus">
    <div><h2 id="roommate-genz-title">Ở cùng.<br/><span>Dễ thở hơn.</span></h2><p>Nói rõ chuyện chung, để mỗi người đều có khoảng riêng.</p></div>
    <div className="roommate-genz-cover-art" aria-hidden="true"><img src="/roommate-art/shared-corner-v1.webp" alt="" width={1254} height={1254} decoding="async"/><SharedHomeSticker/></div>
   </div>
   <div className="roommate-genz-record">
    <div className="roommate-genz-record-top"><div><span>BẢN GHI CỦA BẠN</span><strong aria-live="polite" aria-atomic="true">{selectedCount}<span>/{topics.length} chủ đề</span></strong></div><span className="roommate-genz-record-mark" aria-hidden="true"><ReceiptText size={24}/></span></div>
    <div className="roommate-genz-meter" role="progressbar" aria-label="Số chủ đề bạn đánh dấu ghi nhận" aria-valuemin={0} aria-valuemax={topics.length} aria-valuenow={selectedCount}>{topics.map(topic=><span key={topic.id} data-checked={agreements.includes(topic.id)} aria-hidden="true"/>)}</div>
    <p>Theo ghi nhận của bạn; chưa có xác nhận từ tài khoản người ở cùng.</p>
   </div>
  </section>

  <section className="roommate-genz-board" aria-labelledby="roommate-genz-board-title">
   <header className="roommate-genz-section-heading"><span>4 CHỦ ĐỀ · GỢI Ý ĐỂ TRAO ĐỔI</span><h3 id="roommate-genz-board-title">Chuyện chung, nói nhẹ.</h3><p>Chọn một mẫu để sửa theo cách ở chung của bạn.</p></header>
   <div className="roommate-genz-topics">{topics.map((topic,index)=>{
    const checked=agreements.includes(topic.id);
    return <article key={topic.id} className="roommate-genz-topic" data-topic={topic.id} data-recorded={checked} aria-labelledby={`roommate-topic-${topic.id}`}>
     <div className="roommate-genz-topic-main"><div><span className="roommate-genz-topic-number">CHUYỆN {String(index+1).padStart(2,'0')}</span><h4 id={`roommate-topic-${topic.id}`}>{topic.title}</h4><p>{topic.note}</p></div><RoommateTopicArt id={topic.id}/></div>
     <div className="roommate-genz-topic-actions"><button type="button" className="roommate-genz-check" aria-pressed={checked} aria-label={`${checked?'Bỏ ghi nhận':'Đánh dấu ghi nhận'}: ${topic.title}`} onClick={()=>onToggle(topic.id)}>{checked?<Check size={17} aria-hidden="true"/>:<Plus size={17} aria-hidden="true"/>}<span>{checked?'Đã ghi nhận':'Ghi nhận'}</span></button><button type="button" className="roommate-genz-draft" onClick={()=>onDraft(topic.id)} aria-label={`Soạn lời về ${topic.title}`}><MessageCircle size={17} aria-hidden="true"/><span>Soạn lời</span><ArrowUpRight size={15} aria-hidden="true"/></button></div>
    </article>;
   })}</div>
  </section>

  <section className="roommate-genz-tools" aria-labelledby="roommate-genz-tools-title">
   <header className="roommate-genz-section-heading"><span>KHI CẦN CỤ THỂ HƠN</span><h3 id="roommate-genz-tools-title">Chia cho rõ, ở cho vui.</h3></header>
   <div><button type="button" onClick={onBills}><span className="roommate-genz-tool-icon"><RoommateTopicArt id="bills"/></span><span><strong>Chia hoá đơn</strong><small>Mở công cụ trong Ví</small></span><ArrowUpRight size={19} aria-hidden="true"/></button><button type="button" onClick={onChores}><span className="roommate-genz-tool-icon"><RoommateTopicArt id="kitchen"/></span><span><strong>Việc nhà</strong><small>Mở checklist trong Nhà ở</small></span><ArrowUpRight size={19} aria-hidden="true"/></button></div>
  </section>

  <aside className="roommate-genz-boundaries"><span className="roommate-genz-boundary-icon" aria-hidden="true"><LockKeyhole size={22}/></span><div><span>CHUNG KHÔNG GIAN, GIỮ KHOẢNG RIÊNG</span><h3>Ranh giới mềm,<br/>quyền riêng tư rõ.</h3><p>Không cần chia sẻ lịch, thu nhập hoặc dữ liệu cá nhân để thống nhất việc chung.</p></div></aside>

  <section className="roommate-genz-export" aria-labelledby="roommate-genz-export-title"><div className="roommate-genz-export-top"><span aria-hidden="true"><ReceiptText size={24}/></span><div><span>GIỮ LẠI ĐỂ DỄ NHỚ</span><h3 id="roommate-genz-export-title">Bản ghi quy ước</h3></div></div><p>Tải tệp văn bản với các mục bạn đã đánh dấu. Đây là bản ghi riêng của bạn.</p><button type="button" onClick={onExport}><Download size={18} aria-hidden="true"/><span>Tải bản ghi quy ước</span><ArrowRight size={18} aria-hidden="true"/></button></section>
 </div>;
}
