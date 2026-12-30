'use client';
// Trang 2 của Màn hình chính · Chạm Đọc, Xem, Nghe thì chính thẻ đó mở ra tại chỗ, dùng ngay trong thẻ: nhân vật đứng giữa, chữ canh giữa bên dưới.
// Một bài đi qua từng trang ngắn (lib/explore-widget.ts). Video và podcast phát trong khung thật của YouTube và Spotify. Kiểu dáng ở app/explore-widget.css.
// Trang Khám phá không dùng tệp này: ở đó Đọc, Xem, Nghe vẫn là các túi.
import {createContext,useContext,useEffect,useLayoutEffect,useMemo,useRef,useState,type ReactNode,type RefObject} from 'react';
import {ArrowRight,ArrowUpRight,BookOpen,Check,ChevronLeft,ChevronRight,CirclePlay,Headphones,LockKeyhole,Pause,Phone,Play,Plus,RotateCcw,Shuffle,SkipForward,X} from 'lucide-react';
import {DOOR_ART} from './explore-doors';
import {CopyButton,Field,clock,part,still,useBreath,useLegs} from './explore-finds';
import {useVideo} from './explore-media';
import {EXPLORE_PODCASTS,EXPLORE_VIDEOS} from '../content/explore-catalog';
import {FINDS,FINDS_REVIEWED} from '../content/explore-finds';
import {MEDIA} from '../content/explore-media';
import {CALCS,runCalc,startValues,type Calc,type CalcAnswer,type CalcValues} from '../lib/explore-calcs';
import {COMBINES,type Combine} from '../lib/explore-combines';
import {formOf,tidy as tidyText} from '../lib/explore-finds';
import {readTicks,writeTicks} from '../lib/explore-ticks';
import {STAGE_ROOM,FACT_ROOM,BAR_ROOM,FIELD_ROOM,LIST_ROOM,PAIR_ROOM,SOURCE_ROOM,TICK_ROOM,chipLines,toneRoom,editorialOf,headRoom,linesOf,stageFor,videoCues,widgetItems,widgetPages,type WidgetKind,type WidgetPage} from '../lib/explore-widget';
import {PLAY_LABEL} from '../lib/launch-locks';
import {dayKey} from '../lib/habits';

/** Như trong Khám phá, và số điện thoại không bị cắt đôi khi xuống dòng. */
const tidy=(text:string)=>tidyText(text).replace(/\b(\d{3}) (\d{3}) (\d{4})\b/g,'$1\u00a0$2\u00a0$3');
type Page<T extends WidgetPage['t']>=Extract<WidgetPage,{t:T}>;
const NAMES={read:'Đọc',watch:'Xem',listen:'Nghe'} as const,OTHERS={read:'Bài khác',watch:'Video khác',listen:'Tập khác'} as const;
const ICONS={read:BookOpen,watch:CirclePlay,listen:Headphones} as const;

// ---------------------------------------------------------------- Chỗ đang xem
/** Đang mở thẻ nào, món nào, trang nào, đã trả lời gì. Giữ trong phiên này để mở một ứng dụng rồi quay lại vẫn ở đúng chỗ; đổi tài khoản thì bỏ. Không ghi xuống máy, trừ các dấu đã đánh (lib/explore-ticks.ts). */
type Spot={owner:string;open:WidgetKind|null;item:Partial<Record<WidgetKind,string>>;page:number;kept:Map<string,unknown>};
let spot:Spot={owner:'',open:null,item:{},page:0,kept:new Map()};
export const widgetSpot=(owner:string):Spot=>spot.owner===owner?spot:(spot={owner,open:null,item:{},page:0,kept:new Map()});
const keepSpot=(owner:string,kind:WidgetKind,id:string,page:number)=>{const at=widgetSpot(owner);at.item[kind]=id;if(kind==='read')at.page=page;};
const Kept=createContext<Map<string,unknown>>(new Map());
/** Giống useState, nhưng nhớ qua các trang của bài. */
function useKept<T>(key:string,first:()=>T){
 const kept=useContext(Kept),[value,setValue]=useState<T>(()=>kept.has(key)?kept.get(key) as T:first());
 return [value,(next:T)=>{kept.set(key,next);setValue(next);}] as const;
}

