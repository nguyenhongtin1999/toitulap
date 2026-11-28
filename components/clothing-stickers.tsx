'use client';
import type {CSSProperties} from 'react';
import {ChevronDown,Sparkles,Sticker} from 'lucide-react';

// Presentation only: these IDs never enter wardrobe or saved-outfit records.
export const CLOTHING_STICKERS=[
 {id:'gu-rieng',label:'Gu riêng',lines:['GU','RIÊNG'],shape:'seal'},
 {id:'remix',label:'Remix',lines:['RE','MIX!'],shape:'ticket'},
 {id:'choi-mau',label:'Chơi màu',lines:['CHƠI','MÀU'],shape:'bubble'},
 {id:'mac-lai',label:'Mặc lại',lines:['MẶC LẠI','VẪN CHẤT'],shape:'oval'},
 {id:'chill',label:'Chill thôi',lines:['CHILL','THÔI'],shape:'cloud'},
 {id:'city',label:'City mode',lines:['CITY','MODE'],shape:'stamp'},
 {id:'sport',label:'Sport mode',lines:['SPORT','MODE'],shape:'badge'},
 {id:'soft',label:'Nhẹ tênh',lines:['NHẸ','TÊNH'],shape:'flower'},
 {id:'di-thoi',label:'Đi thôi',lines:['ĐI','THÔI!'],shape:'arrow'},
 {id:'giu-gu',label:'Giữ gu',lines:['GIỮ','GU'],shape:'heart'},
 {id:'doc-nhan',label:'Đọc nhãn',lines:['ĐỌC','NHÃN'],shape:'tag'},
 {id:'ready',label:'Ready rồi',lines:['READY','RỒI!'],shape:'flag'}
] as const;
export type ClothingStickerId=typeof CLOTHING_STICKERS[number]['id'];

const seal='72,6 84,18 101,11 106,29 125,29 120,47 137,56 120,65 125,83 106,83 101,101 84,94 72,106 60,94 43,101 38,83 19,83 24,65 7,56 24,47 19,29 38,29 43,11 60,18';
const ticket='M19 18H125Q133 18 133 26V43C114 43 114 69 133 69V86Q133 94 125 94H19Q11 94 11 86V69C30 69 30 43 11 43V26Q11 18 19 18Z';
const bubble='M29 20C38 6 58 7 69 17C88 2 110 12 113 26C136 25 146 49 128 65C140 87 117 105 99 95C83 111 59 108 49 96C25 106 7 85 17 68C-1 50 9 25 29 20Z';
const cloud='M31 27C30 9 57 2 70 16C85-2 111 12 110 29C137 22 146 58 127 67C144 87 121 108 101 96C84 113 62 104 56 99C37 111 15 98 18 80C-2 66 8 36 31 27Z';
const stamp='M22 13H122V24H133V88H122V99H22V88H11V24H22Z';
const badge='M33 11H111L132 34L126 83L72 104L18 83L12 34Z';
const flower='M72 14C86-2 105 9 101 29C122 22 138 43 122 57C139 71 124 93 104 87C110 108 88 118 73 99C57 118 34 108 39 87C17 93 4 72 20 57C3 43 18 22 39 29C34 9 57-2 72 14Z';
const arrow='M13 24H88V9L137 55L88 103V86H13Z';
const heart='M72 103C56 91 8 62 10 36C12 5 51 2 72 29C93 2 132 5 134 36C136 62 88 91 72 103Z';
const tag='M38 16L13 42V72L38 97H126V16Z';
const flag='M12 21L128 10L119 48L134 87L21 102L25 64Z';

