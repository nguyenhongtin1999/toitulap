'use client';
// Khám phá · Vẽ các khối bên trong một món (lib/explore-finds.ts): tính thử, ghép thử, lật thẻ, đánh dấu, làm theo giờ, thở, đếm, tin nhắn mẫu…
// Dùng ở hai chỗ: món dùng ngay ở đầu trang của túi chủ đề, và trong bảng của từng bài. Kiểu dáng ở app/explore-finds.css.
import {useEffect,useId,useRef,useState,type CSSProperties} from 'react';
import {Check,Copy,Minus,Pause,Phone,Play,Plus,RotateCcw,Shuffle,SkipForward,X} from 'lucide-react';
import {CALCS,fieldText,runCalc,startValues,type Calc,type CalcAnswer,type CalcField,type CalcId} from '../lib/explore-calcs';
import {COMBINES,type Combine,type CombineId} from '../lib/explore-combines';
import {readTicks,writeTicks} from '../lib/explore-ticks';
import {tidy,type FindBlock} from '../lib/explore-finds';
import {breathAt} from '../lib/calm';
import {dayKey} from '../lib/habits';

type Of<T extends FindBlock['type']>=Extract<FindBlock,{type:T}>;
export const part=(value:number)=>({'--part':`${Math.round(Math.max(0,Math.min(1,value))*1000)/10}%`} as CSSProperties);
export const still=()=>typeof window==='undefined'||document.documentElement.dataset.reduceMotion==='true'||!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
export const clock=(seconds:number)=>`${Math.floor(seconds/60)}:${String(Math.floor(seconds%60)).padStart(2,'0')}`;

/** Chép một đoạn chữ. Máy không cho chép thì nói rõ cách làm tay. */
export function CopyButton({text,label}:{text:string;label:string}){
 // Nhớ kèm đoạn chữ vừa chép: đổi sang đoạn khác thì nút tự về như cũ.
 const [last,setLast]=useState<{text:string;result:'done'|'fail'}|null>(null),timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined),state=last?.text===text?last.result:'';
 useEffect(()=>()=>clearTimeout(timer.current),[]);
 const copy=async()=>{let result:'done'|'fail'='done';try{if(!navigator.clipboard?.writeText)throw new Error('no clipboard');await navigator.clipboard.writeText(text);}catch{result='fail';}setLast({text,result});clearTimeout(timer.current);timer.current=setTimeout(()=>setLast(null),2400);};
 return <button type="button" className="ef-btn ef-copy" onClick={()=>void copy()}>{state==='done'?<Check size={18} aria-hidden="true"/>:<Copy size={18} aria-hidden="true"/>}<span role="status">{state==='done'?'Đã chép':state==='fail'?'Giữ vào chữ để chép':label}</span></button>;
}
function Chips({options,value,label,labelledBy,onPick}:{options:readonly string[];value:number;label?:string;labelledBy?:string;onPick:(index:number)=>void}){
 return <div className="ef-chips" role="group" aria-label={label} aria-labelledby={labelledBy}>{options.map((option,index)=><button key={option} type="button" aria-pressed={index===value} onClick={()=>onPick(index)}>{option}</button>)}</div>;
}
const Head=({children}:{children:string})=><h4 className="ef-head">{tidy(children)}</h4>;

