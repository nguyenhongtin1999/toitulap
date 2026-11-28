'use client';
import {useRef,useState,type CSSProperties} from 'react';
import {ArrowRight,BookOpen,Briefcase,Check,CheckCheck,CloudSun,Coffee,Footprints,GraduationCap,Heart,MapPin,PartyPopper,Plane,Shirt,ShoppingBag} from 'lucide-react';
import {CLOTHING_OCCASIONS,type ClothingOccasion} from '../content/clothing-catalog';
import {CLOTHING_WEATHER} from '../lib/clothing-records.mjs';
import type {ClothingWeather} from '../lib/clothing-types';
import {CLOTHING_WALLET_GEOMETRY,CLOTHING_READY_CASE_GEOMETRY,clothingWalletCardPose,clothingNextPreparation} from '../lib/clothing-departure.mjs';
import {ClothingPhysicalSurface} from './clothing-materials';
import {ClothingSolidCard} from './clothing-volumes';
import {ClothingSelfCheckList} from './clothing-dayflow';
import {ClothingFabricLabel} from './clothing-discovery';

const occasionIcons={ 'Đi học':GraduationCap,'Đi làm':Briefcase,'Đi chơi':Coffee,'Hẹn gặp':Heart,'Dự tiệc':PartyPopper,'Di chuyển':Plane};
type WalletProps={occasion:ClothingOccasion;weather:ClothingWeather;open:boolean;still:boolean;onToggle:()=>void;onOccasion:(value:ClothingOccasion)=>void;onWeather:(value:ClothingWeather)=>void};

/** Separate paint layers keep the hinged flap behind the clipped card compartment. */
export function ClothingWalletVolume({occasion,open,still}:{occasion:ClothingOccasion;open:boolean;still:boolean}){
 const selected=CLOTHING_OCCASIONS.findIndex(item=>item.id===occasion);
 if(selected<0)return null;
 const geometry=CLOTHING_WALLET_GEOMETRY,style={
  '--wallet-slot-top':geometry.slotTop+'px','--wallet-slot-height':geometry.slotHeight+'px',
  '--wallet-card-top':geometry.cardTop+'px','--wallet-card-height':geometry.cardHeight+'px',
  '--wallet-mouth':geometry.mouth+'px','--wallet-bottom':geometry.bottom+'px',
  '--wallet-flap-top':geometry.flapTop+'px','--wallet-flap-height':geometry.flapHeight+'px',
  '--wallet-snap-size':geometry.snapSize+'px','--wallet-snap-inset':geometry.snapInset+'px',
  '--wallet-flap-snap-inset':(geometry.flapTop+geometry.flapHeight-geometry.mouth-geometry.snapInset-geometry.snapSize)+'px'
 } as CSSProperties;
 return <ClothingPhysicalSurface material="fabric" still={still} resetKey={occasion} className="clothing-wallet-surface">
  <div className={'clothing-wallet-scene'+(open?' is-open':'')} style={style} aria-hidden="true">
   <span className="clothing-wallet-shadow"/>
   <div className="clothing-wallet-lining"/>
   <div className="clothing-wallet-card-slot">
    <div className="clothing-wallet-card-stack">
     {CLOTHING_OCCASIONS.map((item,index)=>{
      const pose=clothingWalletCardPose(index,selected,open),Icon=occasionIcons[item.id],cardStyle={
       '--wallet-x':pose.x+'px','--wallet-y':pose.y+'px','--wallet-roll':pose.roll+'deg',
       '--wallet-z':pose.z+'px','--wallet-order':pose.order
      } as CSSProperties;
      return <div className={'clothing-wallet-card wallet-tone-'+index+(index===selected?' is-selected':'')} style={cardStyle} data-wallet-selected={index===selected} key={item.id}>
       <ClothingSolidCard front={<>
        <span className="clothing-wallet-card-code">DỊP {String(index+1).padStart(2,'0')} / {String(CLOTHING_OCCASIONS.length).padStart(2,'0')}</span>
        <Icon size={25} strokeWidth={1.5}/><strong>{item.id}</strong><small>{item.note}</small>
        <span className="clothing-wallet-card-rule"/>
       </>} back={<span className="clothing-wallet-card-pattern">TỰ CHỌN.<br/>TỰ TIN.</span>}/>
      </div>;
     })}
    </div>
   </div>
   <div className="clothing-wallet-pocket">
    <ClothingSolidCard kind="cover" front={<>
     <span className="clothing-wallet-seam"/><ClothingFabricLabel>GU CỦA MÌNH</ClothingFabricLabel>
     <span className="clothing-wallet-emboss">MẶC GÌ</span><i className="clothing-wallet-snap"/>
    </>} back={<span className="clothing-wallet-inside"/>}/>
   </div>
   <div className="clothing-wallet-flap">
    <ClothingSolidCard kind="cover" front={<><span className="clothing-wallet-seam"/><i className="clothing-wallet-snap"/></>} back={<span className="clothing-wallet-inside"/>}/>
   </div>
  </div>
 </ClothingPhysicalSurface>;
}

