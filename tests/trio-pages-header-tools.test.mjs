import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const page=read('app/page.tsx');
const quick=read('components/app-quick-action-panel.tsx');
const tools=read('components/use-app-tool.ts');
const pantry=read('components/pantry-workspace.tsx');
const papers=read('components/papers-workspace.tsx');
const transport=read('components/transport-workspace.tsx');

test('Ăn uống, Giấy tờ và Đi lại không còn nút nổi phía trên thanh dưới',()=>{
 assert.doesNotMatch(pantry,/className="meal-tools"|aria-label="Trung tâm điều khiển Ăn uống"/);
 assert.doesNotMatch(papers,/papers-system-actions|aria-label="Trung tâm điều khiển Giấy tờ"/);
 assert.doesNotMatch(transport,/transport-toolbar|aria-label="Trung tâm điều khiển Đi lại"|Mini app Đi lại gần đây/);
 for(const css of ['app/papers-os.css','app/transport-os.css','app/transport-genz.css','app/meal-os.css'])
  assert.doesNotMatch(read(css),/\.papers-system-actions|\.transport-toolbar|\.meal-tools/);
});

test('kính lúp nằm ở thanh tiêu đề cạnh nút … và mở tìm kiếm của từng trang',()=>{
 for(const id of ['meal','documents','transport'])assert.match(tools,new RegExp(`\\b${id}:\\{search:`));
 assert.match(page,/toolAction=\{HEADER_TOOL_APPS\[activeApp\] \? <button type="button" className="round-icon-button app-header-search"/);
 assert.match(page,/requestAppTool\(activeApp, "search"\)/);
 assert.match(pantry,/useAppTool\('meal'/);
 assert.match(papers,/useAppTool\('documents'/);
 assert.match(transport,/useAppTool\('transport'/);
 // Khám phá dùng chung nút đó: bấm là ô tìm mở ngay trong cú chạm.
 assert.match(tools,/\bexplore:\{search:'Tìm trong Khám phá'\}/);
 assert.match(read('components/explore-workspace.tsx'),/useAppTool\('explore'/);
});

test('Trung tâm điều khiển chuyển vào menu …',()=>{
 assert.match(quick,/HEADER_TOOL_APPS\[app\.id\]\?\.control&&<button type="button" className="quick-action-control" onClick=\{e=>run\('app-control',e\)\}/);
 assert.match(quick,/<strong>Trung tâm điều khiển<\/strong>/);
 assert.match(page,/if\(key==='app-control'\)\{setQuickActionApp\(null\);requestAppTool\(app,'control'\);return;\}/);
});

test('bảng Chuyển hướng trang liệt kê mọi trang, không còn danh sách gần đây',()=>{
 for(const src of [pantry,papers,transport]){
  assert.match(src,/Chuyển hướng trang/);
  assert.match(src,/short:'Các trang',icon:Layers3,onClick:\(\)=>setPanel\('switcher'\)/);
  assert.doesNotMatch(src,/setRecents?\(|short:'Gần đây'/);
 }
 assert.match(pantry,/\["home",\.\.\.APPS\.map\(a=>a\.id\)\]/);
 assert.match(papers,/PAPERS_APPS\.map\(a=><button key=\{a\.id\} aria-current/);
 assert.match(transport,/TRANSPORT_APPS\.map\(a=><button key=\{a\.id\} aria-current/);
 assert.doesNotMatch(pantry+papers+transport,/Các app vừa mở|Các app Giấy tờ'|switcher:'Mini app gần đây'/);
});

test('ô tìm kiếm không hiện viền vuông khi nhập',()=>{
 assert.match(read('app/meal-os.css'),/\.meal-search-field>input:focus,\.meal-search-field>input:focus-visible\{outline:none!important/);
 assert.match(read('app/papers-os.css'),/:is\(\.life-app,\.life-editor\) label\.papers-search-field\{display:flex\}/);
 assert.match(read('app/transport-genz.css'),/:is\(\.life-app,\.life-editor\) label\.transport-search-field\{display:flex\}/);
});
