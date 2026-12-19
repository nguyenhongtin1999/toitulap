'use client';
// Xem nhanh, bản thử Mẫu 100.4.72.19 "Bức tường thông tin": phía trên mặt bàn là bức tường có đồng hồ, chiếc tivi cũ
// phát bản tin thời tiết và tờ lịch. Tivi cho biết tình trạng bản tin bằng hình quen thuộc: vừa mở thì màn hình tối,
// tải lâu hơn khoảng một giây thì hiện sọc màu, không tải được thì hiện nhiễu sóng kèm nút Thử lại.
// Nút cọ sơn ở góc tường mở bảng Tuỳ chỉnh bức tường: đổi kiểu tường, đồ bên trái (đồng hồ kim, đồng hồ giờ Tý Sửu,
// đài nhỏ đọc tin, bảng đếm việc), đồ ở giữa (tivi, cửa sổ dây phơi), đồ treo phía trên (kệ Bộ nhanh, bảng phấn) và trang trí Tết.
// Tranh chỉ để nhìn (aria-hidden); chữ, nút và trạng thái là HTML nên trình đọc màn hình đọc được.
// Tivi có hai kênh: Bản tin thời tiết (nền là cảnh trời theo buổi sáng, trưa, chiều, tối và thời tiết) và Đếm ngày Tết; cứ 8 giây tự chuyển
// kênh, hoặc bấm núm vặn của tivi để chuyển. Vừa mở trang thì tivi bật lên như đèn hình đời cũ (hình bung ra từ một vạch sáng); lúc chuyển
// kênh có nhiễu màu như tivi màu đời cũ mất sóng, hình mới hiện đen trắng rồi màu về sau một nhịp.
import {useEffect,useId,useRef,useState,useSyncExternalStore,type CSSProperties,type ReactNode} from 'react';
import {CalendarClock,CircleAlert,Clock3,CloudDrizzle,CloudFog,CloudLightning,CloudMoon,CloudRain,CloudSun,LayoutGrid,Moon,Paintbrush,Play,RefreshCw,Snowflake,Square,Sun,WifiOff} from 'lucide-react';
import {CANH,canhOf,canhStart,tvScenePart,tvSky,type ChalkMenu,type DryingHint,type QuickWallLook,type TetCount,type TvDaypart,type TvSky} from '../lib/quick-wall';

export type TvState='warm'|'bars'|'off'|'old'|'live';
export type TvInfoScene='air'|'laundry'|'fuel'|'sleep'|'year'|'payday'|'pretet'|'occasion'|'football'|'gold';
export type TvMotif='tree'|'heart'|'flower'|'moon'|'book'|'balloon';
/** Một kênh thông tin trên tivi: nhãn vàng, một dòng lớn (số hoặc chữ), hai dòng nhỏ và cảnh nền riêng.
 * motif: hình nhỏ ở góc cảnh Ngày đặc biệt (cây thông, trái tim, bông hoa, trăng rằm, quyển sách, bóng bay).
 * badge: nhãn viền trắng cạnh nhãn vàng, ví dụ "Mẫu" khi kênh chưa nối nguồn thật, "Tham khảo" khi giá chưa cập nhật được. tone "warn": cảnh u ám (trời mưa, trời tối). */
export type TvInfo={id:string;name:string;scene:TvInfoScene;tone?:'warn';motif?:TvMotif;tag:string;badge?:string;big:{pre?:string;value:string;post?:string;dot?:string}|{text:string};line:string;small:string;label:string;onOpen:()=>void};
export type TvBulletin={city:string;temp:number;code:number;isDay:boolean;max:number;min:number;name:string;time:string};
/** Mọi thứ bức tường cần hiển thị; Xem nhanh tính một lần rồi dùng cho cả tường thật lẫn ảnh xem trước trong bảng Tuỳ chỉnh. */
export type WallData={
  hour:number;minute:number;
  sync:{top:string;bottom:string;label:string;onOpen:()=>void};
  weather:{state:TvState;bulletin:TvBulletin|null;hint:DryingHint|null;onOpen:()=>void;onRetry:()=>void;onLaundry:()=>void};
  date:{month:string;day:string;monthNumber:string;weekday:string;lunar:string;canChi:string;tet:string|null;onOpen:()=>void};
  /** Kênh Đếm ngày Tết của tivi; chạm vào kênh để mở Lịch. */
  newYear:(TetCount&{onOpen:()=>void})|null;
  /** Các kênh thông tin khác của tivi (bản thử), theo thứ tự chuyển kênh sau Bản tin thời tiết và Đếm ngày Tết. */
  channels:readonly TvInfo[];
  counts:{late:number;now:number;soon:number;onOpen:()=>void};
  radio:{script:string;onNote:(text:string)=>void};
  shelf:{apps:readonly {id:string;name:string;icon:ReactNode}[];onOpen:(id:string)=>void;onAll:()=>void};
  chalk:ChalkMenu&{onOpen:()=>void};
};

/** Biểu tượng trời theo mã thời tiết (WMO), ngày hay đêm. */
export function SkyIcon({code,day,size}:{code:number;day:boolean;size:number}) {
  const look={size,'aria-hidden':true} as const;
  if(code===0)return day?<Sun {...look}/>:<Moon {...look}/>;
  if(code<=3)return day?<CloudSun {...look}/>:<CloudMoon {...look}/>;
  if(code<=48)return <CloudFog {...look}/>;
  if(code<=57)return <CloudDrizzle {...look}/>;
  if(code<=67||(code>=80&&code<=82))return <CloudRain {...look}/>;
  if(code<=86)return <Snowflake {...look}/>;
  return <CloudLightning {...look}/>;
}
/** Sọc màu như màn hình chờ của đài truyền hình (bảy dải 75%). */
const BARS=['#c0c0c0','#c0c000','#00c0c0','#00c000','#c000c0','#c00000','#0000c0'];
const two=(n:number)=>String(n).padStart(2,'0');
const weatherLabel=(b:TvBulletin,old:boolean)=>`Bản tin thời tiết ${b.city}: ${b.temp} độ, ${b.name.toLowerCase()}, cao ${b.max} độ, thấp ${b.min} độ${old?`. Tin lúc ${b.time}`:''}. Mở Tiện ích để xem chi tiết hoặc đổi thành phố`;

function WallClock({hour,minute}:{hour:number;minute:number}) {
  const ha=((hour%12)+minute/60)*Math.PI/6,ma=minute*Math.PI/30;
  return <svg className="qv-clock-face" viewBox="0 0 80 80" aria-hidden="true" focusable="false">
    <circle cx="40" cy="40" r="38" className="qv-clk-rim"/><circle cx="40" cy="40" r="33" className="qv-clk-dial"/>
    {Array.from({length:12},(_,n)=>{const a=n*Math.PI/6,r=n%3?27:23;return <line key={n} x1={40+Math.sin(a)*r} y1={40-Math.cos(a)*r} x2={40+Math.sin(a)*30} y2={40-Math.cos(a)*30} className="qv-clk-tick"/>;})}
    <line x1="40" y1="40" x2={40+Math.sin(ha)*18} y2={40-Math.cos(ha)*18} className="qv-clk-hour"/>
    <line x1="40" y1="40" x2={40+Math.sin(ma)*26} y2={40-Math.cos(ma)*26} className="qv-clk-minute"/>
    <circle cx="40" cy="40" r="2.8" className="qv-clk-pin"/>
  </svg>;
}
const Caption=({top,bottom}:{top:string;bottom:string})=><small className="qv-cap"><span>{top}</span>{bottom&&<span>{bottom}</span>}</small>;