export function ClothingContextWalletView({occasion,weather,open,still,onToggle,onOccasion,onWeather}:WalletProps){
 const context=CLOTHING_OCCASIONS.find(item=>item.id===occasion);
 if(!context)return null;
 return <section className={'clothing-context-wallet'+(open?' is-open':'')}>
  <div className="clothing-material-heading"><div><span className="clothing-kicker">NEXT STOP / CHỌN BUỔI ĐI</span><h3>Chọn dịp. Chọn gu.</h3></div>
   <button type="button" className="clothing-material-toggle" aria-label={open?'Đóng ví thẻ chọn dịp':'Mở ví thẻ chọn dịp'} aria-expanded={open} onClick={onToggle}><BookOpen size={16}/>{open?'Đóng ví':'Mở ví'}</button>
  </div>
  <ClothingWalletVolume occasion={occasion} open={open} still={still}/>
  <div className="clothing-wallet-choices" aria-label="Chọn dịp mặc">
   {CLOTHING_OCCASIONS.map(item=>{const Icon=occasionIcons[item.id];return <button type="button" key={item.id} aria-pressed={occasion===item.id} onClick={()=>onOccasion(item.id)}><Icon size={17}/><span>{item.id}</span>{occasion===item.id&&<Check size={13}/>}</button>;})}
  </div>
  <div className="clothing-wallet-priority" aria-live="polite"><span className="clothing-kicker">ƯU TIÊN CHO {occasion.toUpperCase()}</span><strong>{context.checks[0]}</strong></div>
  <div className="clothing-condition-line"><span>Điều kiện nơi đến</span><div className="clothing-chips" aria-label="Điều kiện do bạn chọn">
   {CLOTHING_WEATHER.map(value=><button type="button" key={value} aria-pressed={weather===value} onClick={()=>onWeather(value as ClothingWeather)}>{value}</button>)}
  </div></div>
  <p className="clothing-caption">Điều kiện do bạn chọn; xem dự báo thực tế trước khi đi.</p>
 </section>;
}

export function ClothingContextWallet({occasion,weather,still,onOccasion,onWeather}:{occasion:ClothingOccasion;weather:ClothingWeather;still:boolean;onOccasion:(value:ClothingOccasion)=>void;onWeather:(value:ClothingWeather)=>void}){
 const [open,setOpen]=useState(true);
 return <ClothingContextWalletView occasion={occasion} weather={weather} still={still} open={open} onToggle={()=>setOpen(value=>!value)} onOccasion={value=>{setOpen(true);onOccasion(value);}} onWeather={onWeather}/>;
}