// ---------------------------------------------------------------- Tính thử
/** Một ô số: kéo thanh theo các mốc tròn, hoặc gõ thẳng con số của mình. */
export function Field({field,value,onChange}:{field:CalcField;value:number;onChange:(value:number)=>void}){
 const id=useId(),text=fieldText(field,value);
 if(field.kind==='pick')return <div className="ef-field"><span id={id}>{field.label}</span><Chips options={field.options.map(([,name])=>name)} value={field.options.findIndex(([key])=>key===value)} labelledBy={id} onPick={index=>onChange(field.options[index][0])}/></div>;
 if(field.kind==='count'){
  const step=(by:number)=>onChange(Math.max(field.min,Math.min(field.max,value+by*field.step)));
  return <div className="ef-field ef-count"><span id={id}>{field.label}</span><div role="group" aria-labelledby={id}><button type="button" aria-label="Bớt" disabled={value<=field.min} onClick={()=>step(-1)}><Minus size={19} strokeWidth={2.6} aria-hidden="true"/></button><output aria-live="polite">{text}</output><button type="button" aria-label="Thêm" disabled={value>=field.max} onClick={()=>step(1)}><Plus size={19} strokeWidth={2.6} aria-hidden="true"/></button></div></div>;
 }
 const {stops}=field,last=stops.length-1,at=stops.reduce((best,stop,index)=>Math.abs(stop-value)<Math.abs(stops[best]-value)?index:best,0),shown=value.toLocaleString('vi-VN');
 const slide=<input type="range" className="ef-slide" min={0} max={last} step={1} value={at} aria-label={field.kind==='time'?field.label:field.label+', kéo để đổi'} aria-valuetext={text} style={part(at/last)} onChange={event=>onChange(stops[Number(event.target.value)])}/>;
 if(field.kind==='time')return <div className="ef-field"><div className="ef-field-head"><span>{field.label}</span><b className="ef-value">{text}</b></div>{slide}</div>;
 return <div className="ef-field"><div className="ef-field-head"><label htmlFor={id}>{field.label}</label><span className="ef-value"><span className="ef-type" data-text={shown}><input id={id} type="text" inputMode="numeric" autoComplete="off" value={shown} size={1} onChange={event=>onChange(Math.min(stops[last],Number(event.target.value.replace(/\D/g,'').slice(0,11)||0)))}/></span><i aria-hidden="true">{field.kind==='money'?'đ':field.unit}</i></span></div>{slide}</div>;
}
function Answer({answer}:{answer:CalcAnswer}){
 const {scale}=answer,top=scale?.marks.at(-1)?.[0]||1;
 return <div className="ef-answer" data-care={answer.care||undefined}><div aria-live="polite"><small>{answer.lead}</small><strong className="ef-big" data-long={answer.big.length>10||undefined}>{answer.big}</strong><p>{tidy(answer.say)}</p></div>
  {scale&&<div className="ef-scale" style={part(scale.at/top)}><i/>{scale.marks.map(([mark,name])=><span key={mark} data-on={scale.at>=mark||undefined} style={part(mark/top)}>{name}</span>)}</div>}
  {answer.rows&&<dl className="ef-rows">{answer.rows.map(row=><div key={row.name} data-own={row.own||undefined}><dt>{row.name}</dt><dd>{row.value}</dd>{row.part!==undefined&&<i style={part(row.part)} aria-hidden="true"/>}</div>)}</dl>}</div>;
}
function CalcBlock({block}:{block:Of<'calc'>}){
 const calc:Calc=CALCS[block.calc as CalcId],[values,setValues]=useState(()=>startValues(calc)),[today]=useState(()=>dayKey(new Date()));
 return <div className="ef-box"><div className="ef-in">{calc.fields.filter(field=>field.kind!=='count'||!field.when||field.when(values)).map(field=><Field key={field.key} field={field} value={values[field.key]} onChange={value=>setValues(now=>({...now,[field.key]:value}))}/>)}</div>
  <Answer answer={runCalc(block.calc,values,today)}/>{calc.note&&<p className="ef-note">{tidy(calc.note(today,values))}</p>}</div>;
}

// ---------------------------------------------------------------- Ghép thử
function CombineBlock({block}:{block:Of<'combine'>}){
 const {groups,run}:Combine=COMBINES[block.combine as CombineId],[picks,setPicks]=useState<number[]>(()=>groups.map(()=>0)),result=run(picks);
 const shuffle=()=>setPicks(now=>now.map((pick,index)=>{const total=groups[index].options.length;return (pick+1+Math.floor(Math.random()*(total-1)))%total;}));
 return <div className="ef-box"><div className="ef-in">{groups.map((group,index)=><Pick key={group.name} name={group.name} options={group.options.map(option=>option.label)} value={picks[index]} onPick={value=>setPicks(now=>now.map((pick,at)=>at===index?value:pick))}/>)}</div>
  <div className="ef-ticket" key={result.title}><strong>{tidy(result.title)}</strong><p>{result.meta}</p>{result.steps&&<ol className="ef-steps">{result.steps.map(step=><li key={step}>{tidy(step)}</li>)}</ol>}</div>
  <div className="ef-actions">{result.copy&&<CopyButton text={result.copy} label="Chép câu này"/>}<button type="button" className="ef-btn ef-quiet" onClick={shuffle}><Shuffle size={18} aria-hidden="true"/>Ghép hộ tôi</button></div></div>;
}
function Pick({name,options,value,onPick}:{name:string;options:readonly string[];value:number;onPick:(index:number)=>void}){
 const id=useId();return <div className="ef-field"><span id={id}>{name}</span><Chips options={options} value={value} labelledBy={id} onPick={onPick}/></div>;
}

