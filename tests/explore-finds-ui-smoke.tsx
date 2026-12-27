import assert from 'node:assert/strict';
import React from 'react';
import {parseHTML} from 'linkedom';
import {AccountProvider} from '../components/account-provider';
import {ExploreDraftProvider} from '../components/explore-drafts';
import {HomeExplore} from '../components/home-explore';
import {ExploreDesignPin} from '../lib/explore-design-live';
import type {ExploreDesign} from '../lib/explore-design';
import {findExploreTopic,topicChips} from '../lib/explore-topics';
import {EXPLORE_EDITORIAL,EXPLORE_PODCASTS,EXPLORE_VIDEOS} from '../content/explore-catalog';
import {FINDS,TOPIC_ROOMS} from '../content/explore-finds';
import {MEDIA} from '../content/explore-media';
import {FRIENDS} from '../content/explore-friends';
import {GUIDES} from '../content/guides';
import {bagsAbout,bagsNear,bagsOf} from '../lib/explore-bags';
import {linkPath} from '../lib/explore-links';
import {MEDIA_SPANS,secondsOf,spanOf} from '../lib/explore-media';
import {WithTitleBar} from './explore-title-bar';

// Mở thật từng túi chủ đề và bảng của cả danh mục với một vị khách, bấm thử các khối, ở cả hai bản thiết kế của Khám phá.
// Đứng ở giữa mùa Tết 2027 để túi Tết luôn có mặt, chạy ngày nào cũng ra một kết quả.
const RealDate=Date,NOW=RealDate.parse('2027-01-10T08:00:00+07:00');globalThis.Date=class extends RealDate{constructor(...args:unknown[]){super(...(args.length?args:[NOW]) as [number]);}static now(){return NOW;}} as DateConstructor;
const {window,document}=parseHTML('<html><body></body></html>');
class MemoryStorage{values=new Map<string,string>();get length(){return this.values.size;}key(i:number){return [...this.values.keys()][i]||null;}getItem(k:string){return this.values.get(k)||null;}setItem(k:string,v:string){this.values.set(k,String(v));}removeItem(k:string){this.values.delete(k);}}
Object.assign(globalThis,{window,document,Event:window.Event,CustomEvent:window.CustomEvent,localStorage:new MemoryStorage(),sessionStorage:new MemoryStorage(),HTMLElement:window.HTMLElement,IS_REACT_ACT_ENVIRONMENT:true,requestAnimationFrame:(run:()=>void)=>setTimeout(run,0),cancelAnimationFrame:clearTimeout,ResizeObserver:class{observe(){}disconnect(){}},getComputedStyle:()=>({transform:'none',getPropertyValue:()=>''})});
window.HTMLElement.prototype.scrollTo=()=>{};document.documentElement.dataset.reduceMotion='true';
globalThis.fetch=(async(path:string)=>{if(path==='/api/account/auth-session')return Response.json({ok:true});if(path==='/api/account/session')return Response.json({kind:'guest'});throw Error('Khách mở Khám phá thì không được gọi '+path);}) as typeof fetch;
const errors:string[]=[];console.error=(...args:unknown[])=>{errors.push(args.map(String).join(' ').slice(0,300));};
const {createRoot}=await import('react-dom/client');
const settle=(work:()=>void=()=>{})=>React.act(async()=>{work();for(let i=0;i<3;i++)await new Promise(resolve=>setTimeout(resolve,1));});
const plain=(text:string|null|undefined)=>(text||'').replaceAll('\u00a0',' '),all=(selector:string,from:ParentNode=document)=>[...from.querySelectorAll(selector)] as HTMLElement[];
const press=(el:Element|undefined|null,name:string)=>{assert.ok(el,'Có '+name);return settle(()=>{el!.dispatchEvent(new window.Event('click',{bubbles:true}));});};
/** Nhãn mép trái ở đầu trang của túi: trả về câu cho trình đọc màn hình, và phần nhìn thấy phải đúng từng chữ với câu đó. */
const label=()=>{const [said,...shown]=all('.eb-room>.eb-tag>*'),text=plain(said.textContent);assert.ok(said.matches('.ex-sr-only')&&shown.length===2&&shown.every(part=>part.getAttribute('aria-hidden')==='true'));assert.equal(shown.map(part=>plain(part.textContent)).join('').replaceAll(' ',''),text.replaceAll(' ',''));return text;};
const named=(name:string,from:ParentNode=document)=>all('button',from).find(el=>plain(el.getAttribute('aria-label')||el.textContent)===name),starts=(name:string,from:ParentNode=document)=>all('button',from).find(el=>plain(el.getAttribute('aria-label')||el.textContent).startsWith(name));
const panel=()=>document.querySelector('[role="dialog"]')!,close=()=>press(panel().querySelector('header .life-icon'),'nút đóng');
let opened:string[]=[],articles:string[]=[],guides:string[]=[],seen=0,played=0;
const YOUTUBE='https://www.youtube-nocookie.com',title=()=>plain(panel().querySelector('header h3,header h2')!.textContent);

