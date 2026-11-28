'use client';
import {useState,type CSSProperties,type ReactNode} from 'react';
import {ArrowRight,BookOpen,Check,ChevronLeft,ChevronRight,ClipboardCheck,CloudSun,MapPin,RotateCcw} from 'lucide-react';
import type {ClothingOccasion} from '../content/clothing-catalog';
import type {ClothingWeather} from '../lib/clothing-types';
import {CLOTHING_DAY_STATION_FINISHES,CLOTHING_PREPARE_MINUTES,clothingDayStationFinish,clothingOccasionMinute,clothingStationDay,clothingDepartureStep,clothingDeparturePending} from '../lib/clothing-day-station.mjs';
import {ClothingFinishPicker} from './clothing-color-desk';
import {ClothingPhysicalSurface} from './clothing-materials';
import {ClothingSolidCard} from './clothing-volumes';

const finishStyle=(id:string)=>{const finish=clothingDayStationFinish(id);return {'--station-shell':finish.shell,'--station-edge':finish.edge,'--station-liner':finish.liner} as CSSProperties;};
type StationProps={occasion:ClothingOccasion;weather:ClothingWeather;day:string;items:string[];checked:string[];still:boolean;onLookbook:()=>void;onPrepare:()=>void;onGuide:(id:string)=>void};
export function ClothingDayStationView({occasion,weather,day,items,checked,still,onLookbook,onPrepare,onGuide,index,finish,onTip,onFinish}:StationProps&{index:number;finish:string;onTip:(index:number)=>void;onFinish:(id:string)=>void}){
 const minute=clothingOccasionMinute(occasion,index);if(!minute)return null;
 const count=[...new Set(items)].filter(item=>checked.includes(item)).length;
 return <section className="clothing-day-station" style={finishStyle(finish)}>
  <div className="clothing-station-heading"><span className="clothing-kicker">NEXT STOP / BUỔI BẠN CHỌN</span><MapPin size={20}/></div>
  <ClothingPhysicalSurface material="metal" still={still} resetKey={occasion} className="clothing-station-surface"><div className="clothing-station-board"><ClothingSolidCard kind="cover" front={<><div className="clothing-station-board-label"><span>NƠI ĐẾN</span><span>MẶC GÌ</span></div><div className="clothing-station-flaps" role="img" aria-label={'Buổi đã chọn: '+occasion}>{[...occasion.toUpperCase()].map((letter,position)=><span className={'clothing-station-flap'+(letter===' '?' is-space':'')} key={occasion+'-'+position} style={{'--flap-index':position} as CSSProperties} aria-hidden="true"><b>{letter}</b><i/><small/></span>)}</div><div className="clothing-station-board-meta"><span><CloudSun size={15}/>{weather==='Chưa chọn'?'Chưa chọn điều kiện':weather}</span><span>{clothingStationDay(day)}</span></div><i className="clothing-station-board-screw screw-a"/><i className="clothing-station-board-screw screw-b"/></>} back={<span/>}/></div></ClothingPhysicalSurface>
  <p className="clothing-caption">Điều kiện do bạn chọn, không phải dự báo thời tiết.</p>
  <ClothingFinishPicker selected={clothingDayStationFinish(finish).id} onPick={onFinish} finishes={CLOTHING_DAY_STATION_FINISHES} label="Màu bảng"/>
  <div className="clothing-station-minute"><div className="clothing-station-minute-top"><span>MỘT Ý ĐỂ THỬ</span><span>{minute.index+1}/{minute.tips.length}</span></div><h3>{minute.title}</h3><p key={minute.id+'-'+minute.index}>{minute.tip}</p><div className="clothing-station-tip-buttons" aria-label="Chọn gợi ý ngắn theo dịp">{minute.tips.map((tip,position)=><button type="button" key={tip} aria-label={'Xem gợi ý '+(position+1)+' cho '+occasion} aria-pressed={minute.index===position} onClick={()=>onTip(position)}>0{position+1}</button>)}<button type="button" aria-label={'Đọc cẩm nang cho '+occasion} onClick={()=>onGuide(minute.guide)}><BookOpen size={16}/>Đọc thêm<ArrowRight size={14}/></button></div></div>
  <div className="clothing-station-actions"><button type="button" className="clothing-primary" onClick={onLookbook}>Xem bộ cho buổi này<ArrowRight size={16}/></button><button type="button" className="clothing-secondary" onClick={onPrepare}><ClipboardCheck size={16}/>Chuẩn bị</button></div>
  <span className="clothing-station-check-note"><Check size={14}/>{count}/{new Set(items).size} điều trước buổi này đã được bạn đánh dấu</span>
 </section>;
}
export function ClothingDayStation(props:StationProps){
 const [index,setIndex]=useState(0),[finish,setFinish]=useState('cobalt');return <ClothingDayStationView {...props} index={index} finish={finish} onTip={setIndex} onFinish={setFinish}/>;
}

