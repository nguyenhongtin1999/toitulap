import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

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

test('nút ẩn/hiện số tiền nằm trong thẻ Tiền thực có',()=>{
 assert.match(top,/<section className="wb-balance" aria-label="Số dư của bạn">\s*<span className="wb-eyebrow">SỐ DƯ CỦA BẠN<\/span>\s*<div className="wb-amount-row" data-hidden=\{hidden \|\| undefined\}>/);
 assert.match(top,/<\/strong><\/button>\}\s*<button type="button" className="wb-eye" aria-label=\{hidden \? 'Hiện số tiền' : 'Ẩn số tiền'\}/);
 assert.match(css,/\.wb-eye\[aria-pressed="true"\]/);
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

test('thẻ Số dư của bạn: không còn khoảng trống phía trên, mắt ở bên phải, nhãn mới trong panel số tiền',()=>{
 assert.match(css,/\.wallet-genz\.bento \.wb-top > \.wb-balance \{ margin-top: 0; \}/);
 assert.match(css,/\.wb-amount-row \{ display: flex; align-items: center; justify-content: flex-start; gap: 12px; width: 100%;/);
 assert.doesNotMatch(css,/\.wb-balance-art \{ top: 50px; \}/);
 assert.doesNotMatch(top,/TIỀN THỰC CÓ/);
 assert.match(lines,/amount=\{\{ label: 'Số dư hiện tại', value: draft\.balance, max: BALANCE_MAX_VND, digits: 9,/);
 assert.doesNotMatch(lines+read('components/finance-workspace.tsx'),/Tiền thực còn hiện tại/);
});

test('nút Nhập số tiền hiện có và số dư trọn một dòng: ảnh ví nhường chỗ, không nút nào đè chữ',()=>{
 const rule=selector=>css.match(new RegExp(`${selector.replace(/[.>]/g,'\\$&')} \\{([^}]*)\\}`))?.[1]??'';
 assert.match(top,/<Eye size=\{16\} aria-hidden="true" \/>\}<\/button>\s*<span className="wb-balance-art" aria-hidden="true"><WalletPhoto id="budget" \/><\/span>\s*<\/div>/,'ảnh ví nằm cuối hàng số dư');
 assert.match(rule('.bento .wb-start'),/flex: none;/);
 assert.match(rule('.bento .wb-start'),/white-space: nowrap;/);
 assert.match(rule('.wb-amount-row > .wb-amount'),/flex: none;/);
 assert.match(rule('.bento .wb-balance-art'),/flex: 0 1 88px;[^}]*min-width: 0;/,'ảnh thu nhỏ theo chỗ còn lại');
 assert.match(rule('.wb-balance-art .wallet-genz-art'),/width: 100%; max-width: calc\(\(100% - 44px\) \* 999\);/,'hẹp quá thì ẩn');
 assert.doesNotMatch(rule('.bento .wb-balance-art'),/position: absolute/);
 assert.match(read('app/globals.css'),/html\[data-text-size="xlarge"\] \.wallet-genz\.bento \.wb-start > svg \{ display: none; \}/);
});

test('số dư dài thu nhỏ chữ để không chạm nút mắt',()=>{
 assert.match(top,/data-size=\{hidden \? undefined : amount\(balance\)\.length >= 15 \? 's' : amount\(balance\)\.length >= 13 \? 'm' : undefined\}/);
 assert.match(css,/\.wb-amount strong\[data-size="m"\] \{ font-size: 1\.75rem; \}/);
});

test('ẩn số dư: mỗi chữ số một dấu chấm, nút mắt nằm cạnh dấu chấm',()=>{
 assert.match(top,/export const balanceDots = \(n: number\) => '•'\.repeat\(String\(Math\.trunc\(Math\.abs\(n\)\)\)\.length\);/);
 assert.match(top,/\{hidden \? balanceDots\(balance\) : amount\(balance\)\}/);
 assert.doesNotMatch(css,/justify-content: space-between; gap: 8px; width: calc/);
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
