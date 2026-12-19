'use client';
import {useLayoutEffect,useRef,useState,type ReactNode,type RefObject} from 'react';
import {Check} from 'lucide-react';
import {LifeDialog} from './life-dialog';
import {LifeSyncCard} from './life-sync-card';
import type {useLifeSpace} from './use-life-space';
import {DEFAULT_WALL,WALL_CENTER,WALL_LEFT,WALL_STYLE_GROUPS,WALL_TET,WALL_TOP,isDefaultWall,lunarShort,nextTet,tetDayName,type QuickWallLook,type WallOption} from '../lib/quick-wall';

// Bảng Tuỳ chỉnh bức tường (mở bằng nút cọ sơn ở góc tường). Chia hai phần:
// Nền tường (kiểu tường theo chất liệu, trang trí ngày Tết) và Đồ trên tường (treo phía trên, bên trái, ở giữa, bên phải).
// Ảnh xem trước ở đầu bảng trình bày đúng như bức tường trên trang và đổi ngay khi chọn; mỗi lựa chọn lưu ngay trên máy, lên tài khoản khi bạn chọn Lưu vào tài khoản.

type ThumbKind=QuickWallLook['left']|QuickWallLook['center']|QuickWallLook['top']|QuickWallLook['tet']|'calendar';
/** Hình nhỏ của từng món để dễ nhận ra; chỉ để nhìn. */
function Thumb({kind}:{kind:ThumbKind}) {
  const art:Record<ThumbKind,ReactNode>={
    clock:<><circle cx="24" cy="20" r="14" className="t-rim"/><circle cx="24" cy="20" r="11" className="t-face"/><path d="M24 20 V12 M24 20 L30 23" className="t-hand"/></>,
    zodiac:<><circle cx="24" cy="20" r="15" className="t-rim"/><circle cx="24" cy="20" r="12.5" className="t-face"/><path d="M24 20 L33.4 12.1 A12.3 12.3 0 0 1 36 18.2 Z" className="t-gold"/>{Array.from({length:12},(_,n)=>{const a=(n*30+15)*Math.PI/180;return <line key={n} x1={24+Math.sin(a)*9.5} y1={20-Math.cos(a)*9.5} x2={24+Math.sin(a)*12.5} y2={20-Math.cos(a)*12.5} className="t-tick"/>;})}<path d="M24 20 L31 14" className="t-hand"/></>,
    radio:<><rect x="6" y="9" width="36" height="22" rx="5" className="t-wood"/><circle cx="16" cy="20" r="6.5" className="t-grille"/><rect x="25" y="14" width="13" height="7" rx="1.5" className="t-lcd"/><path d="M14 9 L22 2" className="t-hand"/></>,
    tally:<><rect x="5" y="5" width="38" height="30" rx="3" className="t-frame"/><rect x="8" y="8" width="32" height="24" rx="1.5" className="t-board"/><circle cx="13" cy="13" r="1.8" className="t-late"/><circle cx="13" cy="20" r="1.8" className="t-now"/><circle cx="13" cy="27" r="1.8" className="t-soon"/><path d="M17 13 H33 M17 20 H35 M17 27 H31" className="t-chalk"/></>,
    tv:<><path d="M24 9 L16 2 M24 9 L32 3" className="t-hand"/><rect x="6" y="9" width="36" height="25" rx="5" className="t-wood"/><rect x="9" y="12" width="23" height="19" rx="4" className="t-screen"/><circle cx="37" cy="16" r="2" className="t-knob"/><circle cx="37" cy="23" r="2" className="t-knob"/></>,
    window:<><rect x="7" y="4" width="34" height="32" rx="3" className="t-wframe"/><rect x="10" y="7" width="28" height="26" rx="1.5" className="t-sky"/><path d="M10 22 Q24 27 38 22" className="t-rope"/><rect x="14" y="23" width="6" height="8" rx="1" className="t-cloth-a"/><rect x="27" y="24" width="7" height="7" rx="1" className="t-cloth-c"/></>,
    none:<rect x="7" y="7" width="34" height="26" rx="4" className="t-dash"/>,
    shelf:<><path d="M8 2 L12 24 M40 2 L36 24" className="t-cord"/><rect x="9" y="12" width="7" height="8" rx="2" className="t-app1"/><rect x="18" y="12" width="7" height="8" rx="2" className="t-app2"/><rect x="27" y="12" width="7" height="8" rx="2" className="t-app3"/><rect x="5" y="21" width="38" height="4" rx="1.5" className="t-wood"/><path d="M10 31 H16 M19 31 H25 M28 31 H34" className="t-label"/></>,
    chalk:<><rect x="3" y="6" width="42" height="28" rx="3" className="t-frame"/><rect x="6" y="9" width="36" height="22" rx="1.5" className="t-board"/><path d="M10 15 H26" className="t-chalk-y"/><path d="M10 21 H32 M10 26 H28" className="t-chalk"/></>,
    auto:<><rect x="8" y="8" width="32" height="26" rx="3" className="t-paper"/><rect x="8" y="8" width="32" height="7" rx="2" className="t-red"/><circle cx="24" cy="25" r="5" className="t-gold"/></>,
    on:<><rect x="6" y="12" width="36" height="12" rx="3" className="t-red"/>{[14,24,34].map(x=><circle key={x} cx={x} cy="18" r="2.4" className="t-gold"/>)}</>,
    off:<rect x="7" y="7" width="34" height="26" rx="4" className="t-dash"/>,
    calendar:<><rect x="12" y="4" width="24" height="32" rx="3" className="t-paper"/><rect x="12" y="4" width="24" height="8" rx="2" className="t-red"/><path d="M19 22 H29 M20 29 H28" className="t-ink"/></>,
  };
  return <svg className="qv-thumb" viewBox="0 0 48 40" aria-hidden="true" focusable="false">{art[kind]}</svg>;
}

