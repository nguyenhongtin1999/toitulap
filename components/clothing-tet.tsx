'use client';
import {useState} from 'react';
import {ArrowUpRight,Camera,Check,ChevronRight,CircleAlert,Luggage,PackageOpen,Plus,RotateCcw,Shuffle,SlidersHorizontal,Undo2,X} from 'lucide-react';
import type {ClothingPiece} from '../content/clothing-catalog';
import type {ClothingBoard,ClothingReason} from '../lib/clothing-types';
import {effectiveClothing} from '../lib/clothing-os.mjs';
import {TET_CLIMATE,TET_CLIMATE_SOURCE,TET_FEELS} from '../lib/clothing-tet.mjs';
import {WEATHER_CITIES} from '../lib/widget-weather.mjs';
import {ClothingBack} from './clothing-detail';
import {GarmentPhoto,OutfitFit} from './clothing-fit';
import {ClothingPick,SkyMark,tetChoices,type ClothingChoice} from './clothing-pick';
import {restChoice} from './clothing-habits';
import {dayPieces} from './clothing-week';
import {useTurnSwipe} from './use-turn-swipe';
import type {ClothingTet,TetRow} from './use-clothing-tet';

// Tám màu cho tối đa tám ngày, hai ngày liền nhau không cùng màu; có bộ hay chưa thì khung vẫn vậy.
const TONES=['sun','peach','pink','lilac','white','mint','sky','lime'] as const;
const WEEKDAY=['Chủ nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'];
const dateLine=(day:string)=>{const [,month,date]=day.split('-').map(Number);return WEEKDAY[new Date(day+'T12:00:00Z').getUTCDay()]+', '+date+'/'+month;};
const PLACES:ClothingChoice[]=[...Object.entries(WEATHER_CITIES as Record<string,{name:string}>).map(([id,{name}])=>{const [low,high]=(TET_CLIMATE as Record<string,number[]>)[id];return {id,title:name,note:low+' đến '+high+'°'};}),...TET_FEELS.map(({id,title,t})=>({id,title,note:'chừng '+t+'°',section:'Quê ở nơi khác'}))];
const CHOICES:ClothingChoice[]=[...tetChoices(),{...restChoice,section:undefined}];
const ICON={warn:[CircleAlert,'rose'],do:[Check,'mint'],avoid:[X,'pink']} as const;

/** Ba bông mai nở ở góc: hoa phẳng năm cánh, chỉ để biết đây là góc Tết. */
function Mai(){
 const flower=(x:number,y:number,s:number,turn:number)=><g key={x} transform={'translate('+x+' '+y+') scale('+s+') rotate('+turn+')'}>{[0,72,144,216,288].map(angle=><path key={angle} transform={'rotate('+angle+')'} d="M0-3C-9-9-10-21-4-26-2-28 2-28 4-26 10-21 9-9 0-3Z" fill="#ffd43a"/>)}<circle r="4.600" fill="#e0701c"/>{[36,108,180,252,324].map(angle=><circle key={angle} r="1.500" cx={8.4*Math.sin(angle*Math.PI/180)} cy={-8.4*Math.cos(angle*Math.PI/180)} fill="#e0701c"/>)}</g>;
 return <svg className="cl-tet-mai" viewBox="0 0 150 110" aria-hidden="true"><path d="M150 4C122 10 104 26 88 48M112 22C100 20 88 22 76 30" fill="none" stroke="#7a1f22" strokeWidth="4.500" strokeLinecap="round"/>{flower(118,34,1.08,8)}{flower(72,34,.78,-20)}{flower(84,74,.62,30)}<circle cx="62" cy="58" r="5" fill="#ffd43a"/><circle cx="104" cy="74" r="3.800" fill="#ffd43a"/></svg>;
}

/** Thẻ đỏ trên đầu trang Đã lưu, chỉ có trong mùa Tết. */
export function ClothingTetCard({tet,onOpen}:{tet:Pick<ClothingTet,'season'|'stage'|'todo'>;onOpen:()=>void}){
 const {left}=tet.season;
 return <button type="button" className="cl-tet-card" onClick={onOpen}><Mai/><span><strong>Tết này mặc gì</strong><small>{left>0?'Còn '+left+' ngày'+(tet.stage!=='giu'?', mỗi ngày một bộ':tet.todo?' và '+tet.todo+' việc nhỏ':', đồ đã sẵn sàng'):'Hôm nay mùng '+(1-left)+', xem lịch mặc'}</small></span><i aria-hidden="true"><ChevronRight size={22} strokeWidth={2.4}/></i></button>;
}

