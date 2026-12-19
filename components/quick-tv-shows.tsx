'use client';
// Các kênh thông tin của tivi Xem nhanh. Mỗi kênh là một "chương trình" riêng: bảng giá như ở cây xăng hay tiệm vàng, lịch bóc cuối năm,
// thẻ trận đấu có cờ hai đội, danh sách việc Tết... Tivi trong app dùng các kênh có dữ liệu thật; mục Kênh tivi ở trang Quản trị nội dung
// dùng cùng các màn hình này để xem trước những kênh đang lưu, chưa lên tivi.
// Cảnh vẽ chỉ để nhìn (aria-hidden); chữ là HTML, nút có nhãn đầy đủ. Hình sáng chỉ nằm ở góc trên bên phải (cạnh nhãn vàng) hoặc sát mép phải,
// ngoài vùng chữ; bóng tối (nhà, sân cỏ) có thể nằm dưới chữ. Màn hình hẹp (điện thoại nhỏ) thì bỏ hình để chữ luôn rõ.
import {useId,type ReactNode} from 'react';
import {Moon,Sun} from 'lucide-react';

import type {TvFlag,TvInfo,TvShow,Txt} from '../lib/tv-shows';
export type {TvFlag,TvInfo,TvMotif,TvShow,Txt} from '../lib/tv-shows';

const useSvgId=()=>useId().replace(/:/g,'');
const plain=(text:Txt)=>typeof text==='string'?text:text.long;
/** Chữ thường, hoặc cặp bản đầy đủ và bản ngắn (bản ngắn chỉ hiện khi màn hình hẹp). */
function T({text}:{text:Txt}) {
  return typeof text==='string'?<>{text}</>:<><span className="qv-fit-long">{text.long}</span><span className="qv-fit-short">{text.short}</span></>;
}
/** Thang VN_AQI từ Tốt (dưới) tới Nguy hại (trên), màu theo Quyết định 1459/QĐ-TCMT. */
const AQI_COLORS=['#00e400','#ffff00','#ff7e00','#ff0000','#8f3f97','#7e0023'] as const;
const SKY:Record<string,readonly [string,string]>={air:['#3a3f4c','#6a5646'],sun:['#17508f','#2a6fb0'],cloud:['#2f3b4c','#56657a'],rain:['#262e39','#46505e'],night:['#0d1832','#1c2c52'],
  fuel:['#0c110f','#141c18'],sleep:['#070d26','#18234f'],year:['#160f38','#2f235c'],payday:['#0b2e22','#17573d'],pretet:['#5a0a12','#8a1a1e'],football:['#06111c','#0c2a22'],gold:['#0c1322','#17223a'],
  tree:['#0f1a3a','#283a6e'],heart:['#4a0f2a','#8a1f4a'],flower:['#3d1838','#6e2a5e'],balloon:['#0f2f4f','#1f5a7a'],moon:['#0d1633','#22305e'],book:['#123326','#1f4a38']};

function Flower({x,y,r=2.6,petal='#ff9fbd',heart='#d6336c'}:{x:number;y:number;r?:number;petal?:string;heart?:string}) {
  return <g>{[0,1,2,3,4].map(n=><circle key={n} cx={x+r*.9*Math.cos(n*Math.PI*2/5-Math.PI/2)} cy={y+r*.9*Math.sin(n*Math.PI*2/5-Math.PI/2)} r={r*.62} fill={petal}/>)}<circle cx={x} cy={y} r={r*.38} fill={heart}/></g>;
}
const star=(cx:number,cy:number,r:number)=>Array.from({length:10},(_,n)=>{const a=n*Math.PI/5-Math.PI/2,d=n%2?r*.45:r;return `${(cx+d*Math.cos(a)).toFixed(2)},${(cy+d*Math.sin(a)).toFixed(2)}`;}).join(' ');

