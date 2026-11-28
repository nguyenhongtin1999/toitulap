import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {build} from 'esbuild';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createMiniFridge,miniFridgeAction,advanceMiniFridge,fridgeBusy} from '../lib/mini-fridge-state.ts';
import {createMiniFridge3DModel} from '../lib/mini-fridge-3d-model.mjs';
import {MINI_FRIDGE_SHELVES} from '../lib/mini-fridge-figure.mjs';
import {configureMiniFridgeCamera,MINI_FRIDGE_3D_HOME,MINI_FRIDGE_3D_VIEWS} from '../lib/mini-fridge-3d-camera.mjs';
import {pickMiniFridge3DObject,createMiniFridgeEnvironment} from '../lib/mini-fridge-3d-renderer.mjs';
const complete=s=>advanceMiniFridge(s,0,true),frame=(s=createMiniFridge(),extra={})=>({...s,colour:'sky',...extra});
const near=(a,b,epsilon=1e-5)=>assert.ok(Math.abs(a-b)<epsilon,`${a} ≈ ${b}`);

test('all four views and a full orbit fit the actual closed/open appliance, feet, table, lids and transfer geometry',()=>{
 const model=createMiniFridge3DModel(),camera=new THREE.OrthographicCamera();
 let state=complete(miniFridgeAction(createMiniFridge(),'door'));state=complete(miniFridgeAction(state,'cover'));const transfer=miniFridgeAction(state,'place:raw');
 for(const pose of [frame(),frame(undefined,{door:.4,target:1}),frame(undefined,{freezer:.5,freezerTarget:1}),frame(undefined,{door:1,target:1,freezer:1,freezerTarget:1}),frame(state),...Array.from({length:5},(_,i)=>frame(transfer,{flight:{...transfer.flight,progress:i/4}}))]){
  model.setState(pose);const points=[];model.root.traverseVisible(o=>{if(!o.isMesh)return;const a=o.geometry.getAttribute('position');for(let i=0;i<a.count;i+=Math.max(1,Math.floor(a.count/28)))points.push(new THREE.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld));});
  for(const width of [280,390])for(let i=0;i<16;i++){
   configureMiniFridgeCamera(camera,{...MINI_FRIDGE_3D_HOME,yaw:i*Math.PI/8},width,350);
   for(const p of points){const q=p.clone().project(camera);assert.ok(q.toArray().every(Number.isFinite));assert.ok(Math.abs(q.x)<1&&Math.abs(q.y)<1,`Clipped solid at ${width}/${i}: ${q.toArray()}`);}
  }
 }
 const point=new THREE.Vector3(40,20,50);configureMiniFridgeCamera(camera,MINI_FRIDGE_3D_HOME,320,350);const original=point.clone().project(camera);configureMiniFridgeCamera(camera,{...MINI_FRIDGE_3D_HOME,yaw:MINI_FRIDGE_3D_HOME.yaw+Math.PI*2},320,350);const wrapped=point.clone().project(camera);original.toArray().forEach((v,i)=>near(v,wrapped.getComponent(i)));model.dispose();
});

test('real ray casts cannot select through a closed door or back panel and can select every exposed specimen and instrument',()=>{
 const model=createMiniFridge3DModel(),camera=new THREE.OrthographicCamera();let state=createMiniFridge();model.setState(frame(state));
 configureMiniFridgeCamera(camera,{...MINI_FRIDGE_3D_HOME,yaw:0,pitch:.2},360,350);let p=new THREE.Vector3(43,12,56).project(camera);assert.equal(pickMiniFridge3DObject(model,camera,p.x,p.y),'door');
 configureMiniFridgeCamera(camera,{...MINI_FRIDGE_3D_HOME,yaw:Math.PI,pitch:.2},360,350);p=new THREE.Vector3(43,12,56).project(camera);assert.equal(pickMiniFridge3DObject(model,camera,p.x,p.y),null);
 state=complete(miniFridgeAction(state,'door'));model.setState(frame(state));
 for(const food of state.items){const f=model.foods.get(food.id),centre=new THREE.Box3().setFromObject(f.group).getCenter(new THREE.Vector3());let found=false;for(const yaw of [0,.5,.78,1.2,Math.PI/2]){configureMiniFridgeCamera(camera,{...MINI_FRIDGE_3D_HOME,yaw,pitch:.12},360,350);p=centre.clone().project(camera);if(pickMiniFridge3DObject(model,camera,p.x,p.y)==='select:'+food.id)found=true;}assert.ok(found,food.id+' can be selected on its own mesh');}
 for(const [id,point]of [['dial',[9.95,12,52]],['thermometer',[8.4,30,52]]]){configureMiniFridgeCamera(camera,{...MINI_FRIDGE_3D_HOME,yaw:0,pitch:.12},360,350);p=new THREE.Vector3(...point).project(camera);assert.equal(pickMiniFridge3DObject(model,camera,p.x,p.y),id);}
 model.dispose();
});

