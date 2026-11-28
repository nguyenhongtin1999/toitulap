import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {PACKING_CASE_APPEARANCE_DEFAULT,PACKING_CASE_APPEARANCE_KEY,PACKING_CASE_COLOURS,PACKING_CASE_DECORATIONS,normalizePackingCaseAppearance,packingCaseTextureSvg} from '../lib/packing-case-appearance.mjs';
import {LAUNDRY_MACHINE_APPEARANCE_KEY,LAUNDRY_MACHINE_COLOURS,LAUNDRY_MACHINE_DECORATIONS} from '../lib/laundry-machine-appearance.mjs';
import {createPacking3DModel} from '../lib/packing-3d-model.mjs';
import {createPackingFigure} from '../lib/packing-figure.mjs';
import {createPackingCasePaint} from '../lib/packing-3d-case-paint.mjs';
const packing={items:[{id:'tops',title:'Áo thun',state:'PACKED',quantity:3,active:true,round:1}]},frame={packing,laid:1,open:1,zone:'all',flight:null};

test('the suitcase retains its original ivory, includes every washer colour/style, and validates cosmetic IDs independently',()=>{
 assert.equal(PACKING_CASE_COLOURS.length,12);assert.equal(new Set(PACKING_CASE_COLOURS.map(c=>c.id)).size,12);assert.equal(PACKING_CASE_DECORATIONS.length,6);
 for(const c of LAUNDRY_MACHINE_COLOURS)assert.ok(PACKING_CASE_COLOURS.some(v=>v.id===c.id&&v.m===c.m));assert.deepEqual(PACKING_CASE_DECORATIONS,LAUNDRY_MACHINE_DECORATIONS);assert.notEqual(PACKING_CASE_APPEARANCE_KEY,LAUNDRY_MACHINE_APPEARANCE_KEY);
 for(const value of [null,[],{colour:'red',decoration:'<script>'},{colour:'../gold',decoration:'https://example.com'}])assert.deepEqual(normalizePackingCaseAppearance(value),PACKING_CASE_APPEARANCE_DEFAULT);
});

test('all 72 looks produce local artwork and the corresponding current SVG fallback, with gold/silver highlights',()=>{
 const figure=createPackingFigure();for(const colour of PACKING_CASE_COLOURS)for(const decoration of PACKING_CASE_DECORATIONS){const appearance={colour:colour.id,decoration:decoration.id},svg=packingCaseTextureSvg(appearance),fallback=figure.render({packing:{items:[]},laid:0,open:0,appearance},'style-'+colour.id+'-'+decoration.id);
  assert.match(svg,/viewBox="0 0 100 136"/);assert.ok(svg.includes('fill="'+colour.m+'"'));assert.doesNotMatch(svg,/<script|<foreignObject|href=|https?:\/\/(?!www.w3.org)/);assert.ok(svg.length<25000);assert.match(fallback,new RegExp('data-case-colour="'+colour.id+'"'));assert.match(fallback,new RegExp('data-case-pattern="'+decoration.id+'"'));
  if(decoration.id!=='plain'||colour.finish==='metallic')assert.match(fallback,/data-case-decoration=/);if(colour.finish==='metallic')assert.match(svg,/data-metal-glints="true"/);
 }
});

test('paint follows both continuous moulded faces without rebuilding contents, inventory or physical state',()=>{
 const model=createPacking3DModel(),saved=JSON.stringify(packing);model.setState(frame);const item=model.root.getObjectByName('item:clothes'),body=model.physics.records.get('clothes').body,texture=new THREE.DataTexture(new Uint8Array([255,0,255,255]),1,1);texture.needsUpdate=true;
 model.setState({...frame,appearance:{colour:'gold',decoration:'flowers'}});model.setAppearance({colour:'gold',decoration:'flowers'},texture);const printed=[],sides=[];model.root.traverse(o=>{if(o.userData.caseSurface==='printed')printed.push(o);if(o.userData.caseSurface==='side')sides.push(o);});assert.equal(printed.length,2);assert.equal(sides.length,2);
 for(const object of printed){assert.equal(object.material.map,texture);assert.ok(object.material.metalness>.7);const p=object.geometry.attributes.position,uv=object.geometry.attributes.uv;for(let i=0;i<p.count;i+=Math.max(1,Math.floor(p.count/30))){const at=new THREE.Vector3().fromBufferAttribute(p,i).applyMatrix4(object.matrix);assert.ok(Math.abs(uv.getX(i)-at.x/36)<1e-6);assert.ok(Math.abs(uv.getY(i)-(1-at.y/49))<1e-6);}}
 model.setState({...frame,appearance:{colour:'rose',decoration:'plain'}});assert.notEqual(printed[0].material.map,texture);assert.equal(printed[0].material.metalness,0);assert.equal(model.root.getObjectByName('item:clothes'),item);assert.equal(model.physics.records.get('clothes').body,body);assert.equal(JSON.stringify(packing),saved);let released=0;texture.addEventListener('dispose',()=>released++);model.dispose();assert.equal(released,0,'External texture is owned by the renderer cache');texture.dispose();assert.equal(released,1);
});

const turn=()=>new Promise(resolve=>setImmediate(resolve));
test('late pattern decodes never override the current selection; the cache is bounded and disposal releases every image once',async()=>{
 const jobs=[],textures=[];let ready=0;const cache=createPackingCasePaint({makeTexture:svg=>new Promise(resolve=>jobs.push({svg,resolve})),onReady:()=>ready++});
 assert.equal(cache.get({colour:'ivory',decoration:'plain'}),null);assert.equal(jobs.length,0);
 const a={colour:'mint',decoration:'flowers'},b={colour:'rose',decoration:'y2k'};cache.get(a);cache.get(a);cache.get(b);await turn();assert.equal(jobs.length,2);
 const make=()=>{const t=new THREE.Texture();t.userData.disposed=0;t.addEventListener('dispose',()=>t.userData.disposed++);textures.push(t);return t;};
 const tb=make(),ta=make();jobs[1].resolve(tb);await turn();assert.equal(ready,1);jobs[0].resolve(ta);await turn();assert.equal(ready,1);assert.equal(cache.get(b),tb);
 for(const look of [{colour:'gold',decoration:'plain'},{colour:'silver',decoration:'checks'},{colour:'lilac',decoration:'waves'}]){cache.get(look);await turn();jobs.at(-1).resolve(make());await turn();assert.ok(cache.size<=3);}
 cache.get({colour:'coral',decoration:'confetti'});await turn();const late=make();cache.dispose();cache.dispose();jobs.at(-1).resolve(late);await turn();assert.equal(cache.size,0);for(const t of textures)assert.equal(t.userData.disposed,1);
});

test('a failed image is not retried on every physics frame; choosing it again after another style permits a retry',async()=>{
 let requests=0;const cache=createPackingCasePaint({makeTexture:()=>{requests++;return Promise.reject(Error('decode failed'));}}),look={colour:'mint',decoration:'flowers'};cache.get(look);await turn();for(let i=0;i<80;i++)cache.get(look);await turn();assert.equal(requests,1);cache.get(PACKING_CASE_APPEARANCE_DEFAULT);cache.get(look);await turn();assert.equal(requests,2);cache.dispose();
});
