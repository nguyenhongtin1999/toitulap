import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import postcss from 'postcss';
import {transform} from 'lightningcss';

test('Laundry CSS is scoped, preserves the shared header and compiles for Safari 16',async()=>{
 const css=await readFile(new URL('../app/laundry-atelier.css',import.meta.url)),sheet=postcss.parse(css);
 sheet.walkRules(rule=>{for(const selector of rule.selectors){assert.match(selector,/\.laundry-studio|\.laundry-atelier/);assert.doesNotMatch(selector,/\.mini-app-header|\.round-icon-button|system-back/);}});
 sheet.walkAtRules(rule=>assert.ok(['media','container','supports'].includes(rule.name)));
 const compiled=transform({filename:'laundry-atelier.css',code:css,targets:{safari:16<<16},errorRecovery:false});assert.equal(compiled.warnings.length,0);
 transform({filename:'laundry-emitted.css',code:compiled.code,errorRecovery:false});
});
test('Illustrated Laundry cards, step-by-step tools and explicit actions',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('laundry-ui-',runtime));
 try{
  const react=fileURLToPath(new URL('../node_modules/react/index.js',import.meta.url));
  const hooks=dir+'/hooks.mjs',dialog=dir+'/dialog.mjs',exports=dir+'/exports.mjs',wardrobe=dir+'/wardrobe.mjs';
  await writeFile(hooks,`export * from ${JSON.stringify(react)};
export const useCallback=fn=>fn;export const useEffect=()=>{};export const useRef=value=>({current:value});export const useId=()=> 'laundry-model-test';
export const useState=value=>{const f=globalThis.__laundryHarness,i=f.state++;const current=Object.hasOwn(f.values,i)?f.values[i]:typeof value==='function'?value():value;f.current[i]=current;return [current,next=>{const value=typeof next==='function'?next(f.current[i]):next;f.current[i]=value;f.updates.push({index:i,value});}];};`);
  await writeFile(dialog,`import {createElement as h} from ${JSON.stringify(react)};
export const LifeDialog=({title,onClose,onBack,children,className,scrollBody,initialFocus})=>{globalThis.__laundryHarness.systemBack=onBack;return h('section',{className,role:'dialog','data-scroll-body':scrollBody,'data-initial-focus':initialFocus},h('h3',null,title),h('button',{'aria-label':'Đóng',onClick:onClose},'Đóng'),children);};`);
  await writeFile(exports,`import {createElement as h} from ${JSON.stringify(react)};export const TextExport=({title,text})=>h('pre',{'data-export':title},text);`);
  await writeFile(dir+'/flow.mjs',`export const LaundryFlowWorkspace=()=>null;export const LaundryRunCard=()=>null;`);
  await writeFile(wardrobe,`import {createElement as h} from ${JSON.stringify(react)};export const WardrobeCareHub=props=>h('section',{'data-wardrobe-mode':props.mode});export const WardrobeLaundryScope=props=>h('section',{'data-wardrobe-piece':props.pieceId||''},props.children);`);
  const outfile=dir+'/smoke.mjs';
  await build({entryPoints:[new URL('./laundry-ui-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',sourcemap:'inline',packages:'external',jsx:'automatic',logLevel:'warning',plugins:[{name:'laundry-controller',setup(b){
   b.onResolve({filter:/node_modules\/react\/index\.js$/},a=>({path:a.path,external:true}));
   b.onResolve({filter:/^react$/},()=>({path:hooks}));
   b.onResolve({filter:/^\.\/laundry-flow-workspace$/},()=>({path:dir+'/flow.mjs'}));
   b.onResolve({filter:/(^|\/)wardrobe-(care|laundry-scope)$/},()=>({path:wardrobe}));
   b.onResolve({filter:/(^|\/)life-dialog$/},()=>({path:dialog}));
   b.onResolve({filter:/(^|\/)everyday-shared$/},()=>({path:exports}));
  }}]});
  const result=await promisify(execFile)(process.execPath,['--enable-source-maps',outfile],{cwd:new URL('../',import.meta.url),maxBuffer:1024*1024});console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('all six production illustrations are optimized WebP images with alpha',async()=>{
 let total=0;
 for(const name of ['prepare','stain','dry','label','machine','service']){
  const data=await readFile(new URL('../public/laundry-art/'+name+'-v2.webp',import.meta.url));total+=data.length;
  assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');
  assert.equal(data.toString('ascii',12,16),'VP8X');assert.ok(data[20]&0x10,'Transparent art, not a solid rectangle');
  assert.equal(data.readUIntLE(24,3)+1,720);assert.equal(data.readUIntLE(27,3)+1,720);
 }
 assert.ok(total<800000,'Mobile delivery budget for the entire new illustration set');
});

test('three additional tool illustrations keep transparency and a mobile asset budget',async()=>{
 let total=0;
 for(const name of ['mix','dose','care']){
  const data=await readFile(new URL('../public/laundry-art/'+name+'-v3.webp',import.meta.url));total+=data.length;
  assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');
  assert.equal(data.toString('ascii',12,16),'VP8X');assert.ok(data[20]&0x10);
  assert.equal(data.readUIntLE(24,3)+1,720);assert.equal(data.readUIntLE(27,3)+1,720);
 }
 assert.ok(total<300000);
});

test('new situation illustrations are 720px transparent WebP within 250KB combined',async()=>{
 let total=0;
 for(const name of ['urgent','rescue','compare']){
  const data=await readFile(new URL('../public/laundry-art/'+name+'-v4.webp',import.meta.url));total+=data.length;
  assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');
  assert.equal(data.toString('ascii',12,16),'VP8X');assert.ok(data[20]&0x10);
  assert.equal(data.readUIntLE(24,3)+1,720);assert.equal(data.readUIntLE(27,3)+1,720);
 }
 assert.ok(total<250000);
});
