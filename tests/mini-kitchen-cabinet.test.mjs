import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import * as THREE from 'three';
import {createMiniKitchen,miniKitchenAction,advanceMiniKitchen,kitchenCabinetMoving,kitchenStep} from '../lib/mini-kitchen-state.ts';
import {KITCHEN_CABINET_DOORS,KITCHEN_CABINET_FRONT,KITCHEN_CABINET_ITEMS,kitchenCabinetPoint,kitchenCabinetSupports} from '../lib/mini-kitchen-cabinet.mjs';
import {miniKitchenPose,KITCHEN_POINTS} from '../lib/mini-kitchen-scene.mjs';
import {createMiniKitchen3DModel} from '../lib/mini-kitchen-3d-model.mjs';
import {configureKitchenCamera,KITCHEN_3D_HOME} from '../lib/mini-kitchen-camera.mjs';
import {pickKitchenObject} from '../lib/mini-kitchen-3d.mjs';
import {createMiniKitchenFigure,kitchenFigureBox,kitchenFallbackAnchor} from '../lib/mini-kitchen-figure.mjs';
import {createColorfiguresIsometric} from '../lib/colorfigures-isometric.mjs';
const settle=s=>advanceMiniKitchen(s,0,true),act=(s,e)=>settle(miniKitchenAction(s,e));
const shown=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};

test('closed doors cover the full front opening with a fine centre reveal and no exposed top gap',()=>{
 const model=createMiniKitchen3DModel();try{model.setState(createMiniKitchen());
  for(const y of [4.6,8,20,32,47,60.5,61.5,62.5,76,92,108,119.4])for(const z of [11,14,42,74,77.8,79]){
   const ray=new THREE.Raycaster(new THREE.Vector3(90,y,z),new THREE.Vector3(-1,0,0)),hit=ray.intersectObject(model.root,true).find(h=>shown(h.object)&&!h.object.material.transparent);let action;for(let o=hit?.object;o;o=o.parent)if(o.userData.action){action=o.userData.action;break;}assert.equal(action,y<62?'cabinet-left':'cabinet-right',`Closed front is covered at y=${y}, z=${z}`);
  }
  const left=new THREE.Box3().setFromObject(model.parts.doors.left.getObjectByName('inset-door')),right=new THREE.Box3().setFromObject(model.parts.doors.right.getObjectByName('inset-door'));assert.ok(right.min.y-left.max.y>0&&right.min.y-left.max.y<.4,'Only a small cabinet seam remains');assert.ok(left.max.z>79&&right.max.z>79,'Both leaves reach the counter underside');
 }finally{model.dispose();}
});

test('independent reversible doors share the animation clock without advancing lessons or blocking emergency stop',()=>{
 let s=createMiniKitchen('simmer'),before=JSON.stringify(s),step=kitchenStep(s).event;
 s=miniKitchenAction(s,'cabinet-left');assert.equal(s.doors.left,0);assert.ok(kitchenCabinetMoving(s));assert.equal(JSON.parse(before).doors.leftOpen,false);
 s=advanceMiniKitchen(s,.1);const partial=s.doors.left;assert.ok(partial>0&&partial<1);s=miniKitchenAction(s,'cabinet-left');assert.equal(s.doors.left,partial);s=advanceMiniKitchen(s,.1);assert.equal(s.doors.left,0);assert.equal(s.doors.right,0);
 s=act(s,'cabinet-left');s=act(s,'cabinet-right');assert.equal(s.doors.left,1);assert.equal(s.doors.right,1);assert.equal(kitchenStep(s).event,step);assert.equal(s.power,2);
 s=act(s,'off');assert.equal(s.power,0);assert.equal(s.hot,true);assert.equal(s.doors.left,1);assert.equal(kitchenStep(s).event,step);
 let wipe=createMiniKitchen();wipe=miniKitchenAction(wipe,'cabinet-right');assert.match(miniKitchenAction(wipe,'wipe').feedback,/cánh tủ/);wipe=settle(wipe);wipe=miniKitchenAction(wipe,'wipe');assert.equal(wipe.motion.kind,'wipe');const held=miniKitchenAction(wipe,'cabinet-right');assert.equal(held.doors.rightOpen,true);assert.match(held.feedback,/khăn/);assert.deepEqual(miniKitchenPose(settle(wipe)).cloth,kitchenCabinetPoint('right',KITCHEN_POINTS.cloth,1));
});

