import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import postcss from 'postcss';

test('fourteen guided practices follow native model actions, reject incorrect steps, preserve real records and clean up speech',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('model-practice-test-',runtime));
 try{
  const file=dir+'/smoke.mjs';await build({entryPoints:[new URL('./model-practice-smoke.tsx',import.meta.url).pathname],outfile:file,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning',plugins:[{name:'gpu-boundaries-only',setup(b){
   b.onResolve({filter:/wardrobe-3d\.mjs$/},args=>args.importer.endsWith('clothing-wardrobe-model.tsx')?{path:new URL('./wardrobe-ui-fixture.mjs',import.meta.url).pathname}:undefined);
   b.onResolve({filter:/packing-3d-renderer\.mjs$/},args=>args.importer.endsWith('packing-3d-viewport.tsx')?{path:new URL('./packing-3d-ui-fixture.mjs',import.meta.url).pathname}:undefined);
  }}]});
  const result=await promisify(execFile)(process.execPath,[file],{cwd:new URL('../',import.meta.url),timeout:90000,maxBuffer:2*1024*1024});console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('speech bubble styles stay inside the model and preserve narrow-screen, theme and keyboard controls',async()=>{
 const css=await readFile(new URL('../components/model-practice.css',import.meta.url),'utf8');postcss.parse(css).walkRules(rule=>{assert.ok(['.model-practice','.la-machine-model','.wardrobe-figure','.packing-colorfigure','.mp-sample-label'].some(s=>rule.selector.includes(s)),rule.selector);});
 assert.match(css,/data-theme=dark/);assert.match(css,/focus-visible/);assert.match(css,/min-height:44px/);
 const component=await readFile(new URL('../components/model-practice.tsx',import.meta.url),'utf8');assert.doesNotMatch(component,/setInterval|setTimeout|fetch\(|localStorage|sessionStorage/);assert.match(component,/visibilitychange/);assert.match(component,/IntersectionObserver/);
 await build({entryPoints:[new URL('../components/model-practice.tsx',import.meta.url).pathname],outfile:'practice-compile.mjs',bundle:true,platform:'browser',target:'safari17',format:'esm',packages:'external',jsx:'automatic',write:false,logLevel:'warning'});
});
