import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import {CLOTHING_LOOKS,CLOTHING_OCCASIONS,CLOTHING_PIECES} from '../content/clothing-catalog.ts';
import {CLOTHING_POSES,LEVEL_WORDS,STEP_WORDS,clothingPose,poseFigure} from '../content/clothing-poses.ts';
import {WORN_HEIGHT} from '../content/clothing-worn.ts';
import {emptyDayBook,readDayBook} from '../lib/clothing-day.mjs';
import {CLOTHING_EVENT_IDS,clothingEvent} from '../lib/clothing-events.mjs';
import {effectiveClothing} from '../lib/clothing-os.mjs';
import {POSE_SAVES,posesFor,readPoses,togglePose} from '../lib/clothing-poses.mjs';

const text=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8'),FOLDER=new URL('../public/clothing-assets/dang/',import.meta.url);
const webpSize=b=>{const kind=b.toString('latin1',12,16);assert.equal(b.toString('latin1',0,4),'RIFF');if(kind==='VP8X')return [1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)];if(kind==='VP8L'){const bits=b.readUInt32LE(21);return [(bits&0x3fff)+1,((bits>>14)&0x3fff)+1];}return [b.readUInt16LE(26)&0x3fff,b.readUInt16LE(28)&0x3fff];};
const pieces=look=>effectiveClothing(look.selection,CLOTHING_PIECES),rail=(look,more={})=>posesFor({pieces:pieces(look),who:look.who,extras:look.extras||[],...more}),names=list=>list.map(({pose})=>pose.id),look=id=>CLOTHING_LOOKS.find(item=>item.id===id);

test('dáng chụp: mỗi bên mười dáng, câu nào cũng ngắn, thẻ nói cùng một điều với trang',()=>{
 for(const who of ['nu','nam'])assert.equal(CLOTHING_POSES.filter(pose=>pose.who===who).length,10,who);assert.equal(new Set(CLOTHING_POSES.map(pose=>pose.id)).size,20);
 for(const pose of CLOTHING_POSES){
  assert.ok(pose.id.startsWith(pose.who+'-'),pose.id);assert.ok(pose.title.length<=16&&pose.wears.length<=36,pose.id);assert.ok(pose.top>0&&pose.feet>1000&&pose.feet<WORN_HEIGHT&&pose.feet-pose.top>600,pose.id+' '+pose.top);assert.equal(pose.angles.length,2);
  for(const line of [pose.wears,pose.legs,pose.hands,pose.camera,...(pose.shot?.lines||[])])assert.match(line,/^[A-ZĐÁÀẢÃẠĂÂÊÔƠƯ][^·–|]{8,43}\.$/u,pose.id+': '+line);
  // Dáng soi gương tự chụp nên không có thẻ; còn lại dòng một nói khoảng cách, dòng hai nói chiều cao máy, đúng với hình bên cạnh trên thẻ.
  assert.equal(!pose.shot,pose.id.endsWith('-guong'),pose.id);if(!pose.shot)continue;const {steps,level,lines,frame}=pose.shot;
  assert.ok(lines[0].toLowerCase().includes(STEP_WORDS[steps].toLowerCase()),pose.id+': '+lines[0]);assert.ok(lines[1].toLowerCase().includes(LEVEL_WORDS[level].replace('máy ','')),pose.id+': '+lines[1]);assert.equal(frame==='half',/giữa đùi/.test(lines[2]),pose.id);
 }
 assert.equal(clothingPose('khong-co'),null);
});

test('hình dáng chụp: đủ hai góc, đúng cỡ đã ghi, nhẹ, không thừa tệp',()=>{
 let weight=0;for(const pose of CLOTHING_POSES){const figure=poseFigure(pose);assert.equal(figure.src.length,2);assert.equal(figure.height,WORN_HEIGHT);for(const src of figure.src){const file=readFileSync(new URL('../public'+src,import.meta.url));weight+=file.length;assert.ok(file.length<62_000,src+' '+file.length);assert.deepEqual(webpSize(file),[figure.width,WORN_HEIGHT],src);}}
 assert.deepEqual(readdirSync(FOLDER).sort(),CLOTHING_POSES.flatMap(pose=>[pose.id+'-0.webp',pose.id+'-1.webp']).sort());assert.ok(weight<1_500_000,'Tất cả hình dáng chụp: '+weight);
});

