'use client';
import {useEffect,useMemo,useState} from 'react';
import {ArrowUpRight,BriefcaseBusiness,CloudRain,Cloudy,Home,Luggage,Palmtree,RotateCcw,Shirt,Snowflake,Sun} from 'lucide-react';
import type {ClothingLook,ClothingPiece,ClothingSelection,ClothingWearer} from '../content/clothing-catalog';
import {dayAfter,daySky} from '../lib/clothing-day.mjs';
import {garmentShort} from '../lib/clothing-match.mjs';
import {packTrip} from '../lib/clothing-plan.mjs';
import {TRIP_KINDS,tripSky,tripUse,type ClothingTrip} from '../lib/clothing-trip';
import {WEATHER_CITIES,loadWidgetWeather} from '../lib/widget-weather.mjs';
import {ClothingBack} from './clothing-detail';
import {GarmentTile,OutfitFit,outfitTitle} from './clothing-fit';
import type {ClothingWardrobe} from './clothing-now';
import {ClothingPick,skyIcon,type ClothingChoice} from './clothing-pick';

type Sky={t:number;rain:boolean};
const FEEL:{id:string;title:string;say:string;sky:Sky;Icon:typeof Sun}[]=[{id:'nong',title:'Trời nóng',say:'trời nóng',sky:{t:32,rain:false},Icon:Sun},{id:'mat',title:'Trời mát',say:'trời mát',sky:{t:24,rain:false},Icon:Cloudy},{id:'lanh',title:'Trời lạnh',say:'trời lạnh',sky:{t:17,rain:false},Icon:Snowflake},{id:'mua',title:'Hay mưa',say:'trời hay mưa',sky:{t:27,rain:true},Icon:CloudRain}];
const ICONS={personal:Palmtree,visit:Home,work:BriefcaseBusiness},KINDS:ClothingChoice[]=TRIP_KINDS.map(({id,title})=>{const Icon=ICONS[id];return {id,title,mark:<Icon size={19} strokeWidth={2.1}/>};}),DAYS:ClothingChoice[]=Array.from({length:7},(_,index)=>({id:String(index+1),title:index+1+' ngày'}));
const TONES=['sky','pink','lime','lilac','peach','mint','sun'] as const;

