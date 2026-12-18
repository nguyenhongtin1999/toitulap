'use client';
// Xem nhanh, bản thử mẫu 62.17 "Mặt bàn nhìn từ trên": Các góc sống là đồ vật bày trên mặt bàn, đặt trong một khung bo góc.
// Mỗi món là một nút, chạm để mở góc đó. Món có việc quá hạn hoặc trong hôm nay hơi phát sáng; số đỏ là số mục cần để ý.
// Tranh vẽ chỉ để nhìn (aria-hidden). Nút, nhãn và số là HTML nên trình đọc màn hình đọc được và có viền khi chọn bằng phím.
// Bản Google Play không có phần Y tế, nên góc Chăm sóc vẽ hộp cơm thay cho hộp chia thuốc.
// "Chạm vật, mở ngăn" (Mẫu 62.2.2 + 62.2.11 + 62.2.18): chạm một món thì món đó được rọi một vầng sáng ấm, xa dần thì tối dần;
// các nút thao tác xoè ra cạnh món đó (mở ứng dụng, hai việc làm ngay, Cả góc) và một tờ phiếu in ra từ máy in phiếu
// đặt ngay dưới căn phòng, ghi việc của góc như một tờ hoá đơn. Chạm món khác để đổi góc, chạm ra ngoài hoặc Cất phiếu để đóng.
import {useEffect,useId,useRef,useState,type CSSProperties,type ReactNode} from 'react';
import {Pin} from 'lucide-react';
import {DESK_HIT,ringLayout} from '../lib/desk-ring';

export type DeskArea={key:string;title:string;count:number;hot:boolean;pinned:boolean;line:string};
/** Khung cảnh tính theo đơn vị của hình: rộng 382, cao 320 như mẫu 62.17. */
const VB={x:0,y:0,w:382,h:320};
type Box=readonly [number,number,number,number];
/** Vùng chạm (x, y, rộng, cao) và tâm nhãn của từng góc, cùng đơn vị với hình. */
const SPOTS:Record<string,{hit:Box;tag:readonly [number,number];name:string;object:string}>={
  day:{hit:DESK_HIT.day,tag:[88,126],name:'Nhịp ngày',object:'Sổ kế hoạch'},
  growth:{hit:DESK_HIT.growth,tag:[202,98],name:'Học',object:'Thẻ ôn'},
  connect:{hit:DESK_HIT.connect,tag:[284,112],name:'Kết nối',object:'Điện thoại'},
  money:{hit:DESK_HIT.money,tag:[62,214],name:'Tiền',object:'Ví'},
  care:{hit:DESK_HIT.care,tag:[193,194],name:'Chăm sóc',object:'Hộp chia thuốc'},
  notes:{hit:DESK_HIT.notes,tag:[306,214],name:'Ghi chép',object:'Cuốn sổ'},
  home:{hit:DESK_HIT.home,tag:[78,304],name:'Nhà ở',object:'Chùm chìa khoá'},
  travel:{hit:DESK_HIT.travel,tag:[168,300],name:'Đi lại',object:'Vé gửi xe'},
  fixes:{hit:DESK_HIT.fixes,tag:[292,304],name:'Gỡ rối',object:'Tua vít'},
};
export const DESK_KEYS=Object.keys(SPOTS);
/** Tên ngắn của một góc như nhãn trên mặt bàn (Tiền, Học, Nhà ở…). */
export const deskName=(key:string):string|undefined=>SPOTS[key]?.name;
/** Tên đồ vật của một góc trên bàn (Ví, Thẻ ôn…); bản Google Play vẽ hộp cơm ở góc Chăm sóc. */
export const deskObject=(key:string,play:boolean):string|undefined=>key==='care'&&play?'Hộp cơm':SPOTS[key]?.object;
const pct=(value:number,size:number)=>`${(value/size*100).toFixed(3)}%`;