/** Mặt 24 giờ chia 12 canh: giờ Ngọ giữa trưa ở trên cùng, canh hiện tại tô vàng, kim chỉ giờ thật. */
function ZodiacDial({hour,minute}:{hour:number;minute:number}) {
  const at=(h:number,r:number)=>{const a=(h-12)*Math.PI/12;return [50+r*Math.sin(a),50-r*Math.cos(a)] as const;};
  const canh=canhOf(hour),start=canhStart(canh),[x1,y1]=at(start,43),[x2,y2]=at(start+2,43),[hx,hy]=at(hour+minute/60,26);
  return <svg className="qv-zodiac-face" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
    <circle cx="50" cy="50" r="48" className="qv-zd-rim"/><circle cx="50" cy="50" r="44" className="qv-zd-dial"/>
    <path d={`M50 50 L${x1.toFixed(2)} ${y1.toFixed(2)} A43 43 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`} className="qv-zd-now"/>
    {CANH.map((_,n)=>{const [a1,b1]=at(n*2+1,36),[a2,b2]=at(n*2+1,43);return <line key={n} x1={a1} y1={b1} x2={a2} y2={b2} className="qv-zd-tick"/>;})}
    {CANH.map((name,n)=>{const [x,y]=at(n*2,34.5);return <text key={name} x={x} y={y+3.2} className={n===canh?'qv-zd-name is-now':'qv-zd-name'}>{name}</text>;})}
    <line x1="50" y1="50" x2={hx} y2={hy} className="qv-zd-hand"/><circle cx="50" cy="50" r="3" className="qv-zd-pin"/>
  </svg>;
}

/** Đài nhỏ: đồng hồ số và nút Nghe tóm tắt; máy đọc bằng giọng có sẵn, không gửi chữ đi đâu. */
function RadioSet({hour,minute,script,sync,onNote}:{hour:number;minute:number;script:string;sync:WallData['sync'];onNote:(text:string)=>void}) {
  const [speaking,setSpeaking]=useState(false),mine=useRef<SpeechSynthesisUtterance|null>(null);
  useEffect(()=>()=>{if(mine.current&&typeof window!=='undefined')window.speechSynthesis?.cancel();},[]);
  const toggle=()=>{
    const synth=typeof window!=='undefined'?window.speechSynthesis:undefined;
    if(!synth||typeof SpeechSynthesisUtterance==='undefined'){onNote('Máy này chưa đọc được thành tiếng. Mọi thông tin vẫn có trên trang.');return;}
    if(speaking){mine.current=null;synth.cancel();setSpeaking(false);return;}
    const voices=synth.getVoices(),voice=voices.find(item=>item.lang.toLowerCase().startsWith('vi'));
    if(voices.length&&!voice){onNote('Máy chưa có giọng đọc tiếng Việt. Bạn có thể thêm giọng đọc trong cài đặt giọng nói của máy.');return;}
    const utterance=new SpeechSynthesisUtterance(script);utterance.lang='vi-VN';try{if(voice)utterance.voice=voice;}catch{/* giữ giọng mặc định cho tiếng Việt */}
    const done=()=>{if(mine.current===utterance){mine.current=null;setSpeaking(false);}};
    utterance.onend=done;utterance.onerror=done;
    synth.cancel();mine.current=utterance;synth.speak(utterance);setSpeaking(true);
  };
  return <div className="qv-radio">
    <svg className="qv-radio-set" viewBox="0 0 96 66" aria-hidden="true" focusable="false">
      <line x1="22" y1="12" x2="36" y2="1" className="qv-rd-ant"/><rect x="2" y="10" width="92" height="54" rx="11" className="qv-rd-body"/>
      <circle cx="26" cy="37" r="16" className="qv-rd-speaker"/>{[-8,-3,2,7].map(d=><line key={d} x1={14} x2={38} y1={37+d} y2={37+d} className="qv-rd-grille"/>)}
      <rect x="48" y="20" width="40" height="18" rx="4" className="qv-rd-dial"/><text x="68" y="33.5" className="qv-rd-time">{two(hour)}:{two(minute)}</text>
      <circle cx="56" cy="51" r="5" className="qv-rd-knob"/><circle cx="80" cy="51" r="5" className="qv-rd-knob"/>
    </svg>
    <button type="button" className="qv-radio-play" onClick={toggle}>{speaking?<Square size={12} strokeWidth={2.6} aria-hidden="true"/>:<Play size={13} strokeWidth={2.6} aria-hidden="true"/>}{speaking?'Dừng đọc':'Nghe tóm tắt'}</button>
    <small className="qv-radio-note">{sync.top} {sync.bottom}</small>
  </div>;
}

/** Bảng đen nhỏ đếm việc: trễ, hôm nay, sắp tới; chạm để xem Cần để ý. */
function TallyBoard({late,now,soon,onOpen,sync}:WallData['counts']&{sync:WallData['sync']}) {
  return <button type="button" className="qv-tally" aria-label={`${late} việc trễ, ${now} việc hôm nay, ${soon} việc sắp tới. ${sync.top} ${sync.bottom}. Xem Cần để ý`} onClick={onOpen}>
    <span data-tone="late"><CircleAlert size={14} strokeWidth={2.4} aria-hidden="true"/><b>{late}</b>trễ</span>
    <span data-tone="now"><Clock3 size={14} strokeWidth={2.4} aria-hidden="true"/><b>{now}</b>hôm nay</span>
    <span data-tone="soon"><CalendarClock size={14} strokeWidth={2.4} aria-hidden="true"/><b>{soon}</b>sắp tới</span>
    <small>{sync.top} {sync.bottom}</small>
  </button>;
}

const subscribeMotion=(change:()=>void)=>{if(typeof matchMedia!=='function')return()=>{};const query=matchMedia('(prefers-reduced-motion: reduce)');query.addEventListener('change',change);return()=>query.removeEventListener('change',change);};
/** Bạn chọn giảm chuyển động thì tivi không tự chuyển kênh, không nháy màn hình khi chuyển và cảnh đứng yên. */
const useReducedMotion=()=>useSyncExternalStore(subscribeMotion,()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches,()=>false);
const useSvgId=()=>useId().replace(/[^\w-]/g,'');
const weekdayName=(day:string)=>{const name=new Intl.DateTimeFormat('vi-VN',{weekday:'long',timeZone:'UTC'}).format(new Date(day+'T12:00:00Z'));return name.startsWith('Chủ')?'Chủ nhật':'thứ '+name.slice(4);};
const dayMonth=(day:string)=>`${Number(day.slice(8,10))}/${Number(day.slice(5,7))}`;

