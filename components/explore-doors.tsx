'use client';
import type {ReactNode} from 'react';
import {ArrowUpRight,LockKeyhole,MessageCircle} from 'lucide-react';
import {topicChips} from '../lib/explore-topics';
import {COMMUNITY_OPEN,LOCKED_LABEL,PLAY_LABEL} from '../lib/launch-locks';

export type ExploreDoor='read'|'videos'|'podcasts'|'play'|'community';
/** Hình trên bốn ô Đọc, Xem, Nghe, Chơi; thẻ nhỏ ở trang 2 của Màn hình chính dùng lại đúng hình đó (components/explore-widget.tsx). */
export const DOOR_ART={read:'/house-assets/desk.webp',watch:'/meal-assets/coffee.webp',listen:'/assets/mood-cloud.webp',play:'/assets/play-kite.webp'} as const;

const Arrow=()=><span className="ex-door-arrow" aria-hidden="true"><ArrowUpRight size={17}/></span>;

/** Bảng tin: four large doors, one wide door for the community, then topics. Ô Chơi chưa có gì bên trong: bấm vào thấy trang ghi PLAY_LABEL. Khi khoá (lib/launch-locks.ts), Góc cộng đồng là ô có khoá, không bấm được. */
export function ExploreDoors({reads,videos,podcasts,avatars,onPick,opened}:{reads:number;videos:number;podcasts:number;avatars:ReactNode[];onPick:(door:ExploreDoor)=>void;/** Thẻ đang mở ra tại chỗ, đứng thay bốn ô trên. Chỉ có ở trang 2 của Màn hình chính. */opened?:ReactNode}){
 return <div className="ex-doors" data-opened={opened?true:undefined}>{opened}
  <button type="button" className="ex-door ex-door-read" onClick={()=>onPick('read')}><img src={DOOR_ART.read} alt="" width={300} height={140} loading="lazy"/><span className="ex-door-copy"><strong>Đọc</strong><small>{reads} bài viết ngắn</small></span><Arrow/></button>
  <button type="button" className="ex-door ex-door-watch" onClick={()=>onPick('videos')}><img src={DOOR_ART.watch} alt="" width={300} height={140} loading="lazy"/><span className="ex-door-copy"><strong>Xem</strong><small>{videos} video mẹo hay</small></span><Arrow/></button>
  <button type="button" className="ex-door ex-door-listen" onClick={()=>onPick('podcasts')}><img src={DOOR_ART.listen} alt="" width={150} height={150} loading="lazy"/><span className="ex-door-copy"><strong>Nghe</strong><small>{podcasts} tập podcast</small></span><Arrow/></button>
  <button type="button" className="ex-door ex-door-play" onClick={()=>onPick('play')}><img src={DOOR_ART.play} alt="" width={150} height={150} loading="lazy"/><span className="ex-door-copy"><strong>Chơi</strong><span className="ex-door-soon"><LockKeyhole size={12} aria-hidden="true"/>{PLAY_LABEL}</span></span><Arrow/></button>
  {COMMUNITY_OPEN?<button type="button" className="ex-door ex-door-story" onClick={()=>onPick('community')}><img src="/assets/mood-friends.webp" alt="" width={156} height={156} loading="lazy"/><span className="ex-door-story-copy"><strong>Kể và đọc</strong><small>Chuyện đời thường từ mọi người trong Góc cộng đồng</small><span className="ex-door-faces">{avatars.length?avatars:<span className="ex-door-face-empty"><MessageCircle size={16}/></span>}</span></span></button>
  :<div className="ex-door ex-door-story is-soon"><img src="/assets/mood-friends.webp" alt="" width={156} height={156} loading="lazy"/><span className="ex-door-story-copy"><span><strong>Góc cộng đồng</strong><small>Kể chuyện, kết nối bạn bè và lập nhóm</small></span><span className="ex-door-status"><span className="ex-door-face-empty" aria-hidden="true"><MessageCircle size={17}/></span><span className="ex-door-soon"><LockKeyhole size={14} aria-hidden="true"/>{LOCKED_LABEL}</span></span></span></div>}
 </div>;
}

export function ExploreTopicChips({onPick}:{onPick:(name:string)=>void}){
 return <section className="ex-topic-chips" aria-label="Chọn theo chủ đề"><h3>Hoặc chọn theo chủ đề</h3><div>{topicChips().map(topic=><button key={topic.name} type="button" onClick={()=>onPick(topic.name)}><img src={topic.art} alt="" width={32} height={32} loading="lazy"/>{topic.name}</button>)}</div></section>;
}