// ---------------------------------------------------------------- Lật thẻ
function FlipBlock({block}:{block:Of<'flip'>}){
 const {cards,answers}=block,[at,setAt]=useState(0),[picks,setPicks]=useState<number[]>([]),next=useRef<HTMLButtonElement>(null),deck=useRef<HTMLDivElement>(null),end=at>=cards.length;
 const card=cards[Math.min(at,cards.length-1)],pick=picks[at],seen=pick!==undefined,right=picks.filter((value,index)=>value===cards[index].right).length;
 const guess=(value:number)=>{setPicks(now=>[...now.slice(0,at),value]);setTimeout(()=>next.current?.focus({preventScroll:true}),0);};
 const go=(to:number)=>{setAt(to);if(!to)setPicks([]);setTimeout(()=>deck.current?.focus({preventScroll:true}),0);};
 if(end)return <div className="ef-box ef-flip" data-end><div className="ef-score" ref={deck} tabIndex={-1}><strong className="ef-big">{right}/{cards.length}</strong><p>{right===cards.length?'Đoán trúng hết. Gửi cho một người bạn thử đi.':right>=cards.length/2?'Khá đấy. Xem lại cả bộ ở dưới cho nhớ.':'Nhiều câu dễ nhầm thật. Cả bộ ở dưới để xem lại.'}</p></div>
  <ul className="ef-review">{cards.map((item,index)=><li key={item.say} data-hit={picks[index]===item.right||undefined}><b>{answers[item.right]}</b><span>{tidy(item.say)}</span></li>)}</ul>
  <button type="button" className="ef-btn" onClick={()=>go(0)}><RotateCcw size={18} aria-hidden="true"/>Lật lại từ đầu</button></div>;
 return <div className="ef-box ef-flip" data-seen={seen||undefined}><p className="ef-dots"><span className="ex-sr-only">Thẻ {at+1} trên {cards.length}</span>{cards.map((item,index)=><i key={item.say} data-on={index===at||undefined} data-hit={index<picks.length?picks[index]===cards[index].right?'yes':'no':undefined}/>)}</p>
  <div className="ef-deck" ref={deck} tabIndex={-1}><div className="ef-turn" key={at}><div className="ef-side" aria-hidden={seen}>{card.from&&<small>{card.from}</small>}<p className={card.from?'ef-sms':undefined}>{tidy(card.say)}</p></div><div className="ef-side ef-back" aria-hidden={!seen}><b>{answers[card.right]}</b><p>{tidy(card.why)}</p></div></div></div>
  {seen?<div className="ef-guess"><p role="status">{pick===card.right?'Bạn đoán đúng':'Bạn đoán '+answers[pick].toLocaleLowerCase('vi-VN')}</p><button ref={next} type="button" className="ef-btn" onClick={()=>go(at+1)}>{at===cards.length-1?'Xem kết quả':'Thẻ kế tiếp'}</button></div>
  :<div className="ef-guess" role="group" aria-label="Bạn đoán">{answers.map((answer,index)=><button key={answer} type="button" className="ef-btn ef-quiet" onClick={()=>guess(index)}>{answer}</button>)}</div>}</div>;
}

