import * as THREE from 'three';
import {createPackingCasePaint} from './packing-3d-case-paint.mjs';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {createPacking3DModel,configurePacking3DCamera,configurePackingInspectionCamera} from './packing-3d-model.mjs';

export function createPacking3DWorld(options={}){
 const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(),model=createPacking3DModel(options);scene.add(model.root);
 const ambient=new THREE.HemisphereLight('#fffaf3','#c8d2d7',1.4);ambient.position.set(0,0,100);scene.add(ambient);
 const key=new THREE.DirectionalLight('#fff7ee',2.65);key.position.set(-28,-38,145);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-85;key.shadow.camera.right=85;key.shadow.camera.top=85;key.shadow.camera.bottom=-85;key.shadow.camera.far=300;key.shadow.normalBias=.06;key.shadow.bias=-.0001;key.shadow.radius=3;key.target.position.set(10,25,12);scene.add(key,key.target);
 const fill=new THREE.DirectionalLight('#e2ecf5',1.05);fill.position.set(70,70,65);scene.add(fill);
 const floorGeometry=new THREE.PlaneGeometry(280,240),floorMaterial=new THREE.ShadowMaterial({color:'#65727a',opacity:.13}),floor=new THREE.Mesh(floorGeometry,floorMaterial);floor.position.set(10,30,-.06);floor.receiveShadow=true;scene.add(floor);
 return {scene,camera,model,dispose(){model.dispose();floorGeometry.dispose();floorMaterial.dispose();key.shadow.map?.dispose();scene.clear();}};
}

/** Raycast the nearest solid surface first. An obscured rear wheel or organiser cannot be tapped through a shell. */
export function pickPacking3DObject(model,camera,x,y){
 const ray=new THREE.Raycaster(),meshes=[];model.root.traverseVisible(object=>{if(object.isMesh||object.isSprite)meshes.push(object);});
 ray.setFromCamera(new THREE.Vector2(x,y),camera);const hit=ray.intersectObjects(meshes,false)[0];if(!hit)return null;
 for(let object=hit.object;object;object=object.parent){if(object.userData.action)return object.userData.action;}return null;
}
function quantityLabel(text){
 if(typeof document==='undefined')return null;const canvas=document.createElement('canvas');canvas.width=160;canvas.height=80;
 let context;try{context=canvas.getContext('2d');}catch{return null;}if(!context)return null;
 context.fillStyle='#f5efdc';context.beginPath();context.roundRect(4,5,152,70,19);context.fill();context.strokeStyle='#a6b09b';context.lineWidth=2;context.stroke();context.fillStyle='#3e5549';context.font=`700 ${Math.min(43,124/(text.length*.62))}px sans-serif`;context.textAlign='center';context.textBaseline='middle';context.fillText(text,80,41);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;const material=new THREE.SpriteMaterial({map:texture,depthTest:true,depthWrite:false}),sprite=new THREE.Sprite(material);sprite.scale.set(8,4,1);return {sprite,texture,material};
}
/** Reflections are optional: a missing float target must not disable a working mobile WebGL context. */
export function createPackingEnvironment(renderer,scene,{makeRoom=()=>new RoomEnvironment(),makeGenerator=r=>new THREE.PMREMGenerator(r)}={}){
 let room,generator,target;
 try{room=makeRoom();generator=makeGenerator(renderer);target=generator.fromScene(room,.04);scene.environment=target.texture;scene.environmentIntensity=.58;scene.environmentRotation.x=Math.PI/2;}
 catch{scene.environment=null;target?.dispose();target=null;}
 finally{room?.dispose();generator?.dispose();}
 let disposed=false;return {enabled:!!target,dispose(){if(disposed)return;disposed=true;scene.environment=null;target?.dispose();}};
}
/** On-demand WebGL2 rendering with a separate, source-free object inspection. */
export function createPacking3DRenderer(canvas,context,{onInvalidate=()=>{}}={}){
 const renderer=new THREE.WebGLRenderer({canvas,context,alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(2,Math.max(1,globalThis.devicePixelRatio||1)));renderer.setClearColor(0,0);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;
 const world=createPacking3DWorld({makeLabel:quantityLabel}),casePaint=createPackingCasePaint({onReady:onInvalidate});let environment,width=0,height=0,disposed=false,span=94;
 try{environment=createPackingEnvironment(renderer,world.scene);}catch{world.dispose();renderer.dispose();throw Error('Lighting initialization failed');}
 return {
  draw(frame,view,w,h){if(disposed)return;if(w!==width||h!==height){width=w;height=h;renderer.setSize(w,h,false);}world.model.setState(frame);world.model.setAppearance(frame.appearance,casePaint.get(frame.appearance));const inspected=world.model.inspect(view.inspectionId);if(inspected)span=configurePackingInspectionCamera(world.camera,view,inspected,w,h);else{configurePacking3DCamera(world.camera,view,frame,w,h);span=world.camera.top-world.camera.bottom;}renderer.render(world.scene,world.camera);},
  get span(){return span;},
  step(dt){return disposed?false:world.model.step(dt);},
  get moving(){return !disposed&&world.model.moving;},
  nudge(){return !disposed&&world.model.nudge();},
  settle(){if(!disposed)world.model.settle();},
  pick(x,y){return disposed?null:pickPacking3DObject(world.model,world.camera,x,y);},
  dispose(){if(disposed)return;disposed=true;casePaint.dispose();environment.dispose();world.dispose();renderer.renderLists.dispose();renderer.dispose();}
 };
}
