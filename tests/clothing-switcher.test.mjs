import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('Mặc gì: bỏ 3 nút nổi; nút Chuyển hướng trang tròn cạnh kính lúp và cạnh ô tìm kiếm',()=>{
 const s=readFileSync(new URL('../components/clothing-workspace.tsx',import.meta.url),'utf8');
 assert.doesNotMatch(s,/clothing-utilities/);
 assert.doesNotMatch(s,/aria-label="Trung tâm điều khiển Mặc gì"/);
 assert.match(s,/tools=\{<><button type="button" className="clothing-round" aria-label="Tìm outfit và cẩm nang"[^]*?<\/button>\{switcher\('clothing-round'\)\}<\/>\}/);
 assert.equal((s.match(/<\/label>\{switcher\('clothing-page-switch'\)\}<\/div>/g)||[]).length,2,'Lookbook và Cẩm nang: nút nằm ngay cạnh ô tìm kiếm');
 const now=readFileSync(new URL('../components/clothing-now.tsx',import.meta.url),'utf8');assert.match(now,/<div className="cl-home">\s*\{front\(selection\)\}/,'Bìa “Lựa chọn” đứng đầu trang chính, người mẫu mặc đúng bộ bên dưới');assert.match(now,/<h2>Mặc cho buổi nào\?<\/h2><div className="cl-tools">\{tools\}<\/div>/,'Hai nút nằm cùng hàng với “Mặc cho buổi nào?”');
 assert.match(s,/panel==='switcher'\?'Chuyển hướng trang'/);
 assert.doesNotMatch(s,/MỞ GẦN ĐÂY/);
});