test('a placed box falls under gravity onto its shelf, sleeps and retains its pose through colour and selection changes',()=>{
 const model=createMiniFridge3DModel();let s=complete(miniFridgeAction(createMiniFridge(),'door'));s=complete(miniFridgeAction(s,'cover'));s=miniFridgeAction(s,'place:raw');model.setState(frame(s,{flight:{...s.flight,progress:1}}));const release=model.foods.get('fish').group.position.toArray();s=complete(s);const before=JSON.stringify(s);model.setState(frame(s));
 const box=model.foods.get('fish').group,initial=box.position.z;release.forEach((v,i)=>near(v,box.position.getComponent(i)));assert.ok(initial>MINI_FRIDGE_SHELVES.raw+.5);assert.ok(model.moving);for(let i=0;i<240;i++)model.step(1/120);assert.ok(box.position.z<initial-.3);assert.ok(box.position.z>=MINI_FRIDGE_SHELVES.raw-.1&&box.position.z<MINI_FRIDGE_SHELVES.raw+.2);assert.ok(!model.moving);const landed=box.position.toArray();
 model.setState(frame(s,{colour:'cream',selected:'rice-b'}));landed.forEach((v,i)=>near(v,box.position.getComponent(i)));assert.equal(JSON.stringify(s),before);assert.equal(model.physics.bodies.size,4);model.dispose();
});

test('storage and retrieval lift real containers clear of the produce front, its handle and the shelf above',()=>{
 const model=createMiniFridge3DModel();
 const bounds=object=>{const box=new THREE.Box3();object.traverseVisible(o=>{if(!o.isMesh)return;let local;if(o.isInstancedMesh){o.computeBoundingBox();local=o.boundingBox;}else{o.geometry.computeBoundingBox();local=o.geometry.boundingBox;}box.union(local.clone().applyMatrix4(o.matrixWorld));});return box;};
 for(const [id,zone]of [['greens','produce'],['fish','raw'],['rice-a','upper'],['rice-b','upper']])for(const retrieve of [false,true]){
  const s=createMiniFridge();s.items=s.items.map(i=>({...i,covered:true,...(i.id===id?{place:retrieve?zone:'counter'}:{})}));s.door=1;s.target=1;s.selected='';
  for(let i=0;i<=80;i++){
   const flight={id,from:retrieve?zone:'counter',to:retrieve?'counter':zone,progress:i/80};model.setState(frame(s,{flight}));const food=bounds(model.foods.get(id).group);
   for(const name of ['produce-front','produce-pull','raw-shelf','upper-shelf','freezer-divider','thermostat','thermometer']){const solid=bounds(model.root.getObjectByName(name));const overlap=food.clone().intersect(solid);if(!overlap.isEmpty()){const size=overlap.getSize(new THREE.Vector3());assert.ok(Math.min(size.x,size.y,size.z)<.04,`${id} ${retrieve?'out':'in'} at ${i}/80 intersects ${name}: ${size.toArray()}`);}}
  }
 }
 model.dispose();
});

test('the door handle, gasket and inner bins share a rigid hinge and exactly one lid follows its own source box',()=>{
 const model=createMiniFridge3DModel();let s=complete(miniFridgeAction(createMiniFridge('store'),'door'));model.setState(frame(s));const handle=model.door.getObjectByName('brushed-handle');assert.ok(handle);const initial=handle.getWorldPosition(new THREE.Vector3()).distanceTo(model.door.position);
 for(const door of [0,.3,.7,1]){model.setState(frame(s,{door}));near(handle.getWorldPosition(new THREE.Vector3()).distanceTo(model.door.position),initial);}
 s=miniFridgeAction(miniFridgeAction(s,'select:fish'),'cover');const lid=model.foods.get('fish').lid;
 for(const progress of [0,.25,.5,.75,1]){model.setState(frame(s,{lid:{...s.lid,progress}}));assert.equal(model.foods.get('fish').lid,lid);assert.equal(lid.parent,model.world);assert.equal(model.foods.get('fish').group.children.includes(lid),false);}
 s=complete(s);model.setState(frame(s));assert.equal(lid.parent,model.foods.get('fish').group);near(lid.position.z,6);model.dispose();
});

