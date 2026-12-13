import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const top=read('components/wallet-bento.tsx');
const wallet=read('components/wallet-workspace.tsx');
const tools=read('components/use-app-tool.ts');
const quick=read('components/app-quick-action-panel.tsx');
const css=read('app/wallet-bento.css');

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
 assert.match(top,/<section className="wb-balance" aria-label="Số dư của tôi">\s*<span className="wb-eyebrow">SỐ DƯ CỦA TÔI<\/span>\s*<div className="wb-amount-row">/);
 assert.match(top,/<\/strong><\/button>\}\s*<button type="button" className="wb-eye" aria-label=\{hidden \? 'Hiện số tiền' : 'Ẩn số tiền'\}/);
 assert.match(css,/\.wb-eye\[aria-pressed="true"\]/);
});

test('nút Các trang mở bảng Chuyển hướng trang liệt kê mọi trang Ví',()=>{
 assert.match(wallet,/\{id:'switch',label:'Chuyển hướng trang Ví',short:'Các trang',icon:Layers3,onClick:\(\)=>setPanel\('switcher'\)\}/);
 assert.match(wallet,/title="Chuyển hướng trang"/);
 assert.match(wallet,/WALLET_APPS\.map\(\(\{id,note\}\)=><button key=\{id\} aria-current=\{view===id\?'page':undefined\}/);
 assert.doesNotMatch(wallet,/setRecents|Các app Ví gần đây/);
 assert.match(css,/:is\(\.life-app, \.life-editor\) label\.wallet-os-search \{ display: flex;/);
});

test('thẻ Số dư của tôi: không còn khoảng trống phía trên, mắt ở bên phải, nhãn mới trong panel số tiền',()=>{
 assert.match(css,/\.wallet-genz\.bento \.wb-top > \.wb-balance \{ margin-top: 0; \}/);
 assert.match(css,/\.wb-amount-row \{ display: flex; align-items: center; justify-content: space-between;[^}]*width: calc\(100% - 92px\);/);
 assert.doesNotMatch(css,/\.wb-balance-art \{ top: 50px; \}/);
 assert.doesNotMatch(top,/TIỀN THỰC CÓ/);
 const finance=read('components/finance-workspace.tsx');
 assert.match(finance,/<AmountInput label="Nhập số dư hiện tại" value=\{balanceEditor\.balance\}/);
 assert.doesNotMatch(finance,/Tiền thực còn hiện tại/);
});

test('số dư dài thu nhỏ chữ để không chạm nút mắt',()=>{
 assert.match(top,/data-size=\{amount\(balance\)\.length >= 15 \? 's' : amount\(balance\)\.length >= 13 \? 'm' : undefined\}/);
 assert.match(css,/\.wb-amount strong\[data-size="m"\] \{ font-size: 1\.75rem; \}/);
});
