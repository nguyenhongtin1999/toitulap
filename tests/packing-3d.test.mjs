import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {build} from 'esbuild';
import {mkdtemp,mkdir,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createPacking3DModel,packing3DBodyTransform,configurePacking3DCamera,configurePackingInspectionCamera,packing3DTransferPosition,PACKING_3D_CASTERS} from '../lib/packing-3d-model.mjs';
import {pickPacking3DObject,createPackingEnvironment} from '../lib/packing-3d-renderer.mjs';
import {createPacking3DInput,normalizePacking3DCamera,PACKING_3D_HOME,PACKING_3D_ZOOM,PACKING_3D_VIEWS} from '../lib/packing-3d-camera.mjs';
import {packingFigureView} from '../lib/packing-figure-state.mjs';
import {emptyPacking,patchPacking} from '../lib/life-tools.ts';
const item=(id,state='PACKED',quantity=3)=>({id,title:id,note:'Ngăn riêng',state,quantity,active:true,round:1,core:false,custom:true,edited:true});
const frame=(packing={items:[]},pose={laid:0,open:0})=>({packing,...pose,zone:'all',flight:null});
const near=(a,b,tol=1e-5)=>assert.ok(Math.abs(a-b)<tol,`${a} should equal ${b}`);
const ancestors=object=>{const all=[];for(let p=object;p;p=p.parent)all.push(p);return all;};

test('four bottom-mounted double spinners rest on the same floor upright, and the supporting pair never sinks while lowering',()=>{
 const model=createPacking3DModel();assert.equal(model.casters.length,4);assert.equal(new Set(model.casters.map(c=>c.userData.caster)).size,4);
 for(const laid of [0,.125,.25,.5,.75,.875,1]){
  model.setState(frame(undefined,{laid,open:0}));
  for(let i=0;i<model.casters.length;i++){
   const caster=model.casters[i],bounds=new THREE.Box3().setFromObject(caster,true);assert.ok(bounds.min.z>=-1e-5,'A real wheel surface must remain above the floor');
   if(laid===0||i<2)assert.ok(bounds.min.z<.006,'The load-bearing tire remains in contact');
   assert.equal(caster.children.filter(c=>c.name==='spinner-tire').length,2);assert.equal(caster.parent,PACKING_3D_CASTERS[i].half==='base'?model.body:model.lid);
  }
 }
 const t=packing3DBodyTransform(.47),a=[2,7,4],b=[30,42,24];near(Math.hypot(...t(a).map((v,i)=>v-t(b)[i])),Math.hypot(...a.map((v,i)=>v-b[i])));model.dispose();
});

test('front shell genuinely occludes rear wheels and contents, while the nearer casters remain visible',()=>{
 const model=createPacking3DModel(),camera=new THREE.OrthographicCamera(),packing={items:[item('phone'),item('tops')]};model.setState(frame(packing));
 configurePacking3DCamera(camera,{yaw:Math.PI/2,pitch:.48,zoom:1},{laid:0},360,300);
 const meshes=[];model.root.traverseVisible(o=>{if(o.isMesh)meshes.push(o);});const ray=new THREE.Raycaster();
 for(const caster of model.casters){
  const p=caster.localToWorld(new THREE.Vector3(0,3.4,0)).project(camera);ray.setFromCamera(new THREE.Vector2(p.x,p.y),camera);const first=ray.intersectObjects(meshes,false)[0];assert.ok(first);
  if(caster.userData.caster.startsWith('base'))assert.ok(!ancestors(first.object).includes(caster),'A rear wheel cannot draw over the nearer shell');
  else assert.ok(ancestors(first.object).includes(caster),'The front caster is not lost behind the body');
 }
 const centre=model.lid.localToWorld(new THREE.Vector3(18,24,11)).project(camera);assert.deepEqual(pickPacking3DObject(model,camera,centre.x,centre.y),{lid:true},'A closed shell cannot select an organiser behind it');model.dispose();
});

