'use client';
import {useEffect,useState} from 'react';
import Image from 'next/image';
import {Search,X,ChevronRight,ArrowRight,Home,Bookmark,BookOpen,Briefcase,Heart,Footprints,CloudRain,Plane,WashingMachine,PartyPopper,Shirt,type LucideIcon} from 'lucide-react';
import {searchClothing} from '../lib/clothing-os.mjs';
import type {ClothingGuide,ClothingLook,ClothingView} from '../content/clothing-catalog';

type App={id:Exclude<ClothingView,'home'>;title:string;note:string;Icon:LucideIcon;tone:string};
type Kind='all'|'look'|'guide'|'app';
type Row={kind:'look'|'guide'|'app';id:string;title:string;note:string};

/** Gợi ý tìm nhanh: mỗi nhãn có icon và màu riêng; q là từ khóa thật sự được tìm. */
export const CLOTHING_FIND_SUGGEST:{label:string;q:string;Icon:LucideIcon;tone:string}[]=[
 {label:'Đi làm',q:'đi làm',Icon:Briefcase,tone:'blue'},
 {label:'Hẹn gặp',q:'hẹn gặp',Icon:Heart,tone:'pink'},
 {label:'Giày',q:'giày',Icon:Footprints,tone:'orange'},
 {label:'Trời mưa',q:'mưa',Icon:CloudRain,tone:'teal'},
 {label:'Du lịch',q:'du lịch',Icon:Plane,tone:'green'},
 {label:'Giặt đồ',q:'giặt',Icon:WashingMachine,tone:'mint'},
 {label:'Dự tiệc',q:'tiệc',Icon:PartyPopper,tone:'violet'},
 {label:'Denim',q:'denim',Icon:Shirt,tone:'indigo'},
];
const KINDS:{id:Kind;label:string}[]=[{id:'all',label:'Tất cả'},{id:'look',label:'Outfit'},{id:'guide',label:'Cẩm nang'},{id:'app',label:'Công cụ'}];
const KIND_LABEL={look:'Outfit',guide:'Cẩm nang',app:'Công cụ'} as const;
const STEP=8;

export function ClothingFind({query,onQuery,looks,guides,apps,onLook,onGuide,onApp}:{query:string;onQuery:(q:string)=>void;looks:ClothingLook[];guides:ClothingGuide[];apps:App[];onLook:(l:ClothingLook)=>void;onGuide:(g:ClothingGuide)=>void;onApp:(id:App['id'])=>void}){
 const [kind,setKind]=useState<Kind>('all'),[limit,setLimit]=useState(STEP);
 useEffect(()=>{setKind('all');setLimit(STEP);},[query]);
 const q=query.trim();
 const all=q?searchClothing(q,looks,guides,apps) as Row[]:[];
 const count=(k:Kind)=>k==='all'?all.length:all.filter(r=>r.kind===k).length;
 const active=kind!=='all'&&count(kind)===0?'all':kind,rows=active==='all'?all:all.filter(r=>r.kind===active),shown=rows.slice(0,limit);
 const chips=(list:typeof CLOTHING_FIND_SUGGEST)=><div className="cf-chips">{list.map(t=><button type="button" key={t.label} data-tone={t.tone} onClick={()=>onQuery(t.q)}><span aria-hidden="true"><t.Icon size={14}/></span>{t.label}</button>)}</div>;
 const open=(r:Row)=>{if(r.kind==='look'){const l=looks.find(x=>x.id===r.id);if(l)onLook(l);}else if(r.kind==='guide'){const g=guides.find(x=>x.id===r.id);if(g)onGuide(g);}else onApp(r.id as App['id']);};
 return <div className="clothing-find">
  <label className="cf-field"><Search size={19} aria-hidden="true"/><input autoFocus type="search" enterKeyHint="search" aria-label="Từ khóa trong Mặc gì" placeholder="Outfit, denim, đồ len, đi làm…" value={query} onChange={e=>onQuery(e.target.value)}/>{query&&<button type="button" className="cf-clear" aria-label="Xoá từ khóa" onClick={()=>onQuery('')}><X size={16}/></button>}</label>
  {!q?<>
   <section className="cf-block" aria-label="Gợi ý tìm nhanh"><div className="cf-head"><strong>Gợi ý tìm nhanh</strong><span>Gõ không dấu cũng được</span></div>{chips(CLOTHING_FIND_SUGGEST)}</section>
   <section className="cf-block" aria-label="Outfit để bắt đầu"><div className="cf-head"><strong>Outfit để bắt đầu</strong><span>{looks.length} bộ</span></div>
    <div className="cf-looks">{looks.map(l=><button type="button" key={l.id} onClick={()=>onLook(l)}><span className="cf-look-img"><Image unoptimized src={l.image} alt="" width={240} height={300} loading="lazy" draggable={false}/></span><small>{l.style}</small><strong>{l.title}</strong></button>)}</div>
   </section>
   <section className="cf-block" aria-label="Mở nhanh công cụ"><div className="cf-head"><strong>Mở nhanh</strong><span>{apps.length} công cụ</span></div>
    <div className="cf-apps">{apps.map(({id,title,Icon,tone})=><button type="button" key={id} data-tone={tone} onClick={()=>onApp(id)}><span aria-hidden="true"><Icon size={17}/></span>{title}</button>)}</div>
   </section>
  </>:<section className="cf-block cf-results" aria-label="Kết quả tìm trong Mặc gì">
   <div className="cf-head"><strong>Kết quả cho “{q}”</strong><span aria-live="polite">{all.length} mục</span></div>
   {all.length>0&&<div className="cf-filters" role="group" aria-label="Lọc tìm kiếm">{KINDS.filter(k=>k.id==='all'||count(k.id)>0).map(k=><button type="button" key={k.id} aria-pressed={active===k.id} onClick={()=>{setKind(k.id);setLimit(STEP);}}>{k.label}<span>{count(k.id)}</span></button>)}</div>}
   {shown.length>0?<ul className="cf-list">{shown.map(r=>{const l=r.kind==='look'?looks.find(x=>x.id===r.id):undefined,g=r.kind==='guide'?guides.find(x=>x.id===r.id):undefined,a=r.kind==='app'?apps.find(x=>x.id===r.id):undefined,AppIcon=a?.Icon;return <li key={r.kind+'-'+r.id}><button type="button" onClick={()=>open(r)}>
    <span className="cf-thumb" data-kind={r.kind} data-tone={a?.tone}>{l?<Image unoptimized src={l.image} alt="" width={112} height={140} loading="lazy" draggable={false}/>:AppIcon?<AppIcon size={20}/>:<BookOpen size={20}/>}</span>
    <span className="cf-text"><small data-kind={r.kind}>{KIND_LABEL[r.kind]}{l?' · '+l.style:g?.category?' · '+g.category:''}</small><strong>{r.title}</strong><span>{r.note}</span></span>
    <ChevronRight size={17} aria-hidden="true"/></button></li>;})}</ul>
   :<div className="cf-empty"><strong>Chưa thấy kết quả cho “{q}”</strong><p>Thử từ ngắn hơn, hoặc chọn một gợi ý:</p>{chips(CLOTHING_FIND_SUGGEST.slice(0,4))}</div>}
   {rows.length>shown.length&&<button type="button" className="cf-more" onClick={()=>setLimit(n=>n+STEP)}>Xem thêm {Math.min(STEP,rows.length-shown.length)} kết quả</button>}
  </section>}
 </div>;
}

