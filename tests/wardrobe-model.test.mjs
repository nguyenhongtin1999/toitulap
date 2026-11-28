import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import {CLOTHING_PIECES} from '../content/clothing-catalog.ts';
import {wardrobeModelItems,wardrobeModelPage,wardrobeModelDisplay,WARDROBE_HOME} from '../lib/wardrobe-model-state.mjs';
import {createWardrobeModel,configureWardrobeCamera} from '../lib/wardrobe-3d.mjs';

test('the preview reads only declared wardrobe states and labels demonstration clothes without claiming ownership',()=>{
 const before=JSON.stringify(CLOTHING_PIECES),empty=wardrobeModelItems(CLOTHING_PIECES,{});assert.equal(empty.demo,true);assert.equal(empty.ready,0);assert.equal(empty.laundry,0);assert.equal(empty.items.length,7);assert.ok(empty.items.every(p=>p.demo));
 const states={'shirt-blue':'ready','dress-blue':'laundry','bag-none':'ready',unknown:'ready'},source=wardrobeModelItems(CLOTHING_PIECES,states);assert.equal(source.demo,false);assert.equal(source.ready,1);assert.equal(source.laundry,1);assert.equal(source.items.length,2);assert.equal(wardrobeModelDisplay(source.items).find(p=>p.id==='dress-blue').zone,'basket');assert.equal(JSON.stringify(CLOTHING_PIECES),before);assert.equal(states['shirt-blue'],'ready');
});
test('the item browser reaches every source item while each compartment remains bounded and the selected item is shown',()=>{
 const catalog=Array.from({length:120},(_,i)=>({...CLOTHING_PIECES[0],id:'own-'+i})),states=Object.fromEntries(catalog.map(p=>[p.id,'ready'])),source=wardrobeModelItems(catalog,states),seen=[];
 for(let i=0;i<40;i++)seen.push(...wardrobeModelPage(source.items,'ready',i).items.map(p=>p.id));assert.deepEqual(seen,catalog.map(p=>p.id));const display=wardrobeModelDisplay(source.items,'own-119');assert.equal(display.length,3);assert.ok(display.some(p=>p.id==='own-119'));assert.equal(wardrobeModelPage(source.items,'ready',999).page,39);assert.equal(wardrobeModelPage(source.items,'laundry',999).page,0);
});
test('hinged doors and full drawers move coherently, clothes stay source-backed, and all camera directions fit the cabinet',()=>{
 const source=wardrobeModelItems(CLOTHING_PIECES,{}),model=createWardrobeModel(),camera=new THREE.OrthographicCamera();
 const hit=()=>{const target=new THREE.Box3().setFromObject(model.root.getObjectByName('wardrobe-item:shirt-blue')).getCenter(new THREE.Vector3()).project(camera),ray=new THREE.Raycaster(),meshes=[];model.root.traverseVisible(o=>{if(o.isMesh)meshes.push(o);});ray.setFromCamera(new THREE.Vector2(target.x,target.y),camera);for(let o=ray.intersectObjects(meshes,false)[0]?.object;o;o=o.parent)if(o.userData.action)return o.userData.action;return null;};
 model.setState({items:source.items,open:0});configureWardrobeCamera(camera,{...WARDROBE_HOME,yaw:Math.PI*1.5},340,340);assert.equal(hit()?.door,true,'Closed furniture must block a garment tap');model.setState({items:source.items,open:1});assert.equal(hit()?.item,'shirt-blue','Opening exposes the actual selectable garment');
 const frame={items:source.items,selectedId:'trouser-navy',open:0,drawers:[0,0]};model.setState(frame);const garment=model.root.getObjectByName('wardrobe-item:trouser-navy'),before=garment.position.y;model.setState({...frame,open:1,drawers:[1,1]});assert.ok(model.doorLeft.rotation.z< -2);assert.ok(model.doorRight.rotation.z>2);assert.equal(garment.position.y-before,model.drawers[0].position.y);assert.equal(model.inventory.children.length,source.items.length);
 let vertices=0;model.root.traverse(o=>{if(o.isMesh){vertices+=o.geometry.attributes.position.count;const p=o.geometry.attributes.position,n=o.geometry.attributes.normal;for(let i=0;i<p.count;i+=Math.max(1,Math.floor(p.count/12)))assert.ok(Number.isFinite(p.getX(i)+p.getY(i)+p.getZ(i)+n.getX(i)));}});assert.ok(vertices<220000,'Bounded mesh cost for mobile');
 for(const open of [0,.5,1])for(let yaw=0;yaw<Math.PI*2;yaw+=Math.PI/4){model.setState({...frame,open});configureWardrobeCamera(camera,{...WARDROBE_HOME,yaw},340,340);model.root.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position;for(let i=0;i<p.count;i+=Math.max(1,Math.floor(p.count/16))){const q=new THREE.Vector3().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).project(camera);assert.ok(Math.abs(q.x)<1&&Math.abs(q.y)<1,'An unzoomed orbit must fit a real solid part');}});}
 const resources=new Set();model.root.traverse(o=>{if(o.geometry)resources.add(o.geometry);if(o.material){resources.add(o.material);if(o.material.map)resources.add(o.material.map);}});let count=0;resources.forEach(r=>r.addEventListener('dispose',()=>count++));model.dispose();assert.equal(count,resources.size);model.dispose();assert.equal(count,resources.size);
});
test('real React controls keep hardware separate from saves, use existing actions and survive context loss',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('wardrobe-test-',runtime));
 try{const file=dir+'/smoke.mjs';await build({entryPoints:[new URL('./wardrobe-ui-smoke.tsx',import.meta.url).pathname],outfile:file,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning',plugins:[{name:'gpu-boundary-only',setup(b){b.onResolve({filter:/wardrobe-3d\.mjs$/},args=>args.importer.endsWith('clothing-wardrobe-model.tsx')?{path:new URL('./wardrobe-ui-fixture.mjs',import.meta.url).pathname}:undefined);}}]});const r=await promisify(execFile)(process.execPath,[file],{cwd:new URL('../',import.meta.url),maxBuffer:2*1024*1024});console.log(r.stdout.trim());}finally{await rm(dir,{recursive:true,force:true});}
});
test('the new styles affect only the added card, with no separate inventory or remote model assets',async()=>{
 const css=await readFile(new URL('../components/clothing-wardrobe-model.css',import.meta.url),'utf8'),component=await readFile(new URL('../components/clothing-wardrobe-model.tsx',import.meta.url),'utf8'),state=await readFile(new URL('../lib/wardrobe-model-state.mjs',import.meta.url),'utf8');for(const rule of css.matchAll(/^([^@/\n][^{]+)\{/gm))assert.ok(rule[1].includes('.wardrobe-figure'));assert.doesNotMatch(component+state,/localStorage|sessionStorage|setInterval|fetch\(/);assert.match(css,/prefers-reduced-motion/);
});