/** Một đám mây nhỏ vẽ bằng bốn hình bầu dục. */
const Puff=({x,y,s=1}:{x:number;y:number;s?:number})=><g transform={`translate(${x} ${y}) scale(${s})`}><ellipse cx="0" cy="0" rx="10" ry="6"/><ellipse cx="-8" cy="2.5" rx="7" ry="4.5"/><ellipse cx="9" cy="2.5" rx="7.5" ry="4"/><ellipse cx="0" cy="4" rx="13" ry="3.5"/></g>;
// Bố cục cảnh: đồi (ban đêm là phố) dâng cao bên trái, nơi đặt chữ của bản tin; mặt trời hoặc mặt trăng ở góc phải. Cảnh bám mép phải
// của màn hình (tivi hẹp thì cắt bớt bên trái), nên vật sáng như mặt trời, mây trắng, sao chỉ nằm ở dải trên cùng (sau nhãn bản tin) hoặc sát
// mép phải, không nằm sau chữ; phần sau chữ luôn đủ tối để chữ trắng dễ đọc.
type DayScene={sky:readonly [string,string,string];sun:{x:number;y:number;r:number;fill:string;glow:string;size:number};far:string;near:string};
const DAY_SCENES:Record<Exclude<TvDaypart,'toi'>,DayScene>={
  sang:{sky:['#2a5fae','#4a83c8','#8ab6e0'],sun:{x:142,y:40,r:8.5,fill:'#fff3cf',glow:'#ffd79e',size:26},far:'#3d7a6a',near:'#2b604c'},
  trua:{sky:['#1453ad','#2d78cf','#5fa5e6'],sun:{x:142,y:13,r:8,fill:'#fffbe8',glow:'#fff2b8',size:26},far:'#357c45',near:'#275f33'},
  chieu:{sky:['#2b3672','#6a4682','#c9776a'],sun:{x:142,y:53,r:10,fill:'#ffa650',glow:'#ff9e5a',size:30},far:'#4f3561',near:'#33213f'},
};
const STARS=[[150,4,.8],[112,6,.7],[124,14,.6],[96,10,.6],[130,40,.7],[154,34,.8],[146,50,.6],[158,46,.6],[128,54,.5]] as const;
const TOWERS=[[0,12,16],[12,12,22],[24,14,14],[38,12,24],[50,16,18],[66,10,22],[76,16,16],[92,12,32],[104,18,24],[122,10,36],[132,14,26],[146,14,30]] as const;
const WINDOWS=TOWERS.flatMap(([x,w,h],n)=>[0,1,2,3,4].map(k=>[x+3+((n+k)%2)*(w-8),104-h+4+k*6] as const).filter(([,y],k)=>y<=96&&(n+k)%3!==1));
const CLOUDS:Record<'few'|'deck',readonly (readonly [number,number,number])[]>={few:[[116,10,.7],[148,28,.85],[150,48,.5]],deck:[[8,5,1.3],[42,1,1.5],[80,5,1.35],[116,2,1.5],[150,7,1.3]]};
const FAR_HILL='M0 54 C18 48 34 48 52 52 S88 56 108 56 S140 54 160 56 V104 H0 Z',NEAR_HILL='M0 76 C24 70 48 72 72 76 S118 80 138 76 S154 74 160 75 V104 H0 Z';

/** Cảnh nền bản tin thời tiết: trời theo buổi (sáng, trưa, chiều, tối) và kiểu trời (quang, mây, sương, mưa, dông, tuyết); chỉ để nhìn. */
function TvScene({part,sky}:{part:TvDaypart;sky:TvSky}) {
  const id=useSvgId(),ref=(name:string)=>`qv-tvs-${name}-${id}`,url=(name:string)=>`url(#${ref(name)})`;
  const night=part==='toi',day=night?null:DAY_SCENES[part],wet=sky==='rain'||sky==='storm',grey=wet||sky==='overcast'||sky==='snow',falling=wet||sky==='snow';
  const stops=day?day.sky:['#050b20','#0c1838','#182a56'] as const,sun=day?.sun,glow=sun?sun.glow:'#efe6c4';
  const clouds=sky==='clear'?[]:sky==='cloud'||sky==='fog'?CLOUDS.few:CLOUDS.deck;
  const tone=grey?(night?'night':'grey'):night?'night':part==='chieu'?'warm':'day';
  return <svg className="qv-tv-scene" data-part={part} data-sky={sky} viewBox="0 0 160 104" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={ref('sky')} x1="0" y1="0" x2=".25" y2="1"><stop offset="0" stopColor={stops[0]}/><stop offset=".5" stopColor={stops[1]}/><stop offset="1" stopColor={stops[2]}/></linearGradient>
      <radialGradient id={ref('glow')}><stop offset="0" stopColor={glow} stopOpacity={sun?.95:.3}/><stop offset=".4" stopColor={glow} stopOpacity={sun?.4:.1}/><stop offset="1" stopColor={glow} stopOpacity="0"/></radialGradient>
      {(falling||sky==='fog')&&<linearGradient id={ref('fade')} x1="0" y1="0" x2="1" y2="0"><stop offset=".4" stopColor="#000"/><stop offset=".85" stopColor="#fff"/></linearGradient>}
      {(falling||sky==='fog')&&<mask id={ref('right')}><rect width="160" height="104" fill={url('fade')}/></mask>}
      {sky==='fog'&&<filter id={ref('soft')} x="-10%" y="-60%" width="120%" height="220%"><feGaussianBlur stdDeviation="2.4"/></filter>}
      {night&&<mask id={ref('moon')}><rect width="160" height="104" fill="#fff"/><circle cx="144.5" cy="16.5" r="7.2" fill="#000"/></mask>}
    </defs>
    <rect width="160" height="104" fill={url('sky')}/>
    {night&&!grey&&<g className="qv-tvs-stars">{STARS.map(([x,y,r],n)=><circle key={n} cx={x} cy={y} r={r} style={{animationDelay:`${(n%5)*.7}s`}}/>)}</g>}
    {!grey&&(sun?<circle cx={sun.x} cy={sun.y} r={sun.size} fill={url('glow')}/>:<circle cx="140" cy="20" r="20" fill={url('glow')}/>)}
    {sun&&!grey&&<circle cx={sun.x} cy={sun.y} r={sun.r} fill={sun.fill}/>}
    {night&&!grey&&<circle cx="140" cy="20" r="8.5" className="qv-tvs-moon" mask={url('moon')}/>}
    {part==='sang'&&(sky==='clear'||sky==='cloud')&&<path d="M108 20 q3 -3 6 0 q3 -3 6 0 M121 12 q2.4 -2.4 4.8 0 q2.4 -2.4 4.8 0" className="qv-tvs-birds"/>}
    {clouds.length>0&&<g className="qv-tvs-clouds" data-tone={tone}>{clouds.map(([x,y,size])=><Puff key={x} x={x} y={y} s={size}/>)}</g>}
    {sky==='fog'&&<g className="qv-tvs-fog" mask={url('right')}><g filter={url('soft')}>{[14,32,48].map(y=><rect key={y} x="-6" y={y} width="172" height="9" rx="4.5"/>)}</g></g>}
    {day?<><path d={FAR_HILL} fill={day.far}/><path d={NEAR_HILL} fill={day.near}/></>
      :<g className="qv-tvs-city">{TOWERS.map(([x,w,h])=><rect key={x} x={x} y={104-h} width={w} height={h}/>)}{!grey&&<g className="qv-tvs-windows">{WINDOWS.map(([x,y])=><rect key={`${x}-${y}`} x={x} y={y} width="2" height="2.4"/>)}</g>}</g>}
    {grey&&<rect width="160" height="104" className="qv-tvs-dim" data-tone={sky==='storm'?'storm':night?'night':'day'}/>}
    {wet&&<g className="qv-tvs-rain" mask={url('right')}>{Array.from({length:12},(_,n)=><line key={n} x1={10+n*14} y1={-6-(n*7)%13} x2={n*14} y2="110"/>)}</g>}
    {sky==='storm'&&<polygon points="142,16 133,36 140,36 134,54 150,30 142,30 148,16" className="qv-tvs-bolt"/>}
    {sky==='snow'&&<g className="qv-tvs-snow" mask={url('right')}>{Array.from({length:10},(_,n)=><line key={n} x1={8+n*16} y1={-6-(n*5)%12} x2={4+n*16} y2="110"/>)}</g>}
  </svg>;
}

