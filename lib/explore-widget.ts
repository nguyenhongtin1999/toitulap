// Trang 2 của Màn hình chính · Chạm Đọc, Xem, Nghe, Chơi thì thẻ mở ra tại chỗ, dùng ngay trong thẻ. Ở đây: chia một bài thành các trang vừa một thẻ, và món nào mở ra trước.
// Nội dung vẫn là của Khám phá (content/explore-finds.ts, content/explore-media.ts), không chép ra chỗ khác. Phần vẽ ở components/explore-widget.tsx.
import {EXPLORE_EDITORIAL,type ExploreEditorial} from '../content/explore-catalog.ts';
import {FINDS,TOPIC_ROOMS} from '../content/explore-finds.ts';
import {MEDIA} from '../content/explore-media.ts';
import {WIDGET_ART} from '../content/explore-widget-art.ts';
import {CALCS,runCalc,startValues,type Calc,type CalcField,type CalcId} from './explore-calcs.ts';
import {COMBINES,type Combine,type CombineId} from './explore-combines.ts';
import {bagDay,bagsAbout,bagsOf,bagsOn,type BagItem} from './explore-bags.ts';
import {secondsOf} from './explore-media.ts';
import type {FindBlock,FindChoice,FlipCard} from './explore-finds.ts';

export type WidgetKind='read'|'watch'|'listen';
/** Bốn ô mở ra tại chỗ. Chơi chưa có món nào bên trong nên không có trong WidgetKind. */
export type WidgetRoom=WidgetKind|'play';
/** Mọi thẻ mở ra tại chỗ ở trang 2: bốn ô trên, nút Đã lưu ở góc, và mỗi chủ đề một thẻ. */
export type HomeRoom=WidgetRoom|'saved'|`topic:${string}`;
export const topicRoom=(name:string)=>`topic:${name}` as const;
export const topicOf=(room:string|null|undefined)=>room?.startsWith('topic:')?room.slice(6):null;
type Of<T extends FindBlock['type']>=Extract<FindBlock,{type:T}>;
type Row<T extends 'pairs'|'facts'|'bars'|'danger'|'asks'>=Of<T>['rows'][number];
/** Một trang trong thẻ. `key` là tên khối trong bài, cũng là tên dùng để nhớ dấu đã đánh (chung với bảng của bài ở Khám phá). */
export type WidgetPage={key:string;/** Nhân vật đứng giữa sân khấu. */art:string}&(
 |{t:'cover'}
 |{t:'ask';card:FlipCard;answers:readonly string[];n:number;of:number}
 |{t:'pick';ask:string;options:readonly FindChoice[];/** Mỗi lựa chọn một nhân vật. */arts:readonly string[]}
 |{t:'tick';block:Of<'tick'>;name:string;items:readonly string[];/** Khối có trang tổng kết riêng thì trang này không nhắc lại lời của nó. */ends:boolean}
 |{t:'ticked';block:Of<'tick'>}
 |{t:'list';title:string;items:readonly string[];from:number}
 |{t:'text';title?:string;text:string}
 |{t:'facts';title?:string;rows:readonly Row<'facts'>[]}
 |{t:'bars';title:string;rows:readonly Row<'bars'>[]}
 |{t:'pairs';title?:string;heads:readonly [string,string];versus:boolean;rows:readonly Row<'pairs'>[]}
 |{t:'danger';row:Row<'danger'>}
 |{t:'question';title:string;row:Row<'asks'>;n:number;of:number;/** Cả bộ câu hỏi để chép, chỉ có ở trang cuối. */copy?:string}
 |{t:'lean';block:Of<'tally'>;n:number}
 |{t:'leaned';block:Of<'tally'>}
 |{t:'fields';calc:CalcId;fields:readonly CalcField[]}
 |{t:'answer';calc:CalcId;/** Các dòng so sánh nằm ở trang sau. */split:boolean}
 |{t:'detail';calc:CalcId}
 |{t:'mix';combine:CombineId;group:number}
 |{t:'mixed';combine:CombineId}
 |{t:'timer';block:Of<'timer'>;/** Mỗi chặng một nhân vật. */arts:readonly string[]}
 |{t:'breath';block:Of<'breath'>}
 |{t:'count';block:Of<'count'>;arts:readonly string[]}
 |{t:'message';title?:string;tones:readonly string[];/** Tên tình huống, khi có từ hai tình huống. */name?:string;texts:readonly string[]}
 |{t:'keep';items:readonly string[]}
 |{/** Danh sách các món trong thẻ của một chủ đề hay thẻ Đã lưu. */t:'shelf';rows:readonly BagItem[]}
 |{t:'sources';rows:readonly (readonly [string,string])[];last:boolean});

