'use client';
import {GuideEditorialPicture} from './guide-editorial-picture';
import type {EditorialGuidePresentation} from '../lib/editorial-presentation';

import {ArrowRight,ArrowUpRight,BookOpen,CalendarDays,Check,Layers,MapPin,Palette,Plus,Shirt,Trash2,WashingMachine} from 'lucide-react';
import type {ClothingGuide,ClothingPiece} from '../content/clothing-catalog';
import type {ClothingBoard} from '../lib/clothing-types';
import {GarmentSketch} from './clothing-art';
import {ClothingSticker} from './clothing-stickers';

export type ClothingGarmentState='unrecorded'|'ready'|'laundry';

export function ClothingClosetOverview({ready,laundry,combinations,onFilter}:{ready:number;laundry:number;combinations:number;onFilter:(filter:'Sẵn sàng'|'Đang giặt')=>void}){
 return <section className="clothing-closet-passport"><div className="clothing-section-cover"><div><span className="clothing-kicker">TỦ NHỎ · GU RIÊNG</span><h3>Có gì.<br/>Mặc nấy.</h3><p>Vài món quen, nhiều lần phối lại.</p></div><ClothingSticker id="mac-lai"/></div><div className="clothing-closet-summary"><button type="button" disabled={!ready} aria-label={'Xem món sẵn sàng · '+ready+' món'} onClick={()=>onFilter('Sẵn sàng')}><Check size={15}/><strong>{ready}</strong><span>món sẵn sàng</span></button><button type="button" disabled={!laundry} aria-label={'Xem món chờ chăm · '+laundry+' món'} onClick={()=>onFilter('Đang giặt')}><WashingMachine size={15}/><strong>{laundry}</strong><span>món đang giặt</span></button><div><Layers size={15}/><strong>{combinations}</strong><span>cách ghép cơ bản</span></div></div></section>;
}

export function ClothingWardrobeCard({piece,state,personal=false,storageLabel='',careLabel='',onDetail,onState,onEdit,onRemove}:{piece:ClothingPiece;state:ClothingGarmentState;personal?:boolean;storageLabel?:string;careLabel?:string;onDetail?:()=>void;onState:(state:ClothingGarmentState)=>void;onEdit?:()=>void;onRemove?:()=>void}){
 const label=state==='ready'?'Sẵn sàng':state==='laundry'?'Chờ chăm':'Chưa ghi';
 return <article data-piece-id={piece.id} className="clothing-wardrobe-piece clothing-wardrobe-tag-card"><header className="clothing-wardrobe-card-head"><span>{personal?'CỦA BẠN':'MẪU THAM KHẢO'}</span><span key={state} className={'clothing-garment-state '+state} aria-label={label}>{state==='ready'?<Check size={13}/>:state==='laundry'?<WashingMachine size={13}/>:<Plus size={13}/>}</span></header>{personal&&onEdit?<button type="button" className="clothing-own-art" aria-label={'Sửa món '+piece.name} onClick={onEdit}><GarmentSketch piece={piece}/></button>:<div className="clothing-wardrobe-art"><GarmentSketch piece={piece}/></div>}<h3 title={piece.name}>{piece.name}</h3>{careLabel&&<p className="clothing-caption">{careLabel}</p>}{onDetail&&<button type="button" className="clothing-secondary" onClick={onDetail}>Nhãn & chăm đồ</button>}{storageLabel&&<p className="cs-garment-location"><MapPin size={13}/>{storageLabel}</p>}<select aria-label={'Trạng thái '+piece.name} value={state} onChange={event=>onState(event.target.value as ClothingGarmentState)}><option value="unrecorded">Chưa ghi</option><option value="ready">Sẵn sàng</option><option value="laundry">Cần giặt / chưa sẵn sàng</option></select>{personal&&<footer className="clothing-own-actions">{onEdit&&<button type="button" onClick={onEdit}>Sửa món</button>}{onRemove&&<button type="button" aria-label={'Bỏ món '+piece.name} onClick={onRemove}><Trash2 size={16}/></button>}</footer>}</article>;
}

function ClothingBlankArt({closet=false}:{closet?:boolean}){
 return <div className={'clothing-blank-art'+(closet?' is-closet':'')} aria-hidden="true"><svg viewBox="0 0 180 130" fill="none" focusable="false" aria-hidden="true">{closet?<><path d="M84 45V28C84 11 108 10 108 25C108 33 101 36 97 40V47" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round"/><path d="M91 44L28 87C22 91 25 99 33 99H149C157 99 160 91 154 87L97 44" stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round"/><path d="M34 81L47 93M147 81L134 93" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></>:<><rect x="31" y="15" width="87" height="103" rx="11" transform="rotate(-8 31 15)" fill="var(--c-card)" stroke="currentColor" strokeOpacity=".2"/><rect x="65" y="15" width="87" height="103" rx="11" transform="rotate(8 65 15)" fill="var(--c-lilac)" stroke="currentColor" strokeOpacity=".2"/><path d="M86 44L98 37L110 44L107 60L96 58L85 56Z" stroke="currentColor" strokeOpacity=".5"/><path d="M83 78L125 84M82 87L111 91" stroke="currentColor" strokeOpacity=".25" strokeWidth="3" strokeLinecap="round"/></>}</svg><ClothingSticker id={closet?'mac-lai':'gu-rieng'}/></div>;
}

