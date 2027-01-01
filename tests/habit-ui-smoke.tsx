import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import React from 'react';
import {parseHTML} from 'linkedom';
import {HabitWorkspace} from '../components/habit-workspace';
import {HABIT_SUGGESTIONS,dayKey,shiftDay} from '../lib/habits';
import {QUIT_IDEAS} from '../lib/quit';
import {lifeDeviceKey} from '../lib/life-sync';

// Dùng trang Thói quen như người thật: thêm, đánh dấu, xem lại, sửa, xoá, cai một món, ghi giờ màn hình; rồi đọc lại bản lưu trong máy.
const {window,document}=parseHTML('<html><body><main class="iphone-shell"><div class="account-underlay"><div class="mini-app-scroll" id="root"></div></div></main></body></html>');
const shelf=new Map<string,string>(),localStorage={getItem:(key:string)=>shelf.get(key)??null,setItem:(key:string,value:string)=>{shelf.set(key,value);},removeItem:(key:string)=>{shelf.delete(key);}};
Object.assign(globalThis,{window,document,localStorage,Event:window.Event,HTMLElement:window.HTMLElement,IS_REACT_ACT_ENVIRONMENT:true});
Object.assign(window,{scrollX:0,scrollY:0,scrollTo(){},visualViewport:null});
window.HTMLElement.prototype.getBoundingClientRect=()=>({left:0,top:0,width:390,height:700,right:390,bottom:700}) as DOMRect;
Object.defineProperty(window.HTMLElement.prototype,'getClientRects',{value:()=>[{}]});window.HTMLElement.prototype.scrollTo=()=>{};
const errors:string[]=[];console.error=(...args:unknown[])=>{errors.push(args.map(String).join(' ').slice(0,300));};
const {createRoot}=await import('react-dom/client');
const settle=(work:()=>void=()=>{})=>React.act(async()=>{work();for(let i=0;i<3;i++)await new Promise(resolve=>setTimeout(resolve,0));});
const one=(selector:string)=>document.querySelector(selector) as HTMLElement|null,all=(selector:string)=>[...document.querySelectorAll(selector)] as HTMLElement[];
const words=(text:string|null|undefined)=>(text||'').replace(/[\s\u00a0]+/g,' ').trim(),say=(selector:string)=>words(one(selector)?.textContent),texts=(selector:string)=>all(selector).map(el=>words(el.textContent));
const press=(el:Element|undefined|null,name:string)=>{assert.ok(el,'Có '+name);return settle(()=>{el!.dispatchEvent(new window.Event('click',{bubbles:true}));});};
const labelled=(name:string)=>all('button').find(el=>el.getAttribute('aria-label')===name),button=(text:string,inside='body')=>all(inside+' button').find(el=>words(el.textContent)===text);
const props=(el:Element)=>(el as unknown as Record<string,{value?:unknown;onChange:(event:unknown)=>void}>)[Object.keys(el).find(key=>key.startsWith('__reactProps$'))!]!,type=(el:Element|undefined|null,value:string,name:string)=>{assert.ok(el,'Có '+name);return settle(()=>{props(el!).onChange({target:{value}});});};
const picture=(el:Element|undefined|null)=>{const src=el?.querySelector('img')?.getAttribute('src')??'';assert.ok(existsSync('public'+src),'có tệp hình '+src);return src.replace(/^\/habit-art\/|-v1\.webp$/g,'');};
/* Không đưa phần tử vào assert.equal: lúc sai, Node in cả cây trang ra và hết bộ nhớ. */const gone=(selector:string)=>assert.ok(!one(selector),selector+' phải đóng');
const kept=(space:string)=>JSON.parse(shelf.get(lifeDeviceKey(space,'guest'))??'{"items":{}}').items as Record<string,{kind:string;day:string|null;data:Record<string,unknown>}>;
const count=(space:string,kind:string)=>Object.values(kept(space)).filter(item=>item.kind===kind).length;
const today=dayKey(new Date()),yesterday=shiftDay(today,-1);const notes:string[]=[];
const root=createRoot(document.querySelector('#root')!);await settle(()=>root.render(<HabitWorkspace notify={text=>notes.push(text)}/>));

