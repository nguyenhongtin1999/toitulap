'use client';
import {WardrobePracticeBox,type SampleBox} from './wardrobe-practice-box';
import type {WardrobeTarget} from '../lib/wardrobe-types';
import {WARDROBE_FEATURES} from '../lib/wardrobe-domain.mjs';
import {furnitureFaceSvg,furnitureColour,normalizeFurnitureAppearance} from '../lib/furniture-appearance.mjs';
import {useEffect,useId,useMemo,useRef,useState} from 'react';
import {ArrowUpRight,Check,ChevronLeft,ChevronRight,DoorOpen,Layers,Plus,RotateCcw,Shirt,WashingMachine,ZoomIn,ZoomOut} from 'lucide-react';
import type {ClothingPiece} from '../content/clothing-catalog';
import {GarmentSketch} from './clothing-art';
import {wardrobeModelItems,wardrobeModelPage,wardrobeModelDisplay,wardrobeModelLongSleeves,WARDROBE_HOME,WARDROBE_PAGE_SIZE} from '../lib/wardrobe-model-state.mjs';
import {createPacking3DInput} from '../lib/packing-3d-camera.mjs';
import './clothing-wardrobe-model.css';
import {ModelPracticeCoach,ModelPracticeReference,useModelPractice} from './model-practice';
import {practiceWardrobeItems,type PracticeWardrobeItem} from '../lib/model-practice-fixtures';
type Item={id:string;slot:string;name:string;hex:string;kind:string;state:'ready'|'laundry';demo:boolean;zone?:string;index?:number;practiceZone?:string;practiceLift?:boolean;practiceGroup?:number};
type View={yaw:number;pitch:number;zoom:number;panX:number;panY:number;panZ:number};
type Pose={open:number;drawers:number[]};
type Frame=Pose&{items:Item[];selectedId:string;practiceBox?:boolean;boxOut?:boolean;boxOpening?:string;closedBox?:boolean};
type Action={item?:string;door?:boolean;drawer?:number;box?:boolean};
type Props={catalog:ClothingPiece[];wardrobe:Record<string,'ready'|'laundry'>;still:boolean;onAdd:()=>void;onCloset:()=>void;onUse:(piece:ClothingPiece)=>void;onState:(id:string,value:'ready'|'laundry')=>void;onCare?:(id:string)=>void;onGuideTool?:(target:'mix'|'closet'|'season'|'putaway'|'label',seed?:WardrobeTarget['seed'])=>void};
type Renderer=ReturnType<typeof import('../lib/wardrobe-3d.mjs').createWardrobeRenderer>;
const P=([x,y,z]:number[])=>[207+x*1.35+y*.57,332-z*1.47+y*.21-x*.045];
const points=(vertices:number[][])=>vertices.map(v=>P(v).join(',')).join(' ');

