'use client';
import {useState,type CSSProperties} from 'react';
import {ArrowRight,CalendarDays,CassetteTape,ChevronLeft,ChevronRight} from 'lucide-react';
import type {ClothingLook,ClothingPiece} from '../content/clothing-catalog';
import type {ClothingBoard} from '../lib/clothing-types';
import {CLOTHING_RETRO_FINISHES,CLOTHING_TAPE_NOTES,clothingRetroFinish,clothingCassetteChannel,clothingCassetteReelMesh,clothingCalendarGroups,CLOTHING_CASSETTE_GEOMETRY,CLOTHING_DATE_BLOCK_GEOMETRY} from '../lib/clothing-retro-desk.mjs';
import {clothingVolumeCursor} from '../lib/clothing-volumes.mjs';
import {ClothingPhysicalSurface} from './clothing-materials';
import {ClothingSolidCard} from './clothing-volumes';
import {ClothingFinishPicker} from './clothing-color-desk';
import {OutfitCanvas} from './clothing-art';

const finishStyle=(id:string)=>{const finish=clothingRetroFinish(id);return {'--desk-shell':finish.shell,'--desk-edge':finish.edge,'--desk-liner':finish.liner} as CSSProperties;};
type CassetteProps={looks:ClothingLook[];visible:ClothingLook[];selected:string;still:boolean;onSelect:(style:string)=>void;onOpen:(look:ClothingLook)=>void};
export function ClothingCassetteDeskView({looks,visible,selected,still,onSelect,onOpen,finish,onFinish}:CassetteProps&{finish:string;onFinish:(id:string)=>void}){
 const channel=clothingCassetteChannel(looks,visible,selected),geometry=CLOTHING_CASSETTE_GEOMETRY,mesh=clothingCassetteReelMesh();
 const style={...finishStyle(finish),'--tape-depth':geometry.depth+'px','--tape-half':geometry.depth/2+'px','--tape-reel-radius':mesh.radius+'px','--tape-reel-depth':mesh.depth+'px','--tape-reel-half':mesh.half+'px','--tape-reel-apothem':mesh.apothem+'px','--tape-reel-edge-width':mesh.edgeWidth+'px','--tape-reel-z':geometry.reelZ+'px'} as CSSProperties;
 return <section className="clothing-cassette-desk" style={style} aria-label="Băng gu Lookbook">
  <div className="clothing-material-heading"><div><span className="clothing-kicker">STYLE TAPE / BẬT GU CỦA MÌNH</span><h3>Đổi gu. Đổi góc nhìn.</h3></div><CassetteTape size={24}/></div>
  <ClothingPhysicalSurface material="metal" still={still} resetKey={channel.current.id} className="clothing-cassette-surface"><div className="clothing-cassette-scene" aria-hidden="true">
   <span className="clothing-cassette-ground"/>
   <div className="clothing-cassette-volume"><ClothingSolidCard kind="cover" front={<><div className="clothing-cassette-label"><span>MẶC GÌ / SIDE A</span><strong>{channel.current.id==='Tất cả'?'MỌI GU.':'GU '+channel.current.id.toUpperCase()}</strong><small>{channel.current.count} BỘ KHỚP BỘ LỌC</small></div><span className="clothing-cassette-window"/><span className="clothing-cassette-film"/><span className="clothing-cassette-bottom"><i/><i/><i/></span>{['tl','tr','bl','br'].map(corner=><i className={'clothing-cassette-screw screw-'+corner} key={corner}/>)}</>} back={<span className="clothing-cassette-back"><strong>ĐỒ QUEN.<br/>GU MỚI.</strong><small>MẶC GÌ / SIDE B</small></span>}/>
    {[0,1].map(index=><div className={'clothing-cassette-reel reel-'+index} key={index+'-'+channel.current.id}><div className="clothing-cassette-reel-spin"><span className="clothing-cassette-reel-cap reel-front"><i/><b/></span><span className="clothing-cassette-reel-cap reel-back"/>{mesh.edges.map(({angle})=><i key={angle} className="clothing-cassette-reel-edge" style={{'--tape-reel-angle':angle+'deg'} as CSSProperties}/>)}</div></div>)}
   </div>
  </div></ClothingPhysicalSurface>
  <div className="clothing-cassette-controls"><button type="button" disabled={!channel.canStep} aria-label="Chọn gu trước trên băng cassette" onClick={()=>onSelect(clothingCassetteChannel(looks,visible,selected,-1).current.id)}><ChevronLeft size={20}/></button><label>Phong cách<select aria-label="Chọn phong cách trong băng gu" value={channel.current.id} onChange={event=>onSelect(event.target.value)}>{channel.channels.map(item=><option key={item.id} value={item.id}>{item.id} · {item.count} bộ</option>)}</select></label><button type="button" disabled={!channel.canStep} aria-label="Chọn gu tiếp theo trên băng cassette" onClick={()=>onSelect(clothingCassetteChannel(looks,visible,selected,1).current.id)}><ChevronRight size={20}/></button></div>
  <div className="clothing-cassette-current" aria-live="polite"><strong>{channel.current.id}</strong><span>{channel.current.count} bộ khớp tìm kiếm, dịp và bộ lọc ghim</span></div>
  <ClothingFinishPicker selected={clothingRetroFinish(finish).id} onPick={onFinish} finishes={CLOTHING_RETRO_FINISHES} label="Màu băng gu"/>
  <div className="clothing-cassette-tip"><span className="clothing-kicker">MỘT CHI TIẾT ĐỂ THỬ</span><p>{CLOTHING_TAPE_NOTES[channel.current.id as keyof typeof CLOTHING_TAPE_NOTES]||CLOTHING_TAPE_NOTES['Tất cả']}</p>{channel.preview&&<button type="button" aria-label={'Từ băng gu xem '+channel.preview.title} onClick={()=>{if(channel.preview)onOpen(channel.preview);}}>Xem {channel.preview.title}<ArrowRight size={16}/></button>}</div>
  <p className="clothing-caption">Mũi tên chuyển qua các gu có kết quả. Đổi màu băng chỉ đổi giao diện.</p>
 </section>;
}
export function ClothingCassetteDesk(props:CassetteProps){
 const [finish,setFinish]=useState('butter');return <ClothingCassetteDeskView {...props} finish={finish} onFinish={setFinish}/>;
}