test('food inspection isolates real meshes, fits all sides and restores the world without rebuilding or growing resources',()=>{
 const model=createMiniFridge3DModel(),camera=new THREE.OrthographicCamera();model.setState(frame());const amount=model.resources.geometries.length;
 for(const id of ['fish','rice-a','rice-b','greens']){const object=model.inspect(id);assert.equal(object.name,'inspection:'+id);assert.equal(model.world.visible,false);for(const preset of MINI_FRIDGE_3D_VIEWS){configureMiniFridgeCamera(camera,{...MINI_FRIDGE_3D_HOME,yaw:preset.yaw},320,350,object);const box=new THREE.Box3().setFromObject(object);for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){const p=new THREE.Vector3(x,y,z).project(camera);assert.ok(Math.abs(p.x)<=1&&Math.abs(p.y)<=1);}}model.inspect(null);assert.equal(model.world.visible,true);}
 for(let i=0;i<20;i++){model.setState(frame(createMiniFridge(i%2?'store':null)));model.inspect('fish');model.inspect(null);}assert.equal(model.resources.geometries.length,amount,'Repeated lessons reuse specimen geometry');assert.equal(model.foods.size,4);
 const rice=model.foods.get('rice-a').group.getObjectByName('individual-rice-grains');assert.ok(rice.isInstancedMesh&&rice.count>=250);assert.ok(model.foods.get('greens').group.getObjectByName('curved-leaf'));assert.ok(model.foods.get('fish').group.getObjectByName('fish-tail'));model.dispose();
});

test('all textures, materials and geometries dispose once and reflection failure leaves a working direct-light fallback',()=>{
 const model=createMiniFridge3DModel();model.setState(frame());const inspected=model.inspect('rice-a'),sourceGrains=model.foods.get('rice-a').group.getObjectByName('individual-rice-grains');let clones=0,originals=0;inspected.getObjectByName('individual-rice-grains').addEventListener('dispose',()=>clones++);sourceGrains.addEventListener('dispose',()=>originals++);model.inspect(null);assert.equal(clones,1);const resources=Object.values(model.resources).flat(),events=new Map();for(const r of resources)r.addEventListener('dispose',()=>events.set(r,(events.get(r)||0)+1));model.dispose();model.dispose();assert.equal(events.size,resources.length);for(const count of events.values())assert.equal(count,1);assert.equal(clones,1);assert.equal(originals,1);
 const scene=new THREE.Scene();let rooms=0,generators=0,targets=0;const env=createMiniFridgeEnvironment({},scene,{makeRoom:()=>({dispose(){rooms++;}}),makeGenerator:()=>({fromScene(){throw Error('Reflection unavailable');},dispose(){generators++;}})});assert.equal(scene.environment,null);assert.equal(rooms,1);assert.equal(generators,1);env.dispose();env.dispose();
 const reflected=createMiniFridgeEnvironment({},scene,{makeRoom:()=>({dispose(){}}),makeGenerator:()=>({fromScene:()=>({texture:{},dispose(){targets++;}}),dispose(){}})});reflected.dispose();reflected.dispose();assert.equal(targets,1);
});

test('the actual React 3D card supports gestures, lessons, suspension, recovery and complete cleanup with only the GPU boundary replaced',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('fridge-3d-',runtime));try{
  const file=dir+'/smoke.mjs';await build({entryPoints:[new URL('./mini-fridge-3d-smoke.tsx',import.meta.url).pathname],outfile:file,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning',plugins:[{name:'fridge-gpu-only',setup(b){b.onResolve({filter:/mini-fridge-3d-renderer\.mjs$/},args=>args.importer.endsWith('mini-fridge-3d-viewport.tsx')?{path:new URL('./mini-fridge-3d-ui-fixture.mjs',import.meta.url).pathname}:null);}}]});
  const result=await promisify(execFile)(process.execPath,[file],{cwd:new URL('../',import.meta.url),timeout:90000,maxBuffer:2*1024*1024});console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});