export function WardrobeFallback({frame,scope,onAction}:{frame:Frame&{appearance?:{colour:string;decoration:string}};scope:string;onAction:(action:Action)=>void}){
 const appearance=frame.appearance?normalizeFurnitureAppearance('wardrobe',frame.appearance):null,paint=appearance&&appearance.colour!=='ivory'?furnitureColour('wardrobe',appearance.colour).hex:null;
 const shade=(hex:string,k:number)=>'#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(hex.slice(i,i+2),16)*(1-Math.abs(k))+(k<0?0:255)*Math.abs(k)))).toString(16).padStart(2,'0')).join('');
 const visible=wardrobeModelDisplay(frame.items,frame.selectedId) as Item[],doors=(side:number)=>{
  const hinge=side?-70:20,sign=side?1:-1,a=(side?-1:1)*frame.open*Math.PI*.66;
  const at=(x:number,y:number,z:number)=>[hinge+x*Math.cos(a)-y*Math.sin(a),-27.5+x*Math.sin(a)+y*Math.cos(a),z+10];
  return <g key={side} data-wardrobe-part="door" onClick={()=>onAction({door:true})}><polygon points={points([at(0,-1.4,0),at(sign*44.5,-1.4,0),at(sign*44.5,-1.4,169.3),at(0,-1.4,169.3)])} fill={`url(#${scope}-paint)`} stroke="#bdb7a9" strokeWidth=".55"/><polygon points={points([at(sign*4,-1.5,6),at(sign*40,-1.5,6),at(sign*40,-1.5,163),at(sign*4,-1.5,163)])} fill="none" stroke="#d0c8b9" strokeWidth=".6"/>{appearance&&<g dangerouslySetInnerHTML={{__html:furnitureFaceSvg('wardrobe',appearance,[at(sign*22.4-18.25,-1.635,162.8),at(sign*22.4+18.25,-1.635,162.8),at(sign*22.4-18.25,-1.635,6)],P,scope+'-print-'+side)}}/>}<polyline points={points([at(sign*39,-3.5,69),at(sign*39,-3.5,94)])} fill="none" stroke="#988b70" strokeWidth="2" strokeLinecap="round"/></g>;
 };
 const cube=(x:number,y:number,z:number,w:number,d:number,h:number,front:string)=>{
  const x0=x-w/2,x1=x+w/2,y0=y-d/2,y1=y+d/2;
  return <g><polygon points={points([[x0,y0,z],[x1,y0,z],[x1,y0,z+h],[x0,y0,z+h]])} fill={paint&&['#cfb99c','#aa9479','#c8ac88','#f2ebdf','#eee9dd'].includes(front)?paint:front}/><polygon points={points([[x1,y0,z],[x1,y1,z],[x1,y1,z+h],[x1,y0,z+h]])} fill={paint?shade(paint,-.15):'#b69b78'}/><polygon points={points([[x0,y0,z+h],[x1,y0,z+h],[x1,y1,z+h],[x0,y1,z+h]])} fill={paint?shade(paint,.15):'#deceb7'}/></g>;
 };
 const glyph=(item:Item)=>{
  const index=item.index||0,selected=frame.selectedId===item.id;
  let x=0,y=0,z=0,scale=1;
  if(item.zone==='rail'){x=-46+index*22;y=selected?-10:0;z=151;scale=.84;}
  else if(item.zone==='drawer'){x=46.6;y=-frame.drawers[0]*30;z=17+index*5.3;scale=.8;}
  else if(item.zone==='basket'){x=101;y=-8;z=34+index*4;scale=.65;}
  else{x=46.5;y=-1;z=79.5+index*36;scale=.8;}
  if(item.demo&&item.practiceGroup!==undefined){x=item.practiceGroup?57.8:35.2;z=17+(index===2?4:0);scale*=.7;}
  if(item.demo&&item.practiceLift){y-=26;z+=32;}
  const [px,py]=P([x,y,z]);
  return <g key={item.id} data-wardrobe-item={item.id} onClick={event=>{event.stopPropagation();onAction({item:item.id});}}><title>{item.name}</title><g transform={`translate(${px} ${py}) scale(${scale} ${scale*1.47})`} stroke={selected?'#797249':'#4b463c'} strokeOpacity={selected?.65:.15} strokeWidth=".8">
   {item.zone==='rail'?<><path transform="scale(1 .68)" d="M0-9v-7q0-5 4-4q4 1 1 5M0-9l-22 11h44Z" fill="none" stroke="#9c805b" strokeWidth="1.2"/>{item.kind==='dress'?<path d="M-6 0l-13 5-6 15 10 6 4-6-2 25-16 57H29L13 45 11 20l4 6 10-6-6-15L6 0 4 6h-8Z" fill={item.hex}/>:wardrobeModelLongSleeves(item)?<path d="M-7 0 -21 5 -32 47 -24 51 -17 24 -17 63 17 63 17 24 24 51 32 47 21 5 7 0 5 5 -5 5Z" fill={item.hex}/>:<path d="M-7 0l-14 5-10 14 9 8 6-7v42h32V20l6 7 9-8-10-14L7 0 5 6H-5Z" fill={item.hex}/>}<path d={item.kind==='dress'?'M-17 96q17 4 34 0':'M-13 58q13 2 26 0'} fill="none" opacity=".3"/>{['shirt','jacket'].includes(item.kind)&&<path d="M-7 1 0 13 7 1M0 13v45" fill="none" stroke="#ffffff" strokeOpacity=".42"/>}</>:item.zone==='drawer'||item.zone==='basket'?<><rect x="-17" y="-6" width="34" height="8" rx="2.5" fill={item.hex}/><path d="M-14-3h28" stroke="#ffffff" strokeOpacity=".3"/></>:item.kind==='shoes'?<><path d="M-17-14h8l2 8 9 4v6h-24v-5Z" fill={item.hex}/><path d="M6-14h8l2 8 9 4v6H1v-5Z" fill={item.hex}/><path d="M-22 2H2M1 4h24" fill="none" stroke="#ddd8ce" strokeWidth="2"/></>:<><rect x="-16" y="-27" width="32" height="28" rx="3" fill={item.hex}/><path d="M-8-27v-8q8-8 16 0v8" fill="none" stroke="#8d806c" strokeWidth="2"/></>}
  </g></g>;
 };
 const [basketX,basketBase]=P([101,-8,.8]),basketTop=basketBase-37*1.47;
 return <svg className="ww-fallback" viewBox="0 0 420 380" role="img" aria-label="Minh hoạ tủ quần áo với khoang treo, kệ, ngăn kéo và giỏ đồ giặt">
  <defs><linearGradient id={scope+'-wood'} x1="0" x2="1"><stop stopColor={paint?shade(paint,-.12):'#c6ac88'}/><stop offset=".5" stopColor={paint?shade(paint,.15):'#dfcaae'}/><stop offset="1" stopColor={paint?shade(paint,-.18):'#c1a681'}/></linearGradient><linearGradient id={scope+'-paint'}><stop stopColor={paint?shade(paint,.08):'#e6e0d4'}/><stop offset=".5" stopColor={paint?shade(paint,.2):'#faf6ec'}/><stop offset="1" stopColor={paint?shade(paint,-.08):'#dfd8ca'}/></linearGradient></defs>
  <ellipse cx="226" cy="337" rx="148" ry="15" fill="#81735d" opacity=".1"/>
  {cube(0,24.6,9,140,2.8,172,'#cfb99c')}{cube(0,3,0,138,45,8,'#aa9479')}
  {[-71.5,71.5,21].map(x=><g key={x}>{cube(x,0,8,3,53,176,`url(#${scope}-wood)`)}</g>)}
  {cube(0,0,7,146,54,4,'#c8ac88')}{cube(0,0,180.8,146,54,3.2,'#f2ebdf')}
  <polyline points={points([[-68,1,162],[17,1,162]])} stroke="#a99e8c" strokeWidth="1.8"/>
  {[77,113,149].map(z=><g key={z}>{cube(46.5,0,z,47,49,2.4,'#c8ac88')}</g>)}{cube(-25,0,30,90,49,2.4,'#c8ac88')}
  {visible.filter(p=>p.zone==='rail'||p.zone==='shelf').map(glyph)}
  {[0,1].map(i=><g key={i} data-wardrobe-part={'drawer-'+i} onClick={()=>onAction({drawer:i})}>{cube(46.6,-frame.drawers[i]*30,12+i*30,45,47,1.4,'#cfb99c')}{i===0&&visible.filter(p=>p.zone==='drawer').map(glyph)}{cube(46.6,-25.6-frame.drawers[i]*30,11+i*30,46.2,2.8,27.4,'#eee9dd')}<polyline points={points([[37.5,-29-frame.drawers[i]*30,25+i*30],[55.5,-29-frame.drawers[i]*30,25+i*30]])} stroke="#988b70" strokeWidth="1.7" strokeLinecap="round"/></g>)}
  {doors(1)}{doors(0)}
  <g><ellipse cx={basketX} cy={basketTop} rx="24" ry="8" fill="#8f887a"/>{visible.filter(p=>p.zone==='basket').map(glyph)}<path d={`M${basketX-24} ${basketTop}q24 12 48 0L${basketX+19} ${basketBase}q-19 10-38 0Z`} fill="#b9b3a4" stroke="#9d978b" strokeWidth=".7"/><path d={`M${basketX-23} ${basketTop+1}q23 11 46 0`} fill="none" stroke="#cdc6b7" strokeWidth="2"/></g>
 </svg>;
}

