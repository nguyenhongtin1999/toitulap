import assert from 'node:assert/strict';
import React from 'react';
import {parseHTML} from 'linkedom';
import {AccountProvider} from '../components/account-provider';
import {ExploreDraftProvider} from '../components/explore-drafts';
import {HomeExplore} from '../components/home-explore';
import {ExploreDesignPin} from '../lib/explore-design-live';
import {EXPLORE_EDITORIAL} from '../content/explore-catalog';
import {topicItems} from '../lib/explore-widget';
import {topicChips} from '../lib/explore-topics';

// Trang 2 của Màn hình chính với một vị khách: mở Đọc, Xem, Nghe, Chơi tại chỗ, qua hết các trang của mọi bài, đổi thẻ, đóng thẻ, rời trang. Rồi nút chủ đề và nút Đã lưu, với khách và với người đã đăng nhập.
const RealDate=Date,NOW=RealDate.parse('2027-01-10T08:00:00+07:00');globalThis.Date=class extends RealDate{constructor(...args:unknown[]){super(...(args.length?args:[NOW]) as [number]);}static now(){return NOW;}} as DateConstructor;
const {window,document}=parseHTML('<html><body><div class="iphone-shell"><section class="home-page"><div id="root"></div></section></div></body></html>');
class MemoryStorage{values=new Map<string,string>();get length(){return this.values.size;}key(i:number){return [...this.values.keys()][i]||null;}getItem(k:string){return this.values.get(k)||null;}setItem(k:string,v:string){this.values.set(k,String(v));}removeItem(k:string){this.values.delete(k);}}
Object.assign(globalThis,{window,document,Event:window.Event,CustomEvent:window.CustomEvent,localStorage:new MemoryStorage(),sessionStorage:new MemoryStorage(),HTMLElement:window.HTMLElement,IS_REACT_ACT_ENVIRONMENT:true,requestAnimationFrame:(run:()=>void)=>setTimeout(run,0),cancelAnimationFrame:clearTimeout,ResizeObserver:class{observe(){}disconnect(){}},getComputedStyle:()=>({transform:'none',getPropertyValue:()=>''})});
window.HTMLElement.prototype.scrollTo=()=>{};document.documentElement.dataset.reduceMotion='true';
let member=false,broken=false,stored:string[]=[];const calls:string[]=[],me='11111111-1111-4111-8111-111111111111';
globalThis.fetch=(async(path:string,options:RequestInit={})=>{
 if(path==='/api/account/auth-session')return Response.json({ok:true});if(path==='/api/account/session')return Response.json(member?{kind:'member',account:{id:me,name:'Người A',role:'member'},data:{},revision:0,updatedAt:1,appearance:{avatar:'',canonical:false,version:0,profileVersion:0}}:{kind:'guest'});
 if(!member)throw Error('Khách mở trang 2 thì không được gọi '+path);calls.push((options.method||'GET')+' '+path);if(broken)return Response.json({error:'Máy chủ đang bận.'},{status:503});
 if(path==='/api/community/saves'){const {id,saved}=JSON.parse(String(options.body));stored=saved?[id,...stored.filter(each=>each!==id)]:stored.filter(each=>each!==id);return Response.json({ok:true});}
 return Response.json({posts:[],profile:null,saved:stored,checkedAt:1,next:null});
}) as typeof fetch;
const errors:string[]=[];console.error=(...args:unknown[])=>{errors.push(args.map(String).join(' ').slice(0,300));};
let paused=0;Object.assign(globalThis,{testMusic:{playing:true,togglePlay(){paused++;}}});
const {createRoot}=await import('react-dom/client');
const settle=(work:()=>void=()=>{})=>React.act(async()=>{work();for(let i=0;i<3;i++)await new Promise(resolve=>setTimeout(resolve,1));});
const plain=(text:string|null|undefined)=>(text||'').replaceAll('\u00a0',' '),one=(selector:string)=>document.querySelector(selector) as HTMLElement|null,all=(selector:string)=>[...document.querySelectorAll(selector)] as HTMLElement[];
const press=(el:Element|undefined|null,name:string)=>{assert.ok(el,'Có '+name);return settle(()=>{el!.dispatchEvent(new window.Event('click',{bubbles:true}));});};
const root=createRoot(document.querySelector('#root')!);const seen:string[]=[],opened:string[]=[];let close:(()=>void)|null=null;
const setClose=(next:(()=>void)|null)=>{close=next;};
const draw=(active:boolean,inPlace=true)=>settle(()=>root.render(<ExploreDesignPin.Provider value="canh-cua"><AccountProvider><ExploreDraftProvider><HomeExplore active={active} ready onOpen={id=>{opened.push(id);}} {...(inPlace?{onAll:(filter:string,topic?:string)=>{seen.push(topic?filter+' '+topic:filter);},onWidget:setClose}:{})}/></ExploreDraftProvider></AccountProvider></ExploreDesignPin.Provider>));

