// Khám phá · Một ô tìm cho mọi món: bài, video, podcast, Cẩm nang và Thư viện. Chỉ tìm trên máy, không gửi chữ đang gõ đi đâu.
// Gõ có dấu thì khớp đúng dấu, gõ không dấu thì chữ nào cũng nhận. Mỗi tiếng khớp từ đầu tiếng, nên “an” không ra “bàn”.
import {FINDS} from '../content/explore-finds.ts';
import {MEDIA} from '../content/explore-media.ts';
import {LIBRARY,type LibraryTopic} from '../content/library-articles.ts';
import {LIBRARY_BOOKS} from '../content/library-books.ts';
import {EXPLORE_EDITORIAL} from '../content/explore-catalog.ts';
import type {Guide} from '../content/guides.ts';
import {formOf} from './explore-finds.ts';
import {bagsOn,type BagItem} from './explore-bags.ts';

export type SearchKind='do'|'media'|'steps'|'read';
export const SEARCH_KINDS:readonly (readonly [SearchKind,string])[]=[['do','Làm thử'],['media','Xem, nghe'],['steps','Từng bước'],['read','Đọc kỹ']];
export type SearchEntry={id:string;kind:SearchKind;title:string;meta:string;/** Hình của món; Cẩm nang lấy hình theo bài ở nơi vẽ. */art:string;/** Màu nền sau hình, theo túi chủ đề. */tone:string;/** Bài, video hay podcast của Bảng tin. */item?:BagItem;guide?:Guide;fields:readonly Field[]};
type Field={weight:number;bare:string;full:string};

/** Màu và hình của từng chủ đề trong Thư viện, theo túi gần nhất. */
export const LIBRARY_LOOK:Record<LibraryTopic,{tone:string;art:string}>={
 'Tài chính':{tone:'money',art:'/library-art/tai-chinh.webp'},'Sức khoẻ':{tone:'health',art:'/library-art/suc-khoe.webp'},'Nhà cửa':{tone:'home',art:'/library-art/nha-cua.webp'},
 'Nấu ăn':{tone:'meal',art:'/library-art/nau-an.webp'},'Năng suất':{tone:'rhythm',art:'/library-art/nang-suat.webp'},'Kỹ năng sống':{tone:'first',art:'/library-art/ky-nang.webp'},
};
/** Màu của một bài Cẩm nang, theo tên chủ đề của bài. */
export const guideLook=(category:string)=>/Tiền|Chi tiêu/.test(category)?'money':/Bữa ăn/.test(category)?'meal':/Giao tiếp/.test(category)?'share':/Công việc/.test(category)?'work':/Sức khoẻ/.test(category)?'health':/Kỹ năng/.test(category)?'rhythm':/Nhà/.test(category)?'home':'first';

const TONE=/[\u0300\u0301\u0303\u0309\u0323]/g,clean=(text:string)=>text.toLocaleLowerCase('vi-VN').replace(/(\d)[.,](?=\d)/g,'$1').normalize('NFD').replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim();
const bareOf=(word:string)=>word.replace(/\p{M}/gu,'').replace(/đ/g,'d');
/** Dấu thanh đưa lên trước tiếng: “hoá” và “hóa” thành một, và gõ dở “tiề” vẫn khớp “tiền”. */
const fullOf=(word:string)=>(word.match(TONE)||[]).join('')+word.replace(TONE,'').normalize('NFC');
const field=(weight:number,texts:readonly string[]):Field=>{const words=clean(texts.join(' . ')).split(' ');return {weight,bare:' '+words.map(bareOf).join(' ')+' ',full:' '+words.map(fullOf).join(' ')+' '};};
/** Mọi câu chữ người đọc thấy trong một bài. */
const words=(value:unknown):string[]=>typeof value==='string'?[value]:Array.isArray(value)?value.flatMap(words):value&&typeof value==='object'?Object.entries(value).filter(([key])=>!['type','kind','look','read','art','calc','combine','sources'].includes(key)).flatMap(([,item])=>words(item)):[];

