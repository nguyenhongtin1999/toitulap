import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import React from 'react';
import {parseHTML} from 'linkedom';
import {ClothingWorkspace} from '../components/clothing-workspace';
import {trailFrame} from './clothing-trail-fixture';
import {fixture} from './wardrobe-care-ui-fixture';
import {emptyClothing} from '../lib/clothing-records.mjs';
import {migrateClothing} from '../lib/wardrobe-domain.mjs';
import {chooseWearer} from '../lib/clothing-wearer.mjs';
import {effectiveClothing} from '../lib/clothing-os.mjs';
import {dresserShape} from '../lib/clothing-dresser-kit.mjs';
import {CLOTHING_PIECES,type ClothingPiece,type ClothingView,type ClothingWearer} from '../content/clothing-catalog';
const {window,document}=parseHTML('<html><body><div class="iphone-shell"><section class="mini-app-screen app-clothing"><div class="mini-app-scroll"><main id="root"></main></div></section></div></body></html>');
const shell=trailFrame(document);
Object.assign(globalThis,{window,document,IS_REACT_ACT_ENVIRONMENT:true,requestAnimationFrame:(fn:any)=>{fn();return 1;},cancelAnimationFrame:()=>{}});
(window as any).matchMedia=()=>({matches:true,addEventListener:()=>{},removeEventListener:()=>{}});
(window.Element.prototype as any).getClientRects=()=>[{width:320,height:640}];(window.Element.prototype as any).getBoundingClientRect=()=>({left:0,top:0,width:300,height:400,right:300,bottom:400});(window.Element.prototype as any).scrollTo=function({left,top}:any){if(left!==undefined)this.scrollLeft=left;if(top!==undefined)this.scrollTop=top;};
const shelf=new Map<string,string>();(globalThis as any).localStorage={getItem:(key:string)=>shelf.get(key)??null,setItem:(key:string,value:string)=>{shelf.set(key,value);},removeItem:(key:string)=>{shelf.delete(key);},get length(){return shelf.size;},key:(index:number)=>[...shelf.keys()][index]??null};
globalThis.fetch=(async()=>new Response('',{status:503})) as typeof fetch;
// Máy thử không vẽ được ảnh: hình giải nén ra là tấm trong suốt đúng cỡ, đủ để đi hết đường từ tải tới vẽ. `away` giả lúc mất mạng.
let away=false;const asked:string[]=[],size=(src:string)=>{try{const b=readFileSync(new URL('public'+src,'file://'+process.cwd()+'/'));return b.toString('latin1',12,16)==='VP8X'?[1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)]:[120,120];}catch{return [120,120];}};
(globalThis as any).Image=class{src='';decoding='';naturalWidth=0;naturalHeight=0;async decode(){if(away)throw new Error('mất mạng');asked.push(this.src);[this.naturalWidth,this.naturalHeight]=size(this.src);}};
const make=document.createElement.bind(document);(document as any).createElement=(name:string,...rest:any[])=>{const node=(make as any)(name,...rest);if(name==='canvas'){let w=0,h=0;Object.defineProperties(node,{width:{get:()=>w,set:v=>{w=Number(v);},configurable:true},height:{get:()=>h,set:v=>{h=Number(v);},configurable:true}});let tone:number[]=[0,0,0,0];node.getContext=()=>({fillStyle:'#000000',drawImage(){tone=[0,0,0,0];},fillRect(){tone=[...[1,3,5].map(i=>parseInt(this.fillStyle.slice(i,i+2),16)),255];},putImageData(_image:any,x:number,y:number){node.painted=(node.painted||0)+1;if(x||y)node.faces=(node.faces||0)+1;},createImageData:(a:number,b:number)=>({data:new Uint8ClampedArray(a*b*4)}),getImageData:(_x:number,_y:number,a:number,b:number)=>{const data=new Uint8ClampedArray(a*b*4);if(tone[3])for(let i=0;i<data.length;i++)data[i]=tone[i%4];return {data,width:a,height:b};}});}return node;};
const RealDate=Date,clock=new RealDate(2027,0,2,7,10).getTime();globalThis.Date=class extends RealDate{constructor(...input:any[]){if(input.length)super(...(input as [any]));else super(clock);}static now(){return clock;}} as DateConstructor;
const {createRoot}=await import('react-dom/client'),root=createRoot(document.getElementById('root')!);
const own=(id:string,slot:ClothingPiece['slot'],name:string,color:string,hex:string,like:string):ClothingPiece=>({id,slot,name,color,hex,note:'Ghi ở Điểm danh',like});
const MINE:Record<ClothingWearer,{wardrobe:string[];personal:ClothingPiece[]}>={nam:{wardrobe:['polo-navy','wide-grey','sneaker-white','jean-blue','tee-white'],personal:[own('own-a','top','Áo polo xanh lá','Xanh lá','#4f9a5b','polo-navy')]},nu:{wardrobe:['tee-white','skirt-mini-black','jean-wide-blue','sneaker-white','cardigan-pink'],personal:[own('own-b','top','Áo kiểu hồng','Hồng','#f2b9c7','shirt-blue')]}};
let view:ClothingView='home',turn=0;
const fresh=(who:ClothingWearer,full:boolean,more={})=>{const kit=MINE[who],blank=migrateClothing({...emptyClothing(),wardrobe:full?Object.fromEntries([...kit.wardrobe,...kit.personal.map(piece=>piece.id)].map(id=>[id,'ready'])):{},personal:full?kit.personal:[],occasion:'Đi chơi',still:true}) as any;return {...blank,...chooseWearer(blank,who,[...CLOTHING_PIECES,...kit.personal]),...more} as any;};
const render=()=>root.render(<ClothingWorkspace key={fixture.accountId+turn} view={view} onViewChange={next=>{view=next;render();}} isDark={false} onAppearance={()=>{}} onOpen={()=>{}} onExitGuardChange={()=>{}} onLiveChange={()=>{}} onBackChange={shell.onBackChange}/>);fixture.refresh=render;
const plain=(value:string)=>value.replace(/\u00a0/g,' ').replace(/\s+/g,' ').trim(),page=()=>plain(document.body.textContent!),state=()=>fixture.values.clothing as any,settle=()=>React.act(async()=>{for(let i=0;i<14;i++)await new Promise(done=>setTimeout(done,4));});
const find=(label:string,box:ParentNode=document)=>{const all=[...box.querySelectorAll<HTMLButtonElement>('button')],hit=all.find(b=>b.getAttribute('aria-label')===label||plain(b.textContent||'')===label)||all.find(b=>((b.getAttribute('aria-label')||'')+' '+plain(b.textContent||'')).includes(label));assert.ok(hit,'Thấy nút: '+label);return hit!;};
const props=(e:Element)=>(e as any)[Object.keys(e).find(key=>key.startsWith('__reactProps$'))!],tap=async(e:Element)=>{await React.act(async()=>{e.dispatchEvent(new window.Event('click',{bubbles:true}));});await settle();},click=(label:string,box?:ParentNode)=>{const b=find(label,box);assert.ok(!props(b).disabled,'Nút dùng được: '+label);return tap(b);};
const open=async(next:ClothingView)=>{await React.act(async()=>{turn++;view=next;render();});await settle();},rows=()=>[...document.querySelectorAll('.cl-dress-list>li strong')].map(e=>plain(e.textContent!)),figure=()=>document.querySelector('.cl-dress')!,catalog=()=>[...CLOTHING_PIECES,...(state().personal||[])],worn=()=>(effectiveClothing(state().selection,catalog()) as ClothingPiece[]);
await React.act(async()=>render());

