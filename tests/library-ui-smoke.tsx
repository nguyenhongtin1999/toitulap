import assert from 'node:assert/strict';
import React from 'react';
import {parseHTML} from 'linkedom';
import {AccountProvider} from '../components/account-provider';
import {LibraryShelf} from '../components/library-shelf';
import {LIBRARY,LIBRARY_TOPICS} from '../content/library-articles';
import {SEASON_TIME,allBooks,topicBooks} from '../lib/library-books';
import {articlePoints} from '../lib/library';

// Mở thật trang Thư viện với một vị khách, rút từng cuốn, quay bìa cả sáu ngăn, tìm, lọc, đọc đủ 74 bài. Đứng ở ngày 27/12/2026.
const RealDate=Date,NOW=RealDate.parse('2026-12-27T08:00:00+07:00');globalThis.Date=class extends RealDate{constructor(...args:unknown[]){super(...(args.length?args:[NOW]) as [number]);}static now(){return NOW;}} as DateConstructor;
const {window,document}=parseHTML('<html><body><div class="iphone-shell"><div class="mini-app-screen"><header class="mini-app-header"></header><div class="mini-app-scroll"><div id="root"></div></div></div></div></body></html>');
class MemoryStorage{values=new Map<string,string>();get length(){return this.values.size;}key(i:number){return [...this.values.keys()][i]||null;}getItem(k:string){return this.values.get(k)||null;}setItem(k:string,v:string){this.values.set(k,String(v));}removeItem(k:string){this.values.delete(k);}}
Object.assign(globalThis,{window,document,Event:window.Event,CustomEvent:window.CustomEvent,localStorage:new MemoryStorage(),sessionStorage:new MemoryStorage(),HTMLElement:window.HTMLElement,IS_REACT_ACT_ENVIRONMENT:true,requestAnimationFrame:(run:()=>void)=>setTimeout(run,0),cancelAnimationFrame:clearTimeout,ResizeObserver:class{observe(){}disconnect(){}},getComputedStyle:()=>({transform:'none',getPropertyValue:()=>''})});
document.documentElement.dataset.reduceMotion='true';
// linkedom không dàn trang: giữ hộ vị trí cuộn, và cuộn thì báo như trình duyệt.
const moved=new WeakMap<object,{left:number;top:number}>(),place=(el:object)=>{if(!moved.has(el))moved.set(el,{left:0,top:0});return moved.get(el)!;},proto=window.HTMLElement.prototype;
for(const side of ['Left','Top'] as const){const key=side.toLowerCase() as 'left'|'top';Object.defineProperty(proto,'scroll'+side,{configurable:true,get(){return place(this)[key];},set(value:number){place(this)[key]=value;}});}
Object.defineProperty(proto,'clientWidth',{configurable:true,get(){return 366;}});
let jumped:Element|null=null;
Object.assign(proto,{focus(){},scrollIntoView(){jumped=this as unknown as Element;},getBoundingClientRect:()=>({top:0,bottom:0,left:0,right:0,width:0,height:0}),scrollTo(to:{left?:number;top?:number}){Object.assign(place(this),to);(this as unknown as HTMLElement).dispatchEvent(new window.Event('scroll'));}});
globalThis.fetch=(async(path:string)=>{if(path==='/api/account/auth-session')return Response.json({ok:true});if(path==='/api/account/session')return Response.json({kind:'guest'});throw Error('Khách mở Thư viện thì không được gọi '+path);}) as typeof fetch;
const errors:string[]=[];console.error=(...args:unknown[])=>{errors.push(args.map(String).join(' ').slice(0,300));};
const {createRoot}=await import('react-dom/client');
const settle=(work:()=>void=()=>{})=>React.act(async()=>{work();for(let i=0;i<3;i++)await new Promise(resolve=>setTimeout(resolve,1));});
const plain=(text:string|null|undefined)=>(text||'').replaceAll('\u00a0',' '),all=(selector:string,from:ParentNode=document)=>[...from.querySelectorAll(selector)] as HTMLElement[],one=(selector:string,from:ParentNode=document)=>{const el=from.querySelector(selector) as HTMLElement|null;assert.ok(el,'Có '+selector);return el!;};
const press=(el:Element|undefined|null,name='nút')=>{assert.ok(el,'Có '+name);return settle(()=>{el!.dispatchEvent(new window.Event('click',{bubbles:true}));});};
const type=(text:string)=>settle(()=>{const field=one('.lb-search input') as HTMLInputElement;const props=(field as unknown as Record<string,{onChange:(event:unknown)=>void}>)[Object.keys(field).find(key=>key.startsWith('__reactProps'))!];props.onChange({target:{value:text},currentTarget:field});});
const page=()=>one('.mini-app-scroll'),said=()=>plain(one('[role="status"]').textContent);

