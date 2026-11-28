import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import postcss from 'postcss';
import {parseHTML} from 'linkedom';
import {createMiniFridge,miniFridgeAction,advanceMiniFridge,fridgeBusy,fridgeStep,FRIDGE_LESSONS} from '../lib/mini-fridge-state.ts';
import {createMiniFridgeFigure,miniFridgeFlightPoint,miniFridgeLidPose,miniFridgeSlot,MINI_FRIDGE_COLOURS} from '../lib/mini-fridge-figure.mjs';
const opened=s=>advanceMiniFridge(miniFridgeAction(s,'door'),0,true);
const finish=s=>{for(let i=0;i<50&&fridgeBusy(s);i++)s=advanceMiniFridge(s,.05);return s;};

test('a visible loose lid closes its own box before the guided step advances',()=>{
 let s=opened(createMiniFridge('store'));s=miniFridgeAction(s,'select:fish');const figure=createMiniFridgeFigure();
 assert.ok(figure.render(s,'lid-source').includes('data-fridge-act="lid:fish"'),'An uncovered specimen has a real lid waiting on the prep table');
 s=miniFridgeAction(s,'cover');assert.equal(s.items.find(i=>i.id==='fish').covered,false,'The box cannot be sealed before the lid arrives');assert.equal(fridgeStep(s).event,'cover:fish');assert.ok(s.lid);assert.equal(s.lid.progress,0);
 const blocked=miniFridgeAction(s,'door');assert.equal(blocked.target,1);assert.equal(blocked.lid,s.lid);
 const origin=miniFridgeLidPose(s.items,{id:'fish',progress:0}),destination=miniFridgeLidPose(s.items,{id:'fish',progress:1}),slot=miniFridgeSlot(s.items,'fish','counter');assert.ok(origin.angle>1.4);assert.equal(destination.angle,0);assert.deepEqual(destination.at,[slot[0],slot[1],slot[2]+6]);
 for(const progress of [0,.25,.5,.75,1]){const pose=miniFridgeLidPose(s.items,{id:'fish',progress});assert.ok(pose.at.every(Number.isFinite));const {document}=parseHTML('<svg>'+figure.render({...s,lid:{...s.lid,progress}},'lid-moving')+'</svg>');assert.equal(document.querySelectorAll('[data-fridge-lid="fish"]').length,1,'The loose, moving and fitted cover must be one object');}
 s=finish(s);assert.equal(s.lid,null);assert.equal(s.items.find(i=>i.id==='fish').covered,true);assert.equal(fridgeStep(s).event,'place:fish:raw');assert.ok(!figure.render(s,'lid-done').includes('data-fridge-act="lid:fish"'));
 let free=opened(createMiniFridge());free=miniFridgeAction(free,'select:rice-b');free=miniFridgeAction(free,'lid:fish');assert.equal(free.selected,'fish','A direct lid tap acts on its own box, regardless of the previous selection');free=finish(free);assert.equal(free.items.find(i=>i.id==='fish').covered,true);assert.equal(free.items.find(i=>i.id==='rice-b').place,'counter');
});

test('all five practices follow completed native actions and reject early or incorrect storage without changing specimens',()=>{
 for(const lesson of FRIDGE_LESSONS){let s=createMiniFridge(lesson.id);assert.equal(s.door,0);for(const step of lesson.steps){assert.equal(fridgeStep(s).event,step.event);const items=JSON.stringify(s.items),bad=miniFridgeAction(s,'place:upper');assert.equal(bad.step,s.step);assert.equal(JSON.stringify(bad.items),items);const event=step.event,action=event.startsWith('freezer:')?'freezer':event.startsWith('door:')?'door':event.startsWith('place:')?'place:'+event.split(':')[2]:event.startsWith('cover:')?'cover':event.startsWith('take:')?'take':event;s=miniFridgeAction(s,action);if(s.flight){assert.equal(fridgeStep(s).event,event,'A transfer is learned when the object arrives');assert.equal(JSON.stringify(s.items),items);}s=finish(s);}assert.ok(s.done,lesson.id);assert.equal(new Set(s.items.map(i=>i.id)).size,s.items.length);}
 let s=opened(createMiniFridge());const before=JSON.stringify(s.items);s=miniFridgeAction(s,'place:raw');assert.match(s.feedback,/Đậy kín/);assert.equal(JSON.stringify(s.items),before);s=finish(miniFridgeAction(s,'cover'));s=miniFridgeAction(s,'place:upper');assert.match(s.feedback,/riêng/);assert.equal(s.flight,null);s=finish(miniFridgeAction(s,'place:raw'));assert.equal(s.items.find(i=>i.id==='fish').place,'raw');s=finish(miniFridgeAction(s,'take'));assert.equal(s.items.find(i=>i.id==='fish').place,'counter');assert.equal(s.items.length,4);
});

