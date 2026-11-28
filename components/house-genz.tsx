import {GuideEditorialPicture} from './guide-editorial-picture';
import type {EditorialGuidePresentation} from '../lib/editorial-presentation';
import Image from 'next/image';
import {ArrowRight,ArrowUpRight,Bookmark,ChevronRight} from 'lucide-react';
import {HOUSE_APPS,HOUSE_LOOKS,HOUSE_SPACES,HOUSE_OBJECTS,type HouseLook,type HouseGuide} from '../content/house-catalog';
import type {HouseSpace,HouseView} from '../lib/house-types';
import {HouseItemArt,HouseRoomArt,HouseSticker,HouseDecorObjectArt,type HouseArtKind} from './house-genz-art';

export function HouseGenZHero({space,onDecor,onClean}:{space:HouseSpace;onDecor:()=>void;onClean:()=>void}){
 const room=HOUSE_SPACES.find(item=>item.id===space)||HOUSE_SPACES[0];
 return <header className="house-genz-hero"><div className="house-genz-hero-top"><span className="house-genz-tag">GÓC SỐNG CỦA BẠN</span><span>{HOUSE_SPACES.length} góc để chọn</span></div><div className="house-genz-hero-focus"><div className="house-genz-hero-copy"><h2>Góc nhỏ.<br/>Gu riêng<span>.</span></h2><p>Một góc đẹp hơn,<br/>một việc nhẹ hơn.</p><span className="house-genz-room-label">{room.title}</span></div><div className="house-genz-hero-scene" key={space}><HouseRoomArt space={space}/><HouseSticker/></div></div><div className="house-genz-hero-actions"><button type="button" className="house-primary" onClick={onDecor}>Thử góc decor<ArrowRight size={17}/></button><button type="button" className="house-secondary" onClick={onClean}>Dọn một vùng</button></div></header>;
}

export function HouseGenZSpaces({space,allRooms,onPick}:{space:HouseSpace;allRooms:boolean;onPick:(space:HouseSpace)=>void}){
 return <div className="house-room-tabs house-genz-spaces" aria-label="Chọn khu vực">{HOUSE_SPACES.map(room=>{const looks=HOUSE_LOOKS.filter(look=>look.space===room.id);return <button type="button" key={room.id} aria-label={'Chọn '+room.title+' · '+looks.length+' ý tưởng'} aria-pressed={!allRooms&&space===room.id} onClick={()=>onPick(room.id)}><Image unoptimized src={looks[0].image} alt={looks[0].alt} width={112} height={84}/><span><strong>{room.title}</strong><small>{looks.length} ý tưởng</small></span></button>;})}</div>;
}

export function HouseGenZDecor({look,pinned,onOpen,onPin,onStudio}:{look:HouseLook;pinned:boolean;onOpen:(look:HouseLook)=>void;onPin:()=>void;onStudio:()=>void}){
 return <section className="house-genz-decor" aria-label="Góc decor đang chọn"><div className="house-genz-decor-top"><span className="house-genz-tag">ĐỒ QUEN. GÓC MỚI.</span><button type="button" className="house-genz-pin" aria-label={(pinned?'Bỏ ghim ':'Ghim ')+look.title} aria-pressed={pinned} onClick={onPin}><Bookmark size={18} fill={pinned?'currentColor':'none'}/></button></div><div className="house-genz-decor-focus"><button type="button" className="house-genz-decor-photo" aria-label={'Xem decor '+look.title} onClick={()=>onOpen(look)}><Image unoptimized src={look.image} alt={look.alt} width={320} height={240} priority/></button><div><span className="house-kicker">{look.style}</span><h3>{look.title}</h3><p>{look.note}</p><button type="button" onClick={()=>onOpen(look)}>Xem cách bắt đầu<ArrowUpRight size={15}/></button></div></div><button type="button" className="house-genz-studio-link" onClick={onStudio}>Thử màu và món trong Studio<ChevronRight size={17}/></button></section>;
}

export function HouseGenZLookStrip({looks,onOpen}:{looks:HouseLook[];onOpen:(look:HouseLook)=>void}){
 return <div className="house-look-rail house-genz-look-strip" aria-label="Thêm góc decor">{looks.map(look=><button type="button" key={look.id} aria-label={'Xem decor '+look.title} onClick={()=>onOpen(look)}><Image unoptimized src={look.image} alt={look.alt} width={160} height={120}/><span><strong>{look.room}</strong><small>{look.style}</small></span></button>)}</div>;
}