test('all camera directions reveal real geometry, wrap seamlessly at 360 degrees and zoom around a stable pivot',()=>{
 const model=createPacking3DModel(),camera=new THREE.OrthographicCamera(),point=new THREE.Vector3(20,30,15);model.setState(frame());
 for(const view of PACKING_3D_VIEWS){configurePacking3DCamera(camera,{...PACKING_3D_HOME,yaw:view.yaw},{laid:0},340,300);assert.ok(camera.position.toArray().every(Number.isFinite));}
 configurePacking3DCamera(camera,PACKING_3D_HOME,{laid:0},340,300);const original=point.clone().project(camera),size=[camera.left,camera.right,camera.top,camera.bottom];
 configurePacking3DCamera(camera,{...PACKING_3D_HOME,yaw:PACKING_3D_HOME.yaw+Math.PI*2},{laid:0},340,300);const wrap=point.clone().project(camera);original.toArray().forEach((v,i)=>near(v,wrap.getComponent(i)));
 configurePacking3DCamera(camera,{...PACKING_3D_HOME,zoom:2},{laid:0},340,300);const zoom=point.clone().project(camera);near(zoom.x,original.x*2);near(zoom.y,original.y*2);assert.deepEqual([camera.left,camera.right,camera.top,camera.bottom],size);
 model.dispose();
});

test('native packed objects select their unique source record while shared illustrations open the full organiser',()=>{
 const model=createPacking3DModel(),camera=new THREE.OrthographicCamera(),packing={items:[item('phone'),item('phone_charger')]},before=JSON.stringify(packing);
 model.setState(frame(packing,{laid:1,open:1}));
 for(const [name,id] of [['item:phone','phone'],['item:charger','phone_charger']]){
  const object=model.root.getObjectByName(name);assert.ok(object);assert.deepEqual(object.userData.action,{item:id});const centre=new THREE.Box3().setFromObject(object).getCenter(new THREE.Vector3());let selected=false;
  for(const yaw of [0,Math.PI/2,Math.PI,Math.PI*1.5]){configurePacking3DCamera(camera,{...PACKING_3D_HOME,yaw,pitch:1.18},{laid:1,open:1},360,320);const p=centre.clone().project(camera);if(pickPacking3DObject(model,camera,p.x,p.y)?.item===id)selected=true;}
  assert.ok(selected,'A native ray can select the actual '+id+' mesh');
 }
 assert.equal(JSON.stringify(packing),before);const shared={items:[...packing.items,item('device_charger')]};model.setState(frame(shared,{laid:1,open:1}));assert.deepEqual(model.root.getObjectByName('item:charger').userData.action,{zone:'tech'});assert.equal(model.getView().groups.find(g=>g.id==='tech').quantity,6);model.dispose();
});

test('every default orbit fits the actual suitcase, its opening lid and its wheels without changing the fit while dragging',()=>{
 const model=createPacking3DModel(),camera=new THREE.OrthographicCamera();
 for(const [laid,open] of [[0,0],[.5,0],[1,0],[1,.5],[1,1]]){
  model.setState(frame(undefined,{laid,open}));const points=[];model.body.traverseVisible(o=>{if(o.isMesh){const a=o.geometry.getAttribute('position');for(let i=0;i<a.count;i+=Math.max(1,Math.floor(a.count/30)))points.push(new THREE.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld));}});
  for(let i=0;i<16;i++){
   configurePacking3DCamera(camera,{...PACKING_3D_HOME,yaw:i/16*Math.PI*2},{laid,open},320,300);
   for(const p of points){const q=p.clone().project(camera);assert.ok(q.toArray().every(Number.isFinite));assert.ok(Math.abs(q.x)<.98&&Math.abs(q.y)<.98,`Pose ${laid}/${open}, view ${i} clips a solid part: ${q.toArray()}`);}
  }
 }
 model.dispose();
});

test('source inventory and quantities stay authoritative across selection, reopening and 120 entries',()=>{
 const packing={...emptyPacking(),items:Array.from({length:120},(_,i)=>item('custom-'+i))},before=JSON.stringify(packing),model=createPacking3DModel();
 model.setState({...frame(packing,{laid:1,open:1}),selectedId:'custom-119'});assert.equal(model.getView().items.length,120);assert.equal(model.getView().groups.reduce((n,z)=>n+z.quantity,0),360);
 const originalCaster=model.casters[0];model.setState({...frame(packing),selectedId:'custom-0'});assert.equal(model.casters[0],originalCaster);assert.equal(JSON.stringify(packing),before);
 const updated=patchPacking(packing,'custom-119',{state:'NOT_TAKING'});model.setState(frame(updated,{laid:1,open:1}));assert.equal(model.getView().packed.length,119);assert.equal(model.getView().groups.reduce((n,z)=>n+z.quantity,0),357);model.dispose();
});

