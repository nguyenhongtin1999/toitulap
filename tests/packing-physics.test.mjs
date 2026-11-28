import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import * as THREE from 'three';
import {createPackingPhysics,packingPhysicsProfile,packingRealisticPlacement} from '../lib/packing-3d-physics.mjs';
import {createPacking3DModel} from '../lib/packing-3d-model.mjs';
import {packingFigureView} from '../lib/packing-figure-state.mjs';
import {PACKING_ITEM_SHAPES} from '../lib/packing-figure-layout.mjs';
import {PACKING_CASE_PREVIEW_IMAGE} from '../lib/packing-visuals.mjs';
const titles=['Áo thun','Quần jean','Đồ lót','Đồ ngủ','Áo khoác','Túi đồ đã mặc','Điện thoại','Laptop','Hộ chiếu','Ví tiền','Chìa khóa','Cáp USB','Bình nước','Cây dù','Bàn chải','Bộ đồ dùng','Mỹ phẩm','Sách','Giày thể thao','Túi phụ kiện'];
const inventory=titles.map((title,i)=>({id:'custom-'+i,title,state:'PACKED',quantity:3,active:true,round:1,note:'Giữ ghi chú'}));
const frame=packing=>({packing,laid:1,open:1,zone:'all',flight:null});
function finish(model){for(let i=0;i<900;i++)if(!model.step(1/90))return i/90;assert.fail('Simulation did not sleep after ten seconds');}

test('free fall uses metres, seconds and gravity independently of item mass, before contact',()=>{
 const physics=createPackingPhysics(),p={kind:'phone',half:'base',x:10,y:12,z:4.65,scale:1,turn:0};physics.release('a',p,PACKING_ITEM_SHAPES.phone,[10,12,22]);physics.release('b',{...p,kind:'laptop'},PACKING_ITEM_SHAPES.laptop,[26,34,22]);
 const za=physics.snapshot('a').position[2],zb=physics.snapshot('b').position[2];for(let i=0;i<5;i++)physics.step(1/90);const a=physics.snapshot('a'),b=physics.snapshot('b');assert.ok(za-a.position[2]>.9&&za-a.position[2]<2.2);assert.ok(Math.abs((za-a.position[2])-(zb-b.position[2]))<.05);assert.ok(Math.abs(a.velocity[2]-(-9.81*5/90-.02))<.02);assert.ok(packingPhysicsProfile('laptop').mass>packingPhysicsProfile('phone').mass*4);physics.dispose();assert.equal(physics.world.bodies.length,0);
});

test('both clamshell halves contain dropped goods; contact friction stops movement and large frame deltas cannot tunnel through the floor',()=>{
 for(const half of ['base','lid']){
  const physics=createPackingPhysics(),p={kind:'phone',half,x:10,y:12,z:4.65,scale:1,turn:0};physics.release('drop',p,PACKING_ITEM_SHAPES.phone,[(half==='lid'?-1:1)*10,12,22]);
  for(let i=0;i<120;i++)physics.step(i%2?.016:2);
  physics.nudge();for(let i=0;i<400;i++)physics.step(1/90);const s=physics.snapshot('drop');assert.ok(s.position[2]>2.5&&s.position[2]<3);assert.ok(s.position[0]*(half==='lid'?-1:1)>4);assert.equal(physics.moving,false);assert.ok(Math.hypot(...s.velocity)<.001);physics.dispose();
 }
});

test('all twenty item types settle inside the suitcase, survive nudge and retain the same physical pose across selection and closing',()=>{
 const packing={title:'Chuyến đi',items:inventory},saved=JSON.stringify(packing),model=createPacking3DModel();model.setState(frame(packing));assert.equal(model.physics.records.size,20);finish(model);assert.equal(model.nudge(),true);finish(model);
 for(const [kind,r] of model.physics.records){const s=model.physics.snapshot(kind);assert.ok(s.position.every(Number.isFinite));assert.ok(Math.abs(s.position[0])<34);assert.ok(s.position[1]>2&&s.position[1]<47);assert.ok(s.position[2]+r.height<12.3,'No item protrudes beyond its rim');}
 const snapshot=JSON.stringify([...model.physics.records.keys()].map(k=>model.physics.snapshot(k)));model.setState({...frame(packing),selectedId:inventory[3].id,zone:'clothes'});assert.equal(JSON.stringify([...model.physics.records.keys()].map(k=>model.physics.snapshot(k))),snapshot,'Selecting a rail item cannot reset the physics');
 model.setState({...frame(packing),open:.3});model.setState({...frame(packing),open:0,laid:0});assert.equal(model.nudge(),false);assert.equal(JSON.stringify(packing),saved);model.dispose();
});

test('landing cloth actually deforms its mesh then recovers; its independent vertices cannot deform the waiting item',()=>{
 const packing={items:inventory.filter(i=>i.title==='Áo thun')},view=packingFigureView(packing),item=view.items[0],model=createPacking3DModel(),f={...frame(packing),flight:{id:item.id,progress:.65,fromPacked:false,placement:view.placements[0],slot:0,sceneKey:'test'}};model.setState(f);
 const object=model.root.getObjectByName('item:clothes'),soft=[];object.traverse(o=>{if(o.userData.soft)soft.push(o);});assert.ok(soft.length>2);let maxCompression=0;
 for(let i=0;i<130;i++){model.step(1/90);for(const o of soft)maxCompression=Math.max(maxCompression,Math.abs(o.userData.soft.compression));}
 assert.ok(maxCompression>.01,'A real landing must change vertices, not just move a rigid illustration');finish(model);for(const o of soft)assert.ok(Math.abs(o.userData.soft.compression)<.001);
 const waiting=model.itemObject({...item,id:'other'});const meshes=[];waiting.traverse(o=>{if(o.userData.soft)meshes.push(o);});assert.notEqual(meshes[0].geometry,soft[0].geometry);assert.deepEqual(meshes[0].geometry.attributes.position.array,meshes[0].userData.soft.rest);model.dispose();
});

test('suspension settles ongoing physics and resets elastic surfaces; a new trip does not inherit old item positions',()=>{
 const packing={title:'Một',items:inventory.filter(i=>i.title==='Áo thun')},model=createPacking3DModel();model.setState(frame(packing));model.nudge();model.step(.02);model.settle();assert.equal(model.moving,false);
 const old=model.physics.records.get('clothes').body;model.setState(frame({...packing,title:'Hai'}));assert.notEqual(model.physics.records.get('clothes').body,old);model.settle();assert.equal(model.moving,false);model.dispose();assert.equal(model.physics.world.bodies.length,0);
});

test('every selectable kind and the welcome suitcase have nonempty transparent mesh-derived PNG previews',async()=>{
 const files=[...Object.keys(PACKING_ITEM_SHAPES),'documents-id'].map(kind=>'/packing-items/realistic-v2/'+kind+'.png').concat(PACKING_CASE_PREVIEW_IMAGE);
 for(const path of files){const file=new URL('../public'+path,import.meta.url),data=await readFile(file);assert.deepEqual([...data.subarray(0,8)],[137,80,78,71,13,10,26,10]);assert.equal(data[25],6,'RGBA preserves transparency in both themes');assert.ok((await stat(file)).size>500);}
});