/** Nền kênh Đếm ngày Tết: đỏ ấm, cành mai vàng có treo bao lì xì; chỉ để nhìn. */
function TetScene() {
  const id=useSvgId(),bg=`qv-tet-bg-${id}`,light=`qv-tet-light-${id}`;
  return <svg className="qv-tv-scene" data-part="tet" viewBox="0 0 160 104" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" focusable="false">
    <defs><linearGradient id={bg} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#5e0811"/><stop offset=".55" stopColor="#8c1022"/><stop offset="1" stopColor="#b31f33"/></linearGradient>
      <radialGradient id={light} cx=".82" cy=".22" r=".55"><stop offset="0" stopColor="#ffcf6e" stopOpacity=".32"/><stop offset="1" stopColor="#ffcf6e" stopOpacity="0"/></radialGradient></defs>
    <rect width="160" height="104" fill={`url(#${bg})`}/><rect width="160" height="104" fill={`url(#${light})`}/>
    <g className="qv-tvs-sparks">{[[104,5],[88,3],[152,99],[124,2],[157,66],[70,2]].map(([x,y],n)=><circle key={n} cx={x} cy={y} r={n%2?.8:1.1} style={{animationDelay:`${(n%4)*.7}s`}}/>)}</g>
    <path d="M166 -4 Q150 6 146 22 Q143 38 150 56 M150 8 Q136 3 122 8 M146 22 Q157 30 160 42" className="qv-tet-wood"/>
    <line x1="134" y1="5" x2="134" y2="10" className="qv-lixi-thread"/><rect x="129" y="10" width="10" height="14" rx="1.5" className="qv-tet-lixi"/><path d="M129 15 H139" className="qv-lixi-band"/>
    <Mai x={122} y={8} r={4}/><Mai x={146} y={7} r={4.6}/><Mai x={157} y={20} r={4.2}/><Mai x={156} y={38} r={3.8}/><Mai x={155} y={56} r={3.4}/><Mai x={109} y={6} r={3.4}/>
  </svg>;
}

/** Kênh Đếm ngày Tết: còn mấy ngày nữa là đến Tết; từ mùng 1 đến mùng 7 thì chúc mừng năm mới. Chạm để mở Lịch. */
function TetScreen({count}:{count:NonNullable<WallData['newYear']>}) {
  const weekday=weekdayName(count.day),label=count.festive?`Chúc mừng năm mới. Hôm nay là ${count.festive} ${count.year}. Mở Lịch`:`Còn ${count.days} ngày nữa là đến Tết ${count.name}. Mùng 1 Tết là ${weekday}, ${dayMonth(count.day)}/${count.day.slice(0,4)}. Mở Lịch`;
  return <div className="qv-tv-screen" data-channel="tet"><div className="qv-tv-glass">
    <TetScene/>
    <button type="button" className="qv-tv-open" onClick={count.onOpen} aria-label={label}>
      <span className="qv-tv-tag">{count.festive?'Mừng năm mới':'Đếm ngày Tết'}</span>
      {count.festive?<><span className="qv-tv-count"><b>{count.festive.replace(/ Tết$/,'')}</b></span><span className="qv-tv-city">Tết {count.year}</span><span className="qv-tv-range">Vạn sự như ý</span></>
        :<><span className="qv-tv-count">Còn <b>{count.days}</b> <span>ngày</span></span><span className="qv-tv-city">nữa là đến Tết</span><span className="qv-tv-range">{count.name}, {dayMonth(count.day)}</span></>}
    </button>
  </div></div>;
}

/** Cảnh nền các kênh thông tin: nền trầm cho chữ trắng; hình sáng chỉ nằm ở góc trên bên phải (cạnh nhãn vàng) hoặc dải sát mép phải,
 * ngoài vùng chữ của từng kênh; bóng tối (nhà, giường, sân cỏ) có thể nằm dưới chữ. Chỉ để nhìn. */
const INFO_SKY:Record<TvInfoScene,readonly [string,string]>={air:['#2a2d35','#4a4038'],laundry:['#163f73','#2b63a0'],fuel:['#0c302d','#17504a'],sleep:['#0a1230','#1b2756'],year:['#150e36','#33265f'],
  payday:['#0c3024','#1a5a40'],pretet:['#4a0b11','#7e171b'],occasion:['#2e1535','#5c2552'],football:['#0a301d','#124b2c'],gold:['#101a2d','#23314c']},INFO_GREY=['#252d38','#46505f'] as const;