// ---------------------------------------------------------------- Khung một trang: sân khấu ở trên, tờ giấy ở dưới
type TurnTo={at:number;pages:readonly WidgetPage[];go:(to:number)=>void};
const Turn=createContext<TurnTo>({at:0,pages:[],go:()=>{}});
function Scene({page,need,art=page.art,ball,behind,over,playing,children}:{page:WidgetPage;/** Phần chữ cần chừng này chỗ (điểm ảnh): càng ít chữ thì sân khấu càng lớn. */need:number;art?:string;ball?:RefObject<HTMLDivElement|null>;/** Vòng tiến độ quanh nhân vật. */behind?:ReactNode;/** Nút nằm giữa mép sân khấu và tờ giấy. */over?:ReactNode;playing?:boolean;children:ReactNode}){
 const {at,pages,go}=useContext(Turn),of=pages.length;
 return <div className="xw-scene" data-page={page.t} data-stage={stageFor(need)} data-dense={need>STAGE_ROOM.s+8||undefined}>
  <div className="xw-steps"><span className="ex-sr-only" role="status">Trang {at+1} trên {of}</span>{pages.map((_,index)=><i key={index} data-on={index<=at||undefined}/>)}</div>
  <div className="xw-stage">{at?<button type="button" className="xw-round" data-turn="back" aria-label="Trang trước" onClick={()=>go(at-1)}><ChevronLeft size={20} strokeWidth={2.6} aria-hidden="true"/></button>:<i/>}
   <div ref={ball} data-playing={playing||undefined}>{behind}<img key={art} className="xw-art" src={art} alt="" width={200} height={200}/></div>
   {at?<button type="button" className="xw-round" data-turn="on" aria-label="Trang kế tiếp" disabled={at===of-1} onClick={()=>go(at+1)}><ChevronRight size={20} strokeWidth={2.6} aria-hidden="true"/></button>:<i/>}</div>
  <div className="xw-sheet" data-over={over?true:undefined}>{over}{children}</div></div>;
}
const size=(text:string)=>text.length>95?2:text.length>62?1:undefined;
const Title=({children}:{children:string})=><h4 data-long={size(children)}>{tidy(children)}</h4>;
const titleRoom=(text:string)=>{const long=size(text);return long===2?linesOf(text,17.5)*22:long?linesOf(text,19.5)*24:linesOf(text,23)*27;};
/** Câu đầu là ý chính, phần sau là giải thích. */
const twoParts=(text:string)=>{const found=/^(.+?[.!?])\s+(\S.*)$/.exec(text);return found?[found[1],found[2]]:[text,''];};
function Why({text}:{text:string}){const [lead,rest]=twoParts(text);return <><p className="xw-why">{tidy(lead)}</p>{rest&&<p>{tidy(rest)}</p>}</>;}
const whyRoom=(text:string)=>{const [lead,rest]=twoParts(text);return linesOf(lead,18.5)*23+(rest?linesOf(rest,16)*23+7:0);};
const Lines=({items,from=0,done}:{items:readonly string[];from?:number;done?:boolean})=><ol className="xw-lines" start={from+1}>{items.map((item,index)=><li key={item}><i aria-hidden="true">{done?<Check size={15} strokeWidth={3.2}/>:from+index+1}</i><span>{tidy(item)}</span></li>)}</ol>;
const linesRoom=(items:readonly string[])=>items.reduce((sum,item)=>sum+LIST_ROOM(item),0);
/** Chữ thật to: “Sai”, “17,8 triệu”, “9/12”. Dài thì nhỏ lại cho vừa một dòng. */
const Big=({children}:{children:string})=><b className="xw-big" data-size={children.length>13?'xs':children.length>10?'s':children.length>4?'m':children.length>3?'k':undefined}>{children}</b>;
const Guess=({names,label,picked,onPick}:{names:readonly string[];label:string;picked?:number;onPick:(index:number)=>void})=><div className="xw-guess" role="group" aria-label={label} data-count={names.length}>{names.map((name,index)=><button key={name} type="button" aria-pressed={picked===undefined?undefined:picked===index} onClick={()=>onPick(index)}>{name}</button>)}</div>;

// ---------------------------------------------------------------- Trang bìa, đoán, chọn, đánh dấu
function Cover({page,id}:{page:Page<'cover'>;id:string}){
 const {go}=useContext(Turn),{title,intro}=editorialOf(id)!;
 return <Scene page={page} need={linesOf(title,25)*27+linesOf(intro,16)*23+72}><h4>{tidy(title)}</h4><p className="xw-lead">{tidy(intro)}</p><button type="button" className="ex-primary" onClick={()=>go(1)}>{formOf(FINDS[id]).now}<ArrowRight size={20} strokeWidth={2.4} aria-hidden="true"/></button></Scene>;
}
function Ask({page}:{page:Page<'ask'>}){
 const {card,answers,n,of}=page,[pick,setPick]=useKept(page.key,()=>-1),who=card.from?card.from+' nhắn':`Câu ${n+1} trên ${of}`;
 if(pick<0)return <Scene page={page} need={26+titleRoom(card.say)+66}><small>{who}</small><Title>{card.say}</Title><Guess names={answers} label="Bạn đoán" onPick={setPick}/></Scene>;
 const right=answers[card.right],hit=pick===card.right;
 return <Scene page={page} need={58+(right.length>10?24:0)+whyRoom(card.why)}><div className="xw-found" role="status"><Big>{right}</Big><em data-hit={hit||undefined}>{hit?<Check size={11} strokeWidth={3.4} aria-hidden="true"/>:<X size={11} strokeWidth={3.4} aria-hidden="true"/>}{hit?'Bạn đoán đúng':'Bạn đoán chưa đúng'}</em></div><Why text={card.why}/></Scene>;
}
function Pick({page}:{page:Page<'pick'>}){
 const {ask,options,arts}=page,[pick,setPick]=useKept(page.key,()=>-1),chosen=options[pick];
 if(!chosen)return <Scene page={page} need={headRoom(ask)+Math.ceil(options.length/2)*55}><Title>{ask}</Title><div className="xw-picks" role="group" aria-label={ask}>{options.map((option,index)=><button key={option.name} type="button" onClick={()=>setPick(index)}><img src={arts[index]} alt="" width={36} height={36}/><span>{tidy(option.name)}</span></button>)}</div></Scene>;
 return <Scene page={page} art={arts[pick]} need={34+headRoom(chosen.head)+(chosen.text?linesOf(chosen.text,15.5)*22+8:0)+linesRoom(chosen.steps||[])}><button type="button" className="xw-change" onClick={()=>setPick(-1)}>{chosen.name}<u>Đổi</u></button><Title>{chosen.head}</Title>{chosen.text&&<p>{tidy(chosen.text)}</p>}{chosen.steps&&<Lines items={chosen.steps}/>}</Scene>;
}
/** Dấu đã đánh nằm chung chỗ với bảng của bài trong Khám phá, nên đánh ở đâu cũng thấy ở cả hai. */
function useTicks(block:Page<'tick'>['block'],name:string){
 const all=useMemo(()=>block.groups.flatMap(group=>group.items),[block]),[day]=useState(()=>block.daily?dayKey(new Date()):block.yearly?dayKey(new Date()).slice(0,4):''),[done,setDone]=useState(()=>readTicks(name,day));
 return {all,done,count:all.filter(item=>done.includes(item)).length,change:(next:readonly string[])=>{setDone(next);writeTicks(name,next,day);}};
}
const saysNow=(block:Page<'tick'>['block'],count:number,all:number)=>block.says?.[count===0?0:count===all?2:1]||'';
function Tick({page}:{page:Page<'tick'>}){
 const {block,name,items,ends}=page,{all,done,count,change}=useTicks(block,page.key),says=ends?'':saysNow(block,count,all.length);
 return <Scene page={page} need={headRoom(name)+22+items.reduce((sum,item)=>sum+TICK_ROOM(item),0)+(says?linesOf(says,14.5)*20:0)}><small role="status">{name===block.title?'':block.title+' '}{count}/{all.length}</small><Title>{name}</Title>{says&&<p className="xw-says">{tidy(says)}</p>}<div className="xw-ticks">{items.map(item=><button key={item} type="button" aria-pressed={done.includes(item)} onClick={()=>change(done.includes(item)?done.filter(value=>value!==item):[...done,item])}><i aria-hidden="true"><Check size={16} strokeWidth={3.2}/></i><span>{tidy(item)}</span></button>)}</div></Scene>;
}
function Ticked({page}:{page:Page<'ticked'>}){
 const {block}=page,{all,done,count,change}=useTicks(block,page.key),missing=all.filter(item=>!done.includes(item)),lack=!!block.copy?.startsWith('Cần'),says=saysNow(block,count,all.length);
 return <Scene page={page} need={26+58+linesOf(says,18.5)*24+60}><small>{block.title}</small><Big>{`${count}/${all.length}`}</Big><p className="xw-why" role="status">{tidy(says)}</p><div className="xw-row">{block.copy&&<CopyButton text={block.copy+'\n'+(lack&&missing.length?missing:all).map(item=>'- '+item).join('\n')} label={lack?'Chép phần còn thiếu':'Chép danh sách'}/>}{count>0&&<button type="button" className="ef-btn ef-quiet" onClick={()=>change([])}><RotateCcw size={18} aria-hidden="true"/>Xoá dấu</button>}</div></Scene>;
}