let back:(()=>void)|null=null,reading:string|null=null;const tools:string[]=[];
const root=createRoot(one('#root'));
await settle(()=>root.render(<AccountProvider><LibraryShelf onOpen={app=>{tools.push(app);}} onBackChange={next=>{back=next;}} onReading={id=>{reading=id;}}/></AccountProvider>));
const books=allBooks(),goBack=()=>settle(()=>{assert.ok(back,'đang đọc thì có nút quay lại');back!();});
assert.equal(plain(one('.lb-top p').textContent),`0 trên ${LIBRARY.length} cuốn đã đọc`);assert.equal(back,null);

// Quầy “Nên đọc lúc này”: năm cuốn, cuốn thứ hai đứng giữa, chạm cuốn bên thì xoay tới, chạm cuốn giữa thì đọc.
const stand=()=>one('.lb-now .lb-stand'),fronts=()=>all('.lb-front',stand());
const standing=(from:ParentNode)=>{const dots=all('.lb-place i',from);assert.equal(dots.filter(dot=>dot.hasAttribute('data-on')).length,1);assert.equal(plain(one('.lb-place .lb-said',from).textContent),`Cuốn ${dots.findIndex(dot=>dot.hasAttribute('data-on'))+1} trên ${dots.length}`);return plain(one('.lb-place .lb-said',from).textContent);},now=()=>one('.lb-now');
assert.equal(fronts().length,5);assert.equal(standing(now()),'Cuốn 2 trên 5');assert.equal(plain(one('.lb-about .lb-read').textContent),'Đọc3 phút');assert.equal(plain(one('.lb-now .lb-line small').textContent),'Dịp cuối năm');
assert.equal(fronts()[1].getAttribute('aria-current'),'true');assert.ok(fronts()[1].getAttribute('aria-label')!.startsWith('Đọc bài: Cuối năm'));
await press(fronts()[2]);assert.equal(standing(now()),'Cuốn 3 trên 5');assert.equal(reading,null,'chạm cuốn bên chỉ xoay tới');assert.equal(fronts()[1].getAttribute('aria-current'),null);
const middle=plain(one('.lb-about h4').textContent);await press(fronts()[2]);assert.ok(reading);assert.equal(plain(books.get(reading!)!.head),middle);assert.equal(plain(one('.lr-cover h2').textContent),middle);
await goBack();assert.equal(reading,null);assert.equal(standing(now()),'Cuốn 3 trên 5','quay lại thì quầy còn ở cuốn đó');
for(const side of all('.lb-side',stand()))assert.match(side.style.cssText||side.getAttribute('style')||'',/perspective\(900px\)|visibility: ?hidden/,'mỗi mặt sách tự mang phép chiếu');

