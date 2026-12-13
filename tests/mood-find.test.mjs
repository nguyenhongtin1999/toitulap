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

test('Tâm trạng: nút + mở Ghi nhanh cảm xúc thay vì trùng nút Nhật ký',()=>{
 assert.match(w,/add=\{\{label:'Ghi nhanh cảm xúc',onClick:\(\)=>setPanel\('quick'\)\}\}/);
 assert.doesNotMatch(w,/add=\{\{label:'Viết nhật ký'/);
 assert.match(w,/\{id:'journal',label:'Nhật ký',icon:BookOpen,onClick:\(\)=>onOpen\('journal'\)\}/);
 assert.match(w,/panel==='quick'\?'Ghi nhanh cảm xúc'/);
 assert.match(w,/\{panel==='quick'&&<MoodQuickCompose stamp=\{moodQuickStamp\(new Date\(\)\)\} moods=\{MOODS\} selected=\{selected\} onToggle=\{toggle\} energy=\{energy\} onEnergy=\{setEnergy\} note=\{note\} onNote=\{setNote\}/);
 assert.match(w,/onSave=\{\(\)=>previewJournal\(record\)\}/);
});

test('Ghi nhanh cảm xúc: 3 bước, cảm xúc, sức, một dòng, lưu qua bước xem trước',()=>{
 const q=read('components/mood-quick-start.tsx');
 assert.match(q,/step\(1,selected\.length>0,'Cảm xúc'\)\}\{step\(2,!!energy,'Sức mình'\)\}\{step\(3,!!note\.trim\(\),'Một dòng'\)\}/);
 assert.match(q,/role="group" aria-label="Cảm xúc lúc này"/);
 assert.match(q,/role="group" aria-label="Sức mình lúc này"/);
 assert.match(q,/maxLength=\{QUICK_NOTE_MAX\}/);
 assert.match(q,/export const QUICK_NOTE_MAX=500;/);
 assert.match(q,/disabled=\{!ready\|\|saved\}/);
 assert.match(q,/Xem trước để lưu/);
 assert.match(q,/Bạn xem lại toàn bộ nội dung trước khi lưu/);
 const stamp=new Function('d',q.match(/export function moodQuickStamp\(d:Date\)\{([\s\S]*?)\n\}/)[1]);
 assert.equal(stamp(new Date(2026,11,13,9,5)),'09:05 · 13/12');
});
