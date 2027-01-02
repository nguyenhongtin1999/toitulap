import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
/** Mọi thành phần đang chạy trên trang Mặc gì, lần theo lời gọi từ trang gốc. */
const live=()=>{const seen=new Set(),walk=name=>{if(seen.has(name)||!existsSync(new URL('../components/'+name+'.tsx',import.meta.url)))return;seen.add(name);for(const [,next] of read('components/'+name+'.tsx').matchAll(/from '\.\/((?:clothing|wardrobe|garment)-[a-z-]+)'/g))walk(next);};walk('clothing-workspace');return [...seen];};

test('trong trang không còn nút trở về nào: chỉ một nút, trên thanh tiêu đề',()=>{
 const names=live();assert.ok(names.length>40);for(const page of ['clothing-detail','clothing-trend','clothing-hue','clothing-copy','clothing-snap','clothing-rescue','clothing-tet','clothing-storage','clothing-issue'])assert.ok(names.includes(page),page);
 // Hai thành phần đời cũ vẫn được một trang mới mượn một mảnh; phần có nút trở về của chúng không còn nơi nào gọi.
 const old=new Set(['clothing-ui']);
 for(const name of names){if(old.has(name))continue;const text=read('components/'+name+'.tsx');assert.doesNotMatch(text,/ClothingBack|cl-back|cl-snap-close/,name);assert.doesNotMatch(text,/aria-label="(?:Quay lại|Trở về|Trở lại|Bước trước|Đóng trang)|>(?:Quay lại|Trở về|Về Lookbook|Về trang)[^<]*<\/button>/,name);}
 for(const css of ['now','learn','tet','trend','weekly','help','snap'])assert.doesNotMatch(read('app/clothing-'+css+'.css'),/\.cl-back|cl-snap-close/,css);
});

test('thanh tiêu đề giữ nút trở về của Mặc gì: gỡ trang đang chồng lên trước, rồi mới rời ứng dụng',()=>{
 const page=read('app/page.tsx');
 assert.match(page,/onBackChange=\{registerClothingBack\}/);assert.match(page,/activeApp === 'clothing' && clothingBackTo !== 'root' \? \(\) => clothingBack\.current\?\.\(\)/);
 assert.match(page,/activeApp === 'clothing' && clothingBackTo === 'page'\);/,'Còn trang bên dưới thì không về ứng dụng trước');
 assert.match(page,/'Trở về trang trước'/);assert.match(page,/const handleAppBack = \(\) => activeApp === 'clothing' && useLocalBack && localAppBack \? localAppBack\(\) : requestHealthExit\(/,'Đi lại trong trang không hỏi như lúc rời ứng dụng');
 assert.match(page,/setClothingView\(launch\?\.clothingView\|\|"home"\);setClothingAsked\(nonce\);/);assert.doesNotMatch(page,/clothingView !== 'home' \? \(\) => setClothingView\('home'\)/);
});

test('trang bị che chỉ khuất mắt: giữ bề rộng và hàng ngang, không bấm được, không đọc được',()=>{
 const css=read('app/clothing-now.css'),rule=/\.cl-page\[data-under\] \{([^}]*)\}/.exec(css)[1];for(const part of ['position:absolute','height:0','overflow:hidden','visibility:hidden','pointer-events:none'])assert.ok(rule.includes(part),part);assert.doesNotMatch(rule,/display:none/,'display:none làm hàng ngang về đầu và hiệu ứng chạy lại');
 const trail=read('components/clothing-trail.tsx');assert.match(trail,/data-under=\{on\?undefined:''\} inert=\{!on\}/);assert.match(trail,/\(_,next\)=>!next\.on\)/);
 // Bảng mở riêng nằm ngoài trang, nên trang bị che phải tự cất bảng của mình.
 for(const file of ['clothing-storage','wardrobe-care'])assert.match(read('components/'+file+'.tsx'),/&&!covered&&<LifeDialog/,file);
});

test('đi thật: mở, trở về, kéo ngang, tìm kiếm, thanh dưới, từng bước, sang ứng dụng khác, đi rất sâu',async()=>{
 const base=new URL('../.sites-runtime/',import.meta.url).pathname;await mkdir(base,{recursive:true});const dir=await mkdtemp(base+'clothing-back-test-');
 try{
  const here=name=>new URL('./'+name,import.meta.url).pathname,outfile=dir+'/smoke.mjs';await build({entryPoints:[here('clothing-back-smoke.tsx')],outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',sourcemap:'inline',loader:{'.css':'empty'},alias:{'next/image':new URL('../node_modules/vinext/dist/shims/image.js',import.meta.url).pathname},logLevel:'warning',plugins:[{name:'provider-boundary',setup(b){b.onResolve({filter:/^\.\/(life-workspace|account-provider|collection-save)$/},()=>({path:here('wardrobe-care-ui-fixture.tsx')}));b.onResolve({filter:/garment-cutter$/},()=>({path:here('clothing-cutter-fixture.mjs')}));}}]});
  const {stdout}=await promisify(execFile)(process.execPath,['--enable-source-maps',outfile]);assert.match(stdout,/ok/);
 }finally{await rm(dir,{recursive:true,force:true});}
});