function InfoScene({kind,warn,motif}:{kind:TvInfoScene;warn:boolean;motif?:TvMotif}) {
  const id=useSvgId(),sky=`qv-info-${id}`,[from,to]=warn?INFO_GREY:INFO_SKY[kind];
  return <svg className="qv-tv-scene" data-part={kind} viewBox="0 0 160 104" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" focusable="false">
    <defs><linearGradient id={sky} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={from}/><stop offset="1" stopColor={to}/></linearGradient></defs>
    <rect width="160" height="104" fill={`url(#${sky})`}/>
    <g className="qv-info-art">
    {kind==='air'&&<g><circle cx="146" cy="17" r="7" className="qv-info-dimsun"/>{[[128,24,32],[136,36,24],[142,48,18]].map(([x,y,w])=><rect key={y} x={x} y={y} width={w} height="3" rx="1.5" className="qv-info-haze"/>)}
      {[[118,84,10,20],[130,74,9,30],[141,60,8,44],[151,70,9,34]].map(([x,y,w,h])=><rect key={x} x={x} y={y} width={w} height={h} className="qv-info-tower"/>)}</g>}
    {kind==='laundry'&&<g>{warn?<path d="M134 21 a6 6 0 0 1 9 -6 a7 7 0 0 1 13 3 a4.5 4.5 0 0 1 0 9 h-21 a3.5 3.5 0 0 1 -1 -6 z" className="qv-info-cloud"/>:<circle cx="148" cy="16" r="7" className="qv-info-sun"/>}
      <path d="M126 33 Q142 38 160 34" className="qv-info-rope"/><path d="M131 35.5 h8 l3 4 l-2 2 l-1 -1 v9.5 h-8 v-9.5 l-1 1 l-2 -2 z" className="qv-info-shirt"/>
      <rect x="145" y="37" width="8" height="12" rx="1" className="qv-info-towel"/><rect x="155" y="36" width="4" height="7" rx="1.5" className="qv-info-sock"/>
      <path d="M0 96 C50 90 100 94 160 88 V104 H0 Z" className="qv-info-grass"/></g>}
    {kind==='fuel'&&<g><rect x="128" y="32" width="22" height="42" rx="3" className="qv-info-pump"/><rect x="132" y="37" width="14" height="9" rx="1.5" className="qv-info-pumpface"/>
      <path d="M150 42 q8 3 7 14 q-1 7 -5 9" className="qv-info-hose"/><rect x="124" y="73" width="30" height="5" rx="1.5" className="qv-info-base"/></g>}
    {kind==='sleep'&&<g><g className="qv-tvs-stars">{[[124,11,.7],[132,24,.6],[156,40,.6],[157,64,.6]].map(([x,y,r],n)=><circle key={n} cx={x} cy={y} r={r} style={{animationDelay:`${n*.6}s`}}/>)}</g>
      <circle cx="146" cy="17" r="7" className="qv-tvs-moon"/><circle cx="149.5" cy="14.5" r="6" fill={from}/>
      <path d="M120 98 h40 v-8 a4 4 0 0 0 -4 -4 h-28 a4 4 0 0 0 -4 4 z" className="qv-info-bed"/><rect x="125" y="80" width="12" height="6" rx="3" className="qv-info-pillow"/></g>}
    {kind==='year'&&<g><path d="M121 38 q9 -3.5 18 0 v15 q-9 -3.5 -18 0 z M139 38 q9 -3.5 18 0 v15 q-9 -3.5 -18 0 z" className="qv-info-page"/><line x1="139" y1="38" x2="139" y2="53" className="qv-info-spine"/>
      {[42,45.5,49].map(y=><g key={y}><line x1="124" y1={y} x2="136" y2={y-.6} className="qv-info-ink"/><line x1="142" y1={y-.6} x2={y===49?149:154} y2={y} className="qv-info-ink"/></g>)}
      {[[143,15,8,'#ffd36b'],[156,27,4,'#ff8fb8']].map(([x,y,r,c])=><g key={String(x)} className="qv-info-burst" stroke={String(c)}>
      {Array.from({length:10},(_,n)=><line key={n} x1={Number(x)+Number(r)*.35*Math.cos(n*Math.PI/5)} y1={Number(y)+Number(r)*.35*Math.sin(n*Math.PI/5)} x2={Number(x)+Number(r)*Math.cos(n*Math.PI/5)} y2={Number(y)+Number(r)*Math.sin(n*Math.PI/5)}/>)}</g>)}</g>}
    {kind==='payday'&&<g><circle cx="145" cy="19" r="8" className="qv-info-pig"/><circle cx="151.5" cy="20" r="3" className="qv-info-snout"/><rect x="141" y="11.5" width="7" height="2" rx="1" className="qv-info-slot"/>
      <rect x="139.5" y="25" width="2.5" height="4" rx="1" className="qv-info-snout"/><rect x="148" y="25" width="2.5" height="4" rx="1" className="qv-info-snout"/>
      {[0,1,2,3].map(n=><ellipse key={n} cx="149" cy={62-n*4.5} rx="8" ry="3" className="qv-info-coin"/>)}</g>}
    {kind==='pretet'&&<g>{[[130,16],[150,30]].map(([x,y])=><g key={x}><line x1={x} y1="0" x2={x} y2={y-8} className="qv-info-thread"/><ellipse cx={x} cy={y} rx="6" ry="8" className="qv-info-lantern"/>
      <path d={`M${x-6} ${y} H${x+6}`} className="qv-info-band"/><rect x={x-1.5} y={y+8} width="3" height="4" className="qv-info-tassel"/></g>)}</g>}
    {kind==='occasion'&&<g><rect x="124" y="38" width="24" height="17" rx="1.5" className="qv-info-box"/><rect x="121" y="32" width="30" height="6.5" rx="1.5" className="qv-info-lid"/><rect x="134.5" y="32" width="3" height="23" className="qv-info-ribbon"/>
      <path d="M136 32 q-9 -9 -12 -1.5 q4 4 12 1.5 q8 2.5 12 -1.5 q-3 -7.5 -12 1.5" className="qv-info-bow"/>
      {motif==='tree'&&<g><path d="M150 25 l6 -11 l6 11 z M151.5 18 l4.5 -8 l4.5 8 z" className="qv-info-tree"/><rect x="155" y="25" width="2" height="3" className="qv-info-trunk"/><circle cx="156" cy="9.5" r="1.4" className="qv-info-ribbon"/></g>}
      {motif==='heart'&&<path d="M151 26 c-9 -6 -8 -13 -3.5 -13 c2 0 3 1.5 3.5 2.5 c.5 -1 1.5 -2.5 3.5 -2.5 c4.5 0 5.5 7 -3.5 13 z" className="qv-info-heart"/>}
      {motif==='flower'&&<g>{[0,1,2,3,4].map(n=><circle key={n} cx={151+4*Math.cos(n*Math.PI*2/5-Math.PI/2)} cy={18+4*Math.sin(n*Math.PI*2/5-Math.PI/2)} r="2.8" className="qv-info-petal"/>)}<circle cx="151" cy="18" r="2" className="qv-info-ribbon"/></g>}
      {motif==='moon'&&<circle cx="151" cy="17" r="7" className="qv-tvs-moon"/>}
      {motif==='book'&&<path d="M143 14 q4 -2 8 0 v10 q-4 -2 -8 0 z M151 14 q4 -2 8 0 v10 q-4 -2 -8 0 z" className="qv-info-page"/>}
      {motif==='balloon'&&<g><ellipse cx="151" cy="15" rx="5" ry="6" className="qv-info-heart"/><path d="M151 21 q-2 4 0 7" className="qv-info-string"/></g>}</g>}
    {kind==='football'&&<g>{[0,1,2,3,4].map(n=><rect key={n} x={n*32} y="64" width="16" height="40" className="qv-info-stripe"/>)}
      <line x1="150" y1="14" x2="150" y2="104" className="qv-info-mast"/><rect x="143" y="8" width="14" height="6" rx="1" className="qv-info-lamp"/>
      <circle cx="136" cy="44" r="6" className="qv-info-ball"/><path d="M136 40.5 l2.6 1.9 l-1 3 h-3.2 l-1 -3 z" className="qv-info-patch"/></g>}
    {kind==='gold'&&<g><circle cx="150" cy="17" r="7" className="qv-info-coin"/><circle cx="150" cy="17" r="4.5" className="qv-info-coinring"/>
      {[[136,56],[150,56],[143,48]].map(([x,y])=><g key={`${x}-${y}`}><path d={`M${x-7} ${y} l2.5 -7 h9 l2.5 7 z`} className="qv-info-bar"/><path d={`M${x-3} ${y-5.5} h6`} className="qv-info-shine"/></g>)}</g>}
    </g>
  </svg>;
}

/** Màn hình một kênh thông tin; chạm để mở mục liên quan. */
function InfoScreen({info}:{info:TvInfo}) {
  const big=info.big;
  return <div className="qv-tv-screen is-info" data-channel={info.id}><div className="qv-tv-glass">
    <InfoScene kind={info.scene} warn={info.tone==='warn'} motif={info.motif}/>
    <button type="button" className="qv-tv-open" onClick={info.onOpen} aria-label={info.label}>
      {info.badge?<span className="qv-tv-tagrow"><span className="qv-tv-tag">{info.tag}</span><span className="qv-tv-badge">{info.badge}</span></span>:<span className="qv-tv-tag">{info.tag}</span>}
      {'text' in big?<span className="qv-tv-headline">{big.text}</span>
        :<span className="qv-tv-count">{big.pre&&<>{big.pre} </>}<b>{big.value}</b>{big.post&&<> <span>{big.post}</span></>}{big.dot&&<i className="qv-tv-level" style={{background:big.dot}}/>}</span>}
      <span className="qv-tv-city">{info.line}</span>
      {info.small&&<span className="qv-tv-range">{info.small}</span>}
    </button>
  </div></div>;
}