type SwitchView=ClothingView;
/** Nhóm trang và màu riêng của từng trang trong bảng Chuyển hướng trang. */
export const CLOTHING_SWITCH_GROUPS:{title:string;ids:App['id'][]}[]=[
 {title:'Chọn cách mặc',ids:['looks','mix','occasion','palette']},
 {title:'Tủ đồ & chăm sóc',ids:['capsule','care','prepare']},
 {title:'Đọc & lưu lại',ids:['guides','saved']},
];
export const CLOTHING_SWITCH_TONE:Record<App['id'],string>={looks:'blue',mix:'pink',occasion:'teal',palette:'violet',capsule:'indigo',care:'mint',prepare:'orange',guides:'yellow',saved:'coral'};

export function ClothingSwitch({view,apps,meta,onOpen}:{view:SwitchView;apps:App[];meta:Partial<Record<SwitchView,string>>;onOpen:(v:SwitchView)=>void}){
 const app=(id:App['id'])=>apps.find(a=>a.id===id);
 const current=view==='home'?undefined:app(view as App['id']);
 const CurrentIcon=current?.Icon||Home;
 return <div className="clothing-find csw-switch">
  <section className="csw-current" data-tone={current?CLOTHING_SWITCH_TONE[current.id]:'yellow'} aria-label="Trang đang xem">
   <span className="csw-current-icon" aria-hidden="true"><CurrentIcon size={22}/></span>
   <span className="csw-current-text"><small>Đang xem</small><strong>{current?.title||'Trang chính'}</strong><span>{current?.note||'Gu hôm nay, lookbook và lối tắt'}</span></span>
   {view!=='home'&&<button type="button" className="csw-home" onClick={()=>onOpen('home')}><Home size={15} aria-hidden="true"/>Trang chính</button>}
  </section>
  {CLOTHING_SWITCH_GROUPS.map(g=><section className="csw-group" key={g.title} aria-label={g.title}>
   <div className="cf-head"><strong>{g.title}</strong><span>{g.ids.length} trang</span></div>
   <div className="csw-grid">{g.ids.map(id=>{const a=app(id);if(!a)return null;const Icon=id==='saved'?Bookmark:a.Icon,on=view===id;return <button type="button" key={id} data-tone={CLOTHING_SWITCH_TONE[id]} aria-current={on?'page':undefined} onClick={()=>onOpen(id)}>
    <span className="csw-icon" aria-hidden="true"><Icon size={19}/></span>
    <span className="csw-text"><strong>{a.title}</strong><small>{a.note}</small></span>
    <span className="csw-meta">{on?<em>Đang xem</em>:meta[id]?<>{meta[id]}</>:null}<ArrowRight size={15} aria-hidden="true"/></span>
   </button>;})}</div>
  </section>)}
  <p className="csw-note">Chuyển trang không xoá bản phối, tủ đồ hay mục đã lưu.</p>
 </div>;
}
