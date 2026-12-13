import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const find=read('components/clothing-find.tsx');
const workspace=read('components/clothing-workspace.tsx');
const css=read('app/clothing-find.css');

test('panel tìm kiếm Mặc gì dùng ClothingFind',()=>{
 assert.match(workspace,/\{panel==='search'&&<ClothingFind query=\{query\} onQuery=\{setQuery\}/);
 assert.doesNotMatch(workspace,/clothing-search-results/);
 assert.match(read('app/layout.tsx'),/import "\.\/clothing-find\.css";/);
 assert.match(read('web-pages/app-styles.ts'),/import "\.\.\/app\/clothing-find\.css";/);
});

test('gợi ý tìm nhanh có icon và màu riêng, không trùng màu',()=>{
 const tones=[...find.matchAll(/\{label:'[^']+',q:'[^']+',Icon:\w+,tone:'(\w+)'\}/g)].map(m=>m[1]);
 assert.equal(tones.length,8);
 assert.equal(new Set(tones).size,tones.length);
 for(const t of tones)assert.match(css,new RegExp(`\\.clothing-find \\[data-tone=${t}\\]\\{--chip-bg`));
});

test('kết quả có lọc theo loại, ảnh thu nhỏ, xem thêm và trạng thái trống',()=>{
 assert.match(find,/role="group" aria-label="Lọc tìm kiếm"/);
 assert.match(find,/\{id:'look',label:'Outfit'\},\{id:'guide',label:'Cẩm nang'\},\{id:'app',label:'Công cụ'\}/);
 assert.match(find,/className="cf-thumb" data-kind=\{r\.kind\}/);
 assert.match(find,/className="cf-more"/);
 assert.match(find,/Chưa thấy kết quả cho “\{q\}”/);
 assert.match(find,/aria-label="Xoá từ khóa"/);
});

test('ô nhập một dòng, không có viền focus vuông',()=>{
 assert.match(css,/:is\(\.life-app,\.life-editor\) \.clothing-find label\.cf-field\{display:flex/);
 assert.match(css,/\.cf-field input:focus,\.clothing-find \.cf-field input:focus-visible\{outline:none!important/);
 assert.match(css,/prefers-reduced-motion:reduce/);
});
