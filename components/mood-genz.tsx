import type {ReactNode} from 'react';
import {ArrowUpRight,ArrowRight,Check} from 'lucide-react';
import {MOODS,MOOD_TOOLS,type MoodView,type MoodTool,type MoodGuide} from '../content/mood-catalog';
import type {MoodMoment} from '../content/mood-moments';
import {MoodToolArt,MoodFeelingArt,MoodSticker} from './mood-genz-art';

export function MoodGenZHero({utilities}:{utilities?:ReactNode}){
 return <header className="mood-welcome mood-genz-welcome"><div className="mood-genz-welcome-top"><span className="mood-genz-tag">GÓC NHẸ LÒNG</span>{utilities}</div><div className="mood-genz-welcome-focus"><div><h2>Chậm<br/>một nhịp<span>.</span></h2><p>Không cần phải luôn vui.<br/>Lúc này, bạn thế nào?</p></div><div className="mood-genz-welcome-art"><MoodToolArt id="home"/><MoodSticker/></div></div></header>;
}

export function MoodGenZFeelings({selected,onToggle}:{selected:string[];onToggle:(id:string)=>void}){
 return <section className="mood-feeling-picker mood-genz-feelings" aria-label="Chọn cảm xúc lúc này"><div className="mood-genz-feeling-top"><span>Lúc này mình đang…</span><small>Chọn nhiều hoặc bỏ qua</small></div><div className="mood-feeling-grid">{MOODS.map(mood=><button type="button" key={mood.id} aria-label={mood.label} aria-pressed={selected.includes(mood.id)} onClick={()=>onToggle(mood.id)}><span className="mood-genz-feeling-object"><MoodFeelingArt id={mood.id}/></span><strong>{mood.label}</strong><span className="mood-genz-feeling-check" aria-hidden="true">{selected.includes(mood.id)&&<Check size={12}/>}</span></button>)}</div></section>;
}

export function MoodGenZHeading({id,kicker,title,note,utilities}:{id:MoodView;kicker:string;title:string;note:string;utilities?:ReactNode}){
 return <header className={'mood-page-heading mood-genz-heading heading-'+id}><div className="mood-genz-heading-top"><span className="mood-genz-tag">{kicker}</span>{utilities}</div><div><h2>{title}</h2><p>{note}</p></div><div className="mood-genz-heading-art"><MoodToolArt id={id}/></div></header>;
}

export function MoodGenZTools({tools,onNavigate}:{tools:MoodTool[];onNavigate:(id:MoodView)=>void}){
 const primary=['feelings','relax','release','friends'],main=primary.flatMap(id=>tools.filter(tool=>tool.id===id)),more=tools.filter(tool=>!primary.includes(tool.id));
 return <div className="mood-genz-tools"><nav className="mood-genz-tool-grid" aria-label="Công cụ chính trong Tâm trạng">{main.map(tool=><button type="button" key={tool.id} data-mood-tool={tool.id} aria-label={'Mở '+tool.title+' · '+tool.note} onClick={()=>onNavigate(tool.id)}><span className="mood-genz-tool-top"><MoodToolArt id={tool.id}/><ArrowUpRight size={17}/></span><span className="mood-genz-tool-copy"><strong>{tool.title}</strong><small>{tool.note}</small></span></button>)}</nav><nav className="mood-genz-mini-apps" aria-label="Thêm công cụ Tâm trạng">{more.map(tool=><button type="button" key={tool.id} aria-label={'Mở '+tool.title+' · '+tool.note} onClick={()=>onNavigate(tool.id)}><MoodToolArt id={tool.id}/><span>{tool.title}</span></button>)}</nav></div>;
}

export function MoodGenZMoments({moments,drafted,onOpen}:{moments:MoodMoment[];drafted:string[];onOpen:(moment:MoodMoment)=>void}){
 return <div className="mood-moment-grid mood-genz-moments">{moments.map(moment=><button type="button" className={'mood-moment-tile tone-'+moment.tone} key={moment.id} data-mood-moment={moment.id} aria-label={'Mở khoảng nhỏ '+moment.title} onClick={()=>onOpen(moment)}><div className="mood-genz-moment-top"><MoodToolArt id={moment.target}/><ArrowUpRight size={16}/></div><small>{moment.audience} · {moment.time}</small><strong>{moment.title}</strong><span>{moment.hint}</span>{drafted.includes(moment.id)&&<span className="mood-draft-tag">Có bản ghi trong lượt này</span>}</button>)}</div>;
}

export function MoodGenZGuides({guides,onOpen,compact=false}:{guides:MoodGuide[];onOpen:(guide:MoodGuide)=>void;compact?:boolean}){
 return <div className={'mood-genz-guides'+(compact?' is-compact':'')}>{guides.map(guide=><button type="button" key={guide.id} data-mood-category={guide.category} aria-label={'Đọc cẩm nang '+guide.title} onClick={()=>onOpen(guide)}><div className="mood-genz-guide-meta"><span>{guide.category}</span><span>{guide.steps.length} bước<ArrowUpRight size={14}/></span></div><div className="mood-genz-guide-focus"><MoodToolArt id={guide.target}/><span><strong>{guide.title}</strong><small>{guide.summary}</small></span></div></button>)}</div>;
}

export function MoodGenZGuideCover({guide}:{guide:MoodGuide}){
 return <div className="mood-genz-guide-cover" data-mood-category={guide.category}><div><span className="mood-genz-tag">{guide.category} · {guide.steps.length} bước</span><p>{guide.summary}</p></div><MoodSticker id={guide.target}/></div>;
}

export function MoodGenZFeature({id,title,note,kicker,onOpen}:{id:'atmosphere'|'friends';title:string;note:string;kicker:string;onOpen:()=>void}){
 return <button type="button" className={'mood-genz-feature feature-'+id} onClick={onOpen}><div><span className="mood-genz-tag">{kicker}</span><strong>{title}</strong><small>{note}</small><span className="mood-genz-feature-action">Mở {MOOD_TOOLS.find(tool=>tool.id===id)!.title}<ArrowRight size={16}/></span></div><div className="mood-genz-feature-art"><MoodToolArt id={id}/><MoodSticker id={id}/></div></button>;
}
