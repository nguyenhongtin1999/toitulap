'use client';
import {useEffect,useMemo,useState} from 'react';
import {CalendarCheck,ChevronLeft,ChevronRight,Download,Send} from 'lucide-react';
import type {ClothingPiece,ClothingSelection} from '../content/clothing-catalog';
import {monthCardFile} from '../lib/clothing-card';
import {monthGrid,monthName,type monthStory,type monthDays} from '../lib/clothing-month.mjs';
import {siteName} from '../lib/explore-links';
import {loadGarmentPhoto} from '../lib/garment-photos';
import {ClothingBack} from './clothing-detail';
import {GarmentPhoto,GarmentTile,OutfitFit} from './clothing-fit';

export type MonthStory=ReturnType<typeof monthStory>;
export type MonthDays=ReturnType<typeof monthDays>;
type Drawn={key:string;url:string;file:File};
const WEEK=['T2','T3','T4','T5','T6','T7','CN'],COUNT=['','một','hai','ba','bốn'];
/** Ba từ gọi tên cả tháng; mới ghi vài ngày thì nói đúng là mới ghi vài ngày. */
export const monthTitle=(story:MonthStory)=>story.words.length?story.words.join(', '):story.days?'Mới ghi '+COUNT[story.days]+' ngày':'Chưa ghi ngày nào';
const monthNote=(story:MonthStory)=>story.words.length?'Đã mặc '+story.days+' ngày, '+story.looks+' bộ khác nhau.':story.days?'Ghi đủ năm ngày là trang gọi được tên cả tháng.':'Mặc xong bộ nào thì bấm Đã mặc, trang tự điền vào đây.';

/** Dải màu hay mặc trong tháng. Chưa có gì thì để khung trống, không vẽ màu giả. */
function ColourBar({story,named=false}:{story:MonthStory;named?:boolean}){
 return <span className="cl-month-bar" role="img" aria-label={story.colours.length?'Màu hay mặc: '+story.colours.map(colour=>colour.word+' '+colour.share+'%').join(', '):'Chưa có màu nào'} data-empty={!story.colours.length||undefined}>{story.colours.map(colour=><i key={colour.word} style={{flexGrow:colour.share,background:colour.hex}}>{named&&colour.share>=17&&<em data-ink={/^(?:đen|navy|nâu|đỏ|xám)$/.test(colour.word)||undefined}>{colour.word}</em>}</i>)}</span>;
}

/** Thẻ của tháng trong Đã lưu; cuối tháng và đầu tháng sau thì đứng trên cùng. */
export function ClothingMonthCard({month,story,due,onOpen}:{month:string;story:MonthStory;due:boolean;onOpen:()=>void}){
 return <button type="button" className="cl-month-card" data-tone="lilac" data-due={due||undefined} onClick={onOpen}><span><small>{due&&story.days?'Nhìn lại '+monthName(month).toLowerCase():monthName(month)+' của bạn'}</small><strong>{monthTitle(story)}</strong><em>{monthNote(story)}</em></span><span className="cl-month-peek" aria-hidden="true">{story.heroes.map(({piece})=><span key={piece.id}><GarmentPhoto piece={piece}/></span>)}{!story.heroes.length&&<CalendarCheck size={34} strokeWidth={1.8}/>}</span><ColourBar story={story}/></button>;
}

