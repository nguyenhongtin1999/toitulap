import type {ReactNode} from 'react';
import type {HouseSpace,HouseView} from '../lib/house-types';

export type HouseArtKind=Exclude<HouseView,'home'>;
const stickerText:Record<HouseArtKind|'home',string[]>={home:['NHÀ','CÓ GU'],decor:['GÓC','CÓ GU'],clean:['DỌN','NHẸ'],organize:['SẮP','GỌN'],essentials:['ĐỦ','DÙNG'],objects:['THỬ','MÀU'],chores:['TỪNG','CHÚT'],homebook:['SỔ','NHÀ'],fix:['BIẾT','DỪNG'],guides:['MẸO','NHỎ']};
export function HouseSticker({kind='home'}:{kind?:HouseArtKind|'home'}){
 const round=['clean','essentials','chores'].includes(kind);
 const path=round?'M28 19C40 6 60 7 73 17C94 4 123 16 122 35C145 51 134 76 117 81C119 106 88 112 72 99C47 112 22 99 23 80C2 69 3 42 25 35C18 27 21 21 28 19Z':'M21 17H123V29H134V83H123V97H21V83H10V29H21Z';
 return <span className={'house-genz-sticker sticker-'+kind} aria-hidden="true"><svg viewBox="0 0 144 112" fill="none" focusable="false"><path d={path} fill="var(--hg-sticker-fill)" stroke="#ffffff" strokeWidth="7" strokeLinejoin="round"/><path d={path} stroke="#202227" strokeOpacity=".35" strokeWidth="1.2" strokeLinejoin="round"/>{!round&&<path d="M32 29H112M32 84H112" stroke="var(--hg-sticker-ink)" strokeOpacity=".45" strokeDasharray="3 4"/>}</svg><span>{stickerText[kind].map(line=><strong key={line}>{line}</strong>)}</span></span>;
}

/* Decorative sticker illustrations. Base shapes also draw the white rim (.hg-rim); top holds details. */
const INK='#2a2f45',BLUE='#345bdd',LAV='#ddd1fc',PEACH='#f6d4ce',LIME='#dbe6ad',SKY='#bedcff',YEL='#ffd51e',CREAM='#fffdf7',LEAF='#a9d5a0',STEM='#3f7a5c',WOOD='#e7c49a',WOOD2='#d6a874';
type Art={base:ReactNode;top?:ReactNode};
const tube=(d:string,c:string,w=5)=><><path d={d} fill="none" stroke="#ffffff" strokeWidth={w+9}/><path d={d} fill="none" stroke={INK} strokeWidth={w+4}/><path d={d} fill="none" stroke={c} strokeWidth={w}/></>;
const Sticker=({cls,data,art}:{cls:string;data:Record<string,string>;art:Art})=><svg className={cls} {...data} viewBox="0 0 144 112" fill="none" aria-hidden="true" focusable="false">
 <ellipse cx="72" cy="103" rx="48" ry="5" fill="#202227" fillOpacity=".1"/>
 <g className="hg-rim">{art.base}</g>
 <g stroke={INK} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round">{art.base}</g>
 <g stroke={INK} strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round">{art.top}</g>
</svg>;
const check=(d:string)=><path d={d} fill="none" stroke={BLUE} strokeWidth={3}/>;

