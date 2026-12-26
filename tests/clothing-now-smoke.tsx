import assert from 'node:assert/strict';
import React from 'react';
import {parseHTML} from 'linkedom';
import {ClothingWorkspace} from '../components/clothing-workspace';
import {fixture} from './wardrobe-care-ui-fixture';
import {emptyClothing} from '../lib/clothing-records.mjs';
import {migrateClothing} from '../lib/wardrobe-domain.mjs';
import {clothingDayKey,clothingWeek} from '../lib/clothing-fit.mjs';
import {CLOTHING_LOOKS,CLOTHING_PIECES,type ClothingView} from '../content/clothing-catalog';
import {clothingWearer,wearerLooks} from '../lib/clothing-wearer.mjs';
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
// Ô chọn mở một bảng nhỏ của app: chạm viên, chọn trong bảng, bảng tự đóng.
const pill=(label:string)=>{const e=[...document.querySelectorAll('.cl-blank')].find(e=>e.getAttribute('aria-label')!.startsWith(label+': '));assert.ok(e,label);return e!;},tap=(e:Element)=>React.act(async()=>{e.dispatchEvent(new window.Event('click',{bubbles:true}));}),options=()=>[...document.querySelectorAll('.cl-pick [role=option]')];
const change=async(label:string,value:string)=>{await tap(pill(label));const option=options().find(e=>e.textContent===value);assert.ok(option,label+' có '+value);await tap(option!);assert.equal(document.querySelector('.cl-pick'),null,'Chọn xong bảng tự đóng');};
const open=(next:ClothingView)=>React.act(async()=>{view=next;render();});
const frame=document.querySelector<HTMLElement>('.app-clothing')!;
await React.act(async()=>render());
const LOOKS=wearerLooks('nam') as typeof CLOTHING_LOOKS;

// Lần đầu mở trang: hỏi đồ nam hay đồ nữ trước, chưa bày món nào và chưa có thanh đáy.
assert.match(page(),/Bạn mặc đồ nam\s*hay đồ nữ\?/);assert.equal(document.querySelector('.cl-now'),null);assert.equal(document.querySelector('.bd-wrap'),null);assert.equal(document.querySelectorAll('.cl-who button').length,2);
await open('capsule');assert.equal(document.querySelectorAll('.cl-who button').length,2,'Mở thẳng mục nào cũng hỏi trước');assert.equal(document.querySelector('.cl-hang'),null);await open('home');
await click('Đồ nam');assert.equal(clothingWearer(state()),'nam');assert.equal(document.querySelector('.cl-who'),null);assert.ok(document.querySelector('.bd-wrap'));assert.deepEqual(state().wardrobe,{'tee-white':'ready','trouser-cream':'ready'},'Chọn bên không đụng tới tủ đồ');

// Câu của Đi đâu đứng đầu trang; bộ lớn ngay dưới đổi theo câu. Hàng chọn buổi và câu luôn chỉ cùng một buổi.
const sections=[...document.querySelector('.cl-home')!.children];assert.equal(sections[0].getAttribute('aria-label'),'Đi đâu');assert.match(sections[0].textContent!,/^Hôm nay đi chơi/);assert.match(sections[0].textContent!,/Thời tiết do bạn chọn, không phải dự báo\.$/);assert.ok(sections[1].classList.contains('cl-now'));assert.equal(sections[0].querySelectorAll('select').length,0,'Không mở bảng chọn của máy');assert.equal(sections[0].querySelectorAll('.cl-blank[aria-haspopup=listbox]').length,3);
const row=()=>[...document.querySelectorAll('[aria-label="Chọn buổi"] button')],picked=()=>row().filter(button=>button.getAttribute('aria-pressed')==='true').map(button=>button.textContent),said=()=>document.querySelector('.cl-say .cl-blank>span')!.textContent;
assert.deepEqual(row().map(button=>button.textContent),['Đi học','Đi làm','Đi chơi','Hẹn gặp','Dự tiệc','Di chuyển']);assert.deepEqual(picked(),['Đi chơi']);assert.ok(document.querySelector('.cl-line .cl-tools [aria-label="Chuyển hướng trang Mặc gì"]'));
await tap(pill('Chọn dịp mặc'));assert.equal(pill('Chọn dịp mặc').getAttribute('aria-expanded'),'true');assert.deepEqual(options().map(e=>e.textContent),['Đi học','Đi làm','Đi chơi','Hẹn gặp','Dự tiệc','Di chuyển']);assert.deepEqual(options().filter(e=>e.getAttribute('aria-selected')==='true').map(e=>e.textContent),['Đi chơi']);assert.equal(document.querySelectorAll('[role=dialog][aria-modal=true] [role=listbox]').length,1,'Nút quay lại của máy đóng được bảng');
const before=JSON.stringify(state());await tap(document.querySelector('.cl-pick-veil')!);assert.equal(document.querySelector('.cl-pick'),null,'Chạm ra ngoài thì đóng');assert.equal(JSON.stringify(state()),before);await tap(pill('Chọn điều kiện nơi đến'));assert.deepEqual(options().map(e=>e.textContent),['Trời nóng','Se lạnh','Có thể mưa','Phòng máy lạnh','Chưa rõ thời tiết']);await React.act(async()=>props(document.querySelector('.cl-pick')!).onKeyDown({key:'Escape',preventDefault(){},stopPropagation(){}}));assert.equal(document.querySelector('.cl-pick'),null);
await tap(pill('Chọn gu'));assert.equal(options().length,1+new Set(LOOKS.map(look=>look.style)).size);assert.equal(document.querySelectorAll('.cl-pick [role=option] img').length,new Set(LOOKS.map(look=>look.style)).size,'Mỗi gu có hình một món thật');await tap(pill('Chọn gu'));assert.equal(document.querySelector('.cl-pick'),null,'Chạm lại viên thì đóng');
await click('Hẹn gặp');assert.equal(state().occasion,'Hẹn gặp');assert.equal(said(),'hẹn gặp');assert.deepEqual(picked(),['Hẹn gặp']);assert.ok([...document.querySelectorAll('.cl-trio button')].every(button=>LOOKS.find(look=>button.getAttribute('aria-label')==='Xem outfit '+look.title)!.occasions.includes('Hẹn gặp')));await change('Chọn dịp mặc','Đi chơi');assert.deepEqual(picked(),['Đi chơi']);