export function ClothingSticker({id,className=''}:{id:ClothingStickerId;className?:string}){
 const sticker=CLOTHING_STICKERS.find(item=>item.id===id)||CLOTHING_STICKERS[0];
 const shape=sticker.shape==='seal'?<polygon points={seal}/>:sticker.shape==='oval'?<ellipse cx="72" cy="56" rx="61" ry="42"/>:<path d={{ticket,bubble,cloud,stamp,badge,flower,arrow,heart,tag,flag}[sticker.shape]}/>;
 return <span className={'clothing-sticker clothing-sticker-'+sticker.id+(className?' '+className:'')} data-sticker={sticker.id} aria-hidden="true">
  <svg viewBox="0 0 144 112" fill="none" focusable="false" aria-hidden="true">
   <g className="clothing-sticker-cut" strokeWidth="7" strokeLinejoin="round">{shape}</g>
   <g className="clothing-sticker-edge" strokeWidth="1.2" strokeLinejoin="round">{shape}</g>
   {sticker.shape==='ticket'&&<path d="M33 29H111M33 83H111" className="clothing-sticker-dash" strokeWidth="1.5" strokeDasharray="3 4"/>}
   {sticker.shape==='oval'&&<path d="M26 47C24 40 27 32 33 28M26 47L23 39M26 47L33 43M118 65C120 72 117 80 111 84M118 65L121 73M118 65L111 69" className="clothing-sticker-dash" strokeWidth="2" strokeLinecap="round"/>}
   {sticker.shape==='cloud'&&<g stroke="var(--sticker-ink)" strokeWidth="1.3"><circle cx="63" cy="29" r="6" fill="#fff"/><circle cx="80" cy="29" r="6" fill="#fff"/><circle cx="64" cy="29" r="2" fill="var(--sticker-ink)"/><circle cx="81" cy="29" r="2" fill="var(--sticker-ink)"/></g>}
   {sticker.shape==='stamp'&&<path d="M25 28H39M25 28V42M119 84H105M119 84V70" className="clothing-sticker-dash" strokeWidth="2.5" strokeLinecap="round"/>}
   {sticker.shape==='badge'&&<path d="M36 25L28 37H35L31 47L45 32H37L43 25ZM105 71H117M103 78H113" className="clothing-sticker-dash" strokeWidth="1.6" strokeLinecap="round"/>}
   {sticker.shape==='flower'&&<path d="M31 46L32 51L37 52L32 54L31 59L29 54L24 52L29 51ZM112 74L112 84M107 79H117" className="clothing-sticker-dash" strokeWidth="1.6" strokeLinecap="round"/>}
   {sticker.shape==='arrow'&&<path d="M107 45L117 55L107 65" className="clothing-sticker-dash" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>}
   {sticker.shape==='heart'&&<path d="M26 37C27 24 40 20 49 25" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".65"/>}
   {sticker.shape==='tag'&&<><circle cx="29" cy="57" r="5" fill="#fff" stroke="var(--sticker-ink)" strokeWidth="1.2"/><path d="M109 30V83" className="clothing-sticker-dash" strokeWidth="1.2" strokeDasharray="2 4"/></>}
   {sticker.shape==='flag'&&<path d="M31 37L37 43L48 30M103 70L108 74L115 66" className="clothing-sticker-dash" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>}
  </svg>
  <span className="clothing-sticker-type">{sticker.lines.map(line=><strong key={line}>{line}</strong>)}</span>
 </span>;
}

export function ClothingPinSparkles(){
 return <span className="clothing-pin-sparkles" aria-hidden="true">{Array.from({length:6},(_,index)=><i key={index} style={{'--ray':index*60+'deg'} as CSSProperties}/>)}</span>;
}

export function ClothingStickerPicker({selectedId,still,onPick,onMotionToggle}:{selectedId:ClothingStickerId;still:boolean;onPick:(id:ClothingStickerId)=>void;onMotionToggle:()=>void}){
 return <details className="clothing-sticker-picker">
  <summary><span><Sticker size={18}/><strong>Đổi sticker</strong></span><span>Nhãn bìa<ChevronDown size={15}/></span></summary>
  <div className="clothing-sticker-options" aria-label="Sticker trên bìa">{CLOTHING_STICKERS.map(sticker=><button type="button" key={sticker.id} aria-label={'Chọn sticker '+sticker.label} aria-pressed={sticker.id===selectedId} onClick={()=>onPick(sticker.id)}><ClothingSticker id={sticker.id}/><span>{sticker.label}</span></button>)}</div>
  <div className="clothing-motion-setting"><span>Cho phép hiệu ứng<small>Cài đặt giảm chuyển động của thiết bị luôn được ưu tiên.</small></span><button type="button" aria-label="Cho phép hiệu ứng chuyển động" aria-pressed={!still} onClick={onMotionToggle}><Sparkles size={15}/>{still?'Tắt':'Bật'}</button></div>
  <p className="clothing-caption">Sticker chỉ trang trí bìa, không đổi món đồ. Nhãn đã chọn giữ trong phiên mở này, không lưu khi tải lại.</p>
 </details>;
}
