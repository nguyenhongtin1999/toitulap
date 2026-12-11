import type {WalletTool} from '../content/wallet-guides';

/* Die-cut objects use the same ink, white edges and palette as Nhà / Mặc gì. */
export function WalletIllustration({id:tool}:{id:WalletTool}){
 const id=tool==='group'?'bill':tool==='tax'?'budget':tool==='tet'?'outing':tool==='ledger'?'small':tool==='recurring'?'cash':tool==='debt'?'compare':tool==='saving'?'fund':tool==='wealth'?'budget':tool==='sidejob'?'cash':tool==='event'?'outing':tool;
 return <svg className={'wallet-genz-art art-'+tool} data-wallet-art={tool} viewBox="0 0 144 112" fill="none" aria-hidden="true" focusable="false">
  <ellipse cx="73" cy="99" rx="49" ry="6" fill="#202227" fillOpacity=".12"/>
  <g stroke="#ffffff" strokeWidth="7" strokeLinejoin="round" strokeLinecap="round">
   {id==='budget'?<><path d="M29 41L99 24L116 83L45 102Z" fill="#345bdd"/><path d="M48 19L102 11L111 67L57 75Z" fill="#dbe6ad"/><path d="M23 44L109 39L117 93L30 99Z" fill="#ffd51e"/></>:
    id==='cash'?<><path d="M28 23L108 16L115 91L35 98Z" fill="#dbe6ad"/><path d="M28 23L108 16L111 44L31 51Z" fill="#345bdd"/></>:
    id==='bill'?<><path d="M43 12L104 21L91 98L84 93L75 98L68 91L59 96L52 89L42 94L35 88Z" fill="#fffdf7"/><circle cx="111" cy="72" r="17" fill="#ffd51e"/><circle cx="27" cy="74" r="16" fill="#f6d4ce"/></>:
    id==='fund'?<><path d="M35 46C24 61 23 80 38 90L40 101H53L57 94H86L91 101H104L106 86L122 81V62L109 59L108 40L91 47C74 36 50 37 35 46Z" fill="#ddd1fc"/><circle cx="68" cy="20" r="15" fill="#ffd51e"/></>:
    id==='outing'?<><path d="M24 44L89 27L110 90L43 106Z" fill="#f6d4ce"/><path d="M58 13L111 20L103 90L50 83Z" fill="#345bdd"/></>:
    id==='small'?<><path d="M20 33L79 17L97 84L83 91L76 84L66 92L57 85L46 95L38 88Z" fill="#bedcff"/><path d="M59 25L119 36L108 100L99 94L91 99L83 91L74 96L64 88L56 91Z" fill="#fffdf7"/></>:
    id==='compare'?<><path d="M27 37L93 29L108 97L29 104Z" fill="#dbe6ad"/><path d="M43 35L42 25C40 3 77 0 80 24L82 31" stroke="#345bdd"/><circle cx="108" cy="48" r="23" fill="#ddd1fc"/></>:
    <><path d="M24 29L81 15L100 85L44 101Z" fill="#345bdd"/><path d="M41 18L114 27L106 94L32 85Z" fill="#ddd1fc"/></>}
  </g>
  <g stroke="#202227" strokeOpacity=".4" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round">
   {id==='budget'?<><path d="M29 41L99 24L116 83L45 102Z"/><path d="M48 19L102 11L111 67L57 75Z"/><path d="M58 26L95 20L101 57L64 63Z"/><circle cx="79" cy="41" r="10" fill="#fffdf7"/><path d="M23 44L109 39L117 93L30 99Z"/><path d="M35 52L100 48L106 84L40 89Z" strokeDasharray="3 4"/><path d="M91 59L122 57L124 78L94 80Z" fill="#f6d4ce"/><circle cx="104" cy="69" r="3" fill="#345bdd" stroke="none"/></>:
    id==='cash'?<><path d="M28 23L108 16L115 91L35 98Z"/><path d="M31 51L111 44M45 18L47 34M90 14L92 30" strokeWidth="3"/><path d="M42 63L101 58M44 76L103 71M58 54L61 87M81 51L84 85"/><path d="M12 70V47H27M12 47L7 53M12 47L18 52" stroke="#345bdd" strokeOpacity="1" strokeWidth="3"/><path d="M127 53V82H114M127 82L122 76M127 82L132 76" stroke="#345bdd" strokeOpacity="1" strokeWidth="3"/><rect x="67" y="64" width="12" height="10" rx="2" fill="#ffd51e" stroke="none"/></>:
    id==='bill'?<><path d="M43 12L104 21L91 98L84 93L75 98L68 91L59 96L52 89L42 94L35 88Z"/><path d="M54 29L90 34M52 40L87 45M50 51L75 55M46 70L79 75" stroke="#345bdd" strokeOpacity="1" strokeWidth="3"/><path d="M49 62L84 67" strokeDasharray="2 4"/><circle cx="111" cy="72" r="17"/><circle cx="111" cy="72" r="10"/><circle cx="27" cy="74" r="16"/><path d="M23 75L30 74M27 69L28 80M108 72L114 72M111 68V77" strokeWidth="2"/></>:
    id==='fund'?<><path d="M35 46C24 61 23 80 38 90L40 101H53L57 94H86L91 101H104L106 86L122 81V62L109 59L108 40L91 47C74 36 50 37 35 46Z"/><path d="M34 54C14 38 9 66 24 64M58 49H77" strokeWidth="3"/><circle cx="102" cy="61" r="2.5" fill="#202227" stroke="none"/><path d="M116 68V74" strokeWidth="2"/><ellipse cx="66" cy="72" rx="19" ry="13" fill="#f6d4ce" stroke="none"/><circle cx="68" cy="20" r="15"/><circle cx="68" cy="20" r="10"/><path d="M65 20H71M68 16V25" strokeWidth="2"/></>:
    id==='outing'?<><path d="M24 44L89 27L110 90L43 106Z"/><path d="M37 52L55 47M41 64L59 59M43 76L61 71" strokeDasharray="3 3"/><path d="M58 13L111 20L103 90L50 83Z"/><path d="M66 24L101 29L99 44L64 39Z" fill="#dbe6ad"/><g fill="#fffdf7" stroke="none"><path d="M64 49L72 50L71 58L63 57Z"/><path d="M77 51L85 52L84 60L76 59Z"/><path d="M90 53L98 54L97 62L89 61Z"/><path d="M62 63L70 64L69 72L61 71Z"/><path d="M75 65L83 66L82 74L74 73Z"/></g><path d="M88 67L96 68L95 77L87 76Z" fill="#ffd51e" stroke="none"/></>:
    id==='small'?<><path d="M20 33L79 17L97 84L83 91L76 84L66 92L57 85L46 95L38 88Z"/><path d="M35 44L69 35M39 55L75 46M42 66L60 61" stroke="#345bdd" strokeOpacity="1" strokeWidth="3"/><path d="M59 25L119 36L108 100L99 94L91 99L83 91L74 96L64 88L56 91Z"/><path d="M70 42L106 49M68 53L102 60M66 64L88 68M63 78L98 85" stroke="#345bdd" strokeOpacity="1" strokeWidth="3"/><circle cx="35" cy="84" r="15" fill="#ffd51e" stroke="#ffffff" strokeWidth="4"/><path d="M31 84L39 84M35 80V88" strokeWidth="2"/></>:
    id==='compare'?<><path d="M27 37L93 29L108 97L29 104Z"/><path d="M43 35L42 25C40 3 77 0 80 24L82 31"/><path d="M44 54L78 49L82 78L46 83Z" fill="#fffdf7"/><path d="M57 62L68 72M69 60L58 73" stroke="#345bdd" strokeWidth="3" strokeOpacity="1"/><circle cx="108" cy="48" r="23"/><circle cx="108" cy="48" r="15" fill="#fffdf7"/><path d="M99 50L109 40L119 50M109 40V57" stroke="#345bdd" strokeWidth="3" strokeOpacity="1"/></>:
    <><path d="M24 29L81 15L100 85L44 101Z"/><path d="M41 18L114 27L106 94L32 85Z"/><path d="M48 20L40 84M58 38L99 44M56 50L92 55M55 63L96 69M52 75L81 79" stroke="#345bdd" strokeOpacity="1" strokeWidth="2.5"/><path d="M89 24L88 57L96 52L102 58L106 26Z" fill="#ffd51e"/></>}
  </g>
 </svg>;
}

