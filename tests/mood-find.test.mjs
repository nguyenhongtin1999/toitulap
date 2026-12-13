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
 assert.match(w,/panel==='quick'\?'Bắt đầu nhanh'/);
 assert.match(w,/\{panel==='quick'&&<MoodQuickStart live=\{quickLive\} moods=\{MOODS\} selected=\{selected\} onToggle=\{toggle\}/);
});

test('Bắt đầu nhanh: đang dở, ghi nhanh cảm xúc, gợi ý theo giờ, 6 việc nhỏ',()=>{
 const q=read('components/mood-quick-start.tsx');
 assert.match(q,/aria-label="Đang dở"/);
 assert.match(q,/Lúc này bạn thấy thế nào\?/);
 assert.match(q,/role="group" aria-label="Cảm xúc lúc này"/);
 assert.match(q,/role="group" aria-label="Sức mình lúc này"/);
 assert.match(q,/\{saved\?'Đã lưu Nhật ký':'Lưu vào Nhật ký'\}/);
 for(const t of ['Thở 1 phút','Chọn một khoảng nhỏ','Viết điều khó nói','Nhắn một người bạn','Âm thanh dịu','Một bước vừa sức'])assert.ok(w.includes(`title:'${t}'`),t);
 const tones=[...w.matchAll(/\{id:'(breathe|moment|release|friends|sound|step)',title:'[^']+',note:(?:'[^']*'|`[^`]*`),Icon:[\w.]+,tone:'(\w+)'/g)].map(m=>m[2]);
 assert.equal(tones.length,6);assert.equal(new Set(tones).size,6);
 assert.match(w,/\.\.\.\(running\?\[\{id:'breath',title:'Bài thở đang chạy'/);
 assert.match(w,/\.\.\.\(sound\.playing\?\[\{id:'sound',title:'Âm thanh góc nhỏ'/);
 assert.match(w,/onSave=\{\(\)=>previewJournal\(record\)\}/);
});

test('gợi ý theo giờ chia 5 khung',async()=>{
 const src=read('components/mood-quick-start.tsx');
 const body=src.match(/export function moodDaypart\(hour:number\)[^{]*\{([\s\S]*?)\n\}/)[1];
 const fn=new Function('hour',body.replace(/:'[a-z|']+'/g,''));
 assert.deepEqual([6,10,11,13,14,17,18,21,22,2,4].map(h=>fn(h)),['morning','morning','noon','noon','afternoon','afternoon','evening','evening','night','night','night']);
});