for(const who of ['nam','nu'] as const){
 const kit=MINE[who],has=new Set([...kit.wardrobe,...kit.personal.map(piece=>piece.id)]);
 // Tủ còn trống: giữ nguyên khung, mời điểm danh, kèm ba bộ mẫu thử được ngay.
 fixture.values.clothing=fresh(who,false);await open('mix');
 assert.ok(document.querySelector('.cl-dress-stage'));assert.match(page(),/Tủ còn trống/);assert.match(page(),who==='nam'?/Điểm danh một áo và một quần, người mẫu mặc thử ngay\./:/Điểm danh một áo với quần hoặc váy, người mẫu mặc thử ngay\./);assert.ok(figure().hasAttribute('data-ghost'));assert.ok(figure().hasAttribute('data-ready'));assert.equal(rows().length,3);assert.equal(document.querySelector('.cl-dress-turn'),null);assert.ok(find('Ghép lại từ ảnh bạn thích'),'Tủ trống vẫn ghép được từ ảnh');
 await tap(document.querySelector('.cl-dress-list button')!);assert.equal(state().mixEntered,true);assert.match(page(),/Người mẫu mặc đồ mẫu/);assert.match(page(),/, đồ mẫu/);assert.equal(document.querySelectorAll('.cl-dress-ideas').length,0,'Tủ trống thì không có bộ khác để gợi ý');

 // Tủ có đồ: mở ra là người mẫu mặc sẵn bộ ghép từ chính đồ của bạn, từng món có tên và màu.
 fixture.values.clothing=fresh(who,true);await open('mix');
 assert.ok(worn().filter(piece=>['top','bottom'].includes(piece.slot)).every(piece=>has.has(piece.id)),worn().map(piece=>piece.id).join());assert.equal(state().mixEntered,false,'Chưa chạm gì thì chưa tính là đang phối');assert.deepEqual(rows(),worn().map(piece=>piece.name));assert.match(page(),/Người mẫu (mặc đồ của bạn|đang mặc)/);assert.equal(figure().getAttribute('aria-label')!.startsWith('Người mẫu mặc '),true);assert.match(figure().getAttribute('aria-label')!,/nhìn từ trước$/);
 const canvas=figure().querySelector('canvas') as any;assert.ok(canvas.painted>=1);assert.deepEqual([canvas.width,canvas.height],[600,1060]);assert.ok(asked.some(src=>src.startsWith('/clothing-assets/mac-do/'+who+'/da-0')));assert.ok(asked.every(src=>!src.startsWith('/clothing-assets/mac-do/'+(who==='nam'?'nu':'nam')+'/')||who==='nu'),'Chỉ tải đúng bên đang xem');

 // Ba hình nhỏ là ba bộ khác nhau từ tủ; chạm là mặc ngay, lùi lại được.
 const ideas=()=>[...document.querySelectorAll<HTMLButtonElement>('.cl-dress-ideas>button')];assert.ok(ideas().length>=2,String(ideas().length));assert.equal(ideas().filter(b=>b.getAttribute('aria-pressed')==='true').length,1);assert.ok(ideas().every(b=>b.querySelector('span')!.hasAttribute('data-ready')));
 const before=JSON.stringify(state().selection);await tap(ideas().find(b=>b.getAttribute('aria-pressed')!=='true')!);assert.notEqual(JSON.stringify(state().selection),before);assert.equal(ideas().filter(b=>b.getAttribute('aria-pressed')==='true').length,1);await click('Hoàn tác một bước');assert.equal(JSON.stringify(state().selection),before);

 // Xoay: nút tròn đi hết ba góc; vuốt ngang cũng xoay, vuốt dọc thì để trang cuộn.
 const angle=()=>/nhìn từ (.+)$/.exec(figure().getAttribute('aria-label')!)![1];await tap(document.querySelector('.cl-dress-turn')!);assert.equal(angle(),'chéo');await tap(document.querySelector('.cl-dress-turn')!);assert.equal(angle(),'sau');await tap(document.querySelector('.cl-dress-turn')!);assert.equal(angle(),'trước');
 const drag=async(dx:number,dy=0)=>{const box=props(figure());await React.act(async()=>{box.onPointerDown({clientX:200,clientY:300});box.onPointerUp({clientX:200+dx,clientY:300+dy});});await settle();};await drag(-80);assert.equal(angle(),'chéo');await drag(80);assert.equal(angle(),'trước');await drag(-60,160);assert.equal(angle(),'trước');

 // Đổi một món ngay dưới tên món; thêm áo khoác, rồi bỏ ra.
 const top=worn().find(piece=>piece.slot==='top')!;await click('Đổi '+top.name.toLowerCase());const tray=()=>document.querySelector('.cl-dress-list .cl-tray')!;assert.ok(tray());const mineId=kit.personal[0];await click('Chọn '+mineId.name.toLowerCase(),tray());assert.equal(state().selection.top,mineId.id);assert.equal(rows()[0],mineId.name);assert.match(page(),new RegExp(mineId.color+', đồ của bạn'));await click('Xong');assert.equal(tray(),null);
 if(!worn().some(piece=>piece.slot==='layer')){await click('Áo khoác',document.querySelector('.cl-dress-more')!);await tap([...tray().querySelectorAll('button')].find(b=>!/layer-none|không/i.test(b.getAttribute('aria-label')||''))!);assert.ok(worn().some(piece=>piece.slot==='layer'));}

 // Sơ vin: trang tự chọn theo món, người dùng đổi được; đổi sang món khác thì trang tự chọn lại.
 const tuck=()=>[...document.querySelectorAll('.cl-switch')].find(e=>/Sơ vin/.test(e.textContent!))!,box=()=>tuck().querySelector('input')!;const was=props(box()).checked;await React.act(async()=>{props(box()).onChange({target:{checked:!was}});});await settle();assert.equal(props(box()).checked,!was);assert.match(plain(tuck().textContent!),was?/thả ngoài cạp/:/nhét vào cạp/);

 // Sang Bảng dán rồi Vuốt hàng, từ đâu cũng quay về người mẫu được.
 await click('Bảng dán');assert.ok(document.querySelector('.cl-board-field'));assert.equal(figure(),null);await click('Xem trên người mẫu');assert.ok(figure());await click('Bảng dán');await click('Vuốt hàng');assert.ok(document.querySelector('.cl-rowstage'));await click('Xem trên người mẫu');assert.ok(figure());
}
// Bìa “Lựa chọn”: người mẫu mặc đúng bộ đang gợi ý ở trang chính, đổi thử một món là thay đồ theo; trang Đi đâu cũng vậy.
const cover=()=>document.querySelector('.cl-front-figure')!,asks=(who:ClothingWearer,piece:ClothingPiece)=>[piece.id,dresserShape(piece,who)!.name].some(name=>asked.some(src=>src.startsWith('/clothing-assets/mac-do/'+who+'/'+name)));
for(const who of ['nam','nu'] as const){
 fixture.values.clothing=fresh(who,true);await open('home');assert.equal(document.querySelector('.cl-front')!.getAttribute('data-who'),who);assert.ok(cover().hasAttribute('data-ready'));assert.equal(cover().getAttribute('aria-hidden'),'true');const canvas=cover().querySelector('canvas') as any;assert.ok(canvas.painted>=1);assert.deepEqual([canvas.width,canvas.height],[600,1060]);
 const shown=(slot:string)=>{const spot=[...document.querySelectorAll('.cl-spot')].map(e=>/^Đổi [^:]*: (.+)$/.exec(e.getAttribute('aria-label')!)![1]),piece=catalog().find(item=>item.slot===slot&&spot.some(name=>plain(name).toLowerCase()===item.name.toLowerCase()));assert.ok(piece,slot+': '+spot.join(' | '));return piece!;};
 const top=shown('top');assert.ok(asks(who,top),top.id+' chưa lên người mẫu');
 const painted=canvas.painted;await tap([...document.querySelectorAll('.cl-spot')].find(e=>e.getAttribute('aria-label')!.endsWith(': '+top.name)||plain(e.getAttribute('aria-label')!).toLowerCase().endsWith(': '+top.name.toLowerCase()))!);const other=document.querySelector('#cl-now-card[data-card=swap] button[aria-pressed=false]');assert.ok(other,'Có món khác để đổi thử');await tap(other!);await React.act(async()=>{await new Promise(done=>setTimeout(done,220));});await settle();assert.ok((cover().querySelector('canvas') as any).painted>painted,'Đổi món thì người mẫu thay đồ');
 await open('occasion');assert.ok(cover().hasAttribute('data-ready'));assert.ok((cover().querySelector('canvas') as any).painted>=1);
}
// Vừa đổi một lựa chọn thì người mẫu liếc sang; bật “Giảm chuyển động” (của app hay của Mặc gì) thì đứng yên. Chỉ ô mặt được vẽ lại.
(window as any).matchMedia=()=>({matches:false,addEventListener:()=>{},removeEventListener:()=>{}});
const choose=async(label:string,nth:number)=>{await tap([...document.querySelectorAll('.cl-front button')].find(b=>(b.getAttribute('aria-label')||'').startsWith(label))!);const options=[...document.querySelectorAll('.cl-pick [role=option]')].filter(e=>e.getAttribute('aria-selected')!=='true');assert.ok(options.length>nth,label+' có mục để chọn');await tap(options[nth]);},faces=()=>(cover().querySelector('canvas') as any).faces||0;
for(const who of ['nam','nu'] as const){
 fixture.values.clothing=fresh(who,true,{still:false});await open('home');assert.ok(asked.some(src=>src.endsWith('/mac-do/'+who+'/mat-0.webp')),'Khung mắt tải cùng người mẫu');assert.equal(faces(),0,'Mới mở thì nhìn thẳng');
 await choose('Chọn gu',1);const glanced=faces();assert.ok(glanced>=1,'Đổi kiểu thì liếc sang');
 document.documentElement.dataset.reduceMotion='true';await new Promise(done=>setTimeout(done,1700));const resting=faces();await choose('Chọn gu',2);assert.equal(faces(),resting,'Giảm chuyển động thì đứng yên');delete document.documentElement.dataset.reduceMotion;
 fixture.values.clothing=fresh(who,true,{still:true});await open('home');await choose('Chọn gu',1);assert.equal(faces(),0,'Mặc gì đang để hình đứng yên thì không liếc');
}
(window as any).matchMedia=()=>({matches:true,addEventListener:()=>{},removeEventListener:()=>{}});
// Mất mạng: bày hình phẳng, nói một câu, bấm thử lại là có.
away=true;fixture.values.clothing=fresh('nam',true,{selection:{top:'sweat-grey',bottom:'cargo-black',layer:'layer-none',shoes:'boot-black',bag:'bag-none'},mixEntered:true});await open('mix');assert.match(page(),/Chưa tải được người mẫu/);assert.ok(document.querySelector('.cl-dress.is-flat .cl-fit'));away=false;await click('Thử lại');assert.doesNotMatch(page(),/Chưa tải được người mẫu/);assert.ok(figure().hasAttribute('data-ready'));
// Bìa lúc mất mạng: bày hình phẳng của đúng bộ đó, không hiện câu báo lỗi.
away=true;fixture.values.clothing=fresh('nam',true,{personal:[own('own-z','top','Áo len tím','Tím','#6c4f9a','knit-cream')],wardrobe:{'own-z':'ready','cargo-black':'ready','boot-black':'ready'}});await open('home');assert.ok(document.querySelector('.cl-front-figure.is-flat .cl-fit'));assert.doesNotMatch(page(),/Chưa tải được người mẫu/);away=false;
await React.act(async()=>root.unmount());console.log('Mặc gì: người mẫu mặc đồ của bạn chạy đúng.');