// Sáu ngăn, mỗi cuốn một gáy. Rút cuốn nào ra cuốn đó, chạm lần nữa thì cất vào.
const shelves=()=>all('.lb-shelf');
assert.deepEqual(shelves().map(shelf=>one('h3',shelf).textContent),[...LIBRARY_TOPICS]);
for(const [at,topic] of LIBRARY_TOPICS.entries()){
 const list=topicBooks(topic),shelf=()=>shelves()[at],spines=()=>all('.lb-spine',shelf());
 assert.equal(spines().length,list.length);assert.equal(plain(one('header small',shelf()).textContent),`${list.length} cuốn`);assert.equal(all('.lb-card',shelf()).length,0);
 for(const [i,book] of list.entries()){
  assert.equal(plain(one('span',spines()[i]).textContent).replaceAll(' ',''),book.short.replaceAll(' ',''));
  await press(spines()[i]);assert.equal(all('.lb-card',shelf()).length,1);assert.equal(plain(one('.lb-card h4',shelf()).textContent),book.head);assert.equal(plain(one('.lb-card p',shelf()).textContent),book.sub);
  assert.equal(all('[aria-expanded="true"]',shelf()).length,1);assert.equal(spines()[i].getAttribute('aria-expanded'),'true');
 }
 await press(spines().at(-1));assert.equal(all('.lb-card',shelf()).length,0,'chạm lại thì cất vào');
 // Xem bìa: cả ngăn quay bìa, mở đúng cuốn đang rút; bấm lần nữa thì xếp lại thành gáy.
 await press(spines()[3]);await press(one('.lb-face',shelf()));assert.equal(one('.lb-face',shelf()).getAttribute('aria-pressed'),'true');assert.equal(spines().length,0);assert.equal(all('.lb-front',shelf()).length,list.length);
 assert.equal(standing(shelf()),`Cuốn 4 trên ${list.length}`);assert.equal(plain(one('.lb-card h4',shelf()).textContent),list[3].head);
 await settle(()=>{one('.lb-stand',shelf()).dispatchEvent(Object.assign(new window.Event('keydown',{bubbles:true}),{key:'ArrowRight'}));});assert.equal(plain(one('.lb-card h4',shelf()).textContent),list[4].head,'phím mũi tên xoay sang cuốn kế');
 await press(one('.lb-face',shelf()));assert.equal(spines().length,list.length);assert.equal(all('.lb-place',shelf()).length,0);
}

// Lưu ngay trên kệ: số ở nút lọc, dấu trên gáy và lọc “Đã lưu” cùng đổi.
await press(one('.lb-card .lb-keep'));assert.equal(said(),'Đã lưu để đọc sau.');assert.equal(plain(all('.lb-filters button')[1].textContent),'Đã lưu1');assert.equal(one('.lb-filters button b').textContent,'1');assert.equal(all('.lb-filters button')[1].getAttribute('aria-label'),'Đã lưu 1 cuốn');assert.equal(all('.lb-spine .lb-kept').length,1);
const [season,saved,unread]=[0,1,2].map(i=>()=>all('.lb-filters button')[i]),title=()=>plain(one('#lb-found-title').textContent),cards=()=>all('.lb-grid button');
await press(saved());assert.equal(title(),'1 cuốn đã lưu');assert.equal(cards().length,1);assert.equal(all('.lb-shelf,.lb-now').length,0);await press(saved());assert.equal(shelves().length,6);
await press(season());assert.match(title(),/^\d+ cuốn hợp mùa này$/);assert.ok(cards().length>=3);await press(season());

// Tìm: có dấu hay không dấu đều ra, cuốn khớp nhất đứng đầu; không có thì chỉ cách quay về kệ.
await type('tien dien');assert.match(title(),/^Tìm thấy \d+ cuốn$/);assert.match(cards()[0].getAttribute('aria-label')!,/^Đọc bài: Tiền điện/);const plainFirst=cards()[0].getAttribute('aria-label');await type('Tiền điện');assert.equal(cards()[0].getAttribute('aria-label'),plainFirst);
await press(one('.lb-clear'));assert.equal((one('.lb-search input') as HTMLInputElement).value,'');assert.equal(shelves().length,6);
await type('zzzz');assert.equal(title(),'Chưa có cuốn nào khớp');await press(one('.lb-none button'));assert.equal(shelves().length,6);

