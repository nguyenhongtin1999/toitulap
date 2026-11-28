import {DAY_CARD_ART,DAY_STICKER_ATLAS,type DayStickerKind} from '../content/day-card-art';

export function DaySticker({kind,className=''}:{kind:DayStickerKind;className?:string}){
 const art=DAY_CARD_ART[kind];
 return <span className={`day-sticker ${className}`} data-sticker={kind} aria-hidden="true">
  {'src' in art?<img src={art.src} alt="" width={1254} height={1254} loading="lazy" decoding="async"/>:<span className="day-sticker-atlas" style={{backgroundImage:`url('${DAY_STICKER_ATLAS}')`,backgroundPosition:art.position}}/>}
 </span>;
}
