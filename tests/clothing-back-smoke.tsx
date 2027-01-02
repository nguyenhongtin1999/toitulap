import assert from 'node:assert/strict';
import React from 'react';
import {parseHTML} from 'linkedom';
import {ClothingWorkspace} from '../components/clothing-workspace';
import {holdScroll} from '../components/clothing-trail';
import {BACK,trailFrame} from './clothing-trail-fixture';
import {fixture} from './wardrobe-care-ui-fixture';
import {emptyClothing} from '../lib/clothing-records.mjs';
import {migrateClothing} from '../lib/wardrobe-domain.mjs';
import type {ClothingReturnView} from '../lib/wardrobe-navigation';
import {chooseWearer,wearerLooks} from '../lib/clothing-wearer.mjs';
import {CLOTHING_PIECES,type ClothingLook,type ClothingView} from '../content/clothing-catalog';
import {CLOTHING_TRENDS} from '../content/clothing-trends';
const {window,document}=parseHTML('<html><body><div class="iphone-shell"><section class="mini-app-screen app-clothing"><div class="mini-app-scroll"><main id="root"></main></div></section></div></body></html>');
const shell=trailFrame(document);
Object.assign(globalThis,{window,document,IS_REACT_ACT_ENVIRONMENT:true,requestAnimationFrame:(fn:any)=>{fn();return 1;},cancelAnimationFrame:()=>{}});
(window as any).matchMedia=()=>({matches:true,addEventListener:()=>{},removeEventListener:()=>{}});
(window.Element.prototype as any).getClientRects=()=>[{width:320,height:640}];(window.Element.prototype as any).getBoundingClientRect=()=>({left:0,top:0,width:300,height:400,right:300,bottom:400});(window.Element.prototype as any).scrollTo=function({left,top}:any){if(left!==undefined)this.scrollLeft=left;if(top!==undefined)this.scrollTop=top;};
const shelf=new Map<string,string>();(globalThis as any).localStorage={getItem:(key:string)=>shelf.get(key)??null,setItem:(key:string,value:string)=>{shelf.set(key,value);},removeItem:(key:string)=>{shelf.delete(key);},get length(){return shelf.size;},key:(index:number)=>[...shelf.keys()][index]??null};
globalThis.fetch=(async()=>new Response('',{status:503})) as typeof fetch;
const RealDate=Date,clock=new RealDate(2026,11,27,7,10).getTime();globalThis.Date=class extends RealDate{constructor(...input:any[]){if(input.length)super(...(input as [any]));else super(clock);}static now(){return clock;}} as DateConstructor;
URL.createObjectURL=()=>'blob:1';URL.revokeObjectURL=()=>{};
const {createRoot}=await import('react-dom/client'),root=createRoot(document.getElementById('root')!);
const fresh=()=>{const blank=migrateClothing({...emptyClothing(),wardrobe:Object.fromEntries(['tee-white','jean-wide-blue','skirt-mini-black','sneaker-white','bag-burgundy'].map(id=>[id,'ready'])),occasion:'Đi chơi',still:true}) as any;return {...blank,...chooseWearer(blank,'nu',CLOTHING_PIECES)} as any;};
fixture.values.clothing=fresh();const LOOKS=wearerLooks('nu') as ClothingLook[];
let view:ClothingView='home',turn=0,asked=0,resume:ClothingReturnView|undefined,capture:(()=>ClothingReturnView|null)|null=null;
const render=()=>root.render(<ClothingWorkspace key={fixture.accountId+turn} resume={resume} onCaptureView={fn=>{capture=fn;}} view={view} asked={asked} onViewChange={next=>{view=next;render();}} isDark={false} onAppearance={()=>{}} onOpen={()=>{}} onExitGuardChange={()=>{}} onLiveChange={()=>{}} onBackChange={shell.onBackChange}/>);fixture.refresh=render;
const plain=(value:string)=>value.replace(/\u00a0/g,' ').trim(),page=()=>plain(document.body.textContent!),named=(e:Element)=>(e.getAttribute('aria-label')||'')+' '+plain(e.textContent||'');
const all=()=>[...document.querySelectorAll<HTMLButtonElement>('button')],has=(label:string)=>all().some(b=>named(b).trim()===label||b.getAttribute('aria-label')===label),find=(label:string)=>{const hit=all().find(b=>b.getAttribute('aria-label')===label||plain(b.textContent||'')===label)||all().find(b=>named(b).includes(label));assert.ok(hit,'Thấy nút: '+label);return hit!;};
const props=(e:Element)=>(e as any)[Object.keys(e).find(key=>key.startsWith('__reactProps$'))!],tap=(e:Element)=>React.act(async()=>{e.dispatchEvent(new window.Event('click',{bubbles:true}));}),click=(label:string)=>tap(find(label)),back=()=>click(BACK);
const title=()=>plain(document.querySelector('[data-page-title]')?.textContent||''),at=()=>{const box=document.querySelector('.clothing-os')!;return [box.getAttribute('data-clothing-view'),box.getAttribute('data-clothing-detail')].filter(Boolean).join('/');},scroller=document.querySelector('.mini-app-scroll')! as any,dock=(label:string)=>tap([...document.querySelectorAll('.clothing-footer button')].find(b=>plain(b.textContent!)===label)!);
const restart=(next:ClothingView)=>React.act(async()=>{turn++;resume=undefined;view=next;render();});
await React.act(async()=>render());

