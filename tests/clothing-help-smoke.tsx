import assert from 'node:assert/strict';
import React from 'react';
import {parseHTML} from 'linkedom';
import {ClothingWorkspace} from '../components/clothing-workspace';
import {BACK,trailFrame} from './clothing-trail-fixture';
import {fixture} from './wardrobe-care-ui-fixture';
import {emptyClothing} from '../lib/clothing-records.mjs';
import {migrateClothing} from '../lib/wardrobe-domain.mjs';
import {chooseWearer} from '../lib/clothing-wearer.mjs';
import {CLOTHING_PIECES,type ClothingView} from '../content/clothing-catalog';
import {dayAfter} from '../lib/clothing-day.mjs';
import {validLifeRecord} from '../lib/life-records.mjs';
const {window,document}=parseHTML('<html><body><div class="iphone-shell"><section class="mini-app-screen app-clothing"><div class="mini-app-scroll"><main id="root"></main></div></section></div></body></html>');
const shell=trailFrame(document);
Object.assign(globalThis,{window,document,IS_REACT_ACT_ENVIRONMENT:true,requestAnimationFrame:(fn:any)=>{fn();return 1;},cancelAnimationFrame:()=>{}});
(window as any).matchMedia=()=>({matches:true,addEventListener:()=>{},removeEventListener:()=>{}});
(window.Element.prototype as any).getClientRects=()=>[{width:320,height:640}];(window.Element.prototype as any).scrollTo=function(){};
const RealDate=Date;let clock=new RealDate(2026,11,27,7,10).getTime();
globalThis.Date=class extends RealDate{constructor(...input:any[]){if(input.length)super(...(input as [any]));else super(clock);}static now(){return clock;}} as DateConstructor;
const shelf=new Map<string,string>();(globalThis as any).localStorage={getItem:(key:string)=>shelf.get(key)??null,setItem:(key:string,value:string)=>{shelf.set(key,value);},removeItem:(key:string)=>{shelf.delete(key);},get length(){return shelf.size;},key:(index:number)=>[...shelf.keys()][index]??null};
globalThis.fetch=(async()=>new Response('',{status:503})) as typeof fetch;
const {createRoot}=await import('react-dom/client'),root=createRoot(document.getElementById('root')!),today='2026-12-27',day=(index:number)=>dayAfter(today,index) as string;
const OWN=['tee-white','tee-black','shirt-blue','shirt-white','polo-navy','jean-blue','trouser-charcoal','trouser-khaki','sneaker-white','loafer-black','overshirt-navy','crossbody-black','backpack-black'];
const fresh=()=>{const blank=migrateClothing({...emptyClothing(),wardrobe:Object.fromEntries(OWN.map(id=>[id,'ready'])),occasion:'Đi làm'}) as any;return {...blank,...chooseWearer(blank,'nam',CLOTHING_PIECES)} as any;};
fixture.values.clothing=fresh();
fixture.values.diary={...fixture.values.diary,reminders:[{id:'r1',title:'Đám cưới chị Hà',day:day(6),time:'11:00',repeat:'none',active:true,ack:''},{id:'r2',title:'Họp nhóm',day:day(2),time:'09:00',repeat:'none',active:true,ack:''},{id:'r3',title:'Đóng tiền điện',day:day(3),time:'08:00',repeat:'none',active:true,ack:''}]} as any;
let view:ClothingView='home';const opened:string[]=[];let turn=0;const render=()=>root.render(<ClothingWorkspace key={fixture.accountId+turn} view={view} onViewChange={next=>{view=next;render();}} isDark={false} onAppearance={()=>{}} onOpen={app=>opened.push(app)} onExitGuardChange={()=>{}} onLiveChange={()=>{}} onBackChange={shell.onBackChange}/>);fixture.refresh=render;
const state=()=>fixture.values.clothing,page=()=>document.body.textContent!.replace(/\u00a0/g,' '),named=(e:Element)=>(e.getAttribute('aria-label')||'')+' '+(e.textContent||'').replace(/\u00a0/g,' ').trim();
const find=(label:string)=>{const all=[...document.querySelectorAll<HTMLButtonElement>('button')],hit=all.find(b=>b.getAttribute('aria-label')===label||b.textContent?.trim()===label)||all.find(b=>named(b).includes(label));assert.ok(hit,'Thấy nút: '+label);return hit!;};
const props=(e:Element)=>(e as any)[Object.keys(e).find(key=>key.startsWith('__reactProps$'))!],tap=(e:Element)=>React.act(async()=>{e.dispatchEvent(new window.Event('click',{bubbles:true}));}),click=(label:string)=>{const b=find(label);assert.ok(!props(b).disabled,'Nút dùng được: '+label);return tap(b);};
const pill=(label:string)=>{const e=[...document.querySelectorAll('.cl-blank')].find(e=>e.getAttribute('aria-label')!.startsWith(label));assert.ok(e,label);return e!;},options=()=>[...document.querySelectorAll('.cl-pick [role=option]')],change=async(label:string,value:string)=>{await tap(pill(label));const option=options().find(e=>e.textContent!.startsWith(value));assert.ok(option,label+' có '+value);await tap(option!);};
const open=(next:ClothingView)=>React.act(async()=>{view=next;render();}),sentence=()=>document.querySelector('.cl-front')!.textContent!.replace(/^Lựa chọn/,''),stage=()=>document.querySelector('.cl-now')!,boards=(date:string)=>state().boards.filter(board=>board.day===date),strips=()=>[...document.querySelectorAll('.cl-day')].map(row=>[row.getAttribute('data-day'),row.querySelector('.cl-day-side .cl-blank,.cl-day-side em')?.textContent||'']);
await React.act(async()=>render());