// Khám phá: đổi một món thì chuyển sang bộ ghép, chưa ghi gì; lưu và mặc mới ghi.
assert.match(page(),/Denim dạo phố/);const writes=fixture.writes;await click('Balo đen');assert.match(page(),/Bộ bạn vừa đổi/);assert.ok(document.querySelector('.cl-now[data-figure=fit]'));assert.equal(fixture.writes,writes,'Đổi thử không ghi dữ liệu');
await click('Lưu bộ vừa đổi');assert.equal(state().boards.length,1);assert.equal(state().boards[0].selection.bag,'backpack-black');assert.equal(state().boards[0].day,'');await click('Lưu bộ vừa đổi');assert.equal(state().boards.length,1,'Lưu lại không tạo bản trùng');
await click('Mặc bộ này');assert.equal(state().boards.length,1);assert.equal(state().boards[0].day,today);assert.match(page(),/Hôm nay mặc bộ này/);await click('Về bộ gốc');assert.ok(document.querySelector('.cl-now[data-figure=wear]'));await click('Xem bộ khác');assert.doesNotMatch(document.querySelector('.cl-now h2')!.textContent!,/Denim/);
await change('Chọn dịp mặc','Dự tiệc');assert.equal(state().occasion,'Dự tiệc');const party=LOOKS.filter(look=>look.occasions.includes('Dự tiệc')),hero=()=>document.querySelector('.cl-now h2')!.textContent!.replace(/\u00a0/g,' ');assert.ok(party.some(look=>look.title===hero()));assert.deepEqual(picked(),['Dự tiệc']);assert.ok(page().includes('Xem cả '+party.length+' bộ để dự tiệc'));
const seen=new Set([hero()]);for(let turn=1;turn<party.length;turn++){await click('Xem bộ khác');seen.add(hero());}assert.equal(seen.size,party.length,'Đổi bộ đi hết các bộ hợp dịp đó');await click('Xem bộ khác');assert.ok(seen.has(hero()));
await change('Chọn gu','Sporty');assert.match(page(),/Chưa có bộ khớp cả câu. Đây là bộ gần nhất./);assert.ok(party.some(look=>look.title===hero()));await change('Chọn gu','Nào cũng được');assert.doesNotMatch(page(),/Chưa có bộ khớp cả câu/);await change('Chọn dịp mặc','Đi chơi');

