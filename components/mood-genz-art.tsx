import type {ReactNode} from 'react';
import type {MoodView} from '../content/mood-catalog';

/* Illustrations are decorative; feeling labels and choices remain user-owned.
   Each art has a base layer (shapes, back to front) that also draws the white sticker rim, and a top layer of loose accents. */
const INK='#2a2f45', BLUE='#345bdd', LEAF='#3f7a5c';
const face=(x:number,y:number,mood:'smile'|'calm'|'low'|'sleep',s=1)=><g fill="none" stroke={INK} strokeWidth={2.4}>
 {mood==='sleep'?<path d={`M${x-10*s} ${y} q${4*s} ${4*s} ${8*s} 0 M${x+2*s} ${y} q${4*s} ${4*s} ${8*s} 0`}/>:<><circle cx={x-6*s} cy={y} r={2.2*s} fill={INK} stroke="none"/><circle cx={x+6*s} cy={y} r={2.2*s} fill={INK} stroke="none"/></>}
 {mood==='smile'?<path d={`M${x-7*s} ${y+8*s} q${7*s} ${7*s} ${14*s} 0`}/>:mood==='low'?<path d={`M${x-6*s} ${y+11*s} q${6*s} ${-5*s} ${12*s} 0`}/>:mood==='sleep'?<path d={`M${x-3*s} ${y+9*s} q${3*s} ${2.5*s} ${6*s} 0`}/>:<path d={`M${x-5*s} ${y+9*s} h${10*s}`}/>}