// Chưa có gì: lời mời, tám gợi ý có hình và màu riêng, chạm cả dòng là mở form đã điền sẵn.
assert.equal(say('.tq-hero h3'),'Bắt đầu một thói quen nhỏ');assert.deepEqual(texts('.tq-idea strong'),[...HABIT_SUGGESTIONS]);
assert.deepEqual(all('.tq-idea').map(picture),['clock','water','book','gym','clean','language','phone-off','journal']);
assert.equal(all('.tq-idea button').length,0,'cả dòng là một nút, chạm đúng chữ Thêm cũng ăn');
await press(labelled('Thêm Dậy sớm'),'gợi ý Dậy sớm');assert.equal(say('.tq-panel>header h3'),'Thêm thói quen');
assert.equal(props(one('.tq-field-name input')!).value,'Dậy sớm');assert.equal(picture(one('.tq-preview')),'clock');assert.equal(one('.tq-preview')!.getAttribute('data-tone'),'yellow');
await press(button('Lưu','.tq-panel'),'nút Lưu');gone('.tq-panel');assert.equal(notes.pop(),'Đã thêm “Dậy sớm”.');assert.equal(say('.tq-big'),'0/1 đã xong');assert.equal(say('.tq-hero-text'),'Tiếp theo là dậy sớm');

// Thêm từ nút tròn: thiếu tên thì báo, gõ tên thì hình đổi theo, màu chọn sẵn là màu chưa dùng.
await press(labelled('Thêm thói quen'),'nút thêm');assert.equal(one('.tq-preview')!.getAttribute('data-tone'),'mint');assert.ok(!texts('.tq-quick button').includes('Dậy sớm'),'không gợi ý lại việc đã có');
await press(button('Lưu','.tq-panel'),'nút Lưu');assert.equal(say('.tq-error'),'Hãy đặt tên cho thói quen.');
await type(one('.tq-field-name input'),'Uống 8 ly nước','ô tên');gone('.tq-error');assert.equal(picture(one('.tq-preview')),'water');
const field=(label:string)=>all('.tq-field').find(el=>words(el.textContent).startsWith(label))?.querySelector('input,textarea,select');
await type(field('Số lượng mỗi ngày'),'0','ô số lượng');await press(button('Lưu','.tq-panel'),'nút Lưu');assert.equal(say('.tq-error'),'Mục tiêu mỗi ngày cần là số từ 0,5 trở lên.');
await type(field('Số lượng mỗi ngày'),'8','ô số lượng');await type(field('Đơn vị'),'ly','ô đơn vị');await type(field('Nếu'),'ăn sáng xong','ô nếu');await type(field('thì tôi sẽ'),'uống 1 ly','ô thì');
assert.equal(say('.tq-preview small'),'8 ly');await press(labelled('Xanh dương'),'màu xanh dương');assert.equal(one('.tq-preview')!.getAttribute('data-tone'),'blue');
await press(button('Lưu','.tq-panel'),'nút Lưu');assert.deepEqual(texts('.tq-row-open strong'),['Dậy sớm','Uống 8 ly nước']);assert.equal(say('.tq-row[data-tone="blue"] .tq-wide'),'8 ly · chưa có chuỗi');

