import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import postcss from 'postcss';
import {CLOTHING_SLOTS,CLOTHING_LOOKS,CLOTHING_PIECES,CLOTHING_CARE,CLOTHING_GUIDES} from '../content/clothing-catalog.ts';
import {CLOTHING_DRAWER_GEOMETRY as geometry,clothingDrawerEntries,clothingDrawerActive,stepClothingDrawer,clothingCareStep,clothingCareGuideId} from '../lib/clothing-atelier.mjs';

test('drawers use the worn selection and explicit status, including a dress, optional empty slots and removed garments',()=>{
 const selection={...CLOTHING_LOOKS[5].selection,bottom:'trouser-charcoal'},wardrobe={'trouser-charcoal':'laundry','dress-blue':'ready','layer-none':'laundry'},locked=['bottom','layer'];
 const before=structuredClone({selection,wardrobe,locked});
 const entries=clothingDrawerEntries(CLOTHING_SLOTS,selection,CLOTHING_PIECES,wardrobe,locked);
 assert.equal(entries.length,5);assert.equal(entries.find(entry=>entry.slot==='top').status,'ready');
 assert.equal(entries.find(entry=>entry.slot==='bottom').status,'combined');assert.equal(entries.find(entry=>entry.slot==='bottom').locked,false);
 assert.equal(entries.find(entry=>entry.slot==='layer').status,'empty');assert.equal(entries.find(entry=>entry.slot==='layer').locked,true);
 assert.equal(entries.filter(entry=>entry.status==='laundry').length,0,'Hidden separates and optional absence are never garments to wash');
 assert.equal(clothingDrawerActive(entries,'bottom'),'top');assert.equal(clothingDrawerActive(entries,'missing'),'top');assert.equal(clothingDrawerActive([],'top'),'');
 const removed=clothingDrawerEntries(CLOTHING_SLOTS,{...selection,top:'own-deleted'},CLOTHING_PIECES,{'own-deleted':'laundry'},['top']);
 assert.equal(removed[0].piece,null);assert.equal(removed[0].status,'missing');assert.equal(removed[0].locked,false);
 const wrongSlot=[{...CLOTHING_PIECES[0],id:selection.shoes}];assert.equal(clothingDrawerEntries(CLOTHING_SLOTS,selection,wrongSlot,{},[]).find(entry=>entry.slot==='shoes').piece,null);
 assert.deepEqual({selection,wardrobe,locked},before);
});

test('metal drawers remain on their rails and settle after rapid reversals, long frames and corrupt numeric input',()=>{
 let state={position:0,velocity:0};
 for(let frame=0;frame<80;frame++){
  const target=frame%9<4?geometry.travel:0,next=stepClothingDrawer(state,target,frame%11===0?4:1/60);
  assert.ok(next.position>=0&&next.position<=geometry.travel);assert.ok(Number.isFinite(next.velocity));state=next;
 }
 for(const target of [0,geometry.travel]){for(let i=0;i<200;i++)state=stepClothingDrawer(state,target,1/60);assert.equal(state.position,target);assert.equal(state.velocity,0);assert.equal(state.settled,true);}
 for(const value of [NaN,Infinity,-Infinity,-1e30,1e30]){
  const before={position:value,velocity:value},next=stepClothingDrawer(before,value,value);assert.ok(Number.isFinite(next.position));assert.ok(Number.isFinite(next.velocity));assert.ok(next.position>=0&&next.position<=geometry.travel);assert.deepEqual(before,{position:value,velocity:value});
 }
 assert.ok(geometry.travel<geometry.depth,'The open drawer retains material inside the cabinet');assert.ok(geometry.pitch>geometry.height,'Adjacent drawers cannot intersect while both are moving');
});

