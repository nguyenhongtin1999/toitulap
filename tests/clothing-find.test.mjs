import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CLOTHING_APPS,CLOTHING_GUIDES,CLOTHING_PIECES} from '../content/clothing-catalog.ts';
import {searchClothing} from '../lib/clothing-os.mjs';
import {wearerLooks,wearerPieces} from '../lib/clothing-wearer.mjs';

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

test('gợi ý tìm nhanh có biểu tượng, gợi ý nào cũng tìm ra kết quả ở cả hai bên',()=>{
 const rows=[...find.matchAll(/\{label:'([^']+)',q:'([^']+)',Icon:\w+\}/g)];assert.equal(rows.length,6);
 for(const who of ['nam','nu'])for(const [,label,q] of rows)assert.ok(searchClothing(q,wearerLooks(who),CLOTHING_GUIDES,CLOTHING_APPS,wearerPieces(CLOTHING_PIECES,who),CLOTHING_PIECES).length>0,who+' '+label);
});

test('tìm được món trong tủ: đồ của mình đứng đầu, gõ không dấu vẫn ra, bộ mẫu tìm được theo tên món',()=>{
 const own={id:'own-1',slot:'top',name:'Sơ mi trắng đi làm',color:'Màu tự chọn',hex:'#ffffff',note:''},pieces=[own,...wearerPieces(CLOTHING_PIECES,'nam').map(piece=>piece.id==='shirt-black'?{...piece,recorded:true}:piece)],all=q=>searchClothing(q,wearerLooks('nam'),CLOTHING_GUIDES,CLOTHING_APPS,pieces,[own,...CLOTHING_PIECES]);
 assert.deepEqual(all('so mi trang').slice(0,1).map(row=>[row.kind,row.id]),[['piece','own-1']]);assert.ok(all('so mi trang').some(row=>row.kind==='look'),'Bộ có áo đó cũng hiện ra');assert.equal(all('so mi trang').at(-1).kind,'piece','Món mẫu đứng sau cùng');assert.equal(all('sơ mi')[1].id,'shirt-black','Món mẫu đã ghi trong tủ đứng ngay sau món tự thêm');
 assert.deepEqual(all('không dùng').filter(row=>row.kind==='piece'),[]);assert.deepEqual(searchClothing('denim',wearerLooks('nam')).map(row=>row.kind).filter((kind,index,list)=>list.indexOf(kind)===index),['look']);assert.deepEqual(all('   '),[...all('')]);
 assert.match(workspace,/pieces=\{findable\} wardrobe=\{os\.wardrobe\}/);assert.match(workspace,/<ClothingFind [^\n]*onPiece=\{showPiece\}/);assert.match(workspace,/showPiece=\(piece:ClothingPiece\)=>navigate\('capsule',\{wardrobeFocus:piece\.id/,'Bấm vào món thì tủ đồ mở đúng món đó');
});

test('kết quả có lọc theo loại, ảnh thu nhỏ, xem thêm và trạng thái trống',()=>{
 assert.match(find,/role="group" aria-label="Lọc kết quả"/);
 assert.match(find,/\{id:'piece',label:'Món đồ'\},\{id:'extra',label:'Phụ kiện'\},\{id:'pose',label:'Dáng chụp'\},\{id:'hair',label:'Kiểu tóc'\},\{id:'look',label:'Outfit'\},\{id:'guide',label:'Cẩm nang'\},\{id:'app',label:'Trang'\}/);
 assert.match(find,/Xem thêm \{Math\.min\(STEP,rows\.length-shown\.length\)\} kết quả/);assert.match(find,/'Chưa thấy “'\+q\+'”'/);assert.match(find,/aria-label="Xoá từ khóa"/);
});

test('ô nhập một dòng, không có viền focus vuông',()=>{
 assert.match(css,/:is\(\.life-app,\.life-editor\) :is\(\.clothing-find,\.page-find\) label\.cf-field\{display:flex/);
 assert.match(css,/\.cf-field input:focus,:is\(\.clothing-find,\.page-find\) \.cf-field input:focus-visible\{outline:none!important/);
 assert.match(css,/prefers-reduced-motion:reduce/);
});

test('ô tìm của Mặc gì: chữ 16px để iPhone không phóng to trang, viền chọn nằm ở cả khung',()=>{
 const now=read('app/clothing-now.css');assert.match(now,/\.cl-seek-field>input \{[^}]*font-size:16px/);assert.match(now,/\.cl-seek-field:focus-within \{outline:2\.5px solid var\(--cl-press\)/);
});

test('bảng Chuyển hướng trang Mặc gì: mười trang trong một khung nhìn, trang đang xem được đánh dấu',()=>{
 assert.match(workspace,/\{panel==='switcher'&&<ClothingSwitch view=\{view\} meta=/);assert.doesNotMatch(workspace,/<div className="clothing-tool-grid">\{CLOTHING_APPS\.map/);
 const ids=find.match(/const SWITCH:ClothingView\[\]=\[([^\]]+)\]/)[1].match(/'(\w+)'/g).map(id=>id.slice(1,-1));assert.deepEqual([...ids].sort(),['home',...CLOTHING_APPS.map(app=>app.id)].sort());
 for(const id of ids)assert.match(find,new RegExp('[{,]'+id+':\\{title:'));for(const app of CLOTHING_APPS)assert.ok(find.includes(app.id+":{title:'"+app.title+"'"),app.title+' gọi cùng một tên ở mọi nơi');
 assert.match(find,/aria-current=\{on\?'page':undefined\}/);assert.match(read('app/clothing-now.css'),/\.cl-corners\.is-sheet>button \{[^}]*min-height:64px/);assert.doesNotMatch(find,/csw-|cf-/,'Bảng của Mặc gì dùng kiểu riêng của trang; các trang khác vẫn dùng khung chung');
});