// Đọc đủ mọi bài từ lưới bìa: đầu trang là bìa của đúng cuốn, mục lục dẫn tới từng trang, quay lại về đúng chỗ đang xem.
await press(unread());assert.equal(title(),`${LIBRARY.length} cuốn chưa đọc`);assert.equal(cards().length,LIBRARY.length);
for(const [i,book] of [...books.values()].entries()){
 const {article}=book;page().scrollTop=100+i;
 await press(cards()[i]);assert.equal(reading,article.id);assert.equal(page().scrollTop,0,'mở bài từ đầu trang');
 const paper=one('.lb-reading');assert.equal(paper.getAttribute('aria-label'),article.title);assert.ok(paper.classList.contains('lb-'+book.tone)&&one('.lr-cover').classList.contains('lb-look-'+book.look));
 assert.equal(plain(one('.lr-cover h2').textContent),book.head);assert.equal(plain(one('.lr-sub').textContent),book.sub);assert.equal(one('.lr-cover img').getAttribute('src'),book.art);
 assert.deepEqual(all('.lr-toc li button>span:first-child').map(el=>el.textContent),articlePoints(article));assert.deepEqual(all('section.lr-page h3').map(el=>plain(el.textContent)),articlePoints(article).map(plain));
 const last=articlePoints(article).length-1;await press(all('.lr-toc button')[last]);assert.equal(jumped,all('section.lr-page')[last]);
 assert.equal(plain(one('.lr-time').textContent),`${article.minutes} phút đọc${article.season?', hợp '+SEASON_TIME[article.season]:''}`);assert.equal(all('.lr-refs li a').length,article.refs.length);assert.equal(all('.lr-act li').length,article.tryToday.length);
 if(article.target){await press(one('.lr-tool'));assert.equal(tools.at(-1),article.target.app);}else assert.equal(all('.lr-tool').length,0);
 await goBack();assert.equal(page().scrollTop,100+i,'về đúng chỗ trong danh sách');assert.equal(cards().length,LIBRARY.length);
}
// Đọc xong một bài: số đã đọc tăng, cuốn đó rời khỏi “Chưa đọc”; ruy băng lưu và bỏ lưu được.
await press(cards()[0]);const first=reading!;await press(one('.lr-ribbon'));assert.equal(one('.lr-ribbon').getAttribute('aria-pressed'),'true');assert.equal(said(),'Đã lưu để đọc sau.');
await press(one('.lr-done'));assert.equal(plain(one('.lr-done').textContent),'Đã đọc xong');assert.match(plain(one('.lr-time').textContent),/đã đọc$/);
assert.equal(plain(one('.lr-next-text small').textContent),'Đọc tiếp cùng ngăn');const next=one('.lr-next').getAttribute('aria-label')!;await press(one('.lr-next'));assert.notEqual(reading,first);assert.ok(next.endsWith(books.get(reading!)!.article.title));
await goBack();assert.equal(plain(one('.lb-top p').textContent),`1 trên ${LIBRARY.length} cuốn đã đọc`);assert.equal(cards().length,LIBRARY.length-1);await press(unread());
assert.equal(plain(one('header small',shelves()[0]).textContent),`1 trên ${topicBooks(LIBRARY_TOPICS[0]).length}`);assert.equal(all('.lb-spine .lb-done').length,1);
await settle(()=>root.unmount());assert.equal(back,null,'rời Thư viện thì gỡ nút quay lại');
assert.deepEqual(errors,[]);
console.log(`Thư viện: rút và đọc thử ${LIBRARY.length} cuốn trong ${LIBRARY_TOPICS.length} ngăn, mở ${tools.length} công cụ, không có lỗi.`);
process.exit(0);