function bagEntry(item:BagItem):SearchEntry{
 const {tone}=TONES[item.topic]||{tone:'first'};
 if(item.kind!=='read'){const {hook,moments,points,asks}=MEDIA[item.id],kind=item.kind==='watch'?'Video':'Podcast';return {id:item.id,kind:'media',title:item.title,meta:`${kind} ${item.minutes}\u00a0phút, ${item.meta}`,art:item.art,tone,item,fields:[field(10,[item.title]),field(6,[item.topic,item.meta,item.kind==='watch'?'video youtube xem':'podcast spotify nghe']),field(4,[item.intro]),field(1,[hook,...(moments||[]).map(([,name])=>name),...(points||[]),...(asks||[])])]};}
 const find=FINDS[item.id],entry=EXPLORE_EDITORIAL.find(editorial=>editorial.id===item.id)!;
 return {id:item.id,kind:'do',title:item.title,meta:`${formOf(find).use}, túi ${item.topic}`,art:item.art,tone,item,fields:[field(10,[item.title]),field(6,[item.topic,formOf(find).use]),field(4,[item.intro]),field(1,[...entry.steps,...words(find.cover),...words(find.blocks)])]};
}
const TONES:Record<string,{tone:string}>={'Tết':{tone:'tet'},'Bữa ăn':{tone:'meal'},'Nhà cửa':{tone:'home'},'Tiền bạc':{tone:'money'},'Ở ghép':{tone:'share'},'Tâm trạng':{tone:'mood'},'Nếp sống':{tone:'rhythm'},'Chuyện tự lập':{tone:'first'},'Đi làm':{tone:'work'},'Sức khoẻ':{tone:'health'}};
const guideEntry=(guide:Guide):SearchEntry=>({id:guide.id,kind:'steps',title:guide.title,meta:`Từng bước, ${guide.duration}`,art:'',tone:guideLook(guide.category),guide,fields:[field(10,[guide.title]),field(6,[guide.category,'cẩm nang hướng dẫn từng bước']),field(4,guide.summary),field(1,[...guide.steps,...(guide.how||[]),...(guide.tips||[]),guide.example?.title||'',guide.example?.text||''])]});
const libraryEntries=():SearchEntry[]=>LIBRARY.map(article=>({id:article.id,kind:'read',title:article.title,meta:`Đọc kỹ, ${article.minutes}\u00a0phút`,...LIBRARY_LOOK[article.topic],fields:[field(10,[article.title,(LIBRARY_BOOKS[article.id]?.[0]||'').replaceAll('\n',' ')]),field(6,[article.topic,'thư viện đọc']),field(4,[article.lead,...article.sections.map(section=>section.heading)]),field(1,[...article.sections.flatMap(section=>section.paragraphs),...article.tryToday,article.example.title,article.example.text])]}));

let library:SearchEntry[]|null=null;
/** Mọi món đang bày vào ngày `today`, cộng các bài Cẩm nang đang phát hành. */
export const searchIndex=(today:string,guides:readonly Guide[]=[]):SearchEntry[]=>[...bagsOn(today).map(bagEntry),...guides.map(guideEntry),...(library??=libraryEntries())];

