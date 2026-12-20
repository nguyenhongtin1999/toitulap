'use client';
// Xem nhanh, bản thử mẫu 62.17 "Mặt bàn nhìn từ trên": Các góc sống là đồ vật bày trên mặt bàn, đặt trong một khung bo góc.
// Mỗi món là một nút, chạm để mở góc đó. Món có việc quá hạn hoặc trong hôm nay hơi phát sáng; số đỏ là số mục cần để ý.
// Tranh vẽ chỉ để nhìn (aria-hidden). Nút, nhãn và số là HTML nên trình đọc màn hình đọc được và có viền khi chọn bằng phím.
// Bản Google Play không có phần Y tế, nên góc Chăm sóc vẽ hộp cơm thay cho hộp chia thuốc. Tách cà phê là góc Tâm trạng (lib/quick-corners.ts).
// Bố cục ba hàng cho đều: trên là sổ kế hoạch, điện thoại, cuốn sổ; giữa là ví, hộp thuốc, tách cà phê; dưới là chìa khoá, vé xe, thẻ ôn, tua vít.
// Đồ vật vẽ phẳng, nhìn thẳng từ trên xuống, đúng hình dáng và tỉ lệ của đồ thật: mỗi món vài mảng màu, bóng đổ là một bản sao lệch về phía dưới bên phải.
// Bóng đổ và quầng sáng vẽ bằng hình và dải màu, không dùng bộ lọc, để nét vẽ sắc như nhau trên mọi trình duyệt.
// "Chạm vật, mở ngăn" (Mẫu 62.2.2 + 62.2.11 + 62.2.18): chạm một món thì món đó được rọi một vầng sáng ấm, xa dần thì tối dần;
// các nút thao tác xoè ra cạnh món đó (mở ứng dụng, hai việc làm ngay, Cả góc) và một tờ phiếu chui ra từ phía dưới
// mép bàn, ghi việc của góc như một tờ hoá đơn. Chạm món khác để đổi góc, chạm ra ngoài hoặc Cất phiếu để đóng.
import {useEffect,useId,useRef,useState,type CSSProperties,type ReactNode} from 'react';
import {Pin} from 'lucide-react';
import {DESK_HIT,deskLayout,ringLayout} from '../lib/desk-ring';

export type DeskArea={key:string;title:string;count:number;hot:boolean;pinned:boolean;line:string};
/** Khung cảnh tính theo đơn vị của hình: rộng 382, cao 320 như mẫu 62.17. */
const VB={x:0,y:0,w:382,h:320};
type Box=readonly [number,number,number,number];
/** Vùng chạm (x, y, rộng, cao) và tâm nhãn của từng góc, cùng đơn vị với hình. */
const SPOTS:Record<string,{hit:Box;tag:readonly [number,number];name:string;object:string}>={
  day:{hit:DESK_HIT.day,tag:[80,121],name:'Nhịp ngày',object:'Sổ kế hoạch'},
  growth:{hit:DESK_HIT.growth,tag:[228,304],name:'Học',object:'Thẻ ôn'},
  connect:{hit:DESK_HIT.connect,tag:[204,114],name:'Kết nối',object:'Điện thoại'},
  mood:{hit:DESK_HIT.mood,tag:[323,214],name:'Tâm trạng',object:'Tách cà phê'},
  money:{hit:DESK_HIT.money,tag:[56,214],name:'Tiền',object:'Ví'},
  care:{hit:DESK_HIT.care,tag:[207,200],name:'Chăm sóc',object:'Hộp chia thuốc'},
  notes:{hit:DESK_HIT.notes,tag:[306,114],name:'Ghi chép',object:'Cuốn sổ'},
  home:{hit:DESK_HIT.home,tag:[54,304],name:'Nhà ở',object:'Chùm chìa khoá'},
  travel:{hit:DESK_HIT.travel,tag:[142,300],name:'Đi lại',object:'Vé gửi xe'},
  fixes:{hit:DESK_HIT.fixes,tag:[324,304],name:'Gỡ rối',object:'Tua vít'},
};
export const DESK_KEYS=Object.keys(SPOTS);
/** Tên ngắn của một góc như nhãn trên mặt bàn (Tiền, Học, Nhà ở…). */
export const deskName=(key:string):string|undefined=>SPOTS[key]?.name;
/** Tên đồ vật của một góc trên bàn (Ví, Thẻ ôn…); bản Google Play vẽ hộp cơm ở góc Chăm sóc. */
export const deskObject=(key:string,play:boolean):string|undefined=>key==='care'&&play?'Hộp cơm':SPOTS[key]?.object;
const pct=(value:number,size:number)=>`${(value/size*100).toFixed(3)}%`;

const WEEK_SHORT=['T2','T3','T4','T5','T6','T7','CN'],WEEKDAYS=['Thứ hai','Thứ ba','Thứ tư','Thứ năm','Thứ sáu','Thứ bảy','Chủ nhật'];
/** Hôm nay để vẽ lịch và hộp thuốc trên bàn: ngày, tháng, thứ (0 là Thứ hai), ô của ngày mùng 1 và số ngày trong tháng. */
type DeskDate={day:number;month:number;weekday:number;first:number;days:number};
const deskDate=(today?:string):DeskDate|null=>{
  const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(today??'');if(!m)return null;
  const year=Number(m[1]),month=Number(m[2]),day=Number(m[3]),weekday=(new Date(Date.UTC(year,month-1,day)).getUTCDay()+6)%7;
  return {day,month,weekday,first:((weekday-day+1)%7+7)%7,days:new Date(Date.UTC(year,month,0)).getUTCDate()};
};
const r2=(value:number)=>Math.round(value*100)/100;
/** Bóng đổ phẳng: một bản sao của hình, lệch về phía dưới bên phải vì ánh sáng tới từ góc trên bên trái. Hình truyền vào không tô màu, lấy màu bóng của nhóm. */
const Shade=({x=1.6,y=2.6,o=.2,children}:{x?:number;y?:number;o?:number;children:ReactNode})=><g className="dk-cast" transform={`translate(${x} ${y})`} opacity={o}>{children}</g>;