test('door reverses coherently, transfers cannot close the door, and turning the setting does not fake a temperature change',()=>{
 let s=miniFridgeAction(createMiniFridge(),'door');s=advanceMiniFridge(s,.1);assert.ok(s.door>0&&s.door<1);const partial=s.door;s=miniFridgeAction(s,'door');assert.equal(s.door,partial);s=finish(s);assert.equal(s.door,0);
 s=opened(s);s=finish(miniFridgeAction(s,'cover'));s=miniFridgeAction(s,'place:raw');const locked=miniFridgeAction(s,'door');assert.equal(locked.target,1);assert.equal(locked.flight,s.flight);s=finish(s);const temperature=s.temperature;for(let i=0;i<9;i++)s=miniFridgeAction(s,'dial');assert.equal(s.temperature,temperature);assert.ok(s.dial>=1&&s.dial<=5);s=miniFridgeAction(s,'thermometer');assert.equal(s.readTemperature,true);
});

test('every transfer has one source and destination, clears the front and reverses the same physical route',()=>{
 const s=opened(createMiniFridge());for(const item of s.items){const to=({fish:'raw',rice:'upper',greens:'produce'})[item.kind],flight={id:item.id,from:'counter',to,progress:0};assert.deepEqual(miniFridgeFlightPoint(s.items,flight),miniFridgeSlot(s.items,item.id,'counter'));assert.deepEqual(miniFridgeFlightPoint(s.items,{...flight,progress:1}),miniFridgeSlot(s.items,item.id,to));for(const p of [.1,.25,.5,.75,.9]){const a=miniFridgeFlightPoint(s.items,{...flight,progress:p}),b=miniFridgeFlightPoint(s.items,{id:item.id,from:to,to:'counter',progress:1-p});a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<1e-10));assert.ok(a.every(Number.isFinite));}const crossing=miniFridgeFlightPoint(s.items,{...flight,progress:.5});assert.equal(crossing[0],64,'Cross the front before entering an organiser');}
});

test('native SVG keeps a fixed frame, scoped references, one specimen each and attached door geometry across all states',()=>{
 const figure=createMiniFridgeFigure();for(const colour of MINI_FRIDGE_COLOURS)for(const door of [0,.25,.5,.75,1]){
  const s={...createMiniFridge(),door,target:1,readTemperature:true},before=JSON.stringify(s),markup=figure.render(s,'first',colour.id),{document}=parseHTML('<svg>'+markup+'</svg>');assert.doesNotMatch(markup,/NaN|undefined|Infinity|<script/);assert.equal(JSON.stringify(s),before);assert.equal(document.querySelectorAll('[data-fridge-act="door"]').length,1);assert.equal(document.querySelectorAll('[data-fridge-act^="select:"]').length,s.items.length);assert.ok(document.querySelector('[data-fridge-act="thermometer"]'));assert.match(markup,/url\(#first-inside\)/);assert.ok(!figure.render(s,'second').includes('first-inside'));for(const ref of markup.matchAll(/url\(#([^)]*)\)/g))assert.ok(document.getElementById(ref[1]));
 }
 let s=opened(createMiniFridge());s=miniFridgeAction(finish(miniFridgeAction(s,'cover')),'place:raw');for(const progress of [0,.25,.5,.75,1]){const markup=figure.render({...s,flight:{...s.flight,progress}},'moving');assert.equal((markup.match(/data-fridge-act="select:fish"/g)||[]).length,1,'The moving specimen cannot remain on its previous shelf');}
 assert.equal(figure.viewBox,createMiniFridgeFigure().viewBox);
});

test('the real React card teaches through model taps, pauses safely, restores free exploration and never saves food data',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('mini-fridge-',runtime));try{const file=dir+'/smoke.mjs';await build({entryPoints:[new URL('./mini-fridge-smoke.tsx',import.meta.url).pathname],outfile:file,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning'});const result=await promisify(execFile)(process.execPath,[file],{cwd:new URL('../',import.meta.url),timeout:90000,maxBuffer:2*1024*1024});console.log(result.stdout.trim());}finally{await rm(dir,{recursive:true,force:true});}
});

test('the new card stays scoped, accessible in both themes and compatible with the existing Safari target',async()=>{
 const css=await readFile(new URL('../components/mini-fridge-model.css',import.meta.url),'utf8'),component=await readFile(new URL('../components/mini-fridge-model.tsx',import.meta.url),'utf8');postcss.parse(css).walkRules(rule=>assert.ok(rule.selector.includes('.mini-fridge-model')));assert.match(css,/data-theme=dark/);assert.match(css,/focus-visible/);assert.match(css,/minmax\(0,1fr\)/);assert.match(css,/min-height:44px/);assert.doesNotMatch(component,/useLife|localStorage|sessionStorage|fetch\(|setInterval|setTimeout/);assert.match(component,/aria-atomic="true"/);await build({entryPoints:[new URL('../components/mini-fridge-model.tsx',import.meta.url).pathname],outfile:'fridge-compile.mjs',bundle:true,platform:'browser',target:'safari17',format:'esm',packages:'external',jsx:'automatic',write:false,logLevel:'warning'});
});
