'use client';
import {useEffect,useMemo,useState} from 'react';
import type {ClothingLook,ClothingOccasion,ClothingPiece,ClothingSelection,ClothingWearer} from '../content/clothing-catalog';
import type {ClothingBoard,ClothingReason} from '../lib/clothing-types';
import {dayAfter,daySky,noteDay} from '../lib/clothing-day.mjs';
import {clothingEvent,type ClothingEvent} from '../lib/clothing-events.mjs';
import {CLOTHING_BOARD_LIMIT} from '../lib/clothing-records.mjs';
import {clothingHistory,outfitKey,outfitReasons,suggestOutfits} from '../lib/clothing-match.mjs';
import {planWeek,weekSpent} from '../lib/clothing-plan.mjs';
import {tetClimate,tetSeason,type TetDay} from '../lib/clothing-tet.mjs';
import {tetTasks,tetTrip,tetWhen} from '../lib/clothing-tet-plan.mjs';
import {WEATHER_CITIES,loadWidgetWeather} from '../lib/widget-weather.mjs';
import type {ClothingWardrobe} from './clothing-now';
import type {ClothingDayBook} from './use-clothing-day';

type Sky={t:number;rain:boolean;/** Có khi đã tới tầm dự báo, không còn là mức thường gặp. */told?:boolean};
type Slot={day:string;occasion:ClothingOccasion;event:ClothingEvent|null;rest:boolean;old?:ClothingSelection|null};
type Row={day:TetDay;board:ClothingBoard|null;event:ClothingEvent|null;occasion:ClothingOccasion;rest:boolean;sky:Sky;/** Bộ này vuốt đổi được. */turns:boolean};
/** Lịch Tết đang ở đâu: tủ thiếu đồ nên bày bộ mẫu, đang xem bản trang ghép, hay đã giữ. */
export type TetStage='mau'|'nhap'|'giu';
type Input={/** Đang mở trang Tết: chỉ khi đó mới ghép và mới đọc dự báo nơi ăn Tết. */active:boolean;owner:string;who:ClothingWearer;today:string;short:boolean;/** Bộ của bên đang xem. */boards:ClothingBoard[];/** Mọi bộ, để biết lịch vừa xếp có bị đổi tiếp chưa. */all:ClothingBoard[];catalog:ClothingPiece[];closet:ClothingPiece[];wardrobe:ClothingWardrobe;entries?:Record<string,{careStage:string}>;looks:ClothingLook[];pins:string[];wears:{pieceId:string;day:string}[];book:ClothingDayBook;cityId:string;ride:boolean;
 update:(change:(book:ClothingDayBook)=>ClothingDayBook)=>void;/** Mọi bộ đang có, đã dọn bộ cũ, để chèn lịch Tết vào. */roomy:()=>ClothingBoard[];write:(boards:ClothingBoard[])=>boolean;say:(text:string)=>void};
const seasons=new Map<string,{season:ReturnType<typeof tetSeason>;/** Những ngày Tết từ hôm nay trở đi. */days:TetDay[]}>();
/** Mùa Tết nhìn từ một ngày, mỗi ngày chỉ tính một lần. */
const seasonOf=(today:string)=>{let row=seasons.get(today);if(!row){const season=tetSeason(today);row={season,days:season.days.filter(item=>item.day>=today)};seasons.clear();seasons.set(today,row);}return row;};
/** Bộ trang ghép cho một ngày, người dùng chưa mặc và chưa ghi gì: thay được khi xếp lại hay khi vuốt. */
const loose=(board:ClothingBoard)=>!!board.auto&&!!board.week&&!board.note&&!board.layout&&!board.wornOn;

/**
 * Lịch mặc từ 28 Chạp tới mùng 5. Mở trang là thấy cả lịch đã ghép sẵn; chưa bấm giữ thì chưa ghi gì.
 * Ngày người dùng tự chọn bộ thì luôn đứng yên. Vuốt và đổi việc dùng chung một đường cho bản đang xem và bản đã giữ.
 */
