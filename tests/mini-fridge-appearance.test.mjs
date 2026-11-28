import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {parseHTML} from 'linkedom';
import {MINI_FRIDGE_COLOURS,MINI_FRIDGE_DECORATIONS,normalizeMiniFridgeAppearance,miniFridgeAppearanceSvg} from '../lib/mini-fridge-appearance.mjs';
import {miniFridgePrintPixels} from '../lib/mini-fridge-3d-paint.mjs';
import {createMiniFridge3DModel} from '../lib/mini-fridge-3d-model.mjs';
import {createMiniFridge} from '../lib/mini-fridge-state.ts';
import {createMiniFridgeFigure} from '../lib/mini-fridge-figure.mjs';
import {configureMiniFridgeCamera,MINI_FRIDGE_3D_HOME} from '../lib/mini-fridge-3d-camera.mjs';
import {pickMiniFridge3DObject} from '../lib/mini-fridge-3d-renderer.mjs';
const bodyMaterial=model=>{const m=model.root.getObjectByName('continuous-enamel-shell').material;return Array.isArray(m)?m[0]:m;};
const fronts=model=>{const found=[];model.root.traverse(o=>{if(o.name==='soft-crowned-door')found.push(o);});return found;};
const fingerprint=model=>{const values=[];for(const [id,f]of model.foods){const nodes=[];f.group.traverse(o=>{if(o.material)nodes.push([o.material.uuid,o.material.color.getHexString(),o.material.roughness,o.material.metalness,o.material.map?.uuid]);});values.push([id,nodes]);}return JSON.stringify(values);};

test('appearance input is allowlisted, each print is distinct and every colour/style combination has a self-contained safe preview',()=>{
 for(const value of [null,undefined,42,'gold',[],{colour:'<svg>',decoration:'https://bad'}])assert.deepEqual(normalizeMiniFridgeAppearance(value),{colour:'sky',decoration:'plain'});
 assert.deepEqual(normalizeMiniFridgeAppearance({colour:'gold',decoration:'lily',items:['food']}),{colour:'gold',decoration:'lily'});
 const hashes=new Set();for(const d of MINI_FRIDGE_DECORATIONS){const image=miniFridgePrintPixels({colour:'sky',decoration:d.id},128,256);hashes.add(createHash('sha256').update(image.data).digest('hex'));assert.equal(image.data.length,128*256*4);}
 assert.equal(hashes.size,MINI_FRIDGE_DECORATIONS.length);
 for(const c of MINI_FRIDGE_COLOURS)for(const d of MINI_FRIDGE_DECORATIONS){const svg=miniFridgeAppearanceSvg({colour:c.id,decoration:d.id}),{document}=parseHTML(svg);assert.doesNotMatch(svg,/NaN|undefined|Infinity|<script|<image|href=/);assert.ok(document.querySelector('svg'));assert.ok(svg.includes(c.hex));}
});

test('one upright UV print spans both curved door faces and stays physically attached while doors open independently',()=>{
 const model=createMiniFridge3DModel(),state=createMiniFridge(),before=JSON.stringify(state);model.setState({...state,colour:'sky',decoration:'citrus'});const faces=fronts(model);assert.equal(faces.length,2);assert.equal(faces[0].material,faces[1].material);const map=faces[0].material.map;assert.ok(map.isDataTexture);assert.equal(map.flipY,false);assert.equal(map.colorSpace,THREE.SRGBColorSpace);
 for(const face of faces){const p=face.geometry.attributes.position,uv=face.geometry.attributes.uv;assert.equal(p.count,uv.count);for(let i=0;i<p.count;i++){assert.ok(Math.abs(uv.getX(i)-(p.getY(i)-.65)/44.7)<1e-6);assert.ok(Math.abs(uv.getY(i)-(87.4-p.getZ(i))/82.9)<1e-6);}}
 // Orange flesh sampled in global artwork space must be upright in the upper door.
 const px=Math.floor(70/100*map.image.width),py=Math.floor(28/180*map.image.height),index=(py*map.image.width+px)*4;assert.ok(map.image.data[index]>210&&map.image.data[index+2]<150);
 const matrices=faces.map(f=>f.matrixWorld.clone()),uv=faces.map(f=>Array.from(f.geometry.attributes.uv.array));
 model.setState({...state,door:.8,freezer:0,colour:'sky',decoration:'citrus'});assert.ok(!faces[0].matrixWorld.equals(matrices[0]));assert.ok(faces[1].matrixWorld.equals(matrices[1]));model.setState({...state,door:0,freezer:1,colour:'sky',decoration:'citrus'});assert.ok(faces[0].matrixWorld.equals(matrices[0]));assert.ok(!faces[1].matrixWorld.equals(matrices[1]));faces.forEach((f,i)=>assert.deepEqual(Array.from(f.geometry.attributes.uv.array),uv[i]));assert.equal(JSON.stringify(state),before);model.dispose();
});