const ITEMS:Record<HouseArtKind,Art>={
 decor:{base:<>
  <rect x="32" y="14" width="64" height="62" rx="4" fill={PEACH}/>
  <path d="M110 60C100 54 98 42 104 34C112 40 113 50 110 60Z" fill={LEAF}/>
  <path d="M110 60C118 52 124 44 122 34C114 38 110 48 110 60Z" fill={LIME}/>
  <path d="M100 60H120L117 78H103Z" fill={LAV}/>
  <rect x="20" y="78" width="104" height="9" rx="3" fill={WOOD}/>
 </>,top:<>
  <rect x="40" y="22" width="48" height="46" rx="2" fill={SKY}/>
  <circle cx="76" cy="34" r="6" fill={YEL}/>
  <path d="M40 60C50 48 60 48 68 56C74 52 82 52 88 56V68H40Z" fill={LIME}/>
  <rect x="40" y="22" width="48" height="46" rx="2" fill="none"/>
 </>},
 clean:{base:<>
  <path d="M60 34Q57 42 61 47H66Q63 41 65 34Z" fill={BLUE}/>
  <rect x="57" y="32" width="15" height="18" rx="2" fill={CREAM}/>
  <path d="M46 58Q46 48 56 48H72Q82 48 82 58V92Q82 98 76 98H52Q46 98 46 92Z" fill={LIME}/>
  <path d="M86 24H96V32H86Z" fill={BLUE}/>
  <rect x="50" y="18" width="38" height="16" rx="6" fill={BLUE}/>
  <rect x="94" y="72" width="32" height="10" rx="4" fill={LEAF}/>
  <rect x="94" y="79" width="32" height="18" rx="4" fill={YEL}/>
 </>,top:<>
  <rect x="52" y="62" width="24" height="22" rx="4" fill={CREAM}/>{check('M58 73L63 78L71 68')}
  <g fill={SKY} strokeWidth={1.2}><circle cx="103" cy="28" r="2.6"/><circle cx="110" cy="21" r="2"/><circle cx="111" cy="34" r="2"/><circle cx="118" cy="27" r="2.4"/></g>
  <g fill="#e9b800" stroke="none"><circle cx="102" cy="88" r="1.6"/><circle cx="110" cy="91" r="1.6"/><circle cx="118" cy="87" r="1.6"/></g>
 </>},
 organize:{base:<>
  <rect x="24" y="64" width="96" height="32" rx="5" fill={LAV}/>
  <rect x="20" y="58" width="104" height="10" rx="4" fill="#ebe4ff"/>
  <rect x="36" y="28" width="72" height="30" rx="5" fill={PEACH}/>
  <rect x="32" y="22" width="80" height="10" rx="4" fill="#fbe7e3"/>
 </>,top:<>
  <rect x="60" y="38" width="24" height="12" rx="3" fill={CREAM}/><path d="M65 44H79" stroke={BLUE} strokeWidth={2.4}/>
  <rect x="58" y="74" width="28" height="13" rx="3" fill={CREAM}/><path d="M64 80.5H80" stroke={BLUE} strokeWidth={2.4}/>
 </>},
 essentials:{base:<>
  <rect x="44" y="12" width="12" height="40" rx="6" fill={WOOD} transform="rotate(-12 50 40)"/>
  <rect x="68" y="12" width="9" height="6" rx="2" fill={BLUE}/>
  <rect x="64" y="17" width="17" height="34" rx="5" fill={SKY}/>
  <path d="M92 50C84 42 84 28 92 20C100 28 100 42 92 50Z" fill={LEAF}/>
  <path d="M96 50C96 40 102 32 110 30C112 40 106 48 96 50Z" fill={LIME}/>
  <path d="M30 42H114L108 96Q107 100 102 100H42Q37 100 36 96Z" fill={YEL}/>
 </>,top:<>
  <path d="M30 42H114L113 52H31Z" fill="#f0bf00"/>
  <rect x="56" y="62" width="32" height="24" rx="5" fill={CREAM}/>{check('M64 74L69 79L80 68')}
 </>},
 objects:{base:<>
  <rect x="22" y="14" width="100" height="80" rx="8" fill={WOOD}/>
 </>,top:<>
  <rect x="30" y="22" width="84" height="64" rx="4" fill="#f6e6cf"/>
  <g transform="rotate(-6 54 48)"><rect x="36" y="30" width="36" height="34" rx="2" fill={CREAM}/><rect x="40" y="34" width="28" height="20" fill={SKY} strokeWidth={1.3}/><circle cx="61" cy="40" r="3.4" fill={YEL} strokeWidth={1.2}/><path d="M40 54L48 45L55 51L60 47L68 54Z" fill={LIME} strokeWidth={1.2}/></g>
  <g transform="rotate(5 96 46)"><rect x="82" y="28" width="28" height="42" rx="3" fill={CREAM}/><rect x="86" y="32" width="20" height="9" fill={PEACH} strokeWidth={1.2}/><rect x="86" y="43" width="20" height="9" fill={LAV} strokeWidth={1.2}/><rect x="86" y="54" width="20" height="9" fill={LIME} strokeWidth={1.2}/></g>
  <rect x="50" y="66" width="28" height="15" rx="2" fill={YEL} transform="rotate(4 64 73)"/>
  <g fill={BLUE} strokeWidth={1.2}><circle cx="54" cy="30" r="3"/><circle cx="96" cy="28" r="3"/><circle cx="64" cy="67" r="3"/></g>
 </>},
 chores:{base:<>
  <rect x="30" y="16" width="70" height="84" rx="8" fill={WOOD}/>
  <rect x="37" y="26" width="56" height="68" rx="3" fill={CREAM}/>
  <path d="M52 20Q52 12 60 12H70Q78 12 78 20V26H52Z" fill={BLUE}/>
  <circle cx="104" cy="82" r="17" fill={LIME}/>
 </>,top:<>
  <circle cx="65" cy="18" r="2.6" fill={CREAM} strokeWidth={1.3}/>
  <g strokeWidth={1.4}><rect x="43" y="36" width="10" height="10" rx="2" fill={BLUE}/><rect x="43" y="52" width="10" height="10" rx="2" fill={BLUE}/><rect x="43" y="68" width="10" height="10" rx="2" fill={CREAM}/></g>
  <path d="M45.5 41L47.5 43L51 38.5M45.5 57L47.5 59L51 54.5" fill="none" stroke="#ffffff" strokeWidth={1.8}/>
  <path d="M58 41H84M58 57H80M58 73H76" fill="none" stroke="#c9bbf6" strokeWidth={3}/>
  <circle cx="104" cy="82" r="11" fill={CREAM} strokeWidth={1.5}/>
  <path d="M104 75V82L109 85" fill="none" stroke={BLUE} strokeWidth={2.2}/>
 </>},
 homebook:{base:<>
  <rect x="42" y="18" width="66" height="80" rx="6" fill={CREAM}/>
  <rect x="100" y="24" width="14" height="14" rx="3" fill={PEACH}/>
  <rect x="100" y="42" width="14" height="14" rx="3" fill={YEL}/>
  <rect x="100" y="60" width="14" height="14" rx="3" fill={LIME}/>
  <rect x="34" y="14" width="70" height="82" rx="6" fill={LAV}/>
 </>,top:<>
  <g fill={CREAM} strokeWidth={1.5}>{[22,34,46,58,70,82].map(y=><rect key={y} x="28" y={y} width="12" height="5" rx="2.5"/>)}</g>
  <path d="M56 48L70 36L84 48Z" fill={PEACH}/><rect x="59" y="48" width="22" height="18" fill={CREAM}/><rect x="67" y="54" width="6" height="12" fill={YEL} strokeWidth={1.3}/>
  <path d="M52 78H88M52 86H78" fill="none" stroke="#b4a3ee" strokeWidth={3}/>
 </>},
 fix:{base:<>
  <g transform="rotate(-38 72 60)">
   <rect x="67" y="36" width="10" height="64" rx="5" fill={WOOD}/>
   <path d="M50 21C40 21 33 26 30 35L36.5 37C39 31 44 28.5 50 29Z" fill="#cfd5e2"/>
   <path d="M50 31C44 32 40 35 38.5 40.5L45 42C46 38 48 36.5 50 36.5Z" fill="#cfd5e2"/>
   <rect x="48" y="20" width="44" height="18" rx="5" fill="#cfd5e2"/>
   <rect x="88" y="18" width="9" height="22" rx="2.5" fill="#b8bfcd"/>
  </g>
  <g transform="rotate(38 72 60)">
   <rect x="70" y="18" width="4" height="38" fill="#cfd5e2"/>
   <path d="M70 18L72 11L74 18Z" fill="#cfd5e2"/>
   <rect x="67" y="54" width="10" height="8" rx="2" fill="#b8bfcd"/>
   <rect x="63" y="60" width="18" height="38" rx="7" fill={YEL}/>
  </g>
 </>,top:<>
  <g transform="rotate(38 72 60)" fill="none" stroke="#d9a400" strokeWidth={2}><path d="M68 68V90M72 68V90M76 68V90"/></g>
  <g transform="rotate(-38 72 60)"><path d="M72 80V92" fill="none" stroke={WOOD2} strokeWidth={2.4}/></g>
 </>},
 guides:{base:<>
  <path d="M72 38C58 30 38 28 18 32V94C38 90 58 92 72 100C86 92 106 90 126 94V32C106 28 86 30 72 38Z" fill={BLUE}/>
  <path d="M72 34C60 26 42 24 24 27V86C42 84 60 86 72 94Z" fill={CREAM}/>
  <path d="M72 34C84 26 102 24 120 27V86C102 84 84 86 72 94Z" fill={CREAM}/>
 </>,top:<>
  <g fill="none" stroke={BLUE} strokeWidth={2.4}><path d="M32 42Q46 39 62 44M32 54Q46 51 62 56M32 66Q44 63 54 67"/></g>
  <path d="M84 56L96 46L108 56Z" fill={PEACH}/><rect x="87" y="56" width="18" height="15" fill={LAV}/><rect x="93" y="62" width="6" height="9" fill={YEL} strokeWidth={1.2}/>
  <path d="M72 34V94" fill="none" strokeWidth={2}/>
 </>},
};
export function HouseItemArt({kind}:{kind:HouseArtKind}){
 return <Sticker cls={'house-genz-item-art art-'+kind} data={{'data-house-art':kind}} art={ITEMS[kind]||ITEMS.guides}/>;
}

