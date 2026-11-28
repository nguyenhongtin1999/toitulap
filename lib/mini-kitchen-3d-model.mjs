import {createFurniturePaint,furniturePrintGeometry} from './furniture-3d-paint.mjs';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {KITCHEN_POINTS,kitchenColour,miniKitchenPose} from './mini-kitchen-scene.mjs';
import {miniKitchenObjectAction} from './mini-kitchen-state.ts';
import {KITCHEN_CABINET_DOORS,KITCHEN_CABINET_FRONT,kitchenCabinetAngle} from './mini-kitchen-cabinet.mjs';
import {buildKitchenCabinetProps} from './mini-kitchen-cabinet-props.mjs';
import {buildKitchenRecipeProps} from './mini-kitchen-recipe-props.mjs';
import {kitchenRecipePose} from './mini-kitchen-recipe-scene.mjs';
import {buildKitchenTechniqueProps} from './mini-kitchen-technique-props.mjs';

/** A centimetre-scale kitchen island. Parts are built once; practice only changes their poses. */
export function createMiniKitchen3DModel({onAppearanceReady=()=>{}}={}){
 const root=new THREE.Group();root.name='mini-kitchen-world';
 const geometries=new Set(),materials=new Set(),textures=new Set(),instances=new Set(),cache=new Map(),targets=new Map();let disposed=false;
 const grain=kind=>{const key='texture:'+kind;if(cache.has(key))return cache.get(key);const n=96,data=new Uint8Array(n*n*4);let seed=57;for(let y=0;y<n;y++)for(let x=0;x<n;x++){seed=(seed*1664525+1013904223)>>>0;const noise=(seed>>>24)/255,v=Math.round(172+noise*25+(kind==='wood'?Math.sin(x*.36+Math.sin(y*.05))*17:0)),i=(y*n+x)*4;data[i]=data[i+1]=data[i+2]=v;data[i+3]=255;}const t=new THREE.DataTexture(data,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.needsUpdate=true;textures.add(t);cache.set(key,t);return t;};
 const mat=(colour,kind='matte')=>{const key=kind+colour;if(cache.has(key))return cache.get(key);const o={color:colour,roughness:.68,metalness:0};if(kind==='enamel')Object.assign(o,{roughness:.3,metalness:.05,clearcoat:.65,clearcoatRoughness:.28});if(kind==='metal')Object.assign(o,{roughness:.27,metalness:.78});if(kind==='glass')Object.assign(o,{roughness:.13,metalness:0,transparent:true,opacity:.2,depthWrite:false,side:THREE.DoubleSide,clearcoat:.85});if(kind==='ceramic')Object.assign(o,{roughness:.24,metalness:0,clearcoat:.8,clearcoatRoughness:.18});if(kind==='brushed')Object.assign(o,{roughness:.34,metalness:.83,bumpMap:grain('metal'),bumpScale:.012});if(kind==='plastic')Object.assign(o,{roughness:.28,transparent:true,opacity:.5,depthWrite:false,side:THREE.DoubleSide,clearcoat:.5});if(kind==='grain')Object.assign(o,{roughness:1,bumpMap:grain('food'),bumpScale:.02});if(kind==='water')Object.assign(o,{roughness:.16,transparent:true,opacity:.6,depthWrite:false});if(kind==='wood')Object.assign(o,{bumpMap:grain('wood'),bumpScale:.08,roughness:.72});if(kind==='cloth')Object.assign(o,{bumpMap:grain('cotton'),bumpScale:.06,roughness:1,side:THREE.DoubleSide});if(kind==='leaf')Object.assign(o,{side:THREE.DoubleSide,roughness:.55,bumpMap:grain('leaf'),bumpScale:.035});if(kind==='screen')Object.assign(o,{emissive:colour,emissiveIntensity:.65,roughness:.45});const m=new THREE.MeshPhysicalMaterial(o);materials.add(m);cache.set(key,m);return m;};
 const mesh=(parent,g,m,at=[0,0,0],name='')=>{geometries.add(g);const object=new THREE.Mesh(g,m);object.position.set(...at);object.name=name;object.castShadow=!m.transparent;object.receiveShadow=true;parent.add(object);return object;};
 const box=(parent,at,size,colour,r=.6,kind='matte',name='')=>mesh(parent,new RoundedBoxGeometry(...size,2,Math.min(r,...size.map(v=>v*.47))),typeof colour==='string'?mat(colour,kind):colour,at,name);
 const sphere=(parent,at,scale,colour,kind='matte',name='')=>{const o=mesh(parent,new THREE.SphereGeometry(1,16,10),mat(colour,kind),at,name);o.scale.set(...scale);return o;};
 const cylinder=(parent,at,r,h,colour,kind='matte',name='')=>{const o=mesh(parent,new THREE.CylinderGeometry(r,r,h,32),typeof colour==='string'?mat(colour,kind):colour,at,name);o.rotation.x=Math.PI/2;return o;};
 const tube=(parent,points,r,colour,kind='matte',name='')=>mesh(parent,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),Math.max(10,points.length*4),r,6,false),mat(colour,kind),[0,0,0],name);
 const cup=(parent,profile,colour,kind='matte',name='')=>{const o=mesh(parent,new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),40),mat(colour,kind),[0,0,0],name);o.rotation.x=Math.PI/2;return o;};
 const batch=(parent,g,m,count,name)=>{geometries.add(g);const object=new THREE.InstancedMesh(g,m,count);object.name=name;object.castShadow=true;object.receiveShadow=true;instances.add(object);parent.add(object);return object;};
 const section=(name,action,at=[0,0,0])=>{const g=new THREE.Group();g.name=name;g.position.set(...at);if(action)g.userData.action=action;root.add(g);targets.set(name,g);return g;};
 const enamel=mat('#9fb8a7','enamel'),facePaint=createFurniturePaint('kitchen',{onReady:onAppearanceReady}),printedPanels=[];
 // A hollow carcass: the shelves and stored objects are real geometry behind the fronts.
 const cabinet=new THREE.Group();cabinet.name='cabinet-carcass';root.add(cabinet);
 box(cabinet,[3.2,62,43],[2.4,120,73],enamel,.8);
 for(const y of [3.2,120.8])box(cabinet,[27,y,43],[50,2.4,73],enamel,.8);
 box(cabinet,[27,62,9.5],[50,120,4],enamel,.8);box(cabinet,[27,62,77.5],[50,120,3.2],enamel,.8);
 box(cabinet,[27,62,43],[49.5,3,66],'#caba9b',.35,'wood','centre-partition');
 box(cabinet,[4.6,62,43],[.5,115,65],'#e2d5b9',.1,'wood','interior-back');
 for(const y of [31,91]){box(cabinet,[27,y,12.1],[46,52,1.6],'#d8c5a3',.25,'wood','cabinet-floor');box(cabinet,[27,y,40.8],[46,52,1.4],'#ddcdb0',.25,'wood','cabinet-shelf');}
 box(root,[27,62,81.8],[55,124,4.8],'#eee9de',1.9,'matte','stone-counter');
 // Quiet terrazzo, contained in the stone rather than a noisy image texture.
 const chipGeometry=new THREE.SphereGeometry(1,5,4);geometries.add(chipGeometry);const chips=new THREE.InstancedMesh(chipGeometry,mat('#c7c5af'),42),matrix=new THREE.Matrix4(),q=new THREE.Quaternion();for(let i=0;i<42;i++){const x=3+(i*17.23)%48,y=3+(i*31.77)%118;matrix.compose(new THREE.Vector3(x,y,84.22),q,new THREE.Vector3(.2+(i%3)*.09,.15+(i%4)*.06,.05));chips.setMatrixAt(i,matrix);}chips.name='stone-flecks';instances.add(chips);root.add(chips);
 for(const y of [4,120])for(const x of [6,48]){box(root,[x,y,4],[4,4,8],'#b4946d',.9,'wood','leg');cylinder(root,[x,y,.7],2.1,1.4,'#667169');}
 // Full-overlay fronts cover the cabinet opening, with a fine centre reveal.
 const doors={},front=KITCHEN_CABINET_FRONT,doorHeight=front.top-front.bottom,doorZ=(front.top+front.bottom)/2;
 for(const side of ['left','right']){
  const spec=KITCHEN_CABINET_DOORS[side],door=section('cabinet-'+side,'cabinet-'+side,spec.hinge),y=spec.direction*front.width/2;doors[side]=door;
  box(door,[0,y,doorZ],[front.front-front.back,front.width,doorHeight],enamel,.25,'enamel','inset-door');
  box(door,[(front.front+front.panelFront)/2-spec.hinge[0],y,doorZ],[.35,front.width-8,doorHeight-8],enamel,.18,'enamel','door-panel');
  box(door,[front.back-spec.hinge[0]-.15,y,doorZ],[.3,front.width-7,doorHeight-7],'#e3d5ba',.18,'wood','door-inner-panel');
  const px=front.panelFront-spec.hinge[0]+.025,py0=y-(front.width-8)/2,py1=y+(front.width-8)/2,pz0=front.bottom+4,pz1=front.top-4;const print=mesh(door,furniturePrintGeometry([px,py0,pz1],[px,py1,pz1],[px,py0,pz0]),enamel,[0,0,0],'cabinet-decoration-'+side);print.visible=false;print.castShadow=false;printedPanels.push(print);
  tube(door,[[1.6,y-9,67],[front.handleFront-spec.hinge[0],y-9,68],[front.handleFront-spec.hinge[0],y+9,68],[1.6,y+9,67]],.42,'#b99d70','metal','cabinet-handle');
  for(const z of [20,69]){cylinder(door,[0,0,z],.4,4,'#b2b8ac','metal','cabinet-hinge');box(door,[-.9,spec.direction*2,z],[.5,3,3],'#bbc0b4',.2,'metal','hinge-plate');}
 }
 const stored=new THREE.Group();stored.name='cabinet-stored-items';root.add(stored);
 buildKitchenCabinetProps(stored,{box,cup,tube,cylinder,mesh,mat,batch});
 box(root,[54,62,8],[2,116,4],'#66766b',.5);
 box(root,[17,75,84.75],[27,28,1.1],'#aa8b65',.8,'wood','trivet');
 for(const y of [65,70,75,80,85])box(root,[17,y,85.35],[24,.55,.25],'#c3a47a',.1,'wood','trivet-slat');
 box(root,[42,113,84.9],[24,20,1.25],'#c4a77c',1,'wood','prep-board');
 const hob=section('hob',null);box(hob,[28,28,85.9],[38,45,2.7],'#e7e2d5',1.7,'enamel','cooktop-base');box(hob,[28,28,87.43],[37.2,44.3,.5],'#273c3a',1.2,'enamel','glass-top');
 for(const radius of [12.6,14]){const ring=mesh(hob,new THREE.TorusGeometry(radius,.1,5,64),mat('#839791'),[27,28,87.75],'induction-ring');ring.castShadow=false;}
 for(const y of [8,48])for(let x=13;x<40;x+=3)box(hob,[x,y,85.6],[1.2,.2,.5],'#8e9990',.08);
 const power=section('power','heat',KITCHEN_POINTS.power);const powerRing=mesh(power,new THREE.TorusGeometry(1.9,.23,6,32),mat('#b5cbb9'),[0,0,.05]);powerRing.castShadow=false;tube(power,[[.3,0,.12],[2.2,0,.12]],.19,'#c1d4c1');
 const powerHit=new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide});materials.add(powerHit);mesh(power,new THREE.CircleGeometry(2.7,24),powerHit,[0,0,.15],'power-touch-surface');
 for(const key of ['lower','raise']){
  const control=section(key,key,KITCHEN_POINTS[key]);tube(control,[[-1.1,0,.12],[1.1,0,.12]],.16,'#c1d4c1');
  if(key==='raise')tube(control,[[0,-1.1,.12],[0,1.1,.12]],.16,'#c1d4c1');
  mesh(control,new THREE.CircleGeometry(2.2,24),powerHit,[0,0,.18],key+'-touch-surface');
 }
 const display=section('display','check',KITCHEN_POINTS.display);box(display,[0,0,-.02],[5.7,10.5,.2],'#1c2c29',.5);
 // Seven-segment display remains available without a canvas font or remote texture.
 const bars=[],segments=[[[-1.8,0],[.45,4.6]],[[-.9,-2.5],[1.65,.38]],[[-.9,2.5],[1.65,.38]],[[0,0],[.45,4.6]],[[.9,-2.5],[1.65,.38]],[[.9,2.5],[1.65,.38]],[[1.8,0],[.45,4.6]]];
 for(const [[x,y],size]of segments)bars.push(box(display,[x,y,.18],[...size,.12],'#edbd73',.13,'screen','display-segment'));
 const indicator=cylinder(display,[1.8,4.3,.17],.4,.14,'#d0785e','screen','hot-indicator');
 const pot=section('pot','pot-on');
 cup(pot,[[0,0],[8.3,0],[10.5,.6],[12.1,2],[12.8,11.8],[12.5,12.4],[11.9,12.4],[11.2,2],[0,2]],'#c8d2d1','metal','saucepan');
 cup(pot,[[8.5,.15],[10.6,.8],[12.15,2],[12.82,11.3]],'#d7e0da','enamel','pot-enamel');
 cylinder(pot,[0,0,.3],9.5,.5,'#a6adab','metal','induction-base');
 const handle=new THREE.Group();handle.name='handle';handle.userData.action='handle';pot.add(handle);targets.set('handle',handle);
 box(handle,[13.4,0,8],[5,3,2.1],'#bdc7c7',.6,'metal','handle-join');box(handle,[22.5,0,8.8],[18.3,3.7,3.1],'#d1b18c',1.25,'wood','wood-grip');
 cylinder(handle,[14.2,-.75,9.4],.35,.16,'#dbe1df','metal');cylinder(handle,[14.2,.75,9.4],.35,.16,'#dbe1df','metal');
 const water=cylinder(pot,[0,0,3],11.2,.15,'#a2c9c6','water','pot-water');water.castShadow=false;
 const bubbles=new THREE.Group();bubbles.name='boiling-bubbles';pot.add(bubbles);for(let i=0;i<9;i++)sphere(bubbles,[Math.sin(i*2.4)*7,Math.cos(i*2.4)*7,7.5],[.65,.65,.28],'#dbede3','water');
 const steam=new THREE.Group();steam.name='steam';pot.add(steam);for(let i=0;i<3;i++){const line=tube(steam,[[i*4-4,0,13],[i*4-5,0,17],[i*4-3,0,21],[i*4-4,0,24]],.36,'#e8eee4','glass');line.material=mat('#edf1e8','glass');}
 const jug=section('jug','water');cup(jug,[[0,0],[4.7,0],[5.8,1.1],[6.5,18],[6,18.4],[5.7,1],[0,1]],'#d6e4de','glass','glass-jug');
 tube(jug,[[0,6,15],[0,10,15],[0,10,5],[0,5.8,4]],.65,'#bdd4cc','glass','jug-handle');
 const spoutGeometry=new THREE.BufferGeometry();spoutGeometry.setAttribute('position',new THREE.Float32BufferAttribute([-2,-5.6,17,2,-5.6,17,0,-8,17.3,-2,-5.6,17,0,-8,17.3,-1.8,-5.6,15.6,2,-5.6,17,1.8,-5.6,15.6,0,-8,17.3],3));spoutGeometry.computeVertexNormals();mesh(jug,spoutGeometry,mat('#d7e6dd','glass'),[0,0,0],'jug-spout');
 const jugWater=section('jug-water',null);cylinder(jugWater,[0,0,0],5.5,.2,'#9bc7c6','water');
 const stream=section('water-stream',null);const streamGeometry=new THREE.BufferGeometry();geometries.add(streamGeometry);const streamLine=new THREE.Line(streamGeometry,new THREE.LineBasicMaterial({color:'#a8d7d5',transparent:true,opacity:.82,linewidth:2}));materials.add(streamLine.material);stream.add(streamLine);
 const bowl=section('bowl','greens');cup(bowl,[[0,0],[3.7,0],[6.3,2],[7.6,6],[7.4,6.6],[6.8,6.4],[5.8,2.4],[0,1.3]],'#d8c4a8','enamel','ingredient-bowl');
 const plate=section('plate','serve',KITCHEN_POINTS.plate);cup(plate,[[0,0],[5.3,0],[8.8,.8],[9.4,1.6],[9.2,2],[7.5,1],[0,.7]],'#f6edcf','enamel','serving-plate');
 const vegetables=section('vegetables',null),leafMaterials=[mat('#5e8e55','leaf'),mat('#81a760','leaf'),mat('#a4b77a','leaf')];
 const leafPositions=[],indices=[];for(let i=0;i<=9;i++)for(let j=0;j<=6;j++){const u=i/9,v=j/6*2-1,width=Math.sin(Math.PI*u)*1.8;leafPositions.push((u-.35)*6.2,v*width,Math.sin(u*Math.PI)*.8+Math.abs(v)*.4+Math.sin(u*11+v*2)*.12);}for(let i=0;i<9;i++)for(let j=0;j<6;j++){const a=i*7+j,b=a+7;indices.push(a,b,a+1,a+1,b,b+1);}const leafGeometry=new THREE.BufferGeometry();leafGeometry.setAttribute('position',new THREE.Float32BufferAttribute(leafPositions,3));leafGeometry.setIndex(indices);leafGeometry.computeVertexNormals();geometries.add(leafGeometry);
 for(let i=0;i<10;i++){const g=new THREE.Group();g.name='vegetable-sprig-'+i;g.position.set(Math.cos(i*2.4)*3.7,Math.sin(i*2.4)*3.7,i%3*.4);g.rotation.z=i*2.4;g.rotation.y=-.12+(i%3)*.12;vegetables.add(g);mesh(g,leafGeometry,leafMaterials[i%3]);tube(g,[[-2.4,0,-.2],[-.5,0,.6],[2.8,0,.4]],.12,'#c0cba0','leaf','leaf-stem');}
 const ladle=section('ladle','stir');cup(ladle,[[0,0],[2,.2],[5.6,1.5],[6.2,2.5],[5.7,2.6],[2,1],[0,.7]],'#b8c8c5','metal','skimmer-bowl');tube(ladle,[[0,5.8,2],[0,8,3],[0,17,5]],.42,'#b4c2bf','metal');box(ladle,[0,20,5.5],[2.6,9,2],'#ba9671',.9,'wood','ladle-grip');
 const cloth=section('cloth','wipe');const clothPos=[],clothIndex=[];for(let i=0;i<=12;i++)for(let j=0;j<=10;j++)clothPos.push((i/12-.5)*10,(j/10-.5)*12,Math.sin(i*.8)*.3+Math.cos(j*.7)*.16);for(let i=0;i<12;i++)for(let j=0;j<10;j++){const a=i*11+j,b=a+11;clothIndex.push(a,b,a+1,a+1,b,b+1);}const clothGeometry=new THREE.BufferGeometry();clothGeometry.setAttribute('position',new THREE.Float32BufferAttribute(clothPos,3));clothGeometry.setIndex(clothIndex);clothGeometry.computeVertexNormals();mesh(cloth,clothGeometry,mat('#e2cf9d','cloth'));for(const y of [-4.5,4.5])tube(cloth,[[-4.8,y,.12],[-2.5,y,.4],[0,y,-.05],[2.5,y,.4],[4.8,y,.2]],.12,'#9da995','cloth');
 const spills=new THREE.Group();spills.name='sample-spills';root.add(spills);for(let i=0;i<5;i++)sphere(spills,[38-i*3,9+i%2*3,87.8],[1.6,.8,.06],'#b1b28b');
 tube(doors.right,[[54.7,101,63],[56.2,101,63],[56.2,117,63],[54.7,117,63]].map(([x,y,z])=>[x-KITCHEN_CABINET_DOORS.right.hinge[0],y-KITCHEN_CABINET_DOORS.right.hinge[1],z]),.4,'#b99b70','metal','towel-rail');
 const recipeProps=buildKitchenRecipeProps(root,pot,targets,{box,cup,tube,cylinder,sphere,mesh,mat,batch,trackMaterial:m=>{materials.add(m);return m;}});
 let techniqueProps=null;
 const pattern={0:[],1:[2,5],2:[0,2,3,4,6],3:[0,2,3,5,6],H:[1,2,3,4,5]},presentationHidden=new Map();let last=null;
 return {root,targets,parts:{pot,handle,jug,bowl,plate,vegetables,ladle,cloth,water,spills,bubbles,doors,stored,cabinet,recipe:recipeProps,get technique(){return techniqueProps;}},
  setState(s){
   if(disposed)return;for(const [object,visible]of presentationHidden)object.visible=visible;presentationHidden.clear();last=s;const recipePose=kitchenRecipePose(s),pose={...miniKitchenPose(s),...(recipePose?{pot:recipePose.pot,handle:Math.PI/2}:{})};pot.position.set(...pose.pot);handle.rotation.z=pose.handle;handle.position.z=recipePose?.recipe.tool==='pan'?-5:0;jug.position.set(...pose.jug);jug.rotation.x=pose.jugTilt;
   bowl.position.set(...pose.bowl);bowl.rotation.x=pose.bowlTilt;vegetables.position.set(...pose.veg);vegetables.rotation.z=s.motion?.kind==='stir'?Math.sin(s.motion.progress*Math.PI*4)*.12:0;
   water.visible=pose.waterPart>.005;water.position.z=3+pose.waterPart*4.5;const waterHeight=1+pose.jugWater*12;jugWater.position.set(pose.jug[0],pose.jug[1]-waterHeight*Math.sin(pose.jugTilt),pose.jug[2]+waterHeight*Math.cos(pose.jugTilt));jugWater.scale.set(Math.max(.3,1-Math.abs(Math.sin(pose.jugTilt))*.5),Math.max(.3,1-Math.abs(Math.sin(pose.jugTilt))*.5),1);jugWater.visible=pose.jugWater>.02;
   stream.visible=pose.stream;if(pose.stream){const a=new THREE.Vector3(...pose.tip),b=new THREE.Vector3(pose.pot[0],pose.pot[1],pose.pot[2]+8),points=new THREE.QuadraticBezierCurve3(a,a.clone().lerp(b,.4).add(new THREE.Vector3(0,0,2)),b).getPoints(16);streamLine.geometry.setFromPoints(points);}
   for(const side of ['left','right'])doors[side].rotation.z=kitchenCabinetAngle(side,s.doors?.[side]||0);
   stored.children.forEach(object=>{object.visible=(s.doors?.[object.userData.cabinetSide]||0)>.001;});
   ladle.position.set(...pose.ladle);ladle.rotation.set(pose.ladleTilt,0,pose.ladleYaw,'ZYX');cloth.position.set(...pose.cloth);cloth.rotation.set(0,(1-pose.clothFlat)*Math.PI/2,(1-pose.clothFlat)*kitchenCabinetAngle('right',s.doors?.right||0),'ZYX');spills.visible=pose.spill>.01;spills.children.forEach(p=>p.scale.z=Math.max(.001,pose.spill*.06));
   bubbles.visible=s.power>0&&s.water;steam.visible=s.power>0&&s.water;bubbles.children.forEach((b,i)=>{b.visible=s.recipe?i<(s.power===1?3:s.power===2?6:9):s.power!==1||i<3;b.scale.z=.5+Math.sin(pose.boil*Math.PI*10+i)*.3;});steam.children.forEach((p,i)=>{p.visible=s.power!==1||i===0;p.position.z=Math.sin(pose.boil*Math.PI*4+i)*.7;});
   const hobHot=s.hot&&s.technique?.id!=='roast',bits=pattern[s.power|| (hobHot?'H':0)];bars.forEach((b,i)=>b.visible=bits.includes(i));indicator.visible=hobHot;
   targets.set('ladle',ladle);targets.set('plate',plate);
   for(const part of ['power','pot','ladle','display','vegetables','lower','raise'])targets.get(part).userData.action=miniKitchenObjectAction(s,part);
   for(const object of [jug,jugWater,bowl,plate,vegetables,ladle,water,stream])if(recipePose)object.visible=false;else if(!['pot-water','water-stream','jug-water'].includes(object.name))object.visible=true;
   for(const name of ['saucepan','pot-enamel','induction-base'])pot.getObjectByName(name).visible=!recipePose||recipePose.recipe.tool==='pot';
   for(const object of root.children)if(['prep-board','trivet','trivet-slat'].includes(object.name))object.visible=!recipePose;
   const storedPan=stored.getObjectByName('stored-frying-pan');if(storedPan&&recipePose?.recipe.tool==='pan')storedPan.visible=false;
   steam.position.z=recipePose?.recipe.tool==='pan'?-8:0;
   if(recipePose){const watery=recipePose.recipe.id==='soup'&&recipePose.ingredients.some(i=>i.item.kind==='water'&&i.added>.5);bubbles.visible=!!s.power&&watery;steam.visible=!!s.power&&recipePose.ingredients.some(i=>i.added>.5);}
   recipeProps.setState(s);
   if(s.technique&&!techniqueProps)techniqueProps=buildKitchenTechniqueProps(root,targets,{box,cup,tube,cylinder,sphere,mesh,mat,trackMaterial:m=>{materials.add(m);return m;}});
   techniqueProps?.setState(s);
   if(s.technique)for(const object of [pot,jug,jugWater,bowl,plate,vegetables,ladle,water,stream,spills,...root.children.filter(o=>['prep-board','trivet','trivet-slat'].includes(o.name))]){presentationHidden.set(object,object.visible);object.visible=false;}
   if(s.technique?.id==='roast')for(const name of ['hob','power','display','lower','raise']){const object=targets.get(name);presentationHidden.set(object,object.visible);object.visible=false;}
   if(s.recipe?.presentation)for(const object of root.children)if(object!==recipeProps.scene){presentationHidden.set(object,object.visible);object.visible=false;}
   const print=facePaint.get(s.appearance);for(const panel of printedPanels){panel.visible=!!print;if(print)panel.material=print;}
   enamel.color.set(kitchenColour(s.colour).hex);root.updateMatrixWorld(true);
  },
  targetPoint(key){
   if(!last)return null;if(last.technique&&key.startsWith('method-')){const point=techniqueProps?.targetPoint(key);return point?new THREE.Vector3(...point):null;}const pose=miniKitchenPose(last);if(last.recipe){const point=recipeProps.targetPoint(key);if(point)return point;}
   if(key==='handle')return new THREE.Vector3(24,0,9).applyMatrix4(handle.matrixWorld);
   if(key==='cabinet-left'||key==='cabinet-right'){const side=key.slice(8);return targets.get(key).localToWorld(new THREE.Vector3(front.handleFront-KITCHEN_CABINET_DOORS[side].hinge[0],KITCHEN_CABINET_DOORS[side].direction*front.width/2,68));}
   const object=targets.get(key);if(!object)return null;
   const point=key==='pot'?[0,0,last.recipe?(kitchenRecipePose(last).recipe.tool==='pan'?4.5:13):12.5]:key==='jug'?[0,0,18.5]:key==='bowl'?[0,0,6.6]:key==='ladle'?[0,0,3]:[0,0,1];return object.localToWorld(new THREE.Vector3(...point));
  },
  get resources(){return {geometries:[...geometries],materials:[...materials],textures:[...textures],instances:[...instances]};},
  dispose(){if(disposed)return;disposed=true;facePaint.dispose();for(const instance of instances)instance.dispose();for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose();cache.clear();root.clear();}
 };
}
