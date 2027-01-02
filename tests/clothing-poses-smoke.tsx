import assert from 'node:assert/strict';
import React from 'react';
import {parseHTML} from 'linkedom';
import {ClothingWorkspace} from '../components/clothing-workspace';
import {BACK,trailFrame} from './clothing-trail-fixture';
import {fixture} from './wardrobe-care-ui-fixture';
import {emptyClothing} from '../lib/clothing-records.mjs';
import {migrateClothing} from '../lib/wardrobe-domain.mjs';
import {chooseWearer,wearerLooks} from '../lib/clothing-wearer.mjs';
import {CLOTHING_PIECES,type ClothingLook,type ClothingView,type ClothingWearer} from '../content/clothing-catalog';
import {CLOTHING_POSES} from '../content/clothing-poses';
const {window,document}=parseHTML('<html><body><div class="iphone-shell"><section class="mini-app-screen app-clothing"><div class="mini-app-scroll"><main id="root"></main></div></section></div></body></html>');
const shell=trailFrame(document);
Object.assign(globalThis,{window,document,IS_REACT_ACT_ENVIRONMENT:true,requestAnimationFrame:(fn:any)=>{fn();return 1;},cancelAnimationFrame:()=>{}});
(window as any).matchMedia=()=>({matches:true,addEventListener:()=>{},removeEventListener:()=>{}});
(window.Element.prototype as any).getClientRects=()=>[{width:320,height:640}];(window.Element.prototype as any).getBoundingClientRect=()=>({left:0,top:0,width:300,height:400,right:300,bottom:400});(window.Element.prototype as any).scrollTo=function({left,top}:any){if(left!==undefined)this.scrollLeft=left;if(top!==undefined)this.scrollTop=top;};
const shelf=new Map<string,string>();(globalThis as any).localStorage={getItem:(key:string)=>shelf.get(key)??null,setItem:(key:string,value:string)=>{shelf.set(key,value);},removeItem:(key:string)=>{shelf.delete(key);},get length(){return shelf.size;},key:(index:number)=>[...shelf.keys()][index]??null};
globalThis.fetch=(async()=>new Response('',{status:503})) as typeof fetch;
const RealDate=Date,clock=new RealDate(2026,11,27,7,10).getTime();globalThis.Date=class extends RealDate{constructor(...input:any[]){if(input.length)super(...(input as [any]));else super(clock);}static now(){return clock;}} as DateConstructor;
// Bảng vẽ giả: đủ để vẽ xong tấm thẻ, và để đọc lại những chữ đã viết lên thẻ.
const drawn:string[]=[];const make=document.createElement.bind(document);const pen=new Proxy({} as any,{get:(target,key)=>key==='measureText'?(words:string)=>({width:words.length*8}):key==='fillText'?(words:string)=>{drawn.push(words);}:key in target?target[key]:()=>undefined,set:(target,key,value)=>{target[key]=value;return true;}});
(document as any).createElement=(tag:string,...rest:any[])=>{const node=(make as any)(tag,...rest);if(tag==='canvas'){for(const side of ['width','height'])Object.defineProperty(node,side,{value:0,writable:true});node.getContext=()=>pen;node.toBlob=(done:(blob:Blob)=>void)=>done(new Blob(['x'],{type:'image/jpeg'}));}return node;};
let broken=false,urls=0;(globalThis as any).Image=class{onload:any=null;onerror:any=null;width=10;height=10;set src(_:string){queueMicrotask(()=>broken?this.onerror?.():this.onload?.());}};(globalThis as any).Path2D=class{};URL.createObjectURL=()=>'blob:'+ ++urls;URL.revokeObjectURL=()=>{};
const sent:any[]=[];Object.defineProperty(globalThis,'navigator',{configurable:true,value:{userAgent:'thu',onLine:true,language:'vi',canShare:()=>true,share:async(data:any)=>{sent.push(data);}}});
const {createRoot}=await import('react-dom/client'),root=createRoot(document.getElementById('root')!);
const OWN:Record<ClothingWearer,string[]>={nam:['tee-white','jean-blue','sneaker-white','crossbody-black'],nu:['tee-white','jean-blue','sneaker-white','tote-black']};
let view:ClothingView='looks',turn=0;
const fresh=(who:ClothingWearer)=>{const blank=migrateClothing({...emptyClothing(),wardrobe:Object.fromEntries(OWN[who].map(id=>[id,'ready'])),occasion:'Đi chơi',still:true}) as any;return {...blank,...chooseWearer(blank,who,CLOTHING_PIECES)} as any;};
const render=()=>root.render(<ClothingWorkspace key={fixture.accountId+turn} view={view} onViewChange={next=>{view=next;render();}} isDark={false} onAppearance={()=>{}} onOpen={()=>{}} onExitGuardChange={()=>{}} onLiveChange={()=>{}} onBackChange={shell.onBackChange}/>);fixture.refresh=render;
const plain=(value:string)=>value.replace(/\u00a0/g,' ').trim(),page=()=>plain(document.body.textContent!),named=(e:Element)=>(e.getAttribute('aria-label')||'')+' '+plain(e.textContent||'');
const all=()=>[...document.querySelectorAll<HTMLButtonElement>('button')],has=(label:string)=>all().some(b=>named(b).trim()===label),find=(label:string)=>{const hit=all().find(b=>b.getAttribute('aria-label')===label||plain(b.textContent||'')===label)||all().find(b=>named(b).includes(label));assert.ok(hit,'Thấy nút: '+label);return hit!;};
const props=(e:Element)=>(e as any)[Object.keys(e).find(key=>key.startsWith('__reactProps$'))!],tap=(e:Element)=>React.act(async()=>{e.dispatchEvent(new window.Event('click',{bubbles:true}));}),click=(label:string)=>tap(find(label)),wait=()=>React.act(async()=>{await new Promise(done=>setTimeout(done,30));});
const open=(next:ClothingView)=>React.act(async()=>{turn++;view=next;render();}),title=()=>plain(document.querySelector('[data-page-title]')!.textContent!),type=(value:string)=>React.act(async()=>{props(document.querySelector('.cl-seek-field input')!).onChange({target:{value}});});
const seek=async(words:string)=>{await open('home');await click('Tìm outfit và cẩm nang');await type(words);return [...document.querySelectorAll('.cl-seek .cl-rows button')];};
const show=async(look:ClothingLook)=>{fixture.values.clothing=fresh(look.who!);const hit=(await seek(look.title)).find(b=>named(b).includes(look.title));assert.ok(hit,'Tìm ra bộ '+look.title);await tap(hit!);assert.equal(title(),look.title);};
const rail=()=>[...document.querySelectorAll('.cl-pose-rail>button')].map(b=>[plain(b.querySelector('strong')!.textContent!),plain(b.querySelector('small')!.textContent!)]),pose=(name:string)=>tap([...document.querySelectorAll('.cl-pose-rail>button')].find(b=>plain(b.querySelector('strong')!.textContent!)===name)!);
const pictures=()=>[...document.querySelectorAll('.cl-worn>img')],shown=()=>pictures().findIndex(img=>img.hasAttribute('data-on')),loaded=()=>React.act(async()=>{props(pictures()[0]).onLoad({});}),scroller=document.querySelector('.mini-app-scroll')! as any,book=()=>JSON.parse([...shelf].find(([key])=>key.startsWith('ttl-clothing-day-v1:'))?.[1]||'{}');
await React.act(async()=>render());