// Lúc chưa chạm: có hay không có phần này thì trang vẽ y như nhau, chỉ khác ảnh trong khung của ô Xem.
const watch=()=>one('.ex-doors>.ex-door-watch')!,art=()=>watch().querySelector('img')!.getAttribute('src'),rest=()=>one('.home-explore')!.outerHTML.replace(art()!,'ảnh Xem');
await draw(true,false);const plainRest=rest();assert.equal(art(),'/meal-assets/coffee.webp');await draw(true);assert.equal(rest(),plainRest);assert.equal(art(),'/assets/watch-friends.webp');const before=one('.home-explore')!.outerHTML;assert.equal(close,null);

await press(one('.ex-door-read'),'ô Đọc');assert.equal(all('.xw').length,1);assert.equal(typeof close,'function');assert.equal(paused,0,'đọc thì không tắt nhạc');
assert.deepEqual(all('.xw-mini').map(mini=>plain(mini.textContent)),['Xem','Nghe','Chơi']);assert.equal(one('.xw-minis .ex-door-watch img')!.getAttribute('src'),'/assets/watch-friends.webp');
const titles=new Set<string>();let pages=0;
for(const _ of EXPLORE_EDITORIAL){
 titles.add(plain(one('.xw h4')!.textContent));const steps=all('.xw-steps i').length;await press(one('.xw .ex-primary'),'nút bắt đầu');
 for(let at=1;at<steps;at++){pages++;assert.equal(all('.xw-steps i[data-on]').length,at+1);assert.ok(plain(one('.xw-sheet')!.textContent).length>5);if(at<steps-1)await press(one('[data-turn="on"]'),'mũi tên tới');}
 await press(all('.xw-pill')[0],'Bài khác');
}
assert.equal(titles.size,EXPLORE_EDITORIAL.length,'đi hết một vòng gặp đủ bài');