/* Rooms: the original isometric room (walls, window, picture, plant, rug and colours kept),
   with furniture rebuilt on a true isometric grid. x runs along the right wall, y along the left wall, z up. */
const Plant=({x,y}:{x:number;y:number})=><g transform={'translate('+x+' '+y+')'} stroke="#202227" strokeOpacity=".32" strokeWidth="1.2"><ellipse cy="7" rx="14" ry="6" fill="#202227" fillOpacity=".1" stroke="none"/><path d="M-11-11H11L8 8H-8Z" fill="#f6d4ce"/><ellipse cy="-11" rx="11" ry="5" fill="#ddd1fc"/><path d="M0-11V-36" stroke="#346650" strokeWidth="2"/><path d="M0-21C-22-22-17-42-2-26M0-29C18-45 25-26 1-21M0-36C-8-54 9-59 2-38" fill="#dbe6ad" stroke="#346650"/></g>;
const P=(x:number,y:number,z:number)=>(130+108*x-108*y).toFixed(1)+' '+(111+55*x+55*y-89*z).toFixed(1);
type V=[number,number,number];
const poly=(ps:V[])=>'M'+ps.map(p=>P(...p)).join('L')+'Z';
const Face=({ps,fill,...rest}:{ps:V[];fill:string;stroke?:string;strokeWidth?:number;strokeOpacity?:number;fillOpacity?:number})=><path d={poly(ps)} fill={fill} {...rest}/>;
type Tone=[string,string,string];
const Box=({x,y,z=0,w,d,h,c}:{x:number;y:number;z?:number;w:number;d:number;h:number;c:Tone})=><>
 <Face ps={[[x,y+d,z],[x+w,y+d,z],[x+w,y+d,z+h],[x,y+d,z+h]]} fill={c[1]}/>
 <Face ps={[[x+w,y,z],[x+w,y+d,z],[x+w,y+d,z+h],[x+w,y,z+h]]} fill={c[2]}/>
 <Face ps={[[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]]} fill={c[0]}/>