test('care reading clamps at the real first and last steps and resolves guides without changing care data',()=>{
 const before=structuredClone(CLOTHING_CARE);
 for(const group of CLOTHING_CARE){
  assert.equal(clothingCareStep(CLOTHING_CARE,group.id,0,-1).index,0);
  const last=clothingCareStep(CLOTHING_CARE,group.id,group.steps.length-1,1);assert.equal(last.index,group.steps.length-1);assert.equal(last.next,false);assert.equal(last.text,group.steps.at(-1));
  for(const index of [NaN,Infinity,-99,999]){const current=clothingCareStep(CLOTHING_CARE,group.id,index);assert.ok(group.steps.includes(current.text));}
  assert.ok(CLOTHING_GUIDES.some(guide=>guide.id===clothingCareGuideId(group.id)));
 }
 assert.equal(clothingCareStep(CLOTHING_CARE,'removed').entry.id,CLOTHING_CARE[0].id);assert.equal(clothingCareStep([],''),null);
 const empty=clothingCareStep([{id:'blank',steps:[]}],'blank',99);assert.equal(empty.count,0);assert.equal(empty.previous,false);assert.equal(empty.next,false);assert.equal(empty.text,'');
 assert.deepEqual(CLOTHING_CARE,before);
});

test('paper binding keeps its hole pivot fixed and the animated leaf clears the paper stack',async()=>{
 const css=postcss.parse(await readFile(new URL('../app/clothing-os.css',import.meta.url),'utf8')),rules=[];css.walkRules(rule=>rules.push(rule));
 const value=(selector,key)=>rules.find(rule=>rule.selector===selector)?.nodes.find(node=>node.type==='decl'&&node.prop===key)?.value;
 assert.equal(value('.clothing-care-book-leaf','transform-origin'),'50% 12px 0');
 const frames=[];css.walkAtRules('keyframes',rule=>{if(rule.params==='clothing-care-page-turn')rule.walkDecls('transform',decl=>frames.push(decl.value));});assert.equal(frames.length,3);
 const extremes=frames.map(frame=>Number.parseFloat(frame.match(/rotateX\(([^)]+)\)/)[1]));
 for(let angle=Math.min(...extremes);angle<=Math.max(...extremes);angle+=.25){
  const radians=angle*Math.PI/180;
  for(const y of [0,12,210])for(const thickness of [-1,1]){
   const z=8+(y-12)*Math.sin(radians)+thickness*Math.cos(radians);assert.ok(z>1,'The page cannot cut through the upper sheet');
  }
 }
 assert.equal(value('.clothing-drawer-unit','transform'),'translateZ(calc(var(--drawer-front-z) + var(--drawer-travel)))');
 assert.equal(value('.clothing-drawer-handle','touch-action'),'pan-y');assert.equal(value('.clothing-drawer-handle','min-height'),'44px');
 const component=await readFile(new URL('../components/clothing-atelier.tsx',import.meta.url),'utf8');assert.doesNotMatch(component,/setInterval|setTimeout|localStorage|sessionStorage|fetch\(/);assert.match(component,/now-started\.current>=450/);assert.match(component,/media\.removeEventListener\('change',sync\)/);
 const workspace=await readFile(new URL('../components/clothing-workspace.tsx',import.meta.url),'utf8');assert.match(workspace,/ClothingDrawerRack key=\{owner\}/);assert.match(workspace,/onCare=\{careDeparturePiece\}/);assert.match(workspace,/ClothingCareBook key=\{owner\}/);
});

test('drawer and care-book controls render both themes and dispatch exact piece and guide IDs',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('clothing-atelier-test-',runtime));
 try{
  const outfile=dir+'/smoke.mjs';await build({entryPoints:[new URL('./clothing-atelier-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',alias:{'next/image':new URL('../node_modules/vinext/dist/shims/image.js',import.meta.url).pathname},jsx:'automatic',logLevel:'warning'});
  const result=await promisify(execFile)(process.execPath,[outfile],{cwd:new URL('../',import.meta.url),maxBuffer:1024*1024});console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});