// ---------------------------------------------------------------- Đánh dấu
function TickBlock({block,name}:{block:Of<'tick'>;name:string}){
 const all=block.groups.flatMap(group=>group.items),[day]=useState(()=>block.daily?dayKey(new Date()):block.yearly?dayKey(new Date()).slice(0,4):''),[done,setDone]=useState(()=>readTicks(name,day));
 const change=(next:readonly string[])=>{setDone(next);writeTicks(name,next,day);},count=all.filter(item=>done.includes(item)).length,says=block.says;
 const missing=all.filter(item=>!done.includes(item)),list=block.copy&&block.copy+'\n'+(block.copy.startsWith('Cần')?missing.length?missing:all:all).map(item=>'- '+item).join('\n');
 return <div className="ef-tick"><header><strong className="ef-big">{count}<small>/{all.length}</small></strong><div><h4>{block.title}</h4>{says&&<p role="status">{tidy(says[count===0?0:count===all.length?2:1])}</p>}</div><i style={part(count/all.length)} aria-hidden="true"/></header>
  {block.groups.map((group,index)=><fieldset key={group.name||index}><legend className={group.name?undefined:'ex-sr-only'}>{group.name||block.title}</legend>{group.items.map(item=><label key={item}><input type="checkbox" checked={done.includes(item)} onChange={()=>change(done.includes(item)?done.filter(value=>value!==item):[...done,item])}/><i aria-hidden="true"><Check size={17} strokeWidth={3.2}/></i><span>{tidy(item)}</span></label>)}</fieldset>)}
  {(list||count>0)&&<div className="ef-actions">{list&&<CopyButton text={list} label={block.copy!.startsWith('Cần')?'Chép phần còn thiếu':'Chép danh sách'}/>}{count>0&&<button type="button" className="ef-btn ef-quiet" onClick={()=>change([])}><RotateCcw size={18} aria-hidden="true"/>Xoá dấu</button>}</div>}</div>;
}

// ---------------------------------------------------------------- Làm theo giờ
/** Đồng hồ nhiều chặng. Tính theo giờ thật của máy, nên tắt màn hình rồi mở lại vẫn đúng chặng. Đang chạy thì xin máy đừng tắt màn hình. `start`: số giây đã chạy từ lần trước. */
export function useLegs(steps:Of<'timer'>['steps'],start=0){
 const total=steps.reduce((sum,step)=>sum+step.seconds,0),[passed,setPassed]=useState(start),[on,setOn]=useState(false),from=useRef(0);
 let at=0,before=0;while(at<steps.length-1&&passed>=before+steps[at].seconds)before+=steps[at++].seconds;
 const over=passed>=total,step=steps[at],left=over?0:Math.ceil(before+step.seconds-passed),shown=useRef(at);
 useEffect(()=>{if(!on)return;from.current=Date.now()-passed*1000;const tick=()=>{const now=Math.min(total,(Date.now()-from.current)/1000);setPassed(now);if(now>=total)setOn(false);},timer=setInterval(tick,250);
  let lock:{release:()=>Promise<void>}|null=null,gone=false;const wake=(navigator as Navigator&{wakeLock?:{request:(type:'screen')=>Promise<{release:()=>Promise<void>}>}}).wakeLock;
  void wake?.request('screen').then(value=>{if(gone)void value.release().catch(()=>{});else lock=value;}).catch(()=>{/* Máy không cho giữ sáng màn hình. */});
  return()=>{gone=true;clearInterval(timer);void lock?.release().catch(()=>{});};
 },[on]);
 useEffect(()=>{if(shown.current!==at&&on)try{navigator.vibrate?.(180);}catch{/* Máy không rung. */}shown.current=at;},[at,on]);
 const jump=(to:number)=>{const start=steps.slice(0,to).reduce((sum,item)=>sum+item.seconds,0);from.current=Date.now()-start*1000;setPassed(start);};
 return {passed,on,setOn,at,over,step,left,jump,/** Phần đã xong của chặng này, từ 0 tới 1. */done:over?1:(passed-before)/step.seconds};
}
function TimerBlock({block}:{block:Of<'timer'>}){
 const {steps}=block,{passed,on,setOn,at,over,step,left,jump,done}=useLegs(steps);
 return <div className="ef-box ef-timer" data-on={on||undefined}><div className="ef-ring" role="timer" aria-label={over?'Đã xong':`Chặng ${at+1}: ${step.name}, còn ${clock(left)}`}><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="88" pathLength="1"/><circle cx="100" cy="100" r="88" pathLength="1" style={{strokeDasharray:`${done} 1`}}/></svg><div aria-hidden="true"><strong className="ef-big">{over?'Xong':clock(left)}</strong><small>{over?'cả '+steps.length+' chặng':`chặng ${at+1} trên ${steps.length}`}</small></div></div>
  <div className="ef-now" role="status"><h4>{over?tidy(block.done):step.name}</h4>{!over&&<p>{tidy(step.text)}</p>}</div>
  <div className="ef-actions">{over?<button type="button" className="ef-btn" onClick={()=>jump(0)}><RotateCcw size={18} aria-hidden="true"/>Làm lại từ đầu</button>:<><button type="button" className="ef-btn" onClick={()=>setOn(!on)}>{on?<Pause size={18} fill="currentColor" aria-hidden="true"/>:<Play size={18} fill="currentColor" aria-hidden="true"/>}{on?'Tạm dừng':passed?'Chạy tiếp':'Bắt đầu'}</button>{at<steps.length-1&&<button type="button" className="ef-btn ef-quiet" onClick={()=>jump(at+1)}><SkipForward size={18} aria-hidden="true"/>Chặng kế</button>}</>}</div>
  <ol className="ef-legs">{steps.map((item,index)=><li key={item.name} data-state={over||index<at?'done':index===at?'now':undefined}><span>{item.name}</span><small>{clock(item.seconds)}</small></li>)}</ol></div>;
}

