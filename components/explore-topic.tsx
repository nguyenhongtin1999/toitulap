'use client';
// Khám phá · Bản “Túi mù”: thẻ của từng bài và trang bên trong túi chủ đề, túi Đọc. Video và podcast ở components/explore-media.tsx.
// Túi chủ đề mở ra: món dùng được ngay, các món còn lại, video và podcast, hướng dẫn từng bước, món hợp ở túi khác, bài trong Thư viện, rồi túi khác. Kiểu dáng ở app/explore-finds.css.
import {useState,type ReactNode} from 'react';
import {ArrowUpRight,BookOpen,Calculator,Check,ChevronDown,ChevronRight,Hand,Layers2,ListChecks,MessageCircle,Phone,Timer,TriangleAlert} from 'lucide-react';
import {FindBlocks} from './explore-finds';
import {MediaRow} from './explore-media';
import {guideSticker} from './guide-note';
import {FINDS,TOPIC_ROOMS} from '../content/explore-finds';
import {libraryArticle} from '../content/library-articles';
import type {Guide} from '../content/guides';
import {formOf,tidy,type Find,type FindBlock,type FindCover} from '../lib/explore-finds';
import {CALCS,runCalc,shortBig,startValues,type Calc,type CalcId} from '../lib/explore-calcs';
import {bagsAbout,bagsNear,bagsOf,bagsOn,type BagItem} from '../lib/explore-bags';
import {findExploreTopic,topicChips} from '../lib/explore-topics';
import {dayKey} from '../lib/habits';

type Shared={onOpen:(item:BagItem)=>void;action:(item:BagItem)=>ReactNode};
const MARKS:Partial<Record<FindBlock['type'],typeof BookOpen>>={calc:Calculator,combine:Hand,flip:Layers2,tick:ListChecks,timer:Timer,breath:Timer,count:Hand,messages:MessageCircle,choose:Hand,tally:ListChecks,danger:TriangleAlert,facts:Phone};
const toneOf=(item:BagItem)=>findExploreTopic(item.topic)?.tone;

