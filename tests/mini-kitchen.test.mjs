import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import postcss from 'postcss';
import {parseHTML} from 'linkedom';
import * as THREE from 'three';
import {createMiniKitchen,miniKitchenAction,advanceMiniKitchen,miniKitchenGuide,kitchenStep,KITCHEN_LESSONS,KITCHEN_QUESTIONS} from '../lib/mini-kitchen-state.ts';
import {miniKitchenPose,KITCHEN_POINTS,KITCHEN_COLOURS} from '../lib/mini-kitchen-scene.mjs';
import {createMiniKitchen3DModel} from '../lib/mini-kitchen-3d-model.mjs';
import {KITCHEN_3D_HOME,configureKitchenCamera,normalizeKitchenCamera} from '../lib/mini-kitchen-camera.mjs';
import {createMiniKitchenFigure,kitchenFallbackAnchor} from '../lib/mini-kitchen-figure.mjs';
import {pickKitchenObject,projectKitchenGuide} from '../lib/mini-kitchen-3d.mjs';
import {createColorfiguresIsometric} from '../lib/colorfigures-isometric.mjs';
const settle=s=>advanceMiniKitchen(s,0,true),act=(s,e)=>settle(miniKitchenAction(s,e));
function runCourse(id){let s=createMiniKitchen(id);for(const step of KITCHEN_LESSONS.find(l=>l.id===id).steps){assert.equal(kitchenStep(s).event,step.event);const before=JSON.stringify(s),g=miniKitchenGuide(s);assert.equal(JSON.stringify(s),before);if(g.question){assert.equal(g.next,null);const wrong=g.question.find(o=>o.event!==step.event),r=miniKitchenAction(s,wrong.event);assert.equal(r.step,s.step);assert.equal(r.power,s.power);s=miniKitchenAction(s,step.event);}else{assert.ok(g.next,step.event);s=miniKitchenAction(s,g.next.event);if(s.motion){assert.equal(kitchenStep(s).event,step.event);assert.equal(miniKitchenGuide(s).next,null);s=settle(s);}}}assert.ok(s.done,id);assert.ok(miniKitchenGuide(s).takeaway);return s;}