type RowProps={row:TetRow;tone:string;catalog:ClothingPiece[];sample:boolean;waiting:boolean;open:boolean;onOpen:()=>void;onTurn:(step:1|-1)=>boolean;onWhen:(value:string)=>void;onChoose:()=>void;onTune:(board:ClothingBoard)=>void;reasons:()=>ClothingReason[]};
/** Một ngày Tết: vuốt để đổi bộ, chạm viên bên phải để đổi việc, chạm vào đồ để xem cả bộ và vì sao. */
function TetDayRow({row,tone,catalog,sample,waiting,open,onOpen,onTurn,onWhen,onChoose,onTune,reasons}:RowProps){
 const {day,board,event,rest,sky,turns}=row,{tapped,bind}=useTurnSwipe(turns,onTurn),name=day.label+', '+dateLine(day.day),say=rest?'Ở nhà':event?.title||row.occasion,fixed=!!board&&!turns&&!sample;
 return <div className="cl-day cl-tet-day" data-tone={tone} data-day={day.day} data-turns={turns||undefined} data-open={open||undefined}>
  <span className="cl-tet-when"><b>{day.label}</b><small>{dateLine(day.day)}</small></span>
  {board?<button type="button" key={JSON.stringify(board.selection)} className="cl-day-outfit" {...bind} aria-expanded={open} aria-label={name+': '+board.name+(sample?', bộ mẫu':'')+'. Xem vì sao'+(turns?', mũi tên trái phải để đổi bộ':'')} onClick={()=>{if(tapped())onOpen();}}>{dayPieces(effectiveClothing(board.selection,catalog) as ClothingPiece[]).map(piece=><span key={piece.id} data-slot={piece.slot} data-kind={piece.kind||undefined}><GarmentPhoto piece={piece}/></span>)}</button>
   :rest||waiting?<span className="cl-tet-rest" role={waiting&&!rest?'status':undefined}>{rest?'':'Đang ghép'}</span>:<button type="button" className="cl-day-add" aria-label={'Chọn bộ cho '+name} onClick={onChoose}><Plus size={20} strokeWidth={2.4}/>Chọn bộ</button>}
  <div className="cl-day-side">{sky.told&&<span role="img" aria-label={'Dự báo '+sky.t+' độ'+(sky.rain?', có mưa':'')}><SkyMark sky={{...sky,text:sky.t>=30?'nắng':'mát'}}/>{sky.t}°</span>}{fixed?<em>{say}</em>:<ClothingPick small label={'Việc của '+name} value={rest?'nghi':event?.id||''} choices={CHOICES} say={say} tone="veil" onChange={onWhen}/>}</div>
  {open&&board&&<div className="cl-tet-why"><OutfitFit selection={board.selection} catalog={catalog} label={board.name}/><div><strong>{board.name}{sample?', bộ mẫu':''}</strong><ul>{reasons().map(({icon,text})=>{const [Icon,mark]=ICON[icon as keyof typeof ICON]||ICON.do;return <li key={text}><i data-tone={mark} aria-hidden="true"><Icon size={16} strokeWidth={2.6}/></i><span>{text}</span></li>;})}</ul>{!sample&&<p>{turns&&<button type="button" className="cl-pill" onClick={()=>onTurn(1)}><Shuffle size={17} strokeWidth={2.2}/>Bộ khác</button>}<button type="button" className="cl-pill" onClick={()=>onTune(board)}><SlidersHorizontal size={17} strokeWidth={2.2}/>Tự chỉnh</button></p>}</div></div>}
 </div>;
}

