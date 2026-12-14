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