export function WalletDeskArt(){
 return <svg className="wallet-genz-desk-art" data-wallet-art="desk" viewBox="0 0 228 156" fill="none" aria-hidden="true" focusable="false">
  <ellipse cx="117" cy="141" rx="99" ry="10" fill="#202227" fillOpacity=".1"/>
  <g transform="rotate(12 162 71)" strokeLinejoin="round"><path d="M137 16H201V107L193 101L185 107L177 101L169 107L161 101L153 107L145 101L137 107Z" fill="#fffdf7" stroke="#ffffff" strokeWidth="8"/><path d="M137 16H201V107L193 101L185 107L177 101L169 107L161 101L153 107L145 101L137 107Z" stroke="#202227" strokeOpacity=".35"/><path d="M148 33H190M148 45H182M148 58H190M148 83H188" stroke="#345bdd" strokeWidth="3"/><path d="M148 72H190" stroke="#202227" strokeOpacity=".3" strokeDasharray="3 4"/></g>
  <g transform="rotate(-8 87 90)" strokeLinejoin="round"><path d="M38 49L148 35V115L38 131Z" fill="#345bdd" stroke="#ffffff" strokeWidth="8"/><path d="M63 19L128 26L121 79L57 72Z" fill="#dbe6ad" stroke="#ffffff" strokeWidth="6"/><path d="M72 28L118 33L114 68L67 63Z" stroke="#202227" strokeOpacity=".3"/><circle cx="92" cy="48" r="13" fill="#fffdf7"/><path d="M32 59H144V133H32Z" fill="#ffd51e" stroke="#ffffff" strokeWidth="8"/><path d="M38 49L148 35V115L144 117M32 59H144V133H32Z" stroke="#202227" strokeOpacity=".4" strokeWidth="1.4"/><path d="M43 71H133V121H43Z" stroke="#202227" strokeOpacity=".4" strokeDasharray="3 4"/><path d="M112 83H161V111H112Z" fill="#f6d4ce" stroke="#ffffff" strokeWidth="5"/><path d="M112 83H161V111H112Z" stroke="#202227" strokeOpacity=".3"/><circle cx="126" cy="97" r="4" fill="#345bdd"/></g>
  <g stroke="#ffffff" strokeWidth="5"><ellipse cx="180" cy="130" rx="25" ry="10" fill="#ddd1fc"/><ellipse cx="180" cy="122" rx="25" ry="10" fill="#ddd1fc"/><ellipse cx="180" cy="114" rx="25" ry="10" fill="#ffd51e"/></g><g stroke="#202227" strokeOpacity=".35" strokeWidth="1.4"><path d="M156 123Q179 137 204 122M156 131Q179 144 204 130"/><ellipse cx="180" cy="114" rx="25" ry="10"/><ellipse cx="180" cy="114" rx="17" ry="5"/></g>
  <path d="M24 20L27 29L36 32L27 35L24 44L21 35L12 32L21 29Z" fill="#ddd1fc" stroke="#ffffff" strokeWidth="3"/><path d="M211 58L213 64L219 66L213 68L211 74L209 68L203 66L209 64Z" fill="#345bdd"/>
 </svg>;
}

