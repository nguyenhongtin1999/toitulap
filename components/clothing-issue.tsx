'use client';
import {Fragment,useEffect,useLayoutEffect,useRef,useState,type CSSProperties,type ReactNode} from 'react';
import {BookOpen,Check,ChevronRight,ClipboardList} from 'lucide-react';
import {type ClothingLook,type ClothingOccasion,type ClothingPiece,type ClothingSelection,type ClothingWearer} from '../content/clothing-catalog';
import type {ClothingIssue,IssuePiece,IssueShape} from '../content/clothing-issues';
import {clothingFormula} from '../content/clothing-formulas';
import {clothingHowto,howtoHeight,howtoPicture,howtoStep} from '../content/clothing-howto';
import type {ClothingReason} from '../lib/clothing-types';
import {issueWeek} from '../lib/clothing-issue.mjs';
import {wearerPiece} from '../lib/clothing-wearer.mjs';
import {ClothingBack} from './clothing-detail';
import {GarmentPhoto,OutfitFit,outfitTitle} from './clothing-fit';
import {FormulaPair} from './clothing-formula';
import {ReasonList} from './clothing-why';

export type IssueWeek=ReturnType<typeof issueWeek>;
/** Bộ ghép từ tủ cho số này. `sample` là khi tủ chưa đủ để ghép, trang bày bộ mẫu để xem cách. */
export type IssueOutfit={selection:ClothingSelection;title:string;reasons:ClothingReason[];occasion:ClothingOccasion;miss:boolean;sample:boolean};
const PAGES=['Bìa','Ba bộ','Công thức','Mẹo chăm','Tủ của bạn'],TONES=['sky','peach','lime'] as const;

/** “21 đến 27/12”, hoặc “28/12 đến 3/1” khi tuần nằm giữa hai tháng. */
export function issueDates(monday:string,sunday:string){const [a,b]=[monday,sunday].map(day=>day.split('-').slice(1).map(Number));return a[1]+(a[0]===b[0]?'':'/'+a[0])+' đến '+b[1]+'/'+b[0];}

