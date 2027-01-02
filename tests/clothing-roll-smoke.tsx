import assert from 'node:assert/strict';
import React from 'react';
import {parseHTML} from 'linkedom';
import {ClothingWorkspace} from '../components/clothing-workspace';
import {trailFrame} from './clothing-trail-fixture';
import {fixture} from './wardrobe-care-ui-fixture';
import {emptyClothing} from '../lib/clothing-records.mjs';
import {migrateClothing} from '../lib/wardrobe-domain.mjs';
import {effectiveClothing} from '../lib/clothing-os.mjs';
import {CLOTHING_PIECES,type ClothingView} from '../content/clothing-catalog';
const {window,document}=parseHTML('<html><body><div class="iphone-shell"><section class="mini-app-screen app-clothing"><div class="mini-app-scroll"><main id="root"></main></div></section></div></body></html>');
const shell=trailFrame(document);
Object.assign(globalThis,{window,document,IS_REACT_ACT_ENVIRONMENT:true,requestAnimationFrame:(fn:any)=>{fn();return 1;},cancelAnimationFrame:()=>{}});
(window as any).matchMedia=()=>({matches:true,addEventListener:()=>{},removeEventListener:()=>{}});
(window.Element.prototype as any).getClientRects=()=>[{width:320,height:640}];(window.Element.prototype as any).scrollTo=function(){};
const RealDate=Date;let clock=new RealDate(2026,11,28,7,10).getTime();
globalThis.Date=class extends RealDate{constructor(...input:any[]){if(input.length)super(...(input as [any]));else super(clock);}static now(){return clock;}} as DateConstructor;
const shelf=new Map<string,string>();(globalThis as any).localStorage={getItem:(key:string)=>shelf.get(key)??null,setItem:(key:string,value:string)=>{shelf.set(key,value);},removeItem:(key:string)=>{shelf.delete(key);}};
globalThis.fetch=(async()=>new Response('',{status:503})) as typeof fetch;
const {createRoot}=await import('react-dom/client'),root=createRoot(document.getElementById('root')!);
fixture.values.clothing=migrateClothing({...emptyClothing(),shape:'dress'});
let view:ClothingView='home',turn=0;const render=()=>root.render(<ClothingWorkspace key={turn} view={view} onViewChange={next=>{view=next;render();}} isDark={false} onAppearance={()=>{}} onOpen={()=>{}} onExitGuardChange={()=>{}} onLiveChange={()=>{}} onBackChange={shell.onBackChange}/>);fixture.refresh=render;
const state=()=>fixture.values.clothing,page=()=>document.body.textContent!.replace(/\u00a0/g,' '),named=(e:Element)=>(e.getAttribute('aria-label')||'')+' '+(e.textContent||'').replace(/\u00a0/g,' ').trim(),props=(e:Element)=>(e as any)[Object.keys(e).find(key=>key.startsWith('__reactProps$'))!];
const tap=(e:Element)=>React.act(async()=>{assert.ok(!props(e).disabled);e.dispatchEvent(new window.Event('click',{bubbles:true}));}),find=(label:string)=>{const all=[...document.querySelectorAll('button')],hit=all.find(b=>b.getAttribute('aria-label')===label||b.textContent?.trim()===label)||all.find(b=>named(b).includes(label));assert.ok(hit,'Thấy nút: '+label);return hit!;},click=(label:string)=>tap(find(label));
const sheet=()=>document.querySelector('[role=dialog]'),asked=()=>[...document.querySelectorAll('.cl-similar .cl-roll-grid button')].map(button=>button.getAttribute('aria-label')),book=()=>JSON.parse(shelf.get('ttl-clothing-day-v1:guest')||'{}'),title=()=>document.querySelector('.cl-now h2')!.textContent;
await React.act(async()=>render());