const Planner=({day}:{day:string})=><g transform="translate(22 22) rotate(-4 66 46)">
  <rect x="2" y="2" width="130" height="90" rx="4" className="dk-shade"/><rect width="64" height="90" rx="3" fill="#fff"/><rect x="68" width="64" height="90" rx="3" fill="#fff"/>
  {[12,22,32,42,52,62,72].map(y=><line key={y} x1="8" x2="56" y1={y} y2={y} stroke="#d6dbe7" strokeWidth="1.5"/>)}
  {[6,16,26,36,46,56,66,76,86].map(y=><circle key={y} cx="66" cy={y} r="2.6" fill="none" stroke="#6b7385" strokeWidth="1.6"/>)}
  <rect x="68" width="64" height="16" rx="3" fill="#e2533f"/><text x="100" y="42" className="dk-day">{day}</text>
  {[56,68,80].map(y=><g key={y}><rect x="76" y={y-6} width="7" height="7" rx="1.5" fill="none" stroke="#6b7385" strokeWidth="1.4"/><line x1="88" x2="124" y1={y-2.5} y2={y-2.5} stroke="#d6dbe7" strokeWidth="1.5"/></g>)}
</g>;
const Cards=()=><g transform="translate(178 26)">{([[-14,'#3c55f5'],[-3,'#ff8a1f'],[8,'#1fa6a0']] as const).map(([r,c])=><g key={c} transform={`rotate(${r} 36 30)`}><rect x="7" y="10" width="58" height="40" rx="4" fill="#fff" className="dk-lift"/><rect x="7" y="10" width="58" height="8" rx="3" fill={c}/></g>)}</g>;
const Phone=()=><g transform="translate(262 22)"><rect width="36" height="72" rx="8" fill="#20242e"/><rect x="3.5" y="6" width="29" height="60" rx="4" fill="#6fa8ff"/><rect x="6" y="12" width="24" height="9" rx="3" fill="#fff"/><rect x="6" y="24" width="24" height="9" rx="3" fill="#fff" opacity=".85"/></g>;
const Wallet=()=><g transform="translate(24 140)"><rect x="2" y="6" width="72" height="44" rx="8" fill="#1fa6a0" className="dk-lift"/><path d="M2 20 H74" stroke="#178a85" strokeWidth="2"/><circle cx="62" cy="32" r="4" fill="#fff"/><rect x="10" width="40" height="10" rx="2" fill="#9fd8c2"/>
  {[[88,18,9],[100,36,8],[82,44,7]].map(([x,y,r])=><g key={x}><circle cx={x} cy={y} r={r} fill="#f2c14e" stroke="#c9961f" strokeWidth="1.5"/><circle cx={x} cy={y} r={r-3.5} fill="none" stroke="#c9961f" strokeWidth="1"/></g>)}</g>;
const PillBox=()=><g transform="translate(136 140)"><rect width="114" height="38" rx="7" fill="#e8ecf5" className="dk-lift"/>{['#ff8a5b','#ffda39','#7c6bff','#3fd9a4','#6fa8ff','#ff6f9c','#9aa3b8'].map((c,n)=><rect key={c} x={5+n*15.4} y="5" width="13" height="28" rx="3" fill={n<2?'#fff':c} stroke={n<2?c:'none'} strokeWidth="2"/>)}
  <circle cx="11" cy="15" r="2.6" fill="#e2533f"/><circle cx="11" cy="23" r="2.6" fill="#ffda39"/><circle cx="26" cy="18" r="2.6" fill="#7c6bff"/></g>;