/** Bề ngang của chữ trong tờ giấy trên iPhone 390 điểm, và phần cao còn lại cho chữ khi sân khấu lớn, vừa, nhỏ. Dùng để đoán trước, không phải để vẽ. */
const SHEET=298;
export const STAGE_ROOM={l:168,m:202,s:224} as const;
export type StageSize=keyof typeof STAGE_ROOM;
/** Đoạn chữ này chiếm khoảng mấy dòng ở cỡ `size`. */
export const linesOf=(text:string,size:number,width=SHEET)=>Math.max(1,Math.ceil(text.length*size*.49/width+.1));
/** Phần chữ cần chừng này chỗ thì sân khấu được lớn tới đâu. */
export const stageFor=(need:number):StageSize=>need<=STAGE_ROOM.l?'l':need<=STAGE_ROOM.m?'m':'s';
export const headRoom=(title='')=>title?linesOf(title,21)*25+7:0;
export const TICK_ROOM=(item:string)=>Math.max(46,linesOf(item,16,256)*20+10);
export const LIST_ROOM=(item:string)=>linesOf(item,15,261)*20+8;
export const FACT_ROOM=(row:Row<'facts'>)=>(row.big.length*12+row.name.length*8>SHEET-(row.tel?60:8)?44:24)+(row.text?linesOf(row.text,14,row.tel?246:SHEET)*18:0)+14;
export const BAR_ROOM=(row:Row<'bars'>)=>linesOf(row.name+'  '+row.show,15)*20+17;
export const PAIR_ROOM=([a,b]:Row<'pairs'>)=>linesOf(a,14.5,272)*19+linesOf(b,15.5,272)*20+15;
/** Các nút chọn của một ô xếp thành mấy hàng. */
export const chipLines=(names:readonly string[])=>{let line=1,used=0;for(const name of names){const wide=Math.max(44,name.length*7.6+30);if(used&&used+wide>SHEET){line++;used=0;}used+=wide+7;}return line;};
/** Hàng giọng nhắn và nút chép không đứng vừa một dòng thì nút chép xuống dòng riêng. */
export const toneRoom=(tones:readonly string[])=>tones.length>1&&tones.reduce((sum,tone)=>sum+tone.length*7+10,8)>SHEET-94?110:56;
export const SOURCE_ROOM=([name]:readonly [string,string])=>Math.max(42,linesOf(name,14.5)*19+10);
export const FIELD_ROOM=(field:CalcField)=>field.kind==='pick'?linesOf(field.label,15.5)*20+7+chipLines(field.options.map(([,name])=>name))*51:field.kind==='count'?60:76;

/** Chia một dãy thành ít trang nhất mà trang nào cũng vừa `room`, rồi chọn chỗ cắt để các trang dài gần bằng nhau. `joined`: món phải đứng chung trang với món ngay trước nó. */
export function share<T>(items:readonly T[],need:(item:T)=>number,room:number,joined:(item:T)=>boolean=()=>false):T[][]{
 const groups=items.reduce<T[][]>((all,item)=>{if(all.length&&joined(item))all[all.length-1].push(item);else all.push([item]);return all;},[]),sizes=groups.map(group=>group.reduce((sum,item)=>sum+need(item),0));
 let count=1,used=0;for(const size of sizes){if(used&&used+size>room){count++;used=0;}used+=size;}
 const cut=(from:number,left:number):{top:number;ends:number[]}=>{
  let best={top:Infinity,ends:[] as number[]},sum=0;
  for(let end=from+1;end<=sizes.length-left+1;end++){sum+=sizes[end-1];if(left===1&&end<sizes.length)continue;const rest=left===1?{top:0,ends:[]}:cut(end,left-1),top=Math.max(sum,rest.top);if(top<=best.top)best={top,ends:[end,...rest.ends]};}
  return best;
 };
 const {ends}=cut(0,Math.min(count,groups.length||1));return ends.map((end,index)=>groups.slice(ends[index-1]||0,end).flat());
}