const LABELS:Record<WalletTool|'home',string[]>={home:['VÍ','TỰ LẬP'],group:['CHIA','NHÓM'],tax:['THUẾ','TNCN'],tet:['ĐÓN','TẾT'],saving:['BỎ','ỐNG'],wealth:['NHÌN','XA'],sidejob:['LÀM','THÊM'],event:['DỰ','TÍNH'],budget:['TÁCH','RÕ'],cash:['THU','& CHI'],bill:['CHIA','RÕ'],fund:['TỪNG','CHÚT'],outing:['ĐI','CHILL'],small:['ĐÃ','GHI'],ledger:['SỔ','CHI TIÊU'],recurring:['ĐÚNG','HẠN'],debt:['RÕ','RÀNG'],compare:['NGHĨ','CHÚT'],learn:['MẸO','NHỎ']};
export function WalletSticker({id='home'}:{id?:WalletTool|'home'}){
 const shape=['home','fund','compare'].includes(id)?'M27 19C41 4 62 8 74 18C97 3 122 16 122 36C143 52 132 77 115 82C117 104 90 111 73 99C48 111 23 100 24 80C4 68 5 43 24 36C20 27 22 23 27 19Z':'M23 18H121V29H132V83H121V96H23V83H12V29H23Z';
 return <span className={'wallet-genz-sticker sticker-'+id} aria-hidden="true"><svg viewBox="0 0 144 112" fill="none" focusable="false"><path d={shape} fill="var(--wg-sticker-fill)" stroke="#ffffff" strokeWidth="7" strokeLinejoin="round"/><path d={shape} stroke="#202227" strokeOpacity=".35" strokeWidth="1.2"/></svg><span>{LABELS[id].map(line=><strong key={line}>{line}</strong>)}</span></span>;
}

/* Raster set used only inside Ví; other screens keep WalletIllustration. */
export function WalletPhoto({id}:{id:WalletTool}){
 return <img className={'wallet-genz-art wallet-photo-art art-'+id} data-wallet-art={id} src={'/wallet-art/'+id+'-v1.webp'} alt="" aria-hidden="true" draggable={false} decoding="async"/>;
}