// ---------------------------------------------------------------- Đọc nhanh
const List=({page}:{page:Page<'list'>})=><Scene page={page} need={headRoom(page.title)+linesRoom(page.items)}><Title>{page.title}</Title><Lines items={page.items} from={page.from}/></Scene>;
const Text=({page}:{page:Page<'text'>})=><Scene page={page} need={page.title?headRoom(page.title)+linesOf(page.text,16)*23:whyRoom(page.text)}>{page.title?<><Title>{page.title}</Title><p>{tidy(page.text)}</p></>:<Why text={page.text}/>}</Scene>;
const Facts=({page}:{page:Page<'facts'>})=><Scene page={page} need={headRoom(page.title)+page.rows.reduce((sum,row)=>sum+FACT_ROOM(row),0)}>{page.title&&<Title>{page.title}</Title>}<ul className="xw-facts">{page.rows.map(row=>{const inside=<><span><b>{row.big}</b> <strong>{tidy(row.name)}</strong>{row.text&&<small>{tidy(row.text)}</small>}</span>{row.tel&&<i aria-hidden="true"><Phone size={18} fill="currentColor"/></i>}</>;return <li key={row.big}>{row.tel?<a href={'tel:'+row.tel} aria-label={`Gọi ${row.big}, ${row.name}`}>{inside}</a>:<div>{inside}</div>}</li>;})}</ul></Scene>;
const Bars=({page}:{page:Page<'bars'>})=><Scene page={page} need={headRoom(page.title)+page.rows.reduce((sum,row)=>sum+BAR_ROOM(row),0)}><Title>{page.title}</Title><Rows rows={page.rows.map(row=>({name:row.name,value:row.show,part:row.part,own:true}))}/></Scene>;
const Rows=({rows}:{rows:NonNullable<CalcAnswer['rows']>})=><dl className="xw-bars">{rows.map(row=><div key={row.name} data-own={row.own||undefined}><dt>{row.name}</dt><dd>{row.value}</dd>{row.part!==undefined&&<i style={part(row.part)} aria-hidden="true"/>}</div>)}</dl>;
function Pairs({page}:{page:Page<'pairs'>}){
 const {heads:[a,b],versus}=page,From=versus?X:ArrowRight,mark=(first:boolean)=>versus?first?<X size={12} strokeWidth={3.4} aria-hidden="true"/>:<Check size={12} strokeWidth={3.4} aria-hidden="true"/>:first?null:<From size={12} strokeWidth={3.4} aria-hidden="true"/>;
 return <Scene page={page} need={headRoom(page.title)+24+page.rows.reduce((sum,row)=>sum+PAIR_ROOM(row),0)}>{page.title&&<Title>{page.title}</Title>}<p className="xw-heads"><span>{mark(true)}{a}</span><span>{mark(false)}{b}</span></p><ul className="xw-pairs" data-versus={versus||undefined}>{page.rows.map(([no,yes])=><li key={no}><p>{versus&&<i>{mark(true)}</i>}<span><span className="ex-sr-only">{a}: </span>{tidy(no)}</span></p><p><i>{mark(false)}</i><span><span className="ex-sr-only">{b}: </span>{tidy(yes)}</span></p></li>)}</ul></Scene>;
}
const Danger=({page:{row,...page}}:{page:Page<'danger'>})=><Scene page={{...page,row}} need={(row.a.length+row.b.length>28?74:34)+linesOf(row.out,25)*28+linesOf(row.text,16)*23+20}><p className="xw-sum"><b>{row.a}</b><Plus size={16} strokeWidth={3} aria-label="trộn với"/><b>{row.b}</b></p><h4>{row.out}</h4><p>{tidy(row.text)}</p></Scene>;
const Question=({page}:{page:Page<'question'>})=><Scene page={page} need={26+titleRoom(page.row[0])+linesOf(page.row[1],16)*23+8+(page.copy?58:0)}><small>Câu {page.n+1} trên {page.of}</small><Title>{page.row[0]}</Title><p>{tidy(page.row[1])}</p>{page.copy&&<div className="xw-row"><CopyButton text={page.copy} label="Chép cả bảy câu"/></div>}</Scene>;