function Art({show}:{show:TvShow}):ReactNode {
  switch(show.kind){
    case 'air':{const y=90-Math.min(6,Math.max(0,show.scale))*12.67;return <>
      <circle cx="128" cy="17" r="7" fill="#e8c48e" opacity=".55"/>
      <rect x="118" y="38" width="28" height="3" rx="1.5" fill="#d8c3a5" opacity=".18"/><rect x="124" y="48" width="22" height="3" rx="1.5" fill="#d8c3a5" opacity=".14"/>
      <g fill="#2c2c33">{[[0,82,12],[12,76,9],[21,84,14],[35,72,10],[45,80,13],[58,70,9],[67,78,15],[82,74,10],[92,82,12],[104,68,11],[115,76,10],[125,66,9],[134,74,12]].map(([x,top,w])=><rect key={x} x={x} y={top} width={w} height={104-top}/>)}</g>
      <g fill="#1d1d22">{[[0,92,16],[16,88,12],[28,94,18],[46,86,12],[58,92,16],[74,88,14],[88,94,12],[100,86,14],[114,90,12],[126,84,10],[136,90,10]].map(([x,top,w])=><rect key={x} x={x} y={top} width={w} height={104-top}/>)}</g>
      <g fill="#e6b45e" opacity=".8">{[[118,84],[122,88],[129,86],[134,92],[140,84],[127,96]].map(([x,top])=><rect key={`${x}-${top}`} x={x} y={top} width="1.8" height="2.2"/>)}</g>
      {AQI_COLORS.map((color,n)=><rect key={color} x="151" y={90-(n+1)*12.67} width="5" height="12.67" fill={color}/>)}
      <rect x="150.5" y="13.5" width="6" height="77" rx="2" fill="none" stroke="#111" strokeWidth=".8"/>
      <path d={`M144.5 ${(y-3.2).toFixed(2)} L150 ${y.toFixed(2)} L144.5 ${(y+3.2).toFixed(2)} Z`} fill="#fff"/>
    </>;}
    case 'laundry':{const wet=show.sky==='rain'||show.sky==='night';return <>
      {show.sky==='sun'&&<g><circle cx="142" cy="16" r="6.5" fill="#ffd86b"/><g stroke="#ffd86b" strokeWidth="1.4" strokeLinecap="round">{Array.from({length:8},(_,n)=>{const a=n*Math.PI/4;return <line key={n} x1={142+9*Math.cos(a)} y1={16+9*Math.sin(a)} x2={142+12*Math.cos(a)} y2={16+12*Math.sin(a)}/>;})}</g></g>}
      {show.sky==='cloud'&&<g><circle cx="148" cy="13" r="5.5" fill="#ffd86b" opacity=".7"/><path d="M128 22 a6 6 0 0 1 9 -6 a7 7 0 0 1 13 3 a4.5 4.5 0 0 1 0 9 h-21 a3.5 3.5 0 0 1 -1 -6 z" fill="#c7d0dc"/></g>}
      {show.sky==='rain'&&<g><path d="M126 20 a6 6 0 0 1 9 -6 a7 7 0 0 1 13 3 a4.5 4.5 0 0 1 0 9 h-21 a3.5 3.5 0 0 1 -1 -6 z" fill="#8e99a8"/>
        <g stroke="#b7c6dc" strokeWidth=".9" strokeLinecap="round" opacity=".7">{[[130,32],[136,38],[142,31],[148,37],[154,31],[133,46],[145,47],[156,44]].map(([x,top])=><line key={`${x}-${top}`} x1={x} y1={top} x2={x-2} y2={top+6}/>)}</g></g>}
      {show.sky==='night'&&<g><circle cx="142" cy="16" r="6.5" fill="#f6efcf"/><circle cx="145.5" cy="13.5" r="5.5" fill="#0f1b37"/>{[[128,10],[154,28],[150,8]].map(([x,top])=><circle key={x} cx={x} cy={top} r=".7" fill="#fff8dc"/>)}</g>}
      <path d="M124 31 Q141 36 160 31" fill="none" stroke="#e8eef6" strokeWidth=".9" opacity=".9"/>
      {!wet&&<g><path d="M128 34.5 h8 l3.5 4 l-2 2 l-1 -1 v9.5 h-9 v-9.5 l-1 1 l-2 -2 z" fill="#ffb36b"/><rect x="143" y="35.5" width="7.5" height="13" rx="1" fill="#e8f1ff"/><rect x="152.5" y="34.5" width="3.6" height="7" rx="1.4" fill="#7fe0c4"/>
        <g fill="#c9a26b">{[129.5,134.5,144,149,153.5].map(x=><rect key={x} x={x} y="32.4" width="1.3" height="3"/>)}</g></g>}
      <path d="M0 98 C40 93 100 96 160 90 V104 H0 Z" fill={show.sky==='night'?'#0f2a1c':'#1d5236'}/>
      {wet&&<g>{[[134,80,'#ffb36b'],[140,79,'#e8f1ff'],[146,80,'#7fe0c4'],[151,81,'#ffb36b']].map(([x,top,c])=><ellipse key={String(x)} cx={Number(x)} cy={Number(top)+3} rx="4" ry="3" fill={String(c)}/>)}</g>}
      <path d="M131 83 h24 l-2.5 11 h-19 z" fill="#b07a3c"/><path d="M133 87 h20 M134 90.5 h18" stroke="#8a5c2a" strokeWidth=".8"/>
    </>;}
    case 'fuel':return <rect x="3" y="3" width="154" height="98" rx="9" fill="none" stroke="#26312c" strokeWidth="1"/>;
    case 'sleep':return <>
      {[[114,7,.7],[150,8,.6],[157,30,.6],[148,44,.7],[156,62,.6],[143,70,.5],[134,6,.5]].map(([x,top,r],n)=><circle key={n} cx={x} cy={top} r={r} fill="#fff8dc"/>)}
      <circle cx="136" cy="18" r="8.5" fill="#f6efcf"/><circle cx="140" cy="14.5" r="7.5" fill="#0a1230"/>
      <path d="M0 104 V90 l8 -5 l8 5 V86 h10 v-6 l6 -4 l6 4 v12 h12 v-5 l9 -6 l9 6 v9 h10 v-8 h14 v-4 l7 -5 l7 5 v10 h10 v-12 l8 -5 l8 5 v10 h10 v-6 l7 -5 l7 5 V104 Z" fill="#0c1330"/>
      <g fill="#f2c46b" opacity=".75">{[[143,86],[148,86],[143,91]].map(([x,top])=><rect key={`${x}-${top}`} x={x} y={top} width="2" height="2.5"/>)}</g>
    </>;
    case 'year':return <>
      <rect x="124" y="19" width="30" height="37" rx=".8" fill="#fbf7ee"/><path d="M154 49 l-7 7 h7 z" fill="#e6dcc6"/>
      <rect x="123" y="13" width="32" height="6.5" rx="1.5" fill="#c62828"/><circle cx="130" cy="13" r="1.3" fill="#3a3a3a"/><circle cx="148" cy="13" r="1.3" fill="#3a3a3a"/>
      <text x="139" y="26.4" textAnchor="middle" fontSize="5.4" fontWeight="700" fill="#c62828">Tháng {show.month}</text>
      <text x="139" y="45.6" textAnchor="middle" fontSize="18" fontWeight="800" fill="#c62828">{show.day}</text>
      <text x="139" y="52.6" textAnchor="middle" fontSize="4.8" fontWeight="600" fill="#5b5b5b">{show.weekday}</text>
      {[[150,70,.8],[156,84,.7],[146,93,.6],[158,52,.6]].map(([x,top,r],n)=><circle key={n} cx={x} cy={top} r={r} fill="#ffe9a8"/>)}
    </>;
    case 'payday':return <>
      <rect x="129" y="24" width="20" height="10" rx="1" fill="#5fae7a" transform="rotate(-8 139 29)"/><rect x="133" y="23" width="20" height="10" rx="1" fill="#7aa7e0" transform="rotate(6 143 28)"/>
      <rect x="125" y="30" width="31" height="21" rx="1.5" fill="#f2e1bd"/><path d="M125 30 L140.5 42 L156 30 Z" fill="#e3cb9c"/><circle cx="140.5" cy="41" r="2" fill="#c62828"/>
      <g fill="#f2c14e" stroke="#a87a1f" strokeWidth=".6">{[0,1,2,3].map(n=><ellipse key={n} cx="146" cy={92-n*3.2} rx="7" ry="2.4"/>)}{[0,1].map(n=><ellipse key={n} cx="155" cy={92-n*3.2} rx="5" ry="2"/>)}</g>
    </>;
    case 'pretet':return <>
      <path d="M162 -2 C150 6 138 10 124 14 M146 6 C142 14 136 20 128 24" fill="none" stroke="#4a2a1a" strokeWidth="1.6" strokeLinecap="round"/>
      {[[126,14],[134,11],[142,9],[150,6],[130,23],[140,18],[156,13]].map(([x,top])=><Flower key={`${x}-${top}`} x={x} y={top}/>)}
      <g fill="#ffb3c7">{[[146,40,20],[152,56,-30],[141,70,40],[156,84,10]].map(([x,top,a])=><ellipse key={x} cx={x} cy={top} rx="1.4" ry=".9" transform={`rotate(${a} ${x} ${top})`}/>)}</g>
      <rect x="143" y="78" width="11" height="15" rx="1.2" fill="#d62b2b"/><path d="M143 83 h11" stroke="#f2c14e" strokeWidth="1.2"/><circle cx="148.5" cy="87.5" r="1.6" fill="#f2c14e"/>
    </>;
    case 'occasion':{const motif=show.motif;return <>
      {motif==='tree'&&<g><path d="M139 22 l-9 13 h18 z M139 29 l-11 14 h22 z M139 37 l-13 16 h26 z" fill="#2f7d4f"/><rect x="137" y="53" width="4" height="4" fill="#7a4a2a"/>
        <polygon points={star(139,21,3.4)} fill="#ffd86b"/>{[[135,34,'#ff6b6b'],[143,39,'#ffd86b'],[133,47,'#6bc1ff'],[146,49,'#ff6b6b'],[139,44,'#ffd86b']].map(([x,top,c])=><circle key={`${x}-${top}`} cx={Number(x)} cy={Number(top)} r="1.3" fill={String(c)}/>)}
        {[[152,62],[158,74],[148,86],[156,94]].map(([x,top])=><circle key={x} cx={x} cy={top} r=".8" fill="#fff"/>)}</g>}
      {motif==='heart'&&<g><path d="M140 50 c-16 -10 -14 -24 -6 -24 c3.5 0 5 2.5 6 4.5 c1 -2 2.5 -4.5 6 -4.5 c8 0 10 14 -6 24 z" fill="#ff6b8a"/>
        <path d="M152 66 c-5 -3 -4.5 -7.5 -2 -7.5 c1 0 1.6 .8 2 1.4 c.4 -.6 1 -1.4 2 -1.4 c2.5 0 3 4.5 -2 7.5 z" fill="#ffb3c7"/><path d="M128 22 c-3 -2 -2.7 -4.5 -1.2 -4.5 c.6 0 1 .5 1.2 .8 c.2 -.3 .6 -.8 1.2 -.8 c1.5 0 1.8 2.5 -1.2 4.5 z" fill="#ffb3c7"/></g>}
      {motif==='flower'&&<g><g fill="#3f9a5c">{[[129,33,-40],[151,33,40],[133,25,-15],[147,25,15]].map(([x,top,a])=><ellipse key={x} cx={x} cy={top} rx="4.5" ry="1.8" transform={`rotate(${a} ${x} ${top})`}/>)}</g>
        <g stroke="#2f7d4f" strokeWidth=".9">{[134,140,146].map(x=><line key={x} x1={x} y1="36" x2="140" y2="50"/>)}</g>
        {[[134,32,4.6,'#ff6b8a'],[141,27,5,'#ff9fbd'],[146.5,33,4.4,'#ff6b8a'],[140,36,3.8,'#ffd1dc']].map(([x,top,r,c])=><g key={String(x)}><circle cx={Number(x)} cy={Number(top)} r={Number(r)} fill={String(c)}/>
          <path d={`M${Number(x)-Number(r)*.45} ${Number(top)} a${Number(r)*.45} ${Number(r)*.45} 0 1 1 ${Number(r)*.45} ${Number(r)*.45} a${Number(r)*.25} ${Number(r)*.25} 0 1 1 -${Number(r)*.25} -${Number(r)*.3}`} fill="none" stroke="#c2185b" strokeWidth=".6" opacity=".7"/></g>)}
        <path d="M130 40 Q140 45 150 40 L141.5 58 h-3 Z" fill="#f3e3c3"/><path d="M135 42 L140 56" stroke="#e0cba2" strokeWidth=".7"/><path d="M136.5 49 l3.5 2 l3.5 -2 M140 51 l-2 3.5 M140 51 l2 3.5" fill="none" stroke="#ffd86b" strokeWidth="1.2" strokeLinecap="round"/></g>}
      {motif==='balloon'&&<g><path d="M132 30 Q136 44 141 56 M142 27 Q141 42 141 56 M151 34 Q146 46 141 56" fill="none" stroke="#e6eef5" strokeWidth=".6"/>
        <ellipse cx="132" cy="24" rx="5" ry="6.5" fill="#ff6b6b"/><ellipse cx="142" cy="20" rx="5.5" ry="7" fill="#ffd86b"/><ellipse cx="151" cy="27" rx="5" ry="6.5" fill="#4fd1c5"/></g>}
      {motif==='moon'&&<g><circle cx="146" cy="18" r="9" fill="#f6efcf"/><line x1="132" y1="50" x2="128" y2="56" stroke="#c9a26b" strokeWidth="1.2" strokeLinecap="round"/>
        <polygon points={star(132,42,8)} fill="#e0342a" stroke="#f2c14e" strokeWidth=".8"/><polygon points={star(132,42,3)} fill="#ffd86b"/></g>}
      {motif==='book'&&<g><rect x="126" y="44" width="26" height="5" rx="1" fill="#e95a5a"/><rect x="128" y="39" width="24" height="5" rx="1" fill="#4fa3e0"/><rect x="127" y="34" width="25" height="5" rx="1" fill="#f2c14e"/>
        <circle cx="140" cy="30" r="3.2" fill="#e0342a"/><ellipse cx="141.8" cy="26.4" rx="1.6" ry=".8" fill="#4caf6a"/></g>}
    </>;}
    case 'football':return <>
      <rect x="0" y="66" width="160" height="38" fill="#0f4a2a"/>{[0,1,2,3,4].map(n=><rect key={n} x={n*32} y="66" width="16" height="38" fill="#0d4226"/>)}
      <path d={`M0 66 V58 ${Array.from({length:20},()=>'q4 -3 8 0').join(' ')} V66 Z`} fill="#0a1a18"/>
      <line x1="151" y1="15" x2="151" y2="58" stroke="#3f4f4a" strokeWidth="1.2"/><rect x="144" y="8" width="14" height="7" rx="1" fill="#fff6c8"/>
      <circle cx="146" cy="92" r="3.5" fill="#fff"/><path d="M146 89.8 l1.6 1.2 l-.6 1.9 h-2 l-.6 -1.9 z" fill="#111"/>
    </>;
    case 'gold':return <>
      <circle cx="146" cy="17" r="7" fill="#f2c14e" stroke="#a87a1f" strokeWidth=".8"/><circle cx="146" cy="17" r="4.5" fill="none" stroke="#a87a1f" strokeWidth=".8"/>
      <rect x="3" y="3" width="154" height="98" rx="9" fill="none" stroke="#2a3550" strokeWidth="1"/>
    </>;
  }
}