type FocusProps={items:string[];checked:string[];still:boolean;onCheck:(id:string)=>void;onReset:()=>void;list:ReactNode;onMix:()=>void};
type FocusViewProps=FocusProps&{selectedId:string;all:boolean;finish:string;onPick:(id:string)=>void;onStep:(step:number)=>void;onPending:()=>void;onMode:()=>void;onFinish:(id:string)=>void};
export function ClothingDepartureFocusView({items,checked,still,onCheck,onReset,list,onMix,selectedId,all,finish,onPick,onStep,onPending,onMode,onFinish}:FocusViewProps){
 const current=clothingDepartureStep(items,checked,selectedId),pending=clothingDeparturePending(items,checked,selectedId);if(!current.total)return null;
 return <section className={'clothing-departure-focus'+(all?' is-all':'')} style={finishStyle(finish)}>
  <div className="clothing-material-heading"><div><span className="clothing-kicker">READY STATION / LÀM TỪNG ĐIỀU</span><h3>Một mục. Một thao tác.</h3></div><button type="button" className="clothing-material-toggle" aria-label={all?'Chuyển sang chuẩn bị từng bước':'Xem hộp kiểm tra đầy đủ'} aria-pressed={all} onClick={onMode}>{all?'Từng bước':'Hộp kiểm tra'}</button></div>
  {all?list:<>
   <div className="clothing-focus-meter"><progress value={current.count} max={current.total} aria-label="Mục chuẩn bị đã tự kiểm tra"/><span><strong>{current.count}/{current.total}</strong> đã đánh dấu</span></div>
   <ClothingPhysicalSurface material="paper" still={still} resetKey={current.id}><div className={'clothing-focus-console'+(current.done?' is-checked':'')}>
    <div className="clothing-focus-console-top"><span>TRƯỚC KHI ĐI</span><span>0{current.index+1} / 0{current.total}</span></div>
    <h3>{current.id}</h3><p>{CLOTHING_PREPARE_MINUTES[current.id as keyof typeof CLOTHING_PREPARE_MINUTES]||'Kiểm tra điều này trên món thật trước khi đánh dấu.'}</p>
    <label className="clothing-focus-switch"><input type="checkbox" checked={current.done} aria-label={'Tự kiểm tra: '+current.id} onChange={()=>onCheck(current.id)}/><span className="clothing-focus-switch-body" aria-hidden="true"><i>{current.done&&<Check size={14}/>}</i></span><span>{current.done?'Bạn đã kiểm tra mục này':'Tôi đã kiểm tra mục này'}</span></label>
   </div></ClothingPhysicalSurface>
   <div className="clothing-focus-navigation"><button type="button" className="clothing-round" disabled={current.total<2} aria-label="Xem mục chuẩn bị trước" onClick={()=>onStep(-1)}><ChevronLeft size={20}/></button><label className="clothing-volume-select">Mục đang xem<select aria-label="Chọn mục chuẩn bị để xem" value={current.id} onChange={event=>onPick(event.target.value)}>{[...new Set(items)].map((item,position)=><option key={item} value={item}>{position+1}. {item}{checked.includes(item)?' · Đã đánh dấu':''}</option>)}</select></label><button type="button" className="clothing-round" disabled={current.total<2} aria-label="Xem mục chuẩn bị tiếp theo" onClick={()=>onStep(1)}><ChevronRight size={20}/></button></div>
   {current.pending.length?(pending!==current.id?<button type="button" className="clothing-primary clothing-full" onClick={onPending}>Xem mục chưa kiểm tra tiếp theo<ArrowRight size={16}/></button>:<p className="clothing-caption">Mục chưa kiểm tra còn lại đang ở đây.</p>):<p className="clothing-complete" role="status"><Check size={20}/>Đã tự kiểm tra tất cả các mục.</p>}
   <ClothingFinishPicker selected={clothingDayStationFinish(finish).id} onPick={onFinish} finishes={CLOTHING_DAY_STATION_FINISHES} label="Màu trạm"/>
   <div className="clothing-focus-footer"><button type="button" onClick={onMix}>Chỉnh bản phối<ArrowRight size={15}/></button><button type="button" onClick={onReset}><RotateCcw size={15}/>Bắt đầu lượt mới</button></div>
   <p className="clothing-caption">Chuyển mục không tự đánh dấu. Bạn có thể bỏ từng dấu hoặc bắt đầu lượt mới.</p>
  </>}
 </section>;
}
export function ClothingDepartureFocus(props:FocusProps){
 const [selectedId,setSelectedId]=useState(()=>clothingDepartureStep(props.items,props.checked,'').id),[all,setAll]=useState(false),[finish,setFinish]=useState('peach');
 const choose=(id:string)=>{if(props.items.includes(id))setSelectedId(id);};
 return <ClothingDepartureFocusView {...props} onCheck={id=>{choose(id);props.onCheck(id);}} onReset={()=>{setSelectedId(props.items[0]||'');props.onReset();}} selectedId={selectedId} all={all} finish={finish} onPick={choose} onStep={step=>choose(clothingDepartureStep(props.items,props.checked,selectedId,step).id)} onPending={()=>choose(clothingDeparturePending(props.items,props.checked,selectedId))} onMode={()=>setAll(value=>!value)} onFinish={setFinish}/>;
}