// ---------------------------------------------------------------- Năm câu hỏi, tính thử, ghép thử
const useLean=(page:Page<'lean'|'leaned'>)=>useKept<readonly (number|null)[]>(page.key,()=>page.block.asks.map(()=>null));
function Lean({page}:{page:Page<'lean'>}){
 const {at,go}=useContext(Turn),{block:{asks},n}=page,[picks,setPicks]=useLean(page),{ask,answers}=asks[n];
 return <Scene page={page} need={26+titleRoom(ask)+66}><small>Câu {n+1} trên {asks.length}</small><Title>{ask}</Title><Guess names={answers} label={ask} picked={picks[n]??-1} onPick={value=>{setPicks(picks.map((pick,index)=>index===n?value:pick));go(at+1);}}/></Scene>;
}
function Leaned({page}:{page:Page<'leaned'>}){
 const {at,go}=useContext(Turn),{asks,sides,ends}=page.block,[picks]=useLean(page),said=picks.filter(pick=>pick!==null).length,first=picks.filter(pick=>pick===0).length,side=first*2>asks.length?0:1;
 if(said<asks.length)return <Scene page={page} need={150}><Title>{said?`Còn ${asks.length-said} câu`:'Trả lời đủ năm câu để xem'}</Title><button type="button" className="ex-primary" onClick={()=>go(at-asks.length+picks.indexOf(null))}>Trả lời tiếp<ArrowRight size={20} strokeWidth={2.4} aria-hidden="true"/></button></Scene>;
 return <Scene page={page} need={26+48+52+linesOf(ends[side],16)*23}><small>Bạn đang nghiêng về</small><Big>{sides[side]}</Big><div className="xw-lean" style={part(first/asks.length)}><i/><span>{sides[0]} {first}</span><span>{sides[1]} {asks.length-first}</span></div><p>{tidy(ends[side])}</p></Scene>;
}
function useCalc(page:Page<'fields'|'answer'|'detail'>){
 const calc:Calc=CALCS[page.calc],[values,setValues]=useKept<CalcValues>(page.key,()=>startValues(calc)),[today]=useState(()=>dayKey(new Date()));
 return {calc,values,setValues,answer:runCalc(page.calc,values,today),note:calc.note?.(today,values)||''};
}
/** Con số đang ra, đổi ngay theo tay kéo; bấm vào thì tới trang kết quả. */
const Live=({lead,big,to}:{lead:string;big:string;to:number})=>{const {go}=useContext(Turn);return <button type="button" className="xw-live" data-long={big.length>24||undefined} onClick={()=>go(to)}><span aria-live="polite"><small>{lead}</small> <b>{big}</b></span><ChevronRight size={20} strokeWidth={2.6} aria-hidden="true"/></button>;};
const useTo=(t:WidgetPage['t'],key:string)=>useContext(Turn).pages.findIndex(page=>page.t===t&&page.key===key);
function Fields({page}:{page:Page<'fields'>}){
 const {values,setValues,answer}=useCalc(page),to=useTo('answer',page.key),fields=page.fields.filter(field=>field.kind!=='count'||!field.when||field.when(values));
 return <Scene page={page} need={58+fields.reduce((sum,field)=>sum+FIELD_ROOM(field),0)}><div className="ef xw-fields">{fields.map(field=><Field key={field.key} field={field} value={values[field.key]} onChange={value=>setValues({...values,[field.key]:value})}/>)}</div><Live lead={answer.lead} big={answer.big} to={to}/></Scene>;
}
const Note=({text}:{text:string})=>text?<p className="xw-note">{tidy(text)}</p>:null;
function Answer({page}:{page:Page<'answer'>}){
 const {answer,note}=useCalc(page),{scale,rows}=answer,top=scale?.marks.at(-1)?.[0]||1;
 return <Scene page={page} need={20+50+linesOf(answer.say,16)*23+(scale?56:0)+(page.split?0:(rows?.length||0)*37+(note?linesOf(note,13.5)*18+8:0))}><small>{answer.lead}</small><Big>{answer.big}</Big><p>{tidy(answer.say)}</p>
  {scale&&<div className="ef-scale xw-scale" style={part(scale.at/top)}><i/>{scale.marks.map(([mark,name])=><span key={mark} data-on={scale.at>=mark||undefined} style={part(mark/top)}>{name}</span>)}</div>}
  {!page.split&&<>{rows&&<Rows rows={rows}/>}<Note text={note}/></>}</Scene>;
}
function Detail({page}:{page:Page<'detail'>}){
 const {answer,note}=useCalc(page),rows=answer.rows||[];
 return <Scene page={page} need={26+30+rows.length*37+(note?linesOf(note,13.5)*18+8:0)}><small>{answer.lead}</small><h4>{answer.big}</h4>{!!rows.length&&<Rows rows={rows}/>}<Note text={note}/></Scene>;
}
function useMix(page:Page<'mix'|'mixed'>){
 const {groups,run}:Combine=COMBINES[page.combine],[picks,setPicks]=useKept<readonly number[]>(page.key,()=>groups.map(()=>0));return {groups,picks,setPicks,result:run(picks)};
}
function Mix({page}:{page:Page<'mix'>}){
 const {groups,picks,setPicks,result}=useMix(page),to=useTo('mixed',page.key),{name,options}=groups[page.group],names=options.map(option=>option.label);
 return <Scene page={page} need={headRoom(name)+chipLines(names)*51+58}><Title>{name}</Title><div className="xw-chips" role="group" aria-label={name}>{names.map((label,index)=><button key={label} type="button" aria-pressed={picks[page.group]===index} onClick={()=>setPicks(picks.map((pick,at)=>at===page.group?index:pick))}>{label}</button>)}</div><Live lead={result.copy?'Câu hẹn của bạn':'Đang ra'} big={result.title} to={to}/></Scene>;
}
function Mixed({page}:{page:Page<'mixed'>}){
 const {groups,setPicks,picks,result}=useMix(page),shuffle=()=>setPicks(picks.map((pick,index)=>{const total=groups[index].options.length;return (pick+1+Math.floor(Math.random()*(total-1)))%total;}));
 return <Scene page={page} need={titleRoom(result.title)+linesOf(result.meta,14.5)*20+linesRoom(result.steps||[])+66}><Title>{result.title}</Title><small>{result.meta}</small>{result.steps&&<Lines items={result.steps}/>}<div className="xw-row">{result.copy&&<CopyButton text={result.copy} label="Chép câu này"/>}<button type="button" className="ef-btn ef-quiet" onClick={shuffle}><Shuffle size={18} aria-hidden="true"/>Ghép hộ tôi</button></div></Scene>;
}

