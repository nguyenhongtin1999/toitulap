'use client';
import type {ReactNode} from 'react';
import {ArrowUpRight,Headphones,Play} from 'lucide-react';
import type {EXPLORE_EDITORIAL,EXPLORE_PODCASTS,EXPLORE_VIDEOS} from '../content/explore-catalog';

type Editorial=typeof EXPLORE_EDITORIAL[number];
type Video=typeof EXPLORE_VIDEOS[number];
type Podcast=typeof EXPLORE_PODCASTS[number];

export function ExploreEditorialCard({item,onOpen,action,featured=false}:{item:Editorial;onOpen:()=>void;action?:ReactNode;featured?:boolean}){
 return <article className={'ex-editorial'+(featured?' ex-editorial-featured':'')}><header><span className="ex-avatar ex-brand"><img src="/co-vang-head-v1.webp" alt="" width={35} height={35}/></span><div><strong>Tôi Tự Lập</strong><small>Ban biên tập · {item.topic}</small></div>{action}</header><button type="button" className="ex-editorial-open" aria-label={'Đọc '+item.title} onClick={onOpen}><div className="ex-editorial-image"><img src={item.image} alt={item.alt} width={380} height={205} loading="lazy"/><span>{item.topic}</span></div><div className="ex-editorial-copy"><h4>{item.title}</h4><p>{item.intro}</p><span>Đọc và thử ngay<ArrowUpRight size={15}/></span></div></button></article>;
}

export function ExploreVideoCard({item,onOpen,action}:{item:Video;onOpen:()=>void;action?:ReactNode}){
 return <article className="ex-video"><button type="button" className="ex-video-open" aria-label={'Mở video '+item.title} onClick={onOpen}><div className="ex-video-art"><img src={item.image} alt={item.alt} width={180} height={190} loading="lazy"/><span className="ex-play"><Play size={18} fill="currentColor"/></span><small>{item.topic}</small></div><h4>{item.title}</h4><p>{item.creator}</p></button>{action}</article>;
}

export function ExplorePodcastCard({item,onOpen,action}:{item:Podcast;onOpen:()=>void;action?:ReactNode}){
 return <article className="ex-podcast"><button type="button" className="ex-podcast-open" aria-label={'Mở podcast '+item.episode} onClick={onOpen}><span className="ex-podcast-art"><img src={item.image} alt={item.alt} width={80} height={88} loading="lazy"/><Headphones size={22}/></span><span><small>{item.tag} · {item.creator}</small><strong>{item.name}</strong><em>{item.episode}</em></span><span className="ex-podcast-play"><Play size={15} fill="currentColor"/></span></button>{action}</article>;
}
