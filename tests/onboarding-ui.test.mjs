import test from 'node:test';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import assert from 'node:assert/strict';
import postcss from 'postcss';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';

test('onboarding introduction provides accessible native scrolling and explicit app handoff',async()=>{
 const root=new URL('../',import.meta.url),runtime=new URL('../.sites-runtime/',import.meta.url);
 await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('onboarding-ui-test-',runtime));
 try{
  const outfile=dir+'/smoke.mjs';
  await build({entryPoints:[new URL('./onboarding-ui-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',alias:{'next/image':new URL('../node_modules/vinext/dist/shims/image.js',import.meta.url).pathname},jsx:'automatic',logLevel:'warning'});
  const result=await promisify(execFile)(process.execPath,[outfile],{cwd:root,maxBuffer:2*1024*1024});
  console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('onboarding prepares entrance keyframes before arrival and preserves motion preferences',async()=>{
 const stylesheet=postcss.parse(await readFile(new URL('../app/onboarding.css',import.meta.url),'utf8'));
 const rules=[];stylesheet.walkRules(rule=>rules.push(rule));
 const entrances=rules.filter(rule=>rule.selector.includes('.onboarding-slide')&&rule.nodes.some(node=>node.prop==='animation'&&node.value!=='none'));
 assert.ok(entrances.length>20,'Artwork and copy have prepared entrance sequences');
 for(const rule of entrances){
  assert.doesNotMatch(rule.selector,/is-active|is-presenting/,'Activating or returning to a page cannot attach a fresh entrance animation');
  assert.match(rule.nodes.find(node=>node.prop==='animation').value,/\bboth\b/,'The first keyframe applies before a delayed entrance can start');
 }
 const prepared=rules.find(rule=>rule.selector.includes('.onboarding-slide:not(.is-presenting) *::after'));
 assert.ok(prepared,'Incoming illustration, copy and pseudo-elements are prepared together');
 assert.ok(prepared.nodes.some(node=>node.prop==='animation-play-state'&&node.value==='paused'&&node.important),'An unseen page stays at its first keyframe rather than flashing its final appearance');
 for(const preference of ['app','system']){
  const reduced=rules.find(rule=>rule.selector.includes('.onboarding-screen *::after')&&(preference==='app'?rule.selector.includes('data-reduce-motion'):rule.parent.name==='media'&&rule.parent.params==='(prefers-reduced-motion: reduce)'));
  assert.ok(reduced?.nodes.some(node=>node.prop==='animation'&&node.value==='none'&&node.important),'Reduced motion shows final content without a paused hidden state: '+preference);
 }
});

test('work illustration refinement retains the original check and branch timeline',async()=>{
 const stylesheet=postcss.parse(await readFile(new URL('../app/onboarding.css',import.meta.url),'utf8'));
 const rules=[];stylesheet.walkRules(rule=>rules.push(rule));
 const value=(selector,property)=>rules.find(rule=>rule.selector===selector&&rule.parent.type==='root'&&rule.nodes.some(node=>node.prop===property))?.nodes.find(node=>node.prop===property)?.value;
 assert.equal(value('.onboarding-checklist-row[data-example-step="1"]','--ob-check-delay'),'550ms');
 assert.equal(value('.onboarding-checklist-row[data-example-step="2"]','--ob-check-delay'),'1150ms');
 assert.equal(value('.onboarding-slide .onboarding-example-check','animation'),'onboarding-check-fill 260ms var(--ob-check-delay, 550ms) ease both');
 assert.equal(value('.onboarding-slide .onboarding-example-check > svg :is(path, polyline)','animation'),'onboarding-tick-draw 320ms calc(var(--ob-check-delay, 550ms) + 100ms) ease both');
 assert.equal(value('.onboarding-slide-work .onboarding-map-links','animation-delay'),'1450ms');
 assert.equal(value('.onboarding-slide-work .onboarding-map-nodes > div','animation-delay'),'1650ms');
 assert.equal(value('.onboarding-slide-work .onboarding-map-nodes > div:nth-child(2)','animation-delay'),'1750ms');
 assert.equal(value('.onboarding-progress-fill','background'),'var(--ob-yellow)','Progress remains flat, without a gradient');
 assert.equal(value('.onboarding-progress-stages','gap'),'4px','The compact stage spacing is retained');
});

test('work illustration keeps readable type in normal, narrow and low-height variants',async()=>{
 const stylesheet=postcss.parse(await readFile(new URL('../app/onboarding.css',import.meta.url),'utf8'));
 const variants=[];
 stylesheet.walkRules(rule=>{
  if(rule.selector==='.onboarding-slide-work .onboarding-checklist-row'){
   const size=rule.nodes.find(node=>node.prop==='font-size');
   if(size)variants.push({size:size.value,query:rule.parent.type==='root'?'base':rule.parent.params});
  }
 });
 assert.deepEqual(variants,[
  {size:'12px',query:'base'},
  {size:'11px',query:'onboarding (width < 355px)'},
  {size:'11px',query:'onboarding (height < 720px)'},
 ]);
 const base=stylesheet.nodes.find(node=>node.type==='rule'&&node.selector==='.onboarding-slide-work .onboarding-work-showcase');
 assert.equal(base.nodes.find(node=>node.prop==='max-width').value,'344px');
 const small=stylesheet.nodes.find(node=>node.type==='atrule'&&node.params==='onboarding (width < 355px) and (height < 720px)');
 assert.ok(small,'Narrow and low-height artwork has a dedicated size, not a forced shrink of the whole screen');
 assert.ok(small.nodes.filter(node=>node.type==='rule').every(rule=>rule.selector.startsWith('.onboarding-slide-work ')),'Combined responsive rules cannot affect other scenes');
});
