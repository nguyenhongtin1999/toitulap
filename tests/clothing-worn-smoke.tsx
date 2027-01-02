import assert from 'node:assert/strict';
import React from 'react';
import {parseHTML} from 'linkedom';
import {ClothingWorkspace} from '../components/clothing-workspace';
import {trailFrame} from './clothing-trail-fixture';
import {fixture} from './wardrobe-care-ui-fixture';
import {emptyClothing} from '../lib/clothing-records.mjs';
import {migrateClothing} from '../lib/wardrobe-domain.mjs';
import {chooseWearer,wearerLooks} from '../lib/clothing-wearer.mjs';
import {clothingExtra} from '../lib/clothing-extras.mjs';
import {CLOTHING_PIECES,type ClothingLook,type ClothingView,type ClothingWearer} from '../content/clothing-catalog';
import {WORN_ANGLES,wornFigure} from '../content/clothing-worn';
const {window,document}=parseHTML('<html><body><div class="iphone-shell"><section class="mini-app-screen app-clothing"><div class="mini-app-scroll"><main id="root"></main></div></section></div></body></html>');
const shell=trailFrame(document);
Object.assign(globalThis,{window,document,IS_REACT_ACT_ENVIRONMENT:true,requestAnimationFrame:(fn:any)=>{fn();return 1;},cancelAnimationFrame:()=>{}});
(window as any).matchMedia=()=>({matches:true,addEventListener:()=>{},removeEventListener:()=>{}});
(window.Element.prototype as any).getClientRects=()=>[{width:320,height:640}];(window.Element.prototype as any).getBoundingClientRect=()=>({left:0,top:0,width:300,height:400,right:300,bottom:400});(window.Element.prototype as any).scrollTo=function({left,top}:any){if(left!==undefined)this.scrollLeft=left;if(top!==undefined)this.scrollTop=top;};
const shelf=new Map<string,string>();(globalThis as any).localStorage={getItem:(key:string)=>shelf.get(key)??null,setItem:(key:string,value:string)=>{shelf.set(key,value);},removeItem:(key:string)=>{shelf.delete(key);},get length(){return shelf.size;},key:(index:number)=>[...shelf.keys()][index]??null};
globalThis.fetch=(async()=>new Response('',{status:503})) as typeof fetch;
const RealDate=Date,clock=new RealDate(2026,11,27,7,10).getTime();globalThis.Date=class extends RealDate{constructor(...input:any[]){if(input.length)super(...(input as [any]));else super(clock);}static now(){return clock;}} as DateConstructor;
const {createRoot}=await import('react-dom/client'),root=createRoot(document.getElementById('root')!);
const OWN:Record<ClothingWearer,string[]>={nam:['tee-white','shirt-blue','jean-blue','trouser-charcoal','sneaker-white','loafer-black','crossbody-black'],nu:['tee-white','shirt-pink','dress-blue','skirt-charcoal','jean-blue','sneaker-white','loafer-black','tote-black']};
let view:ClothingView='looks',turn=0;
const fresh=(who:ClothingWearer)=>{const blank=migrateClothing({...emptyClothing(),wardrobe:Object.fromEntries(OWN[who].map(id=>[id,'ready'])),occasion:'Đi chơi',still:true}) as any;return {...blank,...chooseWearer(blank,who,CLOTHING_PIECES)} as any;};
const render=()=>root.render(<ClothingWorkspace key={fixture.accountId+turn} view={view} onViewChange={next=>{view=next;render();}} isDark={false} onAppearance={()=>{}} onOpen={()=>{}} onExitGuardChange={()=>{}} onLiveChange={()=>{}} onBackChange={shell.onBackChange}/>);fixture.refresh=render;
const plain=(value:string)=>value.replace(/\u00a0/g,' ').trim(),page=()=>plain(document.body.textContent!),named=(e:Element)=>(e.getAttribute('aria-label')||'')+' '+plain(e.textContent||'');
const find=(label:string,box:ParentNode=document)=>{const all=[...box.querySelectorAll<HTMLButtonElement>('button')],hit=all.find(b=>b.getAttribute('aria-label')===label||plain(b.textContent||'')===label)||all.find(b=>named(b).includes(label));assert.ok(hit,'Thấy nút: '+label);return hit!;};
const props=(e:Element)=>(e as any)[Object.keys(e).find(key=>key.startsWith('__reactProps$'))!],tap=(e:Element)=>React.act(async()=>{e.dispatchEvent(new window.Event('click',{bubbles:true}));}),click=(label:string,box?:ParentNode)=>{const b=find(label,box);assert.ok(!props(b).disabled,'Nút dùng được: '+label);return tap(b);};
const open=(next:ClothingView)=>React.act(async()=>{turn++;view=next;render();}),title=()=>plain(document.querySelector('[data-page-title]')!.textContent!),pressed=(box:string)=>[...document.querySelectorAll(box+' button[aria-pressed=true]')].map(named),type=(selector:string,value:string)=>React.act(async()=>{props(document.querySelector(selector)!).onChange({target:{value}});});
await React.act(async()=>render());
const stage=()=>document.querySelector('.cl-look-stage')!,pictures=()=>[...document.querySelectorAll('.cl-worn>img')],shown=()=>pictures().findIndex(img=>img.hasAttribute('data-on')),fire=(img:Element,name:'onLoad'|'onError')=>React.act(async()=>{props(img)[name]({});}),mode=()=>pressed('.cl-worn-switch').map(name=>name.trim());
const show=async(look:ClothingLook)=>{fixture.values.clothing=fresh(look.who!);await open('home');await click('Tìm outfit và cẩm nang');await type('.cl-seek-field input',look.title);const hit=[...document.querySelectorAll('.cl-seek button')].find(b=>named(b).includes(look.title));assert.ok(hit,'Tìm ra bộ '+look.title);await tap(hit!);assert.equal(title(),look.title);};
const drag=async(from:number,to:number,down=0)=>{const box=props(document.querySelector('.cl-worn')!);await React.act(async()=>{box.onPointerDown({clientX:from,clientY:300});box.onPointerUp({clientX:to,clientY:300+down});});};