test('a placed object falls under gravity, collides with either half and keeps its settled pose after the controller flight ends',()=>{
 for(const id of ['phone','tops']){
  const packing={...emptyPacking(),items:[item(id)]},before=JSON.stringify(packing),model=createPacking3DModel(),view=packingFigureView(packing),value=view.items[0],placement=view.placements[0];
  const flight={id,progress:.65,fromPacked:false,placement,slot:0,sceneKey:'trip'},f={...frame(packing,{laid:1,open:1}),selectedId:id,flight};model.setState(f);
  const released=model.root.getObjectByName('item:'+value.kind).getWorldPosition(new THREE.Vector3());near(released.z,22);
  for(let i=0;i<90;i++)model.step(1/90);
  const landed=model.root.getObjectByName('item:'+value.kind).getWorldPosition(new THREE.Vector3());assert.ok(landed.z<4&&landed.z>2.4,'The item rests on its real floor, not its scripted initial height');assert.ok((placement.half==='lid'?-1:1)*landed.x>0);
  model.setState({...f,flight:null});const finished=model.root.getObjectByName('item:'+value.kind).getWorldPosition(new THREE.Vector3());landed.toArray().forEach((v,i)=>near(v,finished.getComponent(i),.03));
  model.setState({...f,flight:{...flight,fromPacked:true,progress:0}});const removed=model.root.getObjectByName('item:'+value.kind).getWorldPosition(new THREE.Vector3());finished.toArray().forEach((v,i)=>near(v,removed.getComponent(i),.03));
  assert.equal(JSON.stringify(packing),before);model.dispose();
 }
});

test('mesh materials, shared geometries and cloth textures are released exactly once',()=>{
 const model=createPacking3DModel(),packing={items:[item('tops'),item('underwear'),item('phone_charger')]};model.setState(frame(packing,{laid:1,open:1}));
 const resources=new Set();model.root.traverse(o=>{if(o.geometry)resources.add(o.geometry);if(o.material){resources.add(o.material);if(o.material.map)resources.add(o.material.map);}});
 let disposals=0;for(const r of resources)r.addEventListener('dispose',()=>disposals++);model.dispose();assert.equal(disposals,resources.size);model.dispose();assert.equal(disposals,resources.size);
});

const event=(id,x,y,touch=true)=>({pointerId:id,clientX:x,clientY:y,pointerType:touch?'touch':'mouse',button:0});
function controls(){let view={...PACKING_3D_HOME},taps=0,changes=0;const input=createPacking3DInput({getView:()=>view,setView:v=>{view=v;changes++;},getSize:()=>({width:320,height:300,worldHeight:94}),onTap:()=>{taps++;}});return {input,get view(){return view;},get taps(){return taps;},get changes(){return changes;}};}
test('horizontal drag or mouse orbit can pass 360 degrees, while a vertical page scroll never rotates or taps',()=>{
 const c=controls();c.input.down(event(1,150,50));assert.equal(c.input.move(event(1,151,120)),false);c.input.up(event(1,151,120));assert.equal(c.changes,0);assert.equal(c.taps,0);
 c.input.down(event(1,50,80));c.input.move(event(1,900,82));c.input.up(event(1,900,82));assert.ok(c.view.yaw>=0&&c.view.yaw<Math.PI*2);assert.equal(c.taps,0);assert.notEqual(c.view.yaw,PACKING_3D_HOME.yaw);
 c.input.down(event(1,50,50,false));c.input.move(event(1,80,2000,false));c.input.up(event(1,80,2000,false));assert.equal(c.view.pitch,1.18);assert.equal(c.taps,0);
});
test('pinching changes only zoom, remains bounded and cannot turn into a tap when one finger leaves',()=>{
 const c=controls();c.input.down(event(1,100,80));c.input.down(event(2,200,80));c.input.move(event(2,300,80));near(c.view.zoom,2);near(c.view.yaw,PACKING_3D_HOME.yaw);
 c.input.up(event(2,300,80));c.input.move(event(1,150,80));c.input.up(event(1,150,80));assert.equal(c.taps,0);
 c.input.down(event(3,100,80));c.input.cancel();c.input.up(event(3,100,80));assert.equal(c.taps,0);
 for(let i=0;i<20;i++)c.input.key('+');assert.equal(c.view.zoom,PACKING_3D_ZOOM.at(-1));for(let i=0;i<20;i++)c.input.key('-');assert.equal(c.view.zoom,PACKING_3D_ZOOM[0]);c.input.key('Home');assert.deepEqual(c.view,{...PACKING_3D_HOME});
 for(const v of PACKING_3D_VIEWS){assert.equal(c.input.preset(v.id),true);near(c.view.yaw,v.yaw);}assert.equal(c.input.preset('invalid'),false);assert.equal(c.input.key('Escape'),false);
 assert.deepEqual(normalizePacking3DCamera({yaw:NaN,pitch:Infinity,zoom:-100}),{...PACKING_3D_HOME,zoom:.8});
});