type CalendarProps={boards:ClothingBoard[];catalog:ClothingPiece[];still:boolean;onOpen:(board:ClothingBoard)=>void;onPlan:(board:ClothingBoard,day?:string)=>void};
type CalendarViewProps=CalendarProps&{activeDay:string;unplannedId:string;finish:string;onDay:(day:string)=>void;onStep:(step:number)=>void;onUnplanned:(id:string)=>void;onFinish:(id:string)=>void};
export function ClothingDateBlocksView({boards,catalog,still,onOpen,onPlan,activeDay,unplannedId,finish,onDay,onStep,onUnplanned,onFinish}:CalendarViewProps){
 if(!boards.length)return null;
 const days=clothingCalendarGroups(boards),cursor=clothingVolumeCursor(days,activeDay),current=days[cursor.index],unplanned=boards.filter(board=>!board.day),candidate=unplanned.find(board=>board.id===unplannedId)||unplanned[0],geometry=CLOTHING_DATE_BLOCK_GEOMETRY;
 const style={...finishStyle(finish),'--date-block-width':geometry.width+'px','--date-block-height':geometry.height+'px','--date-block-depth':geometry.depth+'px','--date-block-half':geometry.depth/2+'px','--date-block-top':geometry.blockTop+'px','--date-block-z':geometry.blockZ+'px','--date-block-settle':geometry.settleAngle+'deg','--date-base-top':geometry.baseTop+'px','--date-base-width':geometry.baseWidth+'px','--date-base-length':geometry.baseLength+'px','--date-base-depth':geometry.baseDepth+'px','--date-base-tilt':geometry.baseTilt+'deg'} as CSSProperties;
 return <section className="clothing-date-blocks" style={style} aria-label="Lịch khối ngày mặc">
  <div className="clothing-material-heading"><div><span className="clothing-kicker">OUTFIT CALENDAR / ĐỂ SẴN CHO LẦN TỚI</span><h3>Ngày có gu của bạn.</h3></div><CalendarDays size={24}/></div>
  <ClothingPhysicalSurface material="paper" still={still} resetKey={current?.id||'unplanned'} className="clothing-date-blocks-surface"><div className="clothing-date-blocks-scene" aria-hidden="true">
   <span className="clothing-date-blocks-ground"/>
   <div className="clothing-date-blocks-base"><ClothingSolidCard kind="cover" front={<span className="clothing-date-wood-grain"/>} back={<span/>}/></div>
   {(current?.date||'––').split('').map((digit,index)=><div className={'clothing-date-block block-'+index} key={(current?.id||'blank')+'-'+index}><ClothingSolidCard kind="cover" front={<><span>{digit}</span><small>{index?'MẶC GÌ':'MY DAY'}</small></>} back={<span className="clothing-date-block-back">GU<br/>CỦA MÌNH</span>}/></div>)}
   <div className="clothing-date-blocks-plaque"><span>{current?'THÁNG '+current.month+' / '+current.year:'CHỌN NGÀY CỦA BẠN'}</span><i/><i/></div>
  </div></ClothingPhysicalSurface>
  <div className="clothing-date-blocks-current" aria-live="polite"><strong>{current?current.weekday+' · '+current.date+'/'+current.month+'/'+current.year:'Chưa có ngày mặc đã chọn'}</strong><span>{current?current.boards.length+' bộ cho ngày này · '+(cursor.index+1)+'/'+days.length+' ngày đã chọn':unplanned.length+' bộ đang chờ bạn chọn ngày'}</span></div>
  <ClothingFinishPicker selected={clothingRetroFinish(finish).id} onPick={onFinish} finishes={CLOTHING_RETRO_FINISHES} label="Màu khối lịch"/>
  {current&&<><div className="clothing-date-blocks-navigation"><button type="button" className="clothing-round" disabled={days.length<2} aria-label="Xem ngày mặc đã chọn trước" onClick={()=>onStep(-1)}><ChevronLeft size={20}/></button><label className="clothing-volume-select">Ngày đã chọn<select aria-label="Chọn ngày mặc trên lịch khối" value={current.id} onChange={event=>onDay(event.target.value)}>{days.map(day=><option key={day.id} value={day.id}>{day.date+'/'+day.month+'/'+day.year} · {day.boards.length} bộ</option>)}</select></label><button type="button" className="clothing-round" disabled={days.length<2} aria-label="Xem ngày mặc đã chọn tiếp theo" onClick={()=>onStep(1)}><ChevronRight size={20}/></button></div>
   <div className="clothing-date-day-outfits">{current.boards.map(board=><article key={board.id}><span className="clothing-date-outfit-art"><OutfitCanvas selection={board.selection} catalog={catalog} small/></span><div><small>{board.occasion}</small><h3>{board.name}</h3><div><button type="button" aria-label={'Mở bản phối theo ngày: '+board.name} onClick={()=>onOpen(board)}>Mở bộ<ArrowRight size={15}/></button><button type="button" aria-label={'Đổi ngày mặc cho '+board.name} onClick={()=>onPlan(board)}>Đổi ngày<CalendarDays size={15}/></button></div></div></article>)}</div>
  </>}
  {candidate&&<div className="clothing-date-plan-next"><label className="clothing-volume-select">{unplanned.length} bộ chưa chọn ngày<select aria-label="Chọn bản phối chưa đặt ngày mặc" value={candidate.id} onChange={event=>onUnplanned(event.target.value)}>{unplanned.map(board=><option key={board.id} value={board.id}>{board.name}</option>)}</select></label><button type="button" className="clothing-secondary clothing-full" aria-label={'Chọn ngày mặc từ lịch cho '+candidate.name} onClick={()=>onPlan(candidate,current?.id)}>Chọn ngày cho bộ này<ArrowRight size={16}/></button>{current&&<p className="clothing-caption">Điền sẵn ngày đang xem; bạn có thể đổi hoặc để sau trước khi lưu.</p>}</div>}
  <p className="clothing-caption">Chỉ hiển thị ngày bạn đã chọn cho các bộ khớp bộ lọc. Chọn ngày không tự tạo sự kiện hay thông báo.</p>
 </section>;
}
export function ClothingDateBlocks(props:CalendarProps){
 const [activeDay,setActiveDay]=useState(''),[unplannedId,setUnplannedId]=useState(''),[finish,setFinish]=useState('cobalt'),days=clothingCalendarGroups(props.boards);
 return <ClothingDateBlocksView {...props} activeDay={activeDay} unplannedId={unplannedId} finish={finish} onFinish={setFinish} onDay={day=>{if(days.some(item=>item.id===day))setActiveDay(day);}} onStep={step=>setActiveDay(current=>clothingVolumeCursor(days,current,step).id)} onUnplanned={id=>{if(props.boards.some(board=>board.id===id&&!board.day))setUnplannedId(id);}}/>;
}