test('native door faces and handles are real tap targets, contents are behind the closed fronts and on physical shelves',()=>{
 const model=createMiniKitchen3DModel(),camera=new THREE.OrthographicCamera(),ids=model.parts.stored.children.map(o=>o.uuid),resources=Object.values(model.resources).map(v=>v.length);let s=createMiniKitchen();
 try{
  assert.equal(model.parts.stored.children.length,8);model.setState(s);configureKitchenCamera(camera,{...KITCHEN_3D_HOME,yaw:0,pitch:.3},340,320,s);
  for(const side of ['left','right']){const p=model.targetPoint('cabinet-'+side).project(camera);assert.equal(pickKitchenObject(model,camera,p.x,p.y),'cabinet-'+side);assert.ok(model.parts.stored.children.filter(o=>o.userData.cabinetSide===side).every(o=>!o.visible));}
  for(const side of ['left','right'])s=act(s,'cabinet-'+side);model.setState(s);configureKitchenCamera(camera,{...KITCHEN_3D_HOME,yaw:0,pitch:.3},340,320,s);
  for(const side of ['left','right']){
   const spec=KITCHEN_CABINET_DOORS[side],point=model.targetPoint('cabinet-'+side);const expected=kitchenCabinetPoint(side,[KITCHEN_CABINET_FRONT.handleFront,spec.centre,68],1);point.toArray().forEach((n,i)=>assert.ok(Math.abs(n-expected[i])<1e-8));const p=point.clone().project(camera);assert.equal(pickKitchenObject(model,camera,p.x,p.y),'cabinet-'+side,'An opened handle remains tappable');
  }
  for(const item of KITCHEN_CABINET_ITEMS){const object=model.parts.stored.getObjectByName(item.id),b=new THREE.Box3().setFromObject(object);assert.ok(b.min.x>=4&&b.max.x<=50,item.id+' stays inside cabinet depth');const range=item.side==='left'?[5,59]:[65,119];assert.ok(b.min.y>=range[0]&&b.max.y<=range[1],item.id+' stays in its compartment');assert.ok(b.min.z>=12.8&&b.max.z<=76,item.id+' clears floor and top');assert.ok(b.max.z<=40.1||b.min.z>=41.5,item.id+' clears the middle shelf');}
  for(const target of [[32,20,48],[32,99,24]]){const p=new THREE.Vector3(...target).project(camera),ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(p.x,p.y),camera);const first=ray.intersectObject(model.root,true).find(h=>shown(h.object)&&!h.object.material.transparent);let inside=false;for(let o=first?.object;o;o=o.parent)if(o===model.parts.stored)inside=true;assert.ok(inside,'Opened cabinet reveals the actual stored meshes instead of a solid facade');}
  const cloth=miniKitchenPose(s).cloth;model.parts.cloth.position.toArray().forEach((v,i)=>assert.equal(v,cloth[i]));assert.equal(model.parts.doors.right.getObjectByName('towel-rail').parent,model.parts.doors.right);
  s=act(s,'cabinet-left');model.setState(s);assert.ok(model.parts.stored.children.filter(o=>o.userData.cabinetSide==='left').every(o=>!o.visible));assert.ok(model.parts.stored.children.filter(o=>o.userData.cabinetSide==='right').every(o=>o.visible));assert.deepEqual(model.parts.stored.children.map(o=>o.uuid),ids);assert.deepEqual(Object.values(model.resources).map(v=>v.length),resources);
 }finally{model.dispose();}
});

