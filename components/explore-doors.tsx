'use client';
import type {ReactNode} from 'react';
import {ArrowUpRight,MessageCircle} from 'lucide-react';
import {EXPLORE_TOPICS} from '../lib/explore-topics';

export type ExploreDoor='read'|'videos'|'podcasts'|'games'|'community';

const Arrow=()=><span className="ex-door-arrow" aria-hidden="true"><ArrowUpRight size={17}/></span>;

/** Bảng tin: four large doors, one wide door for the community, then topics. */
export function ExploreDoors({reads,videos,podcasts,avatars,onPick}:{reads:number;videos:number;podcasts:number;avatars:ReactNode[];onPick:(door:ExploreDoor)=>void}){
 return <div className="ex-doors">
  <button type="button" className="ex-door ex-door-read" onClick={()=>onPick('read')}><img src="/house-assets/desk.webp" alt="" width={300} height={140} loading="lazy"/><span className="ex-door-copy"><strong>Đọc</strong><small>{reads} bài viết ngắn</small></span><Arrow/></button>
  <button type="button" className="ex-door ex-door-watch" onClick={()=>onPick('videos')}><img src="/meal-assets/coffee.webp" alt="" width={300} height={140} loading="lazy"/><span className="ex-door-copy"><strong>Xem</strong><small>{videos} video mẹo hay</small></span><Arrow/></button>
  <button type="button" className="ex-door ex-door-listen" onClick={()=>onPick('podcasts')}><img src="/assets/mood-cloud.webp" alt="" width={150} height={150} loading="lazy"/><span className="ex-door-copy"><strong>Nghe</strong><small>{podcasts} tập podcast</small></span><Arrow/></button>
  <button type="button" className="ex-door ex-door-play" onClick={()=>onPick('games')}><span className="ex-door-bubbles" aria-hidden="true"><i/><i/><i/><i/></span><span className="ex-door-copy"><strong>Chơi</strong><small>2 mini game</small></span><Arrow/></button>
  <button type="button" className="ex-door ex-door-story" onClick={()=>onPick('community')}><img src="/assets/mood-friends.webp" alt="" width={156} height={156} loading="lazy"/><span className="ex-door-story-copy"><strong>Kể và đọc</strong><small>Chuyện đời thường từ mọi người trong Góc cộng đồng</small><span className="ex-door-faces">{avatars.length?avatars:<span className="ex-door-face-empty"><MessageCircle size={16}/></span>}</span></span></button>
 </div>;
}

export function ExploreTopicChips({onPick}:{onPick:(name:string)=>void}){
 return <section className="ex-topic-chips" aria-label="Chọn theo chủ đề"><h3>Hoặc chọn theo chủ đề</h3><div>{EXPLORE_TOPICS.map(topic=><button key={topic.name} type="button" onClick={()=>onPick(topic.name)}><img src={topic.art} alt="" width={32} height={32} loading="lazy"/>{topic.name}</button>)}</div></section>;
}