</>;
const T={blue:['#4a6de8','#345bdd','#2b4cc4'] as Tone,yel:['#ffe066','#ffd51e','#efc400'] as Tone,peach:['#fae2dd','#f6d4ce','#ecc0b8'] as Tone,lav:['#e9e1fd','#ddd1fc','#cdbff6'] as Tone,lime:['#e7efc6','#dbe6ad','#cad993'] as Tone,sky:['#d6e8ff','#bedcff','#a7cdf6'] as Tone,cream:['#fffdf7','#f3eee2','#e8e0cf'] as Tone,gray:['#a4a9b5','#8a8f9c','#757a87'] as Tone,dark:['#3a3d46','#2a2c33','#202227'] as Tone};
const Legs=({x,y,w,d,h,s=.022}:{x:number;y:number;w:number;d:number;h:number;s?:number})=><>{[[x,y],[x+w-s,y],[x,y+d-s],[x+w-s,y+d-s]].map(([a,b])=><Box key={a+'-'+b} x={a} y={b} w={s} d={s} h={h} c={T.gray}/>)}</>;
const Rug=()=><path d="M65 177L130 143L197 177L130 211Z" fill="#f6d4ce" stroke="#ffffff" strokeWidth="3"/>;
const Win=()=><><path d="M40 78L85 55V96L40 120Z" fill="#fffdf7" stroke="#ffffff" strokeWidth="4"/><path d="M62 66V107M41 96L84 74" stroke="#202227" strokeOpacity=".3"/></>;
const Art=()=><><path d="M166 58L214 82V119L166 94Z" fill="#fffdf7" stroke="#ffffff" strokeWidth="4"/><circle cx="190" cy="86" r="10" fill="#345bdd" stroke="none"/><path d="M169 90L178 79L206 109" fill="#ffd51e" stroke="none"/></>;
const ROOM:Record<HouseSpace,ReactNode>={
 bedroom:<><Art/><Rug/>
  <Box x={.3} y={0} w={.46} d={.05} h={.3} c={T.lime}/>
  <Box x={.3} y={.05} w={.46} d={.52} h={.1} c={T.blue}/>
  <Box x={.31} y={.05} z={.1} w={.44} d={.51} h={.05} c={T.cream}/>
  <Box x={.34} y={.08} z={.15} w={.17} d={.1} h={.04} c={T.cream}/><Box x={.55} y={.08} z={.15} w={.17} d={.1} h={.04} c={T.peach}/>
  <Box x={.31} y={.27} z={.15} w={.44} d={.29} h={.02} c={T.lav}/><Box x={.31} y={.56} z={.05} w={.44} d={.012} h={.12} c={T.lav}/>
  <Box x={.8} y={.02} w={.14} d={.14} h={.17} c={T.yel}/><Box x={.84} y={.06} z={.17} w={.06} d={.06} h={.03} c={T.blue}/></>,
 desk:<><Art/><Rug/>
  <Legs x={.03} y={.32} w={.26} d={.4} h={.32}/>
  <Box x={.02} y={.3} z={.32} w={.28} d={.43} h={.03} c={T.peach}/>
  <Box x={.1} y={.42} z={.35} w={.13} d={.18} h={.012} c={T.cream}/><Box x={.085} y={.42} z={.35} w={.015} d={.18} h={.12} c={['#4a6de8','#345bdd','#202227']}/>
  <Box x={.17} y={.63} z={.35} w={.09} d={.06} h={.012} c={T.yel}/><Box x={.06} y={.33} z={.35} w={.04} d={.04} h={.05} c={T.cream}/>
  <Box x={.43} y={.5} w={.02} d={.02} h={.18} c={T.gray}/><Box x={.37} y={.44} z={.18} w={.14} d={.14} h={.03} c={T.lav}/><Box x={.49} y={.44} z={.21} w={.025} d={.14} h={.17} c={T.lav}/></>,
 living:<><Art/><Rug/>
  <Box x={.22} y={.02} w={.04} d={.26} h={.19} c={T.yel}/>
  <Box x={.26} y={.02} w={.5} d={.06} h={.27} c={T.blue}/>
  <Box x={.26} y={.08} w={.5} d={.2} h={.1} c={T.blue}/>
  <Box x={.28} y={.09} z={.1} w={.23} d={.17} h={.04} c={T.lav}/><Box x={.52} y={.09} z={.1} w={.23} d={.17} h={.04} c={T.lav}/>
  <Box x={.76} y={.02} w={.04} d={.26} h={.19} c={T.yel}/>
  <Legs x={.43} y={.47} w={.22} d={.2} h={.11}/><Box x={.42} y={.46} z={.11} w={.24} d={.22} h={.03} c={T.peach}/><Box x={.5} y={.53} z={.14} w={.05} d={.05} h={.07} c={T.yel}/></>,
 porch:<><Art/><Rug/>
  <Box x={.02} y={.3} w={.16} d={.4} h={.12} c={T.blue}/><Box x={.02} y={.3} z={.12} w={.16} d={.4} h={.04} c={T.lav}/><Box x={.02} y={.3} z={.16} w={.03} d={.4} h={.14} c={T.blue}/>
  <Box x={.44} y={.1} w={.14} d={.14} h={.17} c={T.yel}/><Box x={.48} y={.14} z={.17} w={.05} d={.05} h={.05} c={T.blue}/>
  <Box x={.52} y={.45} w={.2} d={.2} h={.1} c={T.yel}/><Box x={.52} y={.45} z={.1} w={.2} d={.2} h={.03} c={T.peach}/><Box x={.69} y={.45} z={.13} w={.03} d={.2} h={.14} c={T.yel}/></>,
 balcony:<><Art/><Rug/>
  <Box x={.21} y={.36} w={.02} d={.02} h={.14} c={T.gray}/><Box x={.33} y={.48} w={.02} d={.02} h={.14} c={T.gray}/><Box x={.21} y={.48} w={.02} d={.02} h={.14} c={T.gray}/>
  <Box x={.2} y={.35} z={.14} w={.16} d={.16} h={.03} c={T.lav}/><Box x={.2} y={.35} z={.17} w={.03} d={.16} h={.16} c={T.blue}/>
  <Box x={.5} y={.46} w={.025} d={.025} h={.2} c={T.gray}/><Box x={.44} y={.4} z={.2} w={.14} d={.14} h={.02} c={T.yel}/><Box x={.49} y={.45} z={.22} w={.04} d={.04} h={.05} c={T.peach}/>
  <Face ps={[[0,1,0],[1,1,0],[1,1,.26],[0,1,.26]]} fill="#bedcff" fillOpacity={.32}/><Face ps={[[1,0,0],[1,1,0],[1,1,.26],[1,0,.26]]} fill="#bedcff" fillOpacity={.32}/>
  <Box x={0} y={.985} z={.26} w={1} d={.015} h={.02} c={T.cream}/><Box x={.985} y={0} z={.26} w={.015} d={.985} h={.02} c={T.cream}/></>,
 kitchen:<><Art/><Rug/>
  <Box x={.14} y={.02} w={.7} d={.22} h={.3} c={T.lime}/>
  <path d={'M'+P(.37,.24,.03)+'L'+P(.37,.24,.27)+'M'+P(.6,.24,.03)+'L'+P(.6,.24,.27)} stroke="#202227" strokeOpacity=".3"/>
  <Box x={.13} y={.01} z={.3} w={.72} d={.24} h={.025} c={T.cream}/>
  <Face ps={[[.24,.06,.326],[.42,.06,.326],[.42,.19,.326],[.24,.19,.326]]} fill="#bedcff"/>
  <Box x={.32} y={.025} z={.325} w={.02} d={.02} h={.09} c={T.blue}/><Box x={.32} y={.025} z={.395} w={.02} d={.07} h={.02} c={T.blue}/>
  <Face ps={[[.56,.07,.326],[.64,.07,.326],[.64,.15,.326],[.56,.15,.326]]} fill="#3a3d46"/><Face ps={[[.69,.07,.326],[.77,.07,.326],[.77,.15,.326],[.69,.15,.326]]} fill="#3a3d46"/>
  <Box x={.69} y={.07} z={.326} w={.08} d={.08} h={.05} c={T.peach}/></>,
 entry:<><Art/><Rug/>
  <Box x={.3} y={.02} w={.4} d={.16} h={.26} c={T.peach}/>
  <path d={'M'+P(.3,.18,.13)+'L'+P(.7,.18,.13)} stroke="#202227" strokeOpacity=".3"/>
  <Box x={.29} y={.01} z={.26} w={.42} d={.18} h={.02} c={T.yel}/><Box x={.4} y={.06} z={.28} w={.12} d={.08} h={.015} c={T.blue}/>
  <Box x={.78} y={.04} w={.08} d={.08} h={.2} c={T.blue}/><Box x={.81} y={.07} z={.2} w={.015} d={.015} h={.12} c={T.yel}/>
  <Box x={.44} y={.5} w={.07} d={.13} h={.02} c={T.sky}/><Box x={.54} y={.5} w={.07} d={.13} h={.02} c={T.lav}/></>,
 bath:<><Face ps={[[.5,0,.44],[.74,0,.44],[.74,0,.84],[.5,0,.84]]} fill="#ddd1fc" stroke="#ffffff" strokeWidth={3}/><Face ps={[[.53,0,.48],[.71,0,.48],[.71,0,.8],[.53,0,.8]]} fill="#bedcff"/>
  <path d={'M'+P(.57,0,.6)+'L'+P(.62,0,.74)+'M'+P(.6,0,.55)+'L'+P(.66,0,.7)} stroke="#ffffff" strokeOpacity="1" strokeWidth="2.4"/>
  <Face ps={[[.36,.44,0],[.6,.44,0],[.6,.66,0],[.36,.66,0]]} fill="#f6d4ce" stroke="#ffffff" strokeWidth={3}/>
  <Box x={.5} y={.02} w={.24} d={.17} h={.26} c={T.lav}/>
  <path d={'M'+P(.62,.19,.03)+'L'+P(.62,.19,.23)} stroke="#202227" strokeOpacity=".3"/>
  <Box x={.49} y={.01} z={.26} w={.26} d={.19} h={.025} c={T.cream}/>
  <Face ps={[[.55,.05,.286],[.69,.05,.286],[.69,.15,.286],[.55,.15,.286]]} fill="#bedcff"/><Box x={.61} y={.02} z={.285} w={.02} d={.02} h={.07} c={T.blue}/>
  <Box x={.02} y={.3} w={.26} d={.5} h={.2} c={T.lav}/>
  <Face ps={[[.05,.33,.201],[.25,.33,.201],[.25,.77,.201],[.05,.77,.201]]} fill="#bedcff"/>
  <Box x={.13} y={.3} z={.2} w={.02} d={.02} h={.08} c={T.blue}/><Box x={.13} y={.3} z={.26} w={.02} d={.07} h={.02} c={T.blue}/></>,
};
export function HouseRoomArt({space}:{space:HouseSpace}){
 const outdoor=space==='porch'||space==='balcony';
 return <svg className="house-genz-room-art" data-house-room={space} viewBox="0 0 260 244" fill="none" aria-hidden="true" focusable="false">
  <ellipse cx="130" cy="224" rx="103" ry="11" fill="#202227" fillOpacity=".13"/>
  <g stroke="#ffffff" strokeWidth="7" strokeLinejoin="round"><path d="M22 77L130 22L238 77V166L130 224L22 166Z" fill="#fffdf7"/></g>
  <g stroke="#202227" strokeOpacity=".25" strokeWidth="1.2" strokeLinejoin="round">
   <path d="M22 77L130 22V111L22 166Z" fill={outdoor?'#dbe6ad':'#ddd1fc'}/><path d="M130 22L238 77V166L130 111Z" fill="#bedcff"/><path d="M22 166L130 111L238 166L130 224Z" fill="#fffdf7"/>
   <Win/>
   {ROOM[space]||ROOM.bedroom}
   <Plant x={44} y={163}/>{outdoor&&<Plant x={215} y={166}/>}
  </g>
 </svg>;
}