// Dịp nằm chung trong ô chọn buổi; lịch trong app tự gợi ra đám cưới thứ Bảy.
await change('Đổi ngày','Thứ Bảy');assert.match(sentence(),/^Thứ Bảy đám cưới, chưa rõ trời, thích mặc kiểu nào cũng được/);assert.match(sentence(),/Lịch của bạn: Đám cưới chị Hà, 11:00$/);assert.match(stage().textContent!.replace(/\u00a0/g,' '),/Đi ăn cưới/);assert.ok(['pink','lilac'].includes(stage().getAttribute('data-tone')!));assert.ok(find('Thứ Bảy mặc bộ này'));
await click('bộ để đi đám cưới');assert.match(page(),/Nên và tránh khi đi đám cưới/);assert.match(page(),/Thiệp ghi dress code thì mặc gì/);assert.match(page(),/Chuẩn bị phong bì mừng/);const box=[...document.querySelectorAll('.cl-checks input')][1];await React.act(async()=>props(box).onChange());assert.equal(props([...document.querySelectorAll('.cl-checks input')][1]).checked,true);
await open('home');assert.match(sentence(),/^Thứ Bảy đám cưới/,'Sang trang khác rồi về vẫn đúng ngày đang xem');await change('Đổi ngày','Hôm nay');assert.match(sentence(),/^Hôm nay đi làm/);
await click('Viếng tang');assert.match(sentence(),/^Hôm nay viếng tang/);assert.equal(state().occasion,'Đi làm','Dịp riêng không đổi buổi mặc định của những ngày khác');assert.match(document.querySelector('#cl-now-card')!.textContent!,/^Đi viếng/);
// Chọn dịp rồi mới đổi ngày: dịp đi theo, hôm nay trở lại như thường.
await change('Đổi ngày','Thứ Sáu');assert.match(sentence(),/^Thứ Sáu viếng tang/);await click('Thứ Sáu mặc bộ này');assert.equal(boards(day(5))[0].event,'vieng-tang');assert.equal(boards(day(5))[0].occasion,'Hẹn gặp','Bản app cũ vẫn đọc được buổi');assert.match(page(),/Đã hẹn bộ này cho thứ Sáu\./);await change('Đổi ngày','Hôm nay');assert.match(sentence(),/^Hôm nay đi làm/);