for(const who of ['nu','nam'] as const){
 const look=(wearerLooks(who) as ClothingLook[]).find(item=>item.id===(who==='nu'?'nu-dy-da':'nam-bt-da'))!;await show(look);
 // Dải đứng dưới hai nút của bộ, có số dáng và lý do từng dáng.
 const list=rail(),first=list[0][0];assert.match(page(),new RegExp('Chụp bộ này'+list.length+' dáng'));assert.equal(first,'Ngoái lại');assert.equal(list[0][1],'Khoe lưng áo');assert.equal(list.at(-1)![0],'Soi gương');assert.ok(document.querySelector('.cl-look>.cl-bar')!.nextElementSibling!.nextElementSibling!.classList.contains('cl-pose-rail'));

 // Mở một dáng: ba dòng, hai góc, vuốt ngang đổi góc.
 scroller.scrollTop=640;await pose(first);const data=CLOTHING_POSES.find(item=>item.who===who&&item.title===first)!;assert.equal(title(),first);assert.equal(scroller.scrollTop,0);assert.deepEqual([...document.querySelectorAll('.cl-pose-rows>li')].map(row=>plain(row.textContent!)),['Chân'+data.legs,'Tay'+data.hands,'Máy'+data.camera]);assert.ok(page().includes(data.wears));
 assert.equal(document.querySelectorAll('.cl-worn-angles').length,0);await loaded();const angles=[...document.querySelectorAll('.cl-worn-angles>button')];assert.deepEqual(angles.map(b=>b.getAttribute('aria-label')),[...data.angles]);assert.equal(shown(),0);await tap(angles[1]);assert.equal(shown(),1);assert.ok(pictures()[1].getAttribute('alt')!.endsWith(data.angles[1].toLowerCase()));
 const box=props(document.querySelector('.cl-worn')!);await React.act(async()=>{box.onPointerDown({clientX:220,clientY:300});box.onPointerUp({clientX:120,clientY:304});});assert.equal(shown(),0);

 // Lưu dáng: chỉ nằm trong sổ trên máy.
 await click('Lưu dáng này');assert.deepEqual(book().poses,[data.id]);assert.ok(has('Bỏ lưu dáng này'));assert.match(page(),/Đã lưu dáng này\. Xem lại ở trang Đã lưu\./);assert.ok(!JSON.stringify(fixture.values.clothing).includes(data.id));

 // Thẻ gửi người cầm máy: vẽ xong rồi mới gửi, thẻ đủ ba dòng, khoảng cách và chiều cao máy.
 drawn.length=0;const standing=document.querySelector('.cl-worn');await click('Gửi bạn cầm máy');assert.ok(has('Gửi thẻ này')&&/Lưu ảnh/.test(page()),'Hai nút đứng sẵn từ lúc mở trang');await wait();assert.equal(title(),'Gửi bạn cầm máy');for(const line of ['Chụp giúp mình','kiểu này nhé',...data.shot!.lines,'Ba bước','máy ngang vai'])assert.ok(drawn.includes(line),line);
 const before=sent.length;await click('Gửi thẻ này');assert.equal(sent.length,before+1);assert.equal(sent.at(-1).files[0].name,'chup-giup-minh.jpg');assert.match(page(),/chỉ gửi đi khi bạn bấm gửi, không kèm tên hay tài khoản/);await click(BACK);assert.equal(title(),first);
 // Quay lại thì người mẫu có ngay, không trống một nhịp.
 assert.ok(standing!.hasAttribute('data-ready'));assert.equal(document.querySelector('.cl-worn'),standing,'vẫn là trang lúc nãy, không dựng lại');assert.equal(document.querySelectorAll('.cl-worn-angles>button').length,2);

 // Dáng khác đi hết vòng rồi về đúng dáng đầu; dáng soi gương không có nút gửi.
 for(const [name] of list.slice(1)){await click('Dáng khác');assert.equal(title(),name);}assert.ok(!has('Gửi bạn cầm máy'));assert.match(page(),/không cần nhờ ai cầm máy/);await click('Dáng khác');assert.equal(title(),first);
 // Lùi về trang của bộ, đúng chỗ đang đứng.
 await click(BACK);assert.equal(title(),look.title);assert.equal(scroller.scrollTop,640);

 // Máy không vẽ được thì nói rõ, không để khung trống.
 broken=true;await pose(first);await React.act(async()=>{props(pictures()[0]).onError({});});assert.match(page(),/Ba dòng dưới đây vẫn đủ để làm theo\./);await click('Gửi bạn cầm máy');await wait();assert.match(page(),/Máy chưa vẽ được thẻ\. Quay lại rồi mở lần nữa nhé\./);assert.ok(find('Gửi thẻ này').hasAttribute('disabled'));broken=false;

 // Đã lưu: có dải khi đã lưu, bỏ lưu thì dải biến mất.
 await open('saved');assert.match(page(),/Dáng đã lưu1 dáng/);await pose(first);assert.equal(title(),first);assert.ok(!has('Dáng khác'),'Chỉ lưu một dáng thì không có dáng nào để đổi');await click('Bỏ lưu dáng này');assert.equal('poses' in book(),false);await click(BACK);assert.doesNotMatch(page(),/Dáng đã lưu/);

 // Tìm: gõ “dáng chụp” ra đủ dáng của bên mình, gõ tên thì ra đúng dáng đó.
 const found=await seek('dáng chụp');assert.ok(found.length>=8);const names=CLOTHING_POSES.filter(item=>item.who===who).map(item=>item.title);assert.ok(found.filter(b=>/Dáng chụp, /.test(named(b))).every(b=>names.some(name=>named(b).includes(name))));
 const sit=(await seek(who==='nu'?'mép ghế':'bậc thềm')).find(b=>named(b).includes('Ngồi'))!;assert.ok(sit);await tap(sit);assert.equal(title(),who==='nu'?'Ngồi mép ghế':'Ngồi bậc thềm');assert.ok(has('Dáng khác'));
}
await React.act(async()=>root.unmount());console.log('Mặc gì: dáng chụp chạy đúng.');
