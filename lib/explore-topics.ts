import {EXPLORE_EDITORIAL,EXPLORE_PODCASTS,EXPLORE_VIDEOS} from '../content/explore-catalog.ts';
import {COMMUNITY_OPEN} from './launch-locks.ts';
import {COMMUNITY_TOPICS} from './explore-feed.mjs';
import {inSeason} from './explore-season.ts';
import {dayKey} from './habits.ts';

/** Mỗi chủ đề một túi. Bảy chủ đề của Góc cộng đồng luôn có mặt ở đây, để bài đăng nào cũng có chỗ. Túi Tết đứng đầu và chỉ bày trong mùa (lib/explore-season.ts). */
export const EXPLORE_TOPICS=[
 {name:'Tết',note:'Đủ đầy, đỡ lo',art:'/explore-topics/tet.webp',tone:'tet'},
 {name:'Bữa ăn',note:'Nấu gọn, ăn đủ',art:'/explore-topics/meal.webp',tone:'meal'},
 {name:'Nhà cửa',note:'Gọn từng góc',art:'/explore-topics/home.webp',tone:'home'},
 {name:'Tiền bạc',note:'Chi tiêu chủ động',art:'/explore-topics/money.webp',tone:'money'},
 {name:'Ở ghép',note:'Sống chung êm',art:'/explore-topics/share.webp',tone:'share'},
 {name:'Tâm trạng',note:'Chậm lại một nhịp',art:'/explore-topics/mood.webp',tone:'mood'},
 {name:'Nếp sống',note:'Ngày có nhịp',art:'/explore-topics/rhythm.webp',tone:'rhythm'},
 {name:'Chuyện tự lập',note:'Lần đầu tự làm',art:'/explore-topics/first.webp',tone:'first'},
 {name:'Đi làm',note:'Lương, ca, hợp đồng',art:'/explore-topics/work.webp',tone:'work'},
 {name:'Sức khoẻ',note:'Chăm mình mỗi ngày',art:'/explore-topics/health.webp',tone:'health'},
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

/** Nút chủ đề trên Bảng tin vào ngày `today`. Chủ đề chưa có bài, video hay podcast nào thì chưa hiện khi Góc cộng đồng còn khoá; hết mùa thì túi Tết cất đi. */
export const topicChips=(today=dayKey(new Date())):readonly ExploreTopic[]=>EXPLORE_TOPICS.filter(topic=>inSeason(topic.name,today)&&(COMMUNITY_OPEN||Object.values(exploreTopicContent(topic.name)).some(list=>list.length>0)));
/** Chủ đề này có bài đăng của cộng đồng hay không: Đi làm, Sức khoẻ và Tết chỉ có nội dung của app. */
export const hasPosts=(name:string)=>COMMUNITY_TOPICS.includes(name);
