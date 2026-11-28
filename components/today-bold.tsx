import {RefreshCw} from 'lucide-react';
import {DaySticker} from './day-card-art';
import {MoodToolArt} from './mood-genz-art';
import {WalletIllustration} from './wallet-genz-art';
import type {DayStickerKind} from '../content/day-card-art';
import type {RhythmContext} from '../lib/day-rhythm-types';

/** Reuses the accepted Wallet/Mood illustration system alongside local 3D stickers. */
export function TodayBoldIllustration({kind}:{kind:DayStickerKind}){
 return <span className={'today-bold-illustration illustration-'+kind} aria-hidden="true">
  {kind==='rest'?<MoodToolArt id="atmosphere"/>:kind==='words'?<MoodToolArt id="friends"/>:kind==='money'?<WalletIllustration id="budget"/>:kind==='work'||kind==='papers'||kind==='planner'?<MoodToolArt id="guides"/>:<DaySticker kind={kind}/>}
 </span>;
}

const WORDS:Partial<Record<DayStickerKind,string[]>>={meal:['ĂN','NGON'],keys:['ĐI','THÔI'],pack:['ĐI','THÔI'],rest:['CHILL','THÔI'],words:['CÓ','NHAU'],home:['GÓC','NHỎ'],money:['RÕ','RÀNG'],work:['VỪA','SỨC']};
export function TodayBoldStamp({kind='home'}:{kind?:DayStickerKind}){
 const cloud=kind==='rest'||kind==='words',path=cloud?'M29 20C38 6 58 7 69 17C88 2 110 12 113 26C136 25 146 49 128 65C140 87 117 105 99 95C83 111 59 108 49 96C25 106 7 85 17 68C-1 50 9 25 29 20Z':'M19 18H125Q133 18 133 26V43C114 43 114 69 133 69V86Q133 94 125 94H19Q11 94 11 86V69C30 69 30 43 11 43V26Q11 18 19 18Z';
 return <span className={'today-bold-stamp stamp-'+kind} aria-hidden="true"><svg viewBox="0 0 144 112" fill="none" focusable="false"><path d={path} fill="var(--tb-stamp-paper,#ffd51e)" stroke="white" strokeWidth="7" strokeLinejoin="round"/><path d={path} stroke="#202227" strokeOpacity=".35" strokeWidth="1.2"/>{!cloud&&<path d="M35 29H109M35 83H109" stroke="var(--tb-stamp-ink,#202227)" strokeWidth="1.3" strokeDasharray="3 4" opacity=".45"/>}</svg><span>{(WORDS[kind]||['THEO','Ý BẠN']).map(word=><strong key={word}>{word}</strong>)}</span></span>;
}

export function TodayBoldHero({context,preview,revision,onRefresh}:{context:RhythmContext;preview:string|null;revision:number;onRefresh:()=>void}){
 return <div className="today-bold-hero" data-quiet={context.quiet||undefined}>
  <span className="today-bold-tag">{preview?'XEM THỬ · ':''}{context.label}</span>
  <div className="today-bold-hero-focus"><div className="today-bold-hero-copy"><h2>Theo nhịp<br/><span>của bạn.</span></h2><p>{context.quiet?'Nhạc nhẹ, góc yên. Chọn một khoảng hợp mình.':'Ăn gì, nghỉ sao, làm gì cho tiện? Chọn theo ý mình.'}</p></div>
   <div className="today-bold-desk" aria-hidden="true"><img src={context.quiet?'/today-art/night-desk-v2.webp':'/today-art/day-desk-v2.webp'} alt="" width={1254} height={1254} decoding="async"/><TodayBoldStamp kind={context.quiet?'rest':'pack'}/></div>
  </div>
  <div className="today-bold-hero-footer"><span>{preview?'Hiện tại '+context.time:context.personal?context.range:'Gợi ý theo giờ Việt Nam'}</span><button type="button" onClick={onRefresh} aria-label="Đổi gợi ý trong khung này"><RefreshCw key={revision} data-turn={revision>0||undefined} size={16}/><span>Đổi gợi ý</span></button></div>
 </div>;
}