test('six courses require real model operations and leave real pantry/meal records outside their state',()=>{
 assert.equal(KITCHEN_LESSONS.length,6);for(const l of KITCHEN_LESSONS){const s=runCourse(l.id);assert.equal(s.power,0);assert.ok(!s.motion);assert.equal('pantry' in s,false);assert.equal('meals' in s,false);}const cooked=runCourse('cook');assert.equal(cooked.veg,'plate');assert.equal(cooked.hot,true,'Turning off is distinct from cooling');const clean=runCourse('clean');assert.equal(clean.pot,'trivet');assert.equal(clean.hot,false);assert.equal(clean.clean,true);const pan=runCourse('cookware');assert.equal(pan.pot,'hob');assert.equal(pan.hot,false);assert.equal(pan.water,true);assert.equal(runCourse('reheat').veg,'plate');
});
test('level changes keep heat progress, early adjustments are credited and early off has a recovery path',()=>{
 let free=createMiniKitchen();for(const event of ['pot-on','handle','water','greens'])free=act(free,event);free=miniKitchenAction(free,'heat');free=advanceMiniKitchen(free,.1);const progress=free.motion.progress;
 free=miniKitchenAction(free,'lower');assert.equal(free.power,1);assert.equal(free.motion.progress,progress);assert.equal(free.cooked,false);assert.match(miniKitchenAction(free,'check').feedback,/Đợi thao tác/);free=miniKitchenAction(free,'raise');assert.equal(free.power,2);assert.equal(free.motion.progress,progress);free=act(free,'off');assert.equal(free.motion,null);assert.equal(free.hot,true);assert.equal(miniKitchenAction(free,'lower').power,0);
 let early=createMiniKitchen('simmer');early=act(early,'lower');assert.equal(kitchenStep(early).event,'check');early=act(early,'check');assert.match(early.feedback,/mức/);early=act(early,'answer:simmer');assert.equal(kitchenStep(early).event,'stir');early=act(early,'stir');early=act(early,'off');assert.ok(early.done);
 let resume=createMiniKitchen('simmer');for(const event of ['off','check','answer:simmer'])resume=act(resume,event);assert.equal(kitchenStep(resume).event,'lower');assert.equal(miniKitchenGuide(resume).next.event,'heat');resume=act(resume,'heat');assert.equal(kitchenStep(resume).event,'lower');for(const event of ['lower','stir','off'])resume=act(resume,event);assert.ok(resume.done);
});
test('level buttons, screen readout and lighter boiling agree between actual meshes and fallback',()=>{
 const model=createMiniKitchen3DModel(),figure=createMiniKitchenFigure(),camera=new THREE.OrthographicCamera();try{
  let s=createMiniKitchen('simmer');model.setState(s);configureKitchenCamera(camera,KITCHEN_3D_HOME,340,320);const count=()=>model.parts.bubbles.children.filter(c=>c.visible).length;assert.equal(count(),9);
  for(const part of ['lower','raise']){const p=model.targetPoint(part).project(camera);assert.equal(pickKitchenObject(model,camera,p.x,p.y),part,'The actual touch surface maps to '+part);}
  s=act(s,'lower');model.setState(s);assert.equal(s.power,1);assert.equal(count(),3);const {document}=parseHTML('<svg>'+figure.render(s,'low-heat')+'</svg>');assert.equal(document.querySelector('[data-kitchen-part="display"] text').textContent,'1');assert.equal(document.querySelector('[data-kitchen-part="lower"]').getAttribute('data-kitchen-act'),'lower');assert.equal(model.targets.get('display').children.filter(c=>c.name==='display-segment'&&c.visible).length,2);
  s=act(s,'raise');model.setState(s);assert.equal(count(),9);s=act(s,'off');model.setState(s);assert.equal(model.parts.bubbles.visible,false);assert.equal(parseHTML('<svg>'+figure.render(s)+'</svg>').document.querySelector('[data-kitchen-part="display"] text').textContent,'H');
 }finally{model.dispose();}
});
test('the exploration next action reaches a cleaned worktop without dead ends or duplicated supplies',()=>{
 let s=createMiniKitchen();for(let i=0;i<15;i++){const g=miniKitchenGuide(s);if(!g.next)break;s=act(s,g.next.event);}assert.equal(s.clean,true);assert.equal(s.veg,'plate');assert.equal(s.water,true);assert.equal(s.hot,false);assert.equal(s.pot,'trivet');assert.equal(miniKitchenGuide(s).next,null);
});
test('empty heating, hot cleanup, hot pot movement and a second ingredient pour explain the missing step',()=>{
 let s=createMiniKitchen();const before=JSON.stringify(s);assert.match(miniKitchenAction(s,'heat').feedback,/Đặt nồi/);assert.equal(JSON.stringify(s),before);s=act(s,'pot-on');assert.match(miniKitchenAction(s,'heat').feedback,/nồi rỗng/);s=act(s,'handle');s=act(s,'water');s=act(s,'greens');assert.match(miniKitchenAction(s,'greens').feedback,/không còn/);s=act(s,'heat');for(const event of ['wipe','pot-off','cool','serve']){const r=miniKitchenAction(s,event);assert.equal(r.motion,null);assert.equal(r.power,2);assert.equal(r.pot,'hob');assert.ok(r.feedback.length>10);}s=miniKitchenAction(s,'off');assert.equal(s.hot,true);assert.equal(miniKitchenAction(s,'wipe').clean,false);assert.equal(miniKitchenAction(s,'pot-off').pot,'hob');s=act(s,'cool');assert.match(miniKitchenAction(s,'wipe').feedback,/Chuyển nồi/);
});
test('power off interrupts the shortened heat animation immediately but preserves residual heat and a recoverable lesson',()=>{
 let s=createMiniKitchen('cook');for(const event of ['pot-on','handle','water','greens'])s=act(s,event);s=miniKitchenAction(s,'heat');s=advanceMiniKitchen(s,.1);assert.equal(s.cooked,false);assert.equal(s.power,2);s=miniKitchenAction(s,'off');assert.equal(s.motion,null);assert.equal(s.power,0);assert.equal(s.hot,true);assert.equal(kitchenStep(s).event,'heat');assert.equal(miniKitchenGuide(s).next.event,'heat');s=act(s,'heat');assert.equal(kitchenStep(s).event,'stir');
 let free=createMiniKitchen();for(const event of ['pot-on','handle','water','heat'])free=act(free,event);assert.equal(miniKitchenGuide(free).next.event,'off');free=act(free,'off');free=act(free,'cool');free=act(free,'greens');assert.equal(free.cooked,false);assert.equal(miniKitchenGuide(free).next.event,'heat');
});
test('a real early switch-off is credited without repeating it, while interrupted heating still needs completion',()=>{
 let away=createMiniKitchen('away');away=act(away,'off');assert.equal(kitchenStep(away).event,'answer:away');
 away=act(away,'answer:low');assert.equal(kitchenStep(away).event,'answer:away');
 away=act(away,'answer:away');assert.equal(kitchenStep(away).event,'check');assert.equal(away.done,false);assert.equal(away.hot,true);away=act(away,'check');assert.equal(away.done,true);
 let cook=createMiniKitchen('cook');for(const event of ['pot-on','handle','water','greens','heat'])cook=act(cook,event);
 cook=miniKitchenAction(cook,'stir');cook=advanceMiniKitchen(cook,.1);cook=miniKitchenAction(cook,'off');assert.equal(cook.motion.kind,'stir');assert.equal(kitchenStep(cook).event,'stir');
 cook=settle(cook);assert.equal(kitchenStep(cook).event,'serve');assert.equal(cook.power,0);assert.equal(cook.hot,true);cook=act(cook,'serve');assert.equal(cook.done,true);
});
test('native and fallback object taps follow the pending task after early heat inspection or switch-off',()=>{
 const model=createMiniKitchen3DModel(),figure=createMiniKitchenFigure(),camera=new THREE.OrthographicCamera();
 const tap=(s,part,expected)=>{model.setState(s);configureKitchenCamera(camera,KITCHEN_3D_HOME,340,320);const point=model.targetPoint(part).project(camera);assert.equal(pickKitchenObject(model,camera,point.x,point.y),expected,'Native ray hits the expected action on '+part);const {document}=parseHTML('<svg>'+figure.render(s,'direct-action')+'</svg>');const rendered=document.querySelector('[data-kitchen-part="'+part+'"]');assert.equal(rendered?.getAttribute('data-kitchen-act'),expected,'SVG object has the same action');return act(s,rendered.getAttribute('data-kitchen-act'));};
 try{
  let cook=createMiniKitchen('cook');for(const event of ['pot-on','handle','water','greens','heat','off'])cook=act(cook,event);
  cook=tap(cook,'ladle','stir');assert.equal(kitchenStep(cook).event,'serve');cook=tap(cook,'ladle','serve');assert.equal(cook.done,true);
  let away=createMiniKitchen('away');for(const event of ['check','answer:away','off'])away=act(away,event);
  assert.equal(kitchenStep(away).event,'check');away=tap(away,'display','check');assert.equal(away.done,true);assert.equal(away.hot,true);
  let free=createMiniKitchen();for(const event of ['pot-on','handle','water','greens','heat','off'])free=act(free,event);free=tap(free,'ladle','stir');assert.equal(miniKitchenGuide(free).next.event,'serve');
 }finally{model.dispose();}
});
test('shared transfer poses conserve sample water and follow the physical source and destination',()=>{
 let s=createMiniKitchen();s=act(s,'pot-on');s=act(s,'handle');s=miniKitchenAction(s,'water');const m=createMiniKitchen3DModel();for(const p of [0,.2,.4,.6,.8,1]){const frame={...s,motion:{...s.motion,progress:p}},pose=miniKitchenPose(frame);assert.equal(pose.waterPart+pose.jugWater,1);assert.ok([...pose.jug,...pose.pot,...pose.tip].every(Number.isFinite));m.setState(frame);const actual=new THREE.Vector3(0,-8,17.3).applyMatrix4(m.targets.get('jug').matrixWorld);actual.toArray().forEach((v,i)=>assert.ok(Math.abs(v-pose.tip[i])<1e-8,'Stream starts at the real rotated spout'));}assert.deepEqual(miniKitchenPose({...createMiniKitchen(),motion:{kind:'pot-on',progress:0}}).pot,KITCHEN_POINTS.trivet);assert.deepEqual(miniKitchenPose({...createMiniKitchen(),motion:{kind:'pot-on',progress:1}}).pot,KITCHEN_POINTS.hob);m.dispose();
});
test('fallback callouts track the same rotated physical parts as native 3D throughout pouring and serving',()=>{
 const figure=createMiniKitchenFigure(),model=createMiniKitchen3DModel(),iso=createColorfiguresIsometric({transform:([x,y,z])=>[x,124-y,z]});let s=createMiniKitchen();
 try{for(const event of ['pot-on','handle','water','greens','heat','stir','off','serve']){const next=miniKitchenAction(s,event);for(const progress of [0,.3,.5,.8,1]){
  const frame={...next,...(next.motion?{motion:{...next.motion,progress}}:{})};model.setState(frame);
  for(const target of ['pot','handle','jug','bowl','ladle']){const p=iso.P(model.targetPoint(target).toArray()),expected={x:(p[0]+115)/182*100,y:(p[1]+111)/225*100},actual=figure.guideAnchor(frame,target);assert.ok(Math.abs(expected.x-actual.x)<1e-8&&Math.abs(expected.y-actual.y)<1e-8,target+' label follows its real rotation during '+event);}
 }s=settle(next);}}finally{model.dispose();}
});
test('native specimen instances, material counts and joined handles stay bounded through all operations and colours',()=>{
 const m=createMiniKitchen3DModel(),resources=m.resources,counts=Object.values(resources).map(v=>v.length);let s=createMiniKitchen();m.setState(s);const ids=m.parts.vegetables.children.map(g=>g.uuid);assert.equal(ids.length,10);s=act(s,'pot-on');m.setState(s);assert.ok(new THREE.Box3().setFromObject(m.parts.handle).max.x>54.5);s=act(s,'handle');m.setState(s);const handle=new THREE.Box3().setFromObject(m.parts.handle);assert.ok(handle.max.x<54.5&&handle.max.y<124&&handle.min.x>0);for(const event of ['water','greens','heat','stir','off','serve','cool','pot-off','wipe']){const moving=miniKitchenAction(s,event);for(const p of [0,.5,1])for(const c of KITCHEN_COLOURS)m.setState({...moving,colour:c.id,...(moving.motion?{motion:{...moving.motion,progress:p}}:{})});s=settle(moving);assert.deepEqual(m.parts.vegetables.children.map(g=>g.uuid),ids);assert.deepEqual(Object.values(m.resources).map(v=>v.length),counts);}let disposed=0;for(const values of Object.values(resources))for(const o of values)o.addEventListener('dispose',()=>disposed++);m.dispose();m.dispose();assert.equal(disposed,counts.reduce((a,b)=>a+b,0));
});
test('a full orbit has stable scale and zero panning, while native picking respects the opaque island',()=>{
 const m=createMiniKitchen3DModel(),camera=new THREE.OrthographicCamera(),s=createMiniKitchen();m.setState(s);const spans=[];for(let i=0;i<24;i++){spans.push(configureKitchenCamera(camera,{...KITCHEN_3D_HOME,yaw:i*Math.PI/12,panX:40,panY:20},340,320));for(const target of ['pot','jug','bowl','power','cloth']){const p=projectKitchenGuide(m,camera,target);if(p)assert.ok(p.x>=6&&p.x<=94&&p.y>=10&&p.y<=90);}}assert.ok(spans.every(v=>Math.abs(v-spans[0])<1e-8));assert.deepEqual([normalizeKitchenCamera({panX:40,panY:20,panZ:30}).panX,normalizeKitchenCamera({panX:40}).panY],[0,0]);configureKitchenCamera(camera,{...KITCHEN_3D_HOME,yaw:Math.PI,pitch:.12},340,320);assert.equal(projectKitchenGuide(m,camera,'cloth'),null);configureKitchenCamera(camera,KITCHEN_3D_HOME,340,320);const power=new THREE.Vector3(...KITCHEN_POINTS.power).add(new THREE.Vector3(0,0,.15)).project(camera);assert.equal(pickKitchenObject(m,camera,power.x,power.y),'heat');s.power=2;s.hot=true;m.setState(s);assert.equal(pickKitchenObject(m,camera,power.x,power.y),'off');m.dispose();
});
test('the entire visible worktop, cookware and moving props fit mobile camera frames throughout the sweep',()=>{
 const model=createMiniKitchen3DModel(),camera=new THREE.OrthographicCamera(),frames=[createMiniKitchen()];let s=createMiniKitchen();
 for(const event of ['pot-on','handle','water','greens','heat','stir','off','serve','cool','pot-off','wipe']){const next=miniKitchenAction(s,event);for(const p of [0,.5,1])frames.push({...next,...(next.motion?{motion:{...next.motion,progress:p}}:{})});s=settle(next);}
 for(const frame of frames){model.setState(frame);for(const [width,height]of [[320,340],[430,320]])for(let i=0;i<8;i++){
  configureKitchenCamera(camera,{...KITCHEN_3D_HOME,yaw:i*Math.PI/4},width,height);
  model.root.traverse(object=>{if(!object.isMesh||object.isInstancedMesh)return;for(let p=object;p;p=p.parent)if(!p.visible)return;const g=object.geometry;g.computeBoundingBox();const b=g.boundingBox;let outside=false;for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){const p=new THREE.Vector3(x,y,z).applyMatrix4(object.matrixWorld).project(camera);if(Math.abs(p.x)>1.01||Math.abs(p.y)>1.01)outside=true;}
   if(outside)for(let v=0;v<g.attributes.position.count;v++){const p=new THREE.Vector3().fromBufferAttribute(g.attributes.position,v).applyMatrix4(object.matrixWorld).project(camera);assert.ok(Math.abs(p.x)<=1.01&&Math.abs(p.y)<=1.01,object.name+' remains in frame during '+frame.motion?.kind);}
  });
 }}model.dispose();
});
test('the fallback keeps one visible supply, scoped clipping, working taps and frame-correct annotation positions',()=>{
 const figure=createMiniKitchenFigure();let s=createMiniKitchen();for(const event of ['pot-on','handle','water','greens','heat','stir','off','serve']){s=miniKitchenAction(s,event);for(const p of [0,.5,1]){const markup=figure.render({...s,...(s.motion?{motion:{...s.motion,progress:p}}:{})},'kitchen-test');assert.doesNotMatch(markup,/NaN|undefined|Infinity|<script/);const {document}=parseHTML('<svg>'+markup+'</svg>');assert.ok(document.querySelector('[data-kitchen-act]'));for(const [,id]of markup.matchAll(/url\(#([^)]*)\)/g))assert.ok(document.getElementById(id));}s=settle(s);}const centre=kitchenFallbackAnchor({x:50,y:50},400,320);assert.deepEqual(centre,{x:50,y:50});const anchor=figure.guideAnchor(s,'power');assert.ok(anchor.x>0&&anchor.x<100&&anchor.y>0&&anchor.y<100);
});
test('the new card uses scoped styles, Safari-compatible code and only an additive home-page integration',async()=>{
 const css=await readFile(new URL('../components/mini-kitchen-model.css',import.meta.url),'utf8');postcss.parse(css).walkRules(r=>assert.ok(r.selector.includes('.mini-kitchen-model')));assert.match(css,/data-theme=dark/);assert.match(css,/focus-visible/);const parent=await readFile(new URL('../components/pantry-workspace.tsx',import.meta.url),'utf8');assert.equal((parent.match(/<MiniKitchenModel /g)||[]).length,1);assert.ok(parent.indexOf('<MiniFridgeModel ')<parent.indexOf('<MiniKitchenModel '));assert.ok(parent.indexOf('<MiniKitchenModel ')<parent.indexOf('<MealStarterShelf '));await build({entryPoints:[new URL('../components/mini-kitchen-model.tsx',import.meta.url).pathname],outfile:'kitchen-compile.mjs',bundle:true,platform:'browser',target:'safari17',format:'esm',packages:'external',jsx:'automatic',write:false,logLevel:'warning'});
});
test('actual React practice supports both the SVG fallback and the native 3D boundary',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('kitchen-smoke-',runtime));try{for(const native of [false,true]){const file=dir+'/'+(native?'native':'fallback')+'.mjs';await build({entryPoints:[new URL('./mini-kitchen-smoke.tsx',import.meta.url).pathname],outfile:file,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',define:{'globalThis.__KITCHEN_NATIVE__':JSON.stringify(native)},plugins:native?[{name:'kitchen-gpu-boundary',setup(b){b.onResolve({filter:/mini-kitchen-3d\.mjs$/},args=>args.importer.endsWith('mini-kitchen-ui-fixture.mjs')?undefined:({path:new URL('./mini-kitchen-ui-fixture.mjs',import.meta.url).pathname}));}}]:[],logLevel:'warning'});const result=await promisify(execFile)(process.execPath,[file],{cwd:new URL('../',import.meta.url),timeout:90000,maxBuffer:2*1024*1024});console.log(result.stdout.trim());}}finally{await rm(dir,{recursive:true,force:true});}
});