// Trang chính là gốc: chưa có nút trở về. Mở trang nào thì cũng chỉ một nút, nằm trên thanh tiêu đề.
const alone=()=>{const back=all().filter(b=>/^(?:Trở về|Quay lại|Trở lại|Lùi về|Bước trước|Đóng trang)/.test(named(b).trim()));assert.deepEqual(back.map(b=>b.getAttribute('aria-label')),[BACK],at()+' chỉ có một nút trở về');assert.equal(document.querySelector('.clothing-os')!.contains(back[0]),false,'và nút đó nằm ngoài trang');};
assert.ok(!has(BACK));assert.equal(shell.deep(),false);

// Mở một bộ giữa trang rồi trở về: đúng trang, đúng chỗ cuộn, đúng hàng đang kéo, và vẫn là trang lúc nãy chứ không dựng lại.
const shelfRow=document.querySelector('.cl-trio,.cl-shelf')! as any,first=all().find(b=>/^Xem outfit/.test(b.getAttribute('aria-label')||''))!,name=first.getAttribute('aria-label')!.replace('Xem outfit ','');
scroller.scrollTop=791;shelfRow.scrollLeft=148;await tap(first);assert.equal(at(),'home/look');assert.equal(scroller.scrollTop,0,'Trang mới mở ở đầu trang');alone();assert.equal(shell.under(),1);
scroller.scrollTop=402;await tap(document.querySelectorAll('.cl-pose-rail>button')[2]);assert.equal(at(),'home/pose');alone();await click('Gửi bạn cầm máy');assert.equal(at(),'home/shot');alone();assert.equal(shell.under(),3);
await back();assert.equal(at(),'home/pose');await back();assert.equal(title(),name);assert.equal(scroller.scrollTop,402);shelfRow.scrollLeft=0;await back();assert.equal(at(),'home');assert.equal(scroller.scrollTop,791);assert.equal(shelfRow.scrollLeft,148);assert.equal(document.querySelector('.cl-trio,.cl-shelf'),shelfRow);assert.ok(!has(BACK));

// Trang trong một mục, mở mục khác, mở tiếp: trở về qua từng nơi đã qua, không nhảy cóc về trang chính.
await click('Lookbook');assert.equal(at(),'looks');alone();scroller.scrollTop=905;const trend=CLOTHING_TRENDS.find(item=>item.id==='douyin')!;await click('Đọc về gu '+trend.title);assert.equal(title(),trend.title);scroller.scrollTop=1180;
await click('Gu tiếp theo');assert.notEqual(title(),trend.title);assert.equal(at(),'looks/trend');await back();assert.equal(title(),trend.title,'Gu kế tiếp là một trang riêng');assert.equal(scroller.scrollTop,1180);
await tap(all().find(b=>/^Xem phụ kiện |^Xem /.test(b.getAttribute('aria-label')||'')&&document.querySelector('.cl-trend')?.contains(b))||document.querySelector('.cl-trend .cl-rows button')!);const landed=at();assert.notEqual(landed,'looks/trend');await back();assert.equal(title(),trend.title);assert.equal(scroller.scrollTop,1180);await back();assert.equal(at(),'looks');assert.equal(scroller.scrollTop,905);