function WardrobeViewport({frame,onAction,scope,suspended=false}:{frame:Frame;onAction:(action:Action)=>void;scope:string;suspended?:boolean}){
 const canvas=useRef<HTMLCanvasElement>(null),stage=useRef<HTMLDivElement>(null),renderer=useRef<Renderer|null>(null),view=useRef<View>({...WARDROBE_HOME}),latest=useRef({frame,onAction,suspended}),draw=useRef<()=>void>(()=>{}),pending=useRef(0),visible=useRef(true);
 latest.current={frame,onAction,suspended};const [status,setStatus]=useState<'loading'|'ready'|'fallback'>('loading'),[attempt,setAttempt]=useState(0),[zoom,setZoom]=useState(100);
 const input=useRef<ReturnType<typeof createPacking3DInput>|null>(null);
 if(!input.current)input.current=createPacking3DInput({getView:()=>view.current,setView:(v:View)=>{view.current=v;setZoom(Math.round(v.zoom*100));draw.current();},getSize:()=>{const r=stage.current?.getBoundingClientRect();return {width:r?.width||360,height:r?.height||350,worldHeight:(renderer.current?.span||260)/2};},onTap:(x:number,y:number)=>{const r=stage.current?.getBoundingClientRect();if(!r||!renderer.current)return;const action=renderer.current.pick((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1);if(action)latest.current.onAction(action);}});
 const home=()=>{view.current={...WARDROBE_HOME};setZoom(100);draw.current();};
 useEffect(()=>{
  const element=canvas.current,container=stage.current;if(!element||!container)return;let closed=false,initialized=false;
  const canDraw=()=>!closed&&!latest.current.suspended&&visible.current&&!document.hidden&&!!renderer.current;
  const paint=()=>{pending.current=0;if(!canDraw())return;const r=container.getBoundingClientRect();if(r.width<1||r.height<1)return;try{renderer.current!.draw(latest.current.frame,view.current,r.width,r.height);}catch{renderer.current?.dispose();renderer.current=null;setStatus('fallback');}};
  draw.current=()=>{if(canDraw()&&!pending.current)pending.current=requestAnimationFrame(paint);};
  const stop=()=>{cancelAnimationFrame(pending.current);pending.current=0;input.current?.cancel();};
  const visibility=()=>{stop();draw.current();};const lost=(e:Event)=>{e.preventDefault();stop();renderer.current?.dispose();renderer.current=null;if(!closed)setStatus('fallback');};const restored=()=>{if(!closed)setAttempt(v=>v+1);};
  setStatus('loading');const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{visible.current=!!entries[0]?.isIntersecting;if(visible.current)void initialize();visibility();},{threshold:.03});observer?.observe(container);const resize=typeof ResizeObserver==='undefined'?null:new ResizeObserver(()=>draw.current());resize?.observe(container);
  document.addEventListener('visibilitychange',visibility);element.addEventListener('webglcontextlost',lost);element.addEventListener('webglcontextrestored',restored);
  async function initialize(){if(initialized||closed)return;initialized=true;try{const context=element!.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'low-power',preserveDrawingBuffer:true});if(!context||context.isContextLost())throw Error('WebGL unavailable');const {createWardrobeRenderer}=await import('../lib/wardrobe-3d.mjs');if(closed)return;renderer.current=createWardrobeRenderer(element!,context);const r=container!.getBoundingClientRect();renderer.current.draw(latest.current.frame,view.current,Math.max(1,r.width),Math.max(1,r.height));setStatus('ready');}catch{if(!closed){renderer.current?.dispose();renderer.current=null;setStatus('fallback');}}}
  if(!observer)void initialize();
  return()=>{closed=true;stop();observer?.disconnect();resize?.disconnect();document.removeEventListener('visibilitychange',visibility);element.removeEventListener('webglcontextlost',lost);element.removeEventListener('webglcontextrestored',restored);renderer.current?.dispose();renderer.current=null;draw.current=()=>{};};
 },[attempt]);
 useEffect(()=>{draw.current();},[frame]);
 useEffect(()=>{if(suspended){cancelAnimationFrame(pending.current);pending.current=0;input.current?.cancel();}else draw.current();},[suspended]);
 const active=()=>!suspended&&status==='ready'&&visible.current&&!document.hidden;
 return <><div className="ww-stage" data-render={status} ref={stage}><WardrobeFallback frame={frame} scope={scope} onAction={onAction}/><canvas ref={canvas} role="img" aria-label="Tủ quần áo 3D. Kéo ngang để xoay, chụm hai ngón để thu phóng." aria-hidden={status!=='ready'} tabIndex={status==='ready'?0:-1}
  onPointerDown={e=>{if(!active()||e.button!==0)return;if(input.current?.down(e))e.preventDefault();try{e.currentTarget.setPointerCapture(e.pointerId);}catch{}}} onPointerMove={e=>{if(active()&&input.current?.move(e))e.preventDefault();}} onPointerUp={e=>{if(active()&&input.current?.up(e))e.preventDefault();}} onPointerCancel={()=>input.current?.cancel()} onLostPointerCapture={()=>input.current?.cancel()} onKeyDown={e=>{if(!active())return;if(e.key==='Home'){e.preventDefault();home();}else if(input.current?.key(e.key))e.preventDefault();}}/>
  <span className="ww-scene-label">{status==='ready'?'3D · 360°':status==='loading'?'Đang mở tủ…':'Góc nhìn minh hoạ'}</span></div>
  <div className="ww-view-tools"><span>{status==='ready'?'Kéo để xoay · Hai ngón để thu phóng':'Chạm cửa, ngăn kéo hoặc chọn món'}</span>{status==='ready'?<div><button type="button" aria-label="Thu nhỏ tủ quần áo" disabled={zoom<=80} onClick={()=>input.current?.key('-')}><ZoomOut size={16}/></button><output aria-label="Thu phóng tủ quần áo">{zoom}%</output><button type="button" aria-label="Phóng to tủ quần áo" disabled={zoom>=250} onClick={()=>input.current?.key('+')}><ZoomIn size={16}/></button><button type="button" aria-label="Đặt lại góc nhìn tủ quần áo" onClick={home}><RotateCcw size={15}/></button></div>:status==='fallback'?<button type="button" onClick={()=>setAttempt(v=>v+1)} aria-label="Thử mở tủ quần áo 3D"><RotateCcw size={15}/></button>:null}</div></>;
}

