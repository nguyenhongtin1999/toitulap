'use client';
import type {ReactNode} from 'react';
import {ArrowUpRight,Play} from 'lucide-react';
import {ExploreTopicMark} from './explore-topics';
import {lasting} from '../lib/explore-media';
import type {ExploreEditorial as Editorial,ExplorePodcast as Podcast,ExploreVideo as Video} from '../content/explore-catalog';

/* Bài viết màu vàng, video màu xanh đêm, podcast màu tím: đúng màu ba ô Đọc, Xem, Nghe, nằm ở trang nào cũng vậy. */
export function ExploreEditorialCard({item,onOpen,action}:{item:Editorial;onOpen:()=>void;action?:ReactNode}){
 return <article className="ex-editorial"><button type="button" className="ex-editorial-open" aria-label={'Đọc '+item.title} onClick={onOpen}><span className="ex-editorial-image"><img src={item.image} alt={item.alt} width={380} height={205} loading="lazy"/></span><span className="ex-editorial-copy"><ExploreTopicMark name={item.topic}/><strong className="ex-card-title">{item.title}</strong><span>{item.intro}</span></span><span className="ex-card-foot"><small>{item.steps.length} bước nhỏ</small><i className="ex-go" aria-hidden="true"><ArrowUpRight size={20}/></i></span></button>{action}</article>;
}

export function ExploreVideoCard({item,onOpen,action}:{item:Video;onOpen:()=>void;action?:ReactNode}){
 return <article className="ex-video"><button type="button" className="ex-video-open" aria-label={'Mở video '+item.title} onClick={onOpen}><span className="ex-video-art"><img src={item.image} alt={item.alt} width={380} height={214} loading="lazy"/><i className="ex-play" aria-hidden="true"><Play size={22} fill="currentColor"/></i></span><span className="ex-video-copy"><strong className="ex-card-title">{item.title}</strong><small>{item.creator}, {lasting(item.minutes)}</small></span></button>{action}</article>;
}

export function ExplorePodcastCard({item,onOpen,action}:{item:Podcast;onOpen:()=>void;action?:ReactNode}){
 return <article className="ex-podcast"><button type="button" className="ex-podcast-open" aria-label={'Mở podcast '+item.episode} onClick={onOpen}><span className="ex-podcast-art"><img src={item.image} alt={item.alt} width={96} height={96} loading="lazy"/><i className="ex-podcast-play" aria-hidden="true"><Play size={17} fill="currentColor"/></i></span><span className="ex-podcast-copy"><strong className="ex-card-title">{item.episode}</strong><small>{item.name}, {lasting(item.minutes)}</small></span></button>{action}</article>;
}