// ---------------------------------------------------------------- Làm theo giờ, thở, đếm, tin nhắn mẫu
const Ring=({done}:{done:number})=><svg className="xw-ring" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="5" aria-hidden="true"><circle cx="50" cy="50" r="46" opacity=".16"/>{done>0&&<circle cx="50" cy="50" r="46" pathLength="1" strokeLinecap="round" strokeDasharray={`${done} 1`}/>}</svg>;
function Timer({page}:{page:Page<'timer'>}){
 const {block:{steps,done:end},arts}=page,kept=useContext(Kept),{passed,on,setOn,at,over,step,left,jump,done}=useLegs(steps,(kept.get(page.key) as number)||0);
 useEffect(()=>{kept.set(page.key,passed);},[kept,page.key,passed]);
 return <Scene page={page} art={arts[at]} need={150} playing={on} behind={<Ring done={done}/>} over={<button type="button" className="xw-play" aria-label={over?'Làm lại từ đầu':on?'Tạm dừng':passed?'Chạy tiếp':'Bắt đầu'} onClick={()=>over?jump(0):setOn(!on)}>{over?<RotateCcw size={24} strokeWidth={2.4} aria-hidden="true"/>:on?<Pause size={24} fill="currentColor" aria-hidden="true"/>:<Play size={24} fill="currentColor" aria-hidden="true"/>}</button>}>
  <div className="xw-time" role="timer" aria-label={over?'Đã xong':`Chặng ${at+1}: ${step.name}, còn ${clock(left)}`}><b aria-hidden="true">{over?'Xong':clock(left)}</b><small aria-hidden="true">{over?'cả '+steps.length+' chặng':`chặng ${at+1} trên ${steps.length}`}</small></div>
  <div role="status"><h4>{over?tidy(end):step.name}</h4>{!over&&<p>{tidy(step.text)}</p>}</div>{!over&&at<steps.length-1&&<button type="button" className="xw-soft" onClick={()=>jump(at+1)}><SkipForward size={17} strokeWidth={2.4} aria-hidden="true"/>Chặng kế: {steps[at+1].name}</button>}</Scene>;
}
function Breath({page}:{page:Page<'breath'>}){
 const {rounds,done:end}=page.block,{ball,on,now,done,toggle}=useBreath(rounds);
 return <Scene page={page} ball={ball} need={150}><h4 role="status">{on?now.phase:done?'Tốt lắm':'Sẵn sàng?'}{on&&<span aria-hidden="true"> {now.left}</span>}</h4><p>{on?`Nhịp ${now.round} trên ${rounds}`:done?tidy(end):'Bấm rồi thở theo vòng tròn'}</p><button type="button" className="xw-main" onClick={toggle}>{on?'Dừng lại':done?'Thêm một phút':'Bắt đầu thở'}</button></Scene>;
}
function Count({page}:{page:Page<'count'>}){
 const {block:{steps,done},arts}=page,[[at,taps],setAt]=useKept<readonly [number,number]>(page.key,()=>[0,0]),need=steps.length-at,over=at>=steps.length,step=steps[at];
 return <Scene page={page} art={arts[at]} need={over?150:190}><div role="status">{over?<p className="xw-why">{tidy(done)}</p>:<><h4><b>{need-taps}</b> {step.name}</h4><p>{tidy(step.hint)}</p></>}</div>{!over&&<div className="xw-taps" aria-hidden="true">{Array.from({length:need},(_,index)=><i key={index} data-on={index<taps||undefined}/>)}</div>}<button type="button" className="xw-main" onClick={()=>setAt(over?[0,0]:taps+1>=need?[at+1,0]:[at,taps+1])}>{over?<><RotateCcw size={18} aria-hidden="true"/>Đếm lại</>:'Tìm thấy một'}</button></Scene>;
}
function Message({page}:{page:Page<'message'>}){
 const {tones,texts,name,title}=page,[tone,setTone]=useKept(page.key,()=>0),text=texts[tone],head=name||title;
 return <Scene page={page} need={(name&&title?22:0)+headRoom(head)+linesOf(text,15.5,264)*22+26+toneRoom(tones)}>{name&&title&&<small>{title}</small>}{head&&<Title>{head}</Title>}<p className="xw-sent" key={tone}>{tidy(text)}</p><div className="xw-send">{tones.length>1&&<div className="xw-tones" role="group" aria-label="Giọng nhắn">{tones.map((each,index)=><button key={each} type="button" aria-pressed={index===tone} onClick={()=>setTone(index)}>{each}</button>)}</div>}<CopyButton text={text} label={tones.length>1?'Chép':'Chép mẫu này'}/></div></Scene>;
}

