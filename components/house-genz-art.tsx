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
  <path d="M26 52Q60 4 94 52H87Q60 16 33 52Z" fill="#cfd5e2"/>
  <g transform="rotate(-16 114 100)">
   <rect x="110" y="8" width="7" height="62" rx="3.5" fill={WOOD}/>
   <rect x="103" y="68" width="21" height="8" rx="2" fill={BLUE}/>
   <path d="M101 76H126L133 100H94Z" fill={YEL}/>
  </g>
  <circle cx="40" cy="45" r="7" fill={CREAM}/><circle cx="55" cy="41" r="9" fill={CREAM}/><circle cx="71" cy="43" r="7" fill={CREAM}/><circle cx="84" cy="46" r="6" fill={CREAM}/>
  <rect x="22" y="46" width="76" height="10" rx="4" fill="#d6e8ff"/>
  <path d="M26 56H94L88 96Q87 100 83 100H37Q33 100 32 96Z" fill={SKY}/>
 </>,top:<>
  <g transform="rotate(-16 114 100)" fill="none" stroke="#d9a400" strokeWidth={1.8}><path d="M106 80L102 97M113.5 80V97M121 80L125 97"/></g>
  <path d="M31 74H89" fill="none" stroke="#90b9ec" strokeWidth={3}/>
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
  <g transform="translate(98 52) rotate(38)">
   <rect x="-5" y="-28" width="10" height="56" rx="5" fill="#cfd5e2"/>
   <path d="M-13 -34A13 13 0 1 0 13 -34A13 13 0 1 0 -13 -34ZM-4.5 -50H4.5V-37H-4.5Z" fill="#cfd5e2" fillRule="evenodd"/>
   <path d="M-9 34A9 9 0 1 0 9 34A9 9 0 1 0 -9 34ZM-4 34A4 4 0 1 0 4 34A4 4 0 1 0 -4 34Z" fill="#cfd5e2" fillRule="evenodd"/>
  </g>
  <path d="M56 20L88 30V55Q88 82 56 98Q24 82 24 55V30Z" fill={SKY}/>
 </>,top:<>
  <path d="M56 28L80 36V55Q80 76 56 89" fill="none" stroke="#ffffff" strokeWidth={2.2}/>
  <path d="M42 58L52 68L70 48" fill="none" stroke={BLUE} strokeWidth={4}/>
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

/* Rooms: front-view vignettes on a rounded wall, in the same sticker style as the item art. */
const FLOOR='M18 170H242V180Q242 208 214 208H46Q18 208 18 180Z';
const Win=({x,y,w,h}:{x:number;y:number;w:number;h:number})=><>
 <rect x={x} y={y} width={w} height={h} rx="6" fill={CREAM}/><rect x={x+6} y={y+6} width={w-12} height={h-12} rx="3" fill={SKY}/>
 <path d={`M${x+w/2} ${y+6}V${y+h-6}M${x+6} ${y+h/2}H${x+w-6}`} stroke={CREAM} strokeWidth={4}/><rect x={x+6} y={y+6} width={w-12} height={h-12} rx="3" fill="none"/>
</>;
const Pic=({x,y,w,h}:{x:number;y:number;w:number;h:number})=><>
 <rect x={x} y={y} width={w} height={h} rx="3" fill={CREAM}/><rect x={x+5} y={y+5} width={w-10} height={h-10} fill={SKY}/>
 <circle cx={x+w-13} cy={y+13} r={Math.min(w,h)/9} fill={YEL} strokeWidth={1.6}/>
 <path d={`M${x+5} ${y+h-5}L${x+w*.38} ${y+h*.5}L${x+w*.6} ${y+h*.7}L${x+w*.72} ${y+h*.58}L${x+w-5} ${y+h-5}Z`} fill={LIME} strokeWidth={1.6}/>