</g>;
const tube=(d:string,c:string,w=5)=><><path d={d} fill="none" stroke="#ffffff" strokeWidth={w+9}/><path d={d} fill="none" stroke={INK} strokeWidth={w+4}/><path d={d} fill="none" stroke={c} strokeWidth={w}/></>;
const ART:Record<string,{base:ReactNode;top?:ReactNode}>={
 home:{base:<>
  <ellipse cx="72" cy="94" rx="40" ry="7" fill="#f6d4ce"/>
  <path d="M98 50H106Q122 50 122 66Q122 84 104 84H98ZM98 58H105Q114 58 114 66Q114 76 104 76H98Z" fill="#ddd1fc" fillRule="evenodd"/>
  <path d="M38 46H104V76Q104 94 86 94H56Q38 94 38 76Z" fill="#fffdf7"/>
  <path d="M38 46H104V56H38Z" fill="#ddd1fc"/>
 </>,top:<><path d="M71 85C62 79 59 73 62 69C65 65 70 66 71 70C72 66 77 65 80 69C83 73 80 79 71 85Z" fill="#f7a98f" stroke={INK} strokeWidth={1.8}/><g fill="none" stroke="#b6a6ee" strokeWidth={3.2}><path d="M58 38C52 31 62 26 56 18M72 36C66 28 76 22 70 12M86 38C80 31 90 26 84 18"/></g></>},
 peace:{base:<>
  <rect x="26" y="16" width="92" height="84" rx="16" fill="#cfe2ff"/>
 </>,top:<>
  <circle cx="92" cy="40" r="11" fill="#ffe7a3" stroke={INK} strokeWidth={2}/>
  <path d="M26.9 74C40 60 56 56 70 66C82 58 100 58 117.1 70V82H26.9Z" fill="#dbe6ad" stroke={INK} strokeWidth={2}/>
  <path d="M26.9 80H117.1V84Q117.1 99.1 102 99.1H42Q26.9 99.1 26.9 84Z" fill="#8fb4f5" stroke={INK} strokeWidth={2}/>
  <g fill="none" stroke="#fffdf7" strokeWidth={2.6}><path d="M40 89H54M66 92H84M94 88H104"/></g>
  <rect x="26" y="16" width="92" height="84" rx="16" fill="none" stroke={INK} strokeWidth={2}/>
 </>},
 feelings:{base:<>
  <rect x="30" y="30" width="40" height="56" rx="8" fill="#bedcff" transform="rotate(-16 72 108)"/>
  <rect x="74" y="30" width="40" height="56" rx="8" fill="#dbe6ad" transform="rotate(16 72 108)"/>
  <rect x="50" y="20" width="44" height="62" rx="9" fill="#ffd51e"/>
 </>,top:<>
  <g transform="rotate(-16 72 108)">{face(50,54,'low',.8)}</g>
  <g transform="rotate(16 72 108)">{face(94,54,'calm',.8)}</g>
  {face(72,46,'smile',1.1)}<ellipse cx="59" cy="56" rx="4" ry="2.6" fill="#f7a98f"/><ellipse cx="85" cy="56" rx="4" ry="2.6" fill="#f7a98f"/>
 </>},
 relax:{base:<>
  <circle cx="50" cy="56" r="29" fill="#ffd51e"/>
 </>,top:<>
  <path d="M30 66A24 24 0 0 0 66 76" fill="none" stroke="#e9b800" strokeWidth={3} strokeOpacity={.55}/>
  <g fill="none" stroke={INK} strokeWidth={2.4}><path d="M44 50q4 4 8 0M60 50q4 4 8 0"/></g>
  <ellipse cx="42" cy="60" rx="4.5" ry="2.8" fill="#f7a98f"/>
  <ellipse cx="71" cy="64" rx="3.2" ry="3.8" fill={INK}/>
  {tube('M88 54H104C112 54 114 45 108 43','#8fb4f5',4.5)}
  {tube('M90 66H124','#345bdd',4.5)}
  {tube('M88 78H102C110 78 112 87 106 89','#8fb4f5',4.5)}
 </>},
 release:{base:<>
  <rect x="30" y="18" width="62" height="76" rx="6" fill="#ddd1fc" transform="rotate(6 61 56)"/>
  <rect x="26" y="20" width="62" height="76" rx="6" fill="#fffdf7" transform="rotate(-5 57 58)"/>
  <g transform="rotate(32 102 54)">
   <rect x="95" y="10" width="14" height="9" rx="3" fill="#f6d4ce"/>
   <rect x="95" y="18" width="14" height="6" fill="#bedcff"/>
   <rect x="95" y="24" width="14" height="48" fill="#ffd51e"/>
   <path d="M95 72H109L102 88Z" fill="#ffe7c2"/>
  </g>
 </>,top:<><g transform="rotate(-5 57 58)" fill="none" stroke={BLUE} strokeWidth={2.6}><path d="M36 36H76M36 47H76M36 58H70M36 69H58"/></g><g transform="rotate(32 102 54)"><path d="M99.5 83L102 88L104.5 83Z" fill={INK}/><path d="M102 24V72" fill="none" stroke="#e9b800" strokeWidth={1.6}/></g></>},
 atmosphere:{base:<>
  <path d="M30 66V58A42 42 0 0 1 114 58V66H105V58A33 33 0 0 0 39 58V66Z" fill={BLUE}/>
  <rect x="20" y="56" width="24" height="36" rx="10" fill="#ddd1fc"/>
  <rect x="100" y="56" width="24" height="36" rx="10" fill="#f6d4ce"/>
 </>,top:<g fill="none" stroke={BLUE} strokeWidth={3.2}><path d="M32 66V82M112 66V82"/><path d="M60 66V78M72 58V86M84 64V80"/></g>},
 step:{base:<>
  <path d="M71 50C60 52 48 46 46 34C58 30 70 36 71 50Z" fill="#dbe6ad"/>
  <path d="M73 42C76 28 88 20 100 22C100 36 88 44 73 42Z" fill="#dbe6ad"/>
  <path d="M50 74H94L89 97Q88 100 85 100H59Q56 100 55 97Z" fill="#ddd1fc"/>
  <rect x="46" y="66" width="52" height="11" rx="4" fill="#f6d4ce"/>
  <rect x="14" y="86" width="24" height="14" rx="3" fill="#ffd51e"/>
  <rect x="106" y="76" width="24" height="24" rx="3" fill="#bedcff"/>
 </>,top:<><path d="M72 66V40" fill="none" stroke={LEAF} strokeWidth={3}/><path d="M70 49Q60 44 52 36M74 41Q84 33 95 26" fill="none" stroke={LEAF} strokeWidth={1.6}/></>},
 friends:{base:<>
  <path d="M28 20H86Q94 20 94 28V58Q94 66 86 66H50L36 78V66H28Q20 66 20 58V28Q20 20 28 20Z" fill="#bedcff"/>
  <path d="M64 46H116Q124 46 124 54V82Q124 90 116 90H110V102L96 90H64Q56 90 56 82V54Q56 46 64 46Z" fill="#f6d4ce"/>
 </>,top:<><path d="M32 34H74M32 45H58" fill="none" stroke={BLUE} strokeWidth={3}/><path d="M90 81C79 73 77 65 83 61C87 58 90 61 90 64C90 61 93 58 97 61C103 65 101 73 90 81Z" fill="#ffd51e" stroke={INK} strokeWidth={2}/></>},
 joy:{base:<>
  <g transform="rotate(-6 62 57)"><rect x="29" y="16" width="66" height="80" rx="6" fill="#fffdf7"/><rect x="37" y="24" width="50" height="46" rx="3" fill="#ddd1fc"/></g>
  <path d="M114 18C116 28 120 32 130 34C120 36 116 40 114 50C112 40 108 36 98 34C108 32 112 28 114 18Z" fill="#ffd51e"/>
 </>,top:<><g transform="rotate(-6 62 57)"><circle cx="62" cy="47" r="13" fill="#ffd51e" stroke={INK} strokeWidth={2}/>{face(62,45,'smile',.75)}<path d="M41 83H70" fill="none" stroke={BLUE} strokeWidth={3}/></g></>},
 guides:{base:<>
  <path d="M72 38C58 30 38 28 18 32V94C38 90 58 92 72 100C86 92 106 90 126 94V32C106 28 86 30 72 38Z" fill={BLUE}/>
  <path d="M72 34C60 26 42 24 24 27V86C42 84 60 86 72 94Z" fill="#fffdf7"/>
  <path d="M72 34C84 26 102 24 120 27V86C102 84 84 86 72 94Z" fill="#fffdf7"/>
 </>,top:<><g fill="none" stroke={BLUE} strokeWidth={2.4}><path d="M32 42Q46 39 62 44M32 54Q46 51 62 56M32 66Q44 63 54 67"/><path d="M82 56Q96 51 110 53M82 68Q96 63 110 65"/></g><path d="M96 26V48L101 44L106 48V26Z" fill="#ffd51e" stroke={INK} strokeWidth={2}/><path d="M72 34V94" fill="none" stroke={INK} strokeWidth={2}/></>},
};
export function MoodToolArt({id}:{id:MoodView}){
 const art=ART[id]||ART.guides;
 return <svg className={'mood-genz-art art-'+id} data-mood-art={id} viewBox="0 0 144 112" fill="none" aria-hidden="true" focusable="false">
  <ellipse cx="72" cy="103" rx="48" ry="5" fill="#202227" fillOpacity=".1"/>
  <g className="mg-rim">{art.base}</g>
  <g stroke={INK} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round">{art.base}</g>
  <g strokeLinejoin="round" strokeLinecap="round">{art.top}</g>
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
