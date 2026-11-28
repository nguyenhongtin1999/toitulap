type StickerKind = 'steps' | 'record';

/** Cover decoration in the same die-cut language as Wallet, Clothing and Mood. */
export function IncidentDetailSticker({kind='steps'}:{kind?:StickerKind}) {
 const outline=kind==='steps'
  ? 'M72 8L84 19L101 13L106 30L124 30L120 47L136 56L120 65L124 82L106 82L101 99L84 93L72 104L60 93L43 99L38 82L20 82L24 65L8 56L24 47L20 30L38 30L43 13L60 19Z'
  : 'M19 19H125Q132 19 132 26V42C115 42 115 70 132 70V86Q132 93 125 93H19Q12 93 12 86V70C29 70 29 42 12 42V26Q12 19 19 19Z';
 return <span className={'icx-sticker icx-sticker-'+kind} aria-hidden="true">
  <svg viewBox="0 0 144 112" fill="none" focusable="false">
   <path d={outline} stroke="var(--icx-cut)" strokeWidth="8" strokeLinejoin="round"/>
   <path d={outline} fill="var(--icx-sticker-fill)" stroke="#20222755" strokeWidth="1.25" strokeLinejoin="round"/>
   {kind==='record'&&<path d="M35 31H109M35 81H109" stroke="#20222755" strokeWidth="1.25" strokeDasharray="3 4"/>}
  </svg>
  <span><strong>{kind==='steps'?'TỪNG':'GHI'}</strong><strong>{kind==='steps'?'BƯỚC':'LẠI'}</strong></span>
 </span>;
}

export function IncidentDetailObject({kind,className=''}:{kind:'conversation'|'followup';className?:string}) {
 return <span className={'icx-object '+className} aria-hidden="true"><img src={'/incident-detail/'+kind+'-v2.webp'} alt="" width={320} height={320} loading="lazy" decoding="async" draggable={false}/></span>;
}
