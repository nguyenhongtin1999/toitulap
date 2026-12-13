import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('Tâm trạng: nút Tìm và Các trang nằm trong thẻ đầu trang, không nổi trên dock',()=>{
 const w=read('components/wellbeing-workspace.tsx'),g=read('components/mood-genz.tsx');
 assert.match(w,/<MoodGenZHero utilities=\{utilities\}\/>/);
 assert.match(w,/utilities=\{utilities\}\/>;/);
 assert.doesNotMatch(w,/<footer[^>]*>\s*<div className="mood-utilities"/);
 for(const label of ['Tìm trong Tâm trạng','Bắt đầu nhanh trong Tâm trạng'])assert.ok(w.includes(`aria-label="${label}"`));
 assert.doesNotMatch(w,/Trung tâm điều khiển Tâm trạng|Chuyển mini app Tâm trạng|panel==='control'/);
 assert.match(w,/<button type="button" aria-label="Bắt đầu nhanh trong Tâm trạng" title="Bắt đầu nhanh" onClick=\{\(\)=>setPanel\('switcher'\)\}><Layers size=\{18\} aria-hidden="true"\/><\/button>/);
 assert.doesNotMatch(w,/<span>Các trang<\/span>/);
 assert.match(g,/className="mood-genz-welcome-top"><span className="mood-genz-tag">GÓC NHẸ LÒNG<\/span>\{utilities\}/);
 assert.match(g,/className="mood-genz-heading-top"><span className="mood-genz-tag">\{kicker\}<\/span>\{utilities\}/);
});

test('thẻ đầu trang Tâm trạng: cột giãn hết thẻ, không chừa khoảng trống bên phải',()=>{
 const css=read('app/mood-genz.css');
 assert.match(css,/\.mood-genz \.mood-genz-welcome \{display:grid;grid-template-columns:minmax\(0,1fr\);justify-content:stretch;/);
 assert.match(css,/\.mood-genz-welcome-art>\.mood-genz-sticker \{position:absolute;right:6px;/);
});
