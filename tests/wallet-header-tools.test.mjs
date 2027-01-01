import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {balanceAhead,weekForecast} from '../lib/wallet-widget.ts';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const top=read('components/wallet-bento.tsx');
const wallet=read('components/wallet-workspace.tsx');
const tools=read('components/use-app-tool.ts');
const quick=read('components/app-quick-action-panel.tsx');
const css=read('app/wallet-bento.css');
const browse=read('components/wallet-browse-panels.tsx'),lines=read('components/wallet-line-panels.tsx');

test('Ví bỏ hàng tiêu đề Ví tự lập cùng 3 nút',()=>{
 assert.doesNotMatch(top,/<h2>Ví tự lập<\/h2>|Kỳ đến|WalletBentoTools|wb-head/);
 assert.doesNotMatch(wallet,/wb-subbar|onControl=|panel==='control'/);
 assert.doesNotMatch(css,/\.wb-head|\.wb-tools|\.wb-subbar/);
});

test('kính lúp của Ví ở thanh tiêu đề, không có Trung tâm điều khiển trong menu …',()=>{
 assert.match(tools,/money:\{search:'Tìm kiếm trong Ví'\}/);
 assert.match(wallet,/useAppTool\('money',tool=>\{if\(tool==='search'\)\{setQuery\(''\);setPanel\('search'\);\}\}\)/);
 assert.match(quick,/HEADER_TOOL_APPS\[app\.id\]\?\.control&&/);
});

test('nút ẩn/hiện số tiền nằm trong thẻ Số dư, ngay sau số dư',()=>{
 assert.match(top,/<section className="wb-balance" aria-label="Số dư của bạn"[^>]*>\s*<div className="wb-wallet" ref=\{box\} data-hidden=\{hidden \|\| undefined\}>\s*<h3 className="wb-name">Số dư của bạn<\/h3>\s*<div className="wb-amount-row">/);
 assert.match(top,/<\/strong><\/button>\}\s*<button type="button" className="wb-eye" aria-label=\{hidden \? 'Hiện số tiền' : 'Ẩn số tiền'\}[^>]*aria-pressed=\{hidden\}/);
 // Nút cài trên quai ví nhỏ 34 điểm, vùng chạm rộng thêm 6 điểm mỗi phía.
 assert.match(css,/\.wb-eye \{ position: absolute;[^}]*width: 34px; height: 34px;/);assert.match(css,/\.wb-eye::after \{ content: ""; position: absolute; inset: -6px;/);
});