// Đánh dấu: số, viên trên tờ lịch và tháp 7 ngày cùng đổi; xong hết thì có lời chúc và sao.
assert.deepEqual(all('.tq-calendar i').map(el=>el.hasAttribute('data-on')),[false,false]);
await press(labelled('Đánh dấu đã làm Dậy sớm hôm nay'),'nút Đánh dấu');assert.equal(say('.tq-big'),'1/2 đã xong');assert.deepEqual(all('.tq-calendar i').map(el=>el.hasAttribute('data-on')),[true,false]);
assert.equal(notes.pop(),'Đã đánh dấu “Dậy sớm” hôm nay.');assert.equal(say('.tq-hero-text'),'Tiếp theo là uống 8 ly nước');assert.equal(all('.tq-towers button').length,7);assert.equal(all(`.tq-towers [data-day="${today}"] i`).length,1);
await press(labelled('Đánh dấu đã làm Uống 8 ly nước hôm nay'),'nút Đánh dấu');assert.equal(say('.tq-hero h3'),'Đã xong hết hôm nay');assert.ok(one('.tq-calendar-stars'));assert.equal(say('.tq-hero .tq-tag'),'2/2 đã xong');assert.equal(count('habits','check'),2);
await press(labelled('Bỏ đánh dấu Dậy sớm hôm nay'),'nút Xong');assert.equal(say('.tq-big'),'1/2 đã xong');gone('.tq-calendar-stars');assert.equal(count('habits','check'),1);

// Nhìn lại: 30 ngày xếp đúng cột thứ, chạm một ngày thì hiện việc của ngày đó.
await press(button('30 ngày','.tq-switch'),'nút 30 ngày');const cells=all('.tq-month30 button');assert.equal(cells.length,30);assert.equal(cells.at(-1)!.getAttribute('data-level'),'some');
assert.match(cells[0]!.getAttribute('style')!,new RegExp(`grid-column-start:\\s*${(new Date(shiftDay(today,-29)+'T12:00:00').getDay()+6)%7+1}`));
assert.equal(say('.tq-day p'),'Hôm nay làm 1 trên 2');await press(cells.at(-2),'ô hôm qua');assert.match(say('.tq-day p'),/^(Chủ Nhật|Thứ .+), \d+\/\d+ chưa làm thói quen nào$/);assert.deepEqual(all('.tq-day li').map(el=>el.hasAttribute('data-on')),[false,false]);

// Bảng chi tiết: đánh dấu bù hôm qua trên lịch tháng, chuỗi và thẻ 8 viên tăng theo.
await press(all('.tq-row-open')[1],'dòng Uống 8 ly nước');assert.equal(say('.tq-panel>header h3'),'Uống 8 ly nước');assert.equal(say('.tq-cover .tq-tag'),'Đã xong hôm nay');assert.equal(say('.tq-cover-note'),'Chuỗi 1 ngày');assert.equal(picture(one('.tq-cover-art')),'water');
assert.ok(texts('.tq-line').includes('Nếu ăn sáng xong, thì uống 1 ly'));assert.ok(texts('.tq-line').includes('Mục tiêu mỗi ngày: 8 ly'));assert.equal(all('.tq-stamps [data-on]').length,1);assert.equal(say('.tq-box>p'),'Thêm 7 ngày nữa là đầy thẻ.');
const dayButton=(day:string)=>all('.tq-grid button').find(el=>el.getAttribute('aria-label')!.startsWith(new Date(day+'T12:00:00').toLocaleDateString('vi-VN',{day:'numeric',month:'long'})));
if(yesterday.slice(0,7)!==today.slice(0,7))await press(labelled('Tháng trước'),'tháng trước');
await press(dayButton(yesterday),'ô hôm qua trên lịch');assert.equal(say('.tq-cover-note'),'Chuỗi 2 ngày');assert.equal(all('.tq-stamps [data-on]').length,2);assert.equal(count('habits','check'),2);
await press(button('Đã xong hôm nay','.tq-panel'),'nút đánh dấu lớn');assert.equal(say('.tq-cover .tq-tag'),'Chưa làm hôm nay');await press(button('Đánh dấu xong hôm nay','.tq-panel'),'nút đánh dấu lớn');
await press(button('Sửa','.tq-panel'),'nút Sửa');assert.equal(say('.tq-panel>header h3'),'Sửa thói quen');assert.equal(props(field('Số lượng mỗi ngày')!).value,'8');await type(one('.tq-field-name input'),'Uống đủ nước','ô tên');await press(button('Lưu','.tq-panel'),'nút Lưu');assert.equal(notes.pop(),'Đã lưu thay đổi.');
assert.equal(say('.tq-panel>header h3'),'Uống đủ nước','sửa xong quay lại bảng chi tiết');await press(button('Xoá','.tq-panel'),'nút Xoá');assert.equal(say('.tq-panel>header h3'),'Xoá thói quen?');assert.match(say('.tq-say'),/^“Uống đủ nước” và 2 ngày đã đánh dấu sẽ bị xoá khỏi máy này\. Không hoàn tác được\.$/);
await press(button('Giữ lại','.tq-panel'),'nút Giữ lại');await press(button('Xoá','.tq-panel'),'nút Xoá');await press(all('.tq-panel .tq-main')[0],'nút Xoá thật');assert.deepEqual(texts('.tq-row-open strong'),['Dậy sớm']);assert.equal(count('habits','check'),0);assert.equal(count('habits','habit'),1);