/** Cảnh nền: dải màu trầm, đèn pha sân bóng toả sáng ở góc, rồi hình vẽ riêng của từng chương trình. */
function ShowScene({show}:{show:TvShow}) {
  const id=useSvgId(),sky=`qv-show-${id}`,glow=`qv-glow-${id}`;
  const key=show.kind==='laundry'?show.sky:show.kind==='occasion'?show.motif:show.kind,[from,to]=SKY[key]??SKY.air;
  return <svg className="qv-tv-scene" data-part={show.kind} viewBox="0 0 160 104" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" focusable="false">
    <defs><linearGradient id={sky} x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stopColor={from}/><stop offset="1" stopColor={to}/></linearGradient>
      <radialGradient id={glow} cx="151" cy="11" r="22" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#fff6c8" stopOpacity=".38"/><stop offset="1" stopColor="#fff6c8" stopOpacity="0"/></radialGradient></defs>
    <rect width="160" height="104" fill={`url(#${sky})`}/>
    <g className="qv-info-art">{show.kind==='football'&&<rect width="160" height="104" fill={`url(#${glow})`}/>}<Art show={show}/></g>
  </svg>;
}

/** Cờ nhỏ của các đội (vẽ đơn giản, đúng màu và bố cục); đội khác dùng hình quả bóng trên nền xám. */
function Flag({kind}:{kind:TvFlag}) {
  const band=(colors:readonly string[],weights?:readonly number[])=>{const total=(weights??colors.map(()=>1)).reduce((a,b)=>a+b,0);let y=0;
    return colors.map((color,n)=>{const h=20*(weights?.[n]??1)/total,el=<rect key={n} y={y} width="30" height={h+.05} fill={color}/>;y+=h;return el;});};
  let body:ReactNode;
  switch(kind){
    case 'vn':body=<><rect width="30" height="20" fill="#da251d"/><polygon points={star(15,10.6,6)} fill="#ffcd00"/></>;break;
    case 'th':body=band(['#a51931','#f4f5f8','#2d2a4a','#f4f5f8','#a51931'],[1,1,2,1,1]);break;
    case 'id':body=band(['#ce1126','#ffffff']);break;
    case 'my':body=<>{band(Array.from({length:14},(_,n)=>n%2?'#ffffff':'#cc0001'))}<rect width="15" height="11.43" fill="#010066"/><circle cx="6" cy="5.7" r="3.6" fill="#fc0"/><circle cx="7.1" cy="5.7" r="3" fill="#010066"/><polygon points={star(11,5.7,2)} fill="#fc0"/></>;break;
    case 'ph':body=<>{band(['#0038a8','#ce1126'])}<polygon points="0,0 17.3,10 0,20" fill="#fff"/><circle cx="6" cy="10" r="2.4" fill="#fcd116"/></>;break;
    case 'sg':body=<>{band(['#ef3340','#ffffff'])}<circle cx="6" cy="5" r="3.2" fill="#fff"/><circle cx="7.3" cy="5" r="3" fill="#ef3340"/>{[[9.5,3],[11.5,4.3],[10.8,6.6],[8.4,6.6],[7.8,4.3]].map(([x,y])=><circle key={x} cx={x} cy={y} r=".55" fill="#fff"/>)}</>;break;
    case 'la':body=<>{band(['#ce1126','#002868','#ce1126'],[1,2,1])}<circle cx="15" cy="10" r="4" fill="#fff"/></>;break;
    case 'kh':body=<>{band(['#032ea1','#e00025','#032ea1'],[1,2,1])}<path d="M9 14 h12 v-2 h-1 v-3 l-1 -2 l-1 2 v1 h-2 v-2 l-1 -3 l-1 3 v2 h-2 v-1 l-1 -2 l-1 2 v3 h-1 z" fill="#fff"/></>;break;
    case 'mm':body=<>{band(['#fecb00','#34b233','#ea2839'])}<polygon points={star(15,11,7)} fill="#fff"/></>;break;
    case 'jp':body=<><rect width="30" height="20" fill="#fff"/><circle cx="15" cy="10" r="6" fill="#bc002d"/></>;break;
    case 'kr':body=<><rect width="30" height="20" fill="#fff"/><path d="M10 10 a5 5 0 0 1 10 0 z" fill="#cd2e3a"/><path d="M10 10 a5 5 0 0 0 10 0 z" fill="#0047a0"/>
      <g fill="#000">{[[4,3,-33],[26,3,33],[4,17,33],[26,17,-33]].map(([x,y,a])=><g key={`${x}-${y}`} transform={`rotate(${a} ${x} ${y})`}>{[-1.6,0,1.6].map(d=><rect key={d} x={x-2.4} y={y+d-.45} width="4.8" height=".9"/>)}</g>)}</g></>;break;
    case 'cn':body=<><rect width="30" height="20" fill="#de2910"/><polygon points={star(5,5,3)} fill="#ffde00"/>{[[10,2],[12,4],[12,7],[10,9]].map(([x,y])=><polygon key={y} points={star(x,y,1)} fill="#ffde00"/>)}</>;break;
    case 'uae':body=<><rect width="30" height="20" fill="#fff"/><rect x="8" width="22" height="6.67" fill="#00732f"/><rect x="8" y="13.33" width="22" height="6.67" fill="#000"/><rect width="8" height="20" fill="#ff0000"/></>;break;
    case 'ye':body=band(['#ce1126','#ffffff','#000000']);break;
    case 'qa':body=<><rect width="30" height="20" fill="#8a1538"/><path d={'M0 0 H9 '+Array.from({length:9},(_,n)=>`L11.5 ${(n*20/9+20/18).toFixed(2)} L9 ${((n+1)*20/9).toFixed(2)}`).join(' ')+' H0 Z'} fill="#fff"/></>;break;
    default:body=<><rect width="30" height="20" fill="#5b6472"/><circle cx="15" cy="10" r="5.5" fill="#fff"/><path d="M15 6.8 l2.6 1.9 l-1 3 h-3.2 l-1 -3 z" fill="#1f242c"/></>;
  }
  return <svg viewBox="0 0 30 20" aria-hidden="true" focusable="false">{body}</svg>;
}
const Count=({days,unit='ngày'}:{days:number;unit?:string})=><span className="qv-tv-count">Còn <b>{days}</b> <span>{unit}</span></span>;

