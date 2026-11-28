'use client';
import {useEffect,useId,useRef,useState,type CSSProperties,type MouseEvent,type PointerEvent} from 'react';
import {FileArchive,Layers,Plus,Sparkles,Pin} from 'lucide-react';
import type {CollectionFolder} from '../lib/collections';
import {COLLECTION_GROUPS,collectionPresentation} from '../lib/collection-presentation.mjs';
import {COLLECTION_ICON_OPTIONS} from '../lib/collection-icons';
import {collectionCoverImages} from '../lib/collections-records.mjs';
const colors:Record<string,string>={butter:'#f4d56f',rose:'#eca9bc',sage:'#bad8aa',sky:'#b1d8ed',lilac:'#c7bde9',peach:'#efc09f',smoke:'#bad5cb',cobalt:'#afcefa',coral:'#ffc3a8',pearl:'#e3e3eb',graphite:'#c4c7d0',mint:'#a9e1cb',teal:'#a1d8da',navy:'#a6badb',periwinkle:'#b6bff3',mauve:'#d1afd5',terracotta:'#ddb29f',sand:'#e4d6bc'};
const path='M .024 .433 C .012 .354 .049 .299 .116 .299 L .257 .299 C .302 .299 .322 .32 .347 .367 C .369 .409 .395 .424 .444 .424 L .891 .424 C .966 .424 .993 .481 .978 .566 L .939 .868 C .93 .948 .895 .979 .819 .979 L .164 .979 C .073 .979 .043 .947 .036 .871 Z';
export function CollectionFolderArt({folder,images=[],motionRef,variant='saved'}:{folder:Pick<CollectionFolder,'sticker'|'color'|'cover'>&Partial<Pick<CollectionFolder,'name'|'presentation'|'items'|'covers'>>;images?:string[];motionRef?:React.RefObject<HTMLDivElement|null>;variant?:'saved'|'create'}){
  const id='collection-pocket-'+useId().replace(/[^a-zA-Z0-9]/g,''),Icon=COLLECTION_ICON_OPTIONS[folder.sticker]?.Icon||Sparkles;
  const presentation=collectionPresentation(folder),creating=variant==='create',BadgeIcon=creating?Plus:presentation==='files'?FileArchive:presentation==='cards'?Layers:Icon;
  const typeLabel=creating?'Tạo mới':COLLECTION_GROUPS.find(group=>group.id===presentation)?.short||'Ảnh';
  const photos=[...new Set([...collectionCoverImages(folder),...images].filter(Boolean))].slice(0,3);
  if(photos.length)while(photos.length<3)photos.push(photos[photos.length-1]);
  return <div className="cf-folder" data-presentation={presentation} data-material={folder.color} data-create={creating||undefined} ref={motionRef} style={{'--cf-sticker':creating?colors.butter:colors[folder.color]||colors.butter,'--cf-clip':`url(#${id})`} as CSSProperties} aria-hidden="true">
    <svg className="cf-defs"><defs><clipPath id={id} clipPathUnits="objectBoundingBox"><path d={path}/></clipPath></defs></svg>
    <div className="cf-back"/>
    <div className="cf-insert-back"/>
    {creating&&<div className="cf-create-insert"><span className="cf-create-swatches"><i/><i/><i/></span><span className="cf-create-lines"><i/><i/></span></div>}
    {!creating&&presentation==='photos'&&[0,1,2].map(index=><div className={'cf-photo cf-photo-'+index} key={index}>{photos[index]?<img src={photos[index]} alt="" draggable="false" loading="lazy"/>:<span><Icon size={26}/></span>}</div>)}
    {!creating&&presentation==='documents'&&[0,1].map(index=><div className={'cf-paper cf-paper-'+index} key={index}><i className="cf-paper-fold"/><span className="cf-paper-lines"><i/><i/><i/><i/></span></div>)}
    {!creating&&presentation==='cards'&&<div className="cf-card-stack">{[0,1,2].map(index=><div className={'cf-color-card cf-color-card-'+index} key={index}>{index===1&&<span>Aa</span>}</div>)}</div>}
    {!creating&&presentation==='notes'&&[0,1,2].map(index=><div className={'cf-note cf-note-'+index} key={index}><i className="cf-note-tape"/><span><i/><i/><i/></span>{index===2&&<Sparkles/>}</div>)}
    {!creating&&presentation==='files'&&[0,1].map(index=><div className={'cf-paper cf-paper-'+index+' cf-file-sheet'} key={index}><i className="cf-paper-fold"/><FileArchive/><span className="cf-paper-lines"><i/><i/><i/></span></div>)}
    <div className="cf-pocket">
    <div className="cf-front"/>
    <svg className="cf-rim" viewBox="0 0 1 1" preserveAspectRatio="none"><path d={path}/></svg>
    <span className="cf-kind-label">{typeLabel}</span>
    <span className="cf-sticker"><BadgeIcon strokeWidth={1.65}/></span>
    </div>
  </div>;
}
export function NewCollectionTile({label='Bộ sưu tập mới',detail,onCreate}:{label?:string;detail?:string;onCreate:()=>void}){
  const {ref,move,reset,open,opening}=useFolderMotion(onCreate);
  return <button type="button" className="cs-tile cs-new-tile" data-opening={opening||undefined} aria-disabled={opening||undefined} onClick={open} onPointerMove={move} onPointerLeave={reset} onBlur={reset}><CollectionFolderArt folder={{color:'pearl',sticker:'sparkles',cover:''}} variant="create" motionRef={ref}/><strong>{label}</strong>{detail&&<small>{detail}</small>}</button>;
}
export function CollectionStarterTile({folder,label,detail,onOpen}:{folder:Parameters<typeof CollectionFolderArt>[0]['folder'];label:string;detail:string;onOpen:(button:HTMLButtonElement)=>void}){
  const {ref,move,reset,open,opening}=useFolderMotion(onOpen);
  return <button type="button" className="cs-style-starter" data-opening={opening||undefined} aria-disabled={opening||undefined} onClick={open} onPointerMove={move} onPointerLeave={reset} onBlur={reset}><CollectionFolderArt folder={folder} motionRef={ref}/><span>{label}<small>{detail}</small></span></button>;
}
function reducedFolderMotion(){return matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.reduceMotion==='true';}
function useFolderMotion(onOpen:(button:HTMLButtonElement)=>void){
  const ref=useRef<HTMLDivElement|null>(null),motion=useRef({x:0,y:0,vx:0,vy:0,tx:0,ty:0,at:0,frame:0});
  const [opening,setOpening]=useState(false),pending=useRef<ReturnType<typeof setTimeout>|null>(null),action=useRef(onOpen);action.current=onOpen;
  useEffect(()=>()=>{if(pending.current!==null)clearTimeout(pending.current);cancelAnimationFrame(motion.current.frame);},[]);
  const animate=(at:number)=>{
    const node=ref.current,m=motion.current;if(!node){m.frame=0;return;}
    const dt=Math.min((at-(m.at||at-16))/1000,.032);m.at=at;
    m.vx+=((m.tx-m.x)*240-m.vx*22)*dt;m.vy+=((m.ty-m.y)*240-m.vy*22)*dt;m.x+=m.vx*dt;m.y+=m.vy*dt;
    node.style.setProperty('--cf-rx',m.x+'deg');node.style.setProperty('--cf-ry',m.y+'deg');
    if(Math.abs(m.x-m.tx)+Math.abs(m.y-m.ty)+Math.abs(m.vx)+Math.abs(m.vy)>.03)m.frame=requestAnimationFrame(animate);else{m.frame=0;m.at=0;}
  };
  const aim=(x:number,y:number)=>{
    if(typeof window==='undefined'||reducedFolderMotion())return;
    const m=motion.current;m.tx=x;m.ty=y;if(!m.frame)m.frame=requestAnimationFrame(animate);
  };
  const move=(event:PointerEvent<HTMLButtonElement>)=>{if(event.pointerType==='touch'||pending.current!==null)return;const r=event.currentTarget.getBoundingClientRect();aim(-((event.clientY-r.top)/r.height-.5)*6,((event.clientX-r.left)/r.width-.5)*8);};
  const open=(event:MouseEvent<HTMLButtonElement>)=>{
    const button=event.currentTarget;
    if(pending.current!==null||button.closest('.cs-workspace')?.querySelector('[data-opening=true]'))return;
    if(reducedFolderMotion()){action.current(button);return;}
    aim(0,0);setOpening(true);
    // Match the reference's 170 ms opening cue before mounting the next view.
    pending.current=setTimeout(()=>{pending.current=null;setOpening(false);if(button.isConnected&&!button.closest('[inert]'))action.current(button);},170);
  };
  return {ref,move,reset:()=>aim(0,0),open,opening};
}
export function CollectionTile({folder,images,detail,onOpen}:{folder:CollectionFolder;images?:string[];detail:string;onOpen:(button:HTMLButtonElement)=>void}){
  const {ref,move,reset,open,opening}=useFolderMotion(onOpen);
  return <button type="button" className="cs-tile" data-folder-id={folder.id} data-opening={opening||undefined} aria-disabled={opening||undefined} onClick={open} onPointerMove={move} onPointerLeave={reset} onBlur={reset} aria-label={'Mở bộ sưu tập '+folder.name}>
    <CollectionFolderArt folder={folder} images={images} motionRef={ref}/>
    <strong>{folder.pinned&&<Pin size={12}/>}<span>{folder.name}</span></strong><small>{detail}</small>
  </button>;
}