export function useClothingTet({active,owner,who,today,short,boards,all,catalog,closet,wardrobe,entries,looks,pins,wears,book,cityId,ride,update,roomy,write,say}:Input){
 const {season,days}=seasonOf(today),note=book.tet?.y===season.year?book.tet:null,place=note?.p||cityId,near=days.some(item=>item.day<=dayAfter(today,6));
 const [reading,setReading]=useState<{place:string;value:Awaited<ReturnType<typeof loadWidgetWeather>>}|null>(null),[draft,setDraft]=useState<{seed:string;boards:ClothingBoard[]}|null>(null),[undo,setUndo]=useState<{before:ClothingBoard[];after:string}|null>(null),[drawn,setDrawn]=useState(false);
 useEffect(()=>{if(!active||!near||!Object.hasOwn(WEATHER_CITIES,place))return;const controller=new AbortController();loadWidgetWeather(place,{signal:controller.signal}).then(value=>{if(!controller.signal.aborted)setReading({place,value});}).catch(()=>{/* chưa có dự báo: dùng mức thường gặp */});return()=>controller.abort();},[active,near,place]);
 // Trang hiện khung bảy ngày trước, ghép bộ ngay nhịp sau, để máy yếu vẫn mở trang tức thì.
 useEffect(()=>{if(!active)return;const frame=requestAnimationFrame(()=>setDrawn(true));return()=>{cancelAnimationFrame(frame);setDrawn(false);};},[active]);
 const skyOn=(day:string,late:boolean):Sky=>{
  const value=reading?.place===place?reading.value:null,told=value?daySky(value,day):null,row=value&&[...(value.ahead||[]),...(value.forecast||[])].find(item=>item.day===day);
  return told?{t:late&&row?Math.round(row.min)+1:told.t,rain:told.rain,told:true}:tetClimate(place,late);
 };
 const saved=days.flatMap(item=>boards.find(board=>board.day===item.day)||[]),kept=saved.some(loose),stage:TetStage=short&&!kept?'mau':kept||saved.length===days.length?'giu':'nhap';
 const pick=(slot:Slot,taken:ClothingBoard[],spent:Record<string,number>,limit=14,sample=false)=>suggestOutfits({catalog:closet,wardrobe,occasion:slot.occasion,sky:skyOn(slot.day,!!slot.event?.late),looks,pins,boards:taken,wears,day:slot.day,event:slot.event,who,ride,spent,limit,sample}) as {selection:ClothingSelection;title:string;exact:boolean;score:number}[];
 const make=(slot:Slot,outfit:{selection:ClothingSelection;title:string},week:1|2=1):ClothingBoard=>({id:crypto.randomUUID(),name:outfit.title,note:'',occasion:slot.occasion,selection:outfit.selection,day:slot.day,auto:true,week,...(slot.event?{event:slot.event.id}:{})});
 const slotOf=(item:TetDay,old:ClothingSelection|null=null):Slot=>({...(tetWhen(item,book.days[item.day]) as Omit<Slot,'day'>),day:item.day,old});
 /** Ghép cho những ngày còn trống. Món đang giặt không được chọn; tủ chưa đủ đồ thì ghép từ món mẫu để xem cách mặc. */
 const build=(targets:Slot[],fixed:ClothingBoard[],sample=false)=>(planWeek({slots:targets.filter(slot=>!slot.rest),boards:fixed,catalog,pick:(slot:Slot,taken:ClothingBoard[],spent:Record<string,number>)=>pick(slot,taken,spent,14,sample)}).chosen as (Slot&{selection:ClothingSelection;title:string})[]).map(slot=>make(slot,slot));
 // Bản nháp chỉ ghép lại khi đổi nơi ăn Tết, đổi tủ hay đổi bên; đổi việc hoặc vuốt một ngày thì các ngày khác đứng yên.
 const seed=JSON.stringify([owner,who,place,season.first,!!reading&&reading.place===place,ride,stage,wardrobe,saved.map(board=>board.id)]);
 const first=useMemo(()=>active&&drawn&&stage!=='giu'?build(days.filter(item=>!saved.some(board=>board.day===item.day)).map(item=>slotOf(item)),boards.filter(board=>board.day),stage==='mau'):[],
  // eslint-disable-next-line react-hooks/exhaustive-deps -- seed gom đủ những gì làm bản ghép đổi; phần còn lại là đối tượng mới ở mỗi lần vẽ
  [active,drawn,seed]);
 const shown=stage==='giu'?saved:[...saved,...(draft?.seed===seed?draft.boards:first)];
 const rows:Row[]=days.map(item=>{const board=shown.find(entry=>entry.day===item.day)||null,when=tetWhen(item,book.days[item.day],board) as Omit<Slot,'day'>;return {day:item,board,event:when.event,occasion:when.occasion,rest:when.rest,sky:skyOn(item.day,!!when.event?.late),turns:!!board&&loose(board)&&stage!=='mau'};});
 /** Đổi bộ của một ngày: bản đang xem thì đổi tại chỗ, bản đã giữ thì ghi luôn. */
 const place1=(day:string,next:ClothingBoard|null)=>{if(stage==='giu')return write([...(next?[next]:[]),...roomy().filter(board=>board.day!==day||!loose(board))]);setDraft({seed,boards:[...(draft?.seed===seed?draft.boards:first).filter(board=>board.day!==day),...(next?[next]:[])]});return true;};
 const turn=(day:string,step:1|-1)=>{
  const row=rows.find(entry=>entry.day.day===day),board=row?.board;if(!row?.turns||!board)return false;
  const others=[...boards.filter(entry=>entry.day!==day),...shown.filter(entry=>entry.day!==day&&!boards.includes(entry))],slot={day,occasion:board.occasion,event:clothingEvent(board.event),rest:false},all=pick(slot,others,weekSpent(others,day,catalog),8),list=all.some(entry=>entry.exact)?all.filter(entry=>entry.exact):all,at=list.findIndex(entry=>outfitKey(entry.selection)===outfitKey(board.selection)),next=list[at<0?0:(at+step+list.length)%list.length];
  if(!next||outfitKey(next.selection)===outfitKey(board.selection)){say('Tủ chưa có bộ sạch nào khác hợp với ngày này.');return false;}
  return place1(day,{...board,name:next.title,selection:next.selection,week:2});
 };
 const setWhen=(day:string,value:string)=>{
  const event=clothingEvent(value),rest=value==='nghi',row=rows.find(entry=>entry.day.day===day);update(now=>noteDay(now,day,{o:event?.base||'',e:event?.id||'',r:rest?1:0,u:0}));
  if(row?.board&&!loose(row.board))return;if(rest||!event){place1(day,null);return;}
  const others=[...boards.filter(entry=>entry.day!==day),...shown.filter(entry=>entry.day!==day&&!boards.includes(entry))],slot={day,occasion:event.base as ClothingOccasion,event,rest:false},best=pick(slot,others,weekSpent(others,day,catalog),8,stage==='mau')[0];
  place1(day,best?make(slot,best,2):null);if(!best)say('Tủ chưa có bộ sạch hợp để '+event.go+'.');
 };
 const keep=()=>{const now=roomy(),next=[...shown.filter(board=>!saved.includes(board)),...now];if(next.length>CLOTHING_BOARD_LIMIT){say('Album chỉ giữ '+CLOTHING_BOARD_LIMIT+' bộ. Bỏ bớt '+(next.length-CLOTHING_BOARD_LIMIT)+' bộ trong Đã lưu rồi giữ lịch.');return false;}if(!write(next))return false;setUndo({before:all,after:JSON.stringify(next)});setDraft(null);return true;};
 /** Xếp lại những ngày trang đã ghép; ngày tự chọn đứng yên, và luôn hoàn tác được. */
 const again=()=>{
  const old=saved.filter(loose),fixed=roomy().filter(board=>!old.some(entry=>entry.id===board.id)),targets=rows.filter(row=>!row.rest&&(!row.board||loose(row.board))).map(row=>({day:row.day.day,occasion:row.occasion,event:row.event,rest:false,old:row.board?.selection||null})),next=[...build(targets,fixed),...fixed];
  if(next.length>CLOTHING_BOARD_LIMIT){say('Album chỉ giữ '+CLOTHING_BOARD_LIMIT+' bộ. Bỏ bớt vài bộ trong Đã lưu rồi xếp lại.');return;}if(write(next))setUndo({before:all,after:JSON.stringify(next)});
 };
 const undoable=!!undo&&JSON.stringify(all)===undo.after;
 const history=clothingHistory({boards:boards.filter(board=>board.wornOn),wears,day:today}),plan=shown.filter(board=>board.day>=today),tasks=season.open&&(active&&stage!=='mau'||stage==='giu')?tetTasks({boards:plan,days,catalog,wardrobe,entries,history,left:season.left,sky:skyOn}).filter(task=>season.left>0||/^(?:giat|sua|lai)-/.test(task.id)):[],done=note?.d||[];
 const write1=(change:Partial<{p:string;d:string[]}>)=>update(book1=>({...book1,tet:{y:season.year,p:note?.p||'',d:done,...change}}));
 return {season,days,stage,place,rows,tasks,done,waiting:active&&!drawn,undo:undoable?()=>{if(undo&&write(undo.before))setUndo(null);}:null,
  reasons:(row:Row)=>row.board?outfitReasons({selection:row.board.selection,catalog,occasion:row.occasion,sky:row.sky,history,looks,event:row.event,who}) as ClothingReason[]:[],
  trip:()=>tetTrip({boards:plan,days,catalog,from:today}) as {pieces:ClothingPiece[];outfits:{label:string;selection:ClothingSelection;title:string}[]},count:plan.length,/** Số việc nên xong trước Tết còn lại, để thẻ ở Đã lưu nhắc. */todo:tasks.filter(task=>!done.includes(task.id)).length,
  onPlace:(id:string)=>write1({p:id}),onDone:(id:string)=>write1({d:done.includes(id)?done.filter(item=>item!==id):[...done,id]}),onTurn:turn,onWhen:setWhen,onKeep:keep,onAgain:again};
}
export type ClothingTet=ReturnType<typeof useClothingTet>;
export type TetRow=Row;