// Thanh dưới: mục đã mở thì về đúng chỗ đang xem dở, bấm lần nữa thì lên đầu; trở về là về nơi vừa rời.
await dock('Tủ đồ');assert.equal(at(),'capsule');scroller.scrollTop=520;await dock('Phối đồ');assert.equal(scroller.scrollTop,0);scroller.scrollTop=300;await dock('Tủ đồ');assert.equal(scroller.scrollTop,520);await back();assert.equal(at(),'mix');assert.equal(scroller.scrollTop,300);await back();assert.equal(at(),'looks','Hết những mục ở thanh dưới thì về Lookbook đang xem');
await dock('Đã lưu');scroller.scrollTop=400;await dock('Đã lưu');assert.equal(scroller.scrollTop,0);await dock('Khám phá');assert.equal(at(),'home');assert.equal(scroller.scrollTop,791,'Trang chính nằm đúng chỗ cũ');assert.ok(!has(BACK),'Khám phá là gốc');assert.equal(shell.under(),0);

// Ô tìm: trở về đúng từ khoá, đúng bộ lọc, không bật lại bàn phím.
await click('Tìm outfit và cẩm nang');const seek=()=>document.querySelector('.cl-seek')!,box=()=>props(seek().querySelector('input')!);await React.act(async()=>box().onChange({target:{value:'áo'}}));await tap([...seek().querySelectorAll('button')].find(b=>plain(b.textContent!)==='Outfit')!);
await tap(seek().querySelectorAll('.cl-rows button')[1]);assert.equal(at(),'home/look');assert.equal(document.querySelector('.cl-seek'),null);alone();await back();assert.equal(at(),'home');assert.equal(box().value,'áo');assert.ok([...seek().querySelectorAll('[aria-pressed=true]')].some(b=>plain(b.textContent!)==='Outfit'));assert.ok(!box().autoFocus);await click('Đóng');
await click('Tìm outfit và cẩm nang');assert.ok(box().autoFocus,'Mở mới thì gõ được ngay');await React.act(async()=>box().onChange({target:{value:'phụ kiện'}}));await tap(seek().querySelector('.cl-rows button')!);assert.match(at(),/^capsule/);await back();assert.equal(at(),'home');assert.equal(box().value,'phụ kiện','Món và trang mở từ ô tìm cũng trở về ô tìm');await click('Đóng');

// Chuyển hướng trang và trang chính. Đổi bên xem thì bắt đầu lại, không trở về đồ của bên kia.
await click('Chuyển hướng trang Mặc gì');await click('Cẩm nang');assert.equal(at(),'guides');scroller.scrollTop=260;await tap(all().find(b=>/^Xem hướng dẫn /.test(b.getAttribute('aria-label')||''))!);assert.equal(at(),'guides/guide');alone();await back();assert.equal(scroller.scrollTop,260);
await tap(all().find(b=>/^Xem cả \d+ bài /.test(b.getAttribute('aria-label')||''))!);assert.equal(scroller.scrollTop,0);assert.equal(document.querySelectorAll('.cl-chips [aria-pressed=true]').length,1);assert.notEqual(plain(document.querySelector('.cl-chips [aria-pressed=true]')!.textContent!),'Tất cả');await back();assert.equal(plain(document.querySelector('.cl-chips [aria-pressed=true]')!.textContent!),'Tất cả','Xem riêng một nhóm bài rồi trở về cả kệ');assert.equal(scroller.scrollTop,260);await back();assert.equal(at(),'home');
await click('Chuyển hướng trang Mặc gì');await click('Cẩm nang');assert.equal(shell.under(),1);await click('Chuyển hướng trang Mặc gì');await click('Đồ nam');assert.equal(at(),'home');assert.equal(shell.under(),0);assert.ok(!has(BACK),'Đồ nữ đang mở dở không nằm lại dưới trang đồ nam');
await click('Chuyển hướng trang Mặc gì');await click('Đồ nữ');assert.equal(at(),'home');

// Cứu nguy: nút trở về lùi từng bước, hết bước thì về bảng chọn, rồi mới về trang trước.
await restart('care');await click('Cứu nguy');alone();scroller.scrollTop=67;await React.act(async()=>{scroller.dispatchEvent(new window.Event('scroll'));});await click('Bắt đầu');await click('Xong bước này');assert.ok(document.querySelector('[aria-label="Bước 2 trên 3"]'));alone();await back();assert.ok(document.querySelector('[aria-label="Bước 1 trên 3"]'));await back();assert.match(title(),/Còn mấy phút nữa/);assert.equal(scroller.scrollTop,67,'đúng chỗ vừa bấm Bắt đầu');await back();assert.equal(at(),'care');

