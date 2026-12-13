import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('Tâm trạng: nút Tìm và Các trang nằm trong thẻ đầu trang, không nổi trên dock',()=>{
 const w=read('components/wellbeing-workspace.tsx'),g=read('components/mood-genz.tsx');
 assert.match(w,/<MoodGenZHero utilities=\{utilities\}\/>/);
 assert.match(w,/utilities=\{utilities\}\/>;/);
 assert.doesNotMatch(w,/<footer[^>]*>\s*<div className="mood-utilities"/);
 for(const label of ['Tìm trong Tâm trạng','Chuyển hướng trang Tâm trạng'])assert.ok(w.includes(`aria-label="${label}"`));
 assert.doesNotMatch(w,/Trung tâm điều khiển Tâm trạng|Chuyển mini app Tâm trạng|panel==='control'/);
 assert.match(w,/className="mood-pages" aria-label="Chuyển hướng trang Tâm trạng" title="Chuyển hướng trang" onClick=\{\(\)=>setPanel\('switcher'\)\}><Layers size=\{18\} aria-hidden="true"\/><span>Các trang<\/span><\/button>/);
 assert.match(g,/className="mood-genz-welcome-top"><span className="mood-genz-tag">GÓC NHẸ LÒNG<\/span>\{utilities\}/);
 assert.match(g,/className="mood-genz-heading-top"><span className="mood-genz-tag">\{kicker\}<\/span>\{utilities\}/);
});