// ---------------------------------------------------------------- Thở và đếm
/** Nhịp thở đều 5 giây vào, 5 giây ra. Vòng tròn lớn nhỏ theo biến --size (0 tới 1) đặt trên `ball`. */
export function useBreath(rounds:number){
 const ball=useRef<HTMLDivElement>(null),[on,setOn]=useState(false),[now,setNow]=useState({phase:'Hít vào',left:5,round:1}),[done,setDone]=useState(false),total=rounds*10;
 useEffect(()=>{if(!on)return;const start=performance.now(),calm=still();let frame=0;
  const run=(time:number)=>{const passed=(time-start)/1000;if(passed>=total){setOn(false);setDone(true);ball.current?.style.setProperty('--size','0');return;}
   const beat=breathAt('even',passed);if(!calm)ball.current?.style.setProperty('--size',String(Math.round((beat.scale-1)/.3*1000)/1000));setNow(old=>old.phase===beat.phase&&old.left===beat.left&&old.round===beat.round?old:{phase:beat.phase,left:beat.left,round:beat.round});frame=requestAnimationFrame(run);};
  frame=requestAnimationFrame(run);return()=>cancelAnimationFrame(frame);
 },[on,total]);
 const stop=()=>{setOn(false);ball.current?.style.setProperty('--size','0');};
 return {ball,on,now,done,toggle:()=>{if(on)stop();else{setDone(false);setNow({phase:'Hít vào',left:5,round:1});setOn(true);}}};
}
function BreathBlock({block}:{block:Of<'breath'>}){
 const {ball,on,now,done,toggle}=useBreath(block.rounds);
 return <div className="ef-box ef-breath" data-on={on||undefined}><div className="ef-ball" ref={ball}><i/><i/><i/><div role="status"><strong>{on?now.phase:done?'Tốt lắm':'Sẵn sàng?'}</strong>{on&&<span aria-hidden="true">{now.left}</span>}</div></div>
  <p>{on?`Nhịp ${now.round} trên ${block.rounds}`:done?tidy(block.done):'Bấm rồi thở theo vòng tròn'}</p>
  <button type="button" className="ef-btn" onClick={toggle}>{on?'Dừng lại':done?'Thêm một phút':'Bắt đầu thở'}</button></div>;
}
function CountBlock({block}:{block:Of<'count'>}){
 const total=block.steps.length,[at,setAt]=useState(0),[taps,setTaps]=useState(0),need=total-at,over=at>=total,step=block.steps[Math.min(at,total-1)];
 const tap=()=>{if(taps+1>=need){setAt(at+1);setTaps(0);}else setTaps(taps+1);};
 return <div className="ef-box ef-sense"><div className="ef-in" role="status">{over?<><strong className="ef-big">0</strong><p>{tidy(block.done)}</p></>:<><strong className="ef-big">{need-taps}</strong><h4>{step.name}</h4><p>{tidy(step.hint)}</p></>}</div>
  {!over&&<div className="ef-taps" aria-hidden="true">{Array.from({length:need},(_,index)=><i key={index} data-on={index<taps||undefined}/>)}</div>}
  <button type="button" className="ef-btn" onClick={over?()=>{setAt(0);setTaps(0);}:tap}>{over?<><RotateCcw size={18} aria-hidden="true"/>Đếm lại</>:'Tìm thấy một'}</button></div>;
}

