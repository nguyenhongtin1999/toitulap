// Khám phá · Nội dung thẻ chia sẻ của từng món. Phần vẽ ở lib/explore-card.ts, link riêng ở lib/explore-links.ts.
import {EXPLORE_EDITORIAL,EXPLORE_PODCASTS,EXPLORE_VIDEOS} from '../content/explore-catalog.ts';
import {FINDS} from '../content/explore-finds.ts';
import {MEDIA} from '../content/explore-media.ts';
import type {Guide} from '../content/guides.ts';
import type {LibraryArticle} from '../content/library-articles.ts';
import {CALCS,runCalc,shortBig,startValues,type Calc,type CalcId} from './explore-calcs.ts';
import {formOf} from './explore-finds.ts';
import {findExploreTopic} from './explore-topics.ts';
import {LIBRARY_LOOK,guideLook} from './explore-search.ts';
import {dayKey} from './habits.ts';
import type {CardCover,ShareSpec} from './explore-card.ts';

/** Thẻ của một bài, video hay podcast trên Bảng tin. Con số của phép tính lấy theo các số cho sẵn, không lấy số người dùng đang nhập. */
export function entryShare(id:string,today=dayKey(new Date())):ShareSpec|null{
 const media=EXPLORE_VIDEOS.find(item=>item.id===id)||EXPLORE_PODCASTS.find(item=>item.id===id);
 if(media){const watch=media.id.startsWith('video:'),title='episode' in media?media.episode:media.title;return {id,title,note:watch?'Video':'Podcast',tone:findExploreTopic(media.topic)!.tone,night:MEDIA[id].look==='ink',art:media.image,cover:{kind:'big',big:media.minutes+' phút',say:MEDIA[id].hook},play:watch?'watch':'listen'};}
 const item=EXPLORE_EDITORIAL.find(entry=>entry.id===id),find=FINDS[id];if(!item||!find)return null;
 const block=find.blocks[0],calc=(block.type==='calc'?block.calc:'cook') as CalcId;
 const cover:CardCover=find.cover.kind==='sum'?{kind:'big',big:shortBig(runCalc(calc,startValues(CALCS[calc] as Calc),today).big),say:find.cover.say}:find.cover;
 return {id,title:item.title,note:formOf(find).use,tone:findExploreTopic(item.topic)!.tone,night:find.look==='ink',art:find.art||item.image,cover};
}
/** Thẻ của một bài Cẩm nang: tên bài và ba bước đầu. */
export const guideShare=(guide:Guide,art:string):ShareSpec=>({id:guide.id,title:guide.title,note:`${guide.steps.length} bước, ${guide.duration}`,tone:guideLook(guide.category),art,cover:{kind:'steps',rows:guide.steps.slice(0,3)}});
/** Thẻ của một bài trong Thư viện: tên bài và câu đầu của lời mở bài. */
export const articleShare=(article:LibraryArticle):ShareSpec=>({id:article.id,title:article.title,note:`Đọc kỹ, ${article.minutes} phút`,tone:LIBRARY_LOOK[article.topic].tone,art:LIBRARY_LOOK[article.topic].art,cover:{kind:'lead',text:article.lead.split(/(?<=[.?!])\s/)[0]}});