/** Màn hình tivi. Khung màn hình luôn giữ nguyên nên bấm Thử lại thì tiêu điểm chuyển về màn hình, không bị mất. */
function TvScreen({state,bulletin,hour,onOpen,onRetry}:{state:TvState;bulletin:TvBulletin|null;hour:number;onOpen:()=>void;onRetry:()=>void}) {
  const screen=useRef<HTMLDivElement>(null),noise='qv-tv-noise-'+useId().replace(/:/g,'');
  const status=state==='off'?'Mất sóng. Chưa tải được bản tin thời tiết.':state==='bars'?'Đang tải bản tin thời tiết.':state==='warm'?'Đang mở bản tin thời tiết.':'';
  const old=state==='old';
  return <div ref={screen} className="qv-tv-screen" tabIndex={-1} data-channel="weather"><div className="qv-tv-glass">
    {(state==='live'||old)&&bulletin&&<TvScene part={tvScenePart(hour,bulletin.isDay)} sky={tvSky(bulletin.code)}/>}
    {(state==='live'||old)&&bulletin&&<button type="button" className="qv-tv-open" onClick={onOpen} aria-label={weatherLabel(bulletin,old)}>
      <span className="qv-tv-tag">{old?`Tin lúc ${bulletin.time}`:'Bản tin thời tiết'}</span>
      <span className="qv-tv-temp"><SkyIcon code={bulletin.code} day={bulletin.isDay} size={22}/><b>{bulletin.temp}°</b></span>
      <span className="qv-tv-city">{bulletin.city}, {bulletin.name.toLowerCase()}</span>
      <span className="qv-tv-range">Cao {bulletin.max}°, thấp {bulletin.min}°</span>
    </button>}
    {state==='bars'&&<><span className="qv-tv-bars" aria-hidden="true">{BARS.map(color=><i key={color} style={{background:color}}/>)}</span>
      <span className="qv-tv-plate" aria-hidden="true"><RefreshCw size={13}/>Đang tải bản tin</span></>}
    {state==='off'&&<><svg className="qv-tv-snow" aria-hidden="true" focusable="false"><filter id={noise}><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter><rect width="100%" height="100%" filter={`url(#${noise})`}/></svg>
      <span className="qv-tv-plate is-off"><b aria-hidden="true"><WifiOff size={13}/>Mất sóng</b><small aria-hidden="true">Chưa tải được bản tin</small><button type="button" aria-label="Thử tải lại bản tin thời tiết" onClick={()=>{screen.current?.focus();onRetry();}}>Thử lại</button></span></>}
    </div>
    <span className="qv-sr-only" role="status">{status}</span>
  </div>;
}
/** Vẽ một khung nhiễu màu như tivi màu đời cũ mất sóng: mỗi kênh màu một hạt riêng, hạt hơi nhoè theo chiều ngang, dòng chẵn lẻ sáng tối như
 * đường quét, vài đốm sáng; độ sáng mỗi khung chỉ chập chờn rất nhẹ (trong khoảng ±5%). */
function paintNoise(image:ImageData) {
  const data=image.data,width=image.width,height=image.height,gain=.95+Math.random()*.1;
  for(let y=0;y<height;y++){
    const dim=(y%2?.8:1)*gain;let r=Math.random()*255,g=r,b=r;
    for(let x=0;x<width;x++){
      const i=(y*width+x)*4,spark=Math.random()<.015?1.35:1;
      r=r*.45+Math.random()*140;g=g*.45+Math.random()*140;b=b*.45+Math.random()*140;
      data[i]=r*dim*spark;data[i+1]=g*dim*spark;data[i+2]=b*dim*spark;data[i+3]=255;
    }
  }
}
/** Nhiễu màu lúc chuyển kênh (0,75 giây): vẽ lại khoảng 30 khung mỗi giây cho hạt nhiễu nhảy như tivi thật, kèm đường quét. Chỉ để nhìn;
 * chạy xong thì báo để gỡ. */
function TvNoise({onDone}:{onDone:()=>void}) {
  const canvas=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const element=canvas.current,context=element?.getContext('2d');
    if(!element||!context)return;
    const image=context.createImageData(element.width,element.height);let frame=0,last=-1e9;
    const paint=()=>{paintNoise(image);context.putImageData(image,0,0);};
    const loop=(time:number)=>{if(time-last>=32){last=time;paint();}frame=requestAnimationFrame(loop);};
    paint();frame=requestAnimationFrame(loop);
    return()=>cancelAnimationFrame(frame);
  },[]);
  return <span className="qv-tv-noise" aria-hidden="true" onAnimationEnd={event=>{if(event.animationName==='qv-tv-noise-clock')onDone();}}>
    <canvas ref={canvas} width={200} height={130}/>
  </span>;
}
type TvChannel=string;
/** Tivi hai kênh: Bản tin thời tiết và Đếm ngày Tết. Vừa mở trang, khi màn hình có hình lần đầu, tivi bật lên như đèn hình đời cũ: hình bung ra
 * từ một vạch sáng. Lúc chuyển kênh (0,75 giây), hình kênh cũ mất màu rồi chìm vào nhiễu màu, hình kênh mới hiện đen trắng rồi màu về sau một
 * nhịp; hình kênh cũ là bản sao chỉ để nhìn đè lên, xong thì gỡ đi. Bản tin đã có thì cứ 8 giây tự chuyển kênh; bấm núm vặn (màn hình hẹp hoặc bức tường
 * không có chỗ cho núm vặn thì bấm núm nhỏ trên nóc tivi) để tự chuyển. Không tự chuyển khi bạn chọn giảm chuyển động, khi đang dùng bàn
 * phím trong tivi, khi rê chuột lên tivi hoặc khi trang đang ẩn. Chuyển bằng tay thì trình đọc màn hình đọc tên kênh mới. */
