import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {createMiniFridge3DModel} from './mini-fridge-3d-model.mjs';
import {projectMiniFridgeGuide} from './mini-fridge-3d-guide.mjs';
import {configureMiniFridgeCamera} from './mini-fridge-3d-camera.mjs';
import {projectModelGuideFootprint} from './model-guide-footprint.mjs';

export function pickMiniFridge3DObject(model,camera,x,y){
 model.root.updateMatrixWorld(true);camera.updateMatrixWorld(true);
 const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(x,y),camera);
 for(const hit of ray.intersectObject(model.root,true)){
  let visible=true,action=null;for(let p=hit.object;p;p=p.parent){if(!p.visible)visible=false;if(!action&&p.userData.action)action=p.userData.action;}
  if(!visible)continue;
  if(action)return action;
  // Empty glass can be looked through. An opaque wall or closed door stops the ray.
  const material=Array.isArray(hit.object.material)?hit.object.material[hit.face?.materialIndex||0]:hit.object.material;
  if(material?.transparent)continue;
  return null;
 }return null;
}
export function createMiniFridge3DWorld(){
 const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(),model=createMiniFridge3DModel();scene.add(model.root);
 scene.add(new THREE.HemisphereLight('#fff9ef','#a8b5b0',1.35));
 const key=new THREE.DirectionalLight('#fff4e2',2.1);key.position.set(110,-65,155);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-110;key.shadow.camera.right=110;key.shadow.camera.top=110;key.shadow.camera.bottom=-110;key.shadow.camera.near=1;key.shadow.camera.far=400;key.shadow.normalBias=.1;key.shadow.bias=-.0001;key.shadow.radius=4;scene.add(key);
 const fill=new THREE.DirectionalLight('#dae8ee',.85);fill.position.set(-85,65,100);scene.add(fill);
 const rim=new THREE.DirectionalLight('#fff0d6',.5);rim.position.set(-20,-100,130);scene.add(rim);
 const geometry=new THREE.PlaneGeometry(440,440),material=new THREE.ShadowMaterial({color:'#425d57',opacity:.16,depthWrite:false}),ground=new THREE.Mesh(geometry,material);ground.position.set(35,35,-.08);ground.receiveShadow=true;scene.add(ground);
 let disposed=false;return {scene,camera,model,dispose(){if(disposed)return;disposed=true;model.dispose();geometry.dispose();material.dispose();key.shadow.dispose();scene.clear();}};
}
export function createMiniFridgeEnvironment(renderer,scene,{makeRoom=()=>new RoomEnvironment(),makeGenerator=r=>new THREE.PMREMGenerator(r)}={}){
 let room=null,generator=null,target=null;
 try{room=makeRoom();generator=makeGenerator(renderer);target=generator.fromScene(room,.06);scene.environment=target.texture;scene.environmentIntensity=.55;scene.environmentRotation.x=Math.PI/2;}
 catch{target?.dispose();target=null;scene.environment=null;}
 finally{room?.dispose();generator?.dispose();}
 let disposed=false;return {dispose(){if(disposed)return;disposed=true;scene.environment=null;target?.dispose();}};
}
export function createMiniFridge3DRenderer(canvas,context){
 const renderer=new THREE.WebGLRenderer({canvas,context,alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(2,globalThis.devicePixelRatio||1));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 let world,environment;try{world=createMiniFridge3DWorld();environment=createMiniFridgeEnvironment(renderer,world.scene);}catch(error){world?.dispose();renderer.dispose();throw error;}
 let disposed=false,span=160;
 return {
  draw(frame,view,width,height){if(disposed)return;world.model.setState(frame);const inspection=world.model.inspect(view.inspectionId);span=configureMiniFridgeCamera(world.camera,view,width,height,inspection);renderer.setSize(width,height,false);renderer.render(world.scene,world.camera);},
  guideAnchor(key){return disposed?null:projectMiniFridgeGuide(world.model,world.camera,key);},
  guideOutline(){if(disposed)return null;try{return projectModelGuideFootprint(world.model.root,world.camera);}catch{return null;}},
  pick(x,y){return disposed?null:pickMiniFridge3DObject(world.model,world.camera,x,y);},
  step(dt){return world.model.step(dt);},get moving(){return world.model.moving;},get span(){return span;},settle(){world.model.settle();},
  dispose(){if(disposed)return;disposed=true;environment.dispose();world.dispose();renderer.dispose();}
 };
}