// ---------------------------------------------------------------- Cuối bài
const Keep=({page,id,onTool}:{page:Page<'keep'>;id:string;onTool:(tool:string)=>void})=>{const {tool,cta}=editorialOf(id)!;return <Scene page={page} need={32+linesRoom(page.items)+62}><Title>Nhớ nhanh</Title><Lines items={page.items} done/><button type="button" className="ex-primary" onClick={()=>onTool(tool)}>{cta}<ArrowUpRight size={20} strokeWidth={2.4} aria-hidden="true"/></button></Scene>;};
const Sources=({page}:{page:Page<'sources'>})=><Scene page={page} need={32+page.rows.reduce((sum,row)=>sum+SOURCE_ROOM(row),0)+(page.last?58:0)}><Title>Nguồn tham khảo</Title><ul className="xw-links">{page.rows.map(([name,href])=><li key={href}><a href={href} target="_blank" rel="noopener noreferrer">{name}</a></li>)}</ul>{page.last&&<p className="xw-note">Đối chiếu tháng {FINDS_REVIEWED}. Bài viết để tham khảo, không thay cho tư vấn của người có chuyên môn.</p>}</Scene>;

function PageView({page,id,onTool}:{page:WidgetPage;id:string;onTool:(tool:string)=>void}){
 switch(page.t){
  case 'cover':return <Cover page={page} id={id}/>;
  case 'ask':return <Ask page={page}/>;
  case 'pick':return <Pick page={page}/>;
  case 'tick':return <Tick page={page}/>;
  case 'ticked':return <Ticked page={page}/>;
  case 'list':return <List page={page}/>;
  case 'text':return <Text page={page}/>;
  case 'facts':return <Facts page={page}/>;
  case 'bars':return <Bars page={page}/>;
  case 'pairs':return <Pairs page={page}/>;
  case 'danger':return <Danger page={page}/>;
  case 'question':return <Question page={page}/>;
  case 'lean':return <Lean page={page}/>;
  case 'leaned':return <Leaned page={page}/>;
  case 'fields':return <Fields page={page}/>;
  case 'answer':return <Answer page={page}/>;
  case 'detail':return <Detail page={page}/>;
  case 'mix':return <Mix page={page}/>;
  case 'mixed':return <Mixed page={page}/>;
  case 'timer':return <Timer page={page}/>;
  case 'breath':return <Breath page={page}/>;
  case 'count':return <Count page={page}/>;
  case 'message':return <Message page={page}/>;
  case 'keep':return <Keep page={page} id={id} onTool={onTool}/>;
  case 'sources':return <Sources page={page}/>;
 }
}