test('bộ nào cũng có ít nhất năm dáng của đúng bên mình, kèm lý do, dáng tự chụp đứng cuối',()=>{
 const used=new Set();for(const item of CLOTHING_LOOKS){
  const list=rail(item);assert.ok(list.length>=5&&list.length<=9,item.id+' '+list.length);assert.ok(list.every(({pose})=>pose.who===item.who),item.id);assert.ok(!list.at(-1).pose.shot&&list.slice(0,-1).every(({pose})=>pose.shot),item.id);
  for(const {pose,why} of list){used.add(pose.id);assert.match(why,/^[A-ZĐỐ][^.·–]{5,18}$/u,pose.id+': '+why);}
 }
 assert.deepEqual([...used].sort(),CLOTHING_POSES.map(pose=>pose.id).sort());
});

test('dáng đi theo đồ: áo dài có dáng áo dài, váy ngắn không ngồi, đội mũ thì không vén tóc',()=>{
 // Đúng như hình mẫu đã duyệt: áo da và chân váy caro có bảy dáng, bắt đầu bằng Ngoái lại, Chéo chân, Chống hông.
 const leather=rail(look('nu-dy-da'));assert.equal(leather.length,7);assert.deepEqual(leather.slice(0,3).map(({pose,why})=>[pose.title,why]),[['Ngoái lại','Khoe lưng áo'],['Chéo chân','Đứng một mình'],['Chống hông','Thấy rõ eo']]);
 for(const item of CLOTHING_LOOKS){const ids=names(rail(item)),worn=pieces(item),top=worn[0],under=worn.find(piece=>piece.slot==='bottom');
  if(/^ao-dai/.test(top.id)){assert.ok(ids[0]===(item.who==='nu'?(item.extras?.includes('non-la')?'nu-non':'nu-chap'):'nam-tet'),item.id);for(const no of ['nu-ngoi','nu-hong','nu-cheo','nu-sau','nam-dut','nam-gay','nam-tuong','nam-bac'])assert.ok(!ids.includes(no),item.id+' '+no);}
  else assert.ok(!ids.some(id=>['nu-chap','nu-non','nam-tet'].includes(id)),item.id);
  if(item.who==='nu'&&(top.kind==='dress'||under&&(under.kind==='skirt'||/^(?:skirt|short|jort)-/.test(under.id))))assert.ok(!ids.includes('nu-ngoi'),item.id);
  if(item.extras?.some(id=>/^(?:cap|bucket|beanie|beret|non)/.test(id)))assert.ok(!ids.includes('nu-toc'),item.id);
  if(item.who==='nam'&&worn.every(piece=>piece.slot!=='layer'||piece.kind==='none'))assert.ok(!ids.includes('nam-coao'),item.id+': không có áo khoác thì không có ve để nắm');
 }
 assert.equal(rail(look('nam-dy-mang-to'))[0].pose.id,'nam-buoc');assert.equal(rail(look('nam-nj-bong-chay'))[0].why,'Khoe lưng áo');
});

test('nơi trang nghiêm: đi viếng thì không bày dáng chụp, đi lễ chùa chỉ có dáng chỉn chu',()=>{
 for(const id of ['vieng-tang','le-chua','phong-van'])assert.ok(CLOTHING_EVENT_IDS.includes(id));
 for(const item of [look('nu-dy-gile'),look('nam-iv-ca-vat'),look('nu-tet-aodai'),look('nam-tet-aodai')]){
  assert.deepEqual(rail(item,{event:clothingEvent('vieng-tang')}),[]);const calm=names(rail(item,{event:clothingEvent('le-chua')}));assert.ok(calm.length>=3,item.id+' '+calm);assert.ok(!calm.some(id=>/-(?:hong|toc|ngoi|bac|gay|tuong|coao|sau|dut)$/.test(id)),item.id+' '+calm);
 }
});