// Xếp giúp cả tuần: lần đầu hỏi tuần thường, sau đó một chạm. Ngày đã tự chọn đứng yên.
await open('saved');const mine=JSON.stringify(boards(day(5)));await click('Xếp giúp cả tuần');assert.match(page(),/Một tuần của bạn/);assert.equal(document.querySelectorAll('.cl-habits .is-row').length,7);assert.equal(document.querySelector('.cl-habits-uniform'),null);
await change('Thứ Hai','Đồng phục');assert.ok(document.querySelector('.cl-habits-uniform'));assert.match(page(),/Các ngày đi làm khác cũng đổi thành đồng phục/);await click('Các ngày đi làm khác');assert.equal([...document.querySelectorAll('.cl-habits .is-row')].filter(row=>/Đồng phục/.test(row.textContent!)).length,5);await change('Thứ Tư','Ở nhà');await click('Xếp cả tuần');
assert.match(page(),/Đã xếp năm ngày\./);assert.equal(JSON.stringify(boards(day(5))),mine,'Bộ tự chọn cho thứ Sáu giữ nguyên');assert.equal(boards(day(3)).length,0,'Ngày ở nhà thì khỏi xếp');assert.equal(boards(day(6))[0].event,'dam-cuoi');assert.equal(boards(day(6))[0].week,1);
const uniform=state().boards.find(board=>board.uniform&&!board.auto)!;assert.ok(uniform);assert.deepEqual(boards(day(1))[0].selection,uniform.selection);assert.deepEqual(strips(),[[day(1),'Đồng phục'],[day(2),'Họp9:00'],[day(3),'Ở nhà'],[day(4),'Đồng phục'],[day(5),'Viếng tang'],[day(6),'Đám cưới11:00']]);
assert.match(document.querySelector('.cl-album')!.textContent!,/Bộ đã lưu 2/,'Bộ trang xếp không lẫn vào album: chỉ có bộ tự chọn và bộ đồng phục');
// Đổi một ngày bằng vuốt hoặc phím mũi tên; đồng phục đứng yên; hoàn tác trả lại như trước khi xếp.
const strip=(date:string)=>document.querySelector('[data-day="'+date+'"] .cl-day-outfit')!,was=boards(day(6))[0].name;await React.act(async()=>props(strip(day(6))).onKeyDown({key:'ArrowRight',preventDefault(){}}));assert.notEqual(boards(day(6))[0].name,was);assert.equal(boards(day(6))[0].week,2);assert.equal(document.querySelector('.cl-week-plan')!.textContent!.includes('Hoàn tác'),false,'Đã đổi tiếp thì không hoàn tác nhầm');await React.act(async()=>props(strip(day(6))).onKeyDown({key:'ArrowLeft',preventDefault(){}}));assert.equal(boards(day(6))[0].name,was,'Vuốt ngược lại là về bộ cũ');
const swipe=async(date:string,to:number)=>{const e=strip(date),target={setPointerCapture(){}};await React.act(async()=>props(e).onPointerDown({clientX:200,pointerId:1,isPrimary:true,currentTarget:target}));await React.act(async()=>props(strip(date)).onPointerMove({clientX:200+to,pointerId:1,currentTarget:target}));await React.act(async()=>props(strip(date)).onPointerUp({}));};
const name2=boards(day(2))[0].name;await swipe(day(2),-30);assert.equal(boards(day(2))[0].name,name2,'Vuốt ngắn thì thôi');await swipe(day(2),-120);assert.notEqual(boards(day(2))[0].name,name2);const fixed=boards(day(1))[0].name;await swipe(day(1),-120);assert.equal(boards(day(1))[0].name,fixed,'Ngày đồng phục đứng yên');
await change('Buổi của Thứ 3','Đi chơi');assert.equal(boards(day(2))[0].occasion,'Đi chơi');await change('Buổi của Thứ 3','Ở nhà');assert.equal(boards(day(2)).length,0);await change('Buổi của Thứ 3','Đi làm');assert.equal(boards(day(2))[0].occasion,'Đi làm');
const before=JSON.stringify(state().boards);await click('Xếp lại cả tuần');assert.notEqual(JSON.stringify(state().boards),before);assert.equal(JSON.stringify(boards(day(5))),mine);await click('Hoàn tác');assert.equal(JSON.stringify(state().boards),before);
// Trang chính nói đúng là bộ đã xếp sẵn; tủ trống thì mời điểm danh, không xếp bừa.
await open('home');await change('Đổi ngày','Ngày mai');assert.match(document.querySelector('.cl-now-copy p')!.textContent!,/^Bộ đã xếp sẵn cho ngày mai\.$/);await change('Đổi ngày','Hôm nay');
const kept=state();fixture.values.clothing={...kept,wardrobe:{},boards:[]} as any;await open('saved');assert.match(document.querySelector('.cl-week-plan')!.textContent!,/Điểm danh tủ đồ/);assert.equal(document.querySelectorAll('.cl-day-add').length,6);fixture.values.clothing=kept;

// Có nên mua: số bộ, món gần giống, để mai tính, rồi cất vào tủ khi đã mua.
await open('capsule');await click('Có nên mua?');assert.match(page(),/Ghép được \d+ bộ với tủ của bạn/);assert.match(page(),/Đi được với \d+ trên \d+/);await change('Màu món định mua','Navy');assert.match(page(),/Bạn đã có một chiếc gần giống/);assert.match(page(),/chưa ghi lần mặc nào/);
await change('Màu món định mua','Xanh rêu');assert.doesNotMatch(page(),/gần giống/);await click('Để mai tính');assert.deepEqual(fixture.values.shopping.items.map(item=>[item.title,item.need,item.source]),[['Sơ mi khoác xanh rêu','later','Mặc gì']]);assert.ok(validLifeRecord('ttl-life-shopping-v1',fixture.values.shopping));assert.match(page(),/Đã cất vào mục Để sau của Cần mua/);assert.equal(props(find('Ghi vào danh sách')).disabled,true);
await click('Đã mua rồi, cất vào tủ');const moss=state().personal![0];assert.equal(moss.name,'Sơ mi khoác xanh rêu');assert.notEqual(moss.id,'own-thu');assert.equal(state().wardrobe[moss.id],'ready');assert.equal(view,'capsule');assert.equal(document.querySelector('.cl-sheet h2')!.textContent,moss.name,'Tủ mở đúng món vừa cất');
await click('Có nên mua?');await change('Loại món định mua','Hoodie');await change('Màu món định mua','Đen');await click('Đã mua rồi, cất vào tủ');assert.equal(state().wardrobe['hoodie-black'],'ready','Đúng dáng đúng màu của món mẫu thì ghi món mẫu');

