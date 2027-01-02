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
import {CLOTHING_HAIR} from '../content/clothing-hair';
const {window,document}=parseHTML('<html><body><div class="iphone-shell"><section class="mini-app-screen app-clothing"><div class="mini-app-scroll"><main id="root"></main></div></section></div></body></html>');
const shell=trailFrame(document);
Object.assign(globalThis,{window,document,IS_REACT_ACT_ENVIRONMENT:true,requestAnimationFrame:(fn:any)=>{fn();return 1;},cancelAnimationFrame:()=>{}});
(window as any).matchMedia=()=>({matches:true,addEventListener:()=>{},removeEventListener:()=>{}});
(window.Element.prototype as any).getClientRects=()=>[{width:320,height:640}];(window.Element.prototype as any).getBoundingClientRect=()=>({left:0,top:0,width:300,height:400,right:300,bottom:400});(window.Element.prototype as any).scrollTo=function({left,top}:any){if(left!==undefined)this.scrollLeft=left;if(top!==undefined)this.scrollTop=top;};
const shelf=new Map<string,string>();(globalThis as any).localStorage={getItem:(key:string)=>shelf.get(key)??null,setItem:(key:string,value:string)=>{shelf.set(key,value);},removeItem:(key:string)=>{shelf.delete(key);},get length(){return shelf.size;},key:(index:number)=>[...shelf.keys()][index]??null};
globalThis.fetch=(async()=>new Response('',{status:503})) as typeof fetch;
const RealDate=Date,clock=new RealDate(2026,10,12,7,10).getTime();globalThis.Date=class extends RealDate{constructor(...input:any[]){if(input.length)super(...(input as [any]));else super(clock);}static now(){return clock;}} as DateConstructor;
// Bảng vẽ giả: đủ để vẽ xong tấm thẻ, và để đọc lại những chữ đã viết lên thẻ. `unit` là bề ngang giả của một chữ.
const drawn:string[]=[],papers:string[]=[];let unit=8;const make=document.createElement.bind(document);const pen=new Proxy({} as any,{get:(target,key)=>key==='measureText'?(words:string)=>({width:words.length*unit}):key==='fillText'?(words:string)=>{drawn.push(words);}:key==='fillRect'?()=>{papers.push(target.fillStyle);}:key in target?target[key]:()=>undefined,set:(target,key,value)=>{target[key]=value;return true;}});
(document as any).createElement=(tag:string,...rest:any[])=>{const node=(make as any)(tag,...rest);if(tag==='canvas'){for(const side of ['width','height'])Object.defineProperty(node,side,{value:0,writable:true});node.getContext=()=>pen;node.toBlob=(done:(blob:Blob)=>void)=>done(new Blob(['x'],{type:'image/jpeg'}));}return node;};
let broken=false,urls=0;(globalThis as any).Image=class{onload:any=null;onerror:any=null;width=10;height=10;set src(_:string){queueMicrotask(()=>broken?this.onerror?.():this.onload?.());}};(globalThis as any).Path2D=class{};URL.createObjectURL=()=>'blob:'+ ++urls;URL.revokeObjectURL=()=>{};
const sent:any[]=[],copied:string[]=[];let blocked=false;Object.defineProperty(globalThis,'navigator',{configurable:true,value:{userAgent:'thu',onLine:true,language:'vi',canShare:()=>true,share:async(data:any)=>{sent.push(data);},clipboard:{writeText:async(words:string)=>{if(blocked)throw new Error('blocked');copied.push(words);}}}});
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
const cells=(rail:string)=>[...document.querySelectorAll(rail+'>button')],rail=()=>cells('.cl-hair-rail').map(b=>[plain(b.querySelector('strong')!.textContent!),plain(b.querySelector('small')!.textContent!)]),hair=(name:string)=>tap(cells('.cl-hair-rail').find(b=>plain(b.querySelector('strong')!.textContent!)===name)!),styles=(who:ClothingWearer)=>CLOTHING_HAIR.filter(item=>item.who===who);
const pictures=()=>[...document.querySelectorAll('.cl-worn>img')],shown=()=>pictures().findIndex(img=>img.hasAttribute('data-on')),loaded=()=>React.act(async()=>{props(pictures().find(img=>props(img).onLoad)!).onLoad({});}),scroller=document.querySelector('.mini-app-scroll')! as any,book=()=>JSON.parse([...shelf].find(([key])=>key.startsWith('ttl-clothing-day-v1:'))?.[1]||'{}');
await React.act(async()=>render());