// Đang xem dở, sang thẻ khác rồi về thì đứng đúng trang cũ.
await press(one('.xw .ex-primary'),'nút bắt đầu');await press(one('.xw-minis .ex-door-watch'),'thẻ nhỏ Xem');assert.match(one('.xw iframe')!.getAttribute('src')!,/^https:\/\/www\.youtube-nocookie\.com\/embed\//);assert.equal(paused,1,'mở Xem thì nhạc của app dừng');
await press(one('.xw-minis .ex-door-listen'),'thẻ nhỏ Nghe');assert.match(one('.xw iframe')!.getAttribute('src')!,/^https:\/\/open\.spotify\.com\/embed\/episode\//);
await draw(false);assert.equal(all('iframe').length,0,'rời trang 2 thì gỡ khung phát');assert.equal(close,null,'rời trang 2 thì nút quay lại không đóng thẻ');assert.equal(all('.xw').length,1);await draw(true);assert.equal(all('.xw iframe').length,1);
await press(one('.xw-minis .ex-door-read'),'thẻ nhỏ Đọc');assert.equal(all('.xw-steps i[data-on]').length,2);
// Hàng nút dưới của Đọc, Xem, Nghe giống thẻ chủ đề: món khác, Lưu, đóng. “Xem tất cả” ở cuối dòng đầu.
assert.deepEqual(all('.xw-bar button').map(button=>plain(button.textContent)),['Bài khác','Lưu','']);assert.equal(plain(one('.xw-top>.xw-all')!.textContent),'Xem tất cả');
await press(one('.xw-all'),'Xem tất cả');assert.deepEqual(seen,['read']);
await settle(()=>close!());assert.equal(all('.xw').length,0);assert.equal(close,null);assert.equal(one('.home-explore')!.outerHTML,before,'đóng rồi thì trang trở lại đúng như lúc đầu');
// Chơi cũng mở tại chỗ, nói rõ là chưa mở, không hứa ngày và không nhắc trò nào; đóng lại hay sang thẻ khác như ba thẻ kia.
const quiet=paused;await press(one('.ex-door-play'),'ô Chơi');assert.equal(one('.xw')!.dataset.room,'play');assert.match(plain(one('.xw')!.textContent),/Chưa mở/);assert.doesNotMatch(plain(one('.xw')!.textContent),/\d|tháng|sắp|trò/i);assert.equal(paused,quiet,'mở Chơi thì không tắt nhạc');assert.deepEqual(all('.xw-mini').map(mini=>plain(mini.textContent)),['Đọc','Xem','Nghe']);assert.deepEqual(opened,[]);assert.equal(all('.xw-save,.xw-all').length,0,'Chơi chưa có gì để lưu');
await press(one('.xw-minis .ex-door-read'),'thẻ nhỏ Đọc');assert.equal(one('.xw')!.dataset.room,'read');await press(one('.xw-minis .ex-door-play'),'thẻ nhỏ Chơi');assert.equal(one('.xw')!.dataset.room,'play');
await press(one('.xw .xw-x'),'nút đóng');assert.equal(all('.xw,.xw-fly,[data-flying]').length,0);assert.equal(one('.home-explore')!.outerHTML,before);

// Nút chủ đề: thẻ mở ngay dưới tiêu đề, đủ món, mở món nào cũng ngay trong thẻ, đóng lại thì trang như lúc đầu.
const chip=(name:string)=>all('.ex-topic-chips>div>button').find(each=>each.dataset.topic===name),rows=()=>all('.xw-item strong').map(row=>plain(row.textContent)),names=topicChips().map(topic=>topic.name);let things=0;
for(const topic of topicChips()){
 await press(chip(topic.name),'nút '+topic.name);assert.equal(all('.xw').length,1);const card=one('.ex-topic-chips>.xw')!;assert.equal(card.dataset.card,'topic:'+topic.name);assert.equal(card.dataset.room,topic.tone);assert.equal(all('.xw-minis,.ex-doors[data-opened]').length,0,'bốn ô để yên');
 assert.deepEqual(all('.ex-topic-chips>div>button').map(each=>each.dataset.topic),names.filter(name=>name!==topic.name));assert.equal(one('.xw .xw-art')!.getAttribute('src'),topic.art);
 const listed:string[]=[];for(;;){listed.push(...rows());const on=one('.xw [data-turn="on"]') as HTMLButtonElement|null;if(!on||on.disabled)break;await press(on,'mũi tên tới');}
 assert.deepEqual(listed,topicItems(topic.name).map(item=>plain(item.title)));
 for(let left=listed.length;left-->0;){things++;const last=all('.xw-item').at(-1)!,name=plain(last.querySelector('strong')!.textContent);await press(last,name);assert.equal(plain(one('.xw-save')!.getAttribute('aria-label')),'Lưu '+name);assert.equal(plain(one('.xw-list')!.textContent),topic.name);await press(one('.xw-list'),'về danh sách');assert.ok(rows().includes(name),'danh sách đứng đúng trang vừa xem');if(!left)break;const back=one('.xw [data-turn="back"]');if(back&&left%4===0)await press(back,'mũi tên lui');}
 await settle(()=>close!());assert.equal(one('.home-explore')!.outerHTML,before,topic.name+': đóng lại đúng như lúc đầu');
}
await press(chip('Tiền bạc'),'nút Tiền bạc');await press(all('.xw-pill')[0],'Mở trong Khám phá');assert.equal(seen.at(-1),'all Tiền bạc');
// Qua lại giữa chủ đề, Đã lưu và bốn ô: lúc nào cũng chỉ một thẻ. Khách mở Đã lưu thì được mời đăng nhập, không gọi máy chủ.
await press(one('[data-saves]'),'nút Đã lưu');assert.equal(all('.xw').length,1);assert.equal(one('.ex-doors>.xw')!.dataset.card,'saved');assert.equal(all('.ex-doors>.ex-door').length,5);assert.match(plain(one('.xw')!.textContent),/Đăng nhập để lưu/);await press(all('.xw-pill')[0],'Khám phá nội dung');assert.equal(seen.at(-1),'all');
await press(one('.ex-door-listen'),'ô Nghe');assert.equal(one('.xw')!.dataset.card,'listen');await press(chip('Tết'),'nút Tết');assert.equal(one('.xw')!.dataset.card,'topic:Tết');assert.equal(all('iframe').length,0);await press(one('[data-saves]'),'nút Đã lưu');await press(one('[data-saves]'),'nút Đã lưu lần nữa');assert.equal(one('.home-explore')!.outerHTML,before);

// Người đã đăng nhập: lưu ngay trong thẻ, thẻ Đã lưu có món mới nhất đứng đầu, bỏ lưu thì món nằm yên tới khi đóng thẻ, máy chủ hỏng thì trả lại như cũ và nói trong thẻ.
await settle(()=>root.unmount());member=true;const signed=createRoot(document.querySelector('#root')!);await settle(()=>signed.render(<ExploreDesignPin.Provider value="canh-cua"><AccountProvider><ExploreDraftProvider><HomeExplore active ready onOpen={()=>{}} onAll={(filter:string)=>{seen.push(filter);}} onWidget={setClose}/></ExploreDraftProvider></AccountProvider></ExploreDesignPin.Provider>));await settle();
await press(one('[data-saves]'),'nút Đã lưu');assert.match(plain(one('.xw')!.textContent),/Chưa lưu nội dung nào/);assert.equal(calls.filter(call=>call.includes('/community')).length,1,'mở thẻ không hỏi thêm máy chủ');
await press(chip('Nhà cửa'),'nút Nhà cửa');const [first,second]=rows(),marks=()=>all('.xw-keep').map(mark=>mark.getAttribute('aria-pressed'));await press(all('.xw-keep')[0],'lưu món đầu');await press(all('.xw-item')[1],second);await press(one('.xw-save'),'nút Lưu');assert.equal(plain(one('.xw-save')!.textContent),'Đã lưu');assert.equal(stored.length,2);
await press(one('[data-saves]'),'nút Đã lưu');assert.deepEqual(rows(),[second,first]);await press(all('.xw-keep')[0],'bỏ lưu');assert.deepEqual(rows(),[second,first]);assert.deepEqual(marks(),['false','true']);assert.equal(stored.length,1);
await press(one('.xw .xw-x'),'nút đóng');await press(one('[data-saves]'),'nút Đã lưu');assert.deepEqual(rows(),[first]);broken=true;await press(all('.xw-keep')[0],'bỏ lưu');assert.deepEqual(marks(),['true']);assert.match(plain(one('.xw-oops')!.textContent),/Chưa lưu được. Máy chủ đang bận/);broken=false;await press(all('.xw-pill')[0],'Mở trong Khám phá');assert.equal(seen.at(-1),'saved');
// Bốn ô: lưu ở Đọc, Xem, Nghe thì thẻ Đã lưu và thẻ chủ đề cùng thấy, bỏ lưu ở đâu cũng vậy; khung phát không bị vẽ lại khi lưu.
stored=[];await settle(()=>signed.unmount());const again=createRoot(document.querySelector('#root')!);await settle(()=>again.render(<ExploreDesignPin.Provider value="canh-cua"><AccountProvider><ExploreDraftProvider><HomeExplore active ready onOpen={()=>{}} onAll={(filter:string)=>{seen.push(filter);}} onWidget={setClose}/></ExploreDraftProvider></AccountProvider></ExploreDesignPin.Provider>));await settle();
const save=()=>one('.xw-save')!,label=()=>plain(save().getAttribute('aria-label')).replace(/^(?:Bỏ lưu|Lưu) /,''),kept:string[]=[];if(one('.xw'))await press(one('.xw .xw-x'),'nút đóng');
for(const kind of ['read','watch','listen']){await press(one('.ex-door-'+kind),'ô '+kind);assert.equal(save().getAttribute('aria-pressed'),'false');const frame=one('.xw iframe');await press(save(),'nút Lưu của '+kind);assert.equal(plain(save().textContent),'Đã lưu');assert.equal(save().getAttribute('aria-pressed'),'true');assert.equal(one('.xw iframe'),frame,'lưu không làm khung phát tải lại');kept.unshift(label());await press(one('.xw .xw-x'),'nút đóng');}
assert.equal(stored.length,3);await press(one('[data-saves]'),'nút Đã lưu');assert.deepEqual(rows(),kept);await press(all('.xw-keep')[2],'bỏ lưu bài');await press(one('.ex-door-read'),'ô Đọc');assert.equal(label(),kept[2]);assert.equal(plain(save().textContent),'Lưu','bỏ lưu ở thẻ Đã lưu thì ô Đọc cũng thấy');
broken=true;await press(save(),'nút Lưu');assert.equal(plain(save().textContent),'Lưu');assert.match(plain(one('.xw-oops')!.textContent),/Chưa lưu được/);broken=false;await press(save(),'nút Lưu');assert.equal(plain(save().textContent),'Đã lưu');assert.equal(one('.xw-oops'),null);
assert.deepEqual(errors,[]);await settle(()=>again.unmount());
console.log(`Trang 2: ${titles.size} bài, ${pages} trang, Xem, Nghe, Chơi mở tại chỗ; ${names.length} chủ đề, ${things} món và Đã lưu cũng vậy; đóng lại đúng như lúc đầu`);process.exit(0);