// Đã lưu: ghi đã mặc, đem đúng món đi giặt, hẹn bộ cho một ngày còn trống.
await open('saved');assert.match(page(),/Bảy ngày tới mặc gì/);await click('Đã mặc bộ này');assert.equal(state().boards[0].wornOn,today);assert.match(page(),/Món nào cần giặt\?/);await click('Áo thun trắng');assert.equal(state().wardrobe['tee-white'],'laundry');await click('Đã mặc hôm nay');assert.equal(state().boards[0].wornOn,undefined,'Bấm nhầm thì bỏ được');
const later=(clothingWeek(today,[]) as {key:string;weekday:string;full:string}[])[3];await click('Chọn bộ cho '+later.weekday+' '+later.full);assert.match(document.querySelector('[role=dialog]')!.textContent!,/Bộ mẫu trong Lookbook/);assert.equal(document.querySelectorAll('[role=dialog] .cl-picker>div:last-of-type button').length,LOOKS.length,'Chỉ có bộ mẫu của đồ nam');await click('Chọn Sơ mi xanh, quần navy');assert.equal(state().boards[0].day,later.key);assert.deepEqual(state().boards[0].selection,LOOKS.find(look=>look.id==='nam-office')!.selection);assert.equal(document.querySelector('[role=dialog]'),null);

// Phối đồ: màu nền và nhãn dán đi theo bộ đã lưu; quay lại từng bước.
await open('mix');const board=()=>document.querySelector('.cl-board')!.getAttribute('data-tone');assert.equal(board(),'grass');await click('Nền hồng');assert.equal(board(),'pink');await click('Nhãn dán');await click('Dán nhãn Remix');assert.ok(document.querySelector('[data-key=sticker]'));await click('Quay lại một bước');assert.equal(document.querySelector('[data-key=sticker]'),null);await click('Dán nhãn Remix');
const body=document.querySelector('[data-key=top] .cl-placed-body')!;await React.act(async()=>props(body).onKeyDown({key:'ArrowRight',preventDefault(){}}));const count=state().boards.length;await click('Lưu bảng này');assert.equal(state().boards.length,count+1);assert.equal(state().boards[0].layout?.tone,'pink');assert.equal(state().boards[0].layout?.sticker,'remix');assert.ok(state().boards[0].layout?.items.top);assert.ok(props(find('Quay lại một bước')).disabled===false);
await click('Chọn áo jersey xanh');assert.equal(state().selection.top,'jersey-blue');await click('Vuốt hàng');assert.ok(document.querySelector('.cl-rowstage'));assert.equal(document.querySelector('.cl-row [data-kind=dress]'),null);await click('Giữ áo jersey xanh');assert.deepEqual(state().locked,['top']);await click('Trộn bộ khác');assert.equal(state().selection.top,'jersey-blue','Món đang giữ không bị trộn');assert.match(page(),/Vừa trộn xong/);await click('Dán hình');

// Đi đâu: câu có ba chỗ trống, đổi là kết quả đổi theo.
await open('occasion');await change('Chọn dịp mặc','Dự tiệc');assert.equal(state().occasion,'Dự tiệc');await change('Chọn gu','Thanh lịch');assert.match(page(),/bộ hợp với câu này/);assert.ok(document.querySelector('[aria-label="Xem outfit Tối nay mặc đen"]'));

// Lookbook: ưng thì ghim, bỏ qua thì không; mở một bộ, giữ một món để tự phối.
await open('looks');assert.equal(document.querySelectorAll('.cl-library .cl-card-open').length,LOOKS.length,'Gu chọn ở Đi đâu không lọc luôn Lookbook');const under=document.querySelector('.cl-deck-card.is-next')!,shade=under.getAttribute('data-tone');assert.equal(under.getAttribute('aria-hidden'),'true');assert.match(under.querySelector('strong')!.textContent!,/Ít món/);await click('Ưng Denim dạo phố');assert.equal(document.querySelector('.cl-deck-card.is-top')!.getAttribute('data-tone'),shade,'Thẻ nằm dưới dựng lên giữ nguyên màu');assert.deepEqual(state().pins,['denim']);await click('Bỏ qua Ít món, vẫn có gu');assert.deepEqual(state().pins,['denim']);await click('Quay lại bộ trước');assert.match(document.querySelector('.cl-deck-card.is-top .cl-deck-open strong')!.textContent!,/Ít món/);
await click('Xem outfit Denim dạo phố');assert.match(page(),/Bộ này có 5 món/);await click('Sneaker đen, chưa ghi trong tủ');await click('Tôi có món này');assert.equal(state().wardrobe['sneaker-black'],'ready');await click('Giữ món, tự phối');assert.equal(view,'mix');assert.ok(state().locked.includes('shoes'));assert.equal(state().selection.shoes,'sneaker-black');

// So sánh và mặc lại dùng đúng món.
await open('looks');await click('Thêm vào so sánh: Denim dạo phố');await click('Thêm vào so sánh: Mang theo một ngày dài');await click('So sánh hai outfit đã chọn');assert.match(page(),/Khác nhau ở đâu/);assert.match(page(),/Dùng chung 1 món/);await click('Quay lại');
await open('home');await click('Mặc lạiMột món, nhiều bộ');assert.match(page(),/Một món, nhiều lần mặc/);await click('Chọn áo thun trắng');assert.equal(document.querySelectorAll('.cl-rewear .cl-card-open').length,LOOKS.filter(look=>look.selection.top==='tee-white').length);await click('Quay lại');