function Options<K extends ThumbKind>({name,legend,options,value,onPick,list=false}:{name:string;legend:string;options:readonly WallOption<K>[];value:K;onPick:(key:K)=>void;list?:boolean}) {
  return <fieldset className="qv-wall-set"><legend>{legend}</legend>
    <div className={list?'qv-wopts is-list':'qv-wopts'}>{options.map(option=><label key={option.key} className="qv-wopt">
      <input type="radio" name={name} value={option.key} checked={value===option.key} onChange={()=>onPick(option.key)}/>
      <Thumb kind={option.key}/><span className="qv-wopt-text"><b>{option.name}</b><small>{option.note}</small></span>
    </label>)}</div>
  </fieldset>;
}

/** Ảnh xem trước: bức tường được dựng trên một sân khấu rộng đúng bằng trang Xem nhanh và mang lớp của trang
 *  (today-hub-overlay, tv-scroll) nên cùng phông chữ, màu, lề và các quy tắc theo bề ngang trang; sau đó thu nhỏ đều bằng transform
 *  cho vừa khung (trên điện thoại thường giữ nguyên cỡ). Không dùng zoom: bức tường bị dựng rộng hơn trang làm tivi bị kéo dài,
 *  và Safari nâng cỡ chữ nhỏ lên làm dòng chữ xuống hàng. */
function WallPreview({page,children}:{page:RefObject<HTMLElement|null>;children:ReactNode}) {
  const frame=useRef<HTMLDivElement>(null),stage=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
    const box=frame.current,set=stage.current,host=page.current,room=set?.querySelector<HTMLElement>('.qv-room');
    if(!box||!set||!room)return;
    const fit=()=>{
      set.style.width=(host?.clientWidth||box.clientWidth)+'px';
      const width=room.offsetWidth,height=room.offsetHeight,space=box.clientWidth;
      if(!width||!height||!space)return;
      const scale=Math.min(1,space/width,Math.max(150,(host?.clientHeight||window.innerHeight)*.4)/height);
      set.style.transform=`translate(${(space-width*scale)/2-room.offsetLeft*scale}px,${-room.offsetTop*scale}px) scale(${scale})`;
      box.style.height=height*scale+'px';
    };
    fit();
    if(typeof ResizeObserver==='undefined')return;
    const observer=new ResizeObserver(fit);
    for(const element of [box,room,host])if(element)observer.observe(element);
    return ()=>observer.disconnect();
  },[page]);
  return <div className="qv-wall-preview" aria-hidden="true" inert><div ref={frame} className="qv-wall-frame"><div ref={stage} className="today-hub-overlay qv-wall-stage"><div className="tv-scroll qv-scroll">{children}</div></div></div></div>;
}

const dmy=(day:string)=>`${Number(day.slice(8,10))}/${Number(day.slice(5,7))}/${day.slice(0,4)}`;
const weekdayOf=(day:string)=>new Intl.DateTimeFormat('vi-VN',{weekday:'long',timeZone:'UTC'}).format(new Date(day+'T12:00:00Z'));

