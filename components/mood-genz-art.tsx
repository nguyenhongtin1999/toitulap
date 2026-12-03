import type {MoodView} from '../content/mood-catalog';

/* Illustrations are decorative; feeling labels and choices remain user-owned. */
export function MoodToolArt({id}:{id:MoodView}){
 return <svg className={'mood-genz-art art-'+id} data-mood-art={id} viewBox="0 0 144 112" fill="none" aria-hidden="true" focusable="false">
  <ellipse cx="73" cy="99" rx="47" ry="6" fill="#202227" fillOpacity=".1"/>
  <g stroke="#ffffff" strokeWidth="7" strokeLinejoin="round" strokeLinecap="round">
   {id==='home'?<><path d="M32 75C9 70 14 42 33 40C25 17 53 5 66 23C82 1 114 12 114 35C137 31 141 62 123 71C130 90 103 102 87 90C70 105 40 98 32 75Z" fill="#ddd1fc"/><path d="M55 58C44 35 71 31 78 45C93 27 116 40 107 59L78 86Z" fill="#f6d4ce"/></>:
    id==='peace'?<><circle cx="96" cy="34" r="20" fill="#ffe7a3"/><path d="M14 72C34 60 52 60 72 72C92 84 110 84 130 72V96H14Z" fill="#bedcff"/><path d="M30 70C30 52 44 40 58 40C72 40 82 52 82 70Z" fill="#dbe6ad"/></>:
    id==='feelings'?<><path d="M22 24L83 14L95 83L34 96Z" fill="#f6d4ce"/><circle cx="89" cy="67" r="30" fill="#ffd51e"/></>:
    id==='relax'?<><path d="M27 61C8 57 14 31 33 34C39 10 69 12 79 32C98 13 124 24 119 45C138 54 125 76 107 76H36C21 77 16 71 27 61Z" fill="#dbe6ad"/><path d="M71 99C67 74 98 64 110 78C95 81 98 106 71 99Z" fill="#bedcff"/></>:
    id==='release'?<><path d="M31 22L101 14L111 94L41 102Z" fill="#ddd1fc"/><path d="M39 22L108 34L97 98L28 86Z" fill="#fffdf7"/><path d="M109 24L122 33L75 98L62 103L64 89Z" fill="#ffd51e"/></>:
    id==='atmosphere'?<><path d="M30 63V49C30 4 114 4 114 49V63" stroke="#345bdd" strokeWidth="16"/><path d="M20 55L43 50L52 91L29 96Z" fill="#ddd1fc"/><path d="M100 50L124 56L115 96L92 90Z" fill="#f6d4ce"/></>:
    id==='step'?<><path d="M44 70H98L91 101H51Z" fill="#ddd1fc"/><path d="M72 70V32C42 34 35 11 57 14C73 17 72 32 72 38C78 6 113 18 102 35C94 47 78 43 72 47" fill="#dbe6ad" stroke="#dbe6ad"/><path d="M18 90H39V101H18Z" fill="#ffd51e"/><path d="M105 80H129V101H105Z" fill="#bedcff"/></>:
    id==='friends'?<><path d="M19 23H91V68H47L30 82V68H19Z" fill="#bedcff"/><path d="M58 48H126V91H116V104L99 91H58Z" fill="#f6d4ce"/></>:
    id==='joy'?<><path d="M34 18L104 27L95 102L25 92Z" fill="#fffdf7"/><path d="M43 29L95 36L90 76L38 69Z" fill="#ddd1fc"/><path d="M116 25L121 38L135 42L122 48L118 62L111 50L97 48L108 38Z" fill="#ffd51e"/></>:
    <><path d="M26 25L86 13L104 88L43 101Z" fill="#345bdd"/><path d="M42 18L115 28L105 99L32 89Z" fill="#ddd1fc"/></>}
  </g>
  <g stroke="#202227" strokeOpacity=".38" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round">
   {id==='home'?<><path d="M32 75C9 70 14 42 33 40C25 17 53 5 66 23C82 1 114 12 114 35C137 31 141 62 123 71C130 90 103 102 87 90C70 105 40 98 32 75Z"/><path d="M37 49Q43 44 49 49M60 44Q66 39 71 44" stroke="#202227" strokeOpacity="1" strokeWidth="2.3"/><path d="M45 58Q53 66 61 57" stroke="#202227" strokeOpacity="1" strokeWidth="2"/><path d="M55 58C44 35 71 31 78 45C93 27 116 40 107 59L78 86Z"/><path d="M43 74L59 68M109 72L98 65" stroke="#345bdd" strokeOpacity="1" strokeWidth="4"/></>:
    id==='peace'?<><circle cx="96" cy="34" r="20"/><path d="M14 72C34 60 52 60 72 72C92 84 110 84 130 72"/><path d="M30 70C30 52 44 40 58 40C72 40 82 52 82 70"/><path d="M26 86C40 80 52 80 66 86M80 88C92 83 104 83 116 88" stroke="#345bdd" strokeOpacity="1" strokeWidth="2.4"/></>:
    id==='feelings'?<><path d="M22 24L83 14L95 83L34 96Z"/><circle cx="57" cy="49" r="22" fill="#fffdf7"/><path d="M47 44V47M66 41V44M48 59Q57 66 67 55" stroke="#202227" strokeOpacity="1" strokeWidth="2.4"/><circle cx="89" cy="67" r="30"/><path d="M77 62V64M100 62V64M77 79Q88 72 100 79" stroke="#202227" strokeOpacity="1" strokeWidth="2.4"/><path d="M90 29L101 17M108 35L125 31" stroke="#345bdd" strokeOpacity="1" strokeWidth="3"/></>:
    id==='relax'?<><path d="M27 61C8 57 14 31 33 34C39 10 69 12 79 32C98 13 124 24 119 45C138 54 125 76 107 76H36C21 77 16 71 27 61Z"/><path d="M44 46Q50 51 56 46M77 46Q83 51 89 46" stroke="#202227" strokeOpacity="1" strokeWidth="2.3"/><path d="M62 60H73" stroke="#202227" strokeOpacity="1" strokeWidth="2"/><path d="M17 86H47Q57 86 57 92M106 80H123Q135 80 131 89" stroke="#345bdd" strokeOpacity="1" strokeWidth="3"/><path d="M71 99C67 74 98 64 110 78C95 81 98 106 71 99Z"/><path d="M74 98L98 80"/></>:
    id==='release'?<><path d="M31 22L101 14L111 94L41 102Z"/><path d="M39 22L108 34L97 98L28 86Z"/><path d="M44 37L89 45M42 50L84 58M40 62L72 68M39 75L62 79" stroke="#345bdd" strokeOpacity="1" strokeWidth="2.5"/><path d="M109 24L122 33L75 98L62 103L64 89Z"/><path d="M105 32L117 41M64 89L75 98"/><path d="M63 97L69 101L62 103Z" fill="#202227" stroke="none"/></>:
    id==='atmosphere'?<><path d="M30 57V49C30 4 114 4 114 49V57" stroke="#202227" strokeWidth="1.7"/><path d="M39 43C40 11 103 11 105 43" stroke="#bedcff" strokeOpacity="1" strokeWidth="5"/><path d="M20 55L43 50L52 91L29 96Z"/><path d="M100 50L124 56L115 96L92 90Z"/><path d="M29 65L34 83M111 65L107 83" stroke="#345bdd" strokeOpacity="1" strokeWidth="4"/><path d="M62 58V72M72 48V82M82 57V73" stroke="#345bdd" strokeOpacity="1" strokeWidth="4"/></>:
    id==='step'?<><path d="M44 70H98L91 101H51Z"/><ellipse cx="71" cy="71" rx="27" ry="8" fill="#f6d4ce"/><path d="M72 70V32C42 34 35 11 57 14C73 17 72 32 72 38C78 6 113 18 102 35C94 47 78 43 72 47" stroke="#346650" strokeOpacity="1" strokeWidth="2.5"/><path d="M72 32L53 22M73 44L94 29" stroke="#346650" strokeOpacity="1"/><path d="M18 90H39V101H18ZM105 80H129V101H105Z"/><path d="M62 82L80 87" stroke="#ffffff" strokeOpacity="1" strokeWidth="3"/></>:
    id==='friends'?<><path d="M19 23H91V68H47L30 82V68H19Z"/><path d="M33 38H75M33 49H58" stroke="#345bdd" strokeOpacity="1" strokeWidth="3"/><path d="M58 48H126V91H116V104L99 91H58Z"/><path d="M79 70C73 56 91 55 92 65C100 53 115 61 108 72L92 84Z" fill="#ffd51e"/><path d="M15 91L21 90M130 27L134 20" stroke="#345bdd" strokeOpacity="1" strokeWidth="3"/></>:
    id==='joy'?<><path d="M34 18L104 27L95 102L25 92Z"/><path d="M43 29L95 36L90 76L38 69Z"/><circle cx="67" cy="51" r="14" fill="#ffd51e"/><path d="M62 48V50M72 48V50M62 57Q67 61 73 56" stroke="#202227" strokeOpacity="1" strokeWidth="1.8"/><path d="M40 81L71 85" stroke="#345bdd" strokeOpacity="1" strokeWidth="3"/><path d="M116 25L121 38L135 42L122 48L118 62L111 50L97 48L108 38Z"/><path d="M14 35L22 39M18 54L23 52M118 79L128 85" stroke="#345bdd" strokeOpacity="1" strokeWidth="3"/></>:
    <><path d="M26 25L86 13L104 88L43 101Z"/><path d="M42 18L115 28L105 99L32 89Z"/><path d="M51 20L41 88M62 40L100 45M60 53L96 58M58 67L99 73M56 81L84 85" stroke="#345bdd" strokeOpacity="1" strokeWidth="2.5"/><path d="M92 25L88 57L97 52L103 59L109 27Z" fill="#ffd51e"/></>}
  </g>
 </svg>;
}