// Bảng chuyển trang có công tắc giảm chuyển động riêng cho Mặc gì.
await open('home');await click('Chuyển hướng trang Mặc gì');const calm=()=>React.act(async()=>{const input=document.querySelector('.cl-switches.is-sheet input')!;props(input).onChange({target:{checked:!state().still}});});await calm();assert.equal(state().still,true);assert.ok(document.querySelector('.clothing-os.clothing-still'));await calm();assert.equal(state().still,false);await click('Đóng');

// Tủ đồ: món ở giữa thanh treo, đổi trạng thái, rồi phối quanh món đó.
await open('capsule');await click('Quần');await click('Quần suông trắng ngà');await click('Đem giặt');assert.equal(state().wardrobe['trouser-cream'],'laundry');assert.deepEqual(state().entries!['trouser-cream'].pendingCare,['needsWash']);await click('Đã giặt xong');assert.equal(state().wardrobe['trouser-cream'],'ready');assert.deepEqual(state().entries!['trouser-cream'].pendingCare,[],'Việc giặt được khép lại');await click('Phối với món này');assert.equal(view,'mix');assert.equal(state().selection.bottom,'trouser-cream');
await open('prepare');await click('Đổi món Quần suông trắng ngà');assert.equal(view,'mix');await open('prepare');await click('Soạn đồ nhanh cho chuyến đi');assert.deepEqual(opened,['pack']);

// Đổi sang đồ nữ: mọi thứ bày ra đổi theo, bộ và món đã ghi vẫn còn nguyên; đổi lại thì thấy lại.
const names=(who:'nam'|'nu')=>CLOTHING_PIECES.filter(piece=>piece.who===who).map(piece=>piece.name),others=(who:'nam'|'nu')=>[...names(who==='nam'?'nu':'nam'),...(wearerLooks(who==='nam'?'nu':'nam') as typeof CLOTHING_LOOKS).map(look=>look.title)];
const clean=async(who:'nam'|'nu')=>{for(const next of ['home','looks','occasion','palette','capsule','mix','prepare'] as ClothingView[]){await open(next);const html=document.querySelector('#root')!.innerHTML.replace(/\u00a0/g,' ');for(const name of others(who))assert.ok(!html.includes('>'+name+'<')&&!html.includes('outfit '+name+'"')&&!html.includes('Chọn '+name.toLowerCase()+'"'),next+' của '+who+' còn lẫn '+name);if(who==='nam')assert.doesNotMatch(html,/[Vv]áy|gót thấp/,next);}};
await clean('nam');const kept=structuredClone(state());await open('home');await click('Đang xem đồ nam');assert.equal(clothingWearer(state()),'nu');assert.match(page(),/Trang đang hiện đồ nữ/);
for(const key of ['boards','wardrobe','pins','personal','name','note'] as const)assert.deepEqual(state()[key],kept[key],key+' giữ nguyên khi đổi bên');assert.match(document.querySelector('.cl-now img')!.getAttribute('src')!,/wear-soft/);
await clean('nu');await open('capsule');assert.ok([...document.querySelectorAll('.cl-hang [data-kind=dress]')].length>=3);await open('saved');assert.match(page(),/bộ có đồ nam được cất riêng/);await click('Outfit đã ghim');assert.match(page(),/Chưa ghim outfit nào/);await click('Bộ đã lưu');await click('được cất riêng');assert.equal(clothingWearer(state()),'nam');assert.equal(view,'saved','Đổi bên ngay trong Đã lưu');assert.doesNotMatch(page(),/được cất riêng/);await open('home');await click('Đang xem đồ nam');
await open('home');await click('Chuyển hướng trang Mặc gì');await click('Đồ nam');assert.equal(clothingWearer(state()),'nam');assert.equal(document.querySelector('[role=dialog]'),null);await open('saved');assert.doesNotMatch(page(),/được cất riêng/);assert.deepEqual(state().boards,kept.boards);
await React.act(async()=>root.unmount());assert.deepEqual(Object.keys(frame.dataset),[],'Trang không đổi gì ở khung và thanh trên cùng');
console.log('Mặc gì: hỏi đồ nam hay đồ nữ, Đi đâu đứng đầu, đổi món, mặc hôm nay, bảng dán, hẹn ngày, quẹt gu, so sánh, mặc lại và tủ đồ chạy đúng trên dữ liệu thật của người dùng.');