// ---------------------------------------------------------------- Tin nhắn mẫu, chọn thử, năm câu hỏi
function MessagesBlock({block}:{block:Of<'messages'>}){
 const [at,setAt]=useState(0),[tone,setTone]=useState(0),item=block.cases[at],text=item.texts[tone];
 return <div className="ef-part">{block.title&&<Head>{block.title}</Head>}<div className="ef-box ef-messages">{block.cases.length>1&&<Chips options={block.cases.map(value=>value.name)} value={at} label="Tình huống" onPick={setAt}/>}
  <p className="ef-sent" key={at+'-'+tone}>{tidy(text)}</p>
  <div className="ef-actions">{block.tones.length>1&&<div className="ef-tones" role="group" aria-label="Giọng nhắn">{block.tones.map((name,index)=><button key={name} type="button" aria-pressed={index===tone} onClick={()=>setTone(index)}>{name}</button>)}</div>}<CopyButton text={text} label={block.tones.length>1?'Chép tin nhắn':'Chép mẫu này'}/></div></div></div>;
}
function ChooseBlock({block}:{block:Of<'choose'>}){
 const [at,setAt]=useState(-1),option=block.options[at],id=useId();
 return <div className="ef-box ef-choose"><div className="ef-in"><h4 id={id}>{tidy(block.ask)}</h4><Chips options={block.options.map(item=>item.name)} value={at} labelledBy={id} onPick={setAt}/></div>
  <div role="status">{option?<div className="ef-ticket" key={at}><strong>{tidy(option.head)}</strong>{option.text&&<p>{tidy(option.text)}</p>}{option.steps&&<ol className="ef-steps">{option.steps.map(step=><li key={step}>{tidy(step)}</li>)}</ol>}</div>:<p className="ef-wait">Chạm vào một câu để xem</p>}</div></div>;
}
function TallyBlock({block}:{block:Of<'tally'>}){
 const {asks,sides,ends}=block,[picks,setPicks]=useState<(number|null)[]>(()=>asks.map(()=>null)),said=picks.filter(pick=>pick!==null).length,first=picks.filter(pick=>pick===0).length,side=first*2>asks.length?0:1;
 return <div className="ef-box ef-tally"><div className="ef-in">{asks.map((item,index)=><Pick key={item.ask} name={tidy(item.ask)} options={item.answers} value={picks[index]??-1} onPick={value=>setPicks(now=>now.map((pick,at)=>at===index?value:pick))}/>)}</div>
  <div className="ef-answer" role="status">{said<asks.length?<><small>{said?`Còn ${asks.length-said} câu`:'Trả lời đủ năm câu để xem'}</small><div className="ef-lean" data-empty={!said||undefined} style={part(said?first/said:.5)}><i/><span>{sides[0]}</span><span>{sides[1]}</span></div></>:<><small>Bạn đang nghiêng về</small><strong className="ef-big">{sides[side]}</strong><div className="ef-lean" style={part(first/asks.length)}><i/><span>{sides[0]} {first}</span><span>{sides[1]} {asks.length-first}</span></div><p>{tidy(ends[side])}</p></>}</div></div>;
}

