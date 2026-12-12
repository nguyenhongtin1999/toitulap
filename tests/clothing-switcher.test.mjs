import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('Mặc gì: bỏ 3 nút nổi; nút Chuyển hướng trang tròn cạnh kính lúp và cạnh ô tìm kiếm',()=>{
 const s=readFileSync(new URL('../components/clothing-workspace.tsx',import.meta.url),'utf8');
 assert.doesNotMatch(s,/clothing-utilities/);
 assert.doesNotMatch(s,/aria-label="Trung tâm điều khiển Mặc gì"/);
 assert.match(s,/<div className="clothing-intro-actions"><button type="button" className="clothing-round" aria-label="Tìm outfit và cẩm nang"[^]*?\{switcher\('clothing-round'\)\}<\/div><\/header>/);
 assert.equal((s.match(/\{switcher\('clothing-page-switch'\)\}/g)||[]).length,2);
 assert.match(s,/panel==='switcher'\?'Chuyển hướng trang'/);
 assert.doesNotMatch(s,/MỞ GẦN ĐÂY/);
});