// Mua rồi thì trang hỏi có nên mua đóng lại, Tủ đồ mở đúng món; trở về không gặp lại trang đã xong việc.
await restart('home');await dock('Tủ đồ');await click('Có nên mua?');alone();await click('Đã mua rồi, cất vào tủ');assert.equal(at(),'capsule');assert.match(page(),/Đã cất .* vào tủ/);await back();assert.equal(at(),'home');

// Sang ứng dụng khác rồi quay lại: cả đường đi còn nguyên, chỉ nhớ trang và chỗ đứng.
await restart('home');scroller.scrollTop=300;await click('Lookbook');scroller.scrollTop=640;await click('Đọc về gu '+trend.title);scroller.scrollTop=88;const saved=capture!()!;assert.deepEqual(saved.trail!.map(step=>[step.view,step.detail,step.top]),[['home',null,300],['looks',null,640],['looks','trend',88]]);assert.ok(!JSON.stringify(saved).includes('personal'),'không mang theo đồ trong tủ');
await React.act(async()=>{turn++;resume=saved;view=saved.view;render();});assert.equal(title(),trend.title);assert.equal(scroller.scrollTop,88);alone();await back();assert.equal(at(),'looks');assert.equal(scroller.scrollTop,640);await back();assert.equal(at(),'home');assert.equal(scroller.scrollTop,300);

// Dữ liệu tài khoản tới muộn thì trang chưa hiện; hiện ra rồi mới đặt đúng chỗ đang đọc.
fixture.ready=false;await React.act(async()=>{turn++;resume=saved;view=saved.view;render();});assert.equal(document.querySelector('.cl-trend'),null);fixture.ready=true;await React.act(async()=>render());assert.equal(scroller.scrollTop,88);

// Nơi khác trong app mở một mục khi đang đứng sâu trong Mặc gì: mở chồng lên, trở về đúng trang đang xem.
await restart('home');await tap(all().find(b=>/^Xem outfit/.test(b.getAttribute('aria-label')||''))!);const reading=title();await React.act(async()=>{asked++;view='saved';render();});assert.equal(at(),'saved');await back();assert.equal(title(),reading);await React.act(async()=>{asked++;view='home';render();});assert.equal(at(),'home','kể cả khi đó là mục đang nằm ngay bên dưới');await back();assert.equal(title(),reading);

// Mở thẳng từ nơi khác: mục đó là trang đầu tiên, trở về thì app quyết định, không có gì nằm bên dưới.
await restart('saved');assert.ok(has(BACK));assert.equal(shell.deep(),false);await back();assert.equal(at(),'home');assert.ok(!has(BACK));

// Đi rất sâu: chỉ sáu trang gần nhất nằm sẵn, nhưng trở về vẫn đủ từng trang.
await restart('looks');await click('Đọc về gu '+trend.title);const walked=[title()];for(let step=0;step<9;step++){scroller.scrollTop=100+step;await click('Gu tiếp theo');walked.push(title());}assert.equal(shell.under(),5);for(let step=8;step>=0;step--){await back();assert.equal(title(),walked[step]);assert.equal(scroller.scrollTop,100+step);}await back();assert.equal(at(),'looks');
assert.ok(LOOKS.length>50);
await React.act(async()=>root.unmount());assert.equal(has(BACK),false,'Rời Mặc gì thì trả nút lại cho app');

// Giữ chỗ: đà cuộn còn trôi thì kéo về đúng chỗ, người dùng chạm vào là buông ngay, hết vài nhịp thì tự thôi.
let beats:(()=>void)[]=[];Object.assign(globalThis,{requestAnimationFrame:(fn:any)=>beats.push(fn),cancelAnimationFrame:()=>{beats=[];}});const beat=()=>beats.shift()?.(),slab=document.createElement('div') as any;
slab.scrollTop=500;holdScroll(slab,500);slab.scrollTop=430;beat();assert.equal(slab.scrollTop,500);slab.dispatchEvent(new window.Event('touchstart'));slab.scrollTop=300;beat();assert.equal(slab.scrollTop,300);assert.equal(beats.length,0);
holdScroll(slab,300);for(let step=0;step<12;step++)beat();assert.equal(beats.length,0);slab.scrollTop=90;beat();assert.equal(slab.scrollTop,90);
console.log('ok');