/** Những gì đã chọn cho chuyến, giữ lại khi mở xem một bộ rồi quay về. */
export type TripDraft={days:number;kind:'personal'|'work'|'visit';place:string;drop:string[];/** Vali đã có sẵn món từ lịch Tết: mang đúng những món đó, không chọn lại. */given?:TripGiven};
export type TripGiven={name:string;pieces:ClothingPiece[];outfits:{label:string;selection:ClothingSelection;title:string}[];sky:Sky};
export const FIRST_TRIP:TripDraft={days:3,kind:'personal',place:'',drop:[]};
type Props={draft:TripDraft;onDraft:(draft:TripDraft)=>void;who:ClothingWearer;today:string;cityId:string;catalog:ClothingPiece[];wardrobe:ClothingWardrobe;looks:ClothingLook[];onBack:()=>void;onLook:(title:string,selection:ClothingSelection)=>void;onRoll:()=>void;onPack:(trip:ClothingTrip)=>void};
/** Hàng trong vali: áo trên cùng, quần và khoác ở giữa, giày túi dưới đáy; nhiều món thì mỗi ngăn thêm hàng. */
const layers=(pieces:ClothingPiece[])=>[pieces.filter(piece=>piece.slot==='top'),[...pieces.filter(piece=>piece.slot==='bottom'),...pieces.filter(piece=>piece.slot==='layer')],[...pieces.filter(piece=>piece.slot==='shoes'),...pieces.filter(piece=>piece.slot==='bag')]].flatMap((row,kind)=>{const lines=Math.ceil(row.length/5),each=Math.ceil(row.length/(lines||1));return Array.from({length:lines},(_,index)=>({kind,row:row.slice(index*each,index*each+each)}));});
const low=(text:string)=>text.replace(/^./,letter=>letter.toLowerCase());
/** Vali mang đúng những món đã xếp trong lịch: chạm một món để xem mặc ngày nào. */
function GivenTrip({given,catalog,onBack,onLook,onPack,onFewer}:{given:TripGiven;catalog:ClothingPiece[];onBack:()=>void;onLook:Props['onLook'];onPack:Props['onPack'];onFewer:()=>void}){
 const {pieces,outfits,sky,name}=given,[on,setOn]=useState(''),piece=pieces.find(item=>item.id===on),first=outfits[0]?.label,last=low(outfits.at(-1)?.label||'');
 return <section className="cl-trip">
  <section className="cl-stage cl-say cl-trip-say"><div className="cl-look-top"><ClothingBack onBack={onBack}/><h2 tabIndex={-1} data-page-title>Vali {name.toLowerCase().replace('tết','Tết')}</h2></div><p className="cl-trip-given">Mang đúng những món trong lịch, {low(first||'')}{last!==low(first||'')&&' đến '+last}.</p></section>
  <div className="cl-line"><h2>{pieces.length} món cho {outfits.length} ngày</h2><button type="button" className="cl-quiet" onClick={onFewer}>Xếp ít món hơn</button></div>
  <div className="cl-case is-given" role="group" aria-label="Những món trong vali, chạm một món để xem mặc ngày nào"><i aria-hidden="true"/>{layers(pieces).map(({kind,row},index)=><div key={index} data-kind={kind} data-count={row.length}>{row.map(item=><button type="button" key={item.id} aria-pressed={on===item.id} aria-label={item.name+', '+low(tripUse(item,outfits))} data-slot={item.slot} onClick={()=>setOn(on===item.id?'':item.id)}><GarmentTile piece={item} size={1.16}/></button>)}</div>)}</div>
  <p className="cl-trip-said" role="status">{piece?garmentShort(piece)+': '+low(tripUse(piece,outfits))+'.':'Chạm một món để xem mặc ngày nào.'}</p>
  <div className="cl-line"><h2>Mỗi ngày một bộ</h2></div>
  <div className="cl-shelf">{outfits.map((outfit,index)=><button type="button" key={index} data-tone={TONES[index%7]} aria-label={outfit.label+', xem bộ '+outfit.title} onClick={()=>onLook(outfit.title,outfit.selection)}><OutfitFit selection={outfit.selection} catalog={catalog} bag={false}/><strong>{outfit.label}</strong><small>{outfitTitle(outfit.title)}</small></button>)}</div>
  <div className="cl-bar"><button type="button" className="cl-button is-sun" onClick={()=>onPack({days:outfits.length,purpose:'visit',name,place:'',sky,pieces,outfits})}><Luggage size={20} strokeWidth={2.1}/>Chuyển sang Soạn đồ<ArrowUpRight size={19} strokeWidth={2.2}/></button></div>
  <p className="cl-note">Bên Soạn đồ có sẵn từng món, mở ra là thấy ngày mặc, kèm giấy tờ, sạc và đồ cá nhân. Chuyến đang soạn dở được cất vào Chuyến đã lưu.</p>
 </section>;
}
/** Vali gọn: chọn số ngày, trang chọn ít món mà ngày nào cũng có bộ; chạm một món để đổi món khác. */
export function ClothingTripPage(props:Props){
 const {draft,onDraft,catalog,onBack,onLook,onPack}=props,{given}=draft;
 return given?<GivenTrip {...{given,catalog,onBack,onLook,onPack}} onFewer={()=>onDraft({...draft,given:undefined,place:given.sky.t<22?'lanh':given.sky.t<28?'mat':'nong'})}/>:<FreeTrip {...props}/>;
}
function FreeTrip({draft,onDraft,who,today,cityId,catalog,wardrobe,looks,onBack,onLook,onRoll,onPack}:Props){
 const {days,kind:kindId,place,drop}=draft,setDrop=(next:string[])=>onDraft({...draft,drop:next}),[said,setSaid]=useState(''),[skies,setSkies]=useState<Record<string,(Sky|null)[]>>({}),kind=TRIP_KINDS.find(item=>item.id===kindId)!;
 // Dự báo của sáu thành phố có sẵn trong app, đọc một lần khi mở trang; nơi khác thì tự chọn trời.
 useEffect(()=>{const controller=new AbortController();for(const id of Object.keys(WEATHER_CITIES))loadWidgetWeather(id,{signal:controller.signal}).then(reading=>{if(!controller.signal.aborted)setSkies(now=>({...now,[id]:Array.from({length:6},(_,index)=>daySky(reading,dayAfter(today,index+1)) as Sky|null)}));}).catch(()=>{/* chưa có dự báo cho nơi này: vẫn tự chọn trời được */});return()=>controller.abort();},[today]);
 const cities=Object.entries(WEATHER_CITIES).flatMap(([id,{name}])=>{const sky=tripSky((skies[id]||[]).slice(0,days));return sky?[{id,name,sky}]:[];}),here=cities.find(city=>city.id===place)||(!place?cities.find(city=>city.id===(cityId==='da-lat'?'ha-noi':'da-lat')):undefined),feel=here?null:FEEL.find(item=>item.id===place)||FEEL[1],sky=here?.sky||feel!.sky;
 const places:ClothingChoice[]=[...cities.map(({id,name,sky})=>{const Icon=skyIcon({...sky,text:sky.t>=30?'nắng':'mát'});return {id,title:name+' '+sky.t+'°',section:'Theo dự báo',mark:<Icon size={19} strokeWidth={2.1}/>};}),...FEEL.map(({id,title,Icon})=>({id,title,section:cities.length?'Nơi khác, tự chọn trời':undefined,mark:<Icon size={19} strokeWidth={2.1}/>}))];
 const trip=useMemo(()=>packTrip({days,occasion:kind.occasion,sky,catalog,wardrobe,looks,who,drop}) as {pieces:ClothingPiece[];outfits:{selection:ClothingSelection;title:string}[];total:number;missing:string[];cold:boolean},
  // eslint-disable-next-line react-hooks/exhaustive-deps -- sky là đối tượng mới ở mỗi lần vẽ nên so bằng số
  [days,kind.occasion,sky.t,sky.rain,catalog,wardrobe,looks,who,drop]);
 const change=(next:Partial<TripDraft>)=>{setSaid('');onDraft({...draft,drop:[],...next});};
 const swap=(piece:ClothingPiece)=>{const next=packTrip({days,occasion:kind.occasion,sky,catalog,wardrobe,looks,who,drop:[...drop,piece.id]}) as typeof trip,came=next.pieces.find(item=>item.slot===piece.slot&&!trip.pieces.includes(item));
  if(next.missing.length){setSaid('Tủ không còn món sạch nào thay được '+garmentShort(piece).toLowerCase()+'.');return;}setDrop([...drop,piece.id]);setSaid(came?'Đổi '+garmentShort(piece).toLowerCase()+' lấy '+garmentShort(came).toLowerCase()+'.':'Đã bỏ '+garmentShort(piece).toLowerCase()+' ra.');};
 const rows=[trip.pieces.filter(piece=>piece.slot==='top'),[...trip.pieces.filter(piece=>piece.slot==='bottom'),...trip.pieces.filter(piece=>piece.slot==='layer')],trip.pieces.filter(piece=>piece.slot==='shoes')].filter(row=>row.length);
 return <section className="cl-trip">
  <section className="cl-stage cl-say cl-trip-say"><div className="cl-look-top"><ClothingBack onBack={onBack}/><h2 tabIndex={-1} data-page-title>Vali gọn</h2></div>
   <p>Chuyến <ClothingPick label="Chuyến đi để làm gì" value={kindId} choices={KINDS} say={kind.title.toLowerCase()} tone="sun" onChange={value=>change({kind:value as TripDraft['kind']})}/> <span className="cl-hold"><ClothingPick columns label="Đi mấy ngày" value={String(days)} choices={DAYS} say={days+' ngày'} tone="peach" onChange={value=>change({days:Number(value)})}/>,</span> <span className="cl-phrase">nơi đến <ClothingPick label="Trời ở nơi đến" value={here?.id||feel!.id} choices={places} say={here?here.name+' '+here.sky.t+'°':feel!.say} tone="sky" onChange={value=>change({place:value})}/></span></p></section>
  {trip.missing.length?<div className="cl-blank-state"><Shirt size={26} strokeWidth={1.8}/><p>Tủ còn thiếu {trip.missing.join(', ').replace(/, ([^,]*)$/,' và $1')} sạch để xếp vali.</p><button type="button" className="cl-button is-sun" onClick={onRoll}>Điểm danh tủ đồ</button></div>
  :<><div className="cl-line"><h2>{trip.pieces.length} món, ghép được {trip.total} bộ</h2>{drop.length>0&&<button type="button" className="cl-quiet" onClick={()=>{setDrop([]);setSaid('');}}><RotateCcw size={16} strokeWidth={2.2}/>Đặt lại</button>}</div>
   <div className="cl-case" role="group" aria-label="Những món trong vali, chạm một món để đổi"><i aria-hidden="true"/>{rows.map((row,index)=><div key={index} data-count={row.length}>{row.map(piece=><button type="button" key={piece.id} aria-label={'Đổi '+piece.name+' lấy món khác'} data-slot={piece.slot} onClick={()=>swap(piece)}><GarmentTile piece={piece} size={1.16}/></button>)}</div>)}</div>
   <p className="cl-trip-said" role="status">{said||(trip.cold?'Trời '+sky.t+'° mà tủ chưa có áo khoác sạch, nhớ mang thêm một chiếc ấm.':'Chạm một món để đổi món khác.')}</p>
   <div className="cl-line"><h2>Mỗi ngày một bộ</h2></div>
   <div className="cl-shelf">{trip.outfits.map((outfit,index)=><button type="button" key={index} data-tone={TONES[index%7]} aria-label={'Ngày '+(index+1)+', xem bộ '+outfit.title} onClick={()=>onLook(outfit.title,outfit.selection)}><OutfitFit selection={outfit.selection} catalog={catalog} bag={false}/><strong>Ngày {index+1}</strong><small>{outfitTitle(outfit.title)}</small></button>)}</div>
   <div className="cl-bar"><button type="button" className="cl-button is-sun" onClick={()=>onPack({days,purpose:kindId,place:here?.name||'',sky,pieces:trip.pieces,outfits:trip.outfits})}><Luggage size={20} strokeWidth={2.1}/>Chuyển sang Soạn đồ<ArrowUpRight size={19} strokeWidth={2.2}/></button></div>
   <p className="cl-note">Bên Soạn đồ có sẵn từng món, mở ra là thấy ngày mặc, kèm giấy tờ, sạc và đồ cá nhân. Chuyến đang soạn dở được cất vào Chuyến đã lưu.</p></>}
 </section>;
}