const shapes:Record<string,{path:string;fill:string}>={
 joy:{path:'M53 8L61 20L77 18L81 33L94 39L89 54L98 66L85 76L84 92L67 92L56 104L43 94L27 96L23 80L9 73L15 58L7 45L21 36L23 21L39 22Z',fill:'#ffd51e'},
 steady:{path:'M55 26C59 1 92 10 87 32C111 27 116 57 94 65C115 83 94 107 76 91C70 112 40 108 42 86C20 102 2 75 25 61C0 48 14 21 37 31C28 11 51 3 55 26Z',fill:'#dbe6ad'},
 tired:{path:'M77 9C62 18 60 39 74 54C87 68 103 67 109 63C105 91 84 104 60 97C16 87 7 35 34 16C48 5 65 4 77 9Z',fill:'#ddd1fc'},
 tense:{path:'M20 77C1 65 12 40 32 43C20 17 57 8 68 26C92 3 113 21 108 41C134 35 137 70 114 78C102 99 41 103 20 77Z',fill:'#dbe6ad'},
 sad:{path:'M18 69C1 58 15 32 35 36C33 11 62 8 74 25C98 7 122 29 111 43C132 48 130 76 109 79H33C22 80 15 75 18 69Z',fill:'#bedcff'},
 lonely:{path:'M32 36C7 32 10 6 30 9C43 10 43 20 45 26C64 17 81 20 87 26C94 1 127 7 124 29C122 42 109 39 108 40C131 77 103 107 69 104C31 101 14 77 32 36Z',fill:'#f6d4ce'},
 angry:{path:'M63 5C66 31 85 26 91 45C103 40 99 32 104 28C126 52 127 87 97 100C74 113 40 102 28 81C13 55 33 38 41 22C37 45 59 41 63 5Z',fill:'#f6d4ce'},
 mixed:{path:'M28 24C60 0 103 12 117 34C139 61 124 96 107 95C91 94 98 75 80 81C63 92 45 105 25 89C1 74 8 40 28 24Z',fill:'#ddd1fc'},
};
export function MoodFeelingArt({id}:{id:string}){
 const {path,fill}=shapes[id]||shapes.mixed;
 return <svg className="mood-genz-feeling-art" data-mood-feeling-art={id} viewBox="0 0 136 116" fill="none" aria-hidden="true" focusable="false">
  <ellipse cx="67" cy="108" rx="44" ry="4" fill="#202227" fillOpacity=".1"/>
  <path d={path} fill={fill} stroke="#ffffff" strokeWidth="7" strokeLinejoin="round"/>
  <path d={path} stroke="#202227" strokeOpacity=".32" strokeWidth="1.2" strokeLinejoin="round"/>
  {id==='mixed'?<><circle cx="39" cy="34" r="10" fill="#ffd51e"/><circle cx="99" cy="43" r="9" fill="#345bdd"/><circle cx="101" cy="68" r="8" fill="#bedcff"/><circle cx="33" cy="77" r="8" fill="#f6d4ce"/></>:id==='sad'?<><path d="M47 82C35 98 47 104 52 96C57 89 50 84 47 82ZM87 85C79 96 89 102 94 94C96 90 90 86 87 85Z" fill="#345bdd"/></>:id==='lonely'?<><path d="M49 83C44 70 57 67 65 76C74 65 89 74 81 84L65 98Z" fill="#ddd1fc" stroke="#ffffff" strokeWidth="3"/></>:id==='tired'?<><path d="M104 13L107 22L116 25L107 28L104 37L101 28L92 25L101 22Z" fill="#ffd51e"/></>:null}
  <g stroke="#202227" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
   {id==='joy'?<><path d="M39 48V52M67 48V52"/><path d="M43 69Q55 80 68 68"/></>:id==='tired'?<><path d="M35 58Q43 64 50 58M65 63Q72 69 79 63"/><path d="M48 80L64 82"/></>:id==='tense'?<><path d="M40 53L51 55M82 55L92 52"/><path d="M54 74L61 69L68 75L76 70L83 76"/></>:id==='sad'?<><path d="M44 52Q50 46 56 52M79 52Q85 46 91 52"/><path d="M58 66Q68 60 78 66"/></>:id==='angry'?<><path d="M46 49L57 55M78 55L89 49"/><path d="M53 60V63M83 60V63M59 79H77"/></>:id==='mixed'?<><path d="M53 48V51M77 48V51M55 69Q62 60 68 69Q74 76 80 67"/></>:<><path d={id==='steady'?'M47 55Q53 62 59 55M77 55Q83 62 89 55':'M47 49V53M83 49V53'}/><path d={id==='lonely'?'M58 65H73':id==='steady'?'M60 74Q68 77 76 73':'M55 69Q67 82 80 69'}/></>}
  </g>
 </svg>;
}

