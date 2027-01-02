import assert from 'node:assert/strict';
import React from 'react';
import {parseHTML} from 'linkedom';
import {ClothingWorkspace} from '../components/clothing-workspace';
import {BACK,trailFrame} from './clothing-trail-fixture';
import {fixture} from './wardrobe-care-ui-fixture';
import {emptyClothing,validClothing} from '../lib/clothing-records.mjs';
import {migrateClothing} from '../lib/wardrobe-domain.mjs';
import {chooseWearer,wearerLooks} from '../lib/clothing-wearer.mjs';
import {trendBranches,trendLooks,trendParts,trendSources} from '../lib/clothing-trends.mjs';
import {clothingExtra,extrasLine,wearerExtras} from '../lib/clothing-extras.mjs';
import {CLOTHING_PIECES,type ClothingLook,type ClothingView,type ClothingWearer} from '../content/clothing-catalog';
import {KPOP_NOTE,type ClothingTrend} from '../content/clothing-trends';
import {clothingHowto} from '../content/clothing-howto';
const {window,document}=parseHTML('<html><body><div class="iphone-shell"><section class="mini-app-screen app-clothing"><div class="mini-app-scroll"><main id="root"></main></div></section></div></body></html>');
const shell=trailFrame(document);
Object.assign(globalThis,{window,document,IS_REACT_ACT_ENVIRONMENT:true,requestAnimationFrame:(fn:any)=>{fn();return 1;},cancelAnimationFrame:()=>{}});
(window as any).matchMedia=()=>({matches:true,addEventListener:()=>{},removeEventListener:()=>{}});
(window.Element.prototype as any).getClientRects=()=>[{width:320,height:640}];(window.Element.prototype as any).getBoundingClientRect=()=>({left:0,top:0,width:300,height:400,right:300,bottom:400});(window.Element.prototype as any).scrollTo=function({left,top}:any){if(left!==undefined)this.scrollLeft=left;if(top!==undefined)this.scrollTop=top;};
const shelf=new Map<string,string>();(globalThis as any).localStorage={getItem:(key:string)=>shelf.get(key)??null,setItem:(key:string,value:string)=>{shelf.set(key,value);},removeItem:(key:string)=>{shelf.delete(key);},get length(){return shelf.size;},key:(index:number)=>[...shelf.keys()][index]??null};
globalThis.fetch=(async()=>new Response('',{status:503})) as typeof fetch;
const RealDate=Date,clock=new RealDate(2026,11,27,7,10).getTime();globalThis.Date=class extends RealDate{constructor(...input:any[]){if(input.length)super(...(input as [any]));else super(clock);}static now(){return clock;}} as DateConstructor;
const {createRoot}=await import('react-dom/client'),root=createRoot(document.getElementById('root')!),TODAY='2026-12-27';
const OWN:Record<ClothingWearer,string[]>={nam:['tee-white','shirt-blue','jean-blue','trouser-charcoal','sneaker-white','loafer-black','crossbody-black'],nu:['tee-white','shirt-pink','dress-blue','skirt-charcoal','jean-blue','sneaker-white','loafer-black','tote-black']};
let side:ClothingWearer='nu',view:ClothingView='looks',turn=0;
const fresh=(who:ClothingWearer)=>{const blank=migrateClothing({...emptyClothing(),wardrobe:Object.fromEntries(OWN[who].map(id=>[id,'ready'])),occasion:'Đi chơi',still:true}) as any;return {...blank,...chooseWearer(blank,who,CLOTHING_PIECES)} as any;};
const render=()=>root.render(<ClothingWorkspace key={fixture.accountId+turn} view={view} onViewChange={next=>{view=next;render();}} isDark={false} onAppearance={()=>{}} onOpen={()=>{}} onExitGuardChange={()=>{}} onLiveChange={()=>{}} onBackChange={shell.onBackChange}/>);fixture.refresh=render;
const state=()=>fixture.values.clothing,plain=(value:string)=>value.replace(/\u00a0/g,' ').trim(),page=()=>plain(document.body.textContent!),named=(e:Element)=>(e.getAttribute('aria-label')||'')+' '+plain(e.textContent||'');
const find=(label:string,box:ParentNode=document)=>{const all=[...box.querySelectorAll<HTMLButtonElement>('button')],hit=all.find(b=>b.getAttribute('aria-label')===label||plain(b.textContent||'')===label)||all.find(b=>named(b).includes(label));assert.ok(hit,'Thấy nút: '+label);return hit!;};
const props=(e:Element)=>(e as any)[Object.keys(e).find(key=>key.startsWith('__reactProps$'))!],tap=(e:Element)=>React.act(async()=>{e.dispatchEvent(new window.Event('click',{bubbles:true}));}),click=(label:string,box?:ParentNode)=>{const b=find(label,box);assert.ok(!props(b).disabled,'Nút dùng được: '+label);return tap(b);};
const open=(next:ClothingView)=>React.act(async()=>{turn++;view=next;render();}),title=()=>plain(document.querySelector('[data-page-title]')!.textContent!),pressed=(box:string)=>[...document.querySelectorAll(box+' button[aria-pressed=true]')].map(named),type=(selector:string,value:string)=>React.act(async()=>{props(document.querySelector(selector)!).onChange({target:{value}});});
await React.act(async()=>render());