function ShowBody({show}:{show:TvShow}):ReactNode {
  switch(show.kind){
    case 'air':return <><span className="qv-tv-count">AQI <b>{show.aqi}</b> <span>{show.level}</span></span><span className="qv-tv-city"><T text={show.advice}/></span><span className="qv-tv-range">{show.sub}</span></>;
    case 'laundry':return <><span className="qv-tv-headline">{show.headline}</span><span className="qv-tv-city">{show.line}</span>{show.small&&<span className="qv-tv-range">{show.small}</span>}</>;
    case 'fuel':return <><span className="qv-show-board">{show.rows.map(row=><span key={plain(row.name)} className="qv-show-row"><span className="qv-show-name"><T text={row.name}/></span><b>{row.price}</b></span>)}</span><span className="qv-tv-range"><T text={show.foot}/></span></>;
    case 'sleep':return <><span className="qv-tv-count"><b>{show.sleep}</b> <span>{show.when}</span></span><span className="qv-tv-city">{show.note}</span>
      <span className="qv-show-sleep"><Moon size={11} strokeWidth={2.4}/><i/><Sun size={11} strokeWidth={2.4}/><span>{show.wake}</span></span></>;
    case 'year':return <>{show.days>0?<Count days={show.days}/>:<span className="qv-tv-headline">Hôm nay</span>}<span className="qv-tv-city"><T text={show.line}/></span><span className="qv-tv-range">{show.prompt}</span></>;
    case 'payday':return <>{show.days>0?<Count days={show.days}/>:<span className="qv-tv-headline">Hôm nay</span>}<span className="qv-tv-city"><T text={show.line}/></span><span className="qv-tv-range">{show.small}</span></>;
    case 'pretet':return <><span className="qv-show-list">{show.items.map(item=><span key={item.text} data-done={item.done||undefined}><i/><span>{item.text}</span></span>)}</span><span className="qv-tv-range">{show.foot}</span></>;
    case 'occasion':return <>{show.days>0?<Count days={show.days}/>:<span className="qv-tv-headline">Hôm nay</span>}<span className="qv-tv-city">{show.line}</span><span className="qv-tv-range">{show.small}</span></>;
    case 'football':return <><span className="qv-show-match"><Flag kind={show.home.flag}/><b><T text={show.home.name}/></b><i>–</i><b><T text={show.away.name}/></b><Flag kind={show.away.flag}/></span>
      {show.days>0?<Count days={show.days}/>:<span className="qv-tv-headline">{show.days<0?'Đã đá xong':'Hôm nay'}</span>}<span className="qv-tv-range">{show.small}</span></>;
    case 'gold':return <><span className="qv-show-board" data-cols="3"><span className="qv-show-row is-head"><span/><small>Mua</small><small>Bán</small></span>
      {show.rows.map(row=><span key={row.name} className="qv-show-row"><span className="qv-show-name">{row.name}</span><b>{row.buy}</b><b>{row.sell}</b></span>)}</span><span className="qv-tv-range"><T text={show.foot}/></span></>;
  }
}

/** Màn hình một kênh thông tin; chạm để mở mục liên quan. */
export function InfoScreen({info}:{info:TvInfo}) {
  return <div className="qv-tv-screen is-info" data-channel={info.id}><div className="qv-tv-glass">
    <ShowScene show={info.show}/>
    <button type="button" className="qv-tv-open" data-show={info.show.kind} onClick={info.onOpen} aria-label={info.label}>
      {info.badge?<span className="qv-tv-tagrow"><span className="qv-tv-tag"><T text={info.tag}/></span><span className="qv-tv-badge">{info.badge}</span></span>:<span className="qv-tv-tag"><T text={info.tag}/></span>}
      <ShowBody show={info.show}/>
    </button>
  </div></div>;
}
