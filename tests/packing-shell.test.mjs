import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createPacking3DModel} from '../lib/packing-3d-model.mjs';
import {packingShellHeight,PACKING_SHELL_FLUTES} from '../lib/packing-case-shell.mjs';
import {createPackingFigure} from '../lib/packing-figure.mjs';

test('the mould blends its flutes into the ends, keeps every corner smooth and never crosses the lining',()=>{
 for(const rear of [false,true]){
  for(const x of [1.4,4.8,7.2,10.4,18,25.6,28.8,31.2,34.6])for(let y=5;y<=44;y+=.1){
   const z=packingShellHeight(x,y,rear);assert.ok(z>1.2&&z<=2.04);assert.ok(Math.abs(z-packingShellHeight(x,y+.001,rear))<.001,'No step at the flute ends or rail recesses');
  }
  for(const x of PACKING_SHELL_FLUTES)assert.ok(packingShellHeight(x,24,rear)<packingShellHeight(x+2.3,24,rear)-.25,'The actual surface has rounded flutes, rather than a flat painted stripe');
 }
 const model=createPacking3DModel();
 for(const name of ['front-moulded-shell','rear-moulded-shell']){
  const face=model.root.getObjectByName(name),p=face.geometry.attributes.position,n=face.geometry.attributes.normal;assert.ok(face.geometry.index.count<40000,'Bounded mobile mesh');
  for(let i=0;i<p.count;i++){assert.ok(Number.isFinite(n.getX(i)+n.getY(i)+n.getZ(i)));assert.ok(n.getZ(i)<0,'Every outer cap normal faces out of the same shell');assert.ok(p.getZ(i)<4.4,'The cap never enters the packing floor');}
 }
 const sleeve=model.body.children.filter(o=>o.name==='handle-sleeve'),rails=model.body.children.filter(o=>o.name==='telescopic-rail');assert.equal(sleeve.length,2);assert.equal(rails.length,2);
 for(let i=0;i<2;i++){const a=new THREE.Box3().setFromObject(sleeve[i]),b=new THREE.Box3().setFromObject(rails[i]);assert.ok(a.intersectsBox(b),'Telescopic tube physically enters its sleeve');}
 model.dispose();
});

test('the fallback uses the same five vertical flutes, scoped shading, and current shape in every pose',()=>{
 const figure=createPackingFigure();
 for(const [laid,open] of [[0,0],[.5,0],[1,0],[1,.5],[1,1]]){
  const svg=figure.render({packing:{items:[]},laid,open},'sculpted-case');assert.match(svg,/data-visual-revision="sculpted-v3"/);assert.doesNotMatch(svg,/NaN|Infinity|undefined/);
  if(open===0)assert.match(svg,/data-flute-count="5"/);
  const ids=[...svg.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);for(const m of svg.matchAll(/url\(#([^)]+)\)/g))assert.ok(ids.includes(m[1]));
 }
});