export function HouseGenZApps({onNavigate}:{onNavigate:(view:HouseView)=>void}){
 const main=['decor','clean','organize','essentials'] as const,primary=main.flatMap(id=>HOUSE_APPS.filter(app=>app.id===id)),other=HOUSE_APPS.filter(app=>!main.some(id=>id===app.id));
 return <div className="house-genz-tools"><div className="house-genz-tool-grid">{primary.map(app=><button type="button" key={app.id} className={'tool-'+app.id} aria-label={'Mở '+app.title+' · '+app.note} onClick={()=>onNavigate(app.id)}><HouseItemArt kind={app.id}/><span><strong>{app.title}</strong><small>{app.note}</small></span><ArrowUpRight size={15}/></button>)}</div><div className="house-app-grid house-genz-mini-apps">{other.map(app=><button type="button" key={app.id} aria-label={'Mở '+app.title+' · '+app.note} onClick={()=>onNavigate(app.id)}><HouseItemArt kind={app.id}/><span>{app.title}</span></button>)}</div></div>;
}

const guideArt=(guide:HouseGuide):HouseArtKind=>guide.category==='Vệ sinh'?'clean':guide.category==='Sắp xếp'?'organize':guide.category==='Đồ dùng'?'essentials':guide.category==='Decor'?'decor':'guides';
export function HouseGenZGuides({guides,onOpen}:{guides:(HouseGuide&EditorialGuidePresentation)[];onOpen:(guide:HouseGuide)=>void}){
 return <div className="house-guide-list house-genz-guide-grid">{guides.map(guide=><button type="button" key={guide.id} data-house-topic={guide.category} aria-label={'Xem cẩm nang '+guide.title} onClick={()=>onOpen(guide)}><div className="house-genz-guide-top"><GuideEditorialPicture src={guide.editorialImage} fallback={<HouseItemArt kind={guideArt(guide)}/>}/><span className="house-kicker">{guide.category}</span></div><strong>{guide.title}</strong><span>{guide.editorialHint||guide.note}</span><small>{guide.steps.length} bước<ArrowUpRight size={15}/></small></button>)}</div>;
}

export function HouseGenZPlanBanner({kind,room}:{kind:'clean'|'organize';room:string}){
 return <div className={'house-genz-plan-banner plan-'+kind}><div><span className="house-genz-tag">{room}</span><strong>{kind==='clean'?<>Dọn nhẹ.<br/>Từng góc.</>:<>Sắp gọn.<br/>Dễ lấy.</>}</strong></div><HouseItemArt kind={kind}/><HouseSticker kind={kind}/></div>;
}

export function HouseGenZSectionHeading({kind,space,kicker,title,note}:{kind:HouseArtKind;space:HouseSpace;kicker:string;title:string;note:string}){
 return <header className={'house-heading house-genz-section-heading heading-'+kind}>
  <span className="house-kicker">{kicker}</span>
  <div className="house-genz-heading-focus"><h2>{title}</h2><span className="house-genz-heading-art" aria-hidden="true">{kind==='clean'||kind==='organize'?<HouseRoomArt space={space}/>:<HouseItemArt kind={kind}/>}</span></div>
  <p>{note}</p>
 </header>;
}

export function HouseGenZProgress({title,checked,total}:{title:string;checked:number;total:number}){
 const percentage=total>0?Math.max(0,Math.min(100,checked/total*100)):0;
 return <div className="house-genz-step-progress" role="progressbar" aria-label={title+' · bước đã đánh dấu'} aria-valuemin={0} aria-valuemax={total} aria-valuenow={checked}>
  <span className="house-genz-progress-ring" aria-hidden="true"><svg viewBox="0 0 64 64" fill="none" focusable="false"><circle cx="32" cy="32" r="26" stroke="var(--hg-line)" strokeWidth="5"/><circle cx="32" cy="32" r="26" stroke="var(--hg-blue)" strokeWidth="5" pathLength="100" strokeDasharray={percentage+' 100'} transform="rotate(-90 32 32)"/></svg><strong>{checked}/{total}</strong></span>
  <span><strong>{checked}/{total} bước đã đánh dấu</strong><small>Bạn tự ghi</small></span>
 </div>;
}

export function HouseGenZObjects({objects,selected,onToggle}:{objects:typeof HOUSE_OBJECTS;selected:string[];onToggle:(id:string)=>void}){
 return <div className="house-object-list house-genz-object-grid">{objects.map(object=><label key={object.id} className="house-genz-object-card" data-house-selected={selected.includes(object.id)}>
  <input type="checkbox" aria-label={'Chọn '+object.name} checked={selected.includes(object.id)} onChange={()=>onToggle(object.id)}/>
  <HouseDecorObjectArt id={object.id}/><span><strong>{object.name}</strong><span>{object.note}</span></span>
 </label>)}</div>;
}

export function HouseGenZGuideCover({guide}:{guide:HouseGuide&EditorialGuidePresentation}){
 return <section className="house-genz-guide-cover" data-house-topic={guide.category}>
  <div><span className="house-kicker">{guide.category}</span><p>{guide.editorialHint||guide.note}</p><span className="house-genz-guide-count">{guide.steps.length} bước</span></div><GuideEditorialPicture src={guide.editorialImage} fallback={<HouseItemArt kind={guideArt(guide)}/>}/>
 </section>;
}