// ---------------------------------------------------------------- Xem và Nghe
/** Chạm vào khung nhúng thì con trỏ của trang chuyển sang khung đó. Lúc ấy tắt nhạc của app để hai thứ không cùng phát. */
function useFrameTouch(box:RefObject<HTMLElement|null>,onTouch:()=>void){
 const act=useRef(onTouch);useEffect(()=>{act.current=onTouch;});
 useEffect(()=>{const left=()=>{const at=document.activeElement;if(at?.tagName==='IFRAME'&&box.current?.contains(at))act.current();};window.addEventListener('blur',left);return()=>window.removeEventListener('blur',left);},[box]);
}
/** Khung phát của YouTube cao từ 200 điểm và không có gì nằm đè lên, đúng điều kiện của họ. Hình và nút phát trong khung là của YouTube. */
function Watch({id,live,onQuiet}:{id:string;live:boolean;onQuiet:()=>void}){
 const item=EXPLORE_VIDEOS.find(video=>video.id===id)!,cues=useMemo(()=>videoCues(id),[id]),timed=cues[0].at!==undefined,[now,setNow]=useState(0),[step,setStep]=useState(0),box=useRef<HTMLDivElement>(null);
 const {jump,view}=useVideo(item,seconds=>{if(!now)onQuiet();setNow(Math.max(1,Math.floor(seconds)));});useFrameTouch(box,onQuiet);
 const at=timed?cues.reduce((found,cue,index)=>now+.5>=cue.at!?index:found,0):step,cue=cues[at],length=item.minutes*60;
 const to=(index:number)=>{if(!timed)return setStep(index);onQuiet();setNow(cues[index].at!);jump(cues[index].at!);};
 return <div className="xw-film"><div className="xw-screen" ref={box}><div className="xw-wait" aria-hidden="true"><img src={item.image} alt="" width={200} height={200}/></div>{live&&view}</div>
  <div className="xw-cap"><h4 data-long={item.title.length>46?1:undefined}>{tidy(item.title)}</h4><small>{item.creator}</small></div>
  <div className="xw-cues" role="group" aria-label={timed?'Nhảy tới đoạn cần xem':'Ý chính trong video'}><div aria-hidden="true">{cues.map((each,index)=>{const end=cues[index+1]?.at??length,share=timed?(now-each.at!)/(end-each.at!):index<=at?1:0;return <i key={each.tag} style={{...part(share),flexGrow:timed?end-each.at!:1}}/>;})}</div>
   <button type="button" className="xw-round" aria-label={timed?'Đoạn trước':'Ý trước'} disabled={!at} onClick={()=>to(at-1)}><ChevronLeft size={20} strokeWidth={2.6} aria-hidden="true"/></button><p role="status" data-long={cue.name.length>44||undefined}><b>{cue.tag}</b><span>{tidy(cue.name)}</span></p><button type="button" className="xw-round" aria-label={timed?'Đoạn kế tiếp':'Ý kế tiếp'} disabled={at===cues.length-1} onClick={()=>to(at+1)}><ChevronRight size={20} strokeWidth={2.6} aria-hidden="true"/></button></div></div>;
}
/** Nút phát, thời gian và thanh tua nằm trong khung của Spotify: iPhone chỉ cho phát khi người nghe tự bấm vào khung đó. */
function Listen({id,live,onQuiet}:{id:string;live:boolean;onQuiet:()=>void}){
 const item=EXPLORE_PODCASTS.find(podcast=>podcast.id===id)!,asks=MEDIA[id].asks!,[turn,setTurn]=useState(0),box=useRef<HTMLDivElement>(null);useFrameTouch(box,onQuiet);
 return <div className="xw-scene xw-song"><div className="xw-stage"><i/><div><img className="xw-art" src={item.image} alt="" width={200} height={200}/></div><i/></div>
  <div className="xw-sheet"><h4 className="ex-sr-only">{item.episode}, {item.name}</h4><div className="xw-spotify" ref={box}><p className="xw-wait" aria-hidden="true"><strong>{tidy(item.episode)}</strong>{item.name}</p>{live&&<iframe title={`${item.name} – ${item.episode}`} src={`https://open.spotify.com/embed/episode/${item.spotify}`} allow="encrypted-media; fullscreen; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin"/>}</div>
   <button type="button" className="xw-question" aria-label="Câu hỏi khác để tự hỏi" onClick={()=>setTurn(turn+1)}><span role="status" key={turn}>{tidy(asks[turn%asks.length])}</span></button></div></div>;
}

// ---------------------------------------------------------------- Chuyển động và chỗ đứng
const OUT='cubic-bezier(.22,1,.3,1)',FULL='inset(0px 0px 0px 0px round 30px)';
const clipTo=(box:DOMRect,full:DOMRect)=>`inset(${box.top-full.top}px ${full.right-box.right}px ${Math.max(0,full.bottom-box.bottom)}px ${box.left-full.left}px round 30px)`;
/** Thẻ nằm trọn giữa thanh trên và thanh dưới. Đã thấy đủ thì trang đứng yên, tiêu đề vẫn ở đó. */
function settle(card:HTMLElement){
 const page=card.closest<HTMLElement>('.home-page'),shell=card.closest('.iphone-shell');if(!page||!shell)return;
 const frame=shell.getBoundingClientRect(),box=card.getBoundingClientRect(),top=frame.top+74,bottom=frame.bottom-150,by=box.top<top||box.height>bottom-top?box.top-top:box.bottom>bottom?box.bottom-bottom:0;
 if(Math.abs(by)>1)page.scrollTo({top:Math.max(0,page.scrollTop+by),behavior:still()?'auto':'smooth'});
}
/** Đóng thẻ: một bản sao không có khung phát thu về đúng ô đã mở ra nó. Gọi trước khi thẻ rời trang, chạy phần trả về sau đó. */
export function foldWidget(card:HTMLElement|null|undefined){
 if(!card?.animate||still())return ()=>{};
 const full=card.getBoundingClientRect(),ghost=card.cloneNode(true) as HTMLElement,grid=card.parentElement!;
 for(const frame of ghost.querySelectorAll('iframe'))frame.remove();
 Object.assign(ghost.style,{width:card.offsetWidth+'px',height:card.offsetHeight+'px'});ghost.className+=' xw-ghost';ghost.setAttribute('aria-hidden','true');ghost.inert=true;
 return (door:HTMLElement|null)=>{if(!door)return;grid.append(ghost);const end=()=>ghost.remove();ghost.animate([{clipPath:FULL,opacity:1},{opacity:1,offset:.6},{clipPath:clipTo(door.getBoundingClientRect(),full),opacity:0}],{duration:300,easing:'cubic-bezier(.5,0,.2,1)',fill:'forwards'}).finished.then(end,end);};
}

