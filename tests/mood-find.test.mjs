import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const w=read('components/wellbeing-workspace.tsx');
const shared=read('components/page-find.tsx');
const css=read('app/clothing-find.css');

test('Tâm trạng dùng bộ tìm kiếm PageFind: gợi ý màu riêng, lọc theo loại, kết quả có biểu tượng',()=>{
 assert.match(w,/\{panel==='search'&&<PageFind query=\{query\} onQuery=\{setQuery\} ariaLabel="Từ khóa trong Tâm trạng"/);
 assert.match(w,/kinds=\{\[\{id:'moment',label:'Khoảng nhỏ'\},\{id:'tool',label:'Trang'\},\{id:'guide',label:'Cẩm nang'\}\]\}/);
 const tones=[...w.matchAll(/\{label:'[^']+',q:'[^']+',Icon:\w+,tone:'(\w+)'\}/g)].map(m=>m[1]);
 assert.equal(tones.length,8);assert.equal(new Set(tones).size,8);
 for(const t of tones)assert.match(css,new RegExp(`:is\\(\\.clothing-find,\\.page-find\\) \\[data-tone=${t}\\]\\{--chip-bg`));
 assert.match(shared,/role="group" aria-label="Lọc tìm kiếm"/);
 assert.match(shared,/className="cf-more"/);
 assert.match(shared,/Chưa thấy kết quả cho “\{q\}”/);
 assert.doesNotMatch(w,/mood-search-results/);
});

test('Tâm trạng: bảng Chuyển hướng trang có thẻ đang xem, 3 nhóm, mỗi trang một màu',()=>{
 assert.match(w,/\{panel==='switcher'&&<PageSwitch currentId=\{view\}/);
 assert.match(w,/panel==='switcher'\?'Chuyển hướng trang'/);
 const ids=[...w.matchAll(/\{title:'[^']+',ids:\[([^\]]+)\]\}/g)].flatMap(m=>m[1].match(/'(\w+)'/g));
 assert.equal(new Set(ids).size,9);
 const tones=w.match(/MOOD_SWITCH_TONE:Record<.+?>=\{([^}]+)\}/)[1].match(/'(\w+)'/g);
 assert.equal(new Set(tones).size,9);
 assert.match(shared,/aria-label="Trang đang xem"/);
 assert.doesNotMatch(w,/setRecent|Mở lại trong phiên|Chuyển mini app/);
});

test('Tâm trạng: bỏ Trung tâm điều khiển',()=>{
 assert.doesNotMatch(w,/panel==='control'|mood-control-grid|Trung tâm điều khiển/);
 assert.doesNotMatch(read('app/mood-genz.css'),/\.mood-genz-sheet \.mood-control-grid/);
});

test('Tâm trạng: nút + mở Bắt đầu nhanh thay vì trùng nút Nhật ký',()=>{
 assert.match(w,/add=\{\{label:'Bắt đầu nhanh',onClick:\(\)=>setPanel\('quick'\)\}\}/);
 assert.doesNotMatch(w,/add=\{\{label:'Viết nhật ký'/);
 assert.match(w,/\{id:'journal',label:'Nhật ký',icon:BookOpen,onClick:\(\)=>onOpen\('journal'\)\}/);
 for(const t of ['Ghi cảm xúc lúc này','Thở 1 phút','Chọn một khoảng nhỏ','Viết điều khó nói'])assert.ok(w.includes(`title:'${t}'`),t);
 assert.match(w,/go:\(\)=>\{if\(!running\)\{setDuration\(60\);setElapsed\(0\);\}navigate\('relax'\);\}/);
 assert.match(w,/panel==='quick'\?'Bắt đầu nhanh'/);
});