type Props={tet:ClothingTet;catalog:ClothingPiece[];onBack:()=>void;onRoll:()=>void;onChoose:(day:string)=>void;onTune:(board:ClothingBoard)=>void;onSort:()=>void;onGroup:()=>void;onTrip:()=>void};
/** Tết này mặc gì: từ 28 Chạp tới mùng 5, mỗi ngày một việc, mỗi việc một bộ ghép sẵn từ tủ. */
export function ClothingTetPage({tet,catalog,onBack,onRoll,onChoose,onTune,onSort,onGroup,onTrip}:Props){
 const {season,stage,place,rows,tasks,done}=tet,[open,setOpen]=useState(''),city=PLACES.find(item=>item.id===place)||PLACES[0],feel=TET_FEELS.some(item=>item.id===place),told=rows.some(row=>row.sky.told),range=(TET_CLIMATE as Record<string,number[]>)[place],empty=!tet.waiting&&rows.every(row=>!row.board&&!row.rest),luggage=stage!=='mau'&&tet.count>1?tet.trip().pieces.length:0;
 return <section className="cl-tet">
  <div className="cl-week cl-tet-plan" aria-label={'Lịch mặc Tết '+season.year}>
   <header><Mai/><div className="cl-look-top"><ClothingBack onBack={onBack}/></div><h2 tabIndex={-1} data-page-title>Tết này mặc gì</h2><p>{season.left>1?'Còn '+season.left+' ngày tới mùng 1, '+dateLine(season.first).replace(/^T/,'t'):season.left===1?'Mai là mùng 1':season.left===0?'Hôm nay mùng 1, chúc mừng năm mới':'Hôm nay mùng '+(1-season.left)}</p>
    <p className="cl-tet-place">Ăn Tết ở <ClothingPick small label="Ăn Tết ở đâu" value={place} choices={PLACES} say={feel?city.title.toLowerCase():city.title} tone="sun" onChange={tet.onPlace}/>{told?', trời theo dự báo':range?<>, <span>{'thường '+range[0]+' đến '+range[1]+'°'}</span></>:''}</p></header>
   <div className="cl-week-plan">{stage==='mau'?<><div><button type="button" className="cl-button is-sun" onClick={onRoll}>Điểm danh tủ đồ</button></div><p>Đây là bộ mẫu để xem cách mặc. Ghi vài món đang có, trang sẽ ghép từ đúng tủ của bạn.</p></>
    :stage==='nhap'?<><div><button type="button" className="cl-button is-sun" disabled={tet.waiting||empty} onClick={tet.onKeep}><Check size={20} strokeWidth={2.5}/>Giữ lịch này</button></div><p>{empty?'Tủ chưa có bộ sạch nào hợp. Đổi việc của ngày, hoặc điểm danh thêm vài món.':'Vuốt một ngày để đổi bộ, chạm để xem vì sao.'}</p></>
    :<><div><button type="button" className="cl-button is-calm" onClick={tet.onAgain}><RotateCcw size={19} strokeWidth={2.2}/>Xếp lại cả Tết</button></div><p role="status">{tet.undo?<strong>Đã giữ lịch.</strong>:null}Tới ngày nào, trang chính mở sẵn bộ của ngày đó.{tet.undo&&<button type="button" onClick={tet.undo}><Undo2 size={16} strokeWidth={2.2}/>Hoàn tác</button>}</p></>}</div>
   {rows.map((row,index)=><TetDayRow key={row.day.day} {...{row,catalog,onTune}} tone={TONES[index%8]} sample={stage==='mau'} waiting={tet.waiting} open={open===row.day.day} onOpen={()=>setOpen(open===row.day.day?'':row.day.day)} onTurn={step=>tet.onTurn(row.day.day,step)} onWhen={value=>tet.onWhen(row.day.day,value)} onChoose={()=>onChoose(row.day.day)} reasons={()=>tet.reasons(row)}/>)}
  </div>
  {tasks.length>0&&<><div className="cl-line"><h2>{season.left>0?'Nên xong trước Tết':'Nhớ trong mấy ngày Tết'}</h2><span>{tasks.filter(task=>done.includes(task.id)).length} trên {tasks.length}</span></div><section className="cl-checks">{tasks.map(task=><label key={task.id}><input type="checkbox" checked={done.includes(task.id)} onChange={()=>tet.onDone(task.id)}/><span>{task.title}<small>{task.note}</small></span></label>)}</section></>}
  <div className="cl-line"><h2>Còn việc nữa</h2></div>
  <button type="button" className="cl-go" onClick={onSort}><PackageOpen size={20} strokeWidth={2.1}/><span>Dọn tủ đón Tết<small>Mặc tiếp, sửa hay cho đi</small></span><ChevronRight size={19} strokeWidth={2.1}/></button>
  <button type="button" className="cl-go" onClick={onGroup}><Camera size={20} strokeWidth={2.1}/><span>Hẹn màu ảnh Tết<small>Chia sẵn ai mặc màu gì, gửi cả nhà</small></span><ChevronRight size={19} strokeWidth={2.1}/></button>
  {luggage>0&&<button type="button" className="cl-go" onClick={onTrip}><Luggage size={20} strokeWidth={2.1}/><span>Mang về quê {luggage} món này<small>Xếp đúng những món trong lịch</small></span><ChevronRight size={19} strokeWidth={2.1}/></button>}
  <p className="cl-note">Việc của từng ngày theo câu “Mùng một Tết cha, mùng hai Tết mẹ, mùng ba Tết thầy”, nhà bạn khác thì đổi lại. {told?'Ngày gần dùng dự báo, ngày xa dùng':'Khi còn xa ngày, trang dùng'} mức nhiệt thường gặp tháng Hai: <a href={TET_CLIMATE_SOURCE.url} target="_blank" rel="noopener noreferrer">{TET_CLIMATE_SOURCE.label.split(',')[0]}<ArrowUpRight size={13} strokeWidth={2.3} aria-hidden="true"/></a></p>
 </section>;
}
