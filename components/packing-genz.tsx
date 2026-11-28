import {Settings2} from 'lucide-react';
import type {ReactNode} from 'react';
import {packCounts,type Packing,type PackContext} from '../lib/life-tools';
import {TodayBoldIllustration} from './today-bold';
import type {DayStickerKind} from '../content/day-card-art';
import {PackingColorfigure} from './packing-colorfigure';

export const PACKING_PURPOSES:Array<{id:PackContext['purpose'];title:string;note:string;art:DayStickerKind}>=[
 {id:'personal',title:'Đi chơi',note:'Du lịch · việc cá nhân',art:'pack'},
 {id:'work',title:'Đi học / đi làm',note:'Học tập · công tác',art:'work'},
 {id:'visit',title:'Về thăm nhà',note:'Về quê · thăm người thân',art:'home'},
 {id:'everyday',title:'Túi hằng ngày',note:'Những món hay dùng',art:'keys'},
 {id:'move',title:'Ra riêng / chuyển phòng',note:'Đồ cần cho chỗ ở mới',art:'planner'},
];

export const PACKING_ROUNDS=[
 {title:'Thiết yếu',heading:'Món quan trọng trước.',note:'Những món cần dùng, để ở chỗ dễ lấy.',art:'keys' as DayStickerKind},
 {title:'Đủ dùng',heading:'Thêm vừa đủ thôi.',note:'Sửa số lượng theo nhu cầu của chuyến này.',art:'pack' as DayStickerKind},
 {title:'Trước khi đi',heading:'Kiểm tra một lượt.',note:'Dành một lượt cho những việc trước khi ra cửa.',art:'home' as DayStickerKind},
];

/** One packing scene, with the actual trip name before its controls. */
export function PackingGenzCover({packing:p,configured,onConfigure,figure,coverArt}:{packing:Packing;configured:boolean;onConfigure?:()=>void;figure?:ReactNode;coverArt?:ReactNode}){
 const count=packCounts(p),packable=p.items.filter(i=>i.active&&i.round!==2&&i.state!=='NOT_TAKING').length;
 const purpose=PACKING_PURPOSES.find(value=>value.id===p.context.purpose)||PACKING_PURPOSES[0];
 return <section className="packing-genz-cover packing-genz-figure-cover" aria-label={configured?'Danh sách soạn đồ đang mở':'Bắt đầu soạn đồ'}>
  <header className="packing-figure-intro"><span className="packing-genz-tag">SOẠN ĐỒ · CHO CHUYẾN CỦA BẠN</span><h2>Gọn túi. <span>Nhẹ đầu.</span></h2><p>{configured?'Chọn món, xếp gọn và kiểm tra trước khi đi.':'Chuẩn bị vừa đủ, bắt đầu bằng một danh sách.'}</p></header>
  {configured&&<div className="packing-genz-trip-heading"><div><small>DANH SÁCH ĐANG MỞ</small><h3>{p.title||'Chuyến đi của bạn'}</h3><p>{p.context.days===1?'Trong ngày':`${p.context.days} ngày`} · {purpose.title}</p></div><button type="button" className="life-icon" aria-label="Điều chỉnh chuyến đi" onClick={onConfigure}><Settings2 size={18}/></button></div>}
  {figure||(!configured?<PackingColorfigure packing={p} practiceOnly onSetPacked={()=>false} onAdd={()=>onConfigure?.()} onEdit={()=>{}}/>:<div className="packing-genz-bag packing-figure-welcome" aria-hidden="true">{coverArt||<img src="/packing-art/weekender-v1.webp" alt="" width={1254} height={1254} decoding="async"/>}</div>)}
  {configured&&!figure&&<div className="packing-genz-progress-paper"><div className="packing-genz-count"><strong>{count.packed}<span>/{packable}</span></strong><span>món đã xếp</span><small>{count.prep?`${count.prep} món cần chuẩn bị`:'Đánh dấu từng món bạn đã xếp'}</small></div><div className="workspace-progress" role="progressbar" aria-label="Món đã đánh dấu xếp" aria-valuenow={count.packed} aria-valuemin={0} aria-valuemax={Math.max(1,packable)}><span style={{width:`${packable?count.packed/packable*100:0}%`}}/></div><p>Không tính lượt kiểm tra và món bạn chọn không mang.</p></div>}
  {p.ready&&<span className="packing-genz-confirmed">Bạn đã xác nhận đủ để đi</span>}
  {!configured&&<div className="packing-genz-cover-footer"><span>01 / Chọn chuyến</span><span>02 / Soạn từng món</span></div>}
 </section>;
}

export function PackingRoundHeading({round,count}:{round:number;count:number}){
 const selected=PACKING_ROUNDS[round];
 return <div className="packing-genz-round-heading"><div className="packing-genz-round-art" aria-hidden="true"><TodayBoldIllustration kind={selected.art}/></div><div><span>VÒNG {String(round+1).padStart(2,'0')} · {count} MỤC</span><h3>{selected.heading}</h3><p>{selected.note}</p></div></div>;
}

export function PackingEmptyRound(){
 return <div className="packing-genz-empty"><TodayBoldIllustration kind="pack"/><div><strong>Vòng này đang trống.</strong><p>Thêm món cần nhớ hoặc khôi phục món đã bỏ ở bên dưới.</p></div></div>;
}