// ---------------------------------------------------------------- Đọc nhanh
function PairsBlock({block}:{block:Of<'pairs'>}){
 const [no,yes]=block.heads,mark=block.versus;
 if(!mark)return <div className="ef-part">{block.title&&<Head>{block.title}</Head>}<table className="ef-table"><thead><tr><th scope="col">{no}</th><th scope="col">{yes}</th></tr></thead><tbody>{block.rows.map(([a,b])=><tr key={a}><td>{tidy(a)}</td><td>{tidy(b)}</td></tr>)}</tbody></table></div>;
 return <div className="ef-part">{block.title&&<Head>{block.title}</Head>}<ul className="ef-pairs">{block.rows.map(([a,b])=><li key={a}><p><small><X size={13} strokeWidth={3.2} aria-hidden="true"/>{no}</small>{tidy(a)}</p><p><small><Check size={13} strokeWidth={3.2} aria-hidden="true"/>{yes}</small>{tidy(b)}</p></li>)}</ul></div>;
}
function DangerBlock({block}:{block:Of<'danger'>}){
 return <ul className="ef-danger">{block.rows.map(row=><li key={row.b}><p className="ef-sum"><b>{row.a}</b><Plus size={16} strokeWidth={3} aria-label="trộn với"/><b>{row.b}</b></p><strong>{row.out}</strong><p>{tidy(row.text)}</p></li>)}</ul>;
}
const BarsBlock=({block}:{block:Of<'bars'>})=><div className="ef-part"><Head>{block.title}</Head><dl className="ef-rows ef-card-soft">{block.rows.map(row=><div key={row.name}><dt>{row.name}</dt><dd>{row.show}</dd><i style={part(row.part)} aria-hidden="true"/></div>)}</dl></div>;
const FactsBlock=({block}:{block:Of<'facts'>})=><div className="ef-part">{block.title&&<Head>{block.title}</Head>}<ul className="ef-facts">{block.rows.map(row=>{const inside=<><strong className="ef-big" data-long={row.big.length>8||undefined}>{row.big}</strong><span><b>{tidy(row.name)}</b>{row.text&&<small>{tidy(row.text)}</small>}</span>{row.tel&&<i aria-hidden="true"><Phone size={18} fill="currentColor"/></i>}</>;return <li key={row.big}>{row.tel?<a href={'tel:'+row.tel} aria-label={`Gọi ${row.big}, ${row.name}`}>{inside}</a>:<div>{inside}</div>}</li>;})}</ul></div>;
const AsksBlock=({block}:{block:Of<'asks'>})=><div className="ef-part"><Head>{block.title}</Head><ol className="ef-asks">{block.rows.map(([ask,why])=><li key={ask}><b>{tidy(ask)}</b><p>{tidy(why)}</p></li>)}</ol><div className="ef-actions"><CopyButton text={block.copy+'\n'+block.rows.map(([ask],index)=>`${index+1}. ${ask}`).join('\n')} label="Chép cả bảy câu"/></div></div>;
const ListBlock=({block}:{block:Of<'list'>})=><div className="ef-part"><Head>{block.title}</Head><ul className="ef-list">{block.items.map(item=><li key={item}>{tidy(item)}</li>)}</ul></div>;
const TextBlock=({block}:{block:Of<'text'>})=><div className="ef-part">{block.title&&<Head>{block.title}</Head>}<p className="ef-text">{tidy(block.text)}</p></div>;

export function FindBlockView({block,name}:{block:FindBlock;/** Tên riêng của khối, để nhớ dấu đã đánh trên máy này. */name:string}){
 switch(block.type){
  case 'calc':return <CalcBlock block={block}/>;
  case 'combine':return <CombineBlock block={block}/>;
  case 'flip':return <FlipBlock block={block}/>;
  case 'tick':return <TickBlock block={block} name={name}/>;
  case 'timer':return <TimerBlock block={block}/>;
  case 'breath':return <BreathBlock block={block}/>;
  case 'count':return <CountBlock block={block}/>;
  case 'messages':return <MessagesBlock block={block}/>;
  case 'choose':return <ChooseBlock block={block}/>;
  case 'tally':return <TallyBlock block={block}/>;
  case 'pairs':return <PairsBlock block={block}/>;
  case 'danger':return <DangerBlock block={block}/>;
  case 'bars':return <BarsBlock block={block}/>;
  case 'facts':return <FactsBlock block={block}/>;
  case 'asks':return <AsksBlock block={block}/>;
  case 'list':return <ListBlock block={block}/>;
  case 'text':return <TextBlock block={block}/>;
 }
}
/** Cả bài: các khối theo thứ tự. */
export const FindBlocks=({id,blocks}:{id:string;blocks:readonly FindBlock[]})=><div className="ef">{blocks.map((block,index)=><FindBlockView key={index} block={block} name={id+'/'+index}/>)}</div>;
