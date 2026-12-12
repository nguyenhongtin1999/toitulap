import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('Nhà ở: bỏ nút Tìm và Trung tâm điều khiển nổi; nút Chuyển mini app nằm bên phải ô tìm kiếm',()=>{
 const s=readFileSync(new URL('../components/house-workspace.tsx',import.meta.url),'utf8');
 assert.doesNotMatch(s,/house-utilities/);
 assert.doesNotMatch(s,/<button aria-label="Tìm trong Nhà ở"/);
 assert.doesNotMatch(s,/aria-label="Trung tâm điều khiển Nhà ở"/);
 assert.match(s,/const switcher=<button type="button" className="house-switcher" aria-label="Chuyển hướng trang Nhà ở"/);
 assert.equal((s.match(/<div className="house-search-row">/g)||[]).length,3);
 assert.match(s,/<label className="house-search house-search-inline">.*aria-label="Tìm trong Nhà ở" value=\{homeQuery\}/);
 assert.doesNotMatch(s,/house-search-launch/);
 assert.match(s,/function HouseFind\(/);
 assert.match(s,/role="group" aria-label="Lọc tìm kiếm"/);
 assert.match(s,/const HOUSE_FIND_SUGGEST:\{label:string;Icon:typeof House;tone:string\}\[\]=\[/);
 for(const tone of ['teal','blue','violet','yellow','coral','orange','green'])assert.match(s,new RegExp(`tone:'${tone}'`));
 assert.match(s,/label:'Tất cả'\},\{id:'decor',label:'Decor'\},\{id:'guide',label:'Cẩm nang'\},\{id:'app',label:'Mini app'\}/);

 assert.match(s,/panel==='switcher'\?'Chuyển hướng trang'/);
 assert.doesNotMatch(s,/Gần đây trong Nhà ở/);
 const css=readFileSync(new URL('../app/house-genz.css',import.meta.url),'utf8');
 assert.match(css,/\.house-genz \.house-search input,\.house-genz \.house-search input:focus,\.house-genz \.house-search input:focus-visible \{[^}]*outline:0/);
});
