import assert from 'node:assert/strict';
import React from 'react';
import {parseHTML} from 'linkedom';
import {ClothingWorkspace} from '../components/clothing-workspace';
import {fixture} from './wardrobe-care-ui-fixture';
import {emptyClothing} from '../lib/clothing-records.mjs';
import {migrateClothing} from '../lib/wardrobe-domain.mjs';
import {clothingDayKey,clothingWeek} from '../lib/clothing-fit.mjs';
import {CLOTHING_LOOKS,type ClothingView} from '../content/clothing-catalog';
const {window,document}=parseHTML('<html><body><div class="iphone-shell"><section class="mini-app-screen app-clothing"><div class="mini-app-scroll"><main id="root"></main></div></section></div></body></html>');
Object.assign(globalThis,{window,document,IS_REACT_ACT_ENVIRONMENT:true,requestAnimationFrame:(fn:any)=>{fn();return 1;},cancelAnimationFrame:()=>{}});
(window as any).matchMedia=()=>({matches:true,addEventListener:()=>{},removeEventListener:()=>{}});
(window.Element.prototype as any).getClientRects=()=>[{width:320,height:640}];(window.Element.prototype as any).scrollTo=function(){};
const {createRoot}=await import('react-dom/client'),root=createRoot(document.getElementById('root')!),today=clothingDayKey();
fixture.values.clothing=migrateClothing({...emptyClothing(),wardrobe:{'tee-white':'ready','trouser-cream':'ready'}});
let view:ClothingView='home';const guards:any[]=[],opened:string[]=[];
const render=()=>root.render(<ClothingWorkspace key={fixture.accountId} view={view} onViewChange={next=>{view=next;render();}} isDark={false} onAppearance={()=>{}} onOpen={app=>opened.push(app)} onExitGuardChange={guard=>guards.push(guard)} onLiveChange={()=>{}}/>);fixture.refresh=render;
const state=()=>fixture.values.clothing,page=()=>document.body.textContent!.replace(/\u00a0/g,' '),named=(e:Element)=>(e.getAttribute('aria-label')||'')+' '+(e.textContent||'').replace(/\u00a0/g,' ').trim();
const find=(label:string)=>{const all=[...document.querySelectorAll<HTMLButtonElement>('button')],hit=all.find(b=>b.getAttribute('aria-label')===label||b.textContent?.trim()===label)||all.find(b=>named(b).includes(label));assert.ok(hit,'Thấy nút: '+label);return hit!;};
const props=(e:Element)=>(e as any)[Object.keys(e).find(key=>key.startsWith('__reactProps$'))!];
const click=(label:string)=>React.act(async()=>{const b=find(label);assert.ok(!props(b).disabled,'Nút dùng được: '+label);b.dispatchEvent(new window.Event('click',{bubbles:true}));});
const change=(label:string,value:string)=>React.act(async()=>{const e=document.querySelector(`[aria-label="${label}"]`);assert.ok(e,label);props(e!).onChange({target:{value}});});
const open=(next:ClothingView)=>React.act(async()=>{view=next;render();});
const frame=document.querySelector<HTMLElement>('.app-clothing')!;
await React.act(async()=>render());assert.equal(frame.dataset.clTone,'sun');

// Khám phá: đổi một món thì chuyển sang bộ ghép, chưa ghi gì; lưu và mặc mới ghi.
assert.match(page(),/Denim dạo phố/);const writes=fixture.writes;await click('Tote đen');assert.match(page(),/Bộ bạn vừa đổi/);assert.ok(document.querySelector('.cl-now[data-figure=fit]'));assert.equal(fixture.writes,writes,'Đổi thử không ghi dữ liệu');
await click('Lưu bộ vừa đổi');assert.equal(state().boards.length,1);assert.equal(state().boards[0].selection.bag,'tote-black');assert.equal(state().boards[0].day,'');await click('Lưu bộ vừa đổi');assert.equal(state().boards.length,1,'Lưu lại không tạo bản trùng');
await click('Mặc bộ này');assert.equal(state().boards.length,1);assert.equal(state().boards[0].day,today);assert.match(page(),/Hôm nay mặc bộ này/);await click('Về bộ gốc');assert.ok(document.querySelector('.cl-now[data-figure=wear]'));await click('Xem bộ khác');assert.doesNotMatch(document.querySelector('.cl-now h2')!.textContent!,/Denim/);

// Đã lưu: ghi đã mặc, đem đúng món đi giặt, hẹn bộ cho một ngày còn trống.
await open('saved');assert.match(page(),/Bảy ngày tới mặc gì/);await click('Đã mặc bộ này');assert.equal(state().boards[0].wornOn,today);assert.match(page(),/Món nào cần giặt\?/);await click('Áo thun trắng');assert.equal(state().wardrobe['tee-white'],'laundry');await click('Đã mặc hôm nay');assert.equal(state().boards[0].wornOn,undefined,'Bấm nhầm thì bỏ được');
const later=(clothingWeek(today,[]) as {key:string;weekday:string;full:string}[])[3];await click('Chọn bộ cho '+later.weekday+' '+later.full);assert.match(document.querySelector('[role=dialog]')!.textContent!,/Bộ mẫu trong Lookbook/);await click('Chọn Đi làm, nhẹ mà gọn');assert.equal(state().boards[0].day,later.key);assert.deepEqual(state().boards[0].selection,CLOTHING_LOOKS[1].selection);assert.equal(document.querySelector('[role=dialog]'),null);