/** Tên số ngắt dòng ở dấu phẩy, đúng chỗ người đọc nghỉ hơi. */
const issueTitle=(title:string)=>title.split(', ').map((part,index,all)=><Fragment key={index}>{index>0&&' '}<span className="cl-half">{part}{index<all.length-1&&','}</span></Fragment>);
const Fit=(props:Parameters<typeof OutfitFit>[0])=><span className="cl-fitbox"><OutfitFit {...props}/></span>;
const drop=(x:number,y:number,size:number)=>'M'+x+' '+(y-size*1.5)+'C'+(x+size*.35)+' '+(y-size*.8)+' '+(x+size)+' '+(y-size*.45)+' '+(x+size)+' '+(y+size*.18)+'A'+size+' '+size+' 0 0 1 '+(x-size)+' '+(y+size*.18)+'C'+(x-size)+' '+(y-size*.45)+' '+(x-size*.35)+' '+(y-size*.8)+' '+x+' '+(y-size*1.5)+'Z';
const flower=(x:number,y:number,size:number,fill:string,heart:string)=><g key={x+'.'+y} transform={'translate('+x+' '+y+')'}>{[0,72,144,216,288].map(turn=><ellipse key={turn} cx="0" cy={-size*.62} rx={size*.42} ry={size*.52} fill={fill} transform={'rotate('+turn+')'}/>)}<circle r={size*.24} fill={heart}/></g>;
/** Mảng màu phẳng sau món đồ. Đơn vị là phần trăm bề ngang bìa, nên bìa to nhỏ đều giữ đúng tỉ lệ. */
function Shape({shape}:{shape:IssueShape}){
 const white='var(--cl-white)',yellow='var(--cl-sun)',ink='#1b1812',sea='#4a86e8';
 const parts:Record<IssueShape,ReactNode>={
  none:null,
  split:<path d="M50 3H100V140H50Z" fill={ink}/>,
  clock:<><circle cx="24" cy="31" r="21" fill={white}/>{[0,30,60,90,120,150,180,210,240,270,300,330].map(turn=><path key={turn} d={turn%90?'M24 12.500V14.500':'M24 12.500V16.500'} stroke={ink} strokeWidth={turn%90?1:1.7} strokeLinecap="round" transform={'rotate('+turn+' 24 31)'}/>)}<path d="M24 31V20.500" stroke={ink} strokeWidth="2.600" strokeLinecap="round" transform="rotate(212 24 31)"/><path d="M24 31V16.500" stroke="#e0354f" strokeWidth="2" strokeLinecap="round" transform="rotate(30 24 31)"/><circle cx="24" cy="31" r="2.100" fill={ink}/></>,
  party:<>{([[8,10,2.4,yellow],[18,31,1.7,white],[31,6,1.5,'var(--cl-rose)'],[92,8,2.2,yellow],[96,32,1.6,white],[12,52,2,'var(--cl-rose)'],[88,58,2.1,yellow],[25,20,1.2,ink],[84,22,1.2,ink]] as [number,number,number,string][]).map(([x,y,r,fill])=><circle key={x+'.'+y} cx={x} cy={y} r={r} fill={fill}/>)}{([[14,20,24,white],[90,18,-32,'var(--cl-rose)'],[22,42,-18,yellow],[95,46,28,white],[6,38,-40,yellow],[78,4,16,white]] as [number,number,number,string][]).map(([x,y,turn,fill])=><rect key={x+'-'+y} x={x-1.1} y={y-3} width="2.200" height="6" rx="1.100" fill={fill} transform={'rotate('+turn+' '+x+' '+y+')'}/>)}</>,
  blossom:<>{flower(15,17,8.500,white,'#e0354f')}{flower(90,12,7,white,'#e0354f')}{flower(27,39,5.500,'var(--cl-rose)',yellow)}{flower(89,46,8,'var(--cl-rose)',yellow)}{flower(10,58,6,white,'#e0354f')}{([[33,8],[80,30],[17,48],[95,29],[5,34]] as [number,number][]).map(([x,y])=><ellipse key={x} cx={x} cy={y} rx="1.700" ry="2.500" fill={white} transform={'rotate(38 '+x+' '+y+')'}/>)}</>,
  umbrella:<><g transform="translate(0 3.500)"><path d="M56 2C76 2 91 14 93 30C88.500 26.500 82 26.500 78 30C73 26.500 66 26.500 61.500 30C58 27.500 54 27.500 50.500 30C46 26.500 39 26.500 34 30C30 26.500 23.500 26.500 19 30C21 14 36 2 56 2Z" fill={yellow}/><path d="M56 2V-1.500" stroke={ink} strokeWidth="1.800" strokeLinecap="round"/></g>{([[8,10],[14,24],[6,38],[13,52],[96,12],[95,40],[91,56],[21,44]] as [number,number][]).map(([x,y])=><path key={x+'.'+y} d={'M'+x+' '+y+'l-2.200 6'} stroke={white} strokeWidth="1.500" strokeLinecap="round"/>)}</>,
  sun:<><circle cx="50" cy="46" r="33" fill={yellow}/>{[0,1,2,3,4,5,6,7,8,9,10,11].map(turn=><path key={turn} d="M50 7.500V2.500" stroke={yellow} strokeWidth="3" strokeLinecap="round" transform={'rotate('+turn*30+' 50 46)'}/>)}</>,
  sea:<><path d="M0 27q6.250 -5 12.500 0t12.500 0t12.500 0t12.500 0t12.500 0t12.500 0t12.500 0t12.500 0V56H0Z" fill={sea}/><path d="M0 55q6.250 -4 12.500 0t12.500 0t12.500 0t12.500 0t12.500 0t12.500 0t12.500 0t12.500 0v5q-6.250 -4 -12.500 0t-12.500 0t-12.500 0t-12.500 0t-12.500 0t-12.500 0t-12.500 0t-12.500 0Z" fill={white}/></>,
  rain:<>{([[10,16,3.2],[90,14,3.4],[14,41,2.600],[93,37,2.600],[80,31,2.200],[24,5,2.200]] as [number,number,number][]).map(([x,y,size])=><path key={x+'.'+y} d={drop(x,y,size)} fill={sea}/>)}<ellipse cx="70" cy="76" rx="38" ry="9" fill={sea} opacity=".55"/><ellipse cx="68" cy="75" rx="27" ry="5.500" fill={white} opacity=".4"/></>
 };
 return shape==='none'?null:<svg className="cl-cover-shape" viewBox="0 0 100 130" fill="none" aria-hidden="true">{parts[shape]}</svg>;
}
/** Hình bìa: vài món đồ thật trên mảng màu phẳng. */
export function IssueArt({issue,who,eager=false}:{issue:ClothingIssue;who:ClothingWearer;eager?:boolean}){
 const rows=issue.art[who] as IssuePiece[];
 return <span className="cl-cover-art" data-shape={issue.art.shape} aria-hidden="true"><Shape shape={issue.art.shape}/>{rows.map(([id,x,y,width,turn=0,half],index)=>{const piece=wearerPiece(id,who) as ClothingPiece|null;return piece&&<span key={id+index} className="cl-cover-piece" data-half={half} style={{left:x+'%',top:y+'cqw',width:width+'%',transform:'translateX(-50%)'+(turn?' rotate('+turn+'deg)':'')} as CSSProperties}><GarmentPhoto piece={piece} eager={eager}/></span>;})}</span>;
}

