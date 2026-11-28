import {ArrowRight,MoveHorizontal,Sparkles} from 'lucide-react';

export type MovingArtId='rooms'|'plan'|'handover'|'cost'|'pack'|'message'|'shopping';
export const MOVING_GENZ_VIEWS=[{id:'rooms',label:'So sánh phòng'},{id:'plan',label:'Chuẩn bị chuyển'},{id:'handover',label:'Bàn giao'}] as const;

/** Die-cut objects are decorative, never a verdict on a room or a handover. */
export function MovingGenzArt({id}:{id:MovingArtId}){
 const body=id==='rooms'?<>
  <path d="M17 48L62 13L108 48" stroke="#345bdd" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round"/>
  <path d="M27 44L62 23L98 44V104H27Z" fill="#fffdf7" stroke="#263a9d" strokeWidth="2"/>
  <path d="M42 54H77V104H42Z" fill="#ddd1fc" stroke="#263a9d" strokeWidth="2"/>
  <path d="M48 60H71V77H48Z" fill="#345bdd"/><circle cx="70" cy="88" r="3" fill="#263a9d"/>
  <path d="M20 105H105" stroke="#263a9d" strokeWidth="4" strokeLinecap="round"/>
 </>:id==='plan'||id==='pack'?<>
  <path d="M23 48L64 32L105 48V93L64 110L23 93Z" fill="#ffd51e" stroke="#263a9d" strokeWidth="2" strokeLinejoin="round"/>
  <path d="M23 48L64 66L105 48M64 66V110" stroke="#263a9d" strokeWidth="2"/>
  <path d="M23 48L9 32L51 18L64 32L77 18L119 32L105 48L64 32Z" fill="#fffdf7" stroke="#263a9d" strokeWidth="2" strokeLinejoin="round"/>
  <path d="M75 73L93 66V84L75 91Z" fill="#345bdd"/>
  {id==='plan'&&<><rect x="73" y="8" width="38" height="31" rx="5" fill="#ddd1fc" stroke="#263a9d" strokeWidth="2"/><path d="M73 18H111M83 5V12M101 5V12M83 25H90M97 25H103" stroke="#263a9d" strokeWidth="2" strokeLinecap="round"/></>}
 </>:id==='handover'?<>
  <path d="M27 20H91V105H27Z" fill="#fffdf7" stroke="#263a9d" strokeWidth="2"/>
  <rect x="43" y="10" width="32" height="19" rx="5" fill="#ddd1fc" stroke="#263a9d" strokeWidth="2"/>
  <path d="M40 44H77M40 56H77M40 68H65M40 80H58" stroke="#263a9d" strokeWidth="3" strokeLinecap="round"/>
  <circle cx="92" cy="72" r="12" fill="#ffd51e" stroke="#263a9d" strokeWidth="2"/>
  <circle cx="92" cy="72" r="4" fill="#fffdf7"/>
  <path d="M92 84V107H103V98H98V91H92" fill="#ffd51e" stroke="#263a9d" strokeWidth="2" strokeLinejoin="round"/>
 </>:id==='cost'?<>
  <path d="M24 15L33 21L42 15L51 21L60 15L69 21L78 15L87 21V104L78 98L69 104L60 98L51 104L42 98L33 104L24 98Z" fill="#fffdf7" stroke="#263a9d" strokeWidth="2" strokeLinejoin="round"/>
  <path d="M38 38H73M38 50H64M38 62H73M38 74H55" stroke="#263a9d" strokeWidth="3" strokeLinecap="round"/>
  <circle cx="91" cy="84" r="21" fill="#ffd51e" stroke="#263a9d" strokeWidth="2"/><circle cx="91" cy="84" r="13" stroke="#263a9d" strokeWidth="2"/>
  <path d="M86 84H96M91 79V89" stroke="#263a9d" strokeWidth="3" strokeLinecap="round"/>
 </>:id==='message'?<>
  <path d="M18 23H86Q98 23 98 36V71Q98 84 85 84H47L26 103V84H18Q8 84 8 73V35Q8 23 18 23Z" fill="#fffdf7" stroke="#263a9d" strokeWidth="2" strokeLinejoin="round"/>
  <path d="M26 42H79M26 55H68M26 68H57" stroke="#263a9d" strokeWidth="3" strokeLinecap="round"/>
  <path d="M78 53H106Q118 53 118 65V87Q118 97 107 97H100V108L86 97H78Q69 97 69 87V65Q69 53 78 53Z" fill="#345bdd" stroke="#263a9d" strokeWidth="2" strokeLinejoin="round"/>
  <circle cx="82" cy="75" r="3" fill="#fffdf7"/><circle cx="94" cy="75" r="3" fill="#fffdf7"/><circle cx="106" cy="75" r="3" fill="#fffdf7"/>
 </>:<>
  <path d="M29 36H99L105 105H23Z" fill="#ddd1fc" stroke="#263a9d" strokeWidth="2" strokeLinejoin="round"/>
  <path d="M47 44V29C47 5 82 5 82 29V44" stroke="#345bdd" strokeWidth="7" strokeLinecap="round"/>
  <path d="M47 66H82M47 79H73M47 92H77" stroke="#263a9d" strokeWidth="3" strokeLinecap="round"/>
 </>;
 return <svg className="moving-genz-art" viewBox="0 0 128 120" fill="none" aria-hidden="true" focusable="false"><ellipse cx="65" cy="112" rx="44" ry="5" fill="#202227" fillOpacity=".12"/><g stroke="#fffdf7" strokeWidth="7" strokeLinejoin="round" paintOrder="stroke">{body}</g></svg>;
}