type Props={month:string;/** Những tháng có gì để xem, mới nhất đứng trước. */months:string[];today:string;days:MonthDays;story:MonthStory;catalog:ClothingPiece[];owner:string;cloud:boolean;onMonth:(month:string)=>void;onLook:(selection:ClothingSelection,occasion:string)=>void;onChoose:()=>void;onBack:()=>void};
/** Nhìn lại một tháng: màu hay mặc, ba món chủ lực, tờ lịch chạm được, và một tấm ảnh để gửi nếu thích. */
export function ClothingMonthPage({month,months,today,days,story,catalog,owner,cloud,onMonth,onLook,onChoose,onBack}:Props){
 const weeks=useMemo(()=>monthGrid(month),[month]),byDay=useMemo(()=>new Map(days.map(row=>[row.day,row])),[days]),at=months.indexOf(month),ready=story.words.length>0,name=monthName(month),title=monthTitle(story),key=ready?month+JSON.stringify(days.map(row=>[row.day,row.looks.at(-1)!.selection])):'';
 const [drawn,setDrawn]=useState<Drawn|null>(null),[failed,setFailed]=useState(''),[said,setSaid]=useState('');
 // Vẽ sẵn ngay khi mở: iPhone chỉ cho gửi ảnh trong đúng cú chạm, không chờ vẽ xong được.
 useEffect(()=>{if(!key)return;let live=true,url='';monthCardFile({name:name+' của tôi',title,colours:story.colours,heroes:story.heroes,weeks:weeks.map(week=>week.map(day=>({date:day?Number(day.slice(8)):0,selection:byDay.get(day)?.looks.at(-1)?.selection||null}))),site:siteName()},catalog,id=>loadGarmentPhoto(owner,id,cloud)).then(file=>{if(!live)return;url=URL.createObjectURL(file);setFailed('');setDrawn({key,url,file});}).catch(()=>{if(live)setFailed(key);});return()=>{live=false;if(url)window.setTimeout(()=>URL.revokeObjectURL(url),400);};
  // eslint-disable-next-line react-hooks/exhaustive-deps -- key gom đủ tháng và từng bộ đã mặc
 },[key,owner,cloud]);
 const card=drawn?.key===key?drawn:null,sends=!!card&&typeof navigator!=='undefined'&&!!navigator.canShare?.({files:[card.file]});
 const send=async()=>{if(!card)return;setSaid('');try{await navigator.share({files:[card.file],title:name+' của tôi'});}catch(error){if((error as Error)?.name!=='AbortError')setSaid('Máy chưa mở được bảng gửi. Bạn lưu ảnh rồi gửi nhé.');}};
 const keep=(main:boolean)=><a className={'cl-button '+(main?'is-sun':'is-card')} href={card?.url} download="nhin-lai-thang.jpg" aria-disabled={!card||undefined} onClick={event=>{if(!card)event.preventDefault();else setSaid('Ảnh nằm trong mục Tải về của máy.');}}><Download size={20} strokeWidth={2.1}/>Lưu ảnh</a>;
 return <section className="cl-month">
  <section className="cl-stage cl-month-stage" data-tone="lilac"><header><ClothingBack onBack={onBack}/>{months.length>1&&<div><button type="button" className="cl-round" aria-label="Tháng trước" disabled={at>=months.length-1} onClick={()=>{setSaid('');onMonth(months[at+1]);}}><ChevronLeft size={21} strokeWidth={2.2}/></button><button type="button" className="cl-round" aria-label="Tháng sau" disabled={at<=0} onClick={()=>{setSaid('');onMonth(months[at-1]);}}><ChevronRight size={21} strokeWidth={2.2}/></button></div>}</header>
   <small>{name} của bạn</small><h2 tabIndex={-1} data-page-title>{title}</h2><p>{monthNote(story)}</p>
   <ColourBar story={story} named/>
   <div className="cl-month-heroes">{[0,1,2].map(index=>{const hero=story.heroes[index];return hero?<span key={hero.piece.id}><GarmentTile piece={hero.piece}/><strong>{hero.name}</strong><small>{hero.times} lần</small></span>:<span key={index} data-empty aria-hidden="true"/>;})}</div></section>
  <div className="cl-month-grid" role="table" aria-label={'Lịch những bộ đã mặc, '+name.toLowerCase()}><div role="row">{WEEK.map(day=><span role="columnheader" key={day}>{day}</span>)}</div>{weeks.map(week=><div role="row" key={week.find(Boolean)}>{week.map((day,index)=>{const row=byDay.get(day),look=row?.looks.at(-1),date=Number(day.slice(8));return <span role="cell" key={day||index} data-today={day===today||undefined}>{look?<button type="button" aria-label={'Ngày '+date+', xem bộ đã mặc'+(row!.looks.length>1?', hôm đó có '+row!.looks.length+' bộ':'')} onClick={()=>onLook(look.selection,look.occasion)}><b>{date}</b><OutfitFit selection={{...look.selection,bag:'bag-none'}} catalog={catalog} bag={false}/></button>:day?<i>{date}</i>:null}</span>;})}</div>)}</div>
  {ready?<div className="cl-bar">{sends?<><button type="button" className="cl-button is-sun" onClick={()=>void send()}><Send size={20} strokeWidth={2.1}/>Gửi cho bạn bè</button>{keep(false)}</>:keep(true)}</div>:<div className="cl-bar"><button type="button" className="cl-button is-sun" onClick={onChoose}>{story.days?'Xem bộ hôm nay':'Chọn bộ hôm nay'}</button></div>}
  <p className="cl-trip-said" role="status">{said||(failed===key&&key?'Máy chưa vẽ được ảnh. Bạn chụp màn hình trang này cũng được.':'')}</p>
  <p className="cl-note">{ready?'Ảnh vẽ ngay trên máy của bạn, chỉ gửi đi khi bạn bấm gửi, không kèm tên hay tài khoản.':'Lịch này chỉ nằm trên máy của bạn.'}{sends&&' Muốn cất vào Ảnh trên iPhone thì bấm gửi rồi chọn Lưu hình ảnh.'}</p>
 </section>;
}