// Cai thói quen: chọn một món, bảy dòng có hình; ghi cơn thèm, ghi trượt, cất đi.
await press(labelled('Cai thói quen'),'mục Cai thói quen');assert.equal(say('.tq-hero h3'),'Chọn một thói quen muốn bỏ');assert.deepEqual(texts('.tq-idea strong'),[...QUIT_IDEAS.map(([name])=>name),'Tự đặt']);
assert.deepEqual(all('.tq-idea').slice(0,6).map(picture),['milk-tea','smoking','scrolling','late-food','soda','shopping']);assert.match(say('.tq-note'),/các ngày tốt trước đó vẫn được giữ\.$/);
await press(labelled('Bắt đầu cai Trà sữa'),'dòng Trà sữa');assert.equal(picture(one('.tq-preview')),'milk-tea');assert.equal(say('.tq-preview small'),'Mỗi ngày không trượt, để dành 35.000 đ');
await type(one('.tq-panel input[type="date"]'),shiftDay(today,-3),'ô ngày bắt đầu');await press(button('Lưu','.tq-panel'),'nút Lưu');assert.equal(notes.pop(),'Bắt đầu cai “Trà sữa”. Cố lên!');
assert.equal(say('.tq-big'),'140.000 đ');assert.equal(say('.tq-count'),'4 ngày không trượt');assert.deepEqual(all('.tq-strip i').map(el=>el.getAttribute('data-state')),[...Array(10).fill('before'),...Array(4).fill('clean')]);assert.equal(say('.tq-strip div'),'14 ngày qua, chưa trượt ngày nàoĐể dành 140.000 đ');
await press(button('Vượt qua cơn thèm'),'nút Vượt qua cơn thèm');assert.equal(say('.tq-quit-open small'),'Đã vượt qua 1 cơn thèm, hôm nay 1');
await press(button('Ghi lần trượt'),'nút Ghi lần trượt');assert.equal(say('.tq-panel>header h3'),'Trượt: Trà sữa');assert.equal(picture(one('.tq-panel>header')),'milk-tea');await type(one('.tq-panel input'),'đi chơi với bạn','ô ghi chú');await press(button('Ghi lần trượt','.tq-panel'),'nút ghi trượt');
assert.equal(say('.tq-quiet'),'Hôm nay đã trượt. Chuỗi mới bắt đầu từ mai.');assert.equal(say('.tq-count'),'0 ngày không trượt');assert.equal(one('.tq-strip i:last-child')!.getAttribute('data-state'),'slip');assert.equal(say('.tq-big'),'105.000 đ');
await press(one('.tq-quit-open'),'thẻ Trà sữa');assert.deepEqual(texts('.tq-stats>div'),['ngày, kỷ lục3','ngày giữ được3/4','cơn thèm đã qua1']);assert.equal(all('.tq-log li').length,2);
const slipRow=all('.tq-log li').find(el=>words(el.textContent).startsWith('Trượt'));await press(slipRow?.querySelector('button'),'nút xoá dòng trượt');assert.equal(all('.tq-log li').length,1);assert.equal(say('.tq-cover-note'),'4 ngày không trượt');
await settle(()=>{props(one('.tq-check input')!).onChange({target:{checked:true}});});await press(button('Lưu','.tq-panel'),'nút Lưu');
assert.equal(count('quit','quit'),1);assert.ok(texts('.tq-title').includes('Đã cất'));assert.ok(texts('.tq-idea small').includes('Kỷ lục 4 ngày, 4 ngày không trượt'));assert.equal(say('.tq-hero h3'),'Chọn một thói quen muốn bỏ');

