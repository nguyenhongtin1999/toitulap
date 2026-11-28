import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import {createMiniFridgeMaterials} from './mini-fridge-3d-materials.mjs';
import {createMiniFridgePhysics} from './mini-fridge-3d-physics.mjs';
import {miniFridgeSlot,miniFridgeFlightPoint,miniFridgeLidPose,MINI_FRIDGE_SHELVES} from './mini-fridge-figure.mjs';

import {miniFridgeColour,normalizeMiniFridgeAppearance} from './mini-fridge-appearance.mjs';
import {createMiniFridgePaint,configureMiniFridgeSidePrint} from './mini-fridge-3d-paint.mjs';

const UP_FACE=new THREE.Matrix4().makeBasis(new THREE.Vector3(0,1,0),new THREE.Vector3(0,0,1),new THREE.Vector3(1,0,0));
/** A hollow, centimetre-scale appliance. All manipulation delegates to mini-fridge-state. */
export function createMiniFridge3DModel(){
 const root=new THREE.Group(),world=new THREE.Group(),details=new THREE.Group(),palette=createMiniFridgeMaterials(),geometries=new Set(),foods=new Map(),physics=createMiniFridgePhysics();
 root.name='mini-fridge-3d';world.name='kitchen-world';details.name='food-inspection';root.add(world,details);details.visible=false;
 let disposed=false,lastFrame=null,inspectId=null,inspection=null,bodyColour='';
 const mat=palette.material;
 const mesh=(parent,geometry,material,at=[0,0,0],name='')=>{geometries.add(geometry);const m=new THREE.Mesh(geometry,material);m.position.set(...at);m.name=name;m.castShadow=!material.transparent;m.receiveShadow=true;parent.add(m);return m;};
 const rounded=(parent,at,size,colour,r=.5,style='matte',name='')=>mesh(parent,new RoundedBoxGeometry(...size,2,Math.min(r,...size.map(v=>v*.48))),typeof colour==='string'?mat(colour,style):colour,at,name);
 const ellipsoid=(parent,at,size,colour,style='matte',name='')=>{const m=mesh(parent,new THREE.SphereGeometry(1,24,16),mat(colour,style),at,name);m.scale.set(...size);return m;};
 const line=(parent,points,radius,colour,style='matte')=>mesh(parent,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),Math.max(8,points.length*5),radius,8,false),mat(colour,style));
 const cylinder=(parent,at,radius,depth,colour,axis='z',style='matte')=>{const m=mesh(parent,new THREE.CylinderGeometry(radius,radius,depth,32),mat(colour,style),at);if(axis==='z')m.rotation.x=Math.PI/2;else if(axis==='x')m.rotation.z=Math.PI/2;return m;};
 const label=(parent,at,size,text,ink,paper)=>{const m=mesh(parent,new THREE.PlaneGeometry(...size),palette.label(text,ink,paper),at);m.quaternion.setFromRotationMatrix(UP_FACE);m.castShadow=false;return m;};
 const section=(parent,x,width,height,bottom,radius,depth,material,hole=null,name='')=>{
  const outline=(w,h,b,r)=>{const left=(46-w)/2,right=left+w,top=b+h,s=new THREE.Shape();s.moveTo(left+r,b);s.lineTo(right-r,b);s.quadraticCurveTo(right,b,right,b+r);s.lineTo(right,top-r);s.quadraticCurveTo(right,top,right-r,top);s.lineTo(left+r,top);s.quadraticCurveTo(left,top,left,top-r);s.lineTo(left,b+r);s.quadraticCurveTo(left,b,left+r,b);s.closePath();return s;};
  const shape=outline(width,height,bottom,radius);if(hole){const inner=outline(...hole);shape.holes.push(new THREE.Path(inner.getPoints(16).reverse()));}
  const geometry=new THREE.ExtrudeGeometry(shape,{depth,steps:1,curveSegments:12,bevelEnabled:true,bevelSize:.45,bevelThickness:.45,bevelSegments:4});geometry.applyMatrix4(UP_FACE);geometry.translate(x,0,0);return mesh(parent,toCreasedNormals(geometry,Math.PI*.45),material,[0,0,0],name);
 };

 // A real two-compartment cabinet: a sealed freezer above the fresh-food cavity.
 const enamel=mat('#9abfd2','fridge-enamel'),liner=mat('#eeeae0','fridge-liner'),gasket=mat('#b6bcb2','rubber'),paint=createMiniFridgePaint(enamel),fronts=[];
 const shell=section(world,1,46,84,4,5.7,46.5,enamel,[39.5,75,8.5,2.8],'continuous-enamel-shell'),shellMaterials=[enamel,enamel];
 configureMiniFridgeSidePrint(shell.geometry);
 section(world,.5,45.3,83.3,4.35,5.4,4,enamel,null,'rear-shell');
 section(world,4.5,39,75,8.5,2.5,1.1,liner,null,'moulded-back-liner');
 rounded(world,[26,4.15,45.6],[42,.9,75],liner,.38,'fridge-liner','left-inner-liner');rounded(world,[26,41.85,45.6],[42,.9,75],liner,.38,'fridge-liner','right-inner-liner');
 rounded(world,[26,23,82.6],[42,39,.8],liner,.35);rounded(world,[26,23,8.5],[42,39,1],liner,.4);
 rounded(world,[27,23,60.8],[43,40,4],liner,1,'fridge-liner','freezer-divider');
 rounded(world,[48.1,23,60.8],[1.2,39.5,3.4],'#e1e0d5',.5,'fridge-liner','divider-front');
 for(const y of [5.5,40.5])for(const x of [7,41])cylinder(world,[x,y,2.5],1.8,5,'#575e58','z','rubber').name='rubber-foot';
 for(let i=0;i<7;i++)rounded(world,[.1,23,17+i*2.25],[.55,25,.8],'#6c7973',.3,'rubber','rear-vent');
 const specification=label(world,[-.3,23,61],[14,6],'MINI · 02','#6b756c','#e0e1d5');specification.rotateY(Math.PI);
 for(const y of [10,36])for(const z of [12,77])cylinder(world,[-.1,y,z],.45,.35,'#c2c9c4','x','fridge-metal');
 // Moulded shelf runners and fine glass edges, with open air space behind the sample boxes.
 for(const y of [4.8,41.2])for(const z of [25,42])rounded(world,[25,y,z],[38,.8,1.35],'#d7dbd1',.3,'fridge-liner','shelf-runner');
 for(const [zone,name]of [['produce','produce-shelf'],['raw','raw-shelf'],['upper','upper-shelf']]){
  const z=MINI_FRIDGE_SHELVES[zone];rounded(world,[27,23,z-.55],[42,36.4,1.1],zone==='raw'?liner:mat('#cfdfde','shelf-glass'),.45,'shelf-glass',name);
  rounded(world,[48.1,23,z-.8],[1.2,36.8,1.6],'#d4dbd4',.45,'fridge-liner');
 }
 rounded(world,[47.9,23,11.8],[.5,36.2,5.6],mat('#cbded4','shelf-glass'),.24,'shelf-glass','produce-front');
 line(world,[[48.6,17,14.1],[49,17,15.1],[49,29,15.1],[48.6,29,14.1]],.32,'#c1cec2','fridge-liner').name='produce-pull';
 for(const [z,text]of [[42,'ĐÃ NẤU'],[25,'RAU CỦ'],[8,'ĐỒ SỐNG']])label(world,[48.78,35,z],[8,1.45],text,'#627268','#e6e8dc');
 // An integrated rear-wall control unit leaves the food-transfer corridor completely clear.
 const thermostat=new THREE.Group();thermostat.name='thermostat';thermostat.userData.action='dial';world.add(thermostat);
 rounded(thermostat,[7.2,12,52],[3.3,10,7],'#e1e2d7',1,'fridge-liner');
 const knob=cylinder(thermostat,[9.3,12,52],2.25,1,'#f0ede0','x','fridge-liner');
 const notch=rounded(thermostat,[9.92,12,53.35],[.16,.38,.9],'#6b8076',.08);notch.name='dial-indicator';
 label(thermostat,[9,12,49.1],[6.5,1.4],'1 · 3 · 5','#6c7e72','#e1e2d7');
 const thermometer=new THREE.Group();thermometer.name='thermometer';thermometer.userData.action='thermometer';world.add(thermometer);
 rounded(thermometer,[6.8,30,52],[2.6,13,5.2],'#c6d2c8',.8,'fridge-liner');
 const screen=label(thermometer,[8.2,30,52],[10.4,3.2],'3°C','#395b4e','#d5dfc9');
 for(let i=0;i<6;i++)rounded(world,[6.25,23,35+i*1.35],[.55,19,.38],'#c8d1c6',.16,'fridge-liner','air-return-slot');
 rounded(world,[31,23,58.5],[10,15,.5],'#fff5d9',.23,'fridge-liner','interior-light');
 const bulb=new THREE.PointLight('#fff0cd',32,55,2);bulb.position.set(42,23,55.5);world.add(bulb);
 // An actual ice tray belongs to the freezer, not to the preserved food-sample collection.
 for(let i=0;i<5;i++)rounded(world,[6.25,23,68+i*2.4],[.45,27,.55],'#d0d8d0',.22,'fridge-liner','freezer-air-channel');
 const iceTray=new THREE.Group();iceTray.name='freezer-ice-tray';world.add(iceTray);
 rounded(iceTray,[27,23,64.1],[17,25,1.5],'#b0c7ca',.7,'plastic','ice-tray-base');
 for(const x of [18.8,35.2])rounded(iceTray,[x,23,65.25],[.6,24,2.2],'#abc1c5',.25,'plastic');
 for(const y of [10.8,35.2])rounded(iceTray,[27,y,65.25],[16,.6,2.2],'#abc1c5',.25,'plastic');
 for(const x of [22.8,31.2])for(const y of [14.7,20.2,25.7,31.2]){
  const cube=rounded(iceTray,[x,y,65.8],[6.7,4.2,2.6],'#d9e8e8',.8,'ice','ice-cube');cube.rotation.z=Math.sin(y)*.015;
  rounded(iceTray,[x,y,67.06],[4.5,2.5,.08],'#ecf1eb',.035,'ice');
 }

 // Both right-side hinges put both grips on the viewer's left in a straight front view.
 const door=new THREE.Group(),freezerDoor=new THREE.Group();door.name='hinged-door';freezerDoor.name='hinged-freezer-door';
 for(const [hinge,action]of [[door,'door'],[freezerDoor,'freezer']]){hinge.position.set(48.7,46,0);hinge.userData.action=action;world.add(hinge);}
 function crown(parent,bottom,height){
  const rings=9,segments=36,positions=[],indices=[],uv=[],w=44.7,h=height-1,cy=23,cz=bottom+height/2,radius=5;
  for(let ring=0;ring<rings;ring++){const s=1-ring/rings;
   for(let corner=0;corner<4;corner++)for(let j=0;j<9;j++){
    const a=(corner+j/8)*Math.PI/2,ccy=corner===0||corner===3?cy+w/2-radius:cy-w/2+radius,ccz=corner<2?cz+h/2-radius:cz-h/2+radius;
    positions.push(4.68+.75*(1-s*s),cy+(ccy+radius*Math.cos(a)-cy)*s,cz+(ccz+radius*Math.sin(a)-cz)*s);
   }
  }
  for(let r=0;r<rings-1;r++)for(let j=0;j<segments;j++){const a=r*segments+j,b=r*segments+(j+1)%segments,c=a+segments,d=b+segments;indices.push(a,b,c,b,d,c);}
  const centre=positions.length/3;positions.push(5.43,cy,cz);for(let j=0;j<segments;j++)indices.push((rings-1)*segments+j,(rings-1)*segments+(j+1)%segments,centre);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));for(let i=0;i<positions.length;i+=3)uv.push((positions[i+1]-.65)/44.7,(87.4-positions[i+2])/82.9);
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();fronts.push(mesh(parent,g,enamel,[0,0,0],'soft-crowned-door'));
 }
 function fitDoor(hinge,bottom,height,gripBottom,gripTop,kind){
  const leaf=new THREE.Group();leaf.position.y=-46;hinge.add(leaf);
  section(leaf,0,45.7,height,bottom,5.3,4.2,enamel,null,kind+'-enamel');crown(leaf,bottom,height);
  section(leaf,-1,41.8,height-4,bottom+2,3.4,.6,gasket,[39.8,height-6,bottom+3,2.6],kind+'-gasket');
  const linerBottom=kind==='lower'?9.6:64.2,linerTop=kind==='lower'?bottom+height-3:81.7;
  section(leaf,-1.65,35.8,linerTop-linerBottom,linerBottom,2.6,.65,liner,null,kind+'-liner');
  for(const z of [gripBottom,gripTop])ellipsoid(leaf,[5.5,6.5,z],[.9,1.25,1.15],'#c2cbc6','fridge-metal',kind+'-handle-mount');
  line(leaf,[[5.8,6.5,gripBottom],[7.4,6.5,gripBottom+1.25],[7.7,6.5,(gripBottom+gripTop)/2],[7.4,6.5,gripTop-1.25],[5.8,6.5,gripTop]],.78,'#c3cecb','fridge-metal').name=kind==='lower'?'brushed-handle':'freezer-handle';
  return leaf;
 }
 const lowerLeaf=fitDoor(door,4.5,54.8,37,53,'lower'),upperLeaf=fitDoor(freezerDoor,61.2,26.2,68.5,79.5,'freezer');
 for(const z of [17,36]){
  rounded(lowerLeaf,[-4.2,23,z],[4.7,34,1.2],'#dce1d6',.5,'fridge-liner','door-bin-floor');
  rounded(lowerLeaf,[-6.5,23,z+3.6],[.55,34,7.2],mat('#c9dcd7','shelf-glass'),.25,'shelf-glass','door-bin-front');
  for(const y of [6.2,39.8])rounded(lowerLeaf,[-4.2,y,z+3.6],[4.7,.65,7.2],liner,.3);
 }
 rounded(upperLeaf,[-3.3,23,66],[3.5,32,1],'#dde3d9',.45,'fridge-liner');
 rounded(upperLeaf,[-4.8,23,68.3],[.5,32,4.6],mat('#cededb','shelf-glass'),.23,'shelf-glass');
 const originals=new THREE.Group();originals.name='original-door-magnets';lowerLeaf.add(originals);
 const badge=label(upperLeaf,[5.52,25,80],[9,2.7],'mini','#47666a','#dce2d4');badge.name='door-badge';
 // One small pear magnet and a cream note keep the appliance cute without a cartoon face.
 ellipsoid(originals,[5.65,27.5,43],[.43,2.1,2.35],'#c6c571','plastic','pear-magnet');
 ellipsoid(originals,[5.65,27.5,45],[.38,1.25,1.4],'#c6c571','plastic');
 line(originals,[[5.7,27.5,45.8],[5.8,27.8,47.1]],.16,'#8b8261');ellipsoid(originals,[5.8,29,46.5],[.18,1.3,.55],'#7c9b75');
 const note=label(originals,[5.55,29,32],[10.5,6.2],'ăn ngon nhé','#69725b','#f6efd8');note.rotation.x+=.055;
 for(const z of [9,56.5,65,83])rounded(world,[48.6,45.4,z],[2.5,2.8,2.1],'#bac6bd',.5,'fridge-metal','right-door-hinge');
 // Preserved v399 sample table, moved to the left so it clears both right-hinged doors.
 rounded(world,[50.5,-28,28],[33,32,2],'#c7a47b',1,'wood','prep-table');
 rounded(world,[51,-28,29.01],[28,27,.03],'#c3cbb6',.01,'rubber','counter-mat');
 for(const x of [36,65])for(const y of [-42,-14]){rounded(world,[x,y,14],[2.2,2.2,27],'#b4926c',.65,'wood');cylinder(world,[x,y,.7],1.3,1.4,'#747b68','z','rubber');}
 for(const x of [34.6,36.6])rounded(world,[x,-28,30],[.8,16,1.5],'#a28562',.3,'wood','lid-support');

 function leaf(parent,at,size,rotation,index){
  const positions=[],uv=[],indices=[],rows=12,cols=8;
  for(let i=0;i<=rows;i++){const t=i/rows,width=Math.sin(Math.PI*t)**.8*size[0];for(let j=0;j<=cols;j++){const v=j/cols*2-1;positions.push(v*width,t*size[1]-size[1]/2,.5*Math.sin(t*Math.PI)+v*v*.45+Math.sin(j*2.2+i*.7)*.12);uv.push(j/cols,t);}}
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const a=i*(cols+1)+j,b=a+cols+1;indices.push(a,a+1,b,a+1,b+1,b);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
  const group=new THREE.Group();parent.add(group);group.position.set(...at);group.rotation.z=rotation;group.rotation.x=(index%2-.5)*.18;
  mesh(group,g,mat(index%2?'#5b8b45':'#709d56','leaf'),[0,0,0],'curved-leaf');line(group,[[0,-size[1]/2,.1],[0,0,.6],[0,size[1]/2,.1]],.055,'#b3c97b');
  for(const t of [-.25,0,.25])for(const side of [-1,1])line(group,[[0,t*size[1],.58],[side*size[0]*.7,(t+.13)*size[1],.75]],.022,'#9eb874');
 }
 function makeFood(item){
  const group=new THREE.Group();group.name='food:'+item.id;group.userData.action='select:'+item.id;
  const trim=item.kind==='fish'?'#8baab2':item.kind==='greens'?'#94b58c':item.id==='rice-b'?'#c7a587':'#abbda3';
  const clear=mat('#d5e3dc','clear');
  rounded(group,[0,0,.45],[10,12,.9],'#d9e4db',.42,'plastic','container-base');
  for(const x of [-4.75,4.75])rounded(group,[x,0,3.25],[.5,11.4,5.8],clear,.24,'clear','container-wall');
  for(const y of [-5.75,5.75])rounded(group,[0,y,3.25],[9.2,.5,5.8],clear,.24,'clear','container-wall');
  for(const x of [-4.85,4.85])rounded(group,[x,0,5.8],[.32,11.6,.42],trim,.15,'plastic');
  for(const y of [-5.85,5.85])rounded(group,[0,y,5.8],[10,.32,.42],trim,.15,'plastic');
  if(item.kind==='fish'){
   const fish=new THREE.Group();fish.name='whole-fish';fish.position.set(0,-.2,2.7);fish.rotation.z=.27;group.add(fish);
   ellipsoid(fish,[0,.6,0],[1.65,3.45,1.25],'#90a9ae','fish','fish-body');ellipsoid(fish,[0,.65,-.53],[1.39,3.1,.74],'#d9e0d9','fish','fish-belly');
   const tail=new THREE.Shape();tail.moveTo(-.25,-2.6);tail.quadraticCurveTo(-2.1,-4.5,-1.8,-4.75);tail.lineTo(0,-4.1);tail.lineTo(1.7,-4.75);tail.quadraticCurveTo(2.1,-4.4,.3,-2.6);tail.closePath();
   mesh(fish,new THREE.ExtrudeGeometry(tail,{depth:.25,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.1,bevelThickness:.1}),mat('#748e98','fish'),[0,0,-.15],'fish-tail');
   for(const side of [-1,1]){ellipsoid(fish,[side*1.03,2.7,.5],[.25,.28,.22],'#e3dcb9');ellipsoid(fish,[side*1.16,2.78,.57],[.14,.16,.14],'#243a40');line(fish,[[side*1.4,1.8,.15],[side*1.6,1.3,.55],[side*1.5,.8,.1]],.045,'#657f89');}
   ellipsoid(fish,[0,.1,1],[.18,1.35,.55],'#8fa4a2','fish','dorsal-fin');
  }else if(item.kind==='rice'){
   ellipsoid(group,[0,0,1.9],[3.9,4.9,1.2],'#d6cba8','rice','rice-mound');
   const geo=new THREE.CapsuleGeometry(.14,.42,2,5);geometries.add(geo);const grains=new THREE.InstancedMesh(geo,mat('#ffffff','rice'),300),dummy=new THREE.Object3D();grains.name='individual-rice-grains';let seed=214;
   for(let i=0;i<300;i++){seed=(seed*1664525+1013904223)>>>0;const u=(seed>>>8)/16777215;seed=(seed*1664525+1013904223)>>>0;const v=(seed>>>8)/16777215,r=Math.sqrt(u),a=v*Math.PI*2;dummy.position.set(Math.cos(a)*r*3.75,Math.sin(a)*r*4.7,2+Math.sqrt(1-r*r)*1.12);dummy.rotation.set(.15*Math.sin(i),.2*Math.cos(i),i*2.39);dummy.updateMatrix();grains.setMatrixAt(i,dummy.matrix);grains.setColorAt(i,new THREE.Color('#e8ddba').offsetHSL(0,0,(i%7-3)*.008));}grains.castShadow=true;grains.receiveShadow=true;group.add(grains);
   for(let i=0;i<5;i++)ellipsoid(group,[Math.sin(i*1.7)*2,Math.cos(i*1.7)*2.8,3.3],[.35,.35,.3],i%2?'#71915b':'#d79555');
  }else{
   for(let i=0;i<6;i++)leaf(group,[Math.sin(i*2)*1.5,Math.cos(i*2)*1.6,1.2+i*.31],[1.7,6.8],i*.91,i);
   for(let i=0;i<3;i++){const carrot=cylinder(group,[-2.6+i*1.1,-3+i*.5,2.7+i*.15],.73,.25,'#d58e4f');carrot.rotation.x+=.2;}
  }
  const lid=new THREE.Group();lid.name='lid:'+item.id;lid.userData.action='lid:'+item.id;
  rounded(lid,[0,0,.5],[10.4,12.4,1],mat('#dce7dd','lid'),.48,'lid','clear-lid');
  for(const x of [-4.9,4.9])rounded(lid,[x,0,.15],[.42,11.4,.5],trim,.18,'rubber');
  for(const y of [-5.9,5.9])rounded(lid,[0,y,.15],[10.1,.42,.5],trim,.18,'rubber');
  for(const x of [-5.15,5.15])rounded(lid,[x,0,.05],[.65,3,1.2],trim,.25,'plastic','lid-clip');
  label(group,[5.03,0,3],[7.4,2.2],item.kind==='rice'?(item.id==='rice-a'?'A · CẤT TRƯỚC':'B · CẤT SAU'):item.kind==='fish'?'HỘP CÁ':'RAU CỦ','#52675a','#f5edcf');
  const selection=new THREE.Group();selection.name='selection';selection.visible=false;group.add(selection);
  const ring=mesh(selection,new THREE.TorusGeometry(7.8,.13,6,56),mat('#d4a74e','metal'),[0,0,.1]);ring.scale.x=.84;ring.castShadow=false;
  world.add(group);return {group,lid,selection,item,covered:null};
 }
 function updateFoods(frame){
  const ids=new Set(frame.items.map(i=>i.id));for(const [id,f]of foods){f.group.visible=ids.has(id);f.lid.visible=ids.has(id);}
  physics.sync(frame);
  for(const item of frame.items){
   let f=foods.get(item.id);if(!f){f=makeFood(item);foods.set(item.id,f);}f.group.visible=true;f.lid.visible=true;f.item=item;f.selection.visible=frame.selected===item.id;
   const at=frame.flight?.id===item.id?miniFridgeFlightPoint(frame.items,frame.flight):physics.pose(item.id)?.position||miniFridgeSlot(frame.items,item.id,item.place);
   if(frame.flight?.id===item.id){const t=Math.max(0,Math.min(1,(frame.flight.progress-.7)/.3));at[2]+=.7*t*t*(3-2*t);} // The final scripted pose meets the gravity release without a pop.
   f.group.position.set(...at);
   if(item.covered){if(f.lid.parent!==f.group)f.group.add(f.lid);f.lid.position.set(0,0,6);f.lid.rotation.set(0,0,0);f.lid.userData.action='select:'+item.id;}
   else{if(f.lid.parent!==world)world.add(f.lid);const pose=miniFridgeLidPose(frame.items,frame.lid?.id===item.id?frame.lid:{id:item.id,progress:0});f.lid.position.set(...pose.at);f.lid.rotation.set(0,pose.angle,0);f.lid.userData.action='lid:'+item.id;}
  }
 }
 const syncPhysics=()=>{if(!lastFrame)return;for(const item of lastFrame.items)if(lastFrame.flight?.id!==item.id){const at=physics.pose(item.id)?.position;if(at)foods.get(item.id)?.group.position.set(...at);}};
 const clearInspection=()=>{if(!inspection)return;inspection.traverse(o=>{if(o.isInstancedMesh)o.dispose();});inspection.removeFromParent();inspection=null;};
 return {root,world,door,freezerDoor,foods,physics,palette,
  setState(frame){
   if(disposed)return;lastFrame=frame;door.rotation.z=frame.door*1.96;freezerDoor.rotation.z=(frame.freezer||0)*1.96;bulb.intensity=frame.door*32;
   const look=normalizeMiniFridgeAppearance(frame),colour=miniFridgeColour(look.colour);
   if(colour.id!==bodyColour){enamel.color.set(colour.hex);enamel.metalness=colour.finish==='metallic'?.84:.04;enamel.roughness=colour.finish==='metallic'?.24:.29;bodyColour=colour.id;}
   const faceMaterial=paint.get(look);for(const face of fronts)face.material=faceMaterial;shellMaterials[1]=faceMaterial;shell.material=look.decoration==='plain'?enamel:shellMaterials;originals.visible=badge.visible=look.decoration==='plain';
   knob.rotation.x=(frame.dial-1)*.64;notch.position.y=12+Math.sin((frame.dial-1)*.64)*1.35;notch.position.z=52+Math.cos((frame.dial-1)*.64)*1.35;
   const text=frame.temperature+'°C';if(screen.userData.text!==text){screen.material=palette.label(text,'#4b645a','#dfebce');screen.userData.text=text;}
   updateFoods(frame);root.updateMatrixWorld(true);
  },
  inspect(id){
   const f=lastFrame?.items.some(i=>i.id===id)?foods.get(id):null;if(!f){world.visible=true;details.visible=false;inspectId=null;clearInspection();return null;}
   // Rebuild the shared-resource clone only when the selected food or lid state changes.
   const key=id+':'+f.item.covered;if(inspectId!==key){clearInspection();inspection=f.group.clone(true);inspection.name='inspection:'+id;inspection.position.set(0,0,0);inspection.getObjectByName('selection')?.removeFromParent();details.add(inspection);inspectId=key;}
   world.visible=false;details.visible=true;root.updateMatrixWorld(true);return inspection;
  },
  step(dt){const moving=physics.step(dt);syncPhysics();return moving;},get moving(){return physics.moving;},settle(){physics.settle();syncPhysics();},
  dispose(){if(disposed)return;disposed=true;clearInspection();root.traverse(o=>{if(o.isInstancedMesh)o.dispose();});physics.dispose();paint.dispose();for(const geometry of geometries)geometry.dispose();palette.dispose();foods.clear();root.clear();},
  get resources(){return {geometries:[...geometries],materials:[...palette.resources.materials,...paint.resources.materials],textures:[...palette.resources.textures,...paint.resources.textures]};}
 };
}