for(const design of ['tui-mu','canh-cua'] as ExploreDesign[]){
 const bags=design==='tui-mu';/* Bảng nào cũng vẽ vào trong khung .iphone-shell. */document.body.innerHTML='<div class="iphone-shell"><div id="root"></div></div>';opened=[];articles=[];
 const root=createRoot(document.querySelector('#root')!);
 const page=<AccountProvider><ExploreDraftProvider><WithTitleBar>{onRoom=><HomeExplore active ready embedded onRoom={onRoom} onOpen={id=>{opened.push(id);}} onArticle={id=>{articles.push(id);}} guides={GUIDES} onGuide={id=>{guides.push(id);}}/>}</WithTitleBar></ExploreDraftProvider></AccountProvider>;
 // Bản đang chạy vẽ như trang thật; bản cũ thì ghim lại như trang xem thử của người quản trị, nơi không ghi gì vào Kệ của bạn.
 localStorage.removeItem('ttl-explore-shelf');await settle(()=>root.render(bags?page:<ExploreDesignPin.Provider value={design}>{page}</ExploreDesignPin.Provider>));
 for(const {name:topic} of topicChips()){
  const items=bagsAbout(topic),reads=items.filter(item=>item.kind==='read'),hero=reads.find(item=>item.id===TOPIC_ROOMS[topic].hero)!;
  await press(starts(bags&&topic==='Tết'?'Túi Tết, Còn 27 ngày':topic),'chủ đề '+topic);
  if(bags){
   const near=bagsNear(topic),friends=near.filter(item=>item.kind==='read').length,steps=TOPIC_ROOMS[topic].guides||[],articlesHere=TOPIC_ROOMS[topic].read;
   assert.equal(plain(document.querySelector('.ef-hero h3')!.textContent),hero.title);assert.ok(document.querySelector('.ef-hero .ef'),'món đầu bấm được ngay');
   assert.equal(all('.ef-card').length,reads.length-1+friends);assert.equal(all('.ef-media').length,items.length-reads.length+near.length-friends+steps.length);
   assert.equal(all('.ef-shelf li').length,Math.min(4,articlesHere.length));if(articlesHere.length>4){await press(named(`Xem cả ${articlesHere.length} bài`),'xem cả');assert.equal(all('.ef-shelf li').length,articlesHere.length);await press(named('Thu gọn'),'thu gọn');}
   for(const id of steps){await press(named('Mở hướng dẫn '+GUIDES.find(guide=>guide.id===id)!.title),'hướng dẫn '+id);assert.equal(guides.at(-1),id);}
   // Nhãn mép trái ghi trong túi có gì, dòng dưới tên túi là lời mô tả; đầu trang không có nút, nút quay lại nằm ở thanh tiêu đề.
   assert.equal(label(),topic==='Tết'?'27 ngày nữa là mùng 1':`${reads.length} bài viết ngắn`);assert.equal(plain(document.querySelector('.eb-room>div>p')!.textContent),findExploreTopic(topic)!.note);
   assert.equal(all('.eb-room button').length,0);assert.equal(starts('Quay lại')!.getAttribute('aria-label'),'Quay lại Bảng tin');
  assert.equal(all('.eb-topics button').length,topicChips().length-1);
   assert.ok(all('.ef-card').every(card=>card.querySelector('.ef-cover img')&&plain(card.querySelector('.ef-cover')!.textContent).length>1),'mặt thẻ nào cũng nói được một điều');
  }
  for(const item of EXPLORE_EDITORIAL.filter(entry=>entry.topic===topic)){
   await press(named('Đọc '+item.title),'thẻ '+item.title);const dialog=panel(),find=FINDS[item.id];seen++;
   assert.equal(plain(dialog.querySelector('header h3,header h2')!.textContent),item.title);assert.ok(plain(dialog.textContent).includes(item.intro));assert.equal(dialog.getAttribute('data-tone')??dialog.closest('[data-tone]')?.getAttribute('data-tone'),bags?topicChips().find(chip=>chip.name===topic)!.tone:'read');
   assert.equal(all('.ef-keep li',dialog).length,3);assert.equal(all('.ef-sources a',dialog).length,find.sources?.length||0);for(const link of all('.ef-sources a',dialog)){assert.equal(link.getAttribute('target'),'_blank');assert.match(link.getAttribute('rel')||'',/noopener/);}
   assert.equal(!!dialog.querySelector('.ef-deep'),!!find.read);for(const call of all('.ef-facts a',dialog))assert.match(call.getAttribute('href')||'',/^tel:\d+$/);
   assert.equal(dialog.querySelectorAll('button button,a button,button a').length,0);for(const el of all('button,a,input',dialog))assert.ok(plain(el.getAttribute('aria-label')||el.textContent).trim()||el.closest('label')||el.id||el.getAttribute('aria-labelledby'),item.id+': nút nào cũng có tên '+el.outerHTML.slice(0,120));
   // Bấm thử khối đầu tiên của bài.
   const block=find.blocks[0];
   if(block.type==='flip'){
    for(const [index,card] of block.cards.entries()){
     const [front,back]=all('.ef-side',dialog);assert.ok(plain(front.textContent).endsWith(card.say));assert.equal(back.getAttribute('aria-hidden'),'true','chưa đoán thì chưa đọc ra đáp án');
     await press(named(block.answers[index?card.right:(card.right+1)%block.answers.length],dialog),'nút đoán');assert.equal(all('.ef-side',dialog)[0].getAttribute('aria-hidden'),'true');assert.ok(dialog.querySelector('.ef-flip[data-seen]'));
     await press(starts(index===block.cards.length-1?'Xem kết quả':'Thẻ kế tiếp',dialog),'nút sang thẻ kế');
    }
    assert.equal(plain(dialog.querySelector('.ef-score .ef-big')!.textContent),`${block.cards.length-1}/${block.cards.length}`);assert.equal(all('.ef-review li',dialog).length,block.cards.length);
   }else if(block.type==='choose'){
    assert.equal(all('.ef-ticket',dialog).length,0);for(const option of block.options){await press(named(option.name,dialog),option.name);assert.equal(plain(dialog.querySelector('.ef-ticket strong')!.textContent),option.head);}
   }else if(block.type==='tally'){
    for(const [index] of block.asks.entries())await press(all('.ef-tally .ef-field',dialog)[index].querySelectorAll('button')[index%2],'câu '+index);assert.equal(plain(dialog.querySelector('.ef-answer .ef-big')!.textContent),block.sides[0]);
   }else if(block.type==='count'){
    const total=block.steps.reduce((sum,_,index)=>sum+block.steps.length-index,0);for(let i=0;i<total;i++)await press(starts('Tìm thấy',dialog),'nút đếm');assert.ok(plain(dialog.querySelector('.ef-sense')!.textContent).includes(block.done.slice(0,20)));
   }else if(block.type==='combine'){
    const groups=all('.ef-field',dialog),before=plain(dialog.querySelector('.ef-ticket strong')!.textContent);await press(groups[0].querySelectorAll('button')[1],'lựa chọn khác');assert.notEqual(plain(dialog.querySelector('.ef-ticket strong')!.textContent),before);
   }else if(block.type==='messages'){
    const chips=all('.ef-chips button',dialog),tones=all('.ef-tones button',dialog);await press(chips.at(-1),'tình huống cuối');if(tones.length)await press(tones.at(-1),'giọng cuối');assert.equal(plain(dialog.querySelector('.ef-sent')!.textContent),block.cases.at(-1)!.texts.at(-1));
   }else if(block.type==='calc'){
    assert.ok(plain(dialog.querySelector('.ef-answer .ef-big')!.textContent));assert.ok(all('.ef-slide',dialog).every(slide=>slide.getAttribute('aria-label')||slide.getAttribute('aria-labelledby')));
   }
   if(bags){
    // Sang món kế tiếp ngay trong bảng, rồi mở bài dài hơn ở Thư viện.
    const list=EXPLORE_EDITORIAL.filter(entry=>entry.topic===topic),next=list[(list.indexOf(item)+1)%list.length];await press(panel().querySelector('.ef-next'),'món kế tiếp');assert.equal(plain(panel().querySelector('header h3,header h2')!.textContent),next.title);
    if(FINDS[next.id].read){await press(panel().querySelector('.ef-deep'),'đọc kỹ hơn');assert.equal(articles.at(-1),FINDS[next.id].read);assert.equal(document.querySelector('[role="dialog"]'),null);}else await close();
   }else{await press(panel().querySelector('.ex-primary'),'nút chính');assert.equal(opened.at(-1),item.tool);assert.equal(document.querySelector('[role="dialog"]'),null);}
  }
  await press(starts('Quay lại'),'nút quay lại');
 }
 // Video và podcast: mở từ túi (hay ô) Xem và Nghe, nhảy tới từng đoạn, rồi sang bài đi cùng.
 for(const kind of ['watch','listen'] as const){
  const list=bagsOf(kind),{spans}=MEDIA_SPANS[kind];
  await press(bags?starts(kind==='watch'?'Xem, ':'Nghe, '):document.querySelector('.ex-door-'+kind),kind);
  if(bags){
   const chips=()=>all('.ef-spans button');assert.equal(chips().length,spans.length+1);assert.equal(all('.ef-card').length,list.length);assert.ok(all('.ef-card').every(card=>/^\d+phút/.test(plain(card.querySelector('.ef-big')!.textContent))));
   for(const [index] of spans.entries()){await press(chips()[index+1],'nhóm '+index);const count=list.filter(item=>spanOf(kind,item.minutes!)===index).length;assert.equal(all('.ef-card').length,count);assert.ok(plain(document.querySelector('.ef-spans [role="status"]')!.textContent).startsWith(count+' '));assert.equal(chips().filter(chip=>chip.getAttribute('aria-pressed')==='true').length,1);assert.equal(all('.ef-card').filter(card=>!card.hasAttribute('data-wide')).length%2,0);}
   await press(chips()[0],'Tất cả');
  }
  for(const item of kind==='watch'?EXPLORE_VIDEOS:EXPLORE_PODCASTS){
   const name='title' in item?item.title:item.episode,{moments=[],points=[],asks=[],pair}=MEDIA[item.id],mate=EXPLORE_EDITORIAL.find(entry=>entry.id===pair)!;
   await press(starts((kind==='watch'?'Mở video ':'Mở podcast ')+name),'thẻ '+name);played++;const dialog=panel(),frame=()=>panel().querySelector('iframe')!;
   assert.equal(title(),name);assert.ok(plain(dialog.querySelector('header')!.textContent).includes(item.minutes+' phút'));assert.ok(plain(dialog.textContent).includes(item.description));assert.equal(dialog.querySelector('.ex-panel-art')!.getAttribute('src'),item.image);
   assert.equal(all('.ef-marks button',dialog).length,moments.length);assert.equal(all('.ef-points li',dialog).length,points.length);assert.equal(all('.ef-keep li',dialog).length,asks.length);assert.equal(dialog.querySelectorAll('button button,a button,button a').length,0);
   for(const link of all('a',dialog)){assert.equal(link.getAttribute('target'),'_blank');assert.match(link.getAttribute('rel')||'',/noopener/);}
   if('youtube' in item){
    assert.ok(frame().getAttribute('src')!.startsWith(`${YOUTUBE}/embed/${item.youtube}?`));assert.doesNotMatch(frame().getAttribute('src')!,/autoplay|start=/,'mở bảng thì chưa tự phát');
    if(moments.length){
     // Chưa phát: khung nạp lại từ đúng giây. Đang phát: tua thẳng, không nạp lại; tin từ nơi khác thì bỏ qua.
     const marks=()=>all('.ef-marks button',panel()),lit=()=>marks().findIndex(mark=>mark.getAttribute('aria-current')==='true');assert.equal(lit(),-1);await press(marks()[1],'đoạn thứ hai');assert.ok(frame().getAttribute('src')!.endsWith(`&start=${secondsOf(moments[1][0])}&autoplay=1`));assert.equal(lit(),1);
     const sent:string[]=[],tell=(data:unknown,origin=YOUTUBE)=>settle(()=>{window.dispatchEvent(Object.assign(new window.Event('message'),{data:JSON.stringify(data),origin,source:frame().contentWindow}));});Object.defineProperty(frame(),'contentWindow',{value:{postMessage:(message:string,origin:string)=>{assert.equal(origin,YOUTUBE);sent.push(JSON.parse(message).func);}}});
     await tell({event:'infoDelivery',info:{playerState:1,currentTime:0}},'https://example.test');await press(marks()[0],'đoạn đầu');assert.equal(sent.length,0,'tin lạ thì không tính là đang phát');assert.ok(frame().getAttribute('src')!.includes(`&start=${secondsOf(moments[0][0])}&`));
     Object.defineProperty(frame(),'contentWindow',{configurable:true,value:{postMessage:(message:string,origin:string)=>{assert.equal(origin,YOUTUBE);sent.push(JSON.parse(message).func);}}});
     await tell({event:'onStateChange',info:1});await tell({event:'infoDelivery',info:{currentTime:secondsOf(moments.at(-1)![0])+1}});assert.equal(lit(),moments.length-1,'đoạn đang phát sáng lên theo');
     const before=frame().getAttribute('src');await press(marks()[1],'đoạn thứ hai');assert.deepEqual(sent,['seekTo','playVideo']);assert.equal(frame().getAttribute('src'),before);assert.equal(lit(),1);
    }
    if(!bags){await press(panel().querySelector('.ex-primary'),'nút chính');assert.equal(opened.at(-1),item.tool);assert.equal(document.querySelector('[role="dialog"]'),null);continue;}
   }else assert.ok(frame().getAttribute('src')!.endsWith('/'+item.spotify));
   assert.ok(plain(panel().querySelector('.ef-next')!.textContent).includes(mate.title));await press(panel().querySelector('.ef-next'),'bài đi cùng');assert.equal(title(),mate.title);assert.equal(all('.ef-keep li',panel()).length,3);await close();
  }
  await press(starts('Quay lại'),'nút quay lại');
 }
 if(bags){
  // Túi Đọc: mỗi chủ đề một hàng; mở túi chủ đề từ đây thì quay lại vẫn về túi Đọc.
  await press(starts('Đọc, '),'túi Đọc');assert.equal(all('.ef-lane').length,topicChips().length);assert.equal(all('.ef-lane .ef-card').length,bagsOf('read').length);
  await press(named('Mở túi Tiền bạc'),'mở túi từ hàng');assert.equal(plain(document.querySelector('.eb-room h2')!.textContent),'Tiền bạc');await press(named('Quay lại túi Đọc'),'nút quay lại');assert.equal(plain(document.querySelector('.eb-room h2')!.textContent),'Túi Đọc');assert.equal(label(),`${bagsOf('read').length} bài viết ngắn`);
  await press(starts('Quay lại'),'nút quay lại');assert.match(plain(document.body.textContent),/Hôm nay mở được gì\?/);
  // Kệ của bạn: đã mở mọi bài nên đủ mặt; bạn mới về đứng đầu, chạm vào thì mở lại bài.
  const total=EXPLORE_EDITORIAL.length;await press(starts(`Kệ của bạn, Đủ cả ${total} bạn rồi!`),'dải Kệ của bạn');assert.equal(plain(document.querySelector('.eb-room h2')!.textContent),'Kệ của bạn');assert.equal(label(),`${total} bạn đã về đủ`);assert.equal(plain(document.querySelector('.ke-bar b')!.textContent),`${total}/${total}`);
  assert.equal(all('.ke-row').length,Math.ceil(total/4));assert.equal(all('.ke-row [data-away]').length,0);assert.deepEqual(all('.ke-row span').map(name=>plain(name.textContent)).sort(),Object.values(FRIENDS).sort());assert.equal(Object.keys(JSON.parse(localStorage.getItem('ttl-explore-shelf')!)).length,total,'video và podcast không lên kệ');
  await press(named('Heo Đất, đọc lại Không có lương, trụ được mấy tháng?'),'Heo Đất');assert.equal(title(),'Không có lương, trụ được mấy tháng?');assert.equal(document.querySelector('.ke-came'),null,'đọc lại thì không báo nữa');
  // Chia sẻ: máy không vẽ được thẻ thì vẫn chép được link. Đóng bảng chia sẻ thì bài còn nguyên.
  let copied='';Object.defineProperty(globalThis,'navigator',{configurable:true,value:{clipboard:{writeText:async(text:string)=>{copied=text;}}}});
  await press(named('Chia sẻ',panel()),'nút chia sẻ');const sheet=all('[role="dialog"]').at(-1)!;assert.equal(plain(sheet.querySelector('header h3,header h2')!.textContent),'Chia sẻ món này');await settle();assert.match(plain(sheet.querySelector('.kt-view')!.textContent),/vẫn gửi được link/);
  await press(named('Chép link',sheet),'chép link');assert.ok(copied.endsWith(linkPath('editorial:runway')),copied);assert.equal(plain(sheet.querySelector('.kt-said')!.textContent),'Đã chép link.');
  await press(sheet.querySelector('header .life-icon'),'đóng bảng chia sẻ');assert.equal(all('[role="dialog"]').length,1);assert.equal(title(),'Không có lương, trụ được mấy tháng?');await close();await press(starts('Quay lại'),'nút quay lại');
  // Từ túi này sang thẳng túi khác.
  await press(starts('Bữa ăn'),'chủ đề');await press(named('Nếp sống',document.querySelector('.eb-topics')!),'túi khác');assert.equal(plain(document.querySelector('.eb-room h2')!.textContent),'Nếp sống');
 }
 if(!bags)assert.equal(localStorage.getItem('ttl-explore-shelf'),null);
 await settle(()=>root.unmount());
}
assert.equal(seen,EXPLORE_EDITORIAL.length*2);assert.equal(played,(EXPLORE_VIDEOS.length+EXPLORE_PODCASTS.length)*2);assert.deepEqual(errors,[],'không có lỗi nào khi vẽ');
console.log(`PASS: mở ${seen} bài, ${played} video và podcast ở hai bản thiết kế, bấm thử từng đoạn video, thẻ lật, lựa chọn, câu hỏi, bộ đếm, bộ ghép, tin nhắn mẫu, món kế tiếp, Thư viện, Kệ của bạn và chia sẻ.`);
