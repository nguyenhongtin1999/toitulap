import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {createMiniFridge,miniFridgeAction,advanceMiniFridge,fridgeBusy,fridgeStep} from '../lib/mini-fridge-state.ts';
import {createMiniFridge3DModel} from '../lib/mini-fridge-3d-model.mjs';
import {configureMiniFridgeCamera,MINI_FRIDGE_3D_HOME} from '../lib/mini-fridge-3d-camera.mjs';
import {pickMiniFridge3DObject} from '../lib/mini-fridge-3d-renderer.mjs';
import {createMiniFridgeFigure} from '../lib/mini-fridge-figure.mjs';
import {parseHTML} from 'linkedom';
const finish=s=>advanceMiniFridge(s,0,true),frame=s=>({...s,colour:'sky'});
const digest=a=>createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex');
// Captured from the actual v399 meshes before any refrigerator edits. Root placement is excluded.
function foodSignature(group){
 const nodes=[];group.traverse(o=>{
  const n={name:o.name,type:o.type,...(o===group?{}:{position:o.position.toArray(),quaternion:o.quaternion.toArray(),scale:o.scale.toArray()})};
  if(o.geometry){n.attributes=Object.fromEntries(Object.entries(o.geometry.attributes).map(([k,a])=>[k,digest(a.array)]));n.index=o.geometry.index?Array.from(o.geometry.index.array):null;}
  if(o.material){const m=o.material;n.material={color:m.color?.getHexString(),roughness:m.roughness,metalness:m.metalness,opacity:m.opacity,transparent:m.transparent,depthWrite:m.depthWrite,side:m.side,clearcoat:m.clearcoat,bumpScale:m.bumpScale,bump:m.bumpMap?.image?.data?digest(m.bumpMap.image.data):null};}
  if(o.isInstancedMesh){n.count=o.count;n.instances=Array.from(o.instanceMatrix.array);n.colours=o.instanceColor?Array.from(o.instanceColor.array):null;}nodes.push(n);
 });return createHash('sha256').update(JSON.stringify(nodes)).digest('hex');
}

test('the fish, both rice boxes and vegetable box retain the exact v399 geometry, lids, labels, colours, textures and instancing',async()=>{
 const expected=JSON.parse(await readFile(new URL('./fixtures/mini-fridge-v399-food.json',import.meta.url),'utf8')),model=createMiniFridge3DModel(),s=createMiniFridge();s.items=s.items.map(i=>({...i,covered:true}));model.setState(frame(s));
 for(const [id,value]of Object.entries(expected))assert.equal(foodSignature(model.foods.get(id).group),value,id+' must remain the v399 asset');model.dispose();
});

test('both real handles are on the left from the front, each has a right hinge and each native ray opens its own door',()=>{
 const model=createMiniFridge3DModel(),camera=new THREE.OrthographicCamera(),s=createMiniFridge();model.setState(frame(s));configureMiniFridgeCamera(camera,{...MINI_FRIDGE_3D_HOME,yaw:0,pitch:.12},360,350);
 const centre=new THREE.Vector3(54,23,43).project(camera);
 for(const [hinge,name,action]of [[model.door,'brushed-handle','door'],[model.freezerDoor,'freezer-handle','freezer']]){
  assert.equal(hinge.position.y,46);const handle=hinge.getObjectByName(name);assert.ok(handle);const p=new THREE.Box3().setFromObject(handle).getCenter(new THREE.Vector3()).project(camera);assert.ok(p.x<centre.x-.08,'The grip is visually to the left, not just named left');assert.equal(pickMiniFridge3DObject(model,camera,p.x,p.y),action);
  const distance=handle.getWorldPosition(new THREE.Vector3()).distanceTo(hinge.position);
  for(const progress of [0,.3,.7,1]){model.setState(frame({...s,[action==='door'?'door':'freezer']:progress}));assert.ok(Math.abs(handle.getWorldPosition(new THREE.Vector3()).distanceTo(hinge.position)-distance)<1e-5);}
  model.setState(frame(s));
 }
 const crown=model.root.getObjectByName('soft-crowned-door');crown.geometry.computeBoundingBox();assert.ok(crown.geometry.boundingBox.max.x-crown.geometry.boundingBox.min.x>.6,'The front is curved geometry');assert.equal(model.root.getObjectByName('freezer-ice-tray').children.filter(o=>o.name==='ice-cube').length,8);model.dispose();
});