</>;
const Plant2=({x,y,s=1}:{x:number;y:number;s?:number})=><g transform={`translate(${x} ${y}) scale(${s})`}>
 <path d="M0 0C-16 -4 -22 -20 -16 -34C-6 -28 -2 -14 0 0Z" fill={LEAF}/>
 <path d="M0 0C14 -6 22 -20 18 -36C6 -30 0 -16 0 0Z" fill={LIME}/>
 <path d="M0 -2C-6 -16 -4 -34 2 -46C8 -32 6 -16 0 -2Z" fill={LEAF}/>
 <path d="M-14 2H14L11 22Q10 26 6 26H-6Q-10 26 -11 22Z" fill={PEACH}/>
 <rect x="-16" y="-3" width="32" height="8" rx="3" fill="#fbe7e3"/>
</g>;
const Planks=()=><path d="M20 184H240M26 196H234" stroke="#d6c09a" strokeWidth={1.6}/>;
const WALL:Record<HouseSpace,string>={bedroom:LAV,desk:SKY,living:'#fbe3de',kitchen:LIME,bath:'#dcebff',entry:'#fff1c2',porch:'#dcebff',balcony:'#dcebff'};
const ROOM:Record<HouseSpace,ReactNode>={
 bedroom:<><Pic x={116} y={42} w={52} h={40}/><ellipse cx="136" cy="192" rx="76" ry="9" fill={PEACH}/>
  <Plant2 x={40} y={144}/>
  <rect x="74" y="98" width="124" height="62" rx="16" fill={BLUE}/>
  <rect x="88" y="116" width="42" height="20" rx="9" fill={CREAM}/><rect x="142" y="116" width="42" height="20" rx="9" fill={CREAM}/>
  <rect x="62" y="132" width="148" height="20" rx="8" fill={CREAM}/>
  <path d="M62 142H210V160Q210 168 202 168H70Q62 168 62 160Z" fill={LAV}/>
  <rect x="62" y="138" width="148" height="10" rx="5" fill="#ebe4ff"/>
  <rect x="68" y="166" width="8" height="8" rx="2" fill={BLUE}/><rect x="196" y="166" width="8" height="8" rx="2" fill={BLUE}/>
  <rect x="214" y="132" width="22" height="38" rx="4" fill={WOOD}/><path d="M214 150H236"/><circle cx="225" cy="142" r="1.8" fill={WOOD2} strokeWidth={1.2}/>
  <rect x="223" y="122" width="4" height="10" fill={WOOD2}/><path d="M215 106H235L239 122H211Z" fill={YEL}/></>,
 desk:<><Win x={32} y={40} w={64} h={66}/>
  <rect x="160" y="38" width="9" height="22" rx="1.5" fill={BLUE}/><rect x="170" y="42" width="9" height="18" rx="1.5" fill={PEACH}/><rect x="180" y="36" width="9" height="24" rx="1.5" fill={YEL}/>
  <rect x="150" y="60" width="76" height="7" rx="2" fill={WOOD}/><Plant2 x={210} y={46} s={.5}/>
  <ellipse cx="120" cy="192" rx="80" ry="9" fill="#d6e8ff"/>
  <rect x="92" y="128" width="8" height="42" fill={WOOD2}/><rect x="214" y="128" width="8" height="42" fill={WOOD2}/>
  <rect x="170" y="128" width="40" height="28" rx="3" fill={WOOD}/><path d="M170 142H210"/><circle cx="190" cy="135" r="1.8" fill={WOOD2} strokeWidth={1.2}/><circle cx="190" cy="149" r="1.8" fill={WOOD2} strokeWidth={1.2}/>
  <rect x="84" y="118" width="146" height="10" rx="3" fill={WOOD}/>
  <rect x="145" y="110" width="8" height="8" fill="#3a4572"/><rect x="118" y="72" width="62" height="40" rx="5" fill="#3a4572"/><rect x="123" y="77" width="52" height="30" rx="2" fill={SKY}/>
  <path d="M204 106Q212 106 212 111Q212 116 204 116" fill="none"/><rect x="194" y="104" width="12" height="14" rx="3" fill={YEL}/>
  <rect x="40" y="110" width="48" height="40" rx="12" fill={PEACH}/><rect x="34" y="146" width="60" height="10" rx="5" fill="#efbdb4"/>
  <rect x="60" y="156" width="8" height="10" fill="#3a4572"/><rect x="46" y="165" width="36" height="5" rx="2.5" fill="#3a4572"/></>,
 living:<><Pic x={70} y={40} w={46} h={36}/><Pic x={126} y={48} w={34} h={28}/>
  <ellipse cx="120" cy="198" rx="88" ry="7" fill="#ddd1fc"/>
  <rect x="219" y="74" width="5" height="94" fill="#3a4572"/><rect x="209" y="166" width="25" height="5" rx="2.5" fill="#3a4572"/><path d="M208 52H234L240 78H202Z" fill={YEL}/>
  <rect x="48" y="104" width="142" height="44" rx="16" fill={BLUE}/>
  <rect x="66" y="114" width="50" height="30" rx="10" fill={LAV}/><rect x="122" y="114" width="50" height="30" rx="10" fill="#ffe7a3"/>
  <rect x="54" y="140" width="130" height="24" rx="8" fill="#5b7cf0"/>
  <rect x="34" y="122" width="28" height="48" rx="12" fill={BLUE}/><rect x="176" y="122" width="28" height="48" rx="12" fill={BLUE}/>
  <rect x="96" y="160" width="20" height="16" rx="2" fill={PEACH}/>
  <rect x="88" y="184" width="6" height="12" fill={WOOD2}/><rect x="146" y="184" width="6" height="12" fill={WOOD2}/><rect x="80" y="176" width="80" height="9" rx="3" fill={WOOD}/>
  <rect x="104" y="168" width="22" height="8" rx="2" fill={SKY}/><rect x="132" y="166" width="10" height="10" rx="2" fill={YEL}/></>,
 kitchen:<><path d="M26 88H234M26 102H234" stroke="#c3d47f" strokeWidth={1.6}/>
  <rect x="30" y="34" width="96" height="40" rx="5" fill={CREAM}/><path d="M78 34V74"/><circle cx="72" cy="60" r="2" fill={WOOD2} strokeWidth={1.2}/><circle cx="84" cy="60" r="2" fill={WOOD2} strokeWidth={1.2}/>
  <path d="M170 28H206V40L222 58H154L170 40Z" fill="#cfd5e2"/>
  <path d="M182 82Q178 76 184 70M194 82Q190 76 196 70" fill="none" stroke="#ffffff" strokeWidth={3}/>
  {tube('M90 112V96Q90 90 96 90H102V96','#cfd5e2',4)}
  <rect x="38" y="84" width="28" height="28" rx="7" fill={WOOD}/><circle cx="52" cy="92" r="2.4" fill={LIME} strokeWidth={1.2}/>
  <rect x="116" y="92" width="18" height="20" rx="3" fill={CREAM}/><rect x="114" y="86" width="22" height="7" rx="2" fill={WOOD}/>
  <path d="M164 94H208Q206 86 186 86Q166 86 164 94Z" fill="#fbe7e3"/><circle cx="186" cy="84" r="3" fill={WOOD2} strokeWidth={1.2}/><rect x="166" y="94" width="40" height="18" rx="5" fill={PEACH}/>
  <rect x="24" y="112" width="212" height="10" rx="3" fill={WOOD}/>
  <rect x="28" y="122" width="204" height="48" rx="3" fill={SKY}/><path d="M80 126V166M130 126V166M182 126V166"/>
  <g fill={CREAM} strokeWidth={1.3}><rect x="70" y="138" width="6" height="12" rx="3"/><rect x="84" y="138" width="6" height="12" rx="3"/><rect x="172" y="138" width="6" height="12" rx="3"/><rect x="186" y="138" width="6" height="12" rx="3"/></g></>,
 bath:<><path d="M26 74H234M26 104H234" stroke="#bcd5f5" strokeWidth={1.6}/>
  <rect x="48" y="44" width="62" height="5" rx="2.5" fill={WOOD}/><path d="M58 49H98V90Q98 96 92 96H64Q58 96 58 90Z" fill={PEACH}/><path d="M58 82H98M58 87H98" stroke="#e5a89d" strokeWidth={2.4}/>
  <ellipse cx="210" cy="62" rx="20" ry="26" fill={CREAM}/><ellipse cx="210" cy="62" rx="14" ry="20" fill={SKY}/><path d="M203 56L211 46M205 66L215 52" stroke="#ffffff" strokeWidth={2.4}/>
  {tube('M36 118V104Q36 98 44 98H52','#cfd5e2',4)}
  <g fill="#ffffff" strokeWidth={1.6}><circle cx="64" cy="112" r="9"/><circle cx="82" cy="108" r="11"/><circle cx="100" cy="112" r="8"/><circle cx="142" cy="112" r="9"/></g>
  <rect x="24" y="116" width="150" height="12" rx="6" fill={CREAM}/><path d="M30 128H168V148Q168 168 146 168H52Q30 168 30 148Z" fill={CREAM}/>
  <rect x="46" y="166" width="10" height="7" rx="3" fill={WOOD2}/><rect x="142" y="166" width="10" height="7" rx="3" fill={WOOD2}/>
  {tube('M210 108V98H218','#cfd5e2',3)}
  <rect x="188" y="118" width="44" height="52" rx="4" fill={LAV}/><path d="M210 122V166"/><circle cx="205" cy="140" r="1.8" fill={CREAM} strokeWidth={1.2}/><circle cx="215" cy="140" r="1.8" fill={CREAM} strokeWidth={1.2}/>
  <rect x="184" y="108" width="52" height="10" rx="4" fill={CREAM}/>
  <rect x="64" y="184" width="76" height="9" rx="4.5" fill={PEACH}/></>,
 entry:<><rect x="132" y="44" width="76" height="126" rx="6" fill={WOOD}/><rect x="142" y="56" width="56" height="40" rx="3" fill="none" stroke={WOOD2} strokeWidth={2.4}/><rect x="142" y="106" width="56" height="52" rx="3" fill="none" stroke={WOOD2} strokeWidth={2.4}/><circle cx="198" cy="112" r="3.6" fill={YEL} strokeWidth={1.4}/>
  <rect x="30" y="48" width="90" height="10" rx="4" fill={WOOD2}/>
  <path d="M38 64H60L66 116H32Z" fill={SKY}/><path d="M42 64L49 76L56 64" fill="none"/>
  <rect x="70" y="64" width="8" height="40" rx="3" fill={LIME}/><rect x="80" y="64" width="8" height="32" rx="3" fill="#c9d88f"/>
  <path d="M96 84Q104 58 112 84" fill="none" strokeWidth={2.6}/><rect x="92" y="80" width="26" height="30" rx="4" fill={PEACH}/>
  <g fill={BLUE} strokeWidth={1.6}><circle cx="49" cy="62" r="4"/><circle cx="79" cy="62" r="4"/><circle cx="104" cy="62" r="4"/></g>
  <rect x="38" y="142" width="7" height="28" fill={WOOD2}/><rect x="104" y="142" width="7" height="28" fill={WOOD2}/>
  <rect x="42" y="124" width="40" height="10" rx="5" fill={LAV}/><rect x="30" y="132" width="90" height="10" rx="4" fill={WOOD}/>
  <path d="M50 170Q50 160 58 160H64Q68 166 76 166Q80 166 80 170Z" fill={BLUE}/><path d="M80 170Q80 160 88 160H94Q98 166 106 166Q110 166 110 170Z" fill={BLUE}/>
  <rect x="128" y="178" width="84" height="10" rx="5" fill={YEL}/><Plant2 x={225} y={146} s={.8}/></>,
 porch:<><path d="M18 76L130 28L242 76Z" fill={PEACH}/><rect x="18" y="74" width="224" height="10" fill="#efbdb4"/>
  <rect x="30" y="84" width="200" height="86" fill={CREAM}/>
  <Win x={44} y={98} w={48} h={36}/><Win x={168} y={98} w={48} h={36}/>
  <rect x="110" y="100" width="40" height="70" rx="4" fill={BLUE}/><rect x="118" y="108" width="24" height="16" rx="2" fill={SKY}/><circle cx="142" cy="138" r="3" fill={YEL} strokeWidth={1.3}/>
  <path d="M100 84V92"/><rect x="94" y="92" width="12" height="16" rx="3" fill={YEL}/>
  <Planks/>
  <rect x="46" y="154" width="6" height="16" fill={WOOD2}/><rect x="90" y="154" width="6" height="16" fill={WOOD2}/>
  <rect x="48" y="138" width="46" height="9" rx="4" fill={LIME}/><rect x="40" y="146" width="62" height="8" rx="3" fill={WOOD}/>
  <rect x="100" y="170" width="60" height="9" rx="2" fill={WOOD}/><Plant2 x={196} y={146}/></>,
 balcony:<><circle cx="196" cy="52" r="16" fill="#ffe7a3"/><path d="M48 62Q48 50 60 52Q64 42 76 46Q86 44 86 56Q94 58 90 66H52Q44 66 48 62Z" fill={CREAM}/>
  <path d="M18 160V112H46V96H70V122H90V84H118V116H138V100H168V128H198V106H224V122H242V160Z" fill="#d6ccfa"/>
  <rect x="18" y="118" width="224" height="8" rx="3" fill={CREAM}/>{[30,50,70,90,110,130,150,170,190,210,230].map(x=><rect key={x} x={x-2.5} y={126} width="5" height="44" fill={CREAM}/>)}
  <Planks/>
  <rect x="48" y="155" width="5" height="22" fill="#3a4572"/><rect x="85" y="155" width="5" height="22" fill="#3a4572"/>
  <rect x="48" y="114" width="42" height="36" rx="12" fill={LAV}/><rect x="42" y="146" width="54" height="9" rx="4" fill="#c9bbf6"/>
  <rect x="137" y="149" width="8" height="24" fill={WOOD2}/><rect x="126" y="172" width="30" height="5" rx="2.5" fill={WOOD2}/><rect x="112" y="142" width="58" height="7" rx="3" fill={WOOD}/>
  <rect x="124" y="130" width="12" height="12" rx="3" fill={YEL}/><path d="M152 120H158V126C164 130 163 142 155 142C147 142 146 130 152 126Z" fill={SKY}/>
  <Plant2 x={214} y={146}/></>,
};
export function HouseRoomArt({space}:{space:HouseSpace}){
 const outdoor=space==='porch'||space==='balcony';
 return <svg className="house-genz-room-art" data-house-room={space} viewBox="0 0 260 244" fill="none" aria-hidden="true" focusable="false">
  <ellipse cx="130" cy="224" rx="100" ry="8" fill="#202227" fillOpacity=".12"/>
  <g className="hg-rim"><rect x="18" y="20" width="224" height="188" rx="28" fill={CREAM}/></g>
  <g stroke={INK} strokeWidth={2.4} strokeLinejoin="round" strokeLinecap="round">
   <rect x="18" y="20" width="224" height="188" rx="28" fill={WALL[space]||LAV}/>
   <path d={FLOOR} fill={outdoor?'#ecdcc2':'#f3e6d0'}/>
   {ROOM[space]||ROOM.bedroom}
   <rect x="18" y="20" width="224" height="188" rx="28" fill="none"/>
  </g>
 </svg>;
}

