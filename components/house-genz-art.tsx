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
  <path d="M28 30Q28 22 36 22H96Q104 22 104 30V86Q104 94 96 94H36Q28 94 28 86Z" fill={CREAM}/>
  <path d="M28 30Q28 22 36 22H96Q104 22 104 30V40H28Z" fill={PEACH}/>
  <rect x="44" y="14" width="7" height="16" rx="3.5" fill={BLUE}/><rect x="81" y="14" width="7" height="16" rx="3.5" fill={BLUE}/>
  <circle cx="106" cy="80" r="19" fill={LIME}/>
 </>,top:<>
  <g fill="#efe9dc" strokeWidth={1.2}>{[38,56,74].map(y=>[36,52,68].map(x=><rect key={x+'-'+y} x={x} y={y+10} width="12" height="10" rx="2"/>))}</g>
  <rect x="68" y="66" width="12" height="10" rx="2" fill={BLUE} strokeWidth={1.2}/>
  <path d="M71 71L73.5 73.5L77.5 68.5" fill="none" stroke="#ffffff" strokeWidth={2}/>
  <path d="M96 76A10 10 0 1 1 100 88" fill="none" stroke={STEM} strokeWidth={3}/>
  <path d="M92 70L96 78L101 71Z" fill={STEM} stroke={STEM} strokeWidth={1.4}/>
 </>},
 homebook:{base:<>
  <path d="M84 6V30L89 26L94 30V6Z" fill={YEL}/>
  <rect x="40" y="16" width="70" height="82" rx="6" fill={CREAM}/>
  <rect x="34" y="14" width="68" height="82" rx="6" fill={SKY}/>
 </>,top:<>
  <path d="M46 14V96" fill="none"/>
  <path d="M58 52L74 38L90 52Z" fill={PEACH}/>
  <rect x="62" y="52" width="24" height="20" fill={CREAM}/>
  <rect x="70" y="60" width="8" height="12" fill={YEL} strokeWidth={1.3}/>
  <rect x="58" y="80" width="32" height="7" rx="3" fill={CREAM} strokeWidth={1.3}/>
 </>},
 fix:{base:<>
  <rect x="38" y="10" width="4" height="16" fill="#cfd5e2"/>
  <rect x="34" y="22" width="12" height="24" rx="5" fill={YEL}/>
  <rect x="98" y="20" width="8" height="26" rx="3" fill={SKY}/>
  <path d="M93 18A9 9 0 1 0 111 18A9 9 0 1 0 93 18ZM98.5 7H105.5V16H98.5Z" fill={SKY} fillRule="evenodd"/>
  <path d="M56 42V34Q56 26 64 26H80Q88 26 88 34V42H82V34Q82 32 80 32H64Q62 32 62 34V42Z" fill={BLUE}/>
  <rect x="24" y="40" width="96" height="58" rx="7" fill={PEACH}/>
 </>,top:<>
  <path d="M24 56H120" fill="none"/>
  <rect x="64" y="50" width="16" height="13" rx="3" fill={YEL}/>
  <path d="M36 74H54M90 74H108" fill="none" stroke="#e5a89d" strokeWidth={3}/>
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

/* Isometric rooms: x runs along the right wall, y along the left wall, z up. */
const P=(x:number,y:number,z:number)=>(130+108*x-108*y).toFixed(1)+' '+(111+55*x+55*y-89*z).toFixed(1);
type V=[number,number,number];
const poly=(ps:V[])=>'M'+ps.map(p=>P(...p)).join('L')+'Z';
const Face=({ps,fill,...rest}:{ps:V[];fill:string;stroke?:string;strokeWidth?:number;fillOpacity?:number})=><path d={poly(ps)} fill={fill} {...rest}/>;
const Box=({x,y,z=0,w,d,h,c}:{x:number;y:number;z?:number;w:number;d:number;h:number;c:[string,string,string]})=><>
 <Face ps={[[x,y+d,z],[x+w,y+d,z],[x+w,y+d,z+h],[x,y+d,z+h]]} fill={c[1]}/>
 <Face ps={[[x+w,y,z],[x+w,y+d,z],[x+w,y+d,z+h],[x+w,y,z+h]]} fill={c[2]}/>
 <Face ps={[[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]]} fill={c[0]}/>
</>;
const C={blue:[ '#5b7cf0',BLUE,'#2a47b8'] as [string,string,string],lav:[LAV,'#c9bbf6','#b4a3ee'] as [string,string,string],peach:[PEACH,'#efbdb4','#e5a89d'] as [string,string,string],lime:[LIME,'#c9d88f','#b6c879'] as [string,string,string],cream:[CREAM,'#efe9dc','#e2dac8'] as [string,string,string],wood:[WOOD,'#d6a874','#c49260'] as [string,string,string],yel:[YEL,'#f0bf00','#dcae00'] as [string,string,string],sky:[SKY,'#a6caf3','#90b9ec'] as [string,string,string],dark:['#4a5687','#3a4572','#2f3a68'] as [string,string,string]};
const Rug=({x,y,w,d,fill}:{x:number;y:number;w:number;d:number;fill:string})=><Face ps={[[x,y,0],[x+w,y,0],[x+w,y+d,0],[x,y+d,0]]} fill={fill}/>;
const IsoPlant=({x,y}:{x:number;y:number})=>{const [px,py]=P(x+.04,y+.04,.11).split(' ').map(Number);return <><Box x={x} y={y} w={.08} d={.08} h={.11} c={C.peach}/><path d={`M${px} ${py}C${px-14} ${py-4} ${px-16} ${py-18} ${px-8} ${py-24}C${px-2} ${py-16} ${px-2} ${py-8} ${px} ${py}Z`} fill={LEAF}/><path d={`M${px} ${py}C${px+12} ${py-6} ${px+16} ${py-18} ${px+10} ${py-26}C${px+2} ${py-18} ${px} ${py-10} ${px} ${py}Z`} fill={LIME}/><path d={`M${px} ${py}C${px-4} ${py-12} ${px-2} ${py-24} ${px+2} ${py-32}C${px+6} ${py-22} ${px+4} ${py-10} ${px} ${py}Z`} fill={LEAF}/></>;};
const WallWindow=()=><><Face ps={[[0,.2,.42],[0,.62,.42],[0,.62,.86],[0,.2,.86]]} fill={SKY}/><path d={'M'+P(0,.41,.42)+'L'+P(0,.41,.86)+'M'+P(0,.2,.64)+'L'+P(0,.62,.64)} strokeWidth={2.2} stroke={CREAM}/><Face ps={[[0,.2,.42],[0,.62,.42],[0,.62,.86],[0,.2,.86]]} fill="none"/></>;
const WallPicture=({x=.55}:{x?:number})=><><Face ps={[[x,0,.5],[x+.26,0,.5],[x+.26,0,.82],[x,0,.82]]} fill={CREAM}/><Face ps={[[x+.04,0,.55],[x+.22,0,.55],[x+.22,0,.77],[x+.04,0,.77]]} fill={PEACH}/><path d={'M'+P(x+.04,0,.55)+'L'+P(x+.12,0,.7)+'L'+P(x+.16,0,.62)+'L'+P(x+.22,0,.72)+'L'+P(x+.22,0,.55)+'Z'} fill={LIME}/></>;

const ROOM:Record<HouseSpace,ReactNode>={
 bedroom:<><WallWindow/><WallPicture x={.42}/><Rug x={.2} y={.42} w={.62} d={.5} fill={PEACH}/>
  <Box x={.3} y={0} w={.46} d={.05} h={.34} c={C.blue}/><Box x={.3} y={.05} w={.46} d={.52} h={.1} c={C.blue}/>
  <Box x={.31} y={.05} z={.1} w={.44} d={.51} h={.06} c={C.cream}/>
  <Box x={.34} y={.08} z={.16} w={.17} d={.1} h={.04} c={C.cream}/><Box x={.55} y={.08} z={.16} w={.17} d={.1} h={.04} c={C.cream}/>
  <Box x={.31} y={.28} z={.16} w={.44} d={.29} h={.02} c={C.lav}/>
  <Box x={.82} y={.02} w={.14} d={.14} h={.16} c={C.wood}/><Box x={.86} y={.06} z={.16} w={.05} d={.05} h={.1} c={C.yel}/>
  <IsoPlant x={.06} y={.82}/></>,
 desk:<><WallWindow/><Box x={.2} y={0} z={.66} w={.32} d={.08} h={.03} c={C.wood}/><Box x={.23} y={.01} z={.69} w={.04} d={.06} h={.12} c={C.blue}/><Box x={.28} y={.01} z={.69} w={.04} d={.06} h={.09} c={C.peach}/><Box x={.33} y={.01} z={.69} w={.04} d={.06} h={.11} c={C.lime}/>
  <Rug x={.25} y={.3} w={.5} d={.5} fill={SKY}/>
  {[[.27,.03],[.77,.03],[.27,.24],[.77,.24]].map(([x,y])=><Box key={x+'-'+y} x={x} y={y} w={.03} d={.03} h={.32} c={C.dark}/>)}
  <Box x={.25} y={.02} z={.32} w={.56} d={.26} h={.03} c={C.wood}/>
  <Box x={.49} y={.07} z={.35} w={.04} d={.03} h={.09} c={C.dark}/><Box x={.38} y={.05} z={.43} w={.26} d={.02} h={.17} c={C.dark}/><Face ps={[[.395,.07,.455],[.625,.07,.455],[.625,.07,.585],[.395,.07,.585]]} fill={SKY}/>
  <Box x={.7} y={.15} z={.35} w={.05} d={.05} h={.06} c={C.yel}/>
  <Box x={.52} y={.45} w={.02} d={.02} h={.18} c={C.dark}/><Box x={.44} y={.37} z={.18} w={.18} d={.17} h={.04} c={C.peach}/><Box x={.44} y={.5} z={.22} w={.18} d={.04} h={.2} c={C.peach}/>
  <IsoPlant x={.06} y={.82}/></>,
 living:<><WallWindow/><Rug x={.3} y={.3} w={.5} d={.55} fill={PEACH}/>
  <Box x={.45} y={.01} w={.36} d={.1} h={.12} c={C.wood}/><Face ps={[[.48,0,.32],[.78,0,.32],[.78,0,.58],[.48,0,.58]]} fill="#3a4572"/>
  <Box x={.02} y={.25} w={.26} d={.52} h={.12} c={C.blue}/><Box x={.02} y={.25} z={.12} w={.07} d={.52} h={.17} c={C.blue}/>
  <Box x={.09} y={.3} z={.12} w={.17} d={.2} h={.04} c={C.lav}/><Box x={.09} y={.52} z={.12} w={.17} d={.2} h={.04} c={C.lav}/>
  <Box x={.02} y={.25} z={.12} w={.26} d={.05} h={.08} c={C.blue}/><Box x={.02} y={.72} z={.12} w={.26} d={.05} h={.08} c={C.blue}/>
  <Box x={.46} y={.42} w={.24} d={.24} h={.1} c={C.wood}/><Box x={.54} y={.5} z={.1} w={.06} d={.06} h={.05} c={C.yel}/>
  <IsoPlant x={.86} y={.12}/></>,
 porch:<><Face ps={[[.56,0,0],[.84,0,0],[.84,0,.74],[.56,0,.74]]} fill={PEACH}/><Face ps={[[.6,0,.08],[.8,0,.08],[.8,0,.36],[.6,0,.36]]} fill="#efbdb4"/><Face ps={[[.6,0,.42],[.8,0,.42],[.8,0,.68],[.6,0,.68]]} fill={SKY}/><Box x={.78} y={0} z={.36} w={.03} d={.03} h={.04} c={C.yel}/>
  <Rug x={.54} y={.06} w={.32} d={.2} fill={YEL}/>
  <Box x={.03} y={.25} w={.18} d={.5} h={.14} c={C.wood}/><Box x={.03} y={.25} z={.14} w={.04} d={.5} h={.16} c={C.wood}/><Box x={.07} y={.32} z={.14} w={.13} d={.16} h={.04} c={C.lime}/><Box x={.07} y={.52} z={.14} w={.13} d={.16} h={.04} c={C.peach}/>
  <Box x={.38} y={.42} w={.14} d={.14} h={.16} c={C.wood}/><Box x={.42} y={.46} z={.16} w={.06} d={.06} h={.08} c={C.yel}/>
  <IsoPlant x={.88} y={.08}/><IsoPlant x={.4} y={.06}/><IsoPlant x={.06} y={.84}/></>,
 balcony:<><Face ps={[[.52,0,0],[.82,0,0],[.82,0,.76],[.52,0,.76]]} fill={SKY}/><path d={'M'+P(.67,0,0)+'L'+P(.67,0,.76)} strokeWidth={1.6}/><Face ps={[[.52,0,0],[.82,0,0],[.82,0,.76],[.52,0,.76]]} fill="none"/>
  <Box x={.14} y={.28} w={.2} d={.2} h={.12} c={C.lav}/><Box x={.14} y={.28} z={.12} w={.05} d={.2} h={.18} c={C.lav}/>
  <Box x={.44} y={.36} w={.15} d={.15} h={.17} c={C.wood}/><Box x={.5} y={.42} z={.17} w={.04} d={.04} h={.05} c={C.yel}/>
  <IsoPlant x={.88} y={.08}/><IsoPlant x={.06} y={.76}/>
  <Face ps={[[0,1,0],[1,1,0],[1,1,.28],[0,1,.28]]} fill="#e8f2ff" fillOpacity={.4}/><Face ps={[[1,0,0],[1,1,0],[1,1,.28],[1,0,.28]]} fill="#e8f2ff" fillOpacity={.4}/>
  <Box x={0} y={.98} z={.28} w={1} d={.02} h={.025} c={C.wood}/><Box x={.98} y={0} z={.28} w={.02} d={1} h={.025} c={C.wood}/></>,
 kitchen:<><WallWindow/>
  <Box x={.14} y={0} z={.62} w={.3} d={.1} h={.2} c={C.lime}/><Box x={.58} y={0} z={.62} w={.3} d={.1} h={.2} c={C.lime}/>
  <Box x={.1} y={.02} w={.78} d={.22} h={.3} c={C.lime}/><Box x={.09} y={.01} z={.3} w={.8} d={.24} h={.03} c={C.cream}/>
  <path d={'M'+P(.36,.24,.05)+'L'+P(.36,.24,.26)+'M'+P(.62,.24,.05)+'L'+P(.62,.24,.26)} strokeWidth={1.6}/>
  <Face ps={[[.36,.06,.331],[.56,.06,.331],[.56,.2,.331],[.36,.2,.331]]} fill={SKY}/><Box x={.45} y={.03} z={.33} w={.02} d={.02} h={.1} c={C.dark}/>
  <Face ps={[[.66,.07,.331],[.74,.07,.331],[.74,.15,.331],[.66,.15,.331]]} fill="#3a4572"/><Face ps={[[.77,.07,.331],[.85,.07,.331],[.85,.15,.331],[.77,.15,.331]]} fill="#3a4572"/>
  <Rug x={.3} y={.45} w={.45} d={.3} fill={PEACH}/><IsoPlant x={.06} y={.82}/></>,
 bath:<><Face ps={[[.5,0,.48],[.78,0,.48],[.78,0,.84],[.5,0,.84]]} fill={CREAM}/><Face ps={[[.53,0,.51],[.75,0,.51],[.75,0,.81],[.53,0,.81]]} fill={SKY}/><path d={'M'+P(.58,0,.6)+'L'+P(.66,0,.74)+'M'+P(.62,0,.56)+'L'+P(.7,0,.7)} stroke="#ffffff" strokeWidth={2.4}/>
  <Box x={.5} y={.02} w={.28} d={.18} h={.26} c={C.lav}/><Box x={.49} y={.01} z={.26} w={.3} d={.2} h={.03} c={C.cream}/><Face ps={[[.56,.05,.291],[.72,.05,.291],[.72,.16,.291],[.56,.16,.291]]} fill={SKY}/><Box x={.63} y={.02} z={.29} w={.02} d={.02} h={.07} c={C.dark}/>
  <Face ps={[[0,.12,.38],[0,.26,.38],[0,.26,.66],[0,.12,.66]]} fill={PEACH}/><Box x={0} y={.1} z={.66} w={.03} d={.18} h={.02} c={C.wood}/>
  <Rug x={.42} y={.42} w={.3} d={.22} fill={PEACH}/>
  <Box x={.02} y={.38} w={.3} d={.56} h={.2} c={C.cream}/><Face ps={[[.06,.42,.201],[.28,.42,.201],[.28,.9,.201],[.06,.9,.201]]} fill={SKY}/>
  <IsoPlant x={.86} y={.1}/></>,
 entry:<><Box x={0} y={.26} z={.68} w={.03} d={.44} h={.04} c={C.wood}/><Face ps={[[0,.32,.36],[0,.44,.36],[0,.44,.68],[0,.32,.68]]} fill={SKY}/><Face ps={[[0,.52,.4],[0,.64,.4],[0,.64,.68],[0,.52,.68]]} fill={PEACH}/>
  <Face ps={[[.46,0,.42],[.7,0,.42],[.7,0,.84],[.46,0,.84]]} fill={CREAM}/><Face ps={[[.49,0,.45],[.67,0,.45],[.67,0,.81],[.49,0,.81]]} fill={SKY}/><path d={'M'+P(.53,0,.56)+'L'+P(.6,0,.7)+'M'+P(.56,0,.52)+'L'+P(.63,0,.66)} stroke="#ffffff" strokeWidth={2.4}/>
  <Box x={.36} y={.02} w={.44} d={.16} h={.26} c={C.peach}/><path d={'M'+P(.58,.18,.03)+'L'+P(.58,.18,.23)} strokeWidth={1.6}/><Box x={.44} y={.06} z={.26} w={.12} d={.08} h={.02} c={C.yel}/>
  <Rug x={.3} y={.5} w={.46} d={.28} fill={YEL}/>
  <Box x={.4} y={.24} w={.08} d={.12} h={.05} c={C.blue}/><Box x={.5} y={.24} w={.08} d={.12} h={.05} c={C.blue}/>
  <IsoPlant x={.06} y={.82}/></>,
};
export function HouseRoomArt({space}:{space:HouseSpace}){
 const outdoor=space==='porch'||space==='balcony';
 return <svg className="house-genz-room-art" data-house-room={space} viewBox="0 0 260 244" fill="none" aria-hidden="true" focusable="false">
  <ellipse cx="130" cy="230" rx="104" ry="9" fill="#202227" fillOpacity=".12"/>
  <g className="hg-rim"><Box x={0} y={0} z={-.08} w={1} d={1} h={.08} c={C.cream}/><Box x={-.05} y={-.05} w={1.05} d={.05} h={1} c={C.sky}/><Box x={-.05} y={0} w={.05} d={1} h={1} c={C.lav}/></g>
  <g stroke={INK} strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round">
   <Box x={0} y={0} z={-.08} w={1} d={1} h={.08} c={outdoor?['#ecdcc2','#dcc39f','#cfb38c']:['#f4ead9','#e6d6bb','#d9c6a6']}/>
   <Box x={-.05} y={-.05} w={1.05} d={.05} h={1} c={['#a6caf3',SKY,'#90b9ec']}/>
   <Box x={-.05} y={0} w={.05} d={1} h={1} c={outdoor?[LIME,'#c9d88f',LIME]:['#c9bbf6','#c9bbf6',LAV]}/>
   {outdoor&&<path d={'M'+P(.2,0,0)+'L'+P(.2,1,0)+'M'+P(.4,0,0)+'L'+P(.4,1,0)+'M'+P(.6,0,0)+'L'+P(.6,1,0)+'M'+P(.8,0,0)+'L'+P(.8,1,0)} stroke="#cfb38c" strokeWidth={1.4}/>}
   {ROOM[space]||ROOM.bedroom}
  </g>
 </svg>;
}

/* Decor objects for the moodboard. */
const pillowPath='M30 34Q72 26 114 34Q120 62 114 90Q72 98 30 90Q24 62 30 34Z';
const OBJECTS:Record<string,Art>={
 basket:{base:<>
  <path d="M44 50V40C44 14 100 14 100 40V50H92V40C92 24 52 24 52 40V50Z" fill={WOOD2} fillRule="evenodd"/>
  <path d="M32 52H112L104 94Q103 100 97 100H47Q41 100 40 94Z" fill={WOOD}/>
  <rect x="28" y="46" width="88" height="10" rx="4" fill={WOOD2}/>
 </>,top:<g fill="none" stroke="#b9854f" strokeWidth={1.6}><path d="M40 68H104M42 82H102M56 58V98M72 58V98M88 58V98"/></g>},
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
 cable:{base:<><rect x="0" y="0" width="0" height="0"/></>,top:<>
  <ellipse cx="62" cy="62" rx="32" ry="22" fill="none" stroke="#ffffff" strokeWidth={14}/>
  {[[32,22],[24,15],[16,9]].map(([rx,ry])=><g key={rx}><ellipse cx="62" cy="62" rx={rx} ry={ry} fill="none" stroke={INK} strokeWidth={9}/><ellipse cx="62" cy="62" rx={rx} ry={ry} fill="none" stroke={BLUE} strokeWidth={5}/></g>)}
  {tube('M93 66Q104 72 106 82','#345bdd',5)}
  <rect x="98" y="80" width="18" height="14" rx="3" fill={LAV} strokeWidth={2}/><path d="M116 84H122M116 90H122" strokeWidth={2.2}/>
  <rect x="56" y="34" width="12" height="56" rx="4" fill={YEL} strokeWidth={2}/>
 </>},
 hook:{base:<>
  <rect x="20" y="30" width="104" height="16" rx="5" fill={WOOD}/>
 </>,top:<>
  {tube('M36 46V58Q36 66 44 66Q50 66 50 60','#345bdd',4)}
  {tube('M66 46V58Q66 66 74 66Q80 66 80 60','#345bdd',4)}
  {tube('M96 46V58Q96 66 104 66Q110 66 110 60','#345bdd',4)}
  <path d="M94 84Q103 54 112 84" fill="none" stroke={INK} strokeWidth={2.4}/>
  <path d="M88 80H118L115 98Q114 100 112 100H94Q92 100 91 98Z" fill={LAV} strokeWidth={2}/>
  <g fill={WOOD2} strokeWidth={1.2}><circle cx="30" cy="38" r="2.4"/><circle cx="114" cy="38" r="2.4"/></g>
 </>},
 jar:{base:<>
  <rect x="48" y="16" width="48" height="12" rx="3" fill={WOOD}/>
  <path d="M46 28H98Q108 28 108 40V88Q108 100 96 100H48Q36 100 36 88V40Q36 28 46 28Z" fill="#e8f1fe"/>
 </>,top:<>
  <path d="M40 62H104V88Q104 96 96 96H48Q40 96 40 88Z" fill={YEL} strokeWidth={1.4}/>
  <rect x="54" y="44" width="36" height="14" rx="3" fill={CREAM} strokeWidth={1.3}/>
  <path d="M44 40V54" stroke="#ffffff" strokeWidth={3}/>
 </>},
 'key-tray':{base:<>
  <path d="M24 70Q24 58 40 58H104Q120 58 120 70V78Q120 92 104 92H40Q24 92 24 78Z" fill={LAV}/>
 </>,top:<>
  <rect x="32" y="62" width="80" height="18" rx="9" fill="#ece6ff" strokeWidth={1.4}/>
  <circle cx="54" cy="70" r="7" fill={YEL}/><circle cx="54" cy="70" r="2.4" fill="#ece6ff" strokeWidth={1.2}/>
  <path d="M61 68H86V72H82V75H78V72H61Z" fill={YEL}/>
  <circle cx="96" cy="70" r="5" fill="#cfd5e2"/>
 </>},
 lamp:{base:<>
  <rect x="68" y="56" width="8" height="34" rx="2" fill={WOOD2}/>
  <path d="M50 92Q50 86 58 86H86Q94 86 94 92V96Q94 100 90 100H54Q50 100 50 96Z" fill={WOOD}/>
  <path d="M52 22H92L106 60H38Z" fill={YEL}/>
 </>,top:<>
  <path d="M46 40H98" fill="none" stroke="#f0bf00" strokeWidth={3}/>
  <path d="M76 60V72" fill="none" strokeWidth={1.6}/><circle cx="76" cy="74" r="2.4" fill={WOOD2} strokeWidth={1.2}/>
 </>},
 organizer:{base:<>
  <rect x="22" y="28" width="100" height="68" rx="7" fill={LAV}/>
 </>,top:<>
  <g fill={CREAM} strokeWidth={1.4}><rect x="29" y="35" width="42" height="25" rx="3"/><rect x="75" y="35" width="40" height="25" rx="3"/><rect x="29" y="64" width="26" height="25" rx="3"/><rect x="59" y="64" width="56" height="25" rx="3"/></g>
  {tube('M36 43H64','#345bdd',3)}{tube('M36 52H60','#e5a89d',3)}
  <g fill={YEL} strokeWidth={1.2}><circle cx="86" cy="46" r="4"/><circle cx="98" cy="50" r="4"/><circle cx="106" cy="43" r="3.4"/></g>
  <rect x="64" y="70" width="44" height="7" rx="3.5" fill={SKY} strokeWidth={1.3}/><rect x="64" y="80" width="34" height="5" rx="2.5" fill={PEACH} strokeWidth={1.2}/>
 </>},
 'outdoor-cushion':{base:<>
  <rect x="20" y="46" width="104" height="44" rx="16" fill={LIME}/>
 </>,top:<>
  <path d="M30 58H114M30 78H114" fill="none" stroke="#c3d47f" strokeWidth={4}/>
  <g fill={CREAM} strokeWidth={1.3}><circle cx="46" cy="68" r="3"/><circle cx="72" cy="68" r="3"/><circle cx="98" cy="68" r="3"/></g>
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
  <path d="M38 46H106L98 94Q97 100 90 100H54Q47 100 46 94Z" fill={SKY}/>
  <rect x="34" y="38" width="76" height="12" rx="5" fill="#d6e8ff"/>
 </>,top:<>
  <ellipse cx="72" cy="44" rx="32" ry="3.4" fill="#9c7a5b" strokeWidth={1.3}/>
  <path d="M44 62H100" fill="none" stroke={BLUE} strokeWidth={3}/>
  <path d="M72 42C70 32 74 24 82 22C84 30 80 38 72 42Z" fill={LEAF}/><path d="M72 42C68 36 62 34 56 36C60 42 66 44 72 42Z" fill={LIME}/>
 </>},
 print:{base:<>
  <rect x="34" y="16" width="76" height="84" rx="3" fill={BLUE}/>
 </>,top:<>
  <path d="M56 16L72 4L88 16" fill="none" strokeWidth={1.6}/>
  <rect x="41" y="23" width="62" height="70" rx="1" fill={CREAM} strokeWidth={1.4}/>
  <path d="M50 84V64C50 50 70 50 70 64V84Z" fill={PEACH} strokeWidth={1.4}/>
  <circle cx="86" cy="42" r="9" fill={YEL} strokeWidth={1.4}/>
  <path d="M74 80Q82 72 90 80T98 80" fill="none" stroke="#9fb35a" strokeWidth={3}/>
 </>},
 throw:{base:<>
  <rect x="26" y="58" width="92" height="38" rx="12" fill={SKY}/>
  <rect x="26" y="42" width="92" height="26" rx="12" fill="#d6e8ff"/>
 </>,top:<>
  <g fill="none" stroke={BLUE} strokeWidth={3}><path d="M44 44V66M60 44V66M44 70V94M60 70V94"/></g>
  <g fill="none" strokeWidth={1.6}><path d="M118 50H124M118 56H124M118 62H124M118 74H124M118 80H124M118 86H124"/></g>
 </>},
 'towel-hook':{base:<>
  <path d="M44 36H100V92Q100 98 94 98H50Q44 98 44 92Z" fill={PEACH}/>
  <rect x="44" y="32" width="56" height="16" rx="3" fill="#fbe7e3"/>
 </>,top:<>
  {tube('M28 32H116','#345bdd',4)}
  <g fill={WOOD} strokeWidth={1.6}><circle cx="26" cy="32" r="5"/><circle cx="118" cy="32" r="5"/></g>
  <g fill="none" stroke={BLUE} strokeWidth={2.6}><path d="M44 78H100M44 84H100"/></g>
 </>},
 tray:{base:<>
  <path d="M18 72Q18 64 26 64H118Q126 64 126 72V80Q126 90 116 90H28Q18 90 18 80Z" fill={WOOD}/>
  <path d="M46 40H70V60Q70 68 62 68H54Q46 68 46 60Z" fill={CREAM}/>
  <path d="M86 46C86 38 98 38 98 46L102 62Q102 68 92 68Q82 68 82 62Z" fill={SKY}/>
 </>,top:<>
  <path d="M70 46Q78 46 78 53Q78 60 70 60" fill="none" strokeWidth={2}/>
  <path d="M26 70H118" fill="none" stroke={WOOD2} strokeWidth={2}/>
  <path d="M92 40C90 30 94 24 100 22" fill="none" stroke={STEM} strokeWidth={1.6}/><path d="M100 22C96 18 92 20 92 24C96 26 98 24 100 22Z" fill={LEAF}/>
 </>},
};
export function HouseDecorObjectArt({id}:{id:string}){
 const art=OBJECTS[id]||(id==='hook'?OBJECTS.hook:OBJECTS.box);
 return <Sticker cls="house-genz-object-art" data={{'data-house-object':id}} art={art}/>;
}
