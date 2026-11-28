'use client';

import {useCallback,useEffect,useRef,useState} from 'react';
import {Image as ImageIcon,LayoutGrid,Layers3,LockKeyhole,Sparkles,Users} from 'lucide-react';
import type {ProfileTab} from '../lib/profile-community';

const tabs=[
  {id:'posts',label:'Khoảnh khắc',Icon:Sparkles},
  {id:'space',label:'Không gian',Icon:LayoutGrid},
  {id:'photos',label:'Ảnh',Icon:ImageIcon},
  {id:'notes',label:'Ghi chép',Icon:LockKeyhole},
  {id:'about',label:'Về tôi',Icon:Users},
] as const;

export function ProfileNavigation({value,onChange}:{value:ProfileTab;onChange:(value:ProfileTab)=>void}){
  const strip=useRef<HTMLDivElement>(null);
  const [edges,setEdges]=useState({left:false,right:false});
  const syncEdges=useCallback(()=>{
    const element=strip.current;if(!element)return;
    const left=element.scrollLeft>2,right=element.scrollWidth-element.clientWidth-element.scrollLeft>2;
    setEdges(previous=>previous.left===left&&previous.right===right?previous:{left,right});
  },[]);
  useEffect(()=>{
    const element=strip.current;if(!element)return;
    const observer=new ResizeObserver(syncEdges);
    observer.observe(element);Array.from(element.children).forEach(child=>observer.observe(child));
    syncEdges();return()=>observer.disconnect();
  },[syncEdges]);
  useEffect(()=>{
    const element=strip.current,selected=element?.querySelector<HTMLButtonElement>('[aria-selected=true]');
    if(!element||!selected)return;
    const start=selected.offsetLeft,end=start+selected.offsetWidth,left=element.scrollLeft;
    // Reveal the selected tab horizontally without moving the profile's vertical scroll.
    if(start<left+12)element.scrollTo({left:Math.max(0,start-12),behavior:'instant'});
    else if(end>left+element.clientWidth-12)element.scrollTo({left:end-element.clientWidth+12,behavior:'instant'});
    syncEdges();
  },[value,syncEdges]);
  return <div className="ps-tabs-wrap" data-left={edges.left} data-right={edges.right}>
    <div className="pr-tabs ps-tabs" ref={strip} role="tablist" aria-label="Nội dung trang cá nhân" aria-orientation="horizontal" onScroll={syncEdges}>
      {tabs.map((item,index)=><button type="button" role="tab" id={'profile-tab-'+item.id} aria-controls={'profile-panel-'+item.id} aria-selected={value===item.id} tabIndex={value===item.id?0:-1} key={item.id} onClick={()=>onChange(item.id)} onKeyDown={event=>{
        let next=index;
        if(event.key==='ArrowRight')next=(index+1)%tabs.length;
        else if(event.key==='ArrowLeft')next=(index+tabs.length-1)%tabs.length;
        else if(event.key==='Home')next=0;
        else if(event.key==='End')next=tabs.length-1;
        else return;
        event.preventDefault();onChange(tabs[next].id);
        strip.current?.querySelector<HTMLButtonElement>('#profile-tab-'+tabs[next].id)?.focus({preventScroll:true});
      }}><item.Icon size={16} aria-hidden="true"/>{item.label}</button>)}
    </div>
  </div>;
}

export function ProfileMomentFilter({privateOnly,onChange}:{privateOnly:boolean;onChange:(value:boolean)=>void}){
  return <div className="ps-feed-filters ps-audience-filter" role="group" aria-label="Lọc khoảnh khắc">
    <button type="button" aria-pressed={!privateOnly} title="Hiển thị tất cả khoảnh khắc của bạn" onClick={()=>onChange(false)}><Layers3 size={14} aria-hidden="true"/><span>Tất cả</span></button>
    <button type="button" aria-pressed={privateOnly} title="Chỉ hiển thị khoảnh khắc riêng tư" onClick={()=>onChange(true)}><LockKeyhole size={14} aria-hidden="true"/><span>Chỉ mình tôi</span></button>
  </div>;
}
