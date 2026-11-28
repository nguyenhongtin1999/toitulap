import * as THREE from 'three';
import {MINI_FRIDGE_SHELVES} from './mini-fridge-figure.mjs';
/** World points come from the actual moving meshes; no screen-coordinate guesses. */
export function miniFridgeGuidePoint(model,key){
 if(!key||!model.world.visible)return null;
 const mesh=key==='door'?model.door.getObjectByName('brushed-handle'):key==='freezer'?model.freezerDoor.getObjectByName('freezer-handle'):null;
 if(mesh)return new THREE.Box3().setFromObject(mesh).getCenter(new THREE.Vector3());
 if(key==='ice')return new THREE.Vector3(30,23,67.4);
 if(key==='thermometer')return new THREE.Vector3(8.6,30,52);
 if(key==='dial')return new THREE.Vector3(10.05,12,52);
 if(key==='air')return new THREE.Vector3(6.9,23,40.4);
 if(key.startsWith('zone:')){const z=MINI_FRIDGE_SHELVES[key.slice(5)];return z===undefined?null:new THREE.Vector3(49.2,22,z+4);}
 if(key.startsWith('lid:')){const lid=model.foods.get(key.slice(4))?.lid;return lid?.visible?lid.localToWorld(new THREE.Vector3(0,0,.5)):null;}
 const food=model.foods.get(key);return food?.group.visible?food.group.localToWorld(new THREE.Vector3(0,0,6.5)):null;
}
/** Hide a teaching pin behind an opaque wall/door, outside the frame or in food close-up mode. */
export function projectMiniFridgeGuide(model,camera,key){
 const point=miniFridgeGuidePoint(model,key);if(!point)return null;
 const p=point.clone().project(camera);if(p.z< -1||p.z>1||Math.abs(p.x)>.86||p.y<-.83||p.y>.74)return null;
 const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(p.x,p.y),camera);const distance=point.clone().sub(ray.ray.origin).dot(ray.ray.direction);
 for(const hit of ray.intersectObject(model.root,true)){
  let visible=true;for(let node=hit.object;node;node=node.parent)if(!node.visible)visible=false;if(!visible)continue;
  const material=Array.isArray(hit.object.material)?hit.object.material[hit.face?.materialIndex||0]:hit.object.material;if(material?.transparent)continue;
  if(hit.distance<distance-1.8)return null;break;
 }
 return {x:(p.x+1)*50,y:(1-p.y)*50};
}
