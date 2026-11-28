import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import * as THREE from 'three';
import {createKitchenTechnique,createMiniKitchen,miniKitchenAction,miniKitchenGuide,advanceMiniKitchen} from '../lib/mini-kitchen-state.ts';
import {KITCHEN_TECHNIQUES,techniqueEvent,kitchenTechniqueStep,TECHNIQUE_TOOLS,KITCHEN_METHOD_CHECKS} from '../lib/mini-kitchen-techniques.ts';
import {kitchenTechniquePose,kitchenTechniquePoint} from '../lib/mini-kitchen-technique-scene.mjs';
import {createMiniKitchen3DModel} from '../lib/mini-kitchen-3d-model.mjs';
import {createMiniKitchenFigure} from '../lib/mini-kitchen-figure.mjs';
import {configureKitchenCamera,KITCHEN_3D_HOME} from '../lib/mini-kitchen-camera.mjs';
import {pickKitchenObject} from '../lib/mini-kitchen-3d.mjs';
import {KITCHEN_METHOD_OUTCOMES,KITCHEN_METHOD_COMPARISONS,kitchenMethodsForOutcome} from '../lib/mini-kitchen-method-discovery.ts';
import {build} from 'esbuild';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const settle=s=>advanceMiniKitchen(s,0,true),act=(s,e)=>settle(miniKitchenAction(s,e));
const before=(tech,kind)=>{let s=createKitchenTechnique(tech.id);for(const step of tech.steps){if(step.kind===kind)return s;s=act(s,techniqueEvent(step,tech));}throw Error('No step '+kind);};