test('nút Các trang mở bảng Chuyển hướng trang liệt kê mọi trang Ví',()=>{
 assert.match(wallet,/\{id:'switch',label:'Chuyển hướng trang Ví',short:'Các trang',icon:Layers3,onClick:\(\)=>setPanel\('switcher'\)\}/);
 assert.match(wallet,/panel==='switcher'&&<WalletPagesPanel view=\{view\}/);
 // Chân bảng là lối sang tìm kiếm, mở ra với ô tìm trống.
 assert.match(wallet,/onSearch=\{\(\)=>\{setQuery\(''\);setPanel\('search'\);\}\}/);
 assert.match(browse,/title="Chuyển hướng trang"/);
 assert.match(browse,/group\.pages\.map\(id => <button type="button" key=\{id\} aria-current=\{view === id \? 'page' : undefined\}/);
 assert.doesNotMatch(wallet,/setRecents|Các app Ví gần đây/);
});

test('thẻ Số dư của bạn: không còn khoảng trống phía trên, nhãn mới trong panel số tiền',()=>{
 assert.match(css,/\.wallet-genz\.bento \.wb-top > \.wb-balance \{ margin-top: 0; \}/);
 assert.doesNotMatch(top,/TIỀN THỰC CÓ/);
 assert.match(lines,/amount=\{\{ label: 'Số dư hiện tại', value: draft\.balance, max: BALANCE_MAX_VND, digits: 9,/);
 assert.doesNotMatch(lines+read('components/finance-workspace.tsx'),/Tiền thực còn hiện tại/);
});

test('thẻ Số dư là chiếc ví theo mẫu 441: hai thẻ cài ở miệng ví, tiền cần dành thì khóa, tiền chưa phân thì mở (chủ app chọn ngày 1/1/2027)',()=>{
 // Thứ tự đọc: số dư, dự tính, rồi hai phần tiền, cuối cùng là ba nút.
 const order=['className="wb-name"','className="wb-amount-row"','className="wb-eye"','className="wb-ahead"','<Slip part="kept"','<Slip part="free"','<Lock part="kept"','<WalletFront','onClick={onExpense}','onClick={onIncome}','onClick={onReserve}'].map(x=>top.indexOf(x));
 assert.ok(order.every((n,i)=>n>0&&(!i||n>order[i-1])),order.join());
 assert.match(top,/<Slip part="kept" tone="violet" name="Cần dành riêng" short="Cần dành" sum=\{reserved\} \/>/);
 assert.match(top,/free = remainingNegative \? 'pink' : 'mint'/,'thiếu tiền thì thẻ đổi sang hồng, và có chữ nói cùng điều đó');
 // Ổ khóa chỉ để nhìn, chữ trên thẻ đã nói đủ; hai hình của một màu nằm sẵn để bấm ẩn số là đổi ngay.
 assert.match(top,/className="wb-lock" data-part=\{part\} aria-hidden="true"/);
 assert.match(css,/\.wb-wallet\[data-hidden\] \.wb-lock > img\[data-face="open"\] \{ opacity: 0; \}/);
 for(const file of top.match(/\/wallet-cards\/lock-[a-z0-9-]+\.webp/g)??[])assert.ok(statSync(new URL('../public'+file,import.meta.url)).size<12_000,file);
 assert.equal((top.match(/\/wallet-cards\/lock-/g)??[]).length,5);
 // Thẻ đang mở nhô cao hơn 9 điểm, ẩn số thì nằm ngang; tôn trọng cài đặt giảm chuyển động.
 assert.match(css,/\.wb-wallet \{ --rise: 9px; \}/);assert.match(css,/\.wb-wallet\[data-hidden\] \{ --rise: 0px; \}/);
 assert.match(css,/@media \(prefers-reduced-motion: no-preference\) \{\s*:where\(html:not\(\[data-reduce-motion="true"\]\)\) \.wallet-genz\.bento :is\(\.wb-slip, \.wb-lock\)\[data-part="free"\] \{ transition: transform/);
});

test('thẻ Số dư: chữ trên từng nền đủ tương phản, cả giao diện sáng lẫn tối',()=>{
 const blocks=[...css.matchAll(/\.wallet-genz\.bento \.wb-balance \{\n([^}]*)\}/g)].map(m=>Object.fromEntries([...m[1].matchAll(/--wb-([a-z-]+): (#\w{6});/g)].map(x=>[x[1],x[2]])));
 assert.equal(blocks.length,2,'sáng và tối');
 const light=hex=>{const c=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2];};
 const ratio=(a,b)=>{const [x,y]=[light(a),light(b)].sort((m,n)=>n-m);return (x+.05)/(y+.05);};
 for(const [i,c] of blocks.map((b,i)=>[i,{...blocks[0],...b}]))for(const [back,ink] of [['sky','ink'],['sky','sky-ink'],['sky','wait'],['sky','down'],['violet','violet-ink'],['mint','mint-ink'],['pink','pink-ink'],['blue','on-blue'],['yellow','on-yellow'],['plain','ink'],['snap','snap-ink']])assert.ok(ratio(c[back],c[ink])>=4.5,`${i?'tối':'sáng'} ${back}/${ink}: ${ratio(c[back],c[ink]).toFixed(2)}`);
});

test('số dư, số tiền trên thẻ và nút Nhập số tiền hiện có trọn một dòng: số dài thì chữ nhỏ lại, không cắt chữ số nào',()=>{
 assert.match(top,/className="wb-start" data-fit=""/);assert.match(top,/className="wb-amount" data-fit=""/);assert.match(top,/<b data-fit=""><Money>\{sum\}<\/Money><\/b>/);
 assert.match(top,/const need = el\.offsetWidth, room = el\.parentElement!\.clientWidth;/,'hai số đo không đổi theo zoom của cỡ chữ lớn');
 for(const part of ['.wb-amount','.wb-start','.wb-slip b'])assert.match(css.match(new RegExp(`${part.replaceAll('.','\\.')} \\{([^}]*font-size[^}]*)\\}`))?.[1]??'',/var\(--fit, 1\)/,part);
 // Kích thước chiếc ví không phụ thuộc `data-room`: nếu phụ thuộc thì bề ngang và cách xếp có thể đổi qua đổi lại mãi.
 for(const [,rule] of css.matchAll(/\.wb-balance\[data-room[^{]*\{([^}]*)\}/g))assert.doesNotMatch(rule,/padding|margin|width/);
 assert.doesNotMatch(read('app/globals.css'),/\.wb-(amount|start)/,'cỡ chữ lớn không còn quy tắc riêng cho thẻ cũ');
});

test('dòng dự tính dưới số dư nói đúng cả khi số dư là 0, khi thu chi bằng nhau và khi chưa có khoản nào',()=>{
 const amount=n=>n===null?'Chưa nhập':`${n.toLocaleString('vi-VN')} ₫`,day='2026-12-31';
 const plan=(balance,...moves)=>{let sum=balance;const points=moves.map(([d,n])=>({day:d,balance:sum+=n}));return weekForecast(balance,points,[],day);};
 const say=(balance,...moves)=>{const {text,way}=balanceAhead(balance,plan(balance,...moves),amount);return [text,way];};
 assert.deepEqual(say(12_500_000,['2027-01-05',5_110_000]),['Tăng 40,9% đến 7/1','up']);
 assert.deepEqual(say(8_120_000,['2027-01-03',-1_005_000]),['Giảm 12,4% đến 7/1','down']);
 assert.deepEqual(say(0,['2027-01-05',5_110_000]),['Tăng 5.110.000 ₫ đến 7/1','up']);
 assert.deepEqual(say(0,['2027-01-05',-300_000]),['Giảm 300.000 ₫ đến 7/1','down']);
 assert.deepEqual(say(2_000_000,['2027-01-02',-500_000],['2027-01-05',500_000]),['Không đổi đến 7/1',null]);
 assert.deepEqual(say(850_000),['7 ngày tới chưa có khoản nào',null]);
 assert.deepEqual(say(850_000,['2027-02-20',-100_000]),['7 ngày tới chưa có khoản nào',null],'khoản sau bảy ngày không tính');
 assert.equal(balanceAhead(null,null,amount).text,'Nhập để xem dự tính');
 assert.equal(balanceAhead(0,plan(0,['2027-01-05',5_110_000]),()=>'••••').text,'Tăng •••• đến 7/1','đang ẩn số thì vẫn che');
});

test('ẩn số dư: mỗi chữ số một dấu chấm, nút mắt nằm cạnh dấu chấm',()=>{
 assert.match(top,/export const balanceDots = \(n: number\) => '•'\.repeat\(String\(Math\.trunc\(Math\.abs\(n\)\)\)\.length\);/);
 assert.match(top,/\{hidden \? balanceDots\(balance\) : <Money>\{amount\(balance\)\}<\/Money>\}/);
 const dots=n=>'•'.repeat(String(Math.trunc(Math.abs(n))).length);
 assert.equal(dots(10_000_000),'••••••••');assert.equal(dots(200_000_000).length,9);assert.equal(dots(5_000).length,4);
});

test('số dư nhập tối đa 200 triệu đồng',()=>{
 const form=read('components/wallet-ticket-form.tsx');
 assert.match(lines,/export const BALANCE_MAX_VND = 200_000_000;/);
 assert.match(lines,/over = value !== null && value > BALANCE_MAX_VND/);
 assert.match(lines,/if \(onSave\(\{ \.\.\.draft, balance: settled \}\)\) onClose\(\);/);
 // Chín chữ số là đủ cho 200.000.000; gõ quá thì chữ dưới số tiền đổi màu, bấm Lưu thì báo và đưa về đúng ô, không lưu.
 assert.match(lines,/\{ bad: over, text: `Nhập được tới \$\{money\(BALANCE_MAX_VND\)\}\.`, at: 'amount' \}/);
 assert.match(form,/const wrong = checks\?\.find\(\(c\): c is TicketCheck => !!c && c\.bad\)[^\n]*;\s*if \(wrong\) \{[^\n]*return; \}/);
});
