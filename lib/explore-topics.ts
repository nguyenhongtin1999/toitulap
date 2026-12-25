import {EXPLORE_EDITORIAL,EXPLORE_PODCASTS,EXPLORE_VIDEOS} from '../content/explore-catalog.ts';
import {COMMUNITY_OPEN} from './launch-locks.ts';

/** One tile per community topic, so a post's topic always has a place to live. */
export const EXPLORE_TOPICS=[
 {name:'Bữa ăn',note:'Nấu gọn, ăn đủ',art:'/explore-topics/meal.webp',tone:'meal'},
 {name:'Nhà cửa',note:'Gọn từng góc',art:'/explore-topics/home.webp',tone:'home'},
 {name:'Tiền bạc',note:'Chi tiêu chủ động',art:'/explore-topics/money.webp',tone:'money'},
 {name:'Ở ghép',note:'Sống chung êm',art:'/explore-topics/share.webp',tone:'share'},
 {name:'Tâm trạng',note:'Chậm lại một nhịp',art:'/explore-topics/mood.webp',tone:'mood'},
 {name:'Nếp sống',note:'Ngày có nhịp',art:'/explore-topics/rhythm.webp',tone:'rhythm'},
 {name:'Chuyện tự lập',note:'Lần đầu tự làm',art:'/explore-topics/first.webp',tone:'first'},
] as const;
export type ExploreTopic=typeof EXPLORE_TOPICS[number];

export const findExploreTopic=(name:string|null|undefined)=>EXPLORE_TOPICS.find(topic=>topic.name===name)||null;

export function exploreTopicContent(name:string){
 return {
  editorial:EXPLORE_EDITORIAL.filter(item=>item.topic===name),
  videos:EXPLORE_VIDEOS.filter(item=>item.topic===name),
  podcasts:EXPLORE_PODCASTS.filter(item=>item.topic===name),
 };
}

/** Nút chủ đề trên Bảng tin. Khi Góc cộng đồng còn khoá, chủ đề chưa có bài, video hay podcast nào thì chưa hiện. */
export const EXPLORE_TOPIC_CHIPS=EXPLORE_TOPICS.filter(topic=>COMMUNITY_OPEN||Object.values(exploreTopicContent(topic.name)).some(list=>list.length>0));