const LunchBox=()=><g transform="translate(136 140)"><rect width="114" height="38" rx="9" fill="#e8ecf5" className="dk-lift"/><rect x="5" y="5" width="52" height="28" rx="6" fill="#fffdf6"/>
  {[[14,12],[24,20],[33,11],[44,22],[18,27],[40,16]].map(([x,y])=><ellipse key={`${x}-${y}`} cx={x} cy={y} rx="2.2" ry="1.3" fill="#e6dcc3"/>)}
  <rect x="61" y="5" width="48" height="13" rx="4" fill="#5fb46c"/><rect x="61" y="21" width="48" height="12" rx="4" fill="#f2c14e"/><circle cx="85" cy="27" r="3.4" fill="#fff6da"/></g>;
const Notebook=()=><g transform="translate(266 120) rotate(6 50 40)"><rect y="4" width="80" height="72" rx="6" fill="#a96df0" className="dk-lift"/><rect x="60" y="4" width="7" height="72" fill="#7e44c9"/><rect x="10" y="14" width="40" height="10" rx="2" fill="#fff" opacity=".9"/>
  <g transform="rotate(-8 93 40)"><rect x="89" y="6" width="7" height="64" rx="3.5" fill="#3c55f5"/><path d="M89 70 L96 70 L92.5 79 Z" fill="#20242e"/></g></g>;
const Keys=()=><g transform="translate(46 222)"><circle cx="12" cy="24" r="11" fill="none" stroke="#9aa3b8" strokeWidth="3"/><path d="M8 34 l-6 26 l4 1 l1 -4 l3 1 l1 -4 l-3 -1 l2 -8 l3 1" fill="none" stroke="#b9c0cf" strokeWidth="5" strokeLinejoin="round"/><path d="M20 32 l14 22" stroke="#d8b25a" strokeWidth="5" strokeLinecap="round"/>
  <path d="M32 10 l12 -10 l12 10 v14 h-24 Z" fill="#ff8a5b"/><rect x="41" y="14" width="6" height="10" fill="#fff"/></g>;
const Ticket=()=><g transform="translate(128 232)"><g transform="rotate(-8 25 21)"><rect y="4" width="50" height="34" rx="3" fill="#fff3c4" className="dk-lift"/><text x="25" y="20" className="dk-tk">Vé xe</text><text x="25" y="32" className="dk-tk dk-tk-no">0371</text></g>
  <rect x="60" y="14" width="20" height="30" rx="7" fill="#20242e"/><rect x="66" y="44" width="8" height="18" rx="2" fill="#b9c0cf"/><circle cx="70" cy="24" r="3" fill="#e2533f"/></g>;
const Tools=()=><g transform="translate(236 246)"><g transform="rotate(-18 44 16)"><rect y="10" width="44" height="14" rx="7" fill="#e2533f"/><rect x="44" y="15" width="44" height="4" rx="2" fill="#9aa3b8"/></g>
  {[[64,38],[80,44],[94,32]].map(([x,y])=><g key={x}><circle cx={x} cy={y} r="4.5" fill="#b9c0cf"/><line x1={x-2.5} x2={x+2.5} y1={y} y2={y} stroke="#6b7385" strokeWidth="1.5"/></g>)}</g>;
const Coffee=()=><g transform="translate(313 29)"><circle cx="27" cy="27" r="27" fill="#f4f6fb" className="dk-lift"/><circle cx="27" cy="27" r="19" fill="#fff"/><circle cx="27" cy="27" r="14.5" fill="#7a4b2a"/><path d="M27 33 c-6 -4 -7 -9 -3 -10 c2 0 3 1 3 3 c0 -2 1 -3 3 -3 c4 1 3 6 -3 10 Z" fill="#e8d3b5"/><rect x="45" y="23" width="12" height="7" rx="3" fill="#fff"/></g>;
const Leaf=()=><g><path d="M382 250 C 350 256, 336 290, 346 320 L382 320 Z" fill="#2fa86b"/><path d="M382 266 C 366 274, 358 292, 360 320" fill="none" stroke="#228a55" strokeWidth="2"/></g>;