/** Chữ hay gõ, và cách các bài đang viết. */
const ALSO:readonly (readonly [string,string])[]=[['quỹ khẩn cấp','quỹ phòng thân'],['tăng ca','làm thêm giờ'],['ot','làm thêm giờ'],['bhyt','bảo hiểm y tế'],['bhxh','bảo hiểm xã hội'],['cv','hồ sơ'],['xin việc','tuyển dụng'],['nghỉ việc','thôi việc'],['nhà trọ','phòng trọ'],['cccd','căn cước'],['cmnd','căn cước'],['mất ngủ','khó ngủ'],['tiết kiệm','để dành'],['stress','căng thẳng'],['deadline','trì hoãn'],['lương tối thiểu','lương giờ'],['part time','bán thời gian'],['tiền nhà','tiền thuê'],['ăn vặt','trà sữa'],['ship','giao hàng'],['shop','mua sắm']];
const TONE_MARKS=['','\u0300','\u0301','\u0303','\u0309','\u0323'];
type Token={bare:string;full:string|null;/** Đã gõ dấu thanh hay chưa. */toned:boolean};
const tokensOf=(query:string):Token[]=>clean(query).split(' ').filter(Boolean).map(word=>{const bare=bareOf(word),marked=bare!==word;return {bare,full:marked?fullOf(word):null,toned:marked&&TONE_MARKS.slice(1).some(mark=>word.includes(mark))};});
/** Tiếng này có trong ô chữ không: 1 là đủ cả tiếng, .6 là mới khớp phần đầu, 0 là không có. */
function hit(token:Token,text:Field){
 const tries=token.full===null?[[text.bare,token.bare] as const]:token.toned?[[text.full,token.full] as const]:TONE_MARKS.map(mark=>[text.full,mark+token.full] as const);let best=0;
 for(const [body,word] of tries){if(body.includes(' '+word+' '))return 1;if(body.includes(' '+word))best=.6;}
 return best;
}
function phraseIn(tokens:readonly Token[],text:Field){
 if(tokens.length<2)return false;
 return tokens.every(token=>token.full===null)?text.bare.includes(' '+tokens.map(token=>token.bare).join(' ')):text.full.includes(' '+tokens.map(token=>token.full??token.bare).join(' '));
}
/** Điểm của một món; 0 là không khớp. Cả cụm nằm liền nhau được cộng thêm, dù ở trong thân bài. Chữ rời rạc trong thân bài không tính, trừ khi cả cụm nằm liền nhau, để “tiền điện” không ra mọi bài có chữ tiền. */
function score(entry:SearchEntry,tokens:readonly Token[],loose:boolean){
 const head=entry.fields.slice(0,3),body=entry.fields[3];let sum=0,inHead=true,all=true;
 for(const token of tokens){
  const strong=Math.max(...head.map(text=>hit(token,text)*text.weight));
  if(strong)sum+=strong;else{inHead=false;const weak=hit(token,body);if(weak)sum+=weak;else all=false;}
 }
 if(!all)return 0;
 const phrase=entry.fields.reduce((best,text)=>phraseIn(tokens,text)?Math.max(best,text.weight):best,0);
 if(!inHead&&tokens.length>1&&!phrase&&!loose)return 0;
 return sum/tokens.length+(phrase?phrase*1.6+3:0);
}
const ORDER:Record<SearchKind,number>={do:0,media:1,steps:2,read:3};
export function searchExplore(index:readonly SearchEntry[],query:string):SearchEntry[]{
 const plain=clean(query);if(!plain)return [];
 const asked=[query,...ALSO.flatMap(([a,b])=>[[a,b],[b,a]] as const).filter(([from])=>{const words=clean(from);return ` ${plain} `.includes(` ${words} `)||` ${bareOf(plain)} `.includes(` ${bareOf(words)} `)&&plain===bareOf(plain);}).map(([,to])=>to)].map(tokensOf);
 const run=(loose:boolean)=>index.map((entry,at)=>({entry,at,points:asked.reduce((best,tokens,turn)=>Math.max(best,score(entry,tokens,loose)*(turn?.7:1)),0)})).filter(found=>found.points>0);
 let found=run(false);if(!found.length)found=run(true);
 return found.sort((a,b)=>b.points-a.points||ORDER[a.entry.kind]-ORDER[b.entry.kind]||a.at-b.at).map(({entry})=>entry);
}
/** Ô tìm riêng của Thư viện: cùng cách tìm, chỉ trong các bài đọc kỹ. Trả mã bài, bài khớp nhất đứng trước. */
export const findLibrary=(query:string)=>searchExplore(library??=libraryEntries(),query).map(entry=>entry.id);
/** Gợi ý khi chưa gõ gì. Mùa Tết thì có thêm hai chữ hay tìm trong mùa. */
export const searchHints=(tet:boolean)=>[...(tet?['lì xì','bánh chưng']:[]),'tiền điện','lương','đồ ăn thừa','phỏng vấn','mốc','mất ngủ','đặt cọc','podcast'];