/* Decor objects for the moodboard. */
const pillowPath='M30 34Q72 26 114 34Q120 62 114 90Q72 98 30 90Q24 62 30 34Z';
const OBJECTS:Record<string,Art>={
 basket:{base:<>
  <circle cx="56" cy="40" r="13" fill={PEACH}/><circle cx="86" cy="38" r="13" fill={SKY}/>
  <path d="M30 50H114L106 94Q105 100 98 100H46Q39 100 38 94Z" fill={WOOD}/>
  <rect x="26" y="44" width="92" height="12" rx="5" fill={WOOD2}/>
 </>,top:<>
  <circle cx="56" cy="38" r="5" fill="none" stroke="#e5a89d" strokeWidth={2}/><circle cx="86" cy="36" r="5" fill="none" stroke="#90b9ec" strokeWidth={2}/>
  <g fill="none" stroke="#c08f5c" strokeWidth={1.6}><path d="M36 68H108M38 82H106"/><path d="M46 58V66M58 58V66M70 58V66M82 58V66M94 58V66M52 70V80M64 70V80M76 70V80M88 70V80M100 70V80M48 84V96M60 84V96M72 84V96M84 84V96M96 84V96"/></g>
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
  <rect x="30" y="50" width="84" height="40" rx="12" fill={CREAM}/>
  <rect x="28" y="44" width="88" height="14" rx="7" fill="#efe9dc"/>
 </>,top:<>
  {tube('M30 78Q18 78 18 90V94','#345bdd',4)}
  <rect x="11" y="92" width="14" height="10" rx="2" fill={LAV} strokeWidth={1.8}/><path d="M15 102V107M21 102V107" strokeWidth={2}/>
  {tube('M114 78Q126 78 126 66V62','#345bdd',4)}
  <rect x="120" y="50" width="12" height="12" rx="2" fill={LAV} strokeWidth={1.8}/>
  <g fill="#cfd5e2" strokeWidth={1.4}><circle cx="30" cy="78" r="4"/><circle cx="114" cy="78" r="4"/></g>
  <path d="M56 70H88M62 78H82" fill="none" stroke="#e2dac8" strokeWidth={3}/>
 </>},
 hook:{base:<>
  <rect x="18" y="24" width="108" height="14" rx="6" fill={WOOD}/>
 </>,top:<>
  <g fill={WOOD2} strokeWidth={1.4}><rect x="37" y="38" width="6" height="8"/><rect x="69" y="38" width="6" height="8"/><rect x="101" y="38" width="6" height="8"/></g>
  <rect x="33" y="50" width="7" height="46" rx="3" fill={PEACH}/><rect x="41" y="50" width="7" height="40" rx="3" fill="#efbdb4"/>
  <path d="M62 80Q72 44 82 80" fill="none" strokeWidth={2.6}/><rect x="56" y="76" width="32" height="24" rx="4" fill={LAV}/><rect x="56" y="84" width="32" height="6" fill="#c9bbf6" strokeWidth={1.4}/>
  <g fill={BLUE} strokeWidth={1.6}><circle cx="40" cy="50" r="6"/><circle cx="72" cy="50" r="6"/><circle cx="104" cy="50" r="6"/></g>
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
  <path d="M26 66Q28 96 72 96Q116 96 118 66Z" fill={PEACH}/>
  <ellipse cx="72" cy="66" rx="46" ry="14" fill="#fbe7e3"/>
 </>,top:<>
  <ellipse cx="72" cy="66" rx="36" ry="9" fill={PEACH} stroke="#e5a89d" strokeWidth={1.4}/>
  <circle cx="58" cy="64" r="6" fill={YEL} strokeWidth={1.6}/><circle cx="58" cy="64" r="2" fill={PEACH} strokeWidth={1.2}/>
  <path d="M64 62H86V66H82V69H78V66H64Z" fill={YEL} strokeWidth={1.6}/>
  <circle cx="94" cy="66" r="4.5" fill="#cfd5e2" strokeWidth={1.4}/>
 </>},
 lamp:{base:<>
  <rect x="68" y="50" width="8" height="10" fill={WOOD2}/>
  <path d="M72 58C52 58 48 80 54 92Q56 98 64 98H80Q88 98 90 92C96 80 92 58 72 58Z" fill={SKY}/>
  <path d="M50 18H94L104 52H40Z" fill={CREAM}/>
 </>,top:<>
  <path d="M58 18L52 52M86 18L92 52" fill="none" stroke="#e2dac8" strokeWidth={1.6}/>
  <ellipse cx="72" cy="52" rx="30" ry="3" fill="#ffe7a3" strokeWidth={1.4}/>
  <path d="M56 78H88" fill="none" stroke={BLUE} strokeWidth={3}/>
  <g fill={BLUE} stroke="none"><circle cx="64" cy="86" r="2"/><circle cx="72" cy="88" r="2"/><circle cx="80" cy="86" r="2"/></g>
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
  <path d="M72 46C60 50 46 48 38 42C50 38 62 40 72 46Z" fill={LIME}/>
  <path d="M72 46C84 50 98 48 106 42C94 38 82 40 72 46Z" fill={LIME}/>
  <path d="M72 46C60 44 50 36 48 26C58 26 68 32 72 46Z" fill={LEAF}/>
  <path d="M72 46C84 44 94 36 96 26C86 26 76 32 72 46Z" fill={LEAF}/>
  <path d="M72 46C66 36 66 22 72 12C78 22 78 36 72 46Z" fill={LIME}/>
  <rect x="36" y="44" width="72" height="12" rx="5" fill="#d6e8ff"/>
  <path d="M40 56H104L98 90Q97 94 92 94H52Q47 94 46 90Z" fill={SKY}/>
  <rect x="38" y="92" width="68" height="8" rx="4" fill="#d6e8ff"/>
 </>,top:<>
  <g fill={BLUE} stroke="none"><circle cx="54" cy="70" r="2.2"/><circle cx="66" cy="74" r="2.2"/><circle cx="78" cy="70" r="2.2"/><circle cx="90" cy="74" r="2.2"/></g>
  <path d="M50 82H94" fill="none" stroke="#90b9ec" strokeWidth={2}/>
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
  <rect x="24" y="68" width="96" height="30" rx="12" fill={SKY}/>
  <rect x="28" y="40" width="88" height="32" rx="12" fill={PEACH}/>
 </>,top:<>
  <path d="M48 41V71M68 41V71M88 41V71" fill="none" stroke="#e5a89d" strokeWidth={3}/>
  <path d="M29 56H115" fill="none" stroke="#e5a89d" strokeWidth={2}/>
  <path d="M25 83H119" fill="none" stroke="#90b9ec" strokeWidth={3}/>
  <path d="M120 74H126M120 80H126M120 86H126M120 92H126" fill="none" strokeWidth={1.6}/>
  <rect x="28" y="40" width="88" height="32" rx="12" fill="none" strokeWidth={2}/>
 </>},
 'towel-hook':{base:<>
  <path d="M44 40H100V92Q100 98 94 98H50Q44 98 44 92Z" fill={SKY}/>
  <rect x="44" y="36" width="56" height="16" rx="4" fill="#d6e8ff"/>
 </>,top:<>
  <path d="M64 38Q72 26 80 38" fill="none" strokeWidth={2.2}/>
  <circle cx="72" cy="24" r="8" fill={WOOD} strokeWidth={1.8}/><circle cx="72" cy="24" r="2.4" fill={WOOD2} strokeWidth={1.2}/>
  <path d="M44 78H100M44 84H100" fill="none" stroke={BLUE} strokeWidth={2.6}/>
  <path d="M50 98V103M56 98V103M62 98V103M68 98V103M74 98V103M80 98V103M86 98V103M92 98V103" fill="none" strokeWidth={1.4}/>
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