for(const who of ['nu','nam'] as const){
 const look=(wearerLooks(who) as ClothingLook[]).find(item=>item.id===(who==='nu'?'nu-dy-da':'nam-bt-da'))!;await show(look);
 // Tóc hợp bộ này: đứng ngay dưới dải dáng chụp, có số kiểu và lý do từng kiểu.
 const list=rail(),[first]=list[0],data=CLOTHING_HAIR.find(item=>item.who===who&&item.title===first)!;assert.match(page(),new RegExp('Tóc hợp bộ này'+list.length+' kiểu'));assert.ok(list.length>=3&&list.every(([,why])=>why));assert.ok(document.querySelector('.cl-pose-rail')!.nextElementSibling!.nextElementSibling!.classList.contains('cl-hair-rail'));

 // Mở một kiểu: ba mặt, ba dòng, rồi lưu lại trên máy.
 scroller.scrollTop=720;await hair(first);assert.equal(title(),first);assert.equal(scroller.scrollTop,0);assert.ok(page().includes(data.wears));assert.deepEqual([...document.querySelectorAll('.cl-pose-rows>li')].map(row=>plain(row.textContent!)),data.cut?['Nói với thợ'+data.say,'Mỗi sáng'+data.morning,'Giữ nếp'+data.keep]:['Tự làm'+data.say,'Mẹo nhỏ'+data.morning,'Cần có'+data.keep]);
 await loaded();assert.equal(shown(),data.cover||0,'Kiểu buộc mở ra ở mặt nghiêng');const angles=cells('.cl-worn-angles');assert.deepEqual(angles.map(b=>b.getAttribute('aria-label')),['Nhìn thẳng','Nghiêng','Phía sau']);await tap(angles[2]);assert.equal(shown(),2);assert.ok(pictures()[2].getAttribute('alt')!.endsWith('phía sau'));
 await click('Lưu kiểu tóc này');assert.deepEqual(book().hairs,[data.id]);assert.match(page(),/Đã lưu kiểu tóc này\. Xem lại ở trang Đã lưu\./);assert.ok(!JSON.stringify(fixture.values.clothing).includes('"'+data.id+'"'));

 // Kiểu có thợ thì có thẻ đưa thợ: ba mặt, ba dòng dặn, chỉ gửi khi bấm. Đi hết vòng rồi về đúng kiểu đầu.
 for(let step=0;step<list.length;step++){const now=CLOTHING_HAIR.find(item=>item.who===who&&item.title===title())!;assert.equal(has('Đưa thợ xem'),!!now.cut,now.id);await click('Kiểu khác');}assert.equal(title(),first);
 const salon=CLOTHING_HAIR.find(item=>item.who===who&&item.cut&&list.some(([name])=>name===item.title))!;while(title()!==salon.title)await click('Kiểu khác');
 drawn.length=0;await click('Đưa thợ xem');await wait();assert.equal(title(),'Đưa thợ xem');for(const line of ['Cắt giúp mình','kiểu này nhé',salon.title,'Nghiêng','Phía sau',...salon.cut!])assert.ok(drawn.includes(line),line);
 let before=sent.length;await click('Gửi thẻ này');assert.equal(sent.length,before+1);assert.equal(sent.at(-1).files[0].name,'kieu-toc.jpg');assert.match(page(),/chỉ gửi đi khi bạn bấm gửi, không kèm tên hay tài khoản/);await click(BACK);assert.equal(title(),salon.title);

 // Từ kiểu tóc mở một bộ khác rồi lùi hai lần: về đúng kiểu tóc, đúng bộ ban đầu, đúng chỗ đang đứng.
 const other=cells('.cl-shelf').find(b=>!named(b).includes(look.title))!,name=plain(other.querySelector('strong')!.textContent!);scroller.scrollTop=410;await tap(other);assert.equal(title(),name);await click(BACK);assert.equal(title(),salon.title);assert.equal(scroller.scrollTop,410);await click(BACK);assert.equal(title(),look.title);assert.equal(scroller.scrollTop,720);

 // Thẻ outfit: đủ tên món, có thêm món vừa đeo, đổi được màu nền; lùi về thì món vừa đeo vẫn còn.
 const spare=cells('.cl-extra-rows').find(b=>b.getAttribute('aria-pressed')==='false')!,word=plain(spare.querySelector('strong')!.textContent!);await tap(spare);assert.equal(cells('.cl-extra-rows').find(b=>named(b).includes(word))!.getAttribute('aria-pressed'),'true');
 drawn.length=0;papers.length=0;await click('Thẻ outfit');await wait();assert.equal(title(),'Thẻ outfit');const words=drawn.join(' ');assert.ok(words.includes('Tôi Tự Lập')&&words.includes('Áo da đen'),words);assert.ok(drawn.length>=8);const dots=cells('.cl-card-papers');assert.equal(dots.length,7);assert.equal(dots.filter(b=>b.getAttribute('aria-pressed')==='true').length,1);const ground=papers[0];await click('Nền xanh bạc hà');await wait();assert.equal(papers.at(-1),'#b9e8d8');assert.notEqual(papers.at(-1),ground);
 before=sent.length;await click('Gửi thẻ này');assert.equal(sent.length,before+1);assert.equal(sent.at(-1).files[0].name,'the-outfit.jpg');assert.equal(sent.at(-1).title,look.title);await click(BACK);assert.equal(title(),look.title);assert.equal(cells('.cl-extra-rows').find(b=>named(b).includes(word))!.getAttribute('aria-pressed'),'true','Món vừa đeo vẫn còn');

 // Câu lệnh cho AI: chép đúng đoạn đang thấy, đổi được dáng, tóc, nền; máy không cho chép thì nói rõ.
 await click('Câu lệnh cho AI');assert.equal(title(),'Câu lệnh cho AI');const line=()=>plain(document.querySelector('.cl-prompt-text')!.textContent!);const one=line();assert.match(one,new RegExp('^Ảnh .*một người mẫu '+(who==='nu'?'nữ':'nam')+' trưởng thành .*Ảnh dọc 4:5, không chữ, không logo\\.$'));assert.deepEqual([...document.querySelectorAll('.cl-prompt-text mark')].map(mark=>mark.getAttribute('data-part')),['dang','do','toc','may']);
 await click('Chép câu lệnh');assert.equal(copied.at(-1),one);assert.match(page(),/Đã chép\. Mở công cụ tạo ảnh của bạn rồi dán vào\./);
 for(const [button,part] of [['Đổi dáng','dang'],['Đổi tóc','toc'],['Đổi nền','may']]){const old=plain(document.querySelector('.cl-prompt-text mark[data-part='+part+']')!.textContent!);await click(button);assert.notEqual(plain(document.querySelector('.cl-prompt-text mark[data-part='+part+']')!.textContent!),old,button);assert.ok(has('Chép câu lệnh'),'Đổi rồi thì chép lại');}
 blocked=true;await click('Chép câu lệnh');assert.match(page(),/Máy chưa cho chép\. Đoạn chữ đã được chọn sẵn/);blocked=false;assert.match(page(),/App chỉ ghép chữ, không gửi ảnh hay dữ liệu của bạn đi đâu\./);await click(BACK);assert.equal(title(),look.title);

 // Máy không vẽ được thẻ thì nói rõ.
 broken=true;await click('Thẻ outfit');await wait();assert.match(page(),/Máy chưa vẽ được thẻ\. Quay lại rồi mở lần nữa nhé\./);assert.ok(find('Gửi thẻ này').hasAttribute('disabled'));broken=false;

 // Khám phá: ô rút thẻ, sáu kiểu tóc đang hot, nút mở cả kệ.
 await open('looks');await click('Đang hot');assert.equal(rail().length,6);await click('Cả '+styles(who).length+' kiểu');assert.equal(title(),'Kiểu tóc hợp gu');const tiles=()=>cells('.cl-hair-grid').map(b=>plain(b.querySelector('strong')!.textContent!));assert.deepEqual(tiles(),styles(who).map(item=>item.title));
 await click('Tóc ngắn');const short=styles(who).filter(item=>item.length==='ngan').map(item=>item.title);assert.deepEqual(tiles(),short);await tap(cells('.cl-hair-grid')[1]);assert.equal(title(),short[1]);await click(BACK);assert.deepEqual(tiles(),short,'Lùi về vẫn đúng cách lọc');await click(BACK);assert.ok(cells('.cl-hair-rail').length===6);

 // Rút một thẻ: ba thẻ, rút lại ra bộ khác, xem bộ rồi lùi về vẫn là lượt đó, bấm mặc thì ghi cho hôm nay.
 await click('Rút một thẻ');assert.equal(title(),'Rút một thẻ');const cards=()=>cells('.cl-draw-cards').map(b=>b.getAttribute('aria-label')!),hand=cards();assert.equal(hand.length,3);assert.match(hand[0],/^Xem bộ /);assert.match(hand[1],/^Xem dáng /);assert.match(hand[2],/^Xem kiểu tóc /);assert.ok(!document.querySelector('.cl-draw-cards')!.hasAttribute('data-still'));
 await click('Rút lại');const again=cards();assert.notEqual(again[0],hand[0]);for(const [index,start] of ['Xem bộ ','Xem dáng ','Xem kiểu tóc '].entries()){const table=document.querySelector('.cl-draw-cards');await tap(cells('.cl-draw-cards')[index]);assert.equal(title(),again[index].slice(start.length));await click(BACK);assert.deepEqual(cards(),again);assert.equal(document.querySelector('.cl-draw-cards'),table,'Lùi về thì thẻ nằm yên, không lật lại');}
 assert.equal(cells('.cl-draw-rows').length,3);await click('Mặc bộ này');if(has('Chỉ mặc hôm nay'))await click('Chỉ mặc hôm nay');assert.ok((fixture.values.clothing as any).boards.some((board:any)=>'Xem bộ '+board.name===again[0]),'Đã ghi bộ vừa rút');assert.ok(has('Hôm nay mặc bộ này'));assert.doesNotMatch(page(),/điểm|lượt rút|chuỗi/);

 // Đã lưu: có dải kiểu tóc khi đã lưu, bỏ lưu thì dải biến mất.
 await open('saved');assert.match(page(),/Kiểu tóc đã lưu1 kiểu/);await hair(first);assert.ok(!has('Kiểu khác'));await click('Bỏ lưu kiểu tóc này');assert.equal('hairs' in book(),false);await click(BACK);assert.doesNotMatch(page(),/Kiểu tóc đã lưu/);

 // Tìm: gõ “kiểu tóc” ra cả kệ của bên mình; gõ tên thì ra đúng kiểu; gõ “rút thẻ” thì tới trang rút.
 const found=await seek('kiểu tóc');assert.ok(named(found[0]).includes('Kiểu tóc hợp gu'));await tap(find('Kiểu tóc'));const rows=[...document.querySelectorAll('.cl-seek .cl-rows button')];assert.ok(rows.length>=8&&rows.every(b=>styles(who).some(item=>named(b).includes(item.title))));
 const one1=styles(who)[2],hit=(await seek(one1.title)).find(b=>/Kiểu tóc, /.test(named(b))&&named(b).includes(one1.title))!;assert.ok(hit,one1.title);await tap(hit);assert.equal(title(),one1.title);assert.ok(has('Kiểu khác'));await click(BACK);assert.ok(document.querySelector('.cl-seek'),'Lùi về đúng ô tìm');
 assert.ok((await seek('cắt tóc')).length>=6);assert.ok((await seek('cất')).every(b=>!/Kiểu tóc, /.test(named(b))),'Tìm chỗ cất đồ thì không ra kiểu tóc');
 const go=(await seek('rút thẻ')).find(b=>named(b).includes('Rút một thẻ'))!;assert.ok(go);await tap(go);assert.equal(title(),'Rút một thẻ');

 // Phối đồ: bản đang phối cũng làm được thẻ.
 await open('mix');drawn.length=0;await click('Làm thẻ từ bộ này');await wait();assert.equal(title(),'Thẻ outfit');assert.ok(drawn.includes('Tôi Tự Lập'));await click(BACK);assert.ok(has('Trộn bộ khác'));
}
// Tên bộ ba vế trên thẻ: dồn hai vế ngắn chung một dòng, không mất vế cuối.
const three=(wearerLooks('nam') as ClothingLook[]).find(item=>item.title.split(', ').length===3)!;await show(three);unit=42;drawn.length=0;await click('Thẻ outfit');await wait();const [one,two,last]=three.title.split(', ');assert.ok(drawn.includes(one+', '+two+',')&&drawn.includes(last),drawn.join(' / '));unit=8;
await React.act(async()=>root.unmount());console.log('Mặc gì: kiểu tóc và thẻ chạy đúng.');