const artOf=(name:string)=>`/explore-finds/${name}.webp`;
/** Khối đánh dấu dài hoặc chép được thì có thêm một trang tổng kết, nơi đặt nút chép và nút xoá dấu. */
const tickEnds=(block:Of<'tick'>)=>!!block.copy||block.groups.reduce((sum,group)=>sum+group.items.length,0)>8;

function blockPages(block:FindBlock,key:string,own:string,names:readonly string[]):WidgetPage[]{
 const arts=names.map(artOf),art=(index:number)=>arts[Math.min(index,arts.length-1)]||own;
 switch(block.type){
  case 'flip':return block.cards.map((card,n)=>({t:'ask',key:`${key}/${n}`,art:art(n),card,answers:block.answers,n,of:block.cards.length}));
  case 'choose':return [{t:'pick',key,art:art(0),ask:block.ask,options:block.options,arts:block.options.map((_,n)=>art(n+1))}];
  case 'tick':{
   const ends=tickEnds(block),parts=block.groups.flatMap(group=>share(group.items,TICK_ROOM,158).map(items=>({name:group.name||block.title,items})));
   return [...parts.map((part,n):WidgetPage=>({t:'tick',key,art:art(n),block,...part,ends})),...(ends?[{t:'ticked',key,art:art(parts.length),block} as const]:[])];}
  case 'list':{let from=0;return share(block.items,LIST_ROOM,STAGE_ROOM.s-headRoom(block.title)).map((items,n)=>{const page:WidgetPage={t:'list',key,art:art(n),title:block.title,items,from};from+=items.length;return page;});}
  case 'text':return [{t:'text',key,art:art(0),title:block.title,text:block.text}];
  case 'facts':return share(block.rows,FACT_ROOM,STAGE_ROOM.s+14-headRoom(block.title)).map((rows,n)=>({t:'facts',key,art:art(n),title:block.title,rows}));
  case 'bars':return share(block.rows,BAR_ROOM,STAGE_ROOM.s+4-headRoom(block.title)).map((rows,n)=>({t:'bars',key,art:art(n),title:block.title,rows}));
  case 'pairs':return share(block.rows,PAIR_ROOM,STAGE_ROOM.s-24-headRoom(block.title)).map((rows,n)=>({t:'pairs',key,art:art(n),title:block.title,heads:block.heads,versus:!!block.versus,rows}));
  case 'danger':return block.rows.map((row,n)=>({t:'danger',key,art:art(n),row}));
  case 'asks':return block.rows.map((row,n)=>({t:'question',key,art:art(n),title:block.title,row,n,of:block.rows.length,copy:n===block.rows.length-1?block.copy+'\n'+block.rows.map(([ask],index)=>`${index+1}. ${ask}`).join('\n'):undefined}));
  case 'tally':return [...block.asks.map((_,n):WidgetPage=>({t:'lean',key,art:art(n),block,n})),{t:'leaned',key,art:art(block.asks.length),block}];
  case 'calc':{
   const calc:Calc=CALCS[block.calc],values=startValues(calc),first=runCalc(block.calc,values,'2027-01-10'),note=calc.note?.('2027-01-10',values)||'';
   const need=(first.rows?.length||0)*37+(first.scale?52:0)+(note?linesOf(note,13.5)*18+8:0),split=need>98,parts=share(calc.fields,FIELD_ROOM,STAGE_ROOM.s-58,field=>field.label.startsWith('Trong đó')||field.kind==='count'&&!!field.when);
   return [...parts.map((fields,n):WidgetPage=>({t:'fields',key,art:art(n),calc:block.calc,fields})),{t:'answer',key,art:art(parts.length),calc:block.calc,split},...(split?[{t:'detail',key,art:art(parts.length+1),calc:block.calc} as const]:[])];}
  case 'combine':{const {groups}:Combine=COMBINES[block.combine];return [...groups.map((_,group):WidgetPage=>({t:'mix',key,art:art(group),combine:block.combine,group})),{t:'mixed',key,art:art(groups.length),combine:block.combine}];}
  case 'timer':return [{t:'timer',key,art:art(0),block,arts:block.steps.map((_,n)=>art(n))}];
  case 'breath':return [{t:'breath',key,art:art(0),block}];
  case 'count':return [{t:'count',key,art:art(0),block,arts:Array.from({length:block.steps.length+1},(_,n)=>art(n))}];
  case 'messages':return block.cases.map((item,n)=>({t:'message',key:`${key}/${n}`,art:art(n),title:block.title,tones:block.tones,name:block.cases.length>1?item.name:undefined,texts:item.texts}));
 }
}
/** Các trang của một bài: trang bìa, từng khối theo đúng thứ tự, ba điều để nhớ, rồi nguồn tham khảo. */
export function widgetPages(item:ExploreEditorial):WidgetPage[]{
 const find=FINDS[item.id],own=find.art||item.image,arts=WIDGET_ART[item.id]||{};
 const sources=share(find.sources||[],SOURCE_ROOM,150);
 return [{t:'cover',key:item.id,art:own},...find.blocks.flatMap((block,index)=>blockPages(block,item.id+'/'+index,own,(arts[index]||'').split(' ').filter(Boolean))),{t:'keep',key:item.id+'/nho',art:artOf('sotay'),items:item.steps},
  ...sources.map((rows,n):WidgetPage=>({t:'sources',key:item.id+'/nguon',art:artOf('kinhlup'),rows,last:n===sources.length-1}))];
}
export const editorialOf=(id:string)=>EXPLORE_EDITORIAL.find(item=>item.id===id);