test('all ten techniques complete ordered practice, switching off before removal and preserving account isolation',()=>{
 assert.equal(KITCHEN_TECHNIQUES.length,10);assert.equal(new Set(KITCHEN_TECHNIQUES.map(t=>t.id)).size,10);
 for(const t of KITCHEN_TECHNIQUES){let s=createKitchenTechnique(t.id);for(const step of t.steps){assert.equal(kitchenTechniqueStep(s),step);const previous=JSON.stringify(s),g=miniKitchenGuide(s);assert.equal(JSON.stringify(s),previous,'Guide is read-only');const expected=techniqueEvent(step,t);assert.ok(g.question?.some(q=>q.event===expected)||g.next?.event===expected,`${t.id}: actionable ${step.kind}`);s=miniKitchenAction(s,expected);if(s.motion){assert.equal(kitchenTechniqueStep(s),step);assert.equal(miniKitchenGuide(s).next,null);s=settle(s);}if(step.kind==='serve')assert.equal(s.technique.level,0,'Serving requires a completed switch-off');}
  assert.equal(s.done,true,t.id);assert.equal(s.power,0);assert.equal(s.technique.level,0);assert.ok(miniKitchenGuide(s).takeaway);assert.equal(s.recipe,null);for(const key of ['pantry','meals','account','storage','timerDeadline'])assert.equal(key in s,false);
 }assert.equal(createKitchenTechnique('invalid').technique,undefined);
});
test('wrong equipment, heat, observation and out-of-order controls do not consume supplies or advance steps',()=>{
 for(const tech of KITCHEN_TECHNIQUES){const initial=createKitchenTechnique(tech.id),wrongTool=TECHNIQUE_TOOLS.find(t=>t.id!==tech.tool).id,bad=miniKitchenAction(initial,'method:tool:'+wrongTool);assert.equal(bad.technique.step,0);assert.equal(bad.technique.tool,null);assert.equal(bad.motion,null);assert.ok(bad.feedback.length>15);
  const h=before(tech,'heat'),badHeat=miniKitchenAction(h,'method:heat:'+(kitchenTechniqueStep(h).level===1?3:1));assert.equal(badHeat.technique.step,h.technique.step);assert.equal(badHeat.technique.level,kitchenTechniqueStep(h).level===1?3:1);assert.equal(badHeat.technique.heatTrial,badHeat.technique.level);assert.deepEqual(badHeat.technique.used,h.technique.used);
  const food=before(tech,'food'),outOfOrder=miniKitchenAction(food,'method:serve');assert.deepEqual(outOfOrder.technique.used,food.technique.used);assert.equal(outOfOrder.motion,null);
  const check=before(tech,'check'),wrong=miniKitchenAction(check,'method:check:wrong');assert.equal(wrong.done,false);assert.equal(wrong.technique.step,check.technique.step);assert.equal(wrong.feedback,KITCHEN_METHOD_CHECKS[tech.id].why);
 }
});
test('stopping during cooking cancels only that heat animation and provides a recoverable step for stove and oven',()=>{
 for(const tech of KITCHEN_TECHNIQUES){let s=before(tech,'cook');s=miniKitchenAction(s,'method:cook');s=advanceMiniKitchen(s,.1);assert.equal(s.motion.kind,'technique');assert.ok(s.motion.progress>0);const index=s.technique.step;s=miniKitchenAction(s,'off');assert.equal(s.motion,null);assert.equal(s.technique.step,index);assert.equal(s.power,0);assert.equal(s.technique.level,0);assert.equal(s.hot,true);assert.equal(miniKitchenGuide(s).next.event,'method:resume');
  s=act(s,'method:resume');assert.equal(s.technique.step,index);assert.ok(s.technique.level>0);assert.equal(s.power,tech.tool==='oven'?0:s.technique.level);assert.equal(kitchenTechniqueStep(s).kind,'cook');s=act(s,'method:cook');assert.ok(s.technique.step>index);
 }
});
test('ingredient quantities are conserved throughout pours and serving, and repeated input cannot duplicate them',()=>{
 for(const tech of KITCHEN_TECHNIQUES.filter(t=>t.tool!=='oven')){let s=createKitchenTechnique(tech.id);for(const step of tech.steps){const moving=miniKitchenAction(s,techniqueEvent(step,tech));if(moving.motion){for(const progress of [0,.15,.35,.55,.8,1]){const frame={...moving,motion:{...moving.motion,progress}},p=kitchenTechniquePose(frame);const total=p.remaining+p.inTool+p.inHand+p.served;assert.ok(Math.abs(total-1)<1e-8,tech.id+': no food duplication at '+step.kind);for(const field of ['remaining','inTool','inHand','served','oil','water'])assert.ok(p[field]>=-1e-9&&p[field]<=1+1e-9);const duplicate=miniKitchenAction(frame,techniqueEvent(step,tech));assert.deepEqual(duplicate.technique.used,frame.technique.used);assert.equal(duplicate.motion.progress,progress);}}s=settle(moving);}
 }
});
test('wet heat, dry pans and oven baking use genuinely different physical equipment and heat sources',()=>{
 const model=createMiniKitchen3DModel();try{
  let s=before(KITCHEN_TECHNIQUES.find(t=>t.id==='steam'),'cook');model.setState(s);const parts=model.parts.technique;assert.equal(parts.basket.visible,true);const p=kitchenTechniquePose(s);assert.ok(p.centre[2]>p.tool[2]+13.1,'Food sits on the steamer, above its perforated floor');assert.ok(parts.scene.getObjectByName('technique-water-level').position.z<13.1,'Water remains under the steamer');
  s=before(KITCHEN_TECHNIQUES.find(t=>t.id==='toast'),'cook');model.setState(s);assert.equal(parts.basket.visible,false);assert.equal(parts.pot.visible,false);assert.equal(parts.pan.visible,true);assert.equal(parts.scene.getObjectByName('technique-water-level').visible,false);assert.equal(parts.scene.getObjectByName('technique-oil-film').visible,false);assert.equal(parts.scene.getObjectByName('technique-steam').visible,false);
  s=before(KITCHEN_TECHNIQUES.find(t=>t.id==='roast'),'cook');model.setState(s);assert.equal(s.power,0,'Oven does not turn the induction hob on');assert.equal(model.targets.get('display').children.filter(c=>c.name==='display-segment'&&c.visible).length,0,'Oven heat does not light the induction residual-heat display');const fallback=parseHTML('<svg>'+createMiniKitchenFigure().render(s)+'</svg>').document;assert.equal(fallback.querySelector('[data-kitchen-part="display"]'),null,'The oven practice has a clear worktop instead of a second heat source');assert.equal(parts.oven.visible,true);assert.equal(parts.scene.getObjectByName('kitchen-technique-equipment').visible,true);assert.equal(model.parts.pot.visible,false);assert.equal(parts.tray.visible,true);const turn=miniKitchenAction(before(KITCHEN_TECHNIQUES.find(t=>t.id==='roast'),'turn'),'method:turn'),pose=kitchenTechniquePose({...turn,motion:{...turn.motion,progress:.5}});assert.ok(pose.ovenDoor>1.4);assert.ok(pose.tray[0]>50,'The oven tray is pulled through its front opening before turning');
  model.setState(createMiniKitchen());assert.equal(parts.scene.visible,false);assert.equal(model.parts.pot.visible,true,'Free exploration is restored without method equipment');
 }finally{model.dispose();}
});
test('native and fallback diagrams track the same method parts and keep scoped clipping through every operation',()=>{
 const figure=createMiniKitchenFigure(),model=createMiniKitchen3DModel();try{for(const tech of KITCHEN_TECHNIQUES){let s=createKitchenTechnique(tech.id);for(const step of tech.steps){const next=miniKitchenAction(s,techniqueEvent(step,tech));for(const progress of [0,.5,1]){const frame={...next,motion:next.motion?{...next.motion,progress}:null};model.setState(frame);const markup=figure.render(frame,'technique-'+tech.id);assert.doesNotMatch(markup,/NaN|undefined|Infinity|<script/);const {document}=parseHTML('<svg>'+markup+'</svg>');for(const [,id]of markup.matchAll(/url\(#([^)]*)\)/g))assert.ok(document.getElementById(id),'Local clip '+id);for(const target of ['method-tool','method-food','method-lid','method-spatula','method-plate','method-heat']){const actual=model.targetPoint(target).toArray();assert.deepEqual(actual,kitchenTechniquePoint(frame,target));const anchor=figure.guideAnchor(frame,target);assert.ok(Number.isFinite(anchor.x)&&Number.isFinite(anchor.y));}}
    s=settle(next);
  }} }finally{model.dispose();}
});
test('camera scale is stable for a full orbit and technique resources stay bounded after warm-up',()=>{
 const model=createMiniKitchen3DModel(),camera=new THREE.OrthographicCamera();try{
  for(const tech of KITCHEN_TECHNIQUES)model.setState(before(tech,'cook'));
  const counts=Object.values(model.resources).map(r=>r.length);
  for(const tech of KITCHEN_TECHNIQUES){const frame=before(tech,'cook');model.setState(frame);const spans=[];for(let i=0;i<12;i++)spans.push(configureKitchenCamera(camera,{...KITCHEN_3D_HOME,yaw:i*Math.PI/6},340,320,frame));assert.ok(spans.every(v=>Math.abs(v-spans[0])<1e-8));assert.deepEqual(Object.values(model.resources).map(r=>r.length),counts);}
 }finally{model.dispose();}
});

test('pausing any live transfer freezes its exact pose and portions, including reduced motion; continue preserves progress',()=>{
 for(const tech of KITCHEN_TECHNIQUES){let state=createKitchenTechnique(tech.id);for(const step of tech.steps){const moving=miniKitchenAction(state,techniqueEvent(step,tech));if(moving.motion){const halfway={...moving,motion:{...moving.motion,progress:.47}},paused=miniKitchenAction(halfway,'method:pause'),snapshot=kitchenTechniquePose(paused);assert.equal(paused.technique.paused,true);for(const reduced of [false,true]){const frozen=advanceMiniKitchen(paused,10,reduced);assert.equal(frozen.motion.progress,.47);assert.deepEqual(frozen.technique.used,paused.technique.used);assert.equal(JSON.stringify(kitchenTechniquePose(frozen)),JSON.stringify(snapshot));}
   assert.equal(miniKitchenGuide(paused).next,null);assert.equal(miniKitchenGuide(paused).question,null);const blocked=miniKitchenAction(paused,techniqueEvent(step,tech));assert.equal(blocked.motion.progress,.47);const continued=miniKitchenAction(paused,'method:continue');assert.equal(continued.motion.progress,.47);assert.equal(continued.technique.paused,false);assert.ok(advanceMiniKitchen(continued,.1).motion.progress>.47);
  }state=settle(moving);}
 }
});
test('stop remains available while paused, and continuing cannot silently restart a stopped heat source',()=>{
 for(const tech of KITCHEN_TECHNIQUES){let state=miniKitchenAction(before(tech,'cook'),'method:cook');state=advanceMiniKitchen(state,.1);state=miniKitchenAction(state,'method:pause');state=miniKitchenAction(state,'off');assert.equal(state.technique.paused,true);assert.equal(state.motion,null);assert.equal(state.technique.level,0);assert.equal(state.power,0);state=miniKitchenAction(state,'method:continue');assert.equal(state.technique.level,0);assert.equal(miniKitchenGuide(state).next.event,'method:resume');state=miniKitchenAction(state,'method:resume');assert.ok(state.technique.level>0);}
});
test('heat experiments change real sample controls and boiling intensity without consuming or advancing the lesson',()=>{
 const model=createMiniKitchen3DModel();try{
  const tech=KITCHEN_TECHNIQUES.find(t=>t.id==='boil'),state=before(tech,'heat'),counts=[];
  for(const level of [1,2]){const trial=miniKitchenAction(state,'method:heat:'+level);model.setState(trial);assert.equal(trial.technique.step,state.technique.step);assert.equal(trial.power,level);assert.equal(trial.motion,null);assert.deepEqual(trial.technique.used,state.technique.used);const bubbles=model.parts.technique.scene.getObjectByName('technique-liquid-bubbles');counts.push(bubbles.children.filter(c=>c.visible).length);assert.equal(bubbles.visible,true);}
  assert.ok(counts[0]<counts[1]);let trial=miniKitchenAction(state,'method:heat:1');trial=miniKitchenAction(trial,'method:heat:3');assert.equal(trial.technique.heatTrial,undefined);assert.equal(trial.motion.kind,'technique');assert.equal(settle(trial).technique.step,state.technique.step+1);
  for(const bad of ['NaN','Infinity','0','4']){const invalid=miniKitchenAction(state,'method:heat:'+bad);assert.equal(invalid.power,0);assert.equal(invalid.motion,null);}
  const oven=before(KITCHEN_TECHNIQUES.find(t=>t.id==='roast'),'heat');for(const level of [1,3]){const next=miniKitchenAction(oven,'method:heat:'+level);model.setState(next);assert.equal(next.power,0);assert.equal(next.technique.level,level);assert.equal(model.targets.get('hob').visible,false);}
 }finally{model.dispose();}
});
test('outcome filters cover every technique and comparison actions point to distinct, existing lessons',()=>{
 const ids=KITCHEN_TECHNIQUES.map(t=>t.id);assert.deepEqual(kitchenMethodsForOutcome('all').map(t=>t.id),ids);assert.deepEqual(kitchenMethodsForOutcome('unknown').map(t=>t.id),ids);
 const grouped=KITCHEN_METHOD_OUTCOMES.slice(1).flatMap(g=>kitchenMethodsForOutcome(g.id).map(t=>t.id));assert.deepEqual([...grouped].sort(),[...ids].sort());
 assert.equal(KITCHEN_METHOD_COMPARISONS.length,4);for(const pair of KITCHEN_METHOD_COMPARISONS){assert.notEqual(pair.sides[0].method,pair.sides[1].method);for(const side of pair.sides){assert.ok(ids.includes(side.method));assert.ok(side.liquid&&side.motion&&side.result);}}
});
test('the oven opens before tray crossing, turns only outside, and the tray rests on a supported board',()=>{
 const tech=KITCHEN_TECHNIQUES.find(t=>t.id==='roast'),model=createMiniKitchen3DModel();try{
  for(const kind of ['food','turn','serve']){const state=miniKitchenAction(before(tech,kind),'method:'+kind);for(let i=0;i<=100;i++){const frame={...state,motion:{...state.motion,progress:i/100}},pose=kitchenTechniquePose(frame);model.setState(frame);const part=model.parts.technique,trayBox=new THREE.Box3().setFromObject(part.tray),doorBox=new THREE.Box3().setFromObject(part.ovenDoor);
    const crossing=trayBox.min.x<45.5&&trayBox.max.x>43.5&&trayBox.max.y>75&&trayBox.min.y<113;
    if(crossing){assert.ok(pose.ovenDoor>1.5,kind+' door fully open before crossing');assert.ok(trayBox.min.z>doorBox.max.z+.3,kind+' tray clears the opened door');}
    if(pose.ovenTurn>.01)assert.ok(trayBox.min.x>45.5,'Turning stays outside the oven');
    const markup=createMiniKitchenFigure().render(frame,'one-oven-tray');assert.equal((markup.match(/data-method-oven-tray=/g)||[]).length,1,'A single tray carries the full baked portion');
  }}
  model.setState(createKitchenTechnique('roast'));const board=model.parts.technique.scene.getObjectByName('oven-hot-tray-rest'),counter=model.root.getObjectByName('stone-counter'),b=new THREE.Box3().setFromObject(board),c=new THREE.Box3().setFromObject(counter),tray=new THREE.Box3().setFromObject(model.parts.technique.tray);assert.ok(Math.abs(b.min.z-c.max.z)<1e-4,'Board stands on the counter');assert.ok(Math.abs(tray.min.z-b.max.z)<1e-4,'Tray is supported by the board');assert.ok(b.min.x>=c.min.x&&b.max.x<=c.max.x&&b.min.y>=c.min.y&&b.max.y<=c.max.y,'The board fits on the clear worktop');
  model.setState(createMiniKitchen());assert.equal(model.targets.get('hob').visible,true,'Leaving oven practice restores the normal hob');
 }finally{model.dispose();}
});
test('actual ray hits on the current supply and heat control invoke the same events as guided buttons',()=>{
 const model=createMiniKitchen3DModel(),camera=new THREE.OrthographicCamera();try{
  for(const [id,kind,target,expected]of [['boil','water','method-jug','method:water'],['sear','oil','method-oil','method:oil'],['fry','food','method-food','method:food']]){const state=before(KITCHEN_TECHNIQUES.find(t=>t.id===id),kind);model.setState(state);configureKitchenCamera(camera,KITCHEN_3D_HOME,340,320,state);const point=model.targetPoint(target).project(camera);assert.equal(pickKitchenObject(model,camera,point.x,point.y),expected,id+' picks its real source');}
  let state=miniKitchenAction(before(KITCHEN_TECHNIQUES.find(t=>t.id==='roast'),'cook'),'method:cook');state=miniKitchenAction(state,'method:pause');model.setState(state);configureKitchenCamera(camera,{...KITCHEN_3D_HOME,yaw:0,pitch:.3},340,320,state);const point=model.targetPoint('method-heat').project(camera);assert.equal(pickKitchenObject(model,camera,point.x,point.y),'off','The oven control can stop while practice is paused');
 }finally{model.dispose();}
});

test('React discovery, comparison, paused camera control, heat experiments and narrated replay work in native and SVG modes',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('kitchen-methods-',runtime));
 try{for(const native of [false,true]){const file=dir+'/'+(native?'native':'fallback')+'.mjs';await build({entryPoints:[new URL('./mini-kitchen-method-ui-smoke.tsx',import.meta.url).pathname],outfile:file,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',define:{'globalThis.__KITCHEN_NATIVE__':JSON.stringify(native)},plugins:native?[{name:'method-gpu-boundary',setup(b){b.onResolve({filter:/mini-kitchen-3d\.mjs$/},args=>args.importer.endsWith('mini-kitchen-ui-fixture.mjs')?undefined:({path:new URL('./mini-kitchen-ui-fixture.mjs',import.meta.url).pathname}));}}]:[],logLevel:'warning'});const result=await promisify(execFile)(process.execPath,[file],{cwd:new URL('../',import.meta.url),timeout:90000,maxBuffer:2*1024*1024});console.log(result.stdout.trim());}}
 finally{await rm(dir,{recursive:true,force:true});}
});