function TvSet({weather,newYear,infos,hour}:{weather:WallData['weather'];newYear:WallData['newYear'];infos:WallData['channels'];hour:number}) {
  const channels:TvChannel[]=[...(newYear?['weather','tet']:['weather']),...infos.map(info=>info.id)],count=channels.length;
  const [index,setIndex]=useState(0),[prev,setPrev]=useState(0),[cycle,setCycle]=useState(0),[tune,setTune]=useState(0),[settled,setSettled]=useState(0),[booted,setBooted]=useState(false),[held,setHeld]=useState(false),[hover,setHover]=useState(false),[said,setSaid]=useState('');
  const reduce=useReducedMotion(),at=index%count,channel=channels[at],stable=weather.state==='live'||weather.state==='old';
  const nameOf=(item:TvChannel)=>item==='tet'?(newYear?.festive?'Mừng năm mới':'Đếm ngày Tết'):item==='weather'?'Bản tin thời tiết':infos.find(info=>info.id===item)?.name??item;
  useEffect(()=>{
    if(reduce||held||hover||count<2||!stable)return;
    const timer=window.setTimeout(()=>{if(document.visibilityState==='visible'){setPrev(index%count);setIndex((index+1)%count);setTune(value=>value+1);}else setCycle(value=>value+1);},8000);
    return()=>window.clearTimeout(timer);
  },[index,cycle,reduce,held,hover,count,stable]);
  // Hiệu ứng chạy xong (hoặc quá 1,6 giây mà chưa xong) thì gỡ hình kênh cũ.
  // Bật tivi lúc mở trang: chạy một lần, khi màn hình có hình (hết màn hình tối lúc vừa mở); đã chuyển kênh thì thôi.
  const tuning=!reduce&&tune!==settled,booting=!booted&&!reduce&&tune===0&&weather.state!=='warm';
  useEffect(()=>{if(!tuning)return;const timer=window.setTimeout(()=>setSettled(tune),1600);return()=>window.clearTimeout(timer);},[tuning,tune]);
  const turn=()=>{const to=(at+1)%count;setPrev(at);setIndex(to);setTune(value=>value+1);setSaid(`Kênh ${to+1}: ${nameOf(channels[to])}`);};
  const label=`Chuyển kênh. Đang xem ${nameOf(channel)}`;
  const screenOf=(item:TvChannel)=>{const info=infos.find(row=>row.id===item);return info?<InfoScreen info={info}/>:item==='tet'&&newYear?<TetScreen count={newYear}/>:<TvScreen state={weather.state} bulletin={weather.bulletin} hour={hour} onOpen={weather.onOpen} onRetry={weather.onRetry}/>;};
  const dots=count>1?<span className="qv-tv-dots" aria-hidden="true">{channels.map((item,n)=><i key={item} data-on={n===at||undefined}/>)}</span>:null;
  const focusIn=(target:EventTarget)=>{try{return target instanceof HTMLElement&&target.matches(':focus-visible');}catch{return false;}};
  return <div className="qv-tv" data-state={weather.state} data-channel={channel} onFocus={event=>{if(focusIn(event.target))setHeld(true);}} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node|null))setHeld(false);}} onPointerEnter={event=>{if(event.pointerType==='mouse')setHover(true);}} onPointerLeave={()=>setHover(false)}>
    <svg className="qv-tv-ant" viewBox="0 0 70 24" aria-hidden="true" focusable="false"><path d="M35 23 L13 2 M35 23 L58 4"/><circle cx="35" cy="22" r="3.5"/></svg>
    {count>1&&<button type="button" className="qv-tv-dial" aria-label={label} onClick={turn}/>}
    <div className="qv-tv-case"><div className="qv-tv-slot" data-tuning={tuning||undefined} data-boot={booting||undefined} onAnimationEnd={event=>{if(event.animationName==='qv-tv-power')setBooted(true);}}>{screenOf(channel)}
      {tuning&&<div key={'prev'+tune} className="qv-tv-prev" aria-hidden="true" inert>{screenOf(channels[prev%count])}</div>}
      {tuning&&<TvNoise key={'noise'+tune} onDone={()=>setSettled(tune)}/>}</div>
      {dots}{count>1?<button type="button" className="qv-tv-knobs" data-turn={at} aria-label={label} onClick={turn}><i/><i/><span/><span/><span/></button>:<span className="qv-tv-knobs" aria-hidden="true"><i/><i/><span/><span/><span/></span>}</div>
    <span className="qv-tv-legs" aria-hidden="true"><i/><i/></span>
    <span className="qv-sr-only" aria-live="polite">{said}</span>
  </div>;
}

/** Cửa sổ có dây phơi: bầu trời theo thời tiết, nhãn nhắc phơi hay cất đồ; chạm dây phơi để mở Giặt đồ. */
function ClotheslineWindow({weather}:{weather:WallData['weather']}) {
  const b=weather.bulletin,old=weather.state==='old',hint=weather.hint;
  const sky=!b?'plain':b.code>=51?'rain':!b.isDay?'night':b.code===0||b.code===1?'clear':'cloud';
  return <div className="qv-window" data-sky={sky}>
    <svg className="qv-win-art" viewBox="0 0 120 60" preserveAspectRatio="xMaxYMin meet" aria-hidden="true" focusable="false">
      {sky==='clear'&&<circle cx="104" cy="16" r="9" className="qv-win-sun"/>}
      {sky==='night'&&<><circle cx="104" cy="16" r="8" className="qv-win-moon"/><circle cx="108" cy="13" r="7" className="qv-win-moonc"/><circle cx="70" cy="10" r="1.2" className="qv-win-star"/><circle cx="88" cy="30" r="1" className="qv-win-star"/></>}
      {(sky==='cloud'||sky==='rain')&&<g className="qv-win-cloud"><ellipse cx="98" cy="18" rx="16" ry="7"/><ellipse cx="88" cy="14" rx="9" ry="7"/></g>}
      {sky==='rain'&&<g className="qv-win-drop">{[[70,30],[84,36],[98,30],[112,38],[76,46],[104,48]].map(([x,y])=><line key={x+'-'+y} x1={x} y1={y} x2={x-3} y2={y+8}/>)}</g>}
    </svg>
    {b?<button type="button" className="qv-win-sky" aria-label={weatherLabel(b,old)} onClick={weather.onOpen}>
      <span className="qv-win-temp"><b>{b.temp}°</b>{b.name}</span><span className="qv-win-range">{old?`Tin lúc ${b.time}`:`Cao ${b.max}°, thấp ${b.min}°`}</span>
    </button>:<div className="qv-win-sky">{weather.state==='off'
      ?<span className="qv-win-off"><span role="status">Chưa tải được thời tiết</span><button type="button" aria-label="Thử tải lại thời tiết" onClick={weather.onRetry}>Thử lại</button></span>
      :<span className="qv-win-wait" role="status">Đang xem trời</span>}</div>}
    <button type="button" className="qv-win-line" aria-label={`${hint?hint.text+'. ':''}Dây phơi đồ. Mở Giặt đồ`} onClick={weather.onLaundry}>
      {hint&&<span className="qv-win-hint" data-tone={hint.tone}>{hint.tone==='good'?<Sun size={12} aria-hidden="true"/>:<CloudRain size={12} aria-hidden="true"/>}{hint.text}</span>}
      <svg className="qv-win-rope" viewBox="0 0 180 56" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
        <path d="M-4 10 Q90 26 184 10" className="qv-rope"/>
        <g transform="translate(18 13)"><path d="M0 4 L10 0 Q14 5 18 0 L28 4 L26 13 L22 12 L22 36 L6 36 L6 12 L2 13 Z" className="qv-cloth-a"/><rect x="8" y="-2" width="3" height="7" rx="1" className="qv-peg"/><rect x="17" y="-2" width="3" height="7" rx="1" className="qv-peg"/></g>
        <g transform="translate(70 18)"><path d="M0 0 H26 L28 26 H16 L13 12 L10 26 H-2 Z" className="qv-cloth-b"/><rect x="3" y="-3" width="3" height="7" rx="1" className="qv-peg"/><rect x="20" y="-3" width="3" height="7" rx="1" className="qv-peg"/></g>
        <g transform="translate(118 17)"><rect width="30" height="32" rx="2" className="qv-cloth-c"/><path d="M0 25 H30" className="qv-cloth-stripe"/><rect x="5" y="-3" width="3" height="7" rx="1" className="qv-peg"/><rect x="22" y="-3" width="3" height="7" rx="1" className="qv-peg"/></g>
      </svg>
    </button>
  </div>;
}

