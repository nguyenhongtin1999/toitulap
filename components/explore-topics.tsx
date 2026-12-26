'use client';
import type {ReactNode} from 'react';
import type {EXPLORE_EDITORIAL} from '../content/explore-catalog';
import {findExploreTopic} from '../lib/explore-topics';

type Editorial=typeof EXPLORE_EDITORIAL[number];

/** Tên chủ đề kèm hình nhỏ của chủ đề đó, cùng hình với nút chủ đề ở Bảng tin. */
export function ExploreTopicMark({name}:{name:string}){
 const topic=findExploreTopic(name);
 return <span className="ex-mark">{topic&&<img src={topic.art} alt="" width={24} height={24} loading="lazy"/>}{name}</span>;
}

export function ExploreRow({image,alt='',label,title,onOpen,action,open='Mở '}:{image:string;alt?:string;label:string;title:string;onOpen:()=>void;action?:ReactNode;open?:string}){
 return <article className="ex-row"><button type="button" className="ex-row-open" aria-label={open+title} onClick={onOpen}><img src={image} alt={alt} width={96} height={96} loading="lazy"/><span><strong>{title}</strong><small>{label}</small></span></button>{action}</article>;
}

export function ExploreEditorialRow({item,onOpen,action}:{item:Editorial;onOpen:()=>void;action?:ReactNode}){
 return <ExploreRow image={item.image} alt={item.alt} label={`${item.steps.length} bước nhỏ`} title={item.title} onOpen={onOpen} action={action} open="Đọc "/>;
}