const preparationIcons=[MapPin,Footprints,Shirt,Footprints,ShoppingBag,CloudSun];
export function ClothingReadyCaseVolume({items,checked,open,still}:{items:string[];checked:string[];open:boolean;still:boolean}){
 const complete=items.filter(item=>checked.includes(item)).length,geometry=CLOTHING_READY_CASE_GEOMETRY;
 const style={
  '--case-width':geometry.width+'px','--case-height':geometry.height+'px',
  '--case-hinge-y':geometry.hingeY+'px','--case-hinge-z':geometry.hingeZ+'px',
  '--case-depth':geometry.depth+'px','--case-half-depth':geometry.depth/2+'px',
  '--case-lid-depth':geometry.lidThickness+'px','--case-lid-half':geometry.lidThickness/2+'px',
  '--case-open-angle':geometry.openAngle+'deg'
 } as CSSProperties;
 return <ClothingPhysicalSurface material="metal" still={still} className={'clothing-ready-case-volume'+(open?' is-open':'')}>
  <div className="clothing-ready-case-scene" style={style} aria-hidden="true">
   <span className="clothing-ready-case-shadow"/>
   <div className="clothing-ready-case-base">
    <span className="clothing-ready-case-edge case-edge-left"/><span className="clothing-ready-case-edge case-edge-right"/>
    <span className="clothing-ready-case-edge case-edge-back"/><span className="clothing-ready-case-edge case-edge-front"/>
    <div className="clothing-ready-case-tray">{items.map((item,index)=>{
     const done=checked.includes(item),Icon=preparationIcons[index%preparationIcons.length];
     return <span className={'clothing-ready-case-cell cell-tone-'+index+(done?' is-checked':'')} key={item}>
      <Icon size={25} strokeWidth={1.4}/><small>{done?<Check size={14}/>:String(index+1).padStart(2,'0')}</small>
     </span>;
    })}</div>
   </div>
   <div className="clothing-ready-case-lid">
    <ClothingSolidCard kind="cover" front={<>
     <span className="clothing-ready-case-lid-line"/><span className="clothing-ready-case-word">READY<br/>WHEN<br/>YOU ARE<span>.</span></span>
     <small>{complete} / {items.length} MỤC ĐÃ KIỂM TRA</small>
     <i className="clothing-ready-case-rivet rivet-left"/><i className="clothing-ready-case-rivet rivet-right"/>
    </>} back={<div className="clothing-ready-case-lid-inside"><span>THỬ ĐỒ THẬT.<br/>ĐI CHO THOẢI MÁI.</span><i/><i/></div>}/>
    <span className="clothing-ready-case-lid-catch"/>
   </div>
   <span className="clothing-ready-case-hinge hinge-left"/><span className="clothing-ready-case-hinge hinge-right"/>
   <span className="clothing-ready-case-latch"/>
  </div>
 </ClothingPhysicalSurface>;
}

type ReadyProps={items:string[];checked:string[];open:boolean;still:boolean;onToggle:()=>void;onNext:()=>void;onCheck:(item:string)=>void;onReset:()=>void};
export function ClothingReadyCaseView({items,checked,open,still,onToggle,onNext,onCheck,onReset}:ReadyProps){
 if(!items.length)return null;
 const next=clothingNextPreparation(items,checked);
 return <ClothingSelfCheckList items={items} checked={checked} onToggle={onCheck} onReset={onReset} visual={<><div className="clothing-ready-case-bar"><span>HỘP TRƯỚC KHI ĐI</span><button type="button" className="clothing-material-toggle" aria-label={open?'Đóng nắp hộp chuẩn bị':'Mở nắp hộp chuẩn bị'} aria-expanded={open} onClick={onToggle}>{open?'Đóng nắp':'Mở nắp'}<BookOpen size={15}/></button></div><ClothingReadyCaseVolume items={items} checked={checked} open={open} still={still}/></>} toolbar={<div className="clothing-ready-case-next"><span>{next?'Còn '+items.filter(item=>!checked.includes(item)).length+' mục để bạn tự kiểm tra':'Bạn đã đánh dấu cả '+items.length+' mục'}</span><button type="button" className="clothing-secondary" disabled={!next} aria-label={next?'Đến mục chưa kiểm tra: '+next.item:'Đã tự kiểm tra tất cả các mục'} onClick={onNext}>{next?<ArrowRight size={16}/>:<CheckCheck size={16}/>} {next?'Kiểm tra tiếp':'Đã kiểm tra'}</button></div>}/>;
}

export function ClothingReadyCase({items,checked,still,onCheck,onReset}:{items:string[];checked:string[];still:boolean;onCheck:(item:string)=>void;onReset:()=>void}){
 const [open,setOpen]=useState(true),root=useRef<HTMLDivElement>(null);
 const focusNext=()=>{
  const next=clothingNextPreparation(items,checked);if(!next)return;setOpen(true);
  const input=root.current?.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')[next.index];
  if(input){input.closest('label')?.scrollIntoView({block:'center',behavior:still||window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});input.focus({preventScroll:true});}
 };
 return <div className="clothing-ready-case" ref={root}><ClothingReadyCaseView items={items} checked={checked} open={open} still={still} onToggle={()=>setOpen(value=>!value)} onNext={focusNext} onCheck={onCheck} onReset={()=>{setOpen(true);onReset();}}/></div>;
}
