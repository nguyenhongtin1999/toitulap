'use client';
import {useRef,useState,type CSSProperties} from 'react';
import {PersonStanding,Shirt} from 'lucide-react';
import {WORN_ANGLES,type WornFigure} from '../content/clothing-worn';

/* Người mẫu mặc thử trên trang của một bộ. Mở trang thì xem hình phẳng như trước; chạm “Mặc” mới tải ba hình.
   Lần sau mở bộ khác trong cùng một lượt dùng app, trang nhớ kiểu xem vừa chọn. Không lưu gì xuống máy. */
let lastWorn=false;
/** Hình đã hiện trong lượt này: quay lại thì có ngay, không trống một nhịp rồi mờ dần lần nữa. */
const met=new Set<string>();
export function useWorn(figure:WornFigure|null){
 const first=figure?.src[0]||'',[wanted,setWanted]=useState(lastWorn),[still,setStill]=useState(()=>lastWorn&&met.has(first)),[ready,setReady]=useState(still),[angle,setAngle]=useState(0),[missed,setMissed]=useState(false),asked=!!figure&&wanted;
 return {asked,shown:asked&&ready,still,angle,missed,/** Góc mở ra trước: tải xong góc này là hiện hình. */first:0,
  show:(on:boolean)=>{lastWorn=on;setWanted(on);setMissed(false);setStill(false);if(!on){setAngle(0);setReady(false);}},
  turn:(next:number)=>setAngle((next+WORN_ANGLES.length)%WORN_ANGLES.length),
  loaded:()=>{met.add(first);setReady(true);},
  /** Mất mạng hay tệp hỏng: quay về hình phẳng và nói một câu, không để khung trống. */
  failed:()=>{lastWorn=false;setWanted(false);setReady(false);setMissed(true);}};
}
export type Worn=ReturnType<typeof useWorn>;

/** Trang chỉ có người mẫu (trang một dáng chụp, một kiểu tóc): không nhớ kiểu xem, tệp hỏng thì đứng yên và báo lại. */
export function useWornAngles({src}:WornFigure,first=0):Worn{
 const [still]=useState(()=>met.has(src[first])),[ready,setReady]=useState(still),[angle,setAngle]=useState(first),[missed,setMissed]=useState(false);
 return {asked:true,shown:ready,still,angle,missed,first,show:()=>{},turn:next=>setAngle((next+src.length)%src.length),loaded:()=>{met.add(src[first]);setReady(true);},failed:()=>{setReady(false);setMissed(true);}};
}

/** Các góc nhìn chồng lên nhau, chỉ hiện một, nên đổi góc không bị nháy. Vuốt ngang cũng đổi góc. */
export function WornPicture({figure,worn,label,names=WORN_ANGLES}:{figure:WornFigure;worn:Worn;label:string;names?:readonly string[]}){
 const from=useRef<{x:number;y:number}|null>(null);
 return <div className="cl-worn" data-ready={worn.shown||undefined} data-still={worn.still||undefined} style={{'--worn':(figure.width/figure.height).toFixed(4)} as CSSProperties}
  onPointerDown={event=>{from.current={x:event.clientX,y:event.clientY};}} onPointerCancel={()=>{from.current=null;}}
  onPointerUp={event=>{const start=from.current;from.current=null;if(!start)return;const across=event.clientX-start.x,down=event.clientY-start.y;if(Math.abs(across)>32&&Math.abs(across)>Math.abs(down)*1.4)worn.turn(worn.angle+(across<0?1:-1));}}>
  {figure.src.map((src,index)=>
   // eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh có sẵn trong app, trang này không cần bộ xử lý ảnh
   <img key={src} src={src} alt={index===worn.angle?label+', '+(names===WORN_ANGLES?'nhìn từ ':'')+names[index].toLowerCase():''} aria-hidden={index!==worn.angle||undefined} data-on={index===worn.angle||undefined} width={figure.width} height={figure.height} decoding={worn.still&&index===worn.first?'sync':'async'} draggable={false} onLoad={index===worn.first?worn.loaded:undefined} onError={index===worn.first?worn.failed:undefined}/>)}
 </div>;
}

/** Hàng hình nhỏ để đổi góc nhìn. */
export function WornAngles({figure,worn,names=WORN_ANGLES}:{figure:WornFigure;worn:Worn;names?:readonly string[]}){
 return <div className="cl-worn-angles" data-still={worn.still||undefined} role="group" aria-label="Góc nhìn">{figure.src.map((src,index)=><button type="button" key={src} aria-label={names[index]} aria-pressed={index===worn.angle} onClick={()=>worn.turn(index)}>
  {/* eslint-disable-next-line @next/next/no-img-element -- cùng tệp với hình lớn, đã tải sẵn */}
  <img src={src} alt="" width={figure.width} height={figure.height} draggable={false}/></button>)}</div>;
}

/** Nút đổi kiểu xem, kèm ba góc nhìn khi người mẫu đang đứng trên sân khấu. */
export function WornSwitch({figure,worn}:{figure:WornFigure;worn:Worn}){
 return <div className="cl-worn-tools">
  {worn.shown&&<WornAngles figure={figure} worn={worn}/>}
  <div className="cl-worn-switch" role="group" aria-label="Cách xem bộ đồ"><button type="button" aria-pressed={!worn.asked} onClick={()=>worn.show(false)}><Shirt size={18} strokeWidth={2.1}/>Phẳng</button><button type="button" aria-pressed={worn.asked} aria-busy={(worn.asked&&!worn.shown)||undefined} onClick={()=>worn.show(true)}><PersonStanding size={18} strokeWidth={2.1}/>Mặc</button></div>
 </div>;
}