// Phối đồ: màu nền và nhãn dán đi theo bộ đã lưu; quay lại từng bước.
await open('mix');assert.equal(frame.dataset.clTone,'grass');await click('Nền hồng');assert.equal(frame.dataset.clTone,'pink');await click('Nhãn dán');await click('Dán nhãn Remix');assert.ok(document.querySelector('[data-key=sticker]'));await click('Quay lại một bước');assert.equal(document.querySelector('[data-key=sticker]'),null);await click('Dán nhãn Remix');
const body=document.querySelector('[data-key=top] .cl-placed-body')!;await React.act(async()=>props(body).onKeyDown({key:'ArrowRight',preventDefault(){}}));const count=state().boards.length;await click('Lưu bảng này');assert.equal(state().boards.length,count+1);assert.equal(state().boards[0].layout?.tone,'pink');assert.equal(state().boards[0].layout?.sticker,'remix');assert.ok(state().boards[0].layout?.items.top);assert.ok(props(find('Quay lại một bước')).disabled===false);
await click('Chọn áo jersey xanh');assert.equal(state().selection.top,'jersey-blue');await click('Vuốt hàng');assert.equal(frame.dataset.clTone,'sky');await click('Giữ áo jersey xanh');assert.deepEqual(state().locked,['top']);await click('Trộn bộ khác');assert.equal(state().selection.top,'jersey-blue','Món đang giữ không bị trộn');assert.match(page(),/Vừa trộn xong/);await click('Dán hình');

// Đi đâu: câu có ba chỗ trống, đổi là kết quả đổi theo.
await open('occasion');await change('Chọn dịp mặc','Dự tiệc');assert.equal(state().occasion,'Dự tiệc');await change('Chọn gu','Thanh lịch');assert.match(page(),/bộ hợp với câu này/);assert.ok(document.querySelector('[aria-label="Xem outfit Tối hẹn, vừa đủ nổi bật"]'));

// Lookbook: ưng thì ghim, bỏ qua thì không; mở một bộ, giữ một món để tự phối.
await open('looks');assert.equal(document.querySelectorAll('.cl-library .cl-card-open').length,CLOTHING_LOOKS.length,'Gu chọn ở Đi đâu không lọc luôn Lookbook');const under=document.querySelector('.cl-deck-card.is-next')!,shade=under.getAttribute('data-tone');assert.equal(under.getAttribute('aria-hidden'),'true');assert.match(under.querySelector('strong')!.textContent!,/Đi làm/);await click('Ưng Ít món, vẫn có gu');assert.equal(document.querySelector('.cl-deck-card.is-top')!.getAttribute('data-tone'),shade,'Thẻ nằm dưới dựng lên giữ nguyên màu');assert.deepEqual(state().pins,['clean']);await click('Bỏ qua Đi làm, nhẹ mà gọn');assert.deepEqual(state().pins,['clean']);await click('Quay lại bộ trước');assert.match(document.querySelector('.cl-deck-card.is-top .cl-deck-open strong')!.textContent!,/Đi làm/);
await click('Xem outfit Denim dạo phố');assert.equal(frame.dataset.clView,'detail');assert.match(page(),/Bộ này có 5 món/);await click('Sneaker đen, chưa ghi trong tủ');await click('Tôi có món này');assert.equal(state().wardrobe['sneaker-black'],'ready');await click('Giữ món, tự phối');assert.equal(view,'mix');assert.ok(state().locked.includes('shoes'));assert.equal(state().selection.shoes,'sneaker-black');

// So sánh và mặc lại dùng đúng món.
await open('looks');await click('Thêm vào so sánh: Denim dạo phố');await click('Thêm vào so sánh: Mang theo một ngày dài');await click('So sánh hai outfit đã chọn');assert.match(page(),/Khác nhau ở đâu/);assert.match(page(),/Dùng chung 1 món/);await click('Quay lại');
await open('home');await click('Mặc lạiMột món, nhiều bộ');assert.match(page(),/Một món, nhiều lần mặc/);await click('Chọn áo thun trắng');assert.equal(document.querySelectorAll('.cl-rewear .cl-card-open').length,CLOTHING_LOOKS.filter(look=>look.selection.top==='tee-white').length);await click('Quay lại');

// Bảng chuyển trang có công tắc giảm chuyển động riêng cho Mặc gì.
await open('home');await click('Chuyển hướng trang Mặc gì');const calm=()=>React.act(async()=>{const input=document.querySelector('.cl-switches.is-sheet input')!;props(input).onChange({target:{checked:!state().still}});});await calm();assert.equal(state().still,true);assert.ok(document.querySelector('.clothing-os.clothing-still'));await calm();assert.equal(state().still,false);await click('Đóng');

// Tủ đồ: món ở giữa thanh treo, đổi trạng thái, rồi phối quanh món đó.
await open('capsule');await click('Phần dưới');await click('Quần suông trắng ngà');await click('Đem giặt');assert.equal(state().wardrobe['trouser-cream'],'laundry');assert.deepEqual(state().entries!['trouser-cream'].pendingCare,['needsWash']);await click('Đã giặt xong');assert.equal(state().wardrobe['trouser-cream'],'ready');assert.deepEqual(state().entries!['trouser-cream'].pendingCare,[],'Việc giặt được khép lại');await click('Phối với món này');assert.equal(view,'mix');assert.equal(state().selection.bottom,'trouser-cream');
await open('prepare');await click('Đổi món Quần suông trắng ngà');assert.equal(view,'mix');await open('prepare');await click('Soạn đồ nhanh cho chuyến đi');assert.deepEqual(opened,['pack']);
await React.act(async()=>root.unmount());assert.equal(frame.dataset.clTone,undefined,'Rời trang thì đầu trang trả lại màu chung');
console.log('Mặc gì: đổi món, mặc hôm nay, bảng dán, hẹn ngày, quẹt gu, so sánh, mặc lại và tủ đồ chạy đúng trên dữ liệu thật của người dùng.');