/** Mặt trước của thẻ nói luôn điều đáng nhớ nhất, không chỉ có tên bài. */
function Cover({cover,find}:{cover:FindCover;find:Find}){
 switch(cover.kind){
  case 'big':return <><b className="ef-big" data-long={cover.big.length>6||undefined} data-six={cover.big.length===6||undefined}>{cover.big}</b><em>{tidy(cover.say)}</em></>;
  case 'sum':{const block=find.blocks[0],id=(block.type==='calc'?block.calc:'cook') as CalcId,big=shortBig(runCalc(id,startValues(CALCS[id] as Calc),dayKey(new Date())).big);return <><b className="ef-big" data-long={big.length>6||undefined} data-six={big.length===6||undefined}>{big}</b><em>{tidy(cover.say)}</em></>;}
  case 'quote':return <><q>{cover.say}</q><span className="ef-minis">{cover.chips.map(chip=><i key={chip}>{chip}</i>)}</span></>;
  case 'rows':return <span className="ef-lines">{cover.rows.map((row,index)=><i key={row} data-on={index<cover.done||undefined}><Check size={12} strokeWidth={4}/>{row}</i>)}</span>;
  case 'chat':return <span className="ef-talk"><i>{cover.lines[0]}</i><i>{cover.lines[1]}</i></span>;
  case 'pills':return <span className="ef-pills">{cover.pills.map(pill=><i key={pill}>{pill}</i>)}</span>;
  case 'swap':return <span className="ef-swap"><i>{cover.from}</i><i>{cover.to}</i></span>;
  case 'nums':return <span className="ef-nums" data-count={cover.nums.length}>{cover.nums.map(num=><i key={num}>{num}</i>)}</span>;
 }
}
export function FindCard({item,wide,onOpen,action}:{item:BagItem;wide?:boolean}&Shared){
 const find=FINDS[item.id],Mark=MARKS[find.blocks[0].type]||BookOpen;
 return <article className="ef-card eb-tint" data-tone={toneOf(item)} data-look={find.look} data-cover={find.cover.kind} data-wide={wide||undefined}><button type="button" className="ef-card-open" aria-label={'Đọc '+item.title} onClick={()=>onOpen(item)}><span className="ef-cover" aria-hidden="true"><span><Cover cover={find.cover} find={find}/></span><img src={item.art} alt="" width={200} height={200} loading="lazy"/></span><strong>{tidy(item.title)}</strong><small><Mark size={15} strokeWidth={2.4} aria-hidden="true"/>{formOf(find).use}</small></button>{action(item)}</article>;
}
/** Một hướng dẫn từng bước trong Cẩm nang. */
export type StepGuide=Guide&{editorialImage?:string};
export function GuideRow({guide,tone,onGuide}:{guide:StepGuide;/** Màu nền sau hình; để trống thì theo màu của túi đang mở. */tone?:string;onGuide:(id:string)=>void}){
 return <article className="ef-media eb-tint" data-tone={tone} data-kind="steps"><button type="button" aria-label={'Mở hướng dẫn '+guide.title} onClick={()=>onGuide(guide.id)}><span className="ef-shot" aria-hidden="true"><img src={guide.editorialImage||guideSticker(guide)} alt="" width={200} height={200} loading="lazy"/></span><span><strong>{tidy(guide.title)}</strong><small>{guide.steps.length} bước, {guide.duration}</small></span></button></article>;
}
/** Các bài trong Thư viện hợp với túi: bày bốn bài, còn lại mở thêm. */
function BagArticles({ids,onArticle}:{ids:readonly string[];onArticle:(id:string)=>void}){
 const [all,setAll]=useState(false),articles=ids.flatMap(id=>libraryArticle(id)??[]);if(!articles.length)return null;
 return <section aria-label="Bài trong Thư viện"><h3>Đọc kỹ hơn</h3><ul className="ef-shelf">{(all?articles:articles.slice(0,4)).map(article=><li key={article.id}><button type="button" onClick={()=>onArticle(article.id)}><span><strong>{tidy(article.title)}</strong><small>Thư viện, {article.minutes} phút đọc</small></span><ChevronRight size={20} strokeWidth={2.4} aria-hidden="true"/></button></li>)}</ul>
  {articles.length>4&&<button type="button" className="ef-all" aria-expanded={all} onClick={()=>setAll(!all)}>{all?'Thu gọn':`Xem cả ${articles.length} bài`}<ChevronDown size={18} strokeWidth={2.6} aria-hidden="true"/></button>}</section>;
}
/** Trang bên trong một túi chủ đề. */
export function BagTopic({topic,guides=[],onOpen,action,onArticle,onGuide,onTopic}:{topic:string;/** Các bài Cẩm nang đang phát hành. */guides?:readonly StepGuide[];onArticle?:(id:string)=>void;onGuide?:(id:string)=>void;onTopic:(name:string)=>void}&Shared){
 const items=bagsAbout(topic),near=bagsNear(topic),room=TOPIC_ROOMS[topic],hero=items.find(item=>item.id===room.hero)!,find=FINDS[hero.id],cards=items.filter(item=>item.kind==='read'&&item!==hero),media=[...items,...near].filter(item=>item.kind!=='read'),kin=near.filter(item=>item.kind==='read'),steps=onGuide?(room.guides||[]).flatMap(id=>guides.find(guide=>guide.id===id)??[]):[],others=topicChips().filter(chip=>chip.name!==topic);
 return <>
  <section className="ef-hero" aria-label="Dùng ngay"><header><div><h3>{tidy(hero.title)}</h3><p>{tidy(hero.intro)}</p></div><img src={hero.art} alt="" width={220} height={220}/></header>
   <FindBlocks key={hero.id} id={hero.id} blocks={find.blocks.slice(0,1)}/><footer><button type="button" className="ef-more" aria-label={'Đọc '+hero.title} onClick={()=>onOpen(hero)}>Xem cả bài<ArrowUpRight size={17} strokeWidth={2.6} aria-hidden="true"/></button>{action(hero)}</footer></section>
  <section aria-label="Món trong túi"><h3>Trong túi còn {cards.length} món</h3><div className="ef-grid">{cards.map(item=><FindCard key={item.id} item={item} wide={FINDS[item.id].wide} onOpen={onOpen} action={action}/>)}</div></section>
  {!!media.length&&<section aria-label="Video và podcast"><h3>Xem và nghe</h3><div className="ef-medias">{media.map(item=><MediaRow key={item.id} item={item} onOpen={onOpen} action={action}/>)}</div></section>}
  {!!steps.length&&<section aria-label="Hướng dẫn trong Cẩm nang"><h3>Làm từng bước</h3><div className="ef-medias">{steps.map(guide=><GuideRow key={guide.id} guide={guide} onGuide={onGuide!}/>)}</div></section>}
  {!!kin.length&&<section aria-label="Món hợp ở túi khác"><h3>Túi khác cũng có</h3><div className="ef-rail">{kin.map(item=><FindCard key={item.id} item={item} onOpen={onOpen} action={action}/>)}</div></section>}
  {onArticle&&<BagArticles ids={room.read} onArticle={onArticle}/>}
  <section className="eb-topics" aria-label="Mở túi khác"><h3>Mở túi khác</h3><div>{others.map(chip=><button key={chip.name} type="button" onClick={()=>onTopic(chip.name)}><img src={chip.art} alt="" width={32} height={32} loading="lazy"/>{chip.name}</button>)}</div></section>
 </>;
}
/** Túi Đọc: mỗi chủ đề một hàng kéo ngang, bấm tên chủ đề thì sang túi đó. */
export function BagReads({onOpen,action,onTopic}:{onTopic:(name:string)=>void}&Shared){
 const reads=bagsOf('read',bagsOn());
 return <>{topicChips().map(topic=>{const list=reads.filter(item=>item.topic===topic.name);return list.length>0&&<section key={topic.name} className="ef-lane" aria-label={topic.name}><header><img src={topic.art} alt="" width={40} height={40} loading="lazy"/><h3>{topic.name}</h3><button type="button" aria-label={'Mở túi '+topic.name} onClick={()=>onTopic(topic.name)}>Mở túi<ChevronRight size={17} strokeWidth={2.6} aria-hidden="true"/></button></header><div className="ef-rail">{list.map(item=><FindCard key={item.id} item={item} onOpen={onOpen} action={action}/>)}</div></section>;})}</>;
}