export function ClothingEmptyWardrobe({onAdd}:{onAdd:()=>void}){
 return <section className="clothing-empty clothing-closet-empty clothing-illustrated-empty"><ClothingBlankArt closet/><span className="clothing-kicker">BẮT ĐẦU TỪ ĐỒ QUEN</span><h3>Ghi vài món bạn hay mặc</h3><p>Thêm tên và màu trước; ảnh có thể thêm sau.</p><button type="button" className="clothing-primary" onClick={onAdd}>Thêm món đầu tiên<Plus size={17}/></button></section>;
}

export function ClothingSavedOverview({boards,pins}:{boards:number;pins:number}){
 return <section className="clothing-saved-passport"><div className="clothing-section-cover"><div><span className="clothing-kicker">CẤT GU CHO LẦN TỚI</span><h3>Lần sau,<br/>chọn nhanh.</h3><p><strong>{boards}</strong> bản phối <span>·</span> <strong>{pins}</strong> outfit đã ghim</p></div><ClothingSticker id="gu-rieng"/></div></section>;
}

export function ClothingSavedSchedule({boards,onOpen}:{boards:ClothingBoard[];onOpen:(board:ClothingBoard)=>void}){
 const planned=boards.filter(board=>board.day).sort((a,b)=>a.day.localeCompare(b.day)||a.name.localeCompare(b.name));
 if(!planned.length)return null;
 return <section className="clothing-saved-schedule"><div className="clothing-section-line"><div><span className="clothing-kicker">NGÀY MẶC ĐÃ CHỌN</span><h3>Theo ngày bạn chọn.</h3></div><span>{planned.length} bộ</span></div><div className="clothing-date-rail">{planned.map(board=>{const [year,month,day]=board.day.split('-');return <button type="button" className="clothing-date-ticket" key={board.id} aria-label={'Mở bản phối '+board.name+' · '+[day,month,year].join('/')} onClick={()=>onOpen(board)}><span className="clothing-date-number"><strong>{day}</strong><small>{month} / {year}</small></span><span className="clothing-date-copy"><strong>{board.name}</strong><small>{board.occasion}<ArrowUpRight size={14}/></small></span></button>;})}</div></section>;
}

export function ClothingSavedEmpty({mode,onExplore}:{mode:'boards'|'pins';onExplore:()=>void}){
 return <section className="clothing-empty clothing-illustrated-empty"><ClothingBlankArt/><span className="clothing-kicker">ALBUM GU CỦA BẠN</span><h3>{mode==='boards'?'Để sẵn một bộ cho sáng mai':'Cất một chút cảm hứng'}</h3><p>{mode==='boards'?'Chọn đồ ở Phòng phối, rồi lưu bản bạn thích.':'Chạm biểu tượng ghim trên ảnh outfit để lưu lại.'}</p><button type="button" className="clothing-primary" onClick={onExplore}>{mode==='boards'?'Phối bộ đầu tiên':'Mở lookbook'}<ArrowRight size={17}/></button></section>;
}

const guideTone=(guide:ClothingGuide)=>guide.category==='Chăm đồ'?'lime':guide.category==='Tủ đồ'?'paper':guide.category==='Theo dịp'?'blue':'lilac';
const guideIcon=(guide:ClothingGuide)=>guide.category==='Chăm đồ'?WashingMachine:guide.category==='Tủ đồ'?Layers:guide.category==='Theo dịp'?MapPin:guide.category==='Phối đồ'?Palette:Shirt;

export function ClothingGuideFeature({guide,onOpen}:{guide:ClothingGuide;onOpen:(guide:ClothingGuide)=>void}){
 return <button type="button" className="clothing-guide-feature" aria-label={'Xem bài nổi bật '+guide.title} onClick={()=>onOpen(guide)}><span className="clothing-guide-feature-copy"><span className="clothing-kicker">GỢI Ý BẮT ĐẦU</span><strong>{guide.title}</strong><small>{guide.steps.length} bước để thử<ArrowUpRight size={16}/></small></span><ClothingSticker id="mac-lai"/></button>;
}

export function ClothingGuideCards({guides,tiles=false,onOpen}:{guides:(ClothingGuide&EditorialGuidePresentation)[];tiles?:boolean;onOpen:(guide:ClothingGuide)=>void}){
 if(!tiles)return <div className="clothing-guide-list">{guides.map((guide,index)=><button type="button" key={guide.id} aria-label={'Xem hướng dẫn '+guide.title} onClick={()=>onOpen(guide)}><span className="clothing-guide-number" aria-hidden="true"><GuideEditorialPicture src={guide.editorialImage} size={30} fallback={String(index+1).padStart(2,'0')}/></span><span><span className="clothing-kicker">{guide.category}</span><strong>{guide.title}</strong><small>{guide.editorialHint||guide.note}</small></span><ArrowUpRight size={18}/></button>)}</div>;
 return <div className="clothing-guide-tiles">{guides.map((guide,index)=>{const Icon=guideIcon(guide);return <button type="button" className={'clothing-guide-tile '+guideTone(guide)} key={guide.id} aria-label={'Xem hướng dẫn '+guide.title} onClick={()=>onOpen(guide)}><span className="clothing-guide-tile-head"><GuideEditorialPicture src={guide.editorialImage} size={34} fallback={<Icon size={22} strokeWidth={1.6}/>}/><small aria-hidden="true">{String(index+1).padStart(2,'0')}</small></span><span className="clothing-kicker">{guide.category}</span><strong>{guide.title}</strong><span className="clothing-guide-tile-note">{guide.editorialHint||guide.note}</span><span className="clothing-guide-tile-foot">{guide.steps.length} bước<BookOpen size={15}/><ArrowUpRight size={15}/></span></button>;})}</div>;
}
