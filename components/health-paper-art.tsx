import {HEALTH_TOOL_ILLUSTRATIONS} from '../content/health-illustrations';

type StickerKind='care'|'record'|'ask'|'read';

/** Paper decorations carry no readings, safety judgement or completion state. */
export function HealthPaperSticker({kind='care'}:{kind?:StickerKind}){
 const lines={care:['VỪA','SỨC'],record:['GHI','LẠI'],ask:['HỎI','RÕ'],read:['ĐỌC','CHẬM']}[kind];
 const shape=kind==='record'
  ? 'M19 19H125Q132 19 132 26V42C115 42 115 70 132 70V86Q132 93 125 93H19Q12 93 12 86V70C29 70 29 42 12 42V26Q12 19 19 19Z'
  : 'M72 8L84 19L101 13L106 30L124 30L120 47L136 56L120 65L124 82L106 82L101 99L84 93L72 104L60 93L43 99L38 82L20 82L24 65L8 56L24 47L20 30L38 30L43 13L60 19Z';
 return <span className={'health-paper-sticker sticker-'+kind} aria-hidden="true">
  <svg viewBox="0 0 144 112" fill="none" focusable="false"><path d={shape} stroke="var(--hx-cut)" strokeWidth="8" strokeLinejoin="round"/><path d={shape} fill="var(--hx-sticker-fill)" stroke="#20222755" strokeWidth="1.25" strokeLinejoin="round"/>{kind==='record'&&<path d="M35 31H109M35 81H109" stroke="#20222755" strokeWidth="1.25" strokeDasharray="3 4"/>}</svg>
  <span>{lines.map(line=><strong key={line}>{line}</strong>)}</span>
 </span>;
}

export function HealthPaperObject({kind,className=''}:{kind:'daily'|'visit';className?:string}){
 return <span className={'health-paper-object '+className} data-health-art={kind} aria-hidden="true"><img src={HEALTH_TOOL_ILLUSTRATIONS[kind]} alt="" width={512} height={512} loading="lazy" decoding="async" draggable={false}/></span>;
}
