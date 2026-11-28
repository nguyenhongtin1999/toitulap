import {ArrowUpRight,Backpack,CookingPot,Headphones,House,MessageCircle,Music2} from 'lucide-react';
import {DaySticker} from './day-card-art';
import {TodayBoldIllustration} from './today-bold';
import type {TodayFeature} from '../content/today-content';
import type {DayAction} from './day-action-view';

const glyphs={meal:CookingPot,rest:Headphones,music:Music2,words:MessageCircle,pack:Backpack,home:House};

/** Every choice stays in the page. Only the chosen destination opens on a tap. */
export function TodaySuggestionCard({feature,onOpen}:{feature:TodayFeature;onOpen:(action:DayAction)=>void}){
 const layout=feature.presentation||'photo';
 return <article className="today-suggestion" data-layout={layout} data-tone={feature.tone} data-feature={feature.key} data-wide={(layout==='menu'||layout==='photo'||(feature.choices?.length||0)>1)||undefined}>
  <div className="today-suggestion-heading">
   <div className="today-suggestion-copy"><span className="today-suggestion-tag">{feature.tag}</span><h3>{feature.title}</h3><p>{feature.value}</p>{feature.reason.startsWith('Từ ')&&<small>{feature.reason}</small>}</div>
   <div className="today-suggestion-art" aria-hidden="true">{layout==='photo'?<><img src={feature.photo} alt="" width={300} height={260} loading="lazy" decoding="async"/><DaySticker kind={feature.sticker}/></>:<TodayBoldIllustration kind={feature.sticker}/>}</div>
  </div>
  <div className="today-suggestion-options" role="group" aria-label={'Lựa chọn: '+feature.title}>
   {feature.choices?.length?feature.choices.map((choice,index)=>{const Icon=glyphs[choice.glyph];return <button type="button" key={choice.id} data-choice-id={choice.id} onClick={()=>onOpen(choice.action)}>
    <span className="today-suggestion-glyph" aria-hidden="true">{layout==='menu'?<b>{String(index+1).padStart(2,'0')}</b>:<Icon size={18} strokeWidth={1.8}/>}</span>
    <span className="today-suggestion-option-copy"><strong>{choice.title}</strong><span>{choice.detail}</span></span>
    {choice.tag?<span className="today-suggestion-option-tag">{choice.tag}</span>:<ArrowUpRight size={16} aria-hidden="true"/>}
   </button>;}):<button type="button" data-choice-id={feature.action.id} onClick={()=>onOpen(feature.action)}><span className="today-suggestion-option-copy"><strong>{feature.label}</strong></span><ArrowUpRight size={18} aria-hidden="true"/></button>}
  </div>
  {layout==='menu'&&feature.choiceNote&&<p className="today-suggestion-note">{feature.choiceNote}</p>}
 </article>;
}
