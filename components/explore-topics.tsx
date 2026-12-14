'use client';
import type {ReactNode} from 'react';
import type {EXPLORE_EDITORIAL} from '../content/explore-catalog';
import type {ExploreTopic} from '../lib/explore-topics';

type Editorial=typeof EXPLORE_EDITORIAL[number];

export function ExploreTopicHero({topic}:{topic:ExploreTopic}){
 return <div className={'ex-topic-hero ex-topic-'+topic.tone}><span><strong>{topic.name}</strong><small>{topic.note}</small></span><img src={topic.art} alt="" width={160} height={160}/></div>;
}

export function ExploreRow({image,alt='',label,title,onOpen,action,open='Mở '}:{image:string;alt?:string;label:string;title:string;onOpen:()=>void;action?:ReactNode;open?:string}){
 return <article className="ex-row"><button type="button" className="ex-row-open" aria-label={open+title} onClick={onOpen}><img src={image} alt={alt} width={88} height={88} loading="lazy"/><span><small>{label}</small><strong>{title}</strong></span></button>{action}</article>;
}

export function ExploreEditorialRow({item,onOpen,action}:{item:Editorial;onOpen:()=>void;action?:ReactNode}){
 return <ExploreRow image={item.image} alt={item.alt} label={`${item.topic}, bài viết ngắn`} title={item.title} onOpen={onOpen} action={action} open="Đọc "/>;
}