test('recolouring and decorating keep hardware picking, cream interiors, exact food materials and bounded GPU resources',()=>{
 const model=createMiniFridge3DModel(),state=createMiniFridge(),camera=new THREE.OrthographicCamera();model.setState({...state,colour:'sky',decoration:'citrus'});const originalFoods=fingerprint(model),resourceCount=[model.resources.materials.length,model.resources.textures.length,model.resources.geometries.length],texture=fronts(model)[0].material.map;
 configureMiniFridgeCamera(camera,{...MINI_FRIDGE_3D_HOME,yaw:0,pitch:.12},360,350);
 for(const colour of MINI_FRIDGE_COLOURS)for(const decoration of MINI_FRIDGE_DECORATIONS){
  model.setState({...state,colour:colour.id,decoration:decoration.id});assert.equal(bodyMaterial(model).color.getHexString(),colour.hex.slice(1));assert.equal(model.root.getObjectByName('left-inner-liner').material.color.getHexString(),'eeeae0');assert.equal(fingerprint(model),originalFoods);
  assert.deepEqual([model.resources.materials.length,model.resources.textures.length,model.resources.geometries.length],resourceCount);
  for(const [name,action]of [['brushed-handle','door'],['freezer-handle','freezer']]){const p=new THREE.Box3().setFromObject(model.root.getObjectByName(name)).getCenter(new THREE.Vector3()).project(camera);assert.equal(pickMiniFridge3DObject(model,camera,p.x,p.y),action);}
  if(decoration.id!=='plain')assert.equal(fronts(model)[0].material.map,texture);
  assert.equal(model.root.getObjectByName('original-door-magnets').visible,decoration.id==='plain');
 }
 model.setState({...state,colour:'gold',decoration:'lily'});assert.ok(bodyMaterial(model).metalness>.6);model.setState({...state,colour:'sky',decoration:'plain'});assert.equal(bodyMaterial(model).metalness,.04);assert.equal(fronts(model)[0].material.map,null);
 const resources=[...model.resources.materials,...model.resources.textures,...model.resources.geometries],disposals=new Map(resources.map(r=>[r,0]));for(const r of resources)r.addEventListener('dispose',()=>disposals.set(r,disposals.get(r)+1));model.dispose();model.dispose();for(const [r,count]of disposals)assert.equal(count,1,r.name||r.type);
});

test('SVG fallback crops shared prints into each moving door, keeps two handles usable and never duplicates sample food',()=>{
 const figure=createMiniFridgeFigure();for(const d of MINI_FRIDGE_DECORATIONS)for(const pose of [[0,0],[.6,0],[0,1],[1,1]]){
  const markup=figure.render({...createMiniFridge(),door:pose[0],freezer:pose[1]},'look','rose',d.id),{document}=parseHTML('<svg>'+markup+'</svg>');assert.doesNotMatch(markup,/NaN|undefined|Infinity/);assert.equal(document.querySelectorAll('[data-fridge-act="door"]').length,1);assert.equal(document.querySelectorAll('[data-fridge-act="freezer"]').length,1);assert.equal(document.querySelectorAll('[data-fridge-act^="select:"]').length,4);for(const ref of markup.matchAll(/url\(#([^)]*)\)/g))assert.ok(document.getElementById(ref[1]));
 }
});

test('gold retains the saved colour ID but becomes a saturated yellow metal in the shell, printed finish and preview',()=>{
 const gold=MINI_FRIDGE_COLOURS.find(c=>c.id==='gold');assert.equal(gold.name,'Vàng ánh kim');assert.equal(gold.finish,'metallic');assert.notEqual(gold.hex,'#cfad69');const rgb=[1,3,5].map(i=>parseInt(gold.hex.slice(i,i+2),16));assert.ok(rgb[0]>210&&rgb[1]>165&&rgb[2]<100);
 const model=createMiniFridge3DModel();model.setState({...createMiniFridge(),...normalizeMiniFridgeAppearance({colour:'gold',decoration:'citrus'})});assert.ok(bodyMaterial(model).metalness>=.8);assert.ok(bodyMaterial(model).roughness<=.26);assert.ok(fronts(model)[0].material.metalness>=.6);assert.match(miniFridgeAppearanceSvg({colour:'gold'}),/opacity="\.16"/);model.dispose();
});

test('real rays sample upright matching artwork on BOTH side walls while every back sample stays unprinted',()=>{
 const model=createMiniFridge3DModel(),state=createMiniFridge();model.setState({...state,colour:'gold',decoration:'citrus'});const shell=model.root.getObjectByName('continuous-enamel-shell'),image=fronts(model)[0].material.map.image;
 const cast=(at,direction)=>new THREE.Raycaster(new THREE.Vector3(...at),new THREE.Vector3(...direction)).intersectObject(model.root,true)[0];
 const material=hit=>Array.isArray(hit.object.material)?hit.object.material[hit.face.materialIndex]:hit.object.material;
 const z=87.4-28/180*82.9;
 for(const [x,y,direction]of [[1+46.5*.7,-100,[0,1,0]],[47.5-46.5*.7,150,[0,-1,0]]]){
  const hit=cast([x,y,z],direction);assert.equal(hit.object,shell);assert.equal(hit.face.materialIndex,1);assert.equal(material(hit),fronts(model)[0].material);assert.ok(Math.abs(hit.uv.x-.7)<1e-5);assert.ok(Math.abs(hit.uv.y-28/180)<1e-5);
  const index=(Math.floor(hit.uv.y*image.height)*image.width+Math.floor(hit.uv.x*image.width))*4;assert.ok(image.data[index]>210&&image.data[index+2]<150,'The orange is upright and at the correct position on each physical side');
 }
 for(const y of [1,8,23,38,45])for(const z of [10,40,60,80])assert.equal(material(cast([-100,y,z],[1,0,0])).map,null,`Back at ${y}/${z} must stay plain`);
 assert.equal(model.root.getObjectByName('rear-shell').material.map,null);assert.equal(model.root.getObjectByName('left-inner-liner').material.map,null);
 const groups=shell.geometry.groups;assert.equal(groups.reduce((n,g)=>n+g.count,0),shell.geometry.attributes.position.count);let through=0;for(const g of groups){assert.equal(g.start,through);through+=g.count;}
 model.setState({...state,colour:'gold',decoration:'plain'});assert.ok(!Array.isArray(shell.material));assert.equal(shell.material.map,null);model.dispose();
});
