import assert from 'node:assert/strict';
import React from 'react';
import {parseHTML} from 'linkedom';
import {AccountProvider} from '../components/account-provider';
import {ExploreDraftProvider} from '../components/explore-drafts';
import {HomeExplore} from '../components/home-explore';
import {ExploreDesignPin} from '../lib/explore-design-live';
import {EXPLORE_EDITORIAL} from '../content/explore-catalog';

// Trang 2 của Màn hình chính với một vị khách: mở Đọc, Xem, Nghe, Chơi tại chỗ, qua hết các trang của mọi bài, đổi thẻ, đóng thẻ, rời trang.
const RealDate=Date,NOW=RealDate.parse('2027-01-10T08:00:00+07:00');globalThis.Date=class extends RealDate{constructor(...args:unknown[]){super(...(args.length?args:[NOW]) as [number]);}static now(){return NOW;}} as DateConstructor;
const {window,document}=parseHTML('<html><body><div class="iphone-shell"><section class="home-page"><div id="root"></div></section></div></body></html>');
class MemoryStorage{values=new Map<string,string>();get length(){return this.values.size;}key(i:number){return [...this.values.keys()][i]||null;}getItem(k:string){return this.values.get(k)||null;}setItem(k:string,v:string){this.values.set(k,String(v));}removeItem(k:string){this.values.delete(k);}}
Object.assign(globalThis,{window,document,Event:window.Event,CustomEvent:window.CustomEvent,localStorage:new MemoryStorage(),sessionStorage:new MemoryStorage(),HTMLElement:window.HTMLElement,IS_REACT_ACT_ENVIRONMENT:true,requestAnimationFrame:(run:()=>void)=>setTimeout(run,0),cancelAnimationFrame:clearTimeout,ResizeObserver:class{observe(){}disconnect(){}},getComputedStyle:()=>({transform:'none',getPropertyValue:()=>''})});
window.HTMLElement.prototype.scrollTo=()=>{};document.documentElement.dataset.reduceMotion='true';
globalThis.fetch=(async(path:string)=>{if(path==='/api/account/auth-session')return Response.json({ok:true});if(path==='/api/account/session')return Response.json({kind:'guest'});throw Error('Khách mở trang 2 thì không được gọi '+path);}) as typeof fetch;
const errors:string[]=[];console.error=(...args:unknown[])=>{errors.push(args.map(String).join(' ').slice(0,300));};
let paused=0;Object.assign(globalThis,{testMusic:{playing:true,togglePlay(){paused++;}}});
const {createRoot}=await import('react-dom/client');
const settle=(work:()=>void=()=>{})=>React.act(async()=>{work();for(let i=0;i<3;i++)await new Promise(resolve=>setTimeout(resolve,1));});
const plain=(text:string|null|undefined)=>(text||'').replaceAll('\u00a0',' '),one=(selector:string)=>document.querySelector(selector) as HTMLElement|null,all=(selector:string)=>[...document.querySelectorAll(selector)] as HTMLElement[];
const press=(el:Element|undefined|null,name:string)=>{assert.ok(el,'Có '+name);return settle(()=>{el!.dispatchEvent(new window.Event('click',{bubbles:true}));});};
const root=createRoot(document.querySelector('#root')!);const seen:string[]=[],opened:string[]=[];let close:(()=>void)|null=null;
const setClose=(next:(()=>void)|null)=>{close=next;};
const draw=(active:boolean,inPlace=true)=>settle(()=>root.render(<ExploreDesignPin.Provider value="canh-cua"><AccountProvider><ExploreDraftProvider><HomeExplore active={active} ready onOpen={id=>{opened.push(id);}} {...(inPlace?{onAll:(filter:string)=>{seen.push(filter);},onWidget:setClose}:{})}/></ExploreDraftProvider></AccountProvider></ExploreDesignPin.Provider>));

// Lúc chưa chạm: có hay không có phần này thì trang vẽ y như nhau, chỉ khác hình trên ô Xem.
const watch=()=>one('.ex-doors>.ex-door-watch')!,art=()=>watch().querySelector('img')!.getAttribute('src'),rest=()=>one('.home-explore')!.outerHTML.replace(watch().outerHTML,'');
await draw(true,false);const plainRest=rest();assert.equal(art(),'/meal-assets/coffee.webp');await draw(true);assert.equal(rest(),plainRest);assert.equal(art(),'/assets/watch-tv.webp');assert.equal(plain(watch().textContent),'Xem12 video mẹo hay');const before=one('.home-explore')!.outerHTML;assert.equal(close,null);

await press(one('.ex-door-read'),'ô Đọc');assert.equal(all('.xw').length,1);assert.equal(typeof close,'function');assert.equal(paused,0,'đọc thì không tắt nhạc');
assert.deepEqual(all('.xw-mini').map(mini=>plain(mini.textContent)),['Xem','Nghe','Chơi']);assert.equal(one('.xw-minis .ex-door-watch img')!.getAttribute('src'),'/assets/watch-tv.webp');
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
await press(all('.xw-pill')[1],'Xem tất cả');assert.deepEqual(seen,['read']);
await settle(()=>close!());assert.equal(all('.xw').length,0);assert.equal(close,null);assert.equal(one('.home-explore')!.outerHTML,before,'đóng rồi thì trang trở lại đúng như lúc đầu');
// Chơi cũng mở tại chỗ, nói rõ là chưa mở, không hứa ngày và không nhắc trò nào; đóng lại hay sang thẻ khác như ba thẻ kia.
const quiet=paused;await press(one('.ex-door-play'),'ô Chơi');assert.equal(one('.xw')!.dataset.room,'play');assert.match(plain(one('.xw')!.textContent),/Chưa mở/);assert.doesNotMatch(plain(one('.xw')!.textContent),/\d|tháng|sắp|trò/i);assert.equal(paused,quiet,'mở Chơi thì không tắt nhạc');assert.deepEqual(all('.xw-mini').map(mini=>plain(mini.textContent)),['Đọc','Xem','Nghe']);assert.deepEqual(opened,[]);
await press(one('.xw-minis .ex-door-read'),'thẻ nhỏ Đọc');assert.equal(one('.xw')!.dataset.room,'read');await press(one('.xw-minis .ex-door-play'),'thẻ nhỏ Chơi');assert.equal(one('.xw')!.dataset.room,'play');
await press(one('.xw .xw-x'),'nút đóng');assert.equal(all('.xw,.xw-fly,[data-flying]').length,0);assert.equal(one('.home-explore')!.outerHTML,before);
assert.deepEqual(errors,[]);await settle(()=>root.unmount());
console.log(`Trang 2: ${titles.size} bài, ${pages} trang, Xem, Nghe, Chơi mở tại chỗ; đóng lại đúng như lúc đầu`);process.exit(0);