// Tủ trống, mặc một bộ mẫu: hỏi đúng những món của bộ đó, chọn sẵn cả, bỏ được từng món.
await click('Mặc bộ này');assert.match(sheet()!.textContent!,/Bạn có món nào giống thế này\?/);const all=asked();assert.ok(all.length>=3);assert.ok([...document.querySelectorAll('.cl-similar .cl-roll-grid button')].every(button=>button.getAttribute('aria-pressed')==='true'));assert.equal(state().boards.length,0,'Chưa trả lời thì chưa ghi gì');
await click(all[0]!);assert.equal(document.querySelectorAll('.cl-similar [aria-pressed=true]').length,all.length-1);await click('Ghi vào tủ và mặc bộ này');assert.equal(sheet(),null);
const worn=effectiveClothing(state().boards[0].selection,CLOTHING_PIECES) as typeof CLOTHING_PIECES,skipped=worn.find(piece=>piece.name===all[0])!;assert.equal(state().boards[0].day,'2026-12-28');assert.equal(Object.keys(state().wardrobe).length,all.length-1);assert.equal(state().wardrobe[skipped.id],undefined);assert.deepEqual(book().skip,[skipped.id]);assert.match(page(),new RegExp('Đã ghi '+(all.length-1)+' món vào tủ\\. Hôm nay mặc bộ này\\.'));
// Hôm sau, món đã nói là không có thì không bị hỏi lại; “Chỉ mặc hôm nay” không ghi gì vào tủ.
clock=new RealDate(2026,11,29,7,10).getTime();turn++;await React.act(async()=>render());const before=JSON.stringify(state().wardrobe);let met=false;
for(let step=0;step<10&&!met;step++){await click('Mặc bộ này');if(sheet()){met=true;assert.ok(!asked().includes(skipped.name));for(const name of asked())assert.ok(!Object.keys(state().wardrobe).some(id=>CLOTHING_PIECES.find(piece=>piece.id===id)!.name===name),'Món đã có thì không hỏi');}else await click('Xem bộ khác');}
assert.ok(met);await click('Chỉ mặc hôm nay');assert.equal(sheet(),null);assert.equal(JSON.stringify(state().wardrobe),before);assert.ok(state().boards.some(board=>board.day==='2026-12-29'));assert.ok(book().skip.length>1);assert.equal(book().days['2026-12-29'].o,state().boards[0].occasion);

// Thói quen từng thứ: hai thứ Hai liền chọn “Đi làm” thì thứ Hai sau câu đầu trang tự điền “đi làm”.
for(const day of [4,11]){clock=new RealDate(2027,0,day,7,0).getTime();turn++;await React.act(async()=>render());await click('Đi làm');}clock=new RealDate(2027,0,16,8,0).getTime();turn++;await React.act(async()=>render());await click('Đi chơi');
clock=new RealDate(2027,0,18,7,0).getTime();turn++;await React.act(async()=>render());assert.match(document.querySelector('.cl-front')!.textContent!,/^Lựa chọnHôm nay đi làm/);assert.ok(title());

// Tìm: gõ là thấy món trong tủ, bấm vào thì tủ đồ mở đúng món đó.
const mine=CLOTHING_PIECES.find(piece=>state().wardrobe[piece.id])!;await click('Tìm outfit và cẩm nang');const input=document.querySelector('.cl-seek-field input')!;await React.act(async()=>props(input).onChange({target:{value:mine.name}}));const first=document.querySelector('.cl-seek .cl-rows button')!;assert.match(first.textContent!,new RegExp('^'+mine.name));assert.match(first.textContent!,/Trong tủ, sẵn sàng/);await tap(first);assert.equal(view,'capsule');assert.equal(document.querySelector('.cl-sheet>h2')!.textContent,mine.name);
// Nút cộng mở Điểm danh; ô cuối vẫn là chụp món khác. Món đang giặt không bị gỡ bằng một cái chạm.
await click('Thêm món đồ của bạn');assert.match(page(),/Bạn có những món nào\?/);await click('Chụp món khác');assert.match(page(),/Chụp một tấm là xong/);assert.match(page(),/ảnh không gửi đi đâu/);await click('Thêm món không cần ảnh');assert.match(sheet()!.textContent!,/Tên món đồ/);await click('Đóng');fixture.values.clothing={...state(),wardrobe:{...state().wardrobe,[mine.id]:'laundry'},entries:{...state().entries,[mine.id]:{...state().entries![mine.id],availability:'unavailable',careStage:'needsWash',pendingCare:['needsWash']}}} as any;await React.act(async()=>render());await click({top:'Áo, váy',bottom:'Phần dưới',layer:'Khoác',shoes:'Giày',bag:'Túi'}[mine.slot]);await click(mine.name+', đang giặt');assert.equal(state().wardrobe[mine.id],'laundry');assert.match(page(),/Món này đang giặt/);
// Chăm đồ: món chờ giặt nằm sẵn trong giỏ, xong là bấm một nút; bấm nhầm thì trả lại được.
await click('Xong');await React.act(async()=>{view='care';render();});assert.match(page(),/Món nào cần giặt, ủi hay sửa\?/);assert.equal(document.querySelectorAll('.cl-bin-sheet li').length,1);assert.ok(document.querySelector('.cl-bin-sheet li')!.textContent!.startsWith(mine.name));await click('Giặt xong');assert.equal(state().wardrobe[mine.id],'ready');assert.match(page(),/Giỏ giặt đang trống/);assert.match(page(),/sẵn sàng mặc/);assert.equal(document.querySelectorAll('.cl-bin-sheet li').length,0);await click('Hoàn tác');assert.equal(state().wardrobe[mine.id],'laundry');await click('Giặt xong');assert.equal(state().wardrobe[mine.id],'ready');
await React.act(async()=>root.unmount());console.log('Mặc gì: hỏi món tương tự, nhớ câu trả lời, học thói quen từng thứ, tìm món trong tủ, điểm danh và việc cần làm chạy đúng.');