// Màn hình: chưa ghi thì mời ghi; ghi giờ sai thì báo; ghi đúng thì số và thanh hiện ra; đổi giới hạn.
await press(labelled('Màn hình'),'mục Màn hình');assert.equal(say('.tq-hero h3'),'Chưa ghi ngày nào');assert.equal(all('.tq-hours b').every(el=>el.textContent==='Ghi'),true);
await press(button('Ghi giờ hôm qua'),'nút Ghi giờ hôm qua');assert.equal(say('.tq-panel>header h3'),'Giờ dùng điện thoại hôm qua');await type(one('.tq-field-big input'),'nhiều','ô giờ');await press(button('Lưu','.tq-panel'),'nút Lưu');assert.equal(say('.tq-error'),'Ghi số phút, hoặc dạng 2g30, tối đa 24 giờ.');
await type(one('.tq-field-big input'),'4g40','ô giờ');await press(button('Lưu','.tq-panel'),'nút Lưu');assert.equal(say('.tq-big'),'4 giờ 40 phút');assert.equal(say('.tq-hero-text'),'0/1 ngày đã ghi vượt giới hạn.');assert.equal(words(all('.tq-hours button')[1]!.textContent).endsWith('4g40'),true);assert.equal(kept('quit')['sc-'+yesterday.replaceAll('-','')]!.data.minutes,280);
await press(button('Đổi giới hạn'),'nút Đổi giới hạn');await type(one('.tq-field-big input'),'5p','ô giới hạn');await press(button('Lưu','.tq-panel'),'nút Lưu');assert.equal(say('.tq-error'),'Ghi từ 15 phút tới 24 giờ, ví dụ 180 hoặc 3g.');
await press(button('4 giờ','.tq-picks'),'nút 4 giờ');assert.equal(props(one('.tq-field-big input')!).value,'4g');await press(button('Lưu','.tq-panel'),'nút Lưu');assert.equal(notes.pop(),'Giới hạn mới: 4 giờ.');assert.equal(say('.tq-card header p'),'Giới hạn 4 giờ, vượt 1 ngày');assert.ok(all('.tq-hours button')[1]!.hasAttribute('data-over'));
await press(one('.article-link'),'bài đọc');assert.ok(one('.tq-panel .tq-tips li'));await press(button('Đã đọc','.tq-panel'),'nút Đã đọc');

// Mở lại app: dữ liệu còn nguyên, thanh đáy có đủ ba mục, nút thêm chỉ có ở mục Thói quen.
assert.ok(!labelled('Thêm thói quen'));await press(labelled('Thói quen'),'mục Thói quen');assert.deepEqual(texts('.tq-row-open strong'),['Dậy sớm']);assert.ok(labelled('Thêm thói quen'));
assert.deepEqual(errors,[]);await settle(()=>root.unmount());
console.log('Trang Thói quen: thêm, đánh dấu, xem lại, sửa, xoá, cai và ghi giờ màn hình đều lưu đúng trong máy');process.exit(0);