// Vali gọn: đổi số ngày, đổi một món, xem một bộ rồi quay về đúng chuyến, chuyển sang Soạn đồ.
await click('Vali gọn');assert.match(page(),/Chuyến đi chơi 3 ngày,\s*nơi đến trời mát/);assert.equal(document.querySelectorAll('.cl-shelf>button').length,3);await change('Đi mấy ngày','5 ngày');await change('Trời ở nơi đến','Trời lạnh');assert.equal(document.querySelectorAll('.cl-shelf>button').length,5);const inside=()=>[...document.querySelectorAll('.cl-case button')].map(button=>button.getAttribute('aria-label')!);const out=inside()[0];await tap(document.querySelectorAll('.cl-case button')[0]);assert.ok(!inside().includes(out),'Món vừa chạm nhường chỗ');assert.match(document.querySelector('.cl-trip-said')!.textContent!,/^(?:Đổi|Đã bỏ) /);
await tap(document.querySelectorAll('.cl-shelf>button')[1]);assert.match(page(),/Bộ này có \d món/);await click(BACK);assert.equal(document.querySelectorAll('.cl-shelf>button').length,5,'Quay về đúng chuyến đang xếp');assert.ok(!inside().includes(out));
const count=inside().length;await click('Chuyển sang Soạn đồ');assert.deepEqual(opened,['pack']);const packing=fixture.values.packing;assert.ok(validLifeRecord('ttl-life-packing-v1',packing));assert.equal(packing.title,'Đi chơi 5 ngày');assert.equal(packing.context.weather,'cold');assert.equal(packing.items.filter(item=>item.custom&&item.active).length,count);assert.deepEqual(packing.items.filter(item=>['tops','bottoms','light_layer'].includes(item.id)&&item.active),[]);assert.ok(packing.items.some(item=>/^Mặc (?:ngày|cả chuyến)/.test(item.note)));
// Chuyến thứ hai: danh sách đang soạn được cất lại, không mất. Trời chỉ mát thì chiếc khoác là món mang thêm, không phải món “để đổi”.
await change('Trời ở nơi đến','Trời mát');await click('Chuyển sang Soạn đồ');assert.equal(fixture.values.packing.trips!.length,1);assert.equal(fixture.values.packing.trips![0].name,'Đi chơi 5 ngày');assert.ok(fixture.values.packing.items.some(item=>item.custom&&item.note==='Khoác khi trời mát'));

// Hỏi bạn bè mở từ trang xem kỹ và từ trang so sánh; máy không vẽ được thì nói rõ.
await open('home');await tap(document.querySelector('.cl-now-open')!);await click('Hỏi bạn bè nên mặc bộ nào');assert.match(page(),/Hỏi bạn bè/);await React.act(async()=>{await new Promise(done=>setTimeout(done,30));});assert.match(page(),/Máy chưa vẽ được ảnh|Đang vẽ ảnh/);assert.ok(find('Đổi bộ 2'));await click(BACK);assert.match(page(),/Bộ này có \d món/,'Lùi về đúng bộ đang xem');await click(BACK);assert.ok(document.querySelector('.cl-home'));
// Tìm: gõ tên dịp hay việc cần làm là tới đúng chỗ.
const seek=async(text:string,row:string)=>{await click('Tìm outfit và cẩm nang');await React.act(async()=>props(document.querySelector('.cl-seek input')!).onChange({target:{value:text}}));await click(row);};
await open('home');await seek('dam cuoi','Đám cướiNên mặc gì, tránh gì');assert.equal(view,'occasion');assert.match(sentence(),/đám cưới/);await open('home');await seek('ca tuan','Xếp giúp cả tuần');assert.equal(view,'saved');await open('home');await seek('dinh mua','Có nên mua món này?');assert.match(document.querySelector('[data-page-title]')!.textContent!,/Có nên mua món này\?/);
await React.act(async()=>root.unmount());
console.log('Mặc gì: dịp cần để ý, xếp cả tuần, có nên mua, vali gọn, hỏi bạn bè và ô tìm chạy đúng trên dữ liệu thật của người dùng.');