/** Các món của một thẻ vào ngày `today`, theo thứ tự hiện ra khi bấm “Bài khác”. Mỗi ngày bắt đầu từ một món khác; hết mùa thì bài Tết không ra. */
export function widgetItems(kind:WidgetKind,today:string,day=bagDay()):BagItem[]{
 const items=bagsOf(kind,bagsOn(today)),start=((day%items.length)+items.length)%items.length;
 return [...items.slice(start),...items.slice(0,start)];
}

/** Các món của một chủ đề: món nên thử trước đứng đầu như trong túi ở Khám phá, rồi tới bài viết, video, podcast. */
export function topicItems(name:string):BagItem[]{
 const hero=TOPIC_ROOMS[name]?.hero,order:Record<WidgetKind,number>={read:1,watch:2,listen:3},rank=(item:BagItem)=>item.id===hero?0:order[item.kind];
 return [...bagsAbout(name)].sort((a,b)=>rank(a)-rank(b));
}
/** “7 bài viết, 2 video, 1 podcast”. */
export const countOf=(items:readonly BagItem[])=>([['read','bài viết'],['watch','video'],['listen','podcast']] as const).flatMap(([kind,name])=>{const count=items.filter(item=>item.kind===kind).length;return count?[`${count} ${name}`]:[];}).join(', ');
/** Một dòng trong danh sách: hình bên trái, tên và loại món ở giữa, nút lưu bên phải. */
export const ROW_ROOM=(item:BagItem)=>Math.max(56,linesOf(item.title,15,198)*19+30);
/** Danh sách chia thành ít trang nhất, mỗi trang nhiều nhất bốn món; chia không đều thì trang đầu nhiều hơn. */
export function shelfPages(items:readonly BagItem[],art:string):WidgetPage[]{
 const pages=Math.ceil(items.length/4),each=Math.floor(items.length/pages),extra=items.length%pages;
 return Array.from({length:pages},(_,n)=>{const from=n*each+Math.min(n,extra);return {t:'shelf',key:'ke',art,rows:items.slice(from,from+each+(n<extra?1:0))};});
}

export type WidgetCue={/** Giờ bắt đầu, hoặc “Ý 1” khi video không chia đoạn. */tag:string;name:string;at?:number};
/** Các đoạn của một video, kể cả phần mở đầu. Video không có mục lục thì đi qua từng ý chính. */
export const videoCues=(id:string):WidgetCue[]=>{const {moments,points}=MEDIA[id];return moments?[{tag:'0:00',name:'Mở đầu',at:0},...moments.map(([tag,name])=>({tag,name,at:secondsOf(tag)}))]:(points||[]).map((name,index)=>({tag:`Ý ${index+1}`,name}));};