function art(key:string,day:string,play:boolean):ReactNode {
  switch(key){
    case 'day':return <Planner day={day}/>;
    case 'growth':return <Cards/>;
    case 'connect':return <Phone/>;
    case 'money':return <Wallet/>;
    case 'care':return play?<LunchBox/>:<PillBox/>;
    case 'notes':return <Notebook/>;
    case 'home':return <Keys/>;
    case 'travel':return <Ticket/>;
    case 'fixes':return <Tools/>;
    default:return null;
  }
}

/** Mặt bàn của Xem nhanh. Góc ẩn được cất khỏi bàn; thứ tự nút theo cách bạn ghim và sắp xếp (như lưới Các góc sống bên dưới). */
/** Một nút trong vòng thao tác quanh đồ vật; main là nút mở ứng dụng chính (nền vàng). */
export type DeskRingButton={key:string;label:string;icon:ReactNode;main?:boolean;popup?:boolean;onClick:()=>void};
export function QuickDesk({areas,day,ready,play,open=null,ring,onOpen}:{areas:readonly DeskArea[];day:string;ready:boolean;play:boolean;open?:string|null;ring?:{label:string;buttons:readonly DeskRingButton[]};onOpen:(key:string)=>void}) {
  const shown=areas.filter(area=>SPOTS[area.key]),glow='qv-desk-glow-'+useId().replace(/:/g,''),lit=open&&shown.some(area=>area.key===open)?SPOTS[open]:undefined;
  // Bề ngang thật của mặt bàn để xếp nút thao tác bằng px (nút và nhãn giữ cỡ chữ cố định dù mặt bàn co giãn).
  const stage=useRef<HTMLDivElement>(null),[stageW,setStageW]=useState(0);
  useEffect(()=>{const node=stage.current;if(!node||typeof ResizeObserver!=='function')return;const watch=new ResizeObserver(entries=>{const width=entries[0]?.contentRect.width;if(width)setStageW(Math.round(width));});watch.observe(node);return()=>watch.disconnect();},[]);
  const buttons=lit&&ring&&stageW>0?ring.buttons:[],slots=lit&&buttons.length?ringLayout(stageW,lit.hit,buttons.map(button=>button.label)):[];
  return <section className="qv-desk" aria-labelledby="qv-desk-title">
    <h3 id="qv-desk-title" className="qv-desk-title">Các góc sống</h3>
    <div className="qv-desk-stage" ref={stage}>
      <svg className="qv-desk-art" viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`} aria-hidden="true" focusable="false">
        <rect x={VB.x} y={VB.y} width={VB.w} height={VB.h} className="dk-wood"/>
        {Array.from({length:5},(_,n)=>{const y=VB.y+30+n*60;return <path key={n} d={`M0 ${y} C 90 ${y+(n%2?10:-8)}, 220 ${y+(n%2?-10:9)}, 382 ${y+4}`} className="dk-grain"/>;})}
        <Coffee/>
        {shown.map(area=><g key={area.key} className={'dk-obj'+(area.hot?' is-hot':'')}>{art(area.key,day,play)}</g>)}
        <Leaf/>
      </svg>
      {shown.map(area=>{
        const {hit:[x,y,w,h],tag:[tx,ty],name}=SPOTS[area.key]!;
        const label=`${area.title}${ready&&area.count?`, ${area.count} mục cần để ý`:''}. ${area.line}`;
        return <button key={area.key} type="button" className="qv-desk-spot" data-key={area.key} aria-label={label} aria-expanded={open===area.key} aria-controls={open===area.key?'qv-peek':undefined} onClick={()=>onOpen(area.key)}
          style={{left:pct(x-VB.x,VB.w),top:pct(y-VB.y,VB.h),width:pct(w,VB.w),height:pct(h,VB.h)}}>
          <span className="qv-desk-tag" style={{left:pct(tx-x,w),top:pct(ty-y,h)}}>{area.pinned&&<Pin size={11} strokeWidth={2.6} aria-hidden="true"/>}{name}{ready&&area.count>0&&<b>{area.count>99?'99+':area.count}</b>}</span>
        </button>;
      })}
      {lit&&<svg className="qv-desk-glow" viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`} aria-hidden="true" focusable="false">
        <defs><radialGradient id={glow} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="2" gradientTransform={`matrix(${lit.hit[2]/2+12} 0 0 ${lit.hit[3]/2+12} ${lit.hit[0]+lit.hit[2]/2} ${lit.hit[1]+lit.hit[3]/2})`}>
          <stop offset="0" stopColor="#ffcf70" stopOpacity=".16"/><stop offset=".48" stopColor="#ffcf70" stopOpacity=".08"/>
          <stop offset=".72" stopColor="#0a0c16" stopOpacity=".42"/><stop offset="1" stopColor="#0a0c16" stopOpacity=".6"/></radialGradient></defs>
        <rect width={VB.w} height={VB.h} fill={`url(#${glow})`}/>
      </svg>}
      {slots.length>0&&<div className="qv-ring" role="group" aria-label={ring?.label}>{slots.map((slot,index)=>{const button=buttons[index]!;
        return <button key={button.key} type="button" className={'qv-ring-btn'+(button.main?' is-main':'')} data-side={slot.side} aria-haspopup={button.popup?'dialog':undefined} onClick={button.onClick}
          style={{left:slot.x,top:slot.y,'--qv-ring-i':index,'--qv-ring-cell':slot.cell?`${slot.cell}px`:undefined} as CSSProperties}><i aria-hidden="true">{button.icon}</i><span>{button.label}</span></button>;})}</div>}
      {!shown.length&&<p className="qv-desk-empty"><strong>Bàn đang trống</strong><span>Chạm Tuỳ chỉnh ở Các góc sống bên dưới để bày lại đồ.</span></p>}
    </div>
  </section>;
}