/** Đầu trang Lookbook: bìa của tuần này, bốn bộ trong số, số tuần sau và những số vừa qua. */
export function ClothingIssueStand({week,who,looks,catalog,own,onOpen,onLook,onOwn}:{week:IssueWeek;who:ClothingWearer;looks:ClothingLook[];catalog:ClothingPiece[];own:IssueOutfit|null;onOpen:(id:string)=>void;onLook:(look:ClothingLook)=>void;onOwn:()=>void}){
 const {now,next,past}=week,trio=now.trio[who].flatMap(([id,when])=>{const look=looks.find(item=>item.id===id);return look?[{look,when}]:[];}),coming=looks.find(item=>item.id===next.trio[who][0][0]);
 return <section className="cl-stand" aria-label="Số tuần này">
  <button type="button" className="cl-stage cl-cover" data-tone={now.tone} aria-label={'Đọc số tuần này: '+now.title} onClick={()=>onOpen(now.id)}><IssueArt issue={now} who={who} eager/><small>Tuần này</small><strong>{issueTitle(now.title)}</strong><span className="cl-cover-pill">5 trang, đọc 3 phút</span></button>
  <div className="cl-stand-looks">{trio.map(({look,when},index)=><button type="button" key={look.id} data-tone={(['sky','pink','lime'] as const)[index]} aria-label={when+', xem bộ '+look.title} onClick={()=>onLook(look)}><OutfitFit selection={look.selection} catalog={catalog} bag={false}/></button>)}{own&&<button type="button" data-tone="lilac" aria-label={own.sample?'Bộ thứ tư ghép từ tủ của bạn':'Từ tủ của bạn, xem bộ '+own.title} onClick={onOwn}><OutfitFit selection={own.selection} catalog={catalog} bag={false}/></button>}</div>
  <p className="cl-stand-say">{own?own.sample?'Ba bộ của số này. Điểm danh tủ đồ để có bộ thứ tư từ đồ của bạn.':'Ba bộ của số này, và bộ cuối ghép từ tủ của bạn.':'Ba bộ của số này.'}</p>
  <button type="button" className="cl-stand-next" onClick={()=>onOpen(next.id)}><span className="cl-stand-doll" data-tone={next.tone} aria-hidden="true">{coming&&<OutfitFit selection={coming.selection} catalog={catalog} bag={false}/>}</span><span><small>Tuần sau</small><strong>{next.title}</strong></span><ChevronRight size={20} strokeWidth={2.1} aria-hidden="true"/></button>
  {past.length>0&&<><div className="cl-line"><h2>Số vừa qua</h2></div><div className="cl-stand-past">{past.map(issue=><button type="button" key={issue.id} data-tone={issue.tone} aria-label={'Đọc lại số '+issue.title} onClick={()=>onOpen(issue.id)}><IssueArt issue={issue} who={who}/><strong>{issue.short.replace(/^./,letter=>letter.toUpperCase())}</strong></button>)}</div></>}
 </section>;
}

