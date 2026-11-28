import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {configureKitchenCamera} from './mini-kitchen-camera.mjs';
import {createMiniKitchen3DModel} from './mini-kitchen-3d-model.mjs';
import {projectModelGuideFootprint} from './model-guide-footprint.mjs';
import {guideConvexHull} from './model-guide-placement.mjs';

function isVisible(object){for(let p=object;p;p=p.parent)if(!p.visible)return false;return true;}
export function pickKitchenObject(model,camera,x,y){
 model.root.updateMatrixWorld(true);camera.updateMatrixWorld(true);const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(x,y),camera);
 for(const hit of ray.intersectObject(model.root,true)){if(!isVisible(hit.object))continue;for(let p=hit.object;p;p=p.parent)if(p.userData.action)return p.userData.action;const m=Array.isArray(hit.object.material)?hit.object.material[hit.face?.materialIndex||0]:hit.object.material;if(!m?.transparent)return null;}return null;
}
export function projectKitchenGuide(model,camera,target){
 const world=model.targetPoint(target);if(!world)return null;const p=world.clone().project(camera);if(Math.abs(p.x)>.88||Math.abs(p.y)>.8||Math.abs(p.z)>1)return null;
 const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(p.x,p.y),camera);const distance=world.clone().sub(ray.ray.origin).dot(ray.ray.direction),group=model.targets.get(target);
 for(const hit of ray.intersectObject(model.root,true)){
  if(!isVisible(hit.object)||hit.distance>distance-2)continue;let own=false;for(let o=hit.object;o;o=o.parent)if(o===group)own=true;if(own)break;
  const m=Array.isArray(hit.object.material)?hit.object.material[hit.face?.materialIndex||0]:hit.object.material;if(!m?.transparent)return null;
 }
 return {x:(p.x+1)*50,y:(1-p.y)*50};
}
/** Overview annotations use the top of each prepared portion, without hiding labels
 * behind another bowl. Arrows are clipped outside the visible drawing area. */
function projectedBox(object,camera){
 const box=new THREE.Box3().setFromObject(object),points=[];for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])points.push(new THREE.Vector3(x,y,z).project(camera));
 const left=Math.min(...points.map(p=>(p.x+1)*50)),top=Math.min(...points.map(p=>(1-p.y)*50)),right=Math.max(...points.map(p=>(p.x+1)*50)),bottom=Math.max(...points.map(p=>(1-p.y)*50));return {x:left,y:top,width:right-left,height:bottom-top};
}
function projectedIngredientOutline(object,camera){
 const view=new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),base=new THREE.Matrix4(),matrix=new THREE.Matrix4(),instance=new THREE.Matrix4(),v=new THREE.Vector3(),points=[];
 object.traverseVisible(o=>{if(!o.isMesh)return;const positions=o.geometry.attributes.position;if(!positions)return;base.multiplyMatrices(view,o.matrixWorld);
  for(let i=0;i<(o.isInstancedMesh?o.count:1);i++){if(o.isInstancedMesh){o.getMatrixAt(i,instance);matrix.multiplyMatrices(base,instance);}else matrix.copy(base);
   for(let j=0;j<positions.count;j++){v.fromBufferAttribute(positions,j).applyMatrix4(matrix);points.push({x:(v.x+1)*50,y:(1-v.y)*50});}
  }
 });return guideConvexHull(points);
}
export function projectKitchenIngredients(model,camera,recipe){
 const tray=projectedBox(model.parts.recipe.scene.getObjectByName('showcase-preparation-tray'),camera),trayBottom=tray.y+tray.height;
 return recipe.ingredients.map(item=>{const key='ingredient-'+item.id,point=model.targetPoint(key)?.clone().project(camera),object=model.targets.get(key);return point&&Math.abs(point.z)<=1&&object?{id:item.id,x:(point.x+1)*50,y:(1-point.y)*50,trayBottom,bounds:projectedBox(object,camera),outline:projectedIngredientOutline(object,camera)}:null;}).filter(Boolean);
}
export function createMiniKitchenWorld(options={}){
 const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(),model=createMiniKitchen3DModel(options);scene.add(model.root);
 scene.add(new THREE.HemisphereLight('#fff8e9','#b4c4ba',1.5));
 const key=new THREE.DirectionalLight('#fff4df',2.1);key.position.set(130,-50,180);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-140,right:140,top:150,bottom:-140,near:1,far:500});key.shadow.normalBias=.12;key.shadow.bias=-.0001;key.shadow.radius=4;scene.add(key);
 const fill=new THREE.DirectionalLight('#dbeaf0',1);fill.position.set(-90,120,125);scene.add(fill);
 const geometry=new THREE.PlaneGeometry(400,400),material=new THREE.ShadowMaterial({color:'#556b67',opacity:.16,depthWrite:false}),ground=new THREE.Mesh(geometry,material);ground.position.set(27,62,-.1);ground.receiveShadow=true;scene.add(ground);
 let disposed=false;return {scene,camera,model,ground,setState(frame){model.setState(frame);const presenting=!!frame.recipe?.presentation;ground.position.z=presenting?94.25:-.1;material.opacity=presenting?.1:.16;},dispose(){if(disposed)return;disposed=true;model.dispose();geometry.dispose();material.dispose();key.shadow.dispose();scene.clear();}};
}
export function createMiniKitchenRenderer(canvas,context,{onInvalidate=()=>{}}={}){
 const renderer=new THREE.WebGLRenderer({canvas,context,alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(2,globalThis.devicePixelRatio||1));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 let world,reflection=null;try{world=createMiniKitchenWorld({onAppearanceReady:onInvalidate});let room,generator;try{room=new RoomEnvironment();generator=new THREE.PMREMGenerator(renderer);reflection=generator.fromScene(room,.06);world.scene.environment=reflection.texture;world.scene.environmentIntensity=.65;world.scene.environmentRotation.x=Math.PI/2;}catch{reflection?.dispose();reflection=null;}finally{room?.dispose();generator?.dispose();}}catch(error){world?.dispose();renderer.dispose();throw error;}
 let disposed=false,span=200;return {draw(frame,view,width,height){if(disposed)return;world.setState(frame);span=configureKitchenCamera(world.camera,view,width,height,frame);renderer.setSize(width,height,false);renderer.render(world.scene,world.camera);},pick(x,y){return disposed?null:pickKitchenObject(world.model,world.camera,x,y);},ingredientAnchors(recipe){return disposed?[]:projectKitchenIngredients(world.model,world.camera,recipe);},guideAnchor(target){return disposed?null:projectKitchenGuide(world.model,world.camera,target);},guideOutline(){if(disposed)return null;try{return projectModelGuideFootprint(world.model.root,world.camera);}catch{return null;}},get span(){return span;},dispose(){if(disposed)return;disposed=true;reflection?.dispose();world.dispose();renderer.dispose();}};
}
