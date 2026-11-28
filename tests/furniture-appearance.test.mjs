import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {parseHTML} from 'linkedom';
import {normalizeFurnitureAppearance,furnitureTextureSvg,furnitureFaceSvg} from '../lib/furniture-appearance.mjs';
import {createFurniturePaint,furniturePrintGeometry} from '../lib/furniture-3d-paint.mjs';
import {createMiniKitchen3DModel} from '../lib/mini-kitchen-3d-model.mjs';
import {createMiniKitchen} from '../lib/mini-kitchen-state.ts';
import {createMiniKitchenFigure} from '../lib/mini-kitchen-figure.mjs';
import {createWardrobeModel} from '../lib/wardrobe-3d.mjs';
const settle=()=>new Promise(resolve=>setImmediate(resolve));
const texture=()=>{const t=new THREE.Texture();t.disposals=0;t.addEventListener('dispose',()=>t.disposals++);return t;};

test('surface artwork repeats square motifs and clips to projected physical door fronts',()=>{
  for(const type of ['kitchen','wardrobe']){
    assert.deepEqual(normalizeFurnitureAppearance(type,{colour:'bad',decoration:'bad'}),{colour:type==='kitchen'?'sage':'ivory',decoration:'plain'});
    const svg=furnitureTextureSvg(type,{colour:type==='kitchen'?'rose':'lilac',decoration:'flowers'});assert.doesNotMatch(svg,/undefined|NaN|Infinity/);assert.match(svg,type==='kitchen'?/viewBox="0 0 100 140"/:/viewBox="0 0 100 420"/);
    const markup=furnitureFaceSvg(type,{decoration:'checks'},[[10,20],[110,30],[40,220]],p=>p,'qa-'+type),{document}=parseHTML('<svg>'+markup+'</svg>');
    const matrix=document.querySelector('[data-furniture-print]').getAttribute('transform').match(/[-\d.]+/g).map(Number);assert.deepEqual(matrix.slice(0,2),[1,.1]);assert.equal(matrix[4],10);assert.equal(matrix[5],20);
    assert.equal(document.querySelector('clipPath').id,'qa-'+type);assert.equal(furnitureFaceSvg(type,{decoration:'plain'},[],x=>x,'none'),'');
  }
});
test('native UVs have outward normals and physical top-left orientation',()=>{
  for(const [points,normal]of [[[[5,0,10],[5,10,10],[5,0,0]],[1,0,0]],[[[0,-2,10],[10,-2,10],[0,-2,0]],[0,-1,0]]]){
    const g=furniturePrintGeometry(...points),p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;
    for(let i=0;i<n.count;i++)normal.forEach((v,k)=>assert.ok(Math.abs(n.array[i*3+k]-v)<1e-6));
    assert.deepEqual([p.getX(0),p.getY(0),p.getZ(0)],points[0]);assert.deepEqual([uv.getX(0),uv.getY(0)],[0,1]);g.dispose();
  }
});
test('an older decoded print cannot replace the selected one and cache resources are bounded',async()=>{
  const pending=[],ready=[],made=[],paint=createFurniturePaint('wardrobe',{onReady:()=>ready.push(true),makeTexture:svg=>new Promise(resolve=>pending.push({svg,resolve}))});
  const a={colour:'rose',decoration:'flowers'},b={colour:'sage',decoration:'checks'};
  assert.equal(paint.get(a),null);assert.equal(paint.get(b),null);await settle();
  const ta=texture(),tb=texture();made.push(ta,tb);pending[0].resolve(ta);await settle();assert.equal(ready.length,0);pending[1].resolve(tb);await settle();assert.equal(ready.length,1);assert.equal(paint.get(b).map,tb);assert.equal(paint.get(a).map,ta);
  for(const decoration of ['waves','y2k','confetti']){paint.get({colour:'sky',decoration});await settle();const t=texture();made.push(t);pending.at(-1).resolve(t);await settle();}
  assert.equal(made.filter(t=>!t.disposals).length,3);assert.equal(paint.get({decoration:'plain'}),null);
  paint.dispose();paint.dispose();assert.ok(made.every(t=>t.disposals===1));
});
test('disposing while a print is decoding releases the late texture without invalidating a removed view',async()=>{
  let resolve,invalidations=0;const paint=createFurniturePaint('kitchen',{onReady:()=>invalidations++,makeTexture:()=>new Promise(done=>resolve=done)});
  paint.get({decoration:'flowers'});await settle();paint.dispose();const t=texture();resolve(t);await settle();assert.equal(t.disposals,1);assert.equal(invalidations,0);assert.equal(paint.get({decoration:'flowers'}),null);
});
test('cabinet art is attached to hinged doors, ordinary mini-app defaults stay plain, and resources dispose once',()=>{
  for(const [id,model,frame]of [['kitchen',createMiniKitchen3DModel(),createMiniKitchen()],['wardrobe',createWardrobeModel(),{open:.45}]]){
    try{
      model.setState(frame);const prints=[];model.root.traverse(o=>{if(o.name.startsWith(id==='kitchen'?'cabinet-decoration-':'wardrobe-decoration-'))prints.push(o);});assert.equal(prints.length,2);assert.ok(prints.every(o=>!o.visible&&o.parent!==model.root));
      const original=prints[0].material.color.getHexString();model.setState({...frame,colour:id==='kitchen'?'rose':undefined,appearance:{colour:'rose',decoration:'plain'}});assert.notEqual(prints[0].material.color.getHexString(),original);
      model.setState(frame);assert.equal(prints[0].material.color.getHexString(),original);
      let disposals=0;for(const mesh of prints)mesh.geometry.addEventListener('dispose',()=>disposals++);model.dispose();model.dispose();assert.equal(disposals,2);
    }finally{model.dispose();}
  }
});
test('SVG kitchen prints stay on both closed and open doors without covering the handle',()=>{
  const figure=createMiniKitchenFigure();for(const open of [0,.5,1]){
    const markup=figure.render({...createMiniKitchen(),appearance:{colour:'sage',decoration:'flowers'},doors:{left:open,right:open}},'kitchen-art');assert.doesNotMatch(markup,/NaN|Infinity/);
    const {document}=parseHTML('<svg>'+markup+'</svg>');assert.equal(document.querySelectorAll('[data-furniture-print]').length,2);
    for(const print of document.querySelectorAll('[data-furniture-print]'))assert.ok(print.nextElementSibling,'Hardware is drawn over the decoration');
  }
});