export function MovingGenzCover({view,roomCount,selectedName,day}:{view:string;roomCount:number;selectedName?:string;day:string}){
 if(view==='plan'||view==='handover')return <section className="moving-genz-chapter" data-view={view}><div><span>{view==='plan'?'02 · CHUẨN BỊ CHUYỂN':'03 · BÀN GIAO PHÒNG'}</span><h2>{view==='plan'?<>Chuyển gọn.<br/><em>Đỡ rối.</em></>:<>Khép chỗ cũ.<br/><em>Rõ từng mục.</em></>}</h2><p>{view==='plan'?'Ghi khoản cần có, gom đồ cần mang và chọn mốc của bạn.':'Giữ điều đã kiểm tra, ghi rõ phần còn chờ.'}</p></div><MovingGenzArt id={view}/></section>;
 return <section className="moving-genz-cover"><span className="moving-genz-tag">CHUYỂN PHÒNG · MỞ MỘT NHỊP MỚI</span><div className="moving-genz-cover-focus"><div><h2>Chỗ mới.<br/><span>Nhịp mới.</span></h2><p>Xem phòng, tính khoản cần có và giữ bản ghi bàn giao.</p></div><div className="moving-genz-cover-art" aria-hidden="true"><img src="/moving-art/new-chapter-v1.webp" alt="" width={1254} height={1254} decoding="async"/><span className="moving-genz-sticker"><Sparkles size={14}/><span>ĐI TỪNG<br/><strong>PHẦN NHỎ</strong></span></span></div></div><dl className="moving-genz-snapshot"><div><dt>PHÒNG ĐÃ GHI</dt><dd><strong>{roomCount}<span>/6</span></strong></dd></div><div><dt>ĐANG CHUẨN BỊ CHO</dt><dd>{selectedName||'Chưa chọn phòng'}</dd><small>{day?day.split('-').reverse().join('/'):'Chưa chốt ngày'}</small></div></dl></section>;
}

export function MovingGenzTabs({value,onChange}:{value:string;onChange:(view:string)=>void}){
 return <nav className="moving-genz-nav" aria-label="Ba phần của Chuyển phòng"><span>CHỌN PHẦN BẠN ĐANG CẦN</span><div>{MOVING_GENZ_VIEWS.map((view,index)=><button type="button" key={view.id} aria-pressed={value===view.id} onClick={()=>onChange(view.id)}><MovingGenzArt id={view.id}/><span>{view.label}</span><small aria-hidden="true">0{index+1}</small></button>)}</div></nav>;
}

export function MovingGenzSectionHeading({eyebrow,title,art}:{eyebrow:string;title:string;art?:MovingArtId}){
 return <header className="moving-genz-section-heading"><div><span>{eyebrow}</span><h3>{title}</h3></div>{art&&<MovingGenzArt id={art}/>}</header>;
}

export function MovingGenzEmpty(){
 return <section className="everyday-empty moving-genz-empty"><span className="moving-genz-empty-art"><MovingGenzArt id="rooms"/></span><span>CHƯA CẦN QUYẾT NGAY</span><h3>Bắt đầu với một phòng.</h3><p>Ghi một phòng bạn đang cân nhắc. Phần chưa biết để trống; bạn có thể kiểm tra lại sau.</p><div aria-label="Những thông tin có thể ghi"><span>Tiền thuê</span><span>Đi lại</span><span>Tiền cọc</span></div></section>;
}

export function MovingGenzCompareHint(){return <p className="moving-genz-compare-hint"><MoveHorizontal size={17} aria-hidden="true"/><span>Cuộn ngang để đối chiếu · chạm tên phòng để sửa</span></p>;}

export function MovingGenzExportHeading({handover=false}:{handover?:boolean}){return <div className="moving-genz-export-heading"><MovingGenzArt id={handover?'handover':'plan'}/><div><span>GIỮ MỘT BẢN RIÊNG</span><h3>{handover?'Bản ghi bàn giao':'Bản kế hoạch chuyển'}</h3></div><ArrowRight size={19} aria-hidden="true"/></div>;}