// ---------------------------------------------------------------- Thẻ mở ra và ba thẻ nhỏ
const NONE:readonly WidgetPage[]=[],made=new Map<string,readonly WidgetPage[]>();
/** Mỗi bài chỉ chia trang một lần. */
const pagesOf=(id:string)=>{let pages=made.get(id);if(!pages)made.set(id,pages=widgetPages(editorialOf(id)!));return pages;};
export function ExploreWidget({kind,owner,today,active,opened,from,onKind,onClose,onAll,onPlay,onTool,onQuiet}:{kind:WidgetKind;owner:string;today:string;/** Trang 2 đang hiện. Lật sang trang khác, khoá máy hay mở bảng khác thì video và podcast dừng. */active:boolean;/** Người dùng vừa chạm để mở, không phải quay lại từ một ứng dụng. */opened:()=>boolean;/** Chỗ của ô vừa chạm, để thẻ nở ra từ đó. */from:()=>DOMRect|null;onKind:(kind:WidgetKind)=>void;onClose:()=>void;onAll:(kind:WidgetKind)=>void;/** Mở phần Chơi như ô lớn vẫn làm. */onPlay:()=>void;onTool:(tool:string)=>void;/** Tắt nhạc của app. */onQuiet:()=>void}){
 const spot=widgetSpot(owner),items=widgetItems(kind,today),[id,setId]=useState(()=>items.find(item=>item.id===spot.item[kind])?.id||items[0].id),item=items.find(each=>each.id===id)||items[0];
 const [page,setPage]=useState(()=>kind==='read'&&spot.item.read===id?spot.page:0),[back,setBack]=useState(false),card=useRef<HTMLElement>(null),next=useRef<'on'|'back'|'sheet'|null>(null);
 const pages=kind==='read'?pagesOf(item.id):NONE,at=Math.min(page,Math.max(0,pages.length-1)),Icon=ICONS[kind];
 useEffect(()=>{keepSpot(owner,kind,item.id,at);},[owner,kind,item.id,at]);
 useLayoutEffect(()=>{
  const el=card.current,door=from();if(!opened()||!el)return;if(kind!=='read')onQuiet();
  settle(el);el.focus({preventScroll:true});if(!el.animate||still())return;
  if(door)el.animate([{clipPath:clipTo(door,el.getBoundingClientRect())},{clipPath:FULL}],{duration:460,easing:OUT});else el.animate([{opacity:.2,transform:'scale(.97)'},{opacity:1,transform:'none'}],{duration:260,easing:OUT});
 },[]);
 // Sang trang thì nút vừa bấm bị vẽ lại: trả con trỏ về đúng nút đó, hoặc vào tờ giấy khi nút đã hết.
 useLayoutEffect(()=>{const want=next.current,el=card.current;next.current=null;if(!want||!el)return;settle(el);const button=want==='sheet'?null:el.querySelector<HTMLButtonElement>(`[data-turn="${want}"]:not(:disabled)`);(button||el).focus({preventScroll:true});},[at,item.id]);
 const go=(to:number)=>{const goal=Math.max(0,Math.min(pages.length-1,to));if(goal===at)return;next.current=(document.activeElement as HTMLElement|null)?.dataset?.turn as 'on'|'back'|undefined||'sheet';setBack(goal<at);setPage(goal);};
 const other=()=>{const to=items[(items.indexOf(item)+1)%items.length];setBack(false);setPage(0);setId(to.id);if(card.current)settle(card.current);};
 const small=(each:WidgetKind)=><button key={each} type="button" className={`ex-mini-door xw-mini ex-door-${each}`} data-cut={each==='listen'||undefined} aria-label={'Mở '+NAMES[each]} onClick={()=>onKind(each)}><strong>{NAMES[each]}</strong><img src={DOOR_ART[each]} alt="" width={44} height={44}/></button>;
 return <><section ref={card} className="xw" data-room={kind} tabIndex={-1} aria-label={'Tiện ích '+NAMES[kind]}>
   <header className="xw-top"><h3><Icon size={17} strokeWidth={2.3} aria-hidden="true"/>{NAMES[kind]}</h3><span>{at?item.title:item.topic}</span></header>
   <div className="xw-body" data-back={back||undefined}>{kind==='read'?<Kept.Provider value={spot.kept}><Turn.Provider value={{at,pages,go}}><PageView key={item.id+at} page={pages[at]} id={item.id} onTool={onTool}/></Turn.Provider></Kept.Provider>:kind==='watch'?/* Rời trang 2 thì khung phát được gỡ ra; quay lại là một khung mới, đứng yên chờ bấm. */<Watch key={item.id+active} id={item.id} live={active} onQuiet={onQuiet}/>:<Listen key={item.id+active} id={item.id} live={active} onQuiet={onQuiet}/>}</div>
   <footer className="xw-bar"><button type="button" className="xw-pill" onClick={other}><Shuffle size={18} strokeWidth={2.4} aria-hidden="true"/>{OTHERS[kind]}</button><button type="button" className="xw-pill" onClick={()=>onAll(kind)}>Xem tất cả<ArrowUpRight size={16} strokeWidth={2.4} aria-hidden="true"/></button><button type="button" className="xw-x" aria-label={'Đóng '+NAMES[kind]} onClick={onClose}><X size={20} strokeWidth={2.6} aria-hidden="true"/></button></footer>
  </section>
  <div className="xw-minis" role="group" aria-label="Các thẻ còn lại">{(['read','watch','listen'] as const).filter(each=>each!==kind).map(small)}<button type="button" className="ex-mini-door xw-mini ex-door-play" aria-label={`Chơi, ${PLAY_LABEL.toLocaleLowerCase('vi-VN')}`} onClick={onPlay}><strong>Chơi</strong><em aria-hidden="true"><LockKeyhole size={14} strokeWidth={2.2}/></em></button></div></>;
}