/* Decor objects for the moodboard. */
const pillowPath='M30 34Q72 26 114 34Q120 62 114 90Q72 98 30 90Q24 62 30 34Z';
const OBJECTS:Record<string,Art>={
 basket:{base:<>
  <path d="M48 36Q48 22 60 22H86Q98 22 98 36Z" fill={LAV}/>
  {tube('M36 46Q22 46 22 55Q22 62 34 62',WOOD2,4)}
  {tube('M108 46Q122 46 122 55Q122 62 110 62',WOOD2,4)}
  <path d="M36 42H108L103 94Q102 100 95 100H49Q42 100 41 94Z" fill={WOOD}/>
  <rect x="32" y="34" width="80" height="14" rx="7" fill={WOOD2}/>
 </>,top:<>
  <path d="M60 22V32M74 22V32" fill="none" stroke="#b4a3ee" strokeWidth={1.6}/>
  <g fill="none" stroke="#b9854f" strokeWidth={1.6}>{[38,46,54,62,70,78,86,94,102].map(x=><path key={x} d={`M${x} 38L${x+4} 44`}/>)}</g>
  <g fill="none" stroke="#c08f5c" strokeWidth={1.6}>{[58,72,86].map(y=>[46,54,62,70,78,86,94].map(x=><path key={x+'-'+y} d={`M${x} ${y+3}L${x+5} ${y-3}`}/>))}</g>
 </>},
 bookend:{base:<>
  <rect x="40" y="30" width="14" height="66" rx="2" fill={PEACH}/>
  <rect x="54" y="22" width="16" height="74" rx="2" fill={SKY}/>
  <rect x="70" y="34" width="12" height="62" rx="2" fill={YEL}/>
  <rect x="82" y="30" width="14" height="66" rx="2" fill={LAV} transform="rotate(12 89 96)"/>
  <path d="M22 96V52H32V88H40V96Z" fill={BLUE}/>
  <path d="M122 96V52H112V88H104V96Z" fill={BLUE}/>
 </>,top:<g fill="none" strokeWidth={1.4}><path d="M58 32H66M58 84H66M44 40H50M74 44H78"/></g>},
 box:{base:<>
  <rect x="30" y="42" width="84" height="56" rx="5" fill={PEACH}/>
  <rect x="26" y="34" width="92" height="14" rx="4" fill="#fbe7e3"/>
 </>,top:<><rect x="58" y="60" width="28" height="9" rx="4.5" fill="#d99b90"/><rect x="60" y="76" width="24" height="12" rx="2" fill={CREAM} strokeWidth={1.3}/></>},
 cable:{base:<>
  <rect x="40" y="56" width="88" height="30" rx="10" fill={CREAM}/>
 </>,top:<>
  {tube('M40 72Q24 72 24 58Q24 42 40 40Q52 38 54 30','#345bdd',4)}
  <rect x="48" y="16" width="14" height="14" rx="3" fill={LAV} strokeWidth={1.8}/><path d="M51 16V11M59 16V11" strokeWidth={2}/>
  <g strokeWidth={1.5}>{[62,84].map(x=><g key={x}><circle cx={x} cy="71" r="8" fill="#efe9dc"/><circle cx={x-3} cy="71" r="1.4" fill={INK}/><circle cx={x+3} cy="71" r="1.4" fill={INK}/></g>)}</g>
  <rect x="102" y="64" width="16" height="14" rx="3" fill={YEL} strokeWidth={1.6}/><path d="M106 71H114" stroke="#d9a400" strokeWidth={2}/>
 </>},
 hook:{base:<>
  <rect x="20" y="20" width="104" height="22" rx="8" fill={CREAM}/>
 </>,top:<>
  <g fill={WOOD} strokeWidth={1.4}><circle cx="40" cy="31" r="4"/><circle cx="72" cy="31" r="4"/><circle cx="104" cy="31" r="4"/></g>
  {tube('M40 35V48Q40 56 47 56Q52 56 52 50','#e9b800',3.5)}
  {tube('M72 35V48Q72 56 79 56Q84 56 84 50','#e9b800',3.5)}
  {tube('M104 35V48Q104 56 111 56Q116 56 116 50','#e9b800',3.5)}
  <circle cx="44" cy="62" r="6" fill="none" stroke={INK} strokeWidth={2.2}/>
  <g transform="rotate(-10 44 68)"><circle cx="41" cy="73" r="5" fill={YEL} strokeWidth={1.6}/><circle cx="41" cy="73" r="1.6" fill={CREAM} strokeWidth={1}/><path d="M39.5 77.5H42.5V94H39.5Z" fill={YEL} strokeWidth={1.4}/><path d="M42.5 86H46V88.5H42.5M42.5 90.5H45V93H42.5" fill={YEL} strokeWidth={1.2}/></g>
  <g transform="rotate(14 44 68)"><circle cx="47" cy="73" r="4.5" fill={SKY} strokeWidth={1.6}/><path d="M45.6 77H48.4V91H45.6Z" fill={SKY} strokeWidth={1.4}/><path d="M48.4 84H51.5V86.5H48.4" fill={SKY} strokeWidth={1.2}/></g>
  <path d="M65 74Q75 44 85 74" fill="none" strokeWidth={2.6}/>
  <path d="M58 72H92L89 97Q88 100 85 100H65Q62 100 61 97Z" fill={LAV}/><rect x="67" y="80" width="16" height="11" rx="2" fill="#ebe4ff" strokeWidth={1.3}/>
 </>},
 jar:{base:<>
  <rect x="46" y="14" width="52" height="14" rx="4" fill={WOOD}/>
  <path d="M44 28H100Q110 28 110 40V88Q110 100 98 100H46Q34 100 34 88V40Q34 28 44 28Z" fill="#eef5ff"/>
 </>,top:<>
  <path d="M38 58H106V88Q106 96 98 96H46Q38 96 38 88Z" fill="#ecd2a4" stroke="#d3a86b" strokeWidth={1.4}/>
  <g fill="#c98f4f" stroke="none">{[[48,68],[60,74],[74,66],[88,72],[98,64],[52,84],[68,86],[84,84],[96,88],[42,76]].map(([x,y])=><ellipse key={x+'-'+y} cx={x} cy={y} rx="3.4" ry="2.4"/>)}</g>
  <rect x="52" y="38" width="40" height="14" rx="3" fill={CREAM} strokeWidth={1.4}/>
  <path d="M42 40V84" stroke="#ffffff" strokeWidth={3}/><path d="M54 21H90" stroke={WOOD2} strokeWidth={1.6}/>
 </>},
 'key-tray':{base:<>
  <rect x="20" y="26" width="104" height="68" rx="14" fill="#d9a874"/>
 </>,top:<>
  <rect x="30" y="35" width="84" height="50" rx="8" fill="#e8c08f" strokeWidth={1.4}/>
  <rect x="25" y="31" width="94" height="58" rx="11" fill="none" stroke={CREAM} strokeWidth={1.6} strokeDasharray="3 3"/>
  <g fill="#cfd5e2" strokeWidth={1.2}><circle cx="30" cy="36" r="3"/><circle cx="114" cy="36" r="3"/><circle cx="30" cy="84" r="3"/><circle cx="114" cy="84" r="3"/></g>
  <circle cx="50" cy="60" r="8" fill="none" stroke={INK} strokeWidth={2.4}/>
  <path d="M60 50.5H84V53.5H60ZM78 53.5H80.5V57H78ZM82 53.5H84V56H82Z" fill={YEL} strokeWidth={1.3}/><circle cx="59" cy="52" r="5.5" fill={YEL} strokeWidth={1.5}/><circle cx="59" cy="52" r="1.8" fill="#e8c08f" strokeWidth={1}/>
  <path d="M60 66.5H82V69.5H60ZM76 69.5H78.5V73H76ZM80 69.5H82V72H80Z" fill={SKY} strokeWidth={1.3}/><circle cx="59" cy="68" r="5" fill={SKY} strokeWidth={1.5}/>
  <g strokeWidth={1.4}><circle cx="98" cy="52" r="6.5" fill="#cfd5e2"/><circle cx="102" cy="68" r="5.5" fill={YEL}/><circle cx="92" cy="74" r="4.5" fill="#cfd5e2"/></g>
 </>},
 lamp:{base:<>
  {tube('M48 90L40 56',"#cfd5e2",4)}{tube('M40 56L80 30',"#cfd5e2",4)}
  <rect x="24" y="88" width="48" height="12" rx="6" fill={BLUE}/>
  <path d="M78 22L91 17L114 46L90 57Z" fill={YEL}/>
 </>,top:<>
  <path d="M90 57Q104 58 114 46Q102 45 90 57Z" fill="#fff3b0" strokeWidth={1.4}/>
  <g fill={CREAM} strokeWidth={1.4}><circle cx="40" cy="56" r="4"/><circle cx="82" cy="28" r="4"/></g>
  <g fill="none" stroke="#f0bf00" strokeWidth={2.6}><path d="M100 66L104 76M110 62L118 70M92 68L92 78"/></g>
 </>},
 organizer:{base:<>
  <rect x="22" y="28" width="100" height="68" rx="7" fill={LAV}/>
 </>,top:<>
  <g fill={CREAM} strokeWidth={1.4}><rect x="29" y="35" width="42" height="25" rx="3"/><rect x="75" y="35" width="40" height="25" rx="3"/><rect x="29" y="64" width="26" height="25" rx="3"/><rect x="59" y="64" width="56" height="25" rx="3"/></g>
  {tube('M36 43H64','#345bdd',3)}{tube('M36 52H60','#e5a89d',3)}
  <g fill={YEL} strokeWidth={1.2}><circle cx="86" cy="46" r="4"/><circle cx="98" cy="50" r="4"/><circle cx="106" cy="43" r="3.4"/></g>
  <rect x="64" y="70" width="44" height="7" rx="3.5" fill={SKY} strokeWidth={1.3}/><rect x="64" y="80" width="34" height="5" rx="2.5" fill={PEACH} strokeWidth={1.2}/>
 </>},
 'outdoor-cushion':{base:<><path d={pillowPath} fill={LIME}/></>,top:<>
  <g fill={CREAM} stroke="none"><rect x="27.6" y="46" width="88.8" height="8"/><rect x="27" y="70" width="90" height="8"/></g>
  <path d={pillowPath} fill="none" strokeWidth={2}/>
  <circle cx="72" cy="62" r="3" fill={CREAM} strokeWidth={1.4}/>
 </>},
 pillow:{base:<><path d={pillowPath} fill={LAV}/></>,top:<>
  <path d="M36 40Q72 33 108 40Q113 62 108 84Q72 91 36 84Q31 62 36 40Z" fill="none" stroke="#b4a3ee" strokeWidth={1.6} strokeDasharray="4 4"/>
  <path d="M72 70C64 64 62 58 66 55C69 52 72 54 72 57C72 54 75 52 78 55C82 58 80 64 72 70Z" fill={PEACH} strokeWidth={1.6}/>
 </>},
 plant:{base:<>
  <path d="M72 66C54 62 44 46 48 30C62 34 70 48 72 66Z" fill={LEAF}/>
  <path d="M72 66C88 60 98 46 96 28C82 34 74 48 72 66Z" fill={LIME}/>
  <path d="M72 64C64 52 64 32 72 16C80 32 80 52 72 64Z" fill={LEAF}/>
  <path d="M48 72H96L90 98Q89 100 86 100H58Q55 100 54 98Z" fill={PEACH}/>
  <rect x="44" y="66" width="56" height="10" rx="4" fill="#fbe7e3"/>
 </>,top:<g fill="none" stroke={STEM} strokeWidth={1.6}><path d="M70 62Q60 48 52 36M74 62Q84 48 92 34M72 60V24"/></g>},
 pot:{base:<>
  <path d="M46 62C38 70 36 80 40 90C44 86 46 78 46 70Z" fill={LEAF}/>
  <path d="M98 62C106 72 106 84 100 94C96 88 96 78 98 70Z" fill={LIME}/>
  <path d="M46 60H98Q98 88 72 88Q46 88 46 60Z" fill={PEACH}/>
  <rect x="42" y="56" width="60" height="8" rx="4" fill="#fbe7e3"/>
  <path d="M64 56C60 46 64 36 72 32C78 40 76 50 70 56Z" fill={LEAF}/>
  <path d="M74 56C78 46 86 42 94 44C92 52 84 56 74 56Z" fill={LIME}/>
 </>,top:<>
  <circle cx="72" cy="10" r="4" fill="none" stroke={WOOD2} strokeWidth={2.4}/>
  <g fill="none" stroke={WOOD2} strokeWidth={2}><path d="M70 13L48 58M74 13L96 58M71 14L60 58M73 14L84 58"/></g>
  <g fill={WOOD} strokeWidth={1.2}><circle cx="62" cy="34" r="2.4"/><circle cx="82" cy="34" r="2.4"/><circle cx="66" cy="34" r="2"/><circle cx="78" cy="34" r="2"/></g>
  <path d="M52 72Q72 80 92 72" fill="none" stroke="#e5a89d" strokeWidth={2}/>
  <g fill="none" stroke={WOOD2} strokeWidth={1.8}><path d="M68 88V100M72 88V102M76 88V100"/></g>
  <g fill={LEAF} strokeWidth={1.2}><ellipse cx="38" cy="96" rx="3.4" ry="4.4"/><ellipse cx="104" cy="98" rx="3.4" ry="4.4"/></g>
 </>},
 print:{base:<>
  <rect x="32" y="14" width="80" height="86" rx="4" fill={WOOD}/>
 </>,top:<>
  <rect x="40" y="22" width="64" height="70" rx="2" fill={CREAM} strokeWidth={1.4}/>
  <path d="M48 80A24 24 0 0 1 96 80Z" fill={PEACH} strokeWidth={1.4}/>
  <path d="M56 80A16 16 0 0 1 88 80Z" fill={YEL} strokeWidth={1.4}/>
  <path d="M64 80A8 8 0 0 1 80 80Z" fill={SKY} strokeWidth={1.4}/>
  <path d="M46 80H98" fill="none" strokeWidth={1.4}/>
  <circle cx="88" cy="38" r="6" fill="#f7a98f" strokeWidth={1.4}/>
 </>},
 throw:{base:<>
  <rect x="44" y="22" width="54" height="5" rx="2" fill={WOOD2}/>
  <rect x="42" y="74" width="60" height="5" rx="2" fill={WOOD2}/>
  <path d="M43 6H50L40 102H33Z" fill={WOOD}/>
  <path d="M94 6H101L111 102H104Z" fill={WOOD}/>
  <path d="M42 50Q42 44 48 44H96Q102 44 102 50V88L98 94H46L42 88Z" fill={PEACH}/>
 </>,top:<>
  <rect x="38" y="44" width="68" height="7" rx="3.5" fill={WOOD2} strokeWidth={1.6}/>
  <path d="M42 64H102M42 70H102" fill="none" stroke="#e5a89d" strokeWidth={2.4}/>
  <path d="M72 52V92" fill="none" stroke="#efbdb4" strokeWidth={2}/>
  <path d="M48 94V100M54 94V100M60 94V100M66 94V100M72 94V100M78 94V100M84 94V100M90 94V100M96 94V100" fill="none" strokeWidth={1.4}/>
 </>},
 'towel-hook':{base:<>
  <rect x="50" y="35" width="56" height="62" rx="4" fill="#d6e8ff"/>
  <rect x="44" y="32" width="56" height="64" rx="4" fill={SKY}/>
 </>,top:<>
  <rect x="66" y="20" width="12" height="16" rx="3" fill={SKY} strokeWidth={1.8}/>
  <circle cx="72" cy="17" r="7.5" fill={WOOD} strokeWidth={1.8}/><circle cx="72" cy="17" r="3.2" fill={WOOD2} strokeWidth={1.2}/>
  <path d="M58 36V92" fill="none" stroke="#a7cdf6" strokeWidth={1.6}/>
  <g fill="none" stroke={BLUE} strokeWidth={2.6}><path d="M44 78H100M44 84H100"/></g>
  <path d="M48 96V101M54 96V101M60 96V101M66 96V101M72 96V101M78 96V101M84 96V101M90 96V101M96 96V101" fill="none" strokeWidth={1.4}/>
 </>},
 tray:{base:<>
  <path d="M20 72Q20 64 30 64H114Q124 64 124 72V80Q124 90 112 90H32Q20 90 20 80Z" fill={WOOD}/>
  <path d="M38 44H60V64Q60 72 52 72H46Q38 72 38 64Z" fill={CREAM}/>
  <rect x="68" y="50" width="16" height="22" rx="3" fill="#fbe7e3"/>
  <path d="M76 36C72 42 73 47 76 47C79 47 80 42 76 36Z" fill={YEL}/>
  <path d="M98 34H106V42C116 50 114 72 102 72C90 72 88 50 98 42Z" fill={SKY}/>
 </>,top:<>
  <path d="M60 50Q68 50 68 57Q68 64 60 64" fill="none" strokeWidth={2}/>
  <path d="M76 47V50" fill="none" strokeWidth={1.6}/>
  <path d="M102 34C100 24 104 16 110 14" fill="none" stroke={STEM} strokeWidth={1.6}/><path d="M110 14C114 12 118 14 118 18C114 20 111 18 110 14Z" fill={LEAF} strokeWidth={1.2}/>
  <path d="M22 78H122" fill="none" stroke={WOOD2} strokeWidth={1.6}/>
  <g fill={WOOD2} strokeWidth={1.2}><ellipse cx="30" cy="83" rx="5" ry="2.4"/><ellipse cx="114" cy="83" rx="5" ry="2.4"/></g>
 </>},
};
export function HouseDecorObjectArt({id}:{id:string}){
 const art=OBJECTS[id]||(id==='hook'?OBJECTS.hook:OBJECTS.box);
 return <Sticker cls="house-genz-object-art" data={{'data-house-object':id}} art={art}/>;
}