test('two-finger translation brings a wheel back into view after magnification, without rotating or tapping',()=>{
 const c=controls(),model=createPacking3DModel(),camera=new THREE.OrthographicCamera();for(let i=0;i<10;i++)c.input.key('+');model.setState(frame());
 const wheel=model.casters[2].localToWorld(new THREE.Vector3(0,3.4,0));configurePacking3DCamera(camera,c.view,{laid:0},320,300);const before=wheel.clone().project(camera);
 c.input.down(event(1,100,220));c.input.down(event(2,200,220));c.input.move(event(1,100,100));c.input.move(event(2,200,100));c.input.up(event(1,100,100));c.input.up(event(2,200,100));
 near(c.view.zoom,2.5);near(c.view.yaw,PACKING_3D_HOME.yaw);configurePacking3DCamera(camera,c.view,{laid:0},320,300);const after=wheel.clone().project(camera);assert.ok(after.y>before.y);assert.ok(Math.abs(after.y)<1);assert.equal(c.taps,0);c.input.key('Home');assert.deepEqual(c.view,{...PACKING_3D_HOME});model.dispose();
});

test('actual React viewport coordinates the camera, packing controls, context loss, retry and cleanup',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('packing-3d-ui-',runtime));
 try{
  const outfile=dir+'/bundle.mjs';await build({entryPoints:[new URL('./packing-3d-ui-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning',plugins:[{name:'test-gpu-boundary',setup(b){b.onResolve({filter:/packing-3d-renderer\.mjs$/},args=>args.importer.endsWith('packing-3d-viewport.tsx')?{path:new URL('./packing-3d-ui-fixture.mjs',import.meta.url).pathname}:undefined);}}]});
  const result=await promisify(execFile)(process.execPath,[outfile],{cwd:new URL('../',import.meta.url),maxBuffer:1024*1024});console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});


test('inspection uses a separate real mesh, fits each object in a close orbit and returns to the unchanged case',()=>{
 const packing={items:[item('tops'),item('phone','UNDECIDED')]},saved=JSON.stringify(packing),model=createPacking3DModel(),camera=new THREE.OrthographicCamera();model.setState({...frame(packing),selectedId:'phone'});
 const bodyCount=model.physics.records.size;
 for(const id of ['tops','phone']){const object=model.inspect(id);assert.ok(object);assert.equal(model.body.visible,false);assert.equal(object.userData.itemId,id);for(let i=0;i<8;i++){const span=configurePackingInspectionCamera(camera,{...PACKING_3D_HOME,yaw:i/8*Math.PI*2},object,340,300);assert.ok(span<50);const bounds=new THREE.Box3().setFromObject(object);for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){const p=new THREE.Vector3(x,y,z).project(camera);assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<1);}}}
 model.inspect(null);assert.equal(model.body.visible,true);assert.equal(model.physics.records.size,bodyCount);assert.equal(JSON.stringify(packing),saved);model.dispose();
});

test('optional reflection failure cannot remove the functioning scene; successful environment resources are disposed once',()=>{
 const scene=new THREE.Scene(),floor=new THREE.Object3D();scene.add(floor);let rooms=0,generators=0,targets=0;
 const options=fail=>({makeRoom:()=>({dispose(){rooms++;}}),makeGenerator:()=>({fromScene(){if(fail)throw Error('Mobile float target unavailable');return {texture:{name:'environment'},dispose(){targets++;}};},dispose(){generators++;}})});
 const failed=createPackingEnvironment({},scene,options(true));assert.equal(failed.enabled,false);assert.equal(scene.environment,null);assert.ok(scene.children.includes(floor));failed.dispose();failed.dispose();assert.deepEqual([rooms,generators,targets],[1,1,0]);
 const ready=createPackingEnvironment({},scene,options(false));assert.equal(ready.enabled,true);assert.equal(scene.environment.name,'environment');ready.dispose();ready.dispose();assert.equal(scene.environment,null);assert.deepEqual([rooms,generators,targets],[2,2,1]);
});