/** Mép răng cưa ở cuối tờ phiếu (khung nhìn 100 x 4). */
const TEETH=Array.from({length:41},(_,index)=>`${index*2.5},${index%2?4:0}`).join(' ');
/**
 * Tờ phiếu (Mẫu 62.2.18) in ra từ một máy in phiếu nhỏ đặt ngay dưới căn phòng, cách mặt bàn một khoảng nên không che
 * đồ vật nào: tên góc, giờ in, đồ vật và tình hình của góc, các việc cần để ý như từng dòng hoá đơn, dòng tóm tắt ở cuối
 * và mép răng cưa; Cất phiếu để đóng.
 */
export function DeskSlip({title,printed,note,children,more,sum,onClose}:{title:string;printed:string;note:string;children:ReactNode;more:number;sum?:readonly [string,string];onClose:()=>void}) {
  return <>
    <div id="qv-peek" className="qv-slip" role="region" aria-labelledby="qv-peek-title" tabIndex={-1}>
      <i className="qv-slip-printer" aria-hidden="true"/>
      <div className="qv-slip-sheet">
        <div className="qv-slip-paper">
          <p className="qv-slip-head"><b id="qv-peek-title">Phiếu góc {title}</b><span>{printed}</span></p>
          <p className="qv-slip-note">{note}</p>
          {children}
          {more>0&&<p className="qv-slip-more">Còn {more} mục nữa trong Cả góc.</p>}
          {sum&&<p className="qv-slip-sum"><span>{sum[0]}</span><b>{sum[1]}</b></p>}
        </div>
        <svg className="qv-slip-teeth" viewBox="0 0 100 4" preserveAspectRatio="none" aria-hidden="true" focusable="false"><polygon points={TEETH}/></svg>
      </div>
      <div className="qv-slip-foot"><button type="button" className="qv-slip-close" onClick={onClose}>Cất phiếu</button></div>
    </div>
    <p className="qv-peek-hint">Chạm đồ vật khác để đổi góc, chạm ra ngoài để cất phiếu.</p>
  </>;
}