/** Sổ kế hoạch gáy lò xo mở hai trang: trang trái là lịch tháng có đánh dấu hôm nay, trang phải là tờ ngày (dải đỏ ghi thứ, số ngày, ba việc); mép phải có ba nhãn phân trang. */
const Planner=({day,date}:{day:string;date:DeskDate|null})=>{
  const turn='translate(20 16) rotate(-4 58 40)',first=date?.first??0;
  const cell=(n:number)=>({x:r2(5+(first+n)%7*6.6),y:r2(19.6+Math.floor((first+n)/7)*5.6)});
  const now=date?cell(date.day-1):null;
  return <g>
    <Shade x={2} y={3.2}><g transform={turn}><rect x="-2.5" y="-2.5" width="121" height="85" rx="5"/></g></Shade>
    <g transform={turn}>
      <rect x="-2.5" y="-2.5" width="121" height="85" rx="5" fill="#4656cf"/>
      {['#ff8a5b','#ffcf3f','#3fd9a4'].map((c,n)=><rect key={c} x="112" y={13+n*12} width="10" height="8.4" rx="2" fill={c}/>)}
      <rect y="1.4" width="56" height="80" rx="2" fill="#d5d9e4"/><rect x="60" y="1.4" width="56" height="80" rx="2" fill="#d5d9e4"/>
      <rect width="56" height="80" rx="2" fill="#fff"/><rect x="60" width="56" height="80" rx="2" fill="#fff"/>
      <rect x="50.5" width="5.5" height="80" fill="#eef0f6"/><rect x="60" width="5.5" height="80" fill="#eef0f6"/>
      {date&&<text x="5" y="11.4" className="dk-cal">Tháng {date.month}</text>}
      {WEEK_SHORT.map((name,n)=><rect key={name} x={r2(5+n*6.6)} y="14.4" width="4.6" height="1.5" rx=".75" fill={n===6?'#e2533f':'#aab1c0'}/>)}
      {Array.from({length:date?.days??30},(_,n)=>{const {x,y}=cell(n),past=!!date&&n+1<date.day,sunday=(first+n)%7===6;
        return <rect key={n} x={x} y={y} width="4.6" height="3.5" rx="1" fill={sunday?(past?'#f8dcd8':'#f1b3ab'):past?'#e4e7ef':'#c3c9d6'}/>;})}
      {now&&<><rect x={r2(now.x-1.1)} y={r2(now.y-1.1)} width="6.8" height="5.7" rx="1.8" fill="#e2533f"/><circle cx={r2(now.x+2.3)} cy={r2(now.y+1.75)} r="1" fill="#fff"/></>}
      {[60,66.5,73].map((y,n)=><path key={y} d={`M5 ${y} H${n===2?34:47}`} stroke="#d6dbe7" strokeWidth="1.5" strokeLinecap="round"/>)}
      <path d="M62 0 H114 a2 2 0 0 1 2 2 V13 H60 V2 a2 2 0 0 1 2 -2 Z" fill="#e2533f"/>
      {date&&<text x="88" y="9.3" className="dk-wd">{WEEKDAYS[date.weekday]}</text>}
      <text x="88" y="37.4" className="dk-day">{day}</text>
      {[49,59.5,70].map((y,n)=><g key={y}>
        <rect x="68" y={y-2.9} width="5.8" height="5.8" rx="1.4" fill={n===0?'#3c55f5':'#fff'} stroke={n===0?'#3c55f5':'#6b7385'} strokeWidth="1.1"/>
        {n===0&&<path d={`M69.3 ${y} l1.4 1.5 l2.4 -3`} fill="none" stroke="#fff" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round"/>}
        <path d={`M78 ${y} H${n===1?98:108}`} stroke="#d6dbe7" strokeWidth="1.6" strokeLinecap="round"/></g>)}
      {Array.from({length:9},(_,n)=>{const y=r2(5+n*8.75);return <g key={n}>
        <rect x="51.6" y={r2(y-1.6)} width="2.8" height="3.2" rx="1.2" fill="#bfc5d2"/><rect x="61.6" y={r2(y-1.6)} width="2.8" height="3.2" rx="1.2" fill="#bfc5d2"/>
        <rect x="52.8" y={r2(y-1.4)} width="10.4" height="2.8" rx="1.4" fill="none" stroke="#7b8394" strokeWidth="1.4"/></g>;})}
    </g>
  </g>;
};
/** Thẻ ôn từ vựng xâu chung một khoen ở góc nên xoè quanh khoen; thẻ trên cùng có dòng kẻ, ghi từ mới và nghĩa. */
const Cards=()=>{
  const card=<rect width="58" height="36" rx="3"/>;
  return <g transform="translate(209.56 239.03) scale(.94)">
    <Shade><g transform="rotate(16 5 5)">{card}</g><g transform="rotate(8 5 5)">{card}</g>{card}</Shade>
    <g transform="rotate(16 5 5)"><rect width="58" height="36" rx="3" fill="#ffd66b"/></g>
    <g transform="rotate(8 5 5)"><rect width="58" height="36" rx="3" fill="#ffad5c"/></g>
    <rect width="58" height="36" rx="3" fill="#fffdf6"/><path d="M2 10 H56" stroke="#ef9a9a" strokeWidth=".8"/>
    {[17,23.5,30].map(y=><path key={y} d={`M2 ${y} H56`} stroke="#c9dcf3" strokeWidth=".6"/>)}
    <text x="31" y="21.6" className="dk-word">Hello</text><text x="31" y="28.8" className="dk-mean">xin chào</text>
    <circle cx="5" cy="5" r="1.8" className="dk-wood"/>
    <circle cx="5" cy="5" r="4.6" fill="none" stroke="#a9b0be" strokeWidth="1.7"/><path d="M.9 3.4 A4.6 4.6 0 0 1 6.6 .7" fill="none" stroke="#f1f3f7" strokeWidth="1.1" strokeLinecap="round"/>
  </g>;
};
/** Điện thoại đặt ngửa đang mở một cuộc trò chuyện: tên và ảnh đại diện ở đầu màn hình, tin nhận nền trắng, ảnh và tin gửi nền xanh, thả tim, bạn đang gõ, ô nhập. */
const Phone=()=><g transform="translate(183.15 14.25) scale(1.1)">
  <Shade><rect width="36" height="72" rx="8.4"/></Shade>
  <rect x="-.9" y="15" width="2" height="6" rx=".8" fill="#3a4050"/><rect x="-.9" y="24" width="2" height="10" rx=".8" fill="#3a4050"/><rect x="34.9" y="20" width="2" height="12" rx=".8" fill="#3a4050"/>
  <rect width="36" height="72" rx="8.4" fill="#20242e"/><rect x="2.6" y="2.6" width="30.8" height="66.8" rx="6.2" fill="#e9effa"/>
  <path d="M8.8 2.6 H27.2 a6.2 6.2 0 0 1 6.2 6.2 V19.2 H2.6 V8.8 a6.2 6.2 0 0 1 6.2 -6.2 Z" fill="#fff"/>
  <rect x="13" y="4.6" width="10" height="3.2" rx="1.6" fill="#20242e"/>
  <circle cx="8.6" cy="14.2" r="3.1" fill="#7c6bff"/><circle cx="8.6" cy="13.3" r="1.1" fill="#fff"/><path d="M6.5 16.5 a2.1 2 0 0 1 4.2 0 Z" fill="#fff"/><circle cx="11" cy="16.4" r="1.1" fill="#34c48f" stroke="#fff" strokeWidth=".5"/>
  <rect x="13.6" y="11.8" width="11" height="2.2" rx="1.1" fill="#2b3142"/><rect x="13.6" y="15.2" width="6.4" height="1.5" rx=".75" fill="#9aa5ba"/>
  <rect x="5.2" y="21.8" width="16.6" height="6.8" rx="3.4" fill="#fff"/><rect x="7.8" y="24.5" width="10.6" height="1.4" rx=".7" fill="#9aa5ba"/>
  <rect x="13.4" y="30.6" width="17.4" height="13" rx="3.4" fill="#bfe1ff"/><circle cx="26.2" cy="34.4" r="2" fill="#ffd66b"/>
  <path d="M13.4 40.4 L18.4 35.8 L22.2 39.6 L25 37.2 L30.8 41.4 a3.4 3.4 0 0 1 -3.4 2.2 H16.8 a3.4 3.4 0 0 1 -3.4 -3.2 Z" fill="#4fb287"/>
  <circle cx="14" cy="43.4" r="2.5" fill="#fff"/><path d="M14 44.9 c-1.8 -1.2 -2.2 -2.6 -1.1 -3 c.5 -.2 .9 0 1.1 .5 c.2 -.5 .6 -.7 1.1 -.5 c1.1 .4 .7 1.8 -1.1 3 Z" fill="#ff4d6d"/>
  <rect x="11.4" y="46.4" width="19.4" height="6.8" rx="3.4" fill="#3c7cf0"/><rect x="14.2" y="49.1" width="13" height="1.4" rx=".7" fill="#dbe8ff"/>
  <rect x="5.2" y="55" width="10.6" height="5.6" rx="2.8" fill="#fff"/>{[8.2,10.5,12.8].map(x=><circle key={x} cx={x} cy="57.8" r=".85" fill="#9aa5ba"/>)}
  <rect x="5" y="62.4" width="20.8" height="4.6" rx="2.3" fill="#fff"/><circle cx="29.2" cy="64.7" r="2.5" fill="#3c7cf0"/><path d="M28.3 65.8 L30.5 64.7 L28.3 63.6 Z" fill="#fff"/>
</g>;
const FLAP='M2 22 a8 8 0 0 1 8 -8 H68 a8 8 0 0 1 8 8 V33 Q39 42 2 33 Z';
const COINS=[[93,25,9.5],[103,42,9],[89,51,8]] as const;
/** Ba tờ tiền: [x, y, góc xoay, màu giấy, màu nét in, x của ô mệnh giá]. */
const NOTES=[[8,7.4,-4,'#cfe0fb','#7fa3e0',11.4],[21,8,2.5,'#f9cfe0','#e08fb3',23.6],[29,9,-1.5,'#c9ecdc','#7cc4a6',33]] as const;
/** Ví có nắp gập cài nút bấm, mép khâu chỉ; ba tờ tiền ló ra ở miệng ví và ba đồng xu bên cạnh. */
const Wallet=()=><g transform="translate(16 134)">
  <Shade><rect x="2" y="14" width="74" height="48" rx="8"/>{COINS.map(([x,y,r])=><circle key={x} cx={x} cy={y} r={r}/>)}</Shade>
  <Shade x={.8} y={1.3} o={.14}>{NOTES.map(([x,y,turn])=><g key={x} transform={`rotate(${turn} ${x+22} ${y+10})`}><rect x={x} y={y} width="44" height="20" rx="1.6"/></g>)}</Shade>
  {NOTES.map(([x,y,turn,fill,line,mark])=><g key={x} transform={`rotate(${turn} ${x+22} ${y+10})`}><rect x={x} y={y} width="44" height="20" rx="1.6" fill={fill}/><rect x={r2(x+1.5)} y={r2(y+1.5)} width="41" height="17" rx="1" fill="none" stroke={line} strokeWidth=".7"/>
    <rect x={mark} y={r2(y+3.1)} width={x===21?4.4:7} height="1.7" rx=".85" fill={line}/>{x===29&&<circle cx="66.6" cy={r2(y+4.3)} r="1.5" fill="none" stroke={line} strokeWidth=".7"/>}</g>)}
  <rect x="2" y="14" width="74" height="48" rx="8" fill="#1b9690"/>
  <rect x="5.4" y="17.4" width="67.2" height="41.2" rx="5.2" fill="none" stroke="#9be6de" strokeWidth=".9" strokeDasharray="2.4 1.8"/>
  <path d={FLAP} fill="#27b6ae"/><path d="M2 33 Q39 42 76 33" fill="none" stroke="#147c76" strokeWidth="1.3"/>
  <circle cx="39" cy="34.6" r="4.4" fill="#f4f6f9"/><circle cx="39" cy="34.6" r="2" fill="#bfc6d3"/>
  {COINS.map(([x,y,r])=><g key={x}><circle cx={x} cy={y} r={r} fill="#f2bb3e"/><circle cx={x} cy={y} r={r-2.3} fill="none" stroke="#c98d1c" strokeWidth="1.1"/><text x={x} y={r2(y+r*.36)} fontSize={r2(r*1.05)} className="dk-coin">đ</text></g>)}
</g>;
const LIDS=['#ff8a5b','#ffcf3f','#8a7bff','#3fd9a4','#6fa8ff','#ff6f9c','#9aa3b8'];
/** Hộp chia thuốc theo tuần, nắp ghi T2 đến CN: ngăn của hôm nay bật nắp, thấy thuốc bên trong. */
const PillBox=({today}:{today?:number})=>{
  const open=today??-1;
  return <g transform="translate(150 140)">
    <Shade><rect width="114" height="39.6" rx="6.5"/>{open>=0&&<rect x={r2(4+open*15.3)} y="-9" width="13.6" height="12" rx="2.6"/>}</Shade>
    <rect y="1.6" width="114" height="38" rx="6.5" fill="#c9cfdb"/><rect width="114" height="38" rx="6.5" fill="#eef1f7"/>
    {LIDS.map((c,n)=>{const x=r2(4+n*15.3);return n===open?<g key={c}>
        <rect x={x} y="4" width="13.6" height="30" rx="3" fill="#fff" stroke="#d3d9e4" strokeWidth=".8"/>
        <circle cx={r2(x+4.9)} cy="15.2" r="2.9" fill="#fff" stroke="#b9c1cf" strokeWidth=".8"/><path d={`M${r2(x+3)} 15.2 H${r2(x+6.8)}`} stroke="#b9c1cf" strokeWidth=".7"/>
        <circle cx={r2(x+9.5)} cy="20.2" r="2.2" fill="#ffcf3f"/>
        <g transform={`rotate(-32 ${r2(x+6.8)} 27.8)`}><rect x={r2(x+2.4)} y="25.9" width="8.8" height="3.8" rx="1.9" fill="#f1ece2"/><path d={`M${r2(x+4.3)} 25.9 H${r2(x+6.8)} V29.7 H${r2(x+4.3)} a1.9 1.9 0 0 1 0 -3.8 Z`} fill="#e2533f"/></g>
        <rect x={x} y="-9" width="13.6" height="12" rx="2.6" fill={c}/><rect x={r2(x+1.8)} y="-7.2" width="10" height="8.4" rx="1.4" fill="#fff" opacity=".35"/><rect x={r2(x+1.2)} y="2.3" width="11.2" height="2.1" rx="1" fill="#b9c0cf"/>
      </g>:<g key={c}>
        <rect x={x} y="4" width="13.6" height="30" rx="3" fill={c}/><rect x={r2(x+1.5)} y="5.8" width="2.2" height="26.4" rx="1.1" fill="#fff" opacity=".4"/>
        <rect x={r2(x+4.1)} y="30.8" width="5.4" height="2.2" rx="1.1" fill="#20242e" opacity=".22"/>
        <text x={r2(x+7.2)} y="13.6" className="dk-pill">{WEEK_SHORT[n]}</text></g>;})}
  </g>;
};
const GRAINS=[[9,10,20],[14,14,-30],[19,9,60],[24,13,10],[29,9,-50],[34,13,35],[39,10,-15],[44,14,70],[11,19,40],[17,22,-20],[22,18,80],[27,22,5],[32,18,-60],[37,22,30],[42,19,-35],[47,23,15],[10,27,-70],[15,29,25],[21,27,-5],[26,30,55],[31,27,-25],[36,30,65],[41,27,0],[46,29,-45]];
/** Bản Google Play: hộp cơm ba ngăn (cơm, rau và trứng ốp, thịt kho) thay cho hộp chia thuốc. */
const LunchBox=()=><g transform="translate(150 140)">
  <Shade><rect width="114" height="39.6" rx="8"/></Shade>
  <rect y="1.6" width="114" height="38" rx="8" fill="#c9cfdb"/><rect width="114" height="38" rx="8" fill="#eef1f7"/>
  <rect x="4" y="4" width="50" height="30" rx="5.5" fill="#fffdf6"/>
  {GRAINS.map(([x,y,r])=><ellipse key={`${x}-${y}`} cx={x+1} cy={y+1} rx="2" ry="1.05" fill="#e6dcc3" transform={`rotate(${r} ${x+1} ${y+1})`}/>)}
  {[[18,16],[33,25],[40,14]].map(([x,y])=><rect key={x} x={x} y={y} width="3" height="1.5" rx=".7" fill="#5fb46c"/>)}
  <rect x="57" y="4" width="26" height="14" rx="4" fill="#e3f3df"/>
  {([[63,10.4,-30,'#4a9d57'],[69,8.6,20,'#5fb46c'],[75,11.2,-10,'#4a9d57'],[66,14,40,'#78c67f'],[76,14.6,-40,'#5fb46c']] as const).map(([x,y,r,c])=><ellipse key={`${x}-${y}`} cx={x} cy={y} rx="4.2" ry="2.1" fill={c} transform={`rotate(${r} ${x} ${y})`}/>)}
  <rect x="57" y="20" width="26" height="14" rx="4" fill="#fff6da"/>
  <path d="M63 23.8 c3 -2.6 9 -2.2 12 .2 c2.6 2.2 1.6 6 -1.6 6.8 c-3.6 1 -8.6 .9 -10.8 -1 c-1.8 -1.6 -1.4 -4.2 .4 -6 Z" fill="#fff"/><circle cx="69.6" cy="27" r="3.2" fill="#f2bb3e"/>
  <rect x="86" y="4" width="24" height="30" rx="5" fill="#f6e9da"/>
  {[[88,7],[98.6,8],[88.6,19.4],[99,20.4]].map(([x,y])=><g key={`${x}-${y}`}><rect x={x} y={y} width="9.4" height="9.6" rx="2.3" fill="#8f4f2e"/><rect x={x} y={y} width="9.4" height="3" rx="1.5" fill="#ecd0ad"/></g>)}
</g>;
/** Cuốn sổ bìa cứng có gáy, nhãn tên, dây chun và dải ruy băng; bút bi bấm đặt bên cạnh. */
const Notebook=()=>{
  const turn='translate(266 15) rotate(5 36 38)',pen='translate(348 18) rotate(4 3.4 34)';
  return <g>
    <Shade x={2} y={3.2}><g transform={turn}><rect width="72" height="76" rx="5"/></g></Shade>
    <g transform={turn}>
      <path d="M29 74 h4.4 v8.4 l-2.2 -2.4 l-2.2 2.4 Z" fill="#ff7ac6"/>
      <rect width="72" height="76" rx="5" fill="#a96df0"/><path d="M5 0 H9.4 V76 H5 A5 5 0 0 1 0 71 V5 A5 5 0 0 1 5 0 Z" fill="#9255e0"/>
      <rect x="17" y="12" width="36" height="19" rx="2.4" fill="#fff"/><path d="M21.5 18.8 H45 M21.5 24.6 H37" stroke="#c9b6ef" strokeWidth="1.8" strokeLinecap="round"/>
      <rect x="59.6" width="4.6" height="76" fill="#7e44c9"/>
    </g>
    <Shade x={1.2} y={2}><g transform={pen}><rect width="6.8" height="61" rx="3.4"/></g></Shade>
    <g transform={pen}>
      <rect x="2" y="-3.6" width="2.8" height="5.4" rx="1.2" fill="#b9c0cf"/>
      <rect width="6.8" height="47" rx="3.4" fill="#3c55f5"/><rect x="1.2" y="5" width="1.3" height="38" rx=".65" fill="#8193ff"/>
      <path d="M2.4 1.6 H4.6 V20 a1.1 1.1 0 0 1 -2.2 0 Z" fill="#d5dae4"/>
      <rect x=".25" y="45.6" width="6.3" height="12.4" rx="1.5" fill="#20242e"/>
      <path d="M.9 58 H5.9 L4.4 65.2 H2.4 Z" fill="#b9c0cf"/><path d="M2.4 65.2 H4.4 L3.4 68 Z" fill="#20242e"/>
    </g>
  </g>;
};
const BLADE='M-3 13.5 H3 V17 L1.4 18.4 V19.4 L2.6 20.6 V21.4 L0.9 23 V24 L2.2 25.4 V26.2 L1.3 27.2 V28.2 L3 30 V32 L2.2 34.6 L0.4 38 H-1.4 L-3 35.5 Z';
const HOUSE='M0 -5 L11.5 5.5 V20 a2.5 2.5 0 0 1 -2.5 2.5 H-9 a2.5 2.5 0 0 1 -2.5 -2.5 V5.5 Z';
/** Chùm chìa khoá: chìa cửa màu thép và chìa nhỏ màu đồng (có răng và rãnh) xâu qua khoen tròn, kèm móc khoá hình ngôi nhà. */
const Keys=()=>{
  const steelAt='translate(15.6 23.7) rotate(24)',brassAt='translate(24.6 25.7) rotate(-14) scale(.9)',houseAt='translate(41.5 15.5) rotate(-38)';
  const steel=<><path d="M-5 -4.5 H5 a3.5 3.5 0 0 1 3.5 3.5 V7 c0 2.6 -2.2 4.2 -4.6 5 l-.4 1.5 h-7 l-.4 -1.5 c-2.4 -.8 -4.6 -2.4 -4.6 -5 V-1 a3.5 3.5 0 0 1 3.5 -3.5 Z"/><path d={BLADE}/></>;
  const brass=<><path d="M0 -3 a7.4 7.4 0 0 1 4.2 13.5 l-.7 2.2 h-7 l-.7 -2.2 A7.4 7.4 0 0 1 0 -3 Z"/><g transform="translate(0 -.8)"><path d={BLADE}/></g></>;
  return <g transform="translate(23.45 228.7) scale(.95)">
    <Shade x={1.2} y={2}><g transform={houseAt}><path d={HOUSE}/></g><g transform={brassAt}>{brass}</g><g transform={steelAt}>{steel}</g><circle cx="22" cy="16" r="10" fill="none" strokeWidth="2.4"/></Shade>
    <g transform={houseAt}><path d={HOUSE} fill="#ff8a5b"/><path d="M0 -5 L11.5 5.5 V8.4 L0 -2 L-11.5 8.4 V5.5 Z" fill="#e9653c"/>
      <rect x="-3.4" y="11" width="6.8" height="11.5" rx="1.2" fill="#fff4ea"/><rect x="4.6" y="10.6" width="4.4" height="4.4" rx=".8" fill="#fff4ea"/><circle r="1.8" className="dk-hole"/></g>
    <path d="M31.6 13.4 L41.5 15.5" stroke="#9aa3b5" strokeWidth="1.6" strokeLinecap="round"/>
    <g transform={brassAt}><g fill="#e3b64d">{brass}</g><circle r="2.2" className="dk-hole"/><path d="M-1 15 V35" stroke="#b98a22" strokeWidth="1"/></g>
    <g transform={steelAt}><g fill="#c5cbd6">{steel}</g><rect x="-3.4" y="-2.2" width="6.8" height="3.6" rx="1.8" className="dk-hole"/><path d="M-1 15 V36" stroke="#8f97a8" strokeWidth="1"/></g>
    <circle cx="22" cy="16" r="10" fill="none" stroke="#9aa3b5" strokeWidth="2.4"/>
  </g>;
};
/** Vé gửi xe (đầu vé xanh ghi "Vé gửi xe", cuống vé có lỗ bấm, số thứ tự, mộc đỏ đã đóng) và chìa khoá xe máy đầu nhựa đen.
 *  Vé nằm thấp, sát nhãn "Đi lại" như các món khác; chìa khoá đứng cạnh, đầu chìa ngang mép trên của vé. */
const Ticket=()=>{
  const turn='translate(0 13) rotate(-7 27 17)',keyAt='translate(66 10) rotate(16 8 9)';
  const head=<path d="M4 0 H16 a4 4 0 0 1 4 4 V11 c0 5 -4.5 8 -10 8 s-10 -3 -10 -8 V4 a4 4 0 0 1 4 -4 Z"/>,blade=<path d="M7.6 17 H12.4 V40 L10 44 L7.6 41 Z"/>;
  return <g transform="translate(100 232)">
    <Shade x={1.2} y={2}><g transform={turn}><rect width="54" height="34" rx="3"/></g><g transform={keyAt}>{blade}{head}</g></Shade>
    <g transform={turn}>
      <rect width="54" height="34" rx="3" fill="#eaf4ff"/><path d="M3 0 H51 a3 3 0 0 1 3 3 V10 H0 V3 a3 3 0 0 1 3 -3 Z" fill="#3a6fc4"/>
      <text x="31" y="7.4" className="dk-tk">Vé gửi xe</text><path d="M10 10 V34" stroke="#9db9e0" strokeWidth=".8" strokeDasharray="1.6 1.4"/><circle cx="5" cy="22" r="1.8" className="dk-wood"/>
      <text x="26.6" y="26.4" className="dk-tk-no">0371</text>
      <g opacity=".85"><circle cx="47.4" cy="24.6" r="4.8" fill="none" stroke="#d8453a" strokeWidth="1"/><circle cx="47.4" cy="24.6" r="3.3" fill="none" stroke="#d8453a" strokeWidth=".5"/><path d="M45.5 24.8 l1.5 1.5 l2.7 -3.1" fill="none" stroke="#d8453a" strokeWidth=".9" strokeLinecap="round" strokeLinejoin="round"/></g>
    </g>
    <g transform={keyAt}>
      <g fill="#c9cfda">{blade}</g><path d="M8.7 18 V40.6" stroke="#eef1f6" strokeWidth=".9"/><path d="M10 20 V39" stroke="#8c94a5" strokeWidth=".7"/>
      <g fill="#23272f">{head}</g><path d="M5 1.6 H15" stroke="#4a505d" strokeWidth=".9" strokeLinecap="round"/>
      <circle cx="10" cy="4.6" r="1.7" className="dk-wood"/><circle cx="10" cy="11.4" r="3.4" fill="#343a46"/><circle cx="10" cy="11.4" r="2" fill="none" stroke="#5a6070" strokeWidth=".7"/>
    </g>
  </g>;
};
const HANDLE='M8 6 C3.5 6 0 9.4 0 13.5 C0 17.6 3.5 21 8 21 H27 C30 21 31 19.4 33 18.6 C35 17.8 37 18.6 39.6 19.2 V7.8 C37 8.4 35 9.2 33 8.4 C31 7.6 30 6 27 6 Z';
const TIP='M81 11.9 L86 10.7 H91 V16.3 H86 L81 15.1 Z';
const SCREWS=[[50,36,25],[66,39,-20]] as const;
/** Tua vít dẹt cán đỏ có rãnh chống trượt, thân thép; hai con vít nhìn từ trên và một con nằm nghiêng thấy ren, gom dưới thân tua vít cho gọn. */
const Tools=()=>{
  const turn='translate(0 8) rotate(-14 46 16)',lyingAt='translate(84 28) rotate(58)';
  const lying=<path d="M-4.2 0 H4.2 L3.4 2.4 H1.8 V11 L0 14.4 L-1.8 11 V2.4 H-3.4 Z"/>;
  return <g transform="translate(278 246)">
    <Shade x={1.4} y={2.4}><g transform={turn}><path d={HANDLE}/><rect x="39.6" y="10.4" width="4.4" height="6.2" rx="1"/><rect x="43.6" y="11.9" width="38" height="3.2" rx="1"/><path d={TIP}/></g>{SCREWS.map(([x,y])=><circle key={x} cx={x} cy={y} r="4.6"/>)}<g transform={lyingAt}>{lying}</g></Shade>
    <g transform={turn}><rect x="43.6" y="11.9" width="38" height="3.2" rx="1" fill="#c5cbd6"/><path d={TIP} fill="#8f97a8"/><rect x="39.6" y="10.4" width="4.4" height="6.2" rx="1" fill="#aeb5c2"/>
      <path d={HANDLE} fill="#e2513d"/><rect x="8" y="8.2" width="19" height="1.6" rx=".8" fill="#f58a72"/><rect x="8" y="12.7" width="20" height="1.6" rx=".8" fill="#bb3a27"/><rect x="8" y="17" width="19" height="1.6" rx=".8" fill="#bb3a27"/></g>
    {SCREWS.map(([x,y,r])=><g key={x} transform={`rotate(${r} ${x} ${y})`}><circle cx={x} cy={y} r="4.6" fill="#c5cbd6"/><circle cx={x} cy={y} r="3.2" fill="none" stroke="#9aa3b5" strokeWidth=".8"/><rect x={x-3.4} y={y-.75} width="6.8" height="1.5" rx=".5" fill="#5d6577"/></g>)}
    <g transform={lyingAt}><g fill="#c5cbd6">{lying}</g>{[4.4,6.2,8,9.8].map(y=><path key={y} d={`M-1.8 ${y} L1.8 ${r2(y-1.1)}`} stroke="#8f97a8" strokeWidth=".7"/>)}</g>
  </g>;
};
/** Góc Tâm trạng: tách cà phê sữa trên đĩa lót, nhìn từ trên, quai ở bên phải, mặt cà phê có hình trái tim; một chỗ dừng lại
 *  gọi tên cảm xúc hay nghỉ một nhịp. Tách to ngang các món khác, nằm cuối hàng giữa (chỗ cũ của cuốn sổ), nhãn ngang hàng nhãn Tiền. */
const Coffee=()=><g transform="translate(290.1 133.6) scale(1.2)">
  <Shade><circle cx="27" cy="27" r="26.6"/></Shade>
  <circle cx="27" cy="27" r="26.6" fill="#f4f6fb"/><circle cx="27" cy="27" r="21.6" fill="none" stroke="#e0e4ee" strokeWidth="1.4"/>
  <Shade x={1} y={1.7} o={.12}><circle cx="27" cy="27" r="18.8"/><rect x="43" y="24.4" width="13.6" height="5.2" rx="2.4"/></Shade>
  <rect x="43" y="24.4" width="13.6" height="5.2" rx="2.4" fill="#fff"/><circle cx="27" cy="27" r="18.8" fill="#fff"/><circle cx="27" cy="27" r="16.6" fill="#e6e9f1"/>
  <circle cx="27" cy="27" r="15" fill="#7a4b2a"/><circle cx="27" cy="27" r="13.7" fill="none" stroke="#9b6b43" strokeWidth="1.3"/>
  <path d="M27 34.8 C19.4 29.9 18 23.8 22.3 22 C24.6 21.1 26.2 22.4 27 24.2 C27.8 22.4 29.4 21.1 31.7 22 C36 23.8 34.6 29.9 27 34.8 Z" fill="#e8d3b5"/><path d="M27 34.4 V37.4" stroke="#e8d3b5" strokeWidth="1.2" strokeLinecap="round"/>
</g>;

function art(key:string,day:string,play:boolean,date:DeskDate|null):ReactNode {
  switch(key){
    case 'day':return <Planner day={day} date={date}/>;
    case 'growth':return <Cards/>;
    case 'connect':return <Phone/>;
    case 'mood':return <Coffee/>;
    case 'money':return <Wallet/>;
    case 'care':return play?<LunchBox/>:<PillBox today={date?.weekday}/>;
    case 'notes':return <Notebook/>;
    case 'home':return <Keys/>;
    case 'travel':return <Ticket/>;
    case 'fixes':return <Tools/>;
    default:return null;
  }
}

/** Mặt bàn của Xem nhanh. Góc ẩn được cất khỏi bàn và các món phía sau lần lượt dồn lên lấp chỗ trống (deskLayout);
 *  thứ tự nút theo cách bạn ghim và sắp xếp (như lưới Các góc sống bên dưới). */
/** Một nút trong vòng thao tác quanh đồ vật; main là nút mở ứng dụng chính (nền vàng). */
export type DeskRingButton={key:string;label:string;icon:ReactNode;main?:boolean;popup?:boolean;onClick:()=>void};
export function QuickDesk({areas,day,today,ready,play,open=null,ring,onOpen}:{areas:readonly DeskArea[];day:string;today?:string;ready:boolean;play:boolean;open?:string|null;ring?:{label:string;buttons:readonly DeskRingButton[]};onOpen:(key:string)=>void}) {
  const shown=areas.filter(area=>SPOTS[area.key]),glow='qv-desk-glow-'+useId().replace(/:/g,''),halo=glow+'-halo',date=deskDate(today);
  // Bề ngang thật của mặt bàn để xếp nút thao tác bằng px (nút và nhãn giữ cỡ chữ cố định dù mặt bàn co giãn).
  const stage=useRef<HTMLDivElement>(null),[stageW,setStageW]=useState(0);
  // Chỗ của từng món: đủ mười món thì như cũ; có góc ẩn thì các món còn lại dồn lên theo thứ tự đọc của bàn.
  const place=deskLayout(shown.map(area=>area.key),SPOTS,stageW||378),lit=open?place[open]:undefined;
  useEffect(()=>{const node=stage.current;if(!node||typeof ResizeObserver!=='function')return;const watch=new ResizeObserver(entries=>{const width=entries[0]?.contentRect.width;if(width)setStageW(Math.round(width));});watch.observe(node);return()=>watch.disconnect();},[]);
  const buttons=lit&&ring&&stageW>0?ring.buttons:[],slots=lit&&buttons.length?ringLayout(stageW,lit.hit,buttons.map(button=>button.label)):[];
  return <section className="qv-desk" aria-labelledby="qv-desk-title">
    <h3 id="qv-desk-title" className="qv-desk-title">Các góc sống</h3>
    <div className="qv-desk-stage" ref={stage}>
      <svg className="qv-desk-art" viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`} aria-hidden="true" focusable="false">
        <defs><radialGradient id={halo}><stop offset=".35" stopColor="#ffd65a" stopOpacity=".62"/><stop offset=".72" stopColor="#ffd65a" stopOpacity=".26"/><stop offset="1" stopColor="#ffd65a" stopOpacity="0"/></radialGradient></defs>
        <rect x={VB.x} y={VB.y} width={VB.w} height={VB.h} className="dk-wood"/>
        {Array.from({length:5},(_,n)=>{const y=VB.y+30+n*60;return <path key={n} d={`M0 ${y} C 90 ${y+(n%2?10:-8)}, 220 ${y+(n%2?-10:9)}, 382 ${y+4}`} className="dk-grain"/>;})}
        {shown.filter(area=>area.hot).map(area=>{const [x,y,w,h]=place[area.key]!.hit;return <ellipse key={area.key} className="dk-halo" cx={x+w/2} cy={y+(h-22)/2} rx={w/2+9} ry={(h-22)/2+10} fill={`url(#${halo})`}/>;})}
        {shown.map(area=>{const {dx,dy}=place[area.key]!;return <g key={area.key} className="dk-obj" transform={dx||dy?`translate(${r2(dx)} ${r2(dy)})`:undefined}>{art(area.key,day,play,date)}</g>;})}
      </svg>
      {shown.map(area=>{
        const {name}=SPOTS[area.key]!,{hit:[x,y,w,h],tag:[tx,ty]}=place[area.key]!;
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
      {!shown.length&&<p className="qv-desk-empty"><strong>Bàn đang trống</strong><span>Chạm Tuỳ chỉnh ở Tổng quan hôm nay bên dưới để bày lại đồ.</span></p>}
    </div>
  </section>;
}

/** Mép răng cưa ở cuối tờ phiếu (khung nhìn 100 x 4). */
const TEETH=Array.from({length:41},(_,index)=>`${index*2.5},${index%2?4:0}`).join(' ');
/**
 * Tờ phiếu (Mẫu 62.2.18) chui ra từ phía dưới mép bàn: đầu phiếu nằm khuất sau mép bàn nên phiếu sát mép bàn mà
 * không che đồ vật nào. Phiếu ghi tên góc, giờ in, đồ vật và tình hình của góc, các việc cần để ý như từng dòng hoá đơn,
 * dòng tóm tắt ở cuối và mép răng cưa; Cất phiếu để đóng.
 */
export function DeskSlip({title,printed,note,children,more,sum,onClose}:{title:string;printed:string;note:string;children:ReactNode;more:number;sum?:readonly [string,string];onClose:()=>void}) {
  return <>
    <div id="qv-peek" className="qv-slip" role="region" aria-labelledby="qv-peek-title" tabIndex={-1}>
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
