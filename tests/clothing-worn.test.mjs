import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import {CLOTHING_LOOKS} from '../content/clothing-catalog.ts';
import {IDOL_LOOKS} from '../content/clothing-idol-looks.ts';
import {CLOTHING_WORN,WORN_ANGLES,WORN_HEIGHT,wornFigure} from '../content/clothing-worn.ts';
import {CLOTHING_WEAR} from '../lib/clothing-fit.mjs';

const text=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8'),FOLDER=new URL('../public/clothing-assets/mac-thu/',import.meta.url);
/** Cỡ thật ghi trong tệp webp. */
function webpSize(b){const kind=b.toString('latin1',12,16);assert.equal(b.toString('latin1',0,4),'RIFF');if(kind==='VP8X')return [1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)];if(kind==='VP8L'){const bits=b.readUInt32LE(21);return [(bits&0x3fff)+1,((bits>>14)&0x3fff)+1];}return [b.readUInt16LE(26)&0x3fff,b.readUInt16LE(28)&0x3fff];}

test('người mẫu mặc thử: đủ ba góc cho từng bộ, hình nhẹ, đúng cỡ đã ghi, không thừa tệp',()=>{
 const ids=Object.keys(CLOTHING_WORN),looks=ids.map(id=>CLOTHING_LOOKS.find(look=>look.id===id));assert.ok(looks.every(Boolean),'Mã nào cũng là một bộ có thật');let weight=0;
 for(const id of ids){
  const figure=wornFigure(id);assert.equal(figure.src.length,WORN_ANGLES.length);assert.equal(figure.height,WORN_HEIGHT);assert.ok(figure.width>=300&&figure.width<=600,id+' '+figure.width);
  for(const src of figure.src){const file=readFileSync(new URL('../public'+src,import.meta.url));weight+=file.length;assert.ok(file.length<62_000,src+' '+file.length);assert.deepEqual(webpSize(file),[figure.width,WORN_HEIGHT],src);}
 }
 assert.deepEqual(readdirSync(FOLDER).sort(),ids.flatMap(id=>WORN_ANGLES.map((_,angle)=>id+'-'+angle+'.webp')).sort());assert.ok(readdirSync(FOLDER).every(name=>statSync(new URL(name,FOLDER)).size>2000));
 assert.ok(weight<9_500_000,'Tất cả hình người mẫu: '+weight);assert.equal(wornFigure('khong-co'),null);assert.equal(wornFigure('constructor'),null);
});

test('có mặt đúng chỗ đã hứa: mọi bộ Douyin và K-pop, tám bộ áo dài, hai bên nam nữ',()=>{
 const missing=[...IDOL_LOOKS,...CLOTHING_LOOKS.filter(look=>look.selection.top.startsWith('ao-dai-'))].filter(look=>!wornFigure(look.id)).map(look=>look.id);assert.deepEqual(missing,[]);
 for(const who of ['nam','nu'])assert.ok(CLOTHING_LOOKS.filter(look=>look.who===who&&wornFigure(look.id)).length>=40,who);
 for(const id of Object.keys(CLOTHING_WORN))assert.ok(!CLOTHING_WEAR[id],id+': bộ đã có ảnh người mặc thật thì giữ ảnh đó');
});

test('trang của một bộ: mở ra là hình phẳng, chỉ tải người mẫu khi chạm Mặc, không ghi gì xuống máy',()=>{
 const worn=text('components/clothing-worn.tsx'),page=text('components/clothing-detail.tsx'),css=text('app/clothing-trend.css');
 assert.doesNotMatch(worn,/localStorage|sessionStorage|indexedDB|fetch\(/);assert.match(worn,/let lastWorn=false;/);assert.match(page,/model\.asked&&<WornPicture/);
 assert.match(css,/\.cl \.cl-worn-switch>button \{[^}]*min-height:44px/);assert.match(css,/\.cl-worn \{[^}]*touch-action:pan-y/);assert.match(css,/prefers-reduced-motion:reduce\) \{[^\n]*\.cl-worn,\.cl-worn-angles/);assert.match(css,/\.clothing-still :is\(\.cl-worn/);
 // Người mẫu chỉ đứng trên trang của một bộ; trang chính của Mặc gì không thêm nút nào.
 for(const file of ['clothing-now','clothing-trend','clothing-find'])assert.doesNotMatch(text('components/'+file+'.tsx'),/clothing-worn/,file);
});

test('smoke: đổi Phẳng và Mặc, ba góc, vuốt ngang, mất mạng thì quay về hình phẳng',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('clothing-worn-test-',runtime));
 try{
  const here=name=>new URL('./'+name,import.meta.url).pathname,outfile=dir+'/smoke.mjs';await build({entryPoints:[here('clothing-worn-smoke.tsx')],outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',sourcemap:'inline',loader:{'.css':'empty'},alias:{'next/image':new URL('../node_modules/vinext/dist/shims/image.js',import.meta.url).pathname},logLevel:'warning',plugins:[{name:'provider-boundary',setup(b){b.onResolve({filter:/^\.\/(life-workspace|account-provider|collection-save)$/},()=>({path:here('wardrobe-care-ui-fixture.tsx')}));b.onResolve({filter:/garment-cutter$/},()=>({path:here('clothing-cutter-fixture.mjs')}));}}]});
  const {stdout}=await promisify(execFile)(process.execPath,['--enable-source-maps',outfile],{cwd:new URL('../',import.meta.url),timeout:60000,maxBuffer:2*1024*1024});assert.match(stdout,/người mẫu mặc thử chạy đúng/);
 }finally{await rm(dir,{recursive:true,force:true});}
});