export function QuickWallCustomize({look,today,preview,page,space,error,onChange,onClose}:{look:QuickWallLook;today:string;preview:ReactNode;page:RefObject<HTMLElement|null>;space:ReturnType<typeof useLifeSpace>;error:string;onChange:(next:QuickWallLook)=>void;onClose:()=>void}) {
  const [note,setNote]=useState('');
  const set=<K extends keyof QuickWallLook>(key:K,value:QuickWallLook[K])=>{onChange({...look,[key]:value});setNote('');};
  const tetToday=tetDayName(today),tet=nextTet(today);
  const tetNote=tetToday?`Hôm nay là ${tetToday}.`:tet?`Tết ${tet.name} rơi vào ${weekdayOf(tet.day)}, ${dmy(tet.day)}.`:'';
  return <LifeDialog title="Tuỳ chỉnh bức tường" onClose={onClose} scrollBody className="qv-custom-dialog qv-wall-dialog" footer={<div className="life-actions">
    <button type="button" className="life-secondary" disabled={isDefaultWall(look)} onClick={()=>{onChange(DEFAULT_WALL);setNote('Đã đặt lại bức tường như ban đầu.');}}>Đặt lại</button>
    <button type="button" className="life-primary" onClick={onClose}>Xong</button>
  </div>}>
    <WallPreview page={page}>{preview}</WallPreview>
    <div className="qv-wall-scroll">
    <p className="life-caption">Chọn nền tường và đồ treo trên tường. Thông tin trên trang giữ nguyên; mỗi lựa chọn hiện ngay ở hình trên.</p>

    <h3 className="qv-wall-part">Nền tường</h3>
    <fieldset className="qv-wall-set"><legend>Kiểu tường</legend>
      {WALL_STYLE_GROUPS.map(group=><div key={group.title} className="qv-swatch-group"><p aria-hidden="true">{group.title}</p><div className="qv-swatches" role="presentation">
        {group.styles.map(style=><label key={style.key} className="qv-swatch" data-wall={style.key}>
          <input type="radio" name="qv-wall-style" value={style.key} checked={look.style===style.key} onChange={()=>set('style',style.key)} aria-describedby={'qv-wall-note-'+style.key}/>
          <span className="qv-swatch-tile" aria-hidden="true">{look.style===style.key&&<i><Check size={13} strokeWidth={3}/></i>}</span>
          <b>{style.name}</b><small id={'qv-wall-note-'+style.key}>{style.note}</small>
        </label>)}
      </div></div>)}
    </fieldset>
    <Options name="qv-wall-tet" legend="Trang trí ngày Tết" options={WALL_TET} value={look.tet} onPick={key=>set('tet',key)} list/>
    {tetNote&&<p className="qv-wall-hint">{tetNote}</p>}

    <h3 className="qv-wall-part">Đồ trên tường</h3>
    <Options name="qv-wall-top" legend="Treo phía trên" options={WALL_TOP} value={look.top} onPick={key=>set('top',key)}/>
    {look.top==='shelf'&&<p className="qv-wall-hint">Khi treo kệ, khối Bộ nhanh ở cuối trang được bỏ để trang ngắn lại.</p>}
    <Options name="qv-wall-left" legend="Bên trái" options={WALL_LEFT} value={look.left} onPick={key=>set('left',key)}/>
    <Options name="qv-wall-center" legend="Ở giữa" options={WALL_CENTER} value={look.center} onPick={key=>set('center',key)}/>
    <fieldset className="qv-wall-set"><legend>Bên phải</legend>
      <div className="qv-wopts is-list"><div className="qv-wopt is-fixed"><Thumb kind="calendar"/><span className="qv-wopt-text"><b>Tờ lịch</b><small>Luôn có trên tường, chạm để mở Lịch</small></span></div></div>
      <label className="qv-wall-switch"><span><b>Ghi thêm ngày âm</b><small>Hôm nay là ngày {lunarShort(today)} âm lịch</small></span><input type="checkbox" role="switch" checked={look.lunar} onChange={event=>set('lunar',event.target.checked)}/></label>
    </fieldset>

    {error&&<p className="qv-areas-note" role="alert">{error}</p>}
    <LifeSyncCard space={space} what="cách bày bức tường" stored="Kiểu tường và đồ treo trên tường" notify={setNote}/>
    <p className="life-caption qv-custom-note" role="status" aria-live="polite">{note}</p>
    </div>
  </LifeDialog>;
}
