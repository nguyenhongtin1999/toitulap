'use client';
// Xem nhanh, bản thử Mẫu 100.4.72.19 "Bức tường thông tin": phía trên mặt bàn là bức tường có đồng hồ, chiếc tivi cũ
// phát bản tin thời tiết và tờ lịch. Tivi cho biết tình trạng bản tin bằng hình quen thuộc: vừa mở thì màn hình tối,
// tải lâu hơn khoảng một giây thì hiện sọc màu, không tải được thì hiện nhiễu sóng kèm nút Thử lại.
// Tranh chỉ để nhìn (aria-hidden); chữ, nút và trạng thái là HTML nên trình đọc màn hình đọc được.
import {useRef} from 'react';
import {CloudDrizzle,CloudFog,CloudLightning,CloudMoon,CloudRain,CloudSun,Moon,RefreshCw,Snowflake,Sun,WifiOff} from 'lucide-react';

export type TvState='warm'|'bars'|'off'|'old'|'live';
export type TvBulletin={city:string;temp:number;code:number;isDay:boolean;max:number;min:number;name:string;time:string};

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

/** Màn hình tivi. Khung màn hình luôn giữ nguyên nên bấm Thử lại thì tiêu điểm chuyển về màn hình, không bị mất. */
function TvScreen({state,bulletin,onOpen,onRetry}:{state:TvState;bulletin:TvBulletin|null;onOpen:()=>void;onRetry:()=>void}) {
  const screen=useRef<HTMLDivElement>(null);
  const status=state==='off'?'Mất sóng. Chưa tải được bản tin thời tiết.':state==='bars'?'Đang tải bản tin thời tiết.':state==='warm'?'Đang mở bản tin thời tiết.':'';
  const old=state==='old';
  return <div ref={screen} className="qv-tv-screen" tabIndex={-1}>
    {(state==='live'||old)&&bulletin&&<button type="button" className="qv-tv-open" onClick={onOpen}
      aria-label={`Bản tin thời tiết ${bulletin.city}: ${bulletin.temp} độ, ${bulletin.name.toLowerCase()}, cao ${bulletin.max} độ, thấp ${bulletin.min} độ${old?`. Tin lúc ${bulletin.time}`:''}. Mở Tiện ích để xem chi tiết hoặc đổi thành phố`}>
      <span className="qv-tv-tag">{old?`Tin lúc ${bulletin.time}`:'Bản tin thời tiết'}</span>
      <span className="qv-tv-temp"><SkyIcon code={bulletin.code} day={bulletin.isDay} size={22}/><b>{bulletin.temp}°</b></span>
      <span className="qv-tv-city">{bulletin.city}, {bulletin.name.toLowerCase()}</span>
      <span className="qv-tv-range">Cao {bulletin.max}°, thấp {bulletin.min}°</span>
    </button>}
    {state==='bars'&&<><span className="qv-tv-bars" aria-hidden="true">{BARS.map(color=><i key={color} style={{background:color}}/>)}</span>
      <span className="qv-tv-plate" aria-hidden="true"><RefreshCw size={13}/>Đang tải bản tin</span></>}
    {state==='off'&&<><svg className="qv-tv-snow" aria-hidden="true" focusable="false"><filter id="qv-tv-noise"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter><rect width="100%" height="100%" filter="url(#qv-tv-noise)"/></svg>
      <span className="qv-tv-plate is-off"><b aria-hidden="true"><WifiOff size={13}/>Mất sóng</b><small aria-hidden="true">Chưa tải được bản tin</small><button type="button" aria-label="Thử tải lại bản tin thời tiết" onClick={()=>{screen.current?.focus();onRetry();}}>Thử lại</button></span></>}
    <span className="qv-sr-only" role="status">{status}</span>
  </div>;
}

/** Bức tường của Xem nhanh: đồng hồ (giờ cập nhật, đồng bộ), tivi phát bản tin thời tiết, tờ lịch. */
export function QuickWall({hour,minute,clockTop,clockBottom,clockLabel,onClock,tv,bulletin,onWeather,onRetry,month,day,weekday,calendarLabel,onCalendar}:{
  hour:number;minute:number;clockTop:string;clockBottom:string;clockLabel:string;onClock:()=>void;
  tv:TvState;bulletin:TvBulletin|null;onWeather:()=>void;onRetry:()=>void;
  month:string;day:string;weekday:string;calendarLabel:string;onCalendar:()=>void;
}) {
  return <div className="qv-wall">
    <button type="button" className="qv-clock" aria-label={clockLabel} onClick={onClock}><WallClock hour={hour} minute={minute}/><small><span>{clockTop}</span>{clockBottom&&<span>{clockBottom}</span>}</small></button>
    <div className="qv-tv" data-state={tv}>
      <svg className="qv-tv-ant" viewBox="0 0 70 24" aria-hidden="true" focusable="false"><path d="M35 23 L13 2 M35 23 L58 4"/><circle cx="35" cy="22" r="3.5"/></svg>
      <div className="qv-tv-case"><TvScreen state={tv} bulletin={bulletin} onOpen={onWeather} onRetry={onRetry}/><span className="qv-tv-knobs" aria-hidden="true"><i/><i/><span/><span/><span/></span></div>
      <span className="qv-tv-legs" aria-hidden="true"><i/><i/></span>
    </div>
    <button type="button" className="qv-cal" aria-label={calendarLabel} onClick={onCalendar}><span className="qv-cal-month">{month}</span><b>{day}</b><span className="qv-cal-day">{weekday}</span></button>
  </div>;
}
