import {createFurniturePaint,furniturePrintGeometry} from './furniture-3d-paint.mjs';
import {normalizeFurnitureAppearance,furnitureColour} from './furniture-appearance.mjs';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {TessellateModifier} from 'three/addons/modifiers/TessellateModifier.js';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {wardrobeModelDisplay,wardrobeModelLongSleeves,WARDROBE_HOME} from './wardrobe-model-state.mjs';
const vec=p=>new THREE.Vector3(...p),ease=t=>t*t*(3-2*t);
export function configureWardrobeCamera(camera,view=WARDROBE_HOME,width=360,height=350){
 const aspect=width/Math.max(1,height),span=Math.max(238,270/aspect),target=new THREE.Vector3(8,0,91),radius=460;
 target.add(new THREE.Vector3((view.panX||0)*2,(view.panY||0)*2,(view.panZ||0)*2));camera.left=-span*aspect/2;camera.right=span*aspect/2;camera.top=span/2;camera.bottom=-span/2;camera.near=.1;camera.far=1200;camera.zoom=view.zoom;camera.up.set(0,0,1);
 camera.position.set(target.x+radius*Math.cos(view.yaw)*Math.cos(view.pitch),target.y+radius*Math.sin(view.yaw)*Math.cos(view.pitch),target.z+radius*Math.sin(view.pitch));camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld();return span;
}
export function createWardrobeModel({onAppearanceReady=()=>{}}={}){
 const root=new THREE.Group(),doorLeft=new THREE.Group(),doorRight=new THREE.Group(),drawers=[new THREE.Group(),new THREE.Group()],inventory=new THREE.Group(),geometries=new Map(),materials=new Map(),textures=new Map();let disposed=false,lastItems='',lastSelection='',itemObjects=[];
 root.name='wardrobe-model';root.add(inventory);inventory.name='wardrobe-inventory';
 const geometry=(key,make)=>{if(!geometries.has(key))geometries.set(key,make());return geometries.get(key);};
 function texture(type){
  if(textures.has(type))return textures.get(type);const n=128,data=new Uint8Array(n*n*4);let seed=43;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const noise=seed/4294967296-.5,v=type==='wood'?246+3*Math.sin(x*.7+Math.sin(y*.038)*1.8)+2*Math.sin(x*2.4)+noise*4:245-9*(x%4===0)-7*(y%4===0)+noise*5;data.set([v,v,v,255],(y*n+x)*4);}
  const t=new THREE.DataTexture(data,n,n);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(type==='wood'?2:5,type==='wood'?1:5);t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=4;t.needsUpdate=true;textures.set(type,t);return t;
 }
 function mat(colour,type='paint'){
  const key=colour+type;if(materials.has(key))return materials.get(key);const textile=type==='cloth',wood=type==='wood';
  const m=new THREE.MeshPhysicalMaterial({color:colour,roughness:textile?.92:wood?.52:type==='metal'?.28:.39,metalness:type==='metal'?.72:0,clearcoat:textile?0:.18,...(textile?{sheen:.7,sheenColor:colour,sheenRoughness:.8}:{}),...(textile||wood?{map:texture(textile?'cloth':'wood'),bumpMap:texture(textile?'cloth':'wood'),bumpScale:textile?.075:.035}:{})});materials.set(key,m);return m;
 }
 function mesh(parent,g,m,at=[0,0,0],name=''){const o=new THREE.Mesh(g,m);o.position.set(...at);o.castShadow=true;o.receiveShadow=true;o.name=name;parent.add(o);return o;}
 function box(parent,x,y,z,w,d,h,colour,type='paint',r=.5){return mesh(parent,geometry(['box',w,d,h,r].join(':'),()=>new RoundedBoxGeometry(w,d,h,3,Math.min(r,w/2-.01,d/2-.01,h/2-.01))),mat(colour,type),[x,y,z+h/2]);}
 function rod(parent,a,b,r,colour,type='metal'){const A=vec(a),B=vec(b),length=A.distanceTo(B),o=mesh(parent,geometry('rod:'+r+':'+length,()=>new THREE.CylinderGeometry(r,r,length,24)),mat(colour,type),A.clone().add(B).multiplyScalar(.5).toArray());o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),B.sub(A).normalize());return o;}
 function line(parent,points,colour,r=.13){const g=geometry('line:'+JSON.stringify([points,r]),()=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(vec)),Math.max(16,points.length*5),r,6,false));return mesh(parent,g,mat(colour));}
 const oak='#c8ac88',pale='#eee9dd',inner='#cfb99c',metal='#a99b7d';
 const facePaint=createFurniturePaint('wardrobe',{onReady:onAppearanceReady}),printedPanels=[];
 // Furniture boards have real thickness, a recessed back and a low plinth.
 for(const x of [-71.5,71.5,21])box(root,x,0,8,3,53,176,oak,'wood');
 box(root,0,24.6,9,140,2.8,172,inner,'wood');box(root,0,0,180.8,146,54,3.2,pale);box(root,0,0,7,146,54,4,oak,'wood');box(root,0,3,.4,138,45,6.6,'#9c866d','wood');
 for(const z of [77,113,149])box(root,46.5,0,z,47,49,2.4,oak,'wood');
 box(root,-25,0,30,90,49,2.4,oak,'wood');
 rod(root,[-68,1,162],[17,1,162],.75,'#aaa291');
 for(const x of [-67,16])box(root,x,1,159,2,5,5,'#a9997b','metal');
 // Two hinged doors on the hanging compartment, with inset panels and fine metal pulls.
 for(const [i,door] of [doorLeft,doorRight].entries()){
  const sign=i===0?1:-1;door.position.set(i===0?-70:20,-27.5,10);root.add(door);door.name=i===0?'left-door':'right-door';door.userData.action={door:true};
  box(door,sign*22.4,0,0,44.5,2.7,169.3,pale,'paint',.7);
  box(door,sign*22.4,-1.47,6,36.5,.28,156.8,'#e5e0d4','paint',.12);
  const cx=sign*22.4,print=mesh(door,geometry('door-print-'+i,()=>furniturePrintGeometry([cx-18.25,-1.635,162.8],[cx+18.25,-1.635,162.8],[cx-18.25,-1.635,6])),mat(pale),[0,0,0],'wardrobe-decoration-'+i);print.visible=false;print.castShadow=false;printedPanels.push(print);
  const x=sign*39.3;for(const z of [69,94])rod(door,[x,-1.8,z],[x,-3.3,z],.44,metal);rod(door,[x,-3.3,69],[x,-3.3,94],.5,metal);
  for(const z of [24,142])box(door,sign*1.4,1.5,z,1.2,1,4.5,'#a9a197','metal',.2);
 }
 // Open-topped drawers move with their bottom, sides, contents and front as one assembly.
 for(const [i,drawer] of drawers.entries()){
  drawer.name='drawer-'+i;drawer.position.set(46.6,0,12+i*30);root.add(drawer);drawer.userData.action={drawer:i};
  box(drawer,0,0,0,45,47,1.4,inner,'wood');for(const x of [-21.7,21.7])box(drawer,x,0,1,1.6,47,21,inner,'wood');box(drawer,0,22.4,1,43,1.5,21,inner,'wood');
  box(drawer,0,-25.6,-1,46.2,2.8,27.4,pale,'paint',.6);for(const x of [-9,9])rod(drawer,[x,-27.1,13],[x,-29,13],.35,metal);rod(drawer,[-9,-29,13],[9,-29,13],.45,metal);
 }
 // Canvas laundry hamper outside the wardrobe; unready items never hang in the ready section.
 const basket=new THREE.Group();basket.name='laundry-hamper';basket.position.set(101,-8,19.3);root.add(basket);
 const tub=mesh(basket,geometry('hamper',()=>new THREE.CylinderGeometry(17.5,14.2,37,40,1,true)),mat('#b6b2a4','cloth'));tub.rotation.x=Math.PI/2;tub.material.side=THREE.DoubleSide;
 const rim=mesh(basket,geometry('hamper-rim',()=>new THREE.TorusGeometry(17.5,.65,8,48)),mat('#9d998c','cloth'),[0,0,18.5]);
 box(basket,0,0,-18.5,21,21,1,'#b6b2a4','cloth',.4);
 for(const x of [-12,12])line(basket,[[x,-1,15],[x,-4,21],[x,3,21],[x,5,15]],'#8f8b80',.6);
 function cloth(parent,profile,colour,key,kind){
  const g=geometry('garment:'+key,()=>{const shape=new THREE.Shape(profile.map(([x,z])=>new THREE.Vector2(x,z))),base=new THREE.ExtrudeGeometry(shape,{depth:.68,bevelEnabled:true,bevelSize:.18,bevelThickness:.18,bevelSegments:2,steps:1,curveSegments:8});
   const tessellated=new TessellateModifier(5,6).modify(base);base.dispose();tessellated.deleteAttribute('normal');tessellated.deleteAttribute('uv');const out=mergeVertices(tessellated,.0001);tessellated.dispose();const p=out.attributes.position,uv=new Float32Array(p.count*2);
   for(let i=0;i<p.count;i++){const x=p.getX(i),h=-p.getY(i),weight=Math.max(0,Math.min(1,h/65));p.setZ(i,p.getZ(i)+Math.sin(x*.37+h*.018)*(.12+1.1*weight)+Math.sin(x*.8-h*.04)*.2*weight);uv[i*2]=(x+35)/70;uv[i*2+1]=h/100;}out.setAttribute('uv',new THREE.BufferAttribute(uv,2));out.computeVertexNormals();return out;});
  const o=mesh(parent,g,mat(colour,'cloth'));o.rotation.x=Math.PI/2;
  if(['shirt','jacket'].includes(kind)){for(const sign of [-1,1]){const collar=cloth(parent,[[sign*1,-2],[sign*9,-1],[sign*11,-10],[sign*3,-7]],colour,'collar:'+sign,'collar');collar.position.y=-1;}for(const z of [-15,-26,-37,-48])rod(parent,[0,-.9,z],[0,-1.3,z],.28,'#b4b3ab');line(parent,[[0,-1.02,-10],[0,-1.02,-60]],'#b5b2aa',.08);}
  if(kind!=='collar')line(parent,[[-14,-.95,kind==='dress'?-99:-60],[0,-.9,kind==='dress'?-100:-60.2],[14,-.95,kind==='dress'?-99:-60]],colour,.1);
  return o;
 }
 function garment(parent,item){
  const dress=item.kind==='dress',vest=item.kind==='vest',long=wardrobeModelLongSleeves(item),profile=dress?[[-6,0],[-19,-5],[-24,-18],[-17,-24],[-11,-20],[-12,-43],[-27,-100],[27,-100],[12,-43],[11,-20],[17,-24],[24,-18],[19,-5],[6,0],[4,-5],[-4,-5]]:vest?[[-7,0],[-19,-5],[-13,-25],[-16,-60],[16,-60],[13,-25],[19,-5],[7,0],[0,-12]]:long?[[-7,0],[-21,-5],[-32,-47],[-24,-51],[-17,-24],[-17,-63],[17,-63],[17,-24],[24,-51],[32,-47],[21,-5],[7,0],[5,-5],[-5,-5]]:[[-7,0],[-21,-5],[-30,-19],[-22,-26],[-16,-20],[-16,-61],[16,-61],[16,-20],[22,-26],[30,-19],[21,-5],[7,0],[5,-5],[-5,-5]];
  cloth(parent,profile,item.hex,dress?'dress':vest?'vest':long?'long':'top',item.kind);
  line(parent,[[0,0,7],[-19,0,-3],[-23,0,-7],[0,0,-7],[23,0,-7],[19,0,-3],[0,0,7]],'#977957',.65);
  line(parent,[[0,0,7],[0,0,12],[0,1.5,14],[0,3.4,13],[0,3.1,10.5]],'#aaa291',.3);
 }
 function folded(parent,item,index=0){
  box(parent,0,0,0,25,24,3,item.hex,'cloth',1.1);box(parent,0,1,2.5,23.5,22,2.3,item.hex,'cloth',.9);
  line(parent,[[-10,-10,4.9],[0,-10.2,4.9],[10,-10,4.9]],'#b8b1a3',.09);
 }
 function accessories(parent,item){
  if(item.kind==='shoes'){
   for(const x of [-5.8,5.8]){box(parent,x,0,0,9.5,24,2.5,'#d4d1c8','paint',1.1);box(parent,x,0,2,9,23,6,item.hex,'cloth',2.5);box(parent,x,5,6,7,9,3.7,item.hex,'cloth',1.6);for(const y of [-1,1.3,3.6])rod(parent,[x-2.7,y,8.2],[x+2.7,y+.6,8.2],.16,'#e4ded2','paint');}
  }else{
   box(parent,0,0,0,24,9,21,item.hex,'cloth',2);for(const y of [-3,3])line(parent,[[-7,y,18],[-6,y,29],[6,y,29],[7,y,18]],'#6d6256',.7);line(parent,[[-10,-4.7,5],[-10,-4.7,18],[10,-4.7,18],[10,-4.7,5]],'#a69e90',.1);
  }
 }
 function update(items,selectedId){
  const visible=wardrobeModelDisplay(items,selectedId),key=JSON.stringify(visible.map(p=>[p.id,p.hex,p.kind,p.state,p.zone,p.index,p.name,p.demo&&p.practiceGroup]));
  if(key!==lastItems){inventory.clear();itemObjects=[];for(const p of visible){const o=new THREE.Group();o.name='wardrobe-item:'+p.id;o.userData.action={item:p.id};o.userData.zone=p.zone;o.userData.index=p.index;inventory.add(o);
    if(p.zone==='rail'){o.position.set(-46+p.index*22,0,151);o.rotation.z=-.55;o.scale.setScalar(.84);garment(o,p);}
    else if(p.zone==='drawer'){o.position.set(46.6,0,17+p.index*5.3);if(p.demo&&p.practiceGroup!==undefined){o.position.x=p.practiceGroup?57.8:35.2;o.position.z=17+(p.index===2?4:0);o.scale.setScalar(.7);}folded(o,p,p.index);}
    else if(p.zone==='basket'){o.position.set(101,-8,34+p.index*4);o.scale.setScalar(.78);o.rotation.z=p.index*.5;folded(o,p,p.index);}
    else{o.position.set(46.5,-1,79.5+p.index*36);accessories(o,p);}
    o.userData.rest=o.position.clone();itemObjects.push(o);
   }lastItems=key;
  }
  lastSelection=selectedId;
 }
 const sampleBox=new THREE.Group();sampleBox.name='practice-open-box';sampleBox.userData.action={box:true};root.add(sampleBox);box(sampleBox,0,0,0,39,35,2,'#8caa9a');box(sampleBox,0,17,2,39,2,20,'#c0d3c6');box(sampleBox,0,-17,2,39,2,20,'#c0d3c6');for(const x of [-18.5,18.5])box(sampleBox,x,0,2,2,35,20,'#a3bfae');const sampleLid=box(sampleBox,0,0,22,40,36,2,'#dce6d8');
 function setState({items=[],selectedId='',open=1,drawers:drawerPose=[0,0],appearance,practiceBox=false,boxOut=false,closedBox=false,boxOpening='top'}={}){
  if(disposed)return;const look=normalizeFurnitureAppearance('wardrobe',appearance),hex=furnitureColour('wardrobe',look.colour).hex;mat(oak,'wood').color.set(look.colour==='ivory'?oak:hex);mat(pale).color.set(look.colour==='ivory'?pale:hex);mat('#e5e0d4').color.set(look.colour==='ivory'?'#e5e0d4':hex);const printed=facePaint.get(look);for(const panel of printedPanels){panel.visible=!!printed;if(printed)panel.material=printed;}update(items,selectedId);doorLeft.rotation.z=-ease(open)*Math.PI*.66;doorRight.rotation.z=ease(open)*Math.PI*.66;
  sampleBox.visible=practiceBox;sampleBox.position.set(46.5,-2-(boxOut?35:0),80);sampleLid.visible=closedBox;sampleLid.rotation.x=boxOut&&boxOpening==='top'?.9:0;sampleLid.position.y=boxOut&&boxOpening==='front'?-30:0;sampleLid.position.x=boxOut&&boxOpening==='side'?30:0;
  drawers.forEach((d,i)=>{d.position.y=-Math.max(0,Math.min(1,drawerPose[i]||0))*30;});
  for(const o of itemObjects){o.position.copy(o.userData.rest);if(o.userData.zone==='drawer')o.position.y+=drawers[0].position.y;if(o.name==='wardrobe-item:'+lastSelection)o.position.y-=o.userData.zone==='rail'?10:3;const source=items.find(p=>o.name==='wardrobe-item:'+p.id);if(practiceBox&&!closedBox&&source?.demo){o.position.set(46.5,-2-(boxOut?35:0),85+(source.index||0)*5);}
   if(source?.demo&&source.practiceLift){o.position.y-=26;o.position.z+=32;}}
  root.updateMatrixWorld(true);
 }
 setState();
 return {root,doorLeft,doorRight,drawers,inventory,setState,dispose(){if(disposed)return;disposed=true;facePaint.dispose();for(const g of geometries.values())g.dispose();for(const m of materials.values())m.dispose();for(const t of textures.values())t.dispose();geometries.clear();materials.clear();textures.clear();root.clear();}};
}
export function createWardrobeRenderer(canvas,context,{onInvalidate=()=>{}}={}){
 const renderer=new THREE.WebGLRenderer({canvas,context,antialias:true,alpha:true,powerPreference:'low-power',preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(2,globalThis.devicePixelRatio||1));renderer.setClearColor(0,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
 const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(),model=createWardrobeModel({onAppearanceReady:onInvalidate});scene.add(model.root);
 scene.add(new THREE.HemisphereLight('#fff8ee','#cbd4da',1.7));const key=new THREE.DirectionalLight('#fff4e2',2.7);key.position.set(-100,-180,350);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-200;key.shadow.camera.right=200;key.shadow.camera.top=230;key.shadow.camera.bottom=-180;key.shadow.camera.far=700;key.shadow.normalBias=.18;key.shadow.bias=-.0002;key.shadow.radius=3;scene.add(key);key.target.position.set(0,0,80);scene.add(key.target);const fill=new THREE.DirectionalLight('#e8efff',1.2);fill.position.set(140,80,190);scene.add(fill);
 const floorGeometry=new THREE.PlaneGeometry(650,650),floorMaterial=new THREE.ShadowMaterial({color:'#645d54',opacity:.13}),floor=new THREE.Mesh(floorGeometry,floorMaterial);floor.position.z=.1;floor.receiveShadow=true;scene.add(floor);
 let environment,pmrem,room;try{room=new RoomEnvironment();pmrem=new THREE.PMREMGenerator(renderer);environment=pmrem.fromScene(room,.05);scene.environment=environment.texture;scene.environmentIntensity=.5;scene.environmentRotation.x=Math.PI/2;}catch{}finally{room?.dispose();pmrem?.dispose();}
 let width=0,height=0,disposed=false,span=260;
 return {draw(frame,view,w,h){if(disposed)return;if(width!==w||height!==h){width=w;height=h;renderer.setSize(w,h,false);}model.setState(frame);span=configureWardrobeCamera(camera,view,w,h);renderer.render(scene,camera);},get span(){return span;},pick(x,y){const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(x,y),camera);const meshes=[];model.root.traverseVisible(o=>{if(o.isMesh)meshes.push(o);});const hit=ray.intersectObjects(meshes,false)[0];for(let o=hit?.object;o;o=o.parent)if(o.userData.action)return o.userData.action;return null;},dispose(){if(disposed)return;disposed=true;model.dispose();environment?.dispose();key.shadow.map?.dispose();floorGeometry.dispose();floorMaterial.dispose();scene.clear();renderer.renderLists.dispose();renderer.dispose();}};
}