export function ClothingWardrobeModel({catalog,wardrobe,still,onAdd,onCloset,onUse,onState,onGuideTool,onCare}:Props){
 const [sampleBox,setSampleBox]=useState<SampleBox>({name:'Áo khoác trái mùa',opening:'front',place:'Kệ phía trên'}),[boxOut,setBoxOut]=useState(false);
 const practice=useModelPractice('wardrobe'),[samples,setSamples]=useState<PracticeWardrobeItem[]>([]);
 const sampleCatalog=samples.map(({kind,...p})=>p as ClothingPiece),displayCatalog=practice.active?sampleCatalog:catalog;
 const scope='ww-'+useId().replace(/[^a-zA-Z0-9_-]/g,''),card=useRef<HTMLElement>(null),source=useMemo(()=>practice.active?{demo:true,items:samples,ready:0,laundry:0}:wardrobeModelItems(catalog,wardrobe) as {demo:boolean;items:Item[];ready:number;laundry:number},[catalog,wardrobe,samples,practice.active]);
 const [selectedId,setSelectedId]=useState(''),[filter,setFilter]=useState('ready'),[page,setPage]=useState(0),[open,setOpen]=useState(true),[drawer,setDrawer]=useState([false,false]),[pose,setPose]=useState<Pose>({open:1,drawers:[0,0]}),poseRef=useRef(pose);poseRef.current=pose;
 const [guideOpen,setGuideOpen]=useState(false),[canTeach,setCanTeach]=useState(true),modelVisible=useRef(true);
 const list=wardrobeModelPage(source.items,filter,page),selected=(source.items.find(p=>p.id===selectedId&&p.state===filter)||list.items[0]||null) as Item|null;
 const piece=selected?displayCatalog.find(p=>p.id===selected.id):null;
 const handlingId=practice.step?.expect==='fold-knit'?'practice-knit':practice.step?.expect==='hang-coat'?'practice-coat':null,handlingItem=handlingId?source.items.find(p=>p.id===handlingId):null;
 const previous=useRef<{selectedId:string;filter:string;page:number;open:boolean;drawer:boolean[]}|null>(null);
 const startPractice=(topic:string)=>{if(!WARDROBE_FEATURES.practice&&['closet-season','closet-putaway'].includes(topic))return;if(!practice.active)previous.current={selectedId,filter,page,open,drawer};setBoxOut(false);setSampleBox({name:'Áo khoác trái mùa',opening:'front',place:'Kệ phía trên'});const initialPose={open:topic==='closet-hang'?0:1,drawers:[0,0]};poseRef.current=initialPose;setPose(initialPose);setSamples(practiceWardrobeItems(topic));setSelectedId('');setPage(0);setFilter('ready');setOpen(!!initialPose.open);setDrawer([false,false]);practice.start(topic);};
 const exitPractice=()=>{practice.exit();const before=previous.current;if(before){setSelectedId(before.selectedId);setFilter(before.filter);setPage(before.page);setOpen(before.open);setDrawer(before.drawer);}previous.current=null;};
 const practiceChoice=(event:string)=>{
  if(guideOpen||!canTeach||document.hidden)return;
  if(handlingItem&&selected?.id!==handlingItem.id){practice.respond('Chọn '+handlingItem.name+' trước để thử cách cất chiếc áo này.');return;}
  if(['fold-knit','lift-top','lift-middle','group-low'].includes(event)&&(!drawer[0]||pose.drawers[0]<.999)){practice.respond('Mở ngăn 1 và đợi ngăn mở xong để thao tác với áo.');return;}
  if((event==='hang-coat'||event.startsWith('outfit-'))&&(!open||pose.open<.999)){practice.respond('Mở cửa tủ và đợi cửa mở xong để nhìn rõ thay đổi trong khoang treo.');return;}
  if(event==='season-label'&&(!sampleBox.name.trim()||!sampleBox.place.trim())){practice.respond('Ghi tên và nơi đặt hộp mẫu trước khi tiếp tục.');return;}if(event==='box-take'&&!boxOut){practice.respond('Kéo hộp mẫu ra trước khi lấy áo.');return;}
  if(!practice.send(event))return;
  if(event==='fold-knit')setSamples(all=>all.map(p=>p.id==='practice-knit'?{...p,practiceZone:'drawer'}:p));
  else if(event==='hang-coat'){setOpen(true);setSamples(all=>all.map(p=>p.id==='practice-coat'?{...p,practiceZone:'rail'}:p));}
  else if(event==='lift-top'||event==='lift-middle'){const id=event==='lift-top'?'practice-top':'practice-middle';setSelectedId(id);setFilter('ready');setPage(0);setSamples(all=>all.map(p=>p.id===id?{...p,practiceLift:true}:p));}
  else if(event==='group-low')setSamples(all=>all.map((p,i)=>({...p,practiceLift:false,practiceGroup:i%2})));
  else if(event==='box-pull')setBoxOut(true);else if(event==='box-take'){setSelectedId('practice-middle');setSamples(all=>all.map(p=>p.id==='practice-middle'?{...p,practiceLift:true}:p));}else if(event==='box-return'){setBoxOut(false);setSamples(all=>all.map(p=>({...p,practiceLift:false})));}
  else if(event==='season-retrieve'){setSelectedId('practice-dry');setSamples(all=>all.map(p=>p.id==='practice-dry'?{...p,practiceLift:true}:p));}
  else if(event==='season-return'||event==='putaway-one'){setDrawer(d=>[true,d[1]]);setSelectedId('practice-dry');setSamples(all=>all.map(p=>p.id==='practice-dry'?{...p,practiceLift:false,practiceZone:'drawer',note:'Đã cất mẫu; không ghi tủ cá nhân.'}:p));}
  else if(event.startsWith('outfit-')){setSamples(practiceWardrobeItems('closet-outfit',event.slice(7)));setSelectedId('trouser-navy');}
 };
 useEffect(()=>{if(guideOpen||!canTeach||document.hidden)return;if(practice.step?.expect==='door-open'&&open&&pose.open>.999)practice.observe('door-open');else if(practice.step?.expect==='drawer-open'&&drawer[0]&&pose.drawers[0]>.999)practice.observe('drawer-open');},[practice.state.id,practice.state.at,pose.open,pose.drawers[0],open,drawer[0],guideOpen,canTeach]);
 useEffect(()=>{if(page!==list.page)setPage(list.page);},[page,list.page]);
 useEffect(()=>{
  let raf=0,done=false,lastPaint=0,last=0,elapsed=0;const start=performance.now(),from=poseRef.current,target={open:open?1:0,drawers:drawer.map(v=>v?1:0)},media=window.matchMedia('(prefers-reduced-motion: reduce)');
  const canPlay=()=>!document.hidden&&modelVisible.current&&!guideOpen;
  const stop=()=>{cancelAnimationFrame(raf);raf=0;last=0;lastPaint=0;};
  const settle=()=>{done=true;stop();setPose(target);};
  const animate=(now:number)=>{raf=0;if(done)return;if(!canPlay()){last=0;if(!practice.active)settle();return;}if(still||media.matches){settle();return;}if(!last)last=now;elapsed+=Math.max(0,Math.min(80,now-last));last=now;const t=Math.min(1,(practice.active?elapsed:now-start)/420),k=t*t*(3-2*t);if(now-lastPaint>28||t===1){lastPaint=now;setPose({open:from.open+(target.open-from.open)*k,drawers:target.drawers.map((v,i)=>from.drawers[i]+(v-from.drawers[i])*k)});}if(t<1)raf=requestAnimationFrame(animate);else done=true;};
  const sync=()=>{const active=canPlay();setCanTeach(active);if(!active){stop();if(!practice.active)settle();return;}if(still||media.matches||from.open===target.open&&from.drawers.every((v,i)=>v===target.drawers[i])){settle();return;}if(!raf&&!done)raf=requestAnimationFrame(animate);};
  const observation=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{modelVisible.current=!!entries[0]?.isIntersecting;sync();},{threshold:.01});if(card.current)observation?.observe(card.current);document.addEventListener('visibilitychange',sync);media.addEventListener('change',sync);sync();
  return()=>{done=true;stop();observation?.disconnect();document.removeEventListener('visibilitychange',sync);media.removeEventListener('change',sync);};
 },[open,drawer[0],drawer[1],still,guideOpen,practice.active]);
 const focusItem=(id:string,items:Item[])=>{const item=items.find(p=>p.id===id);if(!item)return;const all=items.filter(p=>p.state===item.state);setSelectedId(id);setFilter(item.state);setPage(Math.floor(all.findIndex(p=>p.id===id)/WARDROBE_PAGE_SIZE));if(item.state==='ready'){if(item.slot==='bottom'||item.demo&&item.practiceZone==='drawer')setDrawer(d=>[true,d[1]]);else if(item.slot==='top'||item.slot==='layer')setOpen(true);}};
 const pick=(id:string)=>{focusItem(id,source.items);if(practice.active){const event=({'practice-knit':'pick-knit','practice-coat':'pick-coat','practice-middle':'pick-middle','trouser-navy':'pick-pants'} as Record<string,string>)[id];if(handlingItem?.id===id)practice.respond('Đã chọn '+handlingItem.name+'.');else if(id==='practice-top'&&practice.step?.expect==='lift-top')practiceChoice('lift-top');else if(id==='practice-middle'&&practice.step?.expect==='lift-middle')practiceChoice('lift-middle');else practice.send(event||'pick-other');}else practice.note('Móc treo, mặt kệ và ngăn kéo phù hợp những loại đồ khác nhau. Chọn một bài để thử cách cất bằng đồ mẫu.');};
 const changeState=(item:Item,state:'ready'|'laundry')=>{const next=wardrobeModelItems(catalog,{...wardrobe,[item.id]:state});onState(item.id,state);focusItem(item.id,next.items as Item[]);};
 const action=(value:Action)=>{if(guideOpen)return;if(value.box){practiceChoice(boxOut?'box-return':'box-pull');}else if(value.door){setOpen(v=>!v);practice.note('Cửa mở ra khoang treo. Cách treo còn phụ thuộc kết cấu và nhãn món đồ.');}else if(value.drawer!==undefined){setDrawer(d=>d.map((v,i)=>i===value.drawer?!v:v));practice.note('Ngăn đỡ đồ đã gấp. Chia nhóm thấp để thử lấy món bên trong dễ hơn.');}else if(value.item)pick(value.item);};
 const needsRail=practice.step?.expect==='hang-coat'||!!practice.step?.expect.startsWith('outfit-'),needsDrawer=['fold-knit','lift-top','lift-middle','group-low'].includes(practice.step?.expect||'');
 const practiceAction=practice.step?.expect==='door-open'||needsRail&&!open?{label:'Mở cửa tủ mẫu',run:()=>setOpen(true)}:practice.step?.expect==='drawer-open'||needsDrawer&&!drawer[0]?{label:'Mở ngăn 1',run:()=>setDrawer(d=>[true,d[1]])}:handlingItem&&selected?.id!==handlingItem.id?{label:'Chọn '+handlingItem.name,run:()=>pick(handlingItem.id)}:practice.target.startsWith('item:')&&!practice.step?.choices?{label:'Chọn '+(source.items.find(p=>p.id===practice.target.slice(5))?.name||'món mẫu'),run:()=>pick(practice.target.slice(5))}:undefined;
 const sampleBoxVisible=practice.active&&(practice.state.id==='closet-season'||practice.state.id==='closet-store'&&practice.state.at>=5);
 const frame=useMemo(()=>({...pose,items:source.items,selectedId:selected?.id||'',practiceBox:sampleBoxVisible,boxOut,closedBox:practice.state.id==='closet-season',boxOpening:sampleBox.opening}),[pose,source.items,selected?.id,sampleBoxVisible,boxOut,practice.state.id,sampleBox.opening]);
 return <section className="wardrobe-figure" ref={card} aria-label="Tủ quần áo tương tác"><header className="ww-header"><div><span className="ww-kicker">TỦ NHỎ · GU RIÊNG</span><h3>Mở tủ, chọn món.</h3></div><button type="button" className="ww-icon-button" aria-label="Thêm món từ mô hình tủ quần áo" disabled={practice.active} onClick={onAdd}><Plus size={20}/></button></header>
  <div className="ww-summary"><span className={source.demo?'ww-demo':''}>{practice.active?'Đồ mẫu · Thực hành':source.demo?'Tủ mẫu':source.ready+' món sẵn sàng'}</span>{!practice.active&&<button type="button" onClick={onCloset}>Tủ đồ<ArrowUpRight size={14}/></button>}</div>
  <WardrobeViewport frame={frame} scope={scope} onAction={action} suspended={guideOpen}/>
  <ModelPracticeCoach kind="wardrobe" practice={practice} onStart={startPractice} onExit={exitPractice} onChoice={practiceChoice} suspended={guideOpen||!canTeach} action={practiceAction}/>
  {sampleBoxVisible&&<WardrobePracticeBox season={practice.state.id==='closet-season'} value={sampleBox} onChange={setSampleBox} pulled={boxOut} disabled={guideOpen||!canTeach} onPull={()=>{if(practice.state.id==='closet-season')setBoxOut(v=>!v);else practiceChoice(boxOut?'box-return':'box-pull');}}/>}
  {practice.active&&practice.state.done&&practice.state.id==='closet-season'&&onGuideTool&&<button className="ww-apply-box" type="button" onClick={()=>{const seed={opening:sampleBox.opening,name:sampleBox.name,note:'Nơi đặt đã thử trong mẫu: '+sampleBox.place+' · Lối mở: '+({top:'từ trên',front:'phía trước',side:'bên hông'})[sampleBox.opening],kind:'closed-box' as const};exitPractice();onGuideTool('season',seed);}}>Áp dụng nhãn hộp vào nơi cất của tôi</button>}
  <ModelPracticeReference kind="wardrobe" still={still} onOpenChange={setGuideOpen} onTool={target=>onGuideTool?target==='label'&&!source.demo&&selected?onCare?.(selected.id):onGuideTool(target as 'mix'|'closet'|'season'|'putaway'|'label'):onCloset()}/>
  <div className="ww-hardware" role="group" aria-label="Điều khiển tủ quần áo"><button type="button" className={practice.target==='door'?'mp-is-target':''} aria-pressed={open} onClick={()=>action({door:true})}><DoorOpen size={16}/>{open?'Đóng cửa':'Mở cửa'}</button>{[0,1].map(i=><button type="button" className={practice.target==='drawer-'+i?'mp-is-target':''} key={i} aria-pressed={drawer[i]} onClick={()=>action({drawer:i})}><Layers size={15}/>{'Ngăn '+(i+1)}</button>)}</div>
  {source.demo&&!practice.active&&<p className="ww-note">Đang xem tủ mẫu. Thêm món của bạn hoặc ghi món tương tự đang có.</p>}
  <div className="ww-filter" role="group" aria-label="Món trong mô hình tủ"><button type="button" aria-pressed={filter==='ready'} onClick={()=>{setFilter('ready');setPage(0);setSelectedId('');}}>Trong tủ <span>{source.demo?source.items.length:source.ready}</span></button><button type="button" aria-pressed={filter==='laundry'} onClick={()=>{setFilter('laundry');setPage(0);setSelectedId('');}}>Chờ chăm <span>{source.laundry}</span></button></div>
  {list.items.length?<><div className="ww-items">{list.items.map((item:Item)=>{const original=displayCatalog.find(p=>p.id===item.id)!;return <button type="button" className={practice.target==='item:'+item.id?'mp-is-target':''} key={item.id} aria-label={'Xem trong mô hình: '+item.name} aria-pressed={selected?.id===item.id} onClick={()=>pick(item.id)}><span className="ww-piece-art"><GarmentSketch piece={original}/></span><strong>{item.name}</strong></button>;})}</div>{list.pages>1&&<div className="ww-pages"><button type="button" aria-label="Nhóm món trước trong tủ" disabled={list.page===0} onClick={()=>{setPage(v=>Math.max(0,v-1));setSelectedId('');}}><ChevronLeft size={16}/></button><span>{list.page+1} / {list.pages}</span><button type="button" aria-label="Nhóm món tiếp theo trong tủ" disabled={list.page+1===list.pages} onClick={()=>{setPage(v=>v+1);setSelectedId('');}}><ChevronRight size={16}/></button></div>}</>:<p className="ww-empty">{filter==='laundry'?'Chưa có món được đánh dấu đang giặt.':'Đồ của bạn đang được chăm. Cất lại khi đã sẵn sàng.'}</p>}
  {!practice.active&&selected&&piece&&<div className="ww-selected" aria-live="polite"><div><span>{source.demo?'MÓN MẪU':selected.state==='ready'?'SẴN SÀNG ĐỂ MẶC':'CHỜ CHĂM THEO BẠN GHI'}</span><strong>{selected.name}</strong></div><div className="ww-actions">{source.demo?<button type="button" className="ww-primary" onClick={()=>changeState(selected,'ready')}><Plus size={15}/>Tôi có món tương tự</button>:selected.state==='ready'?<><button type="button" className="ww-primary" onClick={()=>onUse(piece)}><Shirt size={15}/>Phối món này<ArrowUpRight size={14}/></button><button type="button" aria-label={'Đưa đi giặt: '+selected.name} onClick={()=>changeState(selected,'laundry')}><WashingMachine size={17}/></button></>:<button type="button" className="ww-primary" disabled={!onCare} onClick={()=>onCare?.(selected.id)}><Check size={15}/>Kiểm tra & chăm món</button>}</div></div>}
 </section>;
}