test('opening sweep fits mobile camera frames at every orbit without shrinking the original closed view',()=>{
 const model=createMiniKitchen3DModel(),camera=new THREE.OrthographicCamera(),closed=createMiniKitchen();try{
  const base=configureKitchenCamera(camera,KITCHEN_3D_HOME,340,320),same=configureKitchenCamera(camera,KITCHEN_3D_HOME,340,320,closed);assert.equal(base,same);
  for(const side of ['left','right','both'])for(const t of [0,.25,.5,.75,1]){const s={...closed,doors:{left:side==='right'?0:t,right:side==='left'?0:t,leftOpen:true,rightOpen:true}};model.setState(s);const spans=[];
   for(const [w,h]of [[280,320],[430,320]])for(let i=0;i<8;i++){
    spans.push(configureKitchenCamera(camera,{...KITCHEN_3D_HOME,yaw:i*Math.PI/4},w,h,s));
    for(const group of [model.parts.doors.left,model.parts.doors.right,model.parts.cloth])group.traverse(object=>{if(!object.isMesh)return;const a=object.geometry.attributes.position;for(let v=0;v<a.count;v++){const p=new THREE.Vector3().fromBufferAttribute(a,v).applyMatrix4(object.matrixWorld).project(camera);assert.ok(Math.abs(p.x)<=1.001&&Math.abs(p.y)<=1.001,'Moving door and attached cloth stay in frame');}});
   }for(let i=1;i<8;i++)assert.equal(spans[i],spans[0],'Orbit keeps scale fixed for the current opening');
   for(const [w,h]of [[280,320],[430,320]]){configureKitchenCamera(camera,{...KITCHEN_3D_HOME,yaw:0,pitch:.3,zoom:1.1},w,h,s);model.root.traverseVisible(object=>{if(!object.isMesh||object.isInstancedMesh)return;const a=object.geometry.attributes.position;for(let v=0;v<a.count;v++){const p=new THREE.Vector3().fromBufferAttribute(a,v).applyMatrix4(object.matrixWorld).project(camera);assert.ok(Math.abs(p.x)<=1&&Math.abs(p.y)<=1,'The closer cupboard preset still fits both door leaves');}});}
  }
 }finally{model.dispose();}
});

test('SVG cupboard geometry, clipping, door taps and letterboxed guides follow the same opening state',()=>{
 const figure=createMiniKitchenFigure(),iso=createColorfiguresIsometric({transform:([x,y,z])=>[x,124-y,z]});let s=createMiniKitchen();
 assert.equal(figure.viewBoxFor(s),figure.viewBox);assert.equal(parseHTML('<svg>'+figure.render(s)+'</svg>').document.querySelectorAll('[data-cabinet-item]').length,0);
 for(const t of [.25,.5,1]){s={...s,doors:{left:t,right:t,leftOpen:true,rightOpen:true}};const markup=figure.render(s,'cabinet-test'),{document}=parseHTML('<svg>'+markup+'</svg>'),box=kitchenFigureBox(s);assert.doesNotMatch(markup,/NaN|undefined|Infinity/);assert.equal(document.querySelectorAll('[data-cabinet-item]').length,8);for(const side of ['left','right'])assert.equal(document.querySelector('[data-kitchen-part="cabinet-'+side+'"]').getAttribute('data-kitchen-act'),'cabinet-'+side);for(const [,id]of markup.matchAll(/url\(#([^)]*)\)/g))assert.ok(document.getElementById(id));
  for(const p of kitchenCabinetSupports(s)){const [x,y]=iso.P(p);assert.ok(x>=box.x&&x<=box.x+box.width&&y>=box.y&&y<=box.y+box.height);}
  const anchor=figure.guideAnchor(s,'cloth'),point=iso.P(miniKitchenPose(s).cloth),placed=kitchenFallbackAnchor(anchor,340,320,s),scale=Math.min(340/box.width,320/box.height);assert.ok(Math.abs(placed.x-((340-box.width*scale)/2+(point[0]-box.x)*scale)/340*100)<1e-8);assert.ok(Math.abs(placed.y-((320-box.height*scale)/2+(point[1]-box.y)*scale)/320*100)<1e-8);
 }
});