const words:Record<MoodView,string[]>={home:['GÓC','NHỎ'],feelings:['ĐƯỢC','LÀ MÌNH'],relax:['CHẬM','MỘT NHỊP'],release:['VIẾT','XUỐNG'],atmosphere:['GÓC','DỄ CHỊU'],step:['VỪA','SỨC'],friends:['CÓ','NHAU'],joy:['ĐIỀU','NHỎ'],guides:['HIỂU','MÌNH'],peace:['BÌNH','YÊN']};
export function MoodSticker({id='home'}:{id?:MoodView}){
 const path=['home','relax','joy'].includes(id)?'M28 19C42 4 62 7 74 18C98 3 121 15 123 35C144 51 134 76 117 82C118 105 90 111 74 99C48 111 23 99 24 80C3 68 5 43 24 35C20 29 22 23 28 19Z':'M23 18H121V29H133V83H121V97H23V83H11V29H23Z';
 return <span className={'mood-genz-sticker sticker-'+id} aria-hidden="true"><svg viewBox="0 0 144 112" fill="none" focusable="false"><path d={path} fill="var(--mg-sticker-fill)" stroke="#ffffff" strokeWidth="7" strokeLinejoin="round"/><path d={path} stroke="#202227" strokeOpacity=".35" strokeWidth="1.2"/></svg><span>{words[id].map(word=><strong key={word}>{word}</strong>)}</span></span>;
}
