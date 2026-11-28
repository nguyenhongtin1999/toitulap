import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,rm,readFile} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import postcss from 'postcss';
import {MODEL_GUIDE_LESSONS,MODEL_GUIDE_SOURCES,modelGuideLessons} from '../content/model-guides.ts';
import {readModelGuideBookmarks,toggleModelGuideBookmark} from '../lib/model-guide-bookmarks.mjs';

test('eleven practical lessons have complete steps, honest scope and valid source/tool destinations',()=>{
 assert.equal(new Set(MODEL_GUIDE_LESSONS.map(l=>l.id)).size,11);
 for(const kind of ['laundry','wardrobe','packing'])assert.equal(modelGuideLessons(kind).length,kind==='wardrobe'?5:3);
 const destinations={laundry:['dose','dry'],wardrobe:['closet','mix','season','putaway'],packing:['pack','add']};
 for(const l of MODEL_GUIDE_LESSONS){
  assert.equal(l.steps.length,4,l.id);assert.ok(l.context&&l.scope&&l.title&&l.short);
  assert.ok(destinations[l.kind].includes(l.tool.target),l.id);
  assert.equal(new Set(l.steps.map(s=>s.label)).size,4);
  for(const s of l.steps)for(const key of ['label','title','text','why'])assert.ok(s[key]?.trim(),l.id+':'+key);
  for(const id of l.sources)assert.equal(new URL(MODEL_GUIDE_SOURCES[id].url).protocol,'https:');
 }
});

test('bookmarks recover malformed storage and keep only known public lesson identifiers',()=>{
 const known=MODEL_GUIDE_LESSONS.map(l=>l.id);
 for(const value of [null,'broken','null','{}','42','"washer-drawer"'])assert.deepEqual(readModelGuideBookmarks(value,known),[]);
 assert.deepEqual(readModelGuideBookmarks('["washer-drawer","unknown",9,"washer-drawer",null,"case-fold"]',known),['washer-drawer','case-fold']);
 assert.deepEqual(toggleModelGuideBookmark(['washer-drawer'],'washer-drawer',known),[]);
 assert.deepEqual(toggleModelGuideBookmark(['washer-drawer'],'case-fold',known),['washer-drawer','case-fold']);
 assert.deepEqual(toggleModelGuideBookmark([],'__proto__',known),[]);
});

test('actual guide reader handles hot spots, saved reloads, source-only learning and lifecycle cancellation',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('model-guide-test-',runtime));
 try{
  const outfile=dir+'/smoke.mjs';await build({entryPoints:[new URL('./model-guide-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning'});
  const result=await promisify(execFile)(process.execPath,[outfile],{cwd:new URL('../',import.meta.url),maxBuffer:2*1024*1024});console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('guide styles stay scoped, provide both palettes and compile for the existing Safari target',async()=>{
 const css=await readFile(new URL('../components/model-field-guide.css',import.meta.url),'utf8');
 const sheet=postcss.parse(css);sheet.walkRules(rule=>{if(rule.parent.type==='atrule'&&rule.parent.name==='keyframes')return;assert.ok(rule.selector.includes('.model-field-guide')||rule.selector.includes('.model-guide-dialog'),rule.selector);});
 assert.match(css,/prefers-reduced-motion/);assert.match(css,/focus-visible/);assert.match(css,/data-theme=dark/);
 assert.match(css,/model-guide-dialog>header\{flex:none/);assert.match(css,/life-editor-scroll-body\{[^}]*min-height:0[^}]*overflow-y:auto/);
 assert.match(css,/model-guide-dialog>\.life-editor-footer\{flex:none/);
 assert.match(css,/mfg-transport button\{[^}]*min-height:44px;min-width:44px/);
 await build({entryPoints:[new URL('../components/model-field-guide.tsx',import.meta.url).pathname],outfile:'guide-compile.mjs',bundle:true,platform:'browser',target:'safari17',format:'esm',packages:'external',jsx:'automatic',write:false,logLevel:'warning'});
 const luminance=hex=>{const c=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2];};
 for(const [ink,bg] of [['#65746c','#fffdf6'],['#656d82','#fffdf6'],['#796e63','#fffdf6'],['#b4c0b6','#252e2b'],['#c0c7dc','#292e3c'],['#d2c1b0','#302b27'],['#405347','#f2eee2'],['#405347','#d6dae2']]){const a=luminance(ink),b=luminance(bg);assert.ok((Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5,ink+' on '+bg);}
});