type Props={issue:ClothingIssue;/** Số này ra khi nào, viết ở góc bìa. */when:string;who:ClothingWearer;looks:ClothingLook[];catalog:ClothingPiece[];own:IssueOutfit|null;/** Bộ này đã chọn cho ngày đang xem. */worn:boolean;wearLabel:string;/** Trang đang mở, để quay lại từ một bộ thì về đúng chỗ. */page:number;still:boolean;next:ClothingIssue|null;onPage:(page:number)=>void;onLook:(look:ClothingLook)=>void;onFormula:(id:string)=>void;onGuide:(id:string)=>void;onWear:(outfit:IssueOutfit)=>void;onOwn:(outfit:IssueOutfit)=>void;onRoll:()=>void;onNext:(id:string)=>void;onBack:()=>void};
/** Cuốn tạp chí năm trang: vuốt ngang để lật, trang sau trượt lên trên trang trước. */
export function ClothingIssueReader({issue,when,who,looks,catalog,own,worn,wearLabel,page,still,next,onPage,onLook,onFormula,onGuide,onWear,onOwn,onRoll,onNext,onBack}:Props){
 const track=useRef<HTMLDivElement>(null),first=useRef(page),[at,setAt]=useState(page),shown=useRef(page),formula=clothingFormula(issue.formula[who].id)!,tip=issue.tip[who],howto=clothingHowto(tip.guide)!,trio=issue.trio[who].flatMap(([id,label])=>{const look=looks.find(item=>item.id===id);return look?[{look,label}]:[];});
 useLayoutEffect(()=>{const box=track.current;if(box){box.scrollLeft=first.current*box.clientWidth;box.style.setProperty('--at',String(first.current));}},[]);
 // Xoay máy hay đổi cỡ cửa sổ thì vẫn đứng ở đúng trang đang đọc.
 useEffect(()=>{const box=track.current;if(!box||typeof ResizeObserver==='undefined')return;const watch=new ResizeObserver(()=>{box.scrollLeft=shown.current*box.clientWidth;});watch.observe(box);return()=>watch.disconnect();},[]);
 const follow=()=>{const box=track.current;if(!box?.clientWidth)return;const place=box.scrollLeft/box.clientWidth,now=Math.max(0,Math.min(4,Math.round(place)));box.style.setProperty('--at',place.toFixed(3));if(now!==shown.current){shown.current=now;setAt(now);onPage(now);}};
 const turn=(to:number)=>{const box=track.current;if(!box)return;const calm=still||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;if(box.scrollTo)box.scrollTo({left:to*box.clientWidth,behavior:calm?'auto':'smooth'});if(!box.clientWidth){shown.current=to;setAt(to);onPage(to);}};
 const sheet=(index:number,tone:string,name:string,body:ReactNode,action:ReactNode)=><article key={name} className="cl-issue-page" data-page={index} data-tone={tone} style={{'--i':index} as CSSProperties} inert={at!==index||undefined} aria-label={'Trang '+(index+1)+', '+PAGES[index]}><div className="cl-issue-body">{body}</div><div className="cl-issue-action">{action}</div></article>;
 return <section className="cl-issue" aria-label={issue.title}>
  <div className="cl-issue-frame" data-still={still||undefined}>
   <header><ClothingBack onBack={onBack}/><nav aria-label="Các trang của số này">{PAGES.map((name,index)=><button type="button" key={name} aria-label={'Trang '+(index+1)+', '+name} aria-current={at===index?'page':undefined} data-past={index<=at||undefined} onClick={()=>turn(index)}><i/></button>)}</nav></header>
   <div className="cl-issue-track" ref={track} onScroll={follow}><div>
    {sheet(0,issue.tone,'bia',<><IssueArt issue={issue} who={who} eager/><small>{when}</small><h2 data-page-title tabIndex={-1}>{issueTitle(issue.title)}</h2><p>{issue.say}</p></>,<button type="button" className="cl-button is-ink" onClick={()=>turn(1)}>Lật trang</button>)}
    {sheet(1,'white','ba-bo',<><h2>{issue.trio.title}</h2><div className="cl-issue-trio">{trio.map(({look,label},index)=><button type="button" key={look.id} data-tone={TONES[index]} aria-label={label+', xem bộ '+look.title} onClick={()=>onLook(look)}><Fit selection={look.selection} catalog={catalog} bag={false} label={look.alt}/><strong>{label}</strong><small>{outfitTitle(look.title)}</small></button>)}</div></>,<p>Chạm một bộ để xem từng món.</p>)}
    {sheet(2,'lilac','cong-thuc',<><h2>{formula.title}</h2><p>{issue.formula[who].say}</p><FormulaPair formula={formula} who={who}/></>,<button type="button" className="cl-button is-ink" onClick={()=>onFormula(formula.id)}>Mở công thức</button>)}
    {sheet(3,howto.tone==='lilac'?'mint':howto.tone,'meo-cham',<><h2>{tip.title}</h2><p>{tip.say}</p><span className="cl-issue-tip">{
     // eslint-disable-next-line @next/next/no-img-element -- hình cắt nền nằm ngay trong app
     <img src={howtoPicture(howto.id,tip.step,who)} alt={howtoStep(howto,tip.step,who).alt} width={340} height={howtoHeight(howto,tip.step)} loading="lazy" decoding="async" draggable={false}/>}</span></>,<button type="button" className="cl-button is-ink" onClick={()=>onGuide(tip.guide)}><BookOpen size={20} strokeWidth={2.1}/>Làm theo hình</button>)}
    {sheet(4,'sun','tu-cua-ban',own?<><h2>{own.sample?'Bộ này chờ đồ của bạn':own.miss?'Từ tủ của bạn':issue.mine.title}</h2><p>{own.sample?'Ghi vài món đang có, trang sẽ ghép một bộ đúng chủ đề từ tủ của bạn.':own.miss?issue.mine.miss:outfitTitle(own.title)}</p><div className="cl-issue-own" data-sample={own.sample||undefined}><button type="button" aria-label={own.sample?'Bộ mẫu '+own.title:'Xem bộ '+own.title} onClick={()=>onOwn(own)}><Fit selection={own.selection} catalog={catalog} bag={false}/></button>{!own.sample&&<div>{own.miss&&<h3>{outfitTitle(own.title)}</h3>}<ReasonList reasons={own.reasons.slice(0,own.miss?2:3)} occasion={own.occasion}/></div>}</div></>:null,own&&(own.sample?<button type="button" className="cl-button is-ink" onClick={onRoll}><ClipboardList size={20} strokeWidth={2.1}/>Điểm danh tủ đồ</button>:<button type="button" className="cl-button is-ink" data-done={worn||undefined} onClick={()=>onWear(own)}>{worn&&<Check size={19} strokeWidth={2.6}/>}{worn&&wearLabel==='Mặc bộ này'?'Hôm nay mặc bộ này':wearLabel}</button>))}
    <span className="cl-issue-stops" aria-hidden="true">{PAGES.map(name=><i key={name}/>)}</span>
   </div></div>
   {at<4&&<button type="button" className="cl-round cl-issue-turn" aria-label="Trang sau" onClick={()=>turn(at+1)}><ChevronRight size={23} strokeWidth={2.3}/></button>}
  </div>
  {next&&<button type="button" className="cl-stand-next is-after" onClick={()=>onNext(next.id)}><span className="cl-stand-mini" data-tone={next.tone} aria-hidden="true"><IssueArt issue={next} who={who}/></span><span><small>Tuần sau</small><strong>{next.title}</strong></span><ChevronRight size={20} strokeWidth={2.1} aria-hidden="true"/></button>}
 </section>;
}