/** Tờ lịch bóc: ngày dương; tuỳ chọn ghi thêm ngày âm; dịp Tết ghi tên ngày Tết. */
function TearCalendar({date,lunar,tet,note}:{date:WallData['date'];lunar:boolean;tet:boolean;note:string}) {
  const tetName=tet?date.tet:null;
  const label=`${date.weekday}, ${date.day} tháng ${date.monthNumber}${tetName?`, ${tetName}`:lunar?`, âm lịch ${date.lunar}`:''}. Mở Lịch`;
  return <div className="qv-calbox">
    <button type="button" className="qv-cal" aria-label={label} onClick={date.onOpen}><span className="qv-cal-month">{date.month}</span><b>{date.day}</b><span className="qv-cal-day">{date.weekday}</span>
      {tetName?<span className="qv-cal-lunar is-tet">{tetName}</span>:lunar?<span className="qv-cal-lunar"><span>Âm lịch</span><span>{date.lunar}</span></span>:null}</button>
    {note&&<small className="qv-cap qv-cal-note">{note}</small>}
  </div>;
}

/** Kệ gỗ treo: bốn ứng dụng của Bộ nhanh và ô Tất cả ứng dụng. */
function QuickShelf({apps,onOpen,onAll}:WallData['shelf']) {
  const shown=apps.slice(0,4);
  return <nav className="qv-shelf" aria-label="Kệ Bộ nhanh"><span className="qv-shelf-plank" aria-hidden="true"/><ul style={{'--qv-shelf-n':shown.length+1} as CSSProperties}>
    {shown.map(app=><li key={app.id}><button type="button" onClick={()=>onOpen(app.id)}><span className="qv-shelf-icon">{app.icon}</span><span className="qv-shelf-name">{app.name}</span></button></li>)}
    <li><button type="button" onClick={onAll} aria-label="Tất cả ứng dụng"><span className="qv-shelf-icon qv-shelf-all" aria-hidden="true"><LayoutGrid size={20}/></span><span className="qv-shelf-name" aria-hidden="true">Tất cả</span></button></li>
  </ul></nav>;
}

/** Bảng phấn như ở quán: món trong tủ đồ ăn nên dùng sớm và bữa hôm nay; chạm để mở Ăn uống. */
function ChalkBoard({soon,meal,onOpen}:WallData['chalk']) {
  const label=`Hôm nay ăn gì. ${soon.length?soon.map(item=>`${item.title}, ${item.note}`).join('. '):'Tủ đồ ăn chưa có món tới hạn'}. ${meal}. Mở Ăn uống`;
  return <button type="button" className="qv-chalk" aria-label={label} onClick={onOpen}>
    <span className="qv-chalk-head"><b>Hôm nay ăn gì?</b><span>{meal}</span></span>
    {soon.length?<span className="qv-chalk-list">{soon.map(item=><span key={item.title}><strong>{item.title}</strong><small>{item.note}</small></span>)}</span>
      :<span className="qv-chalk-empty">Tủ đồ ăn chưa có món tới hạn</span>}
  </button>;
}

const Blossom=()=><svg className="qv-tet-flower" viewBox="0 0 16 16" aria-hidden="true" focusable="false">{[0,72,144,216,288].map(a=><circle key={a} cx={8+3.6*Math.sin(a*Math.PI/180)} cy={8-3.6*Math.cos(a*Math.PI/180)} r="2.8" className="qv-mai-petal"/>)}<circle cx="8" cy="8" r="1.8" className="qv-mai-heart"/></svg>;
const Mai=({x,y,r=4}:{x:number;y:number;r?:number})=><g>{[0,72,144,216,288].map(a=><circle key={a} cx={x+r*0.9*Math.sin(a*Math.PI/180)} cy={y-r*0.9*Math.cos(a*Math.PI/180)} r={r*0.72} className="qv-mai-petal"/>)}<circle cx={x} cy={y} r={r*0.42} className="qv-mai-heart"/></g>;
/** Cành mai có treo hai bao lì xì, đặt ở góc trên của tivi hoặc cửa sổ trong dịp Tết. */
function MaiBranch() {
  return <svg className="qv-mai" viewBox="0 0 60 80" aria-hidden="true" focusable="false">
    <path d="M62 4 Q46 12 38 28 Q32 40 28 58 M48 10 Q56 24 52 38 M38 28 Q28 24 22 16" className="qv-mai-wood"/>
    <line x1="44" y1="17" x2="44" y2="31" className="qv-lixi-thread"/><rect x="39" y="31" width="10" height="14" rx="1.5" className="qv-lixi"/><path d="M39 36 H49" className="qv-lixi-band"/>
    <line x1="31" y1="44" x2="31" y2="54" className="qv-lixi-thread"/><rect x="26" y="54" width="10" height="14" rx="1.5" className="qv-lixi"/><path d="M26 59 H36" className="qv-lixi-band"/>
    <Mai x={56} y={8}/><Mai x={38} y={22} r={4.5}/><Mai x={53} y={40}/><Mai x={29} y={35} r={3.8}/><Mai x={21} y={15} r={3.6}/><Mai x={25} y={64} r={4.2}/>
  </svg>;
}

/** Bức tường của Xem nhanh: đồ treo theo cách bạn chọn trong bảng Tuỳ chỉnh bức tường. */
export function QuickWall({look,tet,data,onCustomize}:{look:QuickWallLook;tet:boolean;data:WallData;onCustomize?:()=>void}) {
  const {sync}=data,canh=canhOf(data.hour),start=canhStart(canh);
  const left=look.left==='zodiac'?<button type="button" className="qv-clock qv-zodiac" onClick={data.date.onOpen}
      aria-label={`Giờ ${CANH[canh]}, từ ${start} đến ${(start+2)%24} giờ. Ngày ${data.date.canChi}, âm lịch ${data.date.lunar}. Mở Lịch`}>
      <ZodiacDial hour={data.hour} minute={data.minute}/><small className="qv-cap"><b>Giờ {CANH[canh]}</b><span>ngày {data.date.canChi}</span></small></button>
    :look.left==='radio'?<RadioSet hour={data.hour} minute={data.minute} script={data.radio.script} sync={sync} onNote={data.radio.onNote}/>
    :look.left==='tally'?<TallyBoard {...data.counts} sync={sync}/>
    :<button type="button" className="qv-clock" aria-label={sync.label} onClick={sync.onOpen}><WallClock hour={data.hour} minute={data.minute}/><Caption top={sync.top} bottom={sync.bottom}/></button>;
  return <div className="qv-wallarea" data-left={look.left} data-center={look.center} data-top={look.top} data-tet={tet||undefined}>
    {onCustomize&&<button type="button" className="qv-brush" aria-label="Tuỳ chỉnh bức tường" aria-haspopup="dialog" onClick={onCustomize}><Paintbrush size={17} aria-hidden="true"/></button>}
    {tet&&<p className="qv-tet-banner"><Blossom/>Chúc mừng năm mới<Blossom/></p>}
    {look.top==='shelf'&&<QuickShelf {...data.shelf}/>}
    {look.top==='chalk'&&<ChalkBoard {...data.chalk}/>}
    <div className="qv-wall">
      {left}
      <div className="qv-wall-mid">{look.center==='window'?<ClotheslineWindow weather={data.weather}/>:<TvSet weather={data.weather} newYear={data.newYear} infos={data.channels} hour={data.hour}/>}{tet&&<MaiBranch/>}</div>
      <TearCalendar date={data.date} lunar={look.lunar} tet={tet} note={look.left==='zodiac'?`${sync.top} ${sync.bottom}`.trim():''}/>
    </div>
  </div>;
}
