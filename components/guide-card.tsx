'use client';
import {cmsStepKey} from '../lib/guide-cms';
import {HOME_APP_NAME} from '../lib/app-names.mjs';
import {Bookmark,BookOpen,Clock3,FileText,HeartPulse,House,MessageCircle,ShieldCheck,ShoppingBag,WalletCards} from 'lucide-react';
import type {Guide} from '../content/guides';
import type {EditorialGuidePresentation} from '../lib/editorial-presentation';
import {GuideEditorialPicture} from './guide-editorial-picture';

const guideVisual=(topic:string)=>topic===HOME_APP_NAME?{Icon:House,tone:'home'}:topic.includes('Tiền')||topic==='Chi tiêu'?{Icon:WalletCards,tone:'money'}:topic==='Bữa ăn'?{Icon:ShoppingBag,tone:'meal'}:topic==='Giao tiếp'?{Icon:MessageCircle,tone:'talk'}:topic==='Sức khoẻ'?{Icon:HeartPulse,tone:'care'}:topic==='An toàn'?{Icon:ShieldCheck,tone:'safe'}:topic==='Giấy tờ'?{Icon:FileText,tone:'docs'}:{Icon:BookOpen,tone:'learn'};

export function GuideCard({guide:g,onOpen,onSave,saved=false,preview=false,checks}:{guide:Guide&EditorialGuidePresentation;onOpen:()=>void;onSave?:()=>void;saved?:boolean;preview?:boolean;checks?:string[]}){
 const {Icon,tone}=guideVisual(g.category),checked=checks?g.steps.filter((text,i)=>checks.includes(g.cmsDocument?cmsStepKey(g.cmsDocument.steps[i].id,text):String(i))).length:undefined;
 return <article className={'life-guide-card topic-'+tone}><button type="button" className="life-guide-open" aria-label={'Mở hướng dẫn '+g.title} onClick={onOpen}><span className="life-guide-symbol"><GuideEditorialPicture src={g.editorialImage} size={40} fallback={<Icon size={27}/>}/></span><div className="guide-card-copy"><span className="life-guide-category">{g.category}</span><h3>{g.title}</h3><span className="guide-card-time"><Clock3 size={14}/>{g.duration}<span>· {g.steps.length} bước</span></span>{(preview||g.editorialHint)&&<p className="guide-card-preview">{g.editorialHint||g.summary[0]}</p>}{checked!==undefined&&<span className="guide-card-progress">{checked}/{g.steps.length} bước đã đánh dấu</span>}</div></button>{onSave&&<button type="button" className={'life-guide-bookmark'+(saved?' is-saved':'')} aria-label={(saved?'Bỏ lưu ':'Lưu ')+g.title} aria-pressed={saved} onClick={onSave}><Bookmark size={18} fill={saved?'currentColor':'none'}/></button>}</article>;
}