test('dáng đã lưu: ở lại trên máy, bỏ mã lạ, mới nhất đứng trước',()=>{
 const occasions=CLOTHING_OCCASIONS.map(item=>item.id),reopen=value=>readDayBook(JSON.stringify({...emptyDayBook(),...value}),occasions,['Chưa chọn']);
 assert.deepEqual(togglePose([],'nu-cheo'),['nu-cheo']);assert.deepEqual(togglePose(['nu-cheo'],'nu-hong'),['nu-hong','nu-cheo']);assert.deepEqual(togglePose(['nu-hong','nu-cheo'],'nu-hong'),['nu-cheo']);
 assert.deepEqual(readPoses(['nu-cheo','la','nu-cheo',7,'nam-dut']),['nu-cheo','nam-dut']);assert.deepEqual(readPoses('nu-cheo'),[]);assert.ok(CLOTHING_POSES.length<=POSE_SAVES);
 assert.deepEqual(reopen({poses:['nu-hong','khong-co']}).poses,['nu-hong']);assert.equal('poses' in reopen({poses:['khong-co']}),false);assert.equal('poses' in emptyDayBook(),false);
 assert.match(text('release/data-inventory.json'),/saved photo poses/);
});

test('trang chính không thêm nút, thẻ vẽ trên máy, chỉ gửi khi người dùng bấm',()=>{
 const page=text('components/clothing-detail.tsx'),poses=text('components/clothing-poses.tsx'),sheet=text('components/clothing-card-page.tsx'),card=text('lib/clothing-card.ts'),css=text('app/clothing-trend.css');
 assert.doesNotMatch(text('components/clothing-now.tsx'),/clothing-pose/);assert.match(page,/Phối lại<\/button><\/div>\n  <PoseRail title="Chụp bộ này"/,'Dải dáng đứng ngay dưới hai nút của bộ');
 for(const source of [poses,sheet,text('components/clothing-pose-rail.tsx'),text('lib/clothing-poses.mjs')])assert.doesNotMatch(source,/localStorage|sessionStorage|indexedDB|fetch\(/);
 // Mọi tấm thẻ dùng chung một trang; bảng gửi của máy chỉ mở ở đúng một chỗ, khi bấm nút.
 assert.match(poses,/<ClothingCardPage title="Gửi bạn cầm máy"/);assert.equal(sheet.match(/navigator\.share\(/g).length,1);assert.doesNotMatch(poses,/navigator\.share\(/);assert.match(card,/export const SHOT_CARD=\[1080,1350\]/);assert.match(card,/'chup-giup-minh\.jpg'/);
 assert.match(css,/\.cl-pose-tile \{[^}]*aspect-ratio:3\/4/);assert.match(css,/\.cl \.cl-pose-rail>button \{[^}]*width:138px/);
});

test('smoke: mở dải dáng, xem một dáng, đổi góc, lưu, gửi thẻ, tìm dáng, xem lại ở Đã lưu',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('clothing-poses-test-',runtime));
 try{
  const here=name=>new URL('./'+name,import.meta.url).pathname,outfile=dir+'/smoke.mjs';await build({entryPoints:[here('clothing-poses-smoke.tsx')],outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',sourcemap:'inline',loader:{'.css':'empty'},alias:{'next/image':new URL('../node_modules/vinext/dist/shims/image.js',import.meta.url).pathname},logLevel:'warning',plugins:[{name:'provider-boundary',setup(b){b.onResolve({filter:/^\.\/(life-workspace|account-provider|collection-save)$/},()=>({path:here('wardrobe-care-ui-fixture.tsx')}));b.onResolve({filter:/garment-cutter$/},()=>({path:here('clothing-cutter-fixture.mjs')}));}}]});
  const {stdout}=await promisify(execFile)(process.execPath,['--enable-source-maps',outfile],{cwd:new URL('../',import.meta.url),timeout:60000,maxBuffer:2*1024*1024});assert.match(stdout,/dáng chụp chạy đúng/);
 }finally{await rm(dir,{recursive:true,force:true});}
});
