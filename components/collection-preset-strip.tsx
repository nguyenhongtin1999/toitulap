'use client';
import {useEffect,useRef} from 'react';
import {COLLECTION_PRESETS} from '../lib/collections';
import {COLLECTION_ICON_OPTIONS} from '../lib/collection-icons';

export function CollectionPresetStrip({selected,onSelect}:{selected?:number;onSelect:(index:number)=>void}){
  const track=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const node=track.current,button=selected===undefined?null:node?.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
    if(node&&button)node.scrollLeft=button.offsetLeft-(node.clientWidth-button.offsetWidth)/2;
  },[selected]);
  return <div className="cs-preset-choices"><span>Bắt đầu từ mẫu</span><div className="cs-preset-scroll" ref={track} role="group" aria-label="Mẫu bộ sưu tập, cuộn ngang" onKeyDown={event=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
    const buttons=Array.from(track.current?.querySelectorAll<HTMLButtonElement>('button')||[]),current=buttons.indexOf(event.target as HTMLButtonElement);
    if(current<0)return;
    event.preventDefault();const index=event.key==='Home'?0:event.key==='End'?buttons.length-1:Math.max(0,Math.min(buttons.length-1,current+(event.key==='ArrowRight'?1:-1)));
    buttons[index]?.focus();buttons[index]?.scrollIntoView({block:'nearest',inline:'center',behavior:'instant'});
  }}>{COLLECTION_PRESETS.map((value,index)=>{const {Icon}=COLLECTION_ICON_OPTIONS[value.sticker];return <button type="button" key={value.name} title={value.description} aria-pressed={selected===index} onClick={()=>onSelect(index)}><Icon size={14} aria-hidden="true"/>{value.name}</button>;})}</div></div>;
}