test('the upper door animates and reverses independently, never reveals the lower food and never advances a lower-door lesson',()=>{
 let s=createMiniFridge('store'),items=JSON.stringify(s.items);s=miniFridgeAction(s,'freezer');s=advanceMiniFridge(s,.1);assert.ok(s.freezer>0&&s.freezer<1);assert.equal(s.door,0);assert.equal(fridgeStep(s).event,'door:open');const held=s.freezer;s=miniFridgeAction(s,'freezer');assert.equal(s.freezer,held);s=finish(s);assert.equal(s.freezer,0);assert.ok(!fridgeBusy(s));assert.equal(JSON.stringify(s.items),items);
 s=finish(miniFridgeAction(s,'freezer'));assert.equal(s.freezer,1);assert.equal(s.door,0);s=finish(miniFridgeAction(s,'door'));assert.equal(s.freezer,1);assert.equal(s.door,1);assert.equal(fridgeStep(s).event,'select:fish');s=finish(miniFridgeAction(s,'freezer'));assert.equal(s.freezer,0);assert.equal(s.door,1);
 const model=createMiniFridge3DModel(),camera=new THREE.OrthographicCamera();model.setState(frame({...s,door:0,target:0,freezer:1,freezerTarget:1}));configureMiniFridgeCamera(camera,{...MINI_FRIDGE_3D_HOME,yaw:0,pitch:.12},360,350);const p=new THREE.Vector3(36,12,46).project(camera);assert.equal(pickMiniFridge3DObject(model,camera,p.x,p.y),'door','Opening the freezer cannot select a food through the closed lower door');model.dispose();
});

test('closed inner-door shelves clear every v399 sample and a solid divider separates the two cavities',()=>{
 const model=createMiniFridge3DModel(),s=createMiniFridge('first');s.selected='';model.setState(frame(s));const bin=new THREE.Box3().setFromObject(model.door.getObjectByName('door-bin-floor'));
 for(const f of model.foods.values()){const box=new THREE.Box3();f.group.traverseVisible(o=>{if(o.isMesh){o.geometry.computeBoundingBox();box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));}});assert.ok(box.max.x<bin.min.x-.2,'A stored sample does not intersect the closed door bin');}
 const divider=new THREE.Box3().setFromObject(model.root.getObjectByName('freezer-divider'));assert.ok(divider.max.z-divider.min.z>=3.9);assert.ok(divider.min.z>57.7);model.dispose();
});

test('closed moulded door liners fit between the real inner walls and compartment floors and roofs',()=>{
 const model=createMiniFridge3DModel();model.setState(frame(createMiniFridge()));
 for(const [name,minz,maxz]of [['lower-liner',9,58.8],['freezer-liner',63,82.2]]){const box=new THREE.Box3().setFromObject(model.root.getObjectByName(name));assert.ok(box.min.y>4.6&&box.max.y<41.4);assert.ok(box.min.z>minz&&box.max.z<maxz,name+' cannot pass through the shell insulation');}model.dispose();
});

test('both opaque exterior side walls remain enamel and closed doors block stored food throughout an orbit',()=>{
 const model=createMiniFridge3DModel(),s=createMiniFridge('first'),camera=new THREE.OrthographicCamera();model.setState(frame(s));
 for(const [origin,direction]of [[[25,-100,45],[0,1,0]],[[25,150,45],[0,-1,0]]]){const ray=new THREE.Raycaster(new THREE.Vector3(...origin),new THREE.Vector3(...direction)),hit=ray.intersectObject(model.root,true)[0];assert.equal(hit.object.name,'continuous-enamel-shell');assert.equal(hit.object.material.color.getHexString(),'9abfd2');}
 for(const [direction,name]of [[[0,-1,0],'left-inner-liner'],[[0,1,0],'right-inner-liner']]){const ray=new THREE.Raycaster(new THREE.Vector3(25,23,35),new THREE.Vector3(...direction)),hit=ray.intersectObject(model.root,true)[0];assert.equal(hit.object.name,name,'The inner cream liner covers the enamel inside the cavity');assert.equal(hit.object.material.color.getHexString(),'eeeae0');}
 for(const food of model.foods.values())for(let i=0;i<16;i++){configureMiniFridgeCamera(camera,{...MINI_FRIDGE_3D_HOME,yaw:i*Math.PI/8},360,350);const p=food.group.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0,0,3.6)).project(camera),action=pickMiniFridge3DObject(model,camera,p.x,p.y);assert.ok(!action?.startsWith('select:'),'An opaque closed appliance cannot expose a sample through its exterior');}model.dispose();
});

test('fallback art keeps both separately labelled door taps and one copy of each retained sample in every pose',()=>{
 const figure=createMiniFridgeFigure();for(const door of [0,.4,1])for(const freezer of [0,.5,1]){
  const state={...createMiniFridge(),door,freezer},markup=figure.render(state,'two-door'),{document}=parseHTML('<svg>'+markup+'</svg>');assert.doesNotMatch(markup,/NaN|undefined|Infinity/);assert.equal(document.querySelectorAll('[data-fridge-act="door"]').length,1);assert.equal(document.querySelectorAll('[data-fridge-act="freezer"]').length,1);assert.equal(document.querySelectorAll('[data-fridge-act^="select:"]').length,4);
 }
});
