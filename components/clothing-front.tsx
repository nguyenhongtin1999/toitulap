'use client';
import {CalendarDays} from 'lucide-react';
import type {ClothingOccasion,ClothingPiece,ClothingSelection,ClothingWearer} from '../content/clothing-catalog';
import type {ClothingWeather} from '../lib/clothing-types';
import type {ClothingEvent} from '../lib/clothing-events.mjs';
import {clockText} from '../lib/clothing-day.mjs';
import {effectiveClothing} from '../lib/clothing-os.mjs';
import {styleWord} from '../lib/clothing-trends.mjs';
import {tetDay} from '../lib/clothing-tet.mjs';
import type {ClothingDayNames} from './clothing-ask';
import {DresserFront} from './clothing-dresser';
import {ClothingPick,cityChoices,weatherChoices,whenChoices,type ClothingChoice} from './clothing-pick';
import type {ClothingSky} from './use-clothing-day';

// Viên trời đứng cạnh người mẫu nên chữ nào cũng phải vừa một dòng.
const SKY:Record<ClothingWeather,string>={'Chưa chọn':'chưa rõ trời','Nóng':'trời nóng','Có thể mưa':'có thể mưa','Phòng máy lạnh':'ngồi máy lạnh','Se lạnh':'trời se lạnh'};

export type ClothingFrontProps={who:ClothingWearer;/** Bộ đang gợi ý: người mẫu mặc đúng bộ này. */wearing:ClothingSelection|null;catalog:ClothingPiece[];names:ClothingDayNames;day:string;/** Bảy ngày để chọn, kèm trời của từng ngày. */days:ClothingChoice[];occasion:ClothingOccasion;event:ClothingEvent|null;/** Lời nhắc trong lịch đã gợi ra buổi này. */called:{title:string;time:string}|null;/** Trời người dùng tự chọn cho ngày này; rỗng là đi theo dự báo. */weather:ClothingWeather|'';sky:ClothingSky|null;cityId:string;style:string;styles:ClothingChoice[];
 onDay:(day:string)=>void;/** Mã buổi hoặc mã dịp. */onOccasion:(value:string)=>void;onWeather:(value:ClothingWeather|'')=>void;onCity:(id:string)=>void;onStyle:(value:string)=>void};
/** Bìa “Lựa chọn” (mẫu 1231): tên to như tên tạp chí, người mẫu đứng chen giữa hai chữ và mặc đúng bộ đang gợi ý.
 * Trang điền sẵn ngày, buổi, trời, kiểu theo dự báo và thói quen; chạm viên nào thì sửa chỗ đó, người mẫu thay đồ theo.
 * Đầu trang chính và trang Đi đâu dùng chung một bìa. Chữ ẩn nối các viên lại để trình đọc màn hình đọc thành một câu. */
export function ClothingFront({who,wearing,catalog,names,day,days,occasion,event,called,weather,sky,cityId,style,styles,onDay,onOccasion,onWeather,onCity,onStyle}:ClothingFrontProps){
 const auto=!weather&&!!sky,say=auto?sky.text:SKY[weather||'Chưa chọn'],today=day===days[0]?.id;
 return <section className="cl-stage cl-say cl-front" data-who={who} data-bare={!wearing||undefined} aria-label="Lựa chọn"><div>
  <h2><span>Lựa</span> <span>chọn</span></h2>
  {wearing&&<DresserFront who={who} pieces={effectiveClothing(wearing,catalog) as ClothingPiece[]} selection={wearing} catalog={catalog} cue={[who,day,event?.id||occasion,weather,cityId,style].join('|')}/>}
  <div className="cl-front-picks"><div>
   <span data-at="day"><ClothingPick label="Đổi ngày" value={day} choices={days} say={names.title} tone="sun" onChange={onDay}/></span><span className="cl-hidden"> </span>
   <span data-at="when"><ClothingPick label="Chọn dịp mặc" value={event?.id||occasion} choices={whenChoices(!!tetDay(day))} say={event?.say||occasion.toLowerCase()} tone="sun" onChange={onOccasion}/></span><span className="cl-hidden">, </span></div><div>
   <span data-at="sky"><ClothingPick label="Chọn điều kiện nơi đến" value={auto?'auto':weather||'Chưa chọn'} choices={weatherChoices(!!sky)} say={say} tone="peach" onChange={value=>onWeather(value==='auto'?'':value as ClothingWeather)}/></span><span className="cl-hidden">, thích mặc </span>
   <span data-at="style"><ClothingPick label="Chọn gu" value={style} choices={styles} say={'kiểu '+(style==='Tất cả'?'nào cũng được':styleWord(style))} tone="sky" onChange={onStyle}/></span>
   <p data-at="note">{auto?<><span className="cl-hidden">Trời </span><ClothingPick text columns label="Đổi thành phố xem thời tiết" value={cityId} choices={cityChoices} say={sky.city} tone="sun" onChange={onCity}/><span className="cl-hidden">, </span><span>{today?'cập nhật '+clockText(sky.at):'theo dự báo'}</span></>:<span>{weather?'Trời do bạn chọn':'Chưa có dự báo'}</span>}</p>
  </div></div></div>
  {called&&<p className="cl-say-called"><CalendarDays size={16} strokeWidth={2.2} aria-hidden="true"/><span>{called.title}{called.time&&', '+called.time.replace(/^0/,'')}</span></p>}</section>;
}