for(const who of ['nu','nam'] as const){
 const LOOKS=wearerLooks(who) as ClothingLook[],models=LOOKS.filter(look=>wornFigure(look.id)),first=models.find(look=>look.style!=='Nét Việt')!,second=models.find(look=>look.style==='Nét Việt')!,plainLook=LOOKS.find(look=>!wornFigure(look.id)&&look.extras?.length)!;
 // Mở trang vẫn là hình phẳng, chưa tải hình nào của người mẫu.
 await show(first);assert.equal(stage().getAttribute('data-figure'),'fit');assert.deepEqual(mode(),['Phẳng']);assert.equal(pictures().length,0);assert.equal(document.querySelectorAll('.cl-worn-angles').length,0);assert.ok(document.querySelector('.cl-look-figure .cl-fit'));assert.match(page(),/Người mẫu là hình dựng, đồ thật có thể rủ khác một chút\. Món nhỏ như nhẫn thì xem ở hình Phẳng\./);

 // Chạm Mặc: trong lúc tải vẫn thấy hình phẳng; tải xong mới thay, và có ba góc.
 await click('Mặc');assert.deepEqual(mode(),['Mặc']);assert.equal(pictures().length,3);assert.equal(stage().getAttribute('data-figure'),'fit');assert.ok(document.querySelector('.cl-look-figure .cl-fit'));assert.equal(find('Mặc').getAttribute('aria-busy'),'true');
 await fire(pictures()[0],'onLoad');assert.equal(stage().getAttribute('data-figure'),'worn');assert.equal(document.querySelector('.cl-look-figure .cl-fit'),null);assert.equal(document.querySelector('.cl-look-stage .cl-side-extras'),null);
 const angles=[...document.querySelectorAll('.cl-worn-angles>button')];assert.deepEqual(angles.map(b=>b.getAttribute('aria-label')),[...WORN_ANGLES]);assert.equal(shown(),0);assert.ok(pictures()[0].getAttribute('alt')!.includes(first.title)&&pictures()[0].getAttribute('alt')!.endsWith('nhìn từ phía trước'));assert.equal(pictures()[1].getAttribute('alt'),'');assert.equal(pictures()[1].getAttribute('aria-hidden'),'true');
 await tap(angles[2]);assert.equal(shown(),2);assert.deepEqual(pressed('.cl-worn-angles').map(name=>name.trim()),['Phía sau']);
 // Vuốt ngang đổi góc và đi hết vòng; vuốt dọc hay chạm nhẹ thì không.
 await drag(200,120);assert.equal(shown(),0);await drag(120,200);assert.equal(shown(),2);await drag(200,190);assert.equal(shown(),2);await drag(200,150,220);assert.equal(shown(),2);

 // Bớt phụ kiện: người mẫu không đổi, trang nói rõ xem ở đâu.
 assert.doesNotMatch(page(),/Người mẫu đeo sẵn/);const extra=clothingExtra(first.extras![0])!;await click('Tháo '+extra.short);assert.match(page(),/Người mẫu đeo sẵn phụ kiện của bộ này\. Thêm hay bớt món nào thì xem ở hình Phẳng\./);await click('Thêm '+extra.short);assert.doesNotMatch(page(),/Người mẫu đeo sẵn/);

 // Mở bộ khác thì nhớ kiểu xem; bộ chưa có người mẫu thì không có nút, vẫn là hình phẳng.
 await show(second);assert.deepEqual(mode(),['Mặc']);assert.equal(pictures().length,3);await fire(pictures()[0],'onLoad');assert.equal(shown(),0);assert.equal(stage().getAttribute('data-figure'),'worn');
 await show(plainLook);assert.equal(document.querySelectorAll('.cl-worn-switch,.cl-worn').length,0);assert.equal(stage().getAttribute('data-figure'),'fit');assert.doesNotMatch(page(),/Người mẫu là hình dựng/);

 // Mất mạng: quay về hình phẳng, nói một câu, chạm lại thì thử tải lại.
 await show(first);await fire(pictures()[0],'onError');assert.deepEqual(mode(),['Phẳng']);assert.equal(pictures().length,0);assert.match(page(),/Chưa tải được người mẫu\. Kiểm tra mạng rồi thử lại\./);await click('Mặc');assert.doesNotMatch(page(),/Chưa tải được người mẫu/);await fire(pictures()[0],'onLoad');assert.equal(stage().getAttribute('data-figure'),'worn');
 // Về Phẳng: hình ghép và phụ kiện trở lại, lần sau mở bộ khác cũng là hình phẳng.
 await click('Phẳng');assert.equal(stage().getAttribute('data-figure'),'fit');assert.ok(document.querySelector('.cl-look-figure .cl-fit'));await show(second);assert.deepEqual(mode(),['Phẳng']);
}
await React.act(async()=>root.unmount());console.log('Mặc gì: người mẫu mặc thử chạy đúng.');
