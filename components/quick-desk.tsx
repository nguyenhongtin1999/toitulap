'use client';
// Xem nhanh, bản thử mẫu 62.17.1 "Toàn màn mặt bàn": Các góc sống là đồ vật bày trên mặt bàn nhìn từ trên xuống.
// Mỗi món là một nút, chạm để mở góc đó. Món có việc quá hạn hoặc trong hôm nay hơi phát sáng; số đỏ là số mục cần để ý.
// Tranh vẽ chỉ để nhìn (aria-hidden). Nút, nhãn và số là HTML nên trình đọc màn hình đọc được và có viền khi chọn bằng phím.
// Bản Google Play không có phần Y tế, nên góc Chăm sóc vẽ hộp cơm thay cho hộp chia thuốc.
import type {FocusEvent,ReactNode} from 'react';
import {Pin,SlidersHorizontal} from 'lucide-react';

export type DeskArea={key:string;title:string;count:number;hot:boolean;pinned:boolean;line:string};
/** Khung cảnh tính theo đơn vị của hình (rộng 382); phần trên cùng (y âm) là dải hoà vào nền. */
const VB={x:0,y:-26,w:382,h:392};
type Box=readonly [number,number,number,number];
/** Vùng chạm (x, y, rộng, cao) và tâm nhãn của từng góc, cùng đơn vị với hình. */
const SPOTS:Record<string,{hit:Box;tag:readonly [number,number];name:string}>={
  day:{hit:[14,10,148,124],tag:[88,126],name:'Nhịp ngày'},
  growth:{hit:[176,22,72,88],tag:[206,98],name:'Học'},
  connect:{hit:[250,22,62,98],tag:[282,112],name:'Kết nối'},
  money:{hit:[20,136,112,86],tag:[62,214],name:'Tiền'},
  care:{hit:[132,136,122,70],tag:[193,194],name:'Chăm sóc'},
  notes:{hit:[262,120,108,104],tag:[306,214],name:'Ghi chép'},
  home:{hit:[40,222,72,94],tag:[78,304],name:'Nhà ở'},
  travel:{hit:[124,226,92,88],tag:[168,300],name:'Đi lại'},
  fixes:{hit:[232,240,112,76],tag:[292,304],name:'Gỡ rối'},
};
export const DESK_KEYS=Object.keys(SPOTS);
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

/** Mặt bàn của Xem nhanh. Góc ẩn được cất khỏi bàn; thứ tự nút theo cách bạn ghim và sắp xếp. */
export function QuickDesk({areas,day,ready,play,onOpen,onCustomize}:{areas:readonly DeskArea[];day:string;ready:boolean;play:boolean;onOpen:(key:string)=>void;onCustomize:()=>void}) {
  const shown=areas.filter(area=>SPOTS[area.key]);
  // Khi tấm danh sách đang phủ mặt bàn mà bạn chọn một món bằng phím Tab, kéo tấm xuống để thấy món đó.
  const reveal=(event:FocusEvent<HTMLDivElement>)=>{
    const desk=event.currentTarget.closest('.qv-desk'),sheet=desk?.nextElementSibling,scroller=desk?.closest('.qv-scroll');
    if(!desk||!(sheet instanceof HTMLElement)||!scroller)return;
    const cover=desk.getBoundingClientRect().bottom-sheet.getBoundingClientRect().top-56;
    if(cover>0)scroller.scrollBy({top:-cover});
  };
  return <section className="qv-desk" aria-labelledby="qv-desk-title">
    <h3 id="qv-desk-title" className="qv-desk-title">Các góc sống</h3>
    <div className="qv-desk-stage" onFocus={reveal}>
      <svg className="qv-desk-art" viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`} aria-hidden="true" focusable="false">
        <rect x={VB.x} y={VB.y} width={VB.w} height={VB.h} className="dk-wood"/>
        {Array.from({length:7},(_,n)=>{const y=VB.y+30+n*60;return <path key={n} d={`M0 ${y} C 90 ${y+(n%2?10:-8)}, 220 ${y+(n%2?-10:9)}, 382 ${y+4}`} className="dk-grain"/>;})}
        <Coffee/>
        {shown.map(area=><g key={area.key} className={'dk-obj'+(area.hot?' is-hot':'')}>{art(area.key,day,play)}</g>)}
        <Leaf/>
      </svg>
      <button type="button" className="qv-desk-tune" aria-haspopup="dialog" onClick={onCustomize}><SlidersHorizontal size={16} aria-hidden="true"/>Tuỳ chỉnh</button>
      {shown.map(area=>{
        const {hit:[x,y,w,h],tag:[tx,ty],name}=SPOTS[area.key]!;
        const label=`${area.title}${ready&&area.count?`, ${area.count} mục cần để ý`:''}. ${area.line}`;
        return <button key={area.key} type="button" className="qv-desk-spot" aria-label={label} onClick={()=>onOpen(area.key)}
          style={{left:pct(x-VB.x,VB.w),top:pct(y-VB.y,VB.h),width:pct(w,VB.w),height:pct(h,VB.h)}}>
          <span className="qv-desk-tag" style={{left:pct(tx-x,w),top:pct(ty-y,h)}}>{area.pinned&&<Pin size={11} strokeWidth={2.6} aria-hidden="true"/>}{name}{ready&&area.count>0&&<b>{area.count>99?'99+':area.count}</b>}</span>
        </button>;
      })}
      {!shown.length&&<p className="qv-desk-empty"><strong>Bạn đang ẩn mọi góc sống</strong><span>Chạm Tuỳ chỉnh để chọn lại góc muốn xem.</span></p>}
    </div>
  </section>;
}