for(const who of ['nu','nam'] as const){
 side=who;fixture.values.clothing=fresh(who);const LOOKS=wearerLooks(who) as ClothingLook[],{douyin,kpop,other}=trendParts(who) as {douyin:ClothingTrend;kpop:ClothingTrend[];other:ClothingTrend[]},TRENDS=[douyin,...kpop,...other];await open('looks');
 // Lookbook mở ra là những gu đang được mặc: Douyin một tấm rộng với ba nhánh, sáu nhóm nhạc, hàng phụ kiện, tám gu khác; không có thứ của bên kia.
 assert.deepEqual(pressed('.cl-look-tabs').map(name=>name.trim()),['Đang hot']);const cards=()=>[...document.querySelectorAll('.cl-trend-card strong')].map(e=>plain(e.textContent!));assert.deepEqual(cards(),[...kpop,...other].map(trend=>trend.title));assert.deepEqual([...document.querySelectorAll('.cl-trend-lead')].map(e=>e.getAttribute('aria-label')),['Đọc về gu Douyin']);assert.deepEqual([...document.querySelectorAll('.cl-trend-trio>span>b')].map(e=>plain(e.textContent!)),douyin.branches![who].map(branch=>branch.title));assert.deepEqual([...document.querySelectorAll('.cl-trends .cl-line h2')].map(e=>plain(e.textContent!)),['Theo idol K-pop','Kiểu tóc hợp gu','Phụ kiện đang hot','Gu khác đang được mặc']);assert.equal(page().split(KPOP_NOTE).length,2);assert.ok(document.querySelectorAll('.cl-shelf.is-extras button').length>=8);if(who==='nam')assert.doesNotMatch(page(),/[Vv]áy|Coquette|ngọc trai/);else assert.doesNotMatch(plain(document.querySelector('.cl-trends')!.textContent!),/Đường phố/);
 for(const trend of TRENDS){await click('Đọc về gu '+trend.title);assert.equal(title(),trend.title);assert.ok(page().includes(trend.why)&&page().includes(trend.start[who])&&page().includes(trend.avoid));const links=[...document.querySelectorAll('.cl-trend-say a')];assert.deepEqual(links.map(link=>link.getAttribute('href')),(trendSources(trend,who) as ClothingTrend['sources']).map(source=>source.url));assert.ok(links.every(link=>link.getAttribute('rel')==='noopener noreferrer'));assert.equal(page().includes(KPOP_NOTE),trend.part==='kpop');assert.equal(!!document.querySelector('.cl-trend-stage[data-wide]'),['NewJeans','LE SSERAFIM','BLACKPINK'].includes(trend.title),'Tên nhóm dài viết một dòng: '+trend.title);assert.deepEqual([...document.querySelectorAll('.cl-trend-branch h3')].map(e=>plain(e.textContent!)),(trendBranches(trend,LOOKS,who) as {title:string}[]).map(branch=>branch.title).filter(Boolean));assert.equal(document.querySelectorAll('.cl-trend-keys button').length,trend.keys[who].length);assert.equal(document.querySelectorAll('.cl-trend .cl-card-open').length,trendLooks(trend,LOOKS).length);await click(BACK);assert.equal(cards().length,14);}
 // Gu có bài cẩm nang đọc kèm thì mở được ngay từ trang của gu.
 for(const trend of [douyin,...kpop]){const guide=clothingHowto(trend.guide!)!;await click('Đọc về gu '+trend.title);await tap([...document.querySelectorAll('.cl-trend>.cl-go')][0]);assert.ok(page().includes(guide.title),trend.title);assert.equal(document.querySelectorAll('.cl-trend').length,0);await open('looks');}
 // Gu kế tiếp đi hết vòng rồi về gu đầu; ghim ngay trên thẻ.
 await click('Đọc về gu '+TRENDS[0].title);for(const trend of [...TRENDS.slice(1),TRENDS[0]]){await click('Gu tiếp theo: '+trend.title);assert.equal(title(),trend.title);}
 const look=trendLooks(TRENDS[0],LOOKS)[0] as ClothingLook;await click('Ghim '+look.title);assert.ok(state().pins.includes(look.id));await click('Bỏ ghim '+look.title);

 // Xem kỹ một bộ: phụ kiện của bộ đã đeo sẵn, chạm để tháo hay thêm, món nào cũng kèm lý do.
 await click('Xem outfit '+look.title);assert.equal(title(),look.title);const rows=()=>[...document.querySelectorAll('.cl-extra-rows>button')],worn=()=>rows().filter(row=>row.getAttribute('aria-pressed')==='true').map(row=>row.getAttribute('aria-label')!.replace(/^Tháo /,''));
 assert.deepEqual(worn().sort(),look.extras!.map(id=>clothingExtra(id)!.short).sort());assert.ok(rows().every(row=>row.querySelector('small')!.textContent!.length>8));assert.equal(document.querySelectorAll('.cl-look-stage .cl-side-extras>span,.cl-look-stage .cl-fit-extra').length,look.extras!.length,'Phụ kiện đang đeo hiện cả trên hình');
 const first=clothingExtra(look.extras![0])!;await click('Tháo '+first.short);assert.ok(!worn().includes(first.short));assert.match(page(),/Đang đeo 1 món/);await click('Thêm '+first.short);assert.equal(worn().length,look.extras!.length);
 await click('Mặc bộ này');if(document.querySelector('.clothing-sheet'))await click('Chỉ mặc hôm nay');const board=()=>state().boards.find((item:any)=>item.day===TODAY)!;assert.deepEqual([...board().extras!].sort(),[...look.extras!].sort());assert.ok(validClothing(state()));

 // Trang chính nhắc đúng món đang đeo kèm, Đã lưu kể lại món đó.
 await open('home');const tip=plain(document.querySelector('#cl-now-card .is-extra')!.parentElement!.textContent!);assert.match(tip,/^Đeo kèm /);assert.ok(tip.includes(clothingExtra(board().extras![0])!.short));
 await open('saved');assert.ok(plain(document.querySelector('.cl-today-copy')!.textContent!).includes('Kèm '+extrasLine(board().extras!)));assert.ok(plain(document.querySelector('.cl-album .cl-cards p')!.textContent!).includes('kèm '+extrasLine(board().extras!)));
 // Bộ mới chưa kèm gì thì trang chính chỉ gợi thêm một món, và không ghi thay người dùng.
 fixture.values.clothing=fresh(who);await open('home');const hint=document.querySelectorAll('#cl-now-card .is-extra');assert.ok(hint.length<=1);if(hint.length)assert.match(plain(hint[0].parentElement!.textContent!),/^Thêm /);const before=JSON.stringify(state());await open('home');assert.equal(JSON.stringify(state()),before);

 // Phối đồ: chọn nhóm, đeo thử, mỗi chỗ một món, đủ bốn thì báo; lưu bảng là lưu cả phụ kiện.
 await open('mix');await click('Bảng dán');await click('Phụ kiện');assert.ok(document.querySelector('.cl-extra-tray'));const tray=async(group:string,name:string)=>{await click(group,document.querySelector('.cl-extra-tray')!);await click(name,document.querySelector('.cl-extra-tray')!);},on=()=>[...document.querySelectorAll('.cl-placed[data-key]')].map(e=>e.getAttribute('data-key')!).filter(key=>key.startsWith('pk-')).map(key=>key.slice(3)).sort();
 const hats=who==='nam'?'Mũ':'Mũ, tóc';await tray(hats,'Đeo mũ lưỡi trai đen');assert.deepEqual(on(),['cap-black']);await tray(hats,'Đeo mũ len xám');assert.deepEqual(on(),['beanie-grey'],'Mũ thay mũ');await tray('Kính','Đeo kính râm oval');await tray('Cổ, tai','Đeo dây chuyền bạc');await tray('Tay','Đeo nhẫn chồng');assert.equal(on().length,4);await tray('Eo, chân','Đeo thắt lưng đen');assert.equal(on().length,4);assert.match(page(),/Đủ bốn phụ kiện rồi/);
 await click('Hoàn tác một bước');assert.equal(on().length,3);await click('Lưu bảng này');assert.deepEqual([...state().boards[0].extras!].sort(),on());assert.ok(validClothing(state()));

 // Tủ đồ và Điểm danh: ghi món đang có, bỏ ghi, không đụng tới quần áo.
 await open('capsule');await click('Phụ kiện');assert.ok(document.querySelector('.cl-hang[data-slot=extra]'));const focus=()=>plain(document.querySelector('.cl-sheet h2')!.textContent!),count=Object.keys(state().wardrobe).length;assert.equal(focus(),who==='nu'?'Mũ nồi đen':'Mũ lưỡi trai đen','Món riêng của bên đứng trước');await click('Tôi có món này');assert.equal(state().wardrobe[who==='nu'?'beret-black':'cap-black'],'ready');assert.match(page(),/Bạn đã ghi 1 phụ kiện/);await click('Bỏ ghi');assert.equal(Object.keys(state().wardrobe).length,count);
 await click('Áo',document.querySelector('.cl-hang .cl-chips')!);await click('Thêm món');await click('Phụ kiện',document.querySelector('.cl-roll')||document);assert.equal(document.querySelectorAll('.cl-roll-grid>div').length,wearerExtras(who).length);await click('Đồng hồ vuông mạ vàng');assert.equal(state().wardrobe['watch-gold'],'ready');assert.equal(document.querySelectorAll('.cl-roll-grid>[data-on]').length,1);assert.ok(!page().includes((count+1)+' món, ghép'),'Phụ kiện không tính vào số món ghép bộ');await click('Xong');

 // Ô tìm: gõ tên món thì ra phụ kiện, gõ tên gu thì ra trang của gu.
 await open('home');await click('Tìm outfit và cẩm nang');await type('.cl-seek-field input','kính');const hits=()=>[...document.querySelectorAll('.cl-seek .cl-rows strong')].map(e=>plain(e.textContent!));assert.ok(hits().includes('Kính râm oval đen')&&hits().includes('Chọn kính râm che được nắng'),hits().join(' | '));await click('Kính râm oval đen');assert.equal(focus(),'Kính râm oval đen');
 await open('home');await click('Tìm outfit và cẩm nang');await type('.cl-seek-field input','y2k');assert.equal(hits()[0],'Gu Y2K đời mới');await click('Gu Y2K đời mới');assert.equal(title(),'Y2K đời mới');await click('Ghép gu này cho hôm nay');assert.ok(document.querySelector('.cl-now'));assert.match(page(),/Trang đang ghép theo gu Y2K/);assert.match(plain(document.querySelector('.cl-front-picks')!.textContent!),/kiểu Y2K/);
 for(const word of ['kpop','k-pop','hàn quốc']){await open('home');await click('Tìm outfit và cẩm nang');await type('.cl-seek-field input',word);assert.deepEqual(hits().slice(0,6).sort(),kpop.map(trend=>'Gu '+trend.title).sort(),word);}
 for(const [word,name] of [['douyin','Gu Douyin'],['tiktok','Gu Douyin'],['jennie','Gu BLACKPINK'],['new jeans','Gu NewJeans']]){await open('home');await click('Tìm outfit và cẩm nang');await type('.cl-seek-field input',word);assert.equal(hits()[0],name,word);}
 await click('Gu NewJeans');await click('Ghép gu này cho hôm nay');assert.match(plain(document.querySelector('.cl-front-picks')!.textContent!),/kiểu NewJeans/);
 // Bảng chọn gu: Douyin và K-pop đứng trước, rồi gu khác đang hot, gu quen thuộc đứng sau.
 await tap([...document.querySelectorAll('.cl-blank')].find(e=>e.getAttribute('aria-label')!.startsWith('Chọn gu'))!);const sheet=plain(document.querySelector('.cl-pick')!.textContent!);const order=['Douyin và K-pop','Douyin',who==='nam'?'BTS':'aespa','BLACKPINK','Gu khác đang hot','Clean fit','Quen thuộc','Thanh lịch'].map((name,index)=>sheet.indexOf(name,index===1?sheet.indexOf('Douyin và K-pop')+15:0));assert.ok(order.every((at,index)=>at>=0&&(!index||at>order[index-1])),order.join());
}
await React.act(async()=>root.unmount());console.log('Mặc gì: gu đang hot và phụ kiện chạy đúng.');
