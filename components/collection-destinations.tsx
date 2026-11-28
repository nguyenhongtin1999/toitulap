'use client';
import {Check} from 'lucide-react';
import {CollectionFolderArt} from './collection-folder';
import {collectionDestinationMatch,collectionDestinations} from '../lib/collection-presentation.mjs';
import type {CollectionFolder,CollectionSource} from '../lib/collections';

export function CollectionDestinations({folders,source,selected,onSelect,blocked=()=>'',label='Chọn bộ sưu tập'}:{folders:CollectionFolder[];source:CollectionSource;selected:string;onSelect:(id:string)=>void;blocked?:(folder:CollectionFolder)=>string;label?:string}){
  const ordered=collectionDestinations(folders,source) as CollectionFolder[];
  return <div className="cs-destinations" role="radiogroup" aria-label={label}>{ordered.map(folder=>{
    const reason=blocked(folder),matches=collectionDestinationMatch(folder,source);
    return <button key={folder.id} type="button" role="radio" aria-checked={selected===folder.id} disabled={!!reason} onClick={()=>onSelect(folder.id)} onKeyDown={event=>{
      if(!['ArrowDown','ArrowUp','ArrowRight','ArrowLeft','Home','End'].includes(event.key))return;
      event.preventDefault();const available=ordered.filter(value=>!blocked(value)),index=available.findIndex(value=>value.id===folder.id);
      const next=event.key==='Home'?0:event.key==='End'?available.length-1:(index+(['ArrowDown','ArrowRight'].includes(event.key)?1:-1)+available.length)%available.length;
      if(available[next]){onSelect(available[next].id);event.currentTarget.parentElement?.querySelector<HTMLButtonElement>(`button[data-folder-id="${available[next].id}"]`)?.focus();}
    }} data-folder-id={folder.id}>
      <span className="cs-destination-art"><CollectionFolderArt folder={folder}/></span><span><strong>{folder.name}</strong><small>{reason||folder.items.length+' mục'}{!reason&&matches&&<em>Phù hợp</em>}</small></span><i>{selected===folder.id&&<Check size={14}/>}</i>
    </button>;
  })}</div>;
}
