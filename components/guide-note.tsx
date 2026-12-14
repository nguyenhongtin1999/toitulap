'use client';
import {Bookmark,BookOpen,Clock3,FileText,HeartPulse,House,MessageCircle,ShieldCheck,ShoppingBag,WalletCards} from 'lucide-react';
import {HOME_APP_NAME} from '../lib/app-names.mjs';
import type {Guide} from '../content/guides';
import type {EditorialGuidePresentation} from '../lib/editorial-presentation';
import {GuideEditorialPicture} from './guide-editorial-picture';

/** Category colour family, shared by the notebook tabs and the notes. */
export function guideTone(category:string){
 return category===HOME_APP_NAME||category==='Nhà ở'?'home':category.includes('Tiền')||category==='Chi tiêu'?'money':category==='Bữa ăn'?'meal':category==='Giao tiếp'?'talk':category==='Công việc'||category==='Nhớ và chuẩn bị'?'work':category==='Sức khoẻ'||category==='Sức khỏe'?'care':category==='An toàn'?'safe':category==='Giấy tờ'?'docs':'learn';
}
/** 3D sticker beside the title of a guide page: a fitting picture for the guide, else one for its topic. */
const STICKER_BY_SOURCE:Record<string,string>={'HOME-02':'/incident-art/key-v1.webp','SAFE-01':'/incident-art/fire-flood-v1.webp','FOOD-01':'/shopping-art/essentials-paper-v1.webp','HEALTH-01':'/incident-art/sick-alone-v1.webp','WORK-01':'/incident-art/late-v1.webp','WORK-02':'/incident-art/overload-v2.webp','DOC-01':'/incident-art/rent-v1.webp','TALK-01':'/roommate-art/shared-corner-v1.webp','SAFE-02':'/incident-art/scam-v1.webp','HEALTH-02':'/health-art/medicine-studio-v5.webp','SAFE-03':'/health-art/emergency-studio-v5.webp','MOVE-02':'/incident-art/vehicle-v1.webp','DOC-03':'/incident-art/phone-v1.webp','LEARN-02':'/growth-art/book-v1.webp','A12':'/library-art/nang-suat.webp','A26':'/shopping-art/essentials-paper-v1.webp','M02':'/library-art/tai-chinh.webp','R01':'/library-art/tai-chinh.webp','R03':'/moving-art/new-chapter-v1.webp','R04':'/incident-art/rent-v1.webp','R02':'/incident-art/key-v1.webp','H07':'/explore-topics/home.webp','B05':'/explore-topics/mood.webp','MIND-02':'/explore-topics/share.webp'};
const STICKER_BY_TONE:Record<string,string>={home:'/library-art/nha-cua.webp',money:'/incident-art/money-v1.webp',meal:'/library-art/nau-an.webp',talk:'/explore-topics/share.webp',work:'/task-art/work-desk-v2.webp',learn:'/growth-art/course-v1.webp',care:'/library-art/suc-khoe.webp',safe:'/incident-art/safety-sticker-v1.webp',docs:'/incident-art/lost-documents-v1.webp'};
export function guideSticker(g:{sourceId:string;category:string}){return STICKER_BY_SOURCE[g.sourceId]??STICKER_BY_TONE[guideTone(g.category)]??'/incident-art/key-v1.webp';}
const ICONS={home:House,money:WalletCards,meal:ShoppingBag,talk:MessageCircle,work:BookOpen,learn:BookOpen,care:HeartPulse,safe:ShieldCheck,docs:FileText} as const;

/** A guide pinned into the notebook: a paper note held by a strip of tape, tilted a little. */
export function GuideNote({guide:g,index,onOpen,onSave,saved}:{guide:Guide&EditorialGuidePresentation;index:number;onOpen:()=>void;onSave:()=>void;saved:boolean}){
 const tone=guideTone(g.category),Icon=ICONS[tone as keyof typeof ICONS];
 return <article className={`gn-note gn-tone-${tone} gn-tilt-${index%4}`}>
  <span className="gn-tape" aria-hidden="true"/>
  <button type="button" className="gn-open" aria-label={'Mở hướng dẫn '+g.title} onClick={onOpen}>
   <span className="gn-mark"><GuideEditorialPicture src={g.editorialImage} size={34} fallback={<Icon size={20}/>}/></span>
   <span className="gn-category">{g.category}</span>
   <strong>{g.title}</strong>
   <span className="gn-time"><Clock3 size={13} aria-hidden="true"/>{g.duration}, {g.steps.length} bước</span>
  </button>
  <button type="button" className={'gn-save'+(saved?' is-saved':'')} aria-label={(saved?'Bỏ lưu ':'Lưu ')+g.title} aria-pressed={saved} onClick={onSave}><Bookmark size={17} fill={saved?'currentColor':'none'}/></button>
 </article>;
}
