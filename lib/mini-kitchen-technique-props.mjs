import * as THREE from 'three';
import {kitchenTechniquePose,kitchenTechniquePoint,TECHNIQUE_POINTS} from './mini-kitchen-technique-scene.mjs';

/** Reused teaching equipment; motion is driven entirely by the practice state. */
export function buildKitchenTechniqueProps(root,targets,api){
 const {box,cup,tube,cylinder,sphere,mesh,mat,trackMaterial}=api;
 const scene=new THREE.Group();scene.name='kitchen-technique-equipment';root.add(scene);
 const group=(name,parent=scene)=>{const g=new THREE.Group();g.name=name;parent.add(g);return g;};
 const register=(key,g)=>{targets.set(key,g);return g;};
 const cookware=register('method-tool',group('technique-cookware')),pan=group('technique-pan',cookware),pot=group('technique-pot',cookware),basket=group('technique-steamer-basket',cookware);
 cup(pan,[[0,0],[8.8,0],[10,.6],[13,4],[12.5,4.4],[10,1.2],[0,1.2]],'#68776a','metal','method-pan-body');
 cup(pan,[[0,1.25],[9.8,1.25],[12.3,4.1]],'#3e5146','matte','method-pan-inside');
 tube(pan,[[0,12,3],[0,15,3],[0,22,3.8]],.65,'#bbc8bf','metal');box(pan,[0,24,4],[3.2,12,2.8],'#c6a27c',1,'wood','method-pan-handle');
 cup(pot,[[0,0],[9,0],[11.8,1.5],[12.4,13],[11.9,13.5],[11.2,2],[0,2]],'#c4d3cb','metal','method-pot-body');
 for(const y of [-1,1])tube(pot,[[-4,y*11.6,9],[-4,y*15,10],[4,y*15,10],[4,y*11.6,9]],.5,'#a6b9ad','metal');
 cup(basket,[[11.4,12.4],[12.5,12.4],[12.7,20],[12.1,20.4],[11.8,13.2]],'#becfc4','brushed','steamer-wall');
 for(const r of [2.5,5,7.5,10.3])mesh(basket,new THREE.TorusGeometry(r,.13,5,40),mat('#cbd9cf','metal'),[0,0,13.1]);
 for(let i=0;i<8;i++){const a=i*Math.PI/4;tube(basket,[[0,0,13.1],[Math.cos(a)*11.5,Math.sin(a)*11.5,13.1]],.13,'#cbd9cf','metal');}
 const fluid=group('technique-liquid',cookware),water=cylinder(fluid,[0,0,5],10.9,.16,'#a8d0bf','water','technique-water-level'),oil=cylinder(fluid,[0,0,1.4],10.2,.12,'#dabd5c','water','technique-oil-film');
 const sauceMaterial=trackMaterial(mat('#b77946','water').clone());
 const bubbles=group('technique-liquid-bubbles',cookware);for(let i=0;i<8;i++)sphere(bubbles,[Math.cos(i*2.4)*7,Math.sin(i*2.4)*7,8],[.5,.5,.17],'#dce5d0','water');
 const lid=register('method-lid',group('technique-lid'));cup(lid,[[0,3],[2.5,3],[11.8,0],[12.5,.2],[12.1,.6],[3,3.5],[0,3.5]],'#dce8dc','glass','method-glass-lid');cylinder(lid,[0,0,4],1.8,2,'#5f7465');
 mesh(lid,new THREE.TorusGeometry(12.3,.2,6,48),mat('#b6c7bc','metal'),[0,0,.5]);
 const oven=group('technique-countertop-oven');
 // Hollow enamel oven with a bottom-hinged door and a real rail opening.
 box(oven,[-16,0,14],[2,46,28],'#c0cbb5',.7,'enamel','oven-back');
 for(const y of [-22,22])box(oven,[1,y,14],[34,2,28],'#d2d8c5',1,'enamel','oven-side');
 for(const z of [1,27])box(oven,[1,0,z],[34,44,2],'#e6debc',.8,'enamel','oven-top-bottom');
 for(const y of [-20,20])box(oven,[18,y,14],[1.2,4,26],'#c9bd95',.6,'enamel','oven-front-frame');
 box(oven,[17.6,0,25.5],[1.2,38,3],'#c9bd95',.5,'enamel');
 for(const z of [9.4,17])for(const y of [-18.8,18.8])tube(oven,[[15,y,z],[-13,y,z]],.22,'#9daea0','metal','oven-rack-rail');
 const ovenDoor=group('oven-bottom-hinged-door',oven);ovenDoor.position.set(19.5,0,2);
 for(const y of [-19,19])box(ovenDoor,[0,y,11.8],[1,2,23.6],'#dfd2ab',.45,'enamel');
 for(const z of [1,22.6])box(ovenDoor,[0,0,z],[1,36,2],'#dfd2ab',.45,'enamel');
 box(ovenDoor,[0,0,11.5],[.25,34,19.5],'#9ab3a1',.1,'glass','oven-window');
 tube(ovenDoor,[[1,-14,21],[4,-14,21],[4,14,21],[1,14,21]],.55,'#9d8a60','brushed','oven-handle');
 const ovenDial=register('method-oven-dial',group('technique-oven-dial',oven));ovenDial.position.set(20.5,19,22);cylinder(ovenDial,[0,0,0],1.1,.8,'#485f4c');ovenDial.rotation.y=Math.PI/2;
 const elements=group('oven-heating-elements',oven);for(const z of [4,24])tube(elements,[[10,-14,z],[-10,-14,z],[-10,14,z],[10,14,z]],.2,'#b57d45','screen');
 for(const x of [-12,13])for(const y of [-18,18])box(oven,[x,y,0],[4,4,1.6],'#667565',.5);
 const tray=group('method-oven-tray');box(tray,[0,0,0],[26,33,.6],'#9dada4',1,'brushed','oven-baking-tray');for(const y of [-16.2,16.2])box(tray,[0,y,.8],[25,.7,1.6],'#c0c9bf',.3,'metal');
 const trivet=box(scene,[27,28,84.5],[29,34,.6],'#b6986d',1,'wood','oven-hot-tray-rest');
 const bowl=register('method-food',group('technique-food-source'));cup(bowl,[[0,0],[3.8,0],[7.3,5.6],[6.8,6],[5.4,1.1],[0,.8]],'#f3e7cb','ceramic','technique-prep-bowl');
 const jug=register('method-jug',group('technique-water-jug'));cup(jug,[[0,0],[4.2,0],[5.1,14],[4.6,14.4],[4.3,1],[0,1]],'#d2e2d4','glass');tube(jug,[[0,5,12],[0,8,12],[0,8,4],[0,4.8,4]],.45,'#d2e2d4','glass');
 const jugLiquid=cylinder(jug,[0,0,8],4.3,.15,'#a8d0bf','water');
 const bottle=register('method-oil',group('technique-oil-bottle'));cup(bottle,[[0,0],[3,0],[3.2,9],[1.1,11],[1.1,13],[.7,13],[.7,11],[2.8,8.6],[2.7,.7],[0,.7]],'#d8ddab','glass');cylinder(bottle,[0,0,5],2.6,7,'#cfb258','water');cylinder(bottle,[0,0,13.2],1.2,.5,'#64734e');
 const plate=register('method-plate',group('technique-serving-plate'));cup(plate,[[0,0],[5,0],[10,1.8],[9.5,2.2],[7.3,1],[0,.8]],'#f6ebd2','ceramic');
 const spatula=register('method-spatula',group('technique-spatula'));box(spatula,[0,0,.4],[7,8,.7],'#cba878',.6,'wood','wooden-spatula-head');box(spatula,[0,13,1],[2,21,1.1],'#bd996d',.7,'wood');
 const glove=group('oven-heat-glove',spatula);sphere(glove,[0,0,1.5],[4,5.4,1.8],'#a9bca1','cloth');sphere(glove,[3,1,1.4],[2,2.8,1.6],'#a9bca1','cloth');
 const heat=register('method-heat',group('technique-heat-control'));const touch=trackMaterial(new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));mesh(heat,new THREE.SphereGeometry(3,12,8),touch);
 const steam=group('technique-steam');for(let i=0;i<3;i++)tube(steam,[[i*4-4,0,0],[i*4-5,0,4],[i*4-3,0,8]],.25,'#edf1de','glass');
 const stream=mesh(scene,new THREE.CylinderGeometry(.23,.31,1,10),trackMaterial(mat('#c3d7bb','water').clone()),[0,0,0],'technique-pour-stream');
 const foodTypes=new Map();
 function makeFood(parent,kind){
  const g=group('method-food-'+kind,parent),change=[];
  if(kind==='tofu')for(let i=0;i<7;i++){const o=box(g,[Math.cos(i*2.4)*4.8,Math.sin(i*2.4)*4.8,i%2*.5],[3.9,2.8,1.8],'#efe0ad',.26,'grain');o.rotation.z=i*.85;o.material=trackMaterial(o.material.clone());change.push(o.material);}
  if(kind==='carrot')for(let i=0;i<9;i++){const o=cylinder(g,[Math.cos(i*2.4)*4.6,Math.sin(i*2.4)*4.6,i%3*.3],1.65,.95,'#e39945','grain');cylinder(g,[o.position.x,o.position.y,o.position.z+.5],.6,.05,'#e9b25f','grain');}
  if(kind==='potato')for(let i=0;i<6;i++){const o=sphere(g,[Math.cos(i*2.4)*5,Math.sin(i*2.4)*5,i%2*.4],[2,3.2,1.3],'#e5bd70','grain');o.rotation.z=i;box(o,[0,0,-.55],[1.65,1.8,.15],'#b78463',.3,'grain');}
  if(kind==='peanuts')for(let i=0;i<28;i++){const o=sphere(g,[Math.cos(i*2.4)*Math.sqrt(i/28)*7,Math.sin(i*2.4)*Math.sqrt(i/28)*7,.1+(i%2)*.3],[.7,1.05,.65],'#b47e60','grain');o.rotation.z=i*2.4;}
  if(kind==='greens')for(let i=0;i<17;i++){const a=i*2.4,x=Math.cos(a)*5,y=Math.sin(a)*5;const leaf=sphere(g,[x,y,1+i%3*.35],[2.5,.9,.25],i%2?'#709a50':'#59884a','leaf');leaf.rotation.z=a;tube(g,[[x-2*Math.cos(a),y-2*Math.sin(a),0],[x,y,.6],[x+2*Math.cos(a),y+2*Math.sin(a),1]],.12,'#9ebd6b','leaf');}
  return {g,change};
 }
 function ensure(kind){if(foodTypes.has(kind))return foodTypes.get(kind);const set=group('method-supply-'+kind),raw=makeFood(set,kind),dest=makeFood(set,kind),served=makeFood(set,kind),carried=makeFood(set,kind),value={set,raw,dest,served,carried};foodTypes.set(kind,value);return value;}
 let last=null;
 return {scene,oven,ovenDoor,basket,pan,pot,tray,bowl,foodTypes,
  setState(s){
   const pose=kitchenTechniquePose(s);scene.visible=!!pose;if(!pose)return;last=s;const {tech}=pose,ovenMode=tech.tool==='oven',potMode=tech.tool==='pot'||tech.tool==='steamer';
   cookware.visible=!ovenMode;cookware.position.set(...pose.tool);pan.visible=!potMode;pot.visible=potMode;basket.visible=tech.tool==='steamer';
   water.visible=pose.water>.001&&!ovenMode;water.material=['braise','reduce'].includes(tech.id)?sauceMaterial:mat('#a8d0bf','water');water.scale.set(1,1,1);water.position.z=tech.tool==='steamer'?4:potMode?7:2;
   if(tech.id==='reduce')water.scale.setScalar(1-pose.cooked*.25);oil.visible=pose.oil>.001;
   bubbles.visible=!!s.technique.level&&pose.water>.8;for(let i=0;i<bubbles.children.length;i++){bubbles.children[i].position.z=water.position.z+.15;bubbles.children[i].visible=i<([0,3,5,8][s.technique.level]);bubbles.children[i].scale.z=.8+pose.p*.3;}
   lid.visible=potMode&&(!!s.technique.tool);lid.position.set(...pose.lid);lid.rotation.y=pose.kind==='uncover'?Math.sin(pose.p*Math.PI)*.35:0;
   jug.visible=tech.steps.some(x=>x.kind==='water');jug.position.set(...(pose.kind==='water'?pose.pourAt:TECHNIQUE_POINTS.jug));jug.rotation.x=pose.kind==='water'?pose.pourTilt:0;jugLiquid.position.z=1+7*(1-pose.water);jugLiquid.visible=pose.water<.99;
   bottle.visible=tech.steps.some(x=>x.kind==='oil');bottle.position.set(...(pose.kind==='oil'?pose.pourAt:TECHNIQUE_POINTS.oil));bottle.rotation.x=pose.kind==='oil'?pose.pourTilt:0;
   bowl.visible=!ovenMode;bowl.position.set(...pose.bowl);bowl.rotation.x=pose.bowlTilt;plate.visible=!ovenMode;plate.position.set(...pose.plate);
   oven.visible=ovenMode;oven.position.set(...TECHNIQUE_POINTS.oven);ovenDoor.rotation.y=pose.ovenDoor;elements.visible=!!s.technique.level;for(const element of elements.children)element.material.emissiveIntensity=[0,.25,.65,1.1][s.technique.level];trivet.visible=ovenMode;tray.visible=ovenMode;tray.position.set(...pose.tray);
   spatula.position.set(...pose.spatula);spatula.rotation.z=Math.PI/2+pose.stir;glove.visible=ovenMode&&!!pose.kind&&['food','turn','serve'].includes(pose.kind);spatula.children[0].visible=spatula.children[1].visible=!glove.visible;
   if(glove.visible)spatula.position.set(pose.tray[0]+14,pose.tray[1],pose.tray[2]+1);
   steam.visible=!ovenMode&&!!s.technique.level&&pose.water>.8;steam.position.set(pose.tool[0],pose.tool[1]+(pose.lidClosed?10:0),pose.tool[2]+(tech.tool==='steamer'?21:14));steam.scale.setScalar((pose.lidClosed?.65:1)*(.55+s.technique.level*.15));steam.children.forEach((object,i)=>object.visible=i<s.technique.level);
   heat.position.set(...kitchenTechniquePoint(s,'method-heat'));stream.visible=pose.stream;if(stream.visible){const from=new THREE.Vector3(pose.pourAt[0],pose.pourAt[1]-(pose.kind==='oil'?12:13)*Math.sin(pose.pourTilt),pose.pourAt[2]+(pose.kind==='oil'?12:13)*Math.cos(pose.pourTilt)),to=new THREE.Vector3(pose.centre[0],pose.centre[1],pose.centre[2]),d=to.clone().sub(from);stream.position.copy(from).lerp(to,.5);stream.scale.set(1,d.length(),1);stream.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());stream.material.color.set(pose.kind==='oil'?'#cdb456':'#b8d3bb');}
   const set=ensure(tech.food);for(const value of foodTypes.values())value.set.visible=value===set;
   const volumes=[[set.raw,pose.remaining,[pose.bowl[0],pose.bowl[1]-5.2*Math.sin(pose.bowlTilt),pose.bowl[2]+5.2*Math.cos(pose.bowlTilt)]],[set.dest,pose.inTool,pose.foodAt],[set.served,pose.served,pose.servedAt],[set.carried,pose.inHand,pose.carryAt]];
   for(const [entry,amount,at]of volumes){entry.g.visible=!ovenMode&&amount>.001;entry.g.position.set(...at);const scale=Math.cbrt(Math.max(.00001,amount))*(entry===set.raw?.78:1);entry.g.scale.set(scale,scale,scale*(tech.food==='greens'?1-pose.cooked*.5:1));entry.g.rotation.set(0,0,pose.stir);for(const m of entry.change)m.color.set(['braise','reduce'].includes(tech.id)?'#c49a58':pose.cooked>.3?'#d9b365':'#efe0ad');}
   if(ovenMode){for(const entry of [set.raw,set.dest,set.served,set.carried])entry.g.visible=false;set.dest.g.visible=true;set.dest.g.position.set(pose.tray[0],pose.tray[1],pose.tray[2]+1.8);set.dest.g.scale.setScalar(1);set.dest.g.rotation.y=pose.ovenTurn;}
   else if(pose.kind==='turn'){set.dest.g.rotation.y=Math.sin(pose.p*Math.PI)*Math.PI;set.dest.g.position.z+=Math.sin(pose.p*Math.PI)*3;}
   set.raw.g.userData.action=pose.action('method-food');set.dest.g.userData.action=pose.action(ovenMode&&pose.step?.kind==='food'?'method-food':'method-tool');set.served.g.userData.action=pose.action('method-plate');set.carried.g.userData.action=pose.action('method-spatula');
   for(const key of ['method-tool','method-food','method-oil','method-jug','method-lid','method-spatula','method-plate','method-heat'])targets.get(key).userData.action=pose.action(key);
   if(ovenMode){const key=pose.step?.kind==='food'?'method-food':['serve','turn'].includes(pose.step?.kind)?'method-spatula':'method-tool';tray.userData.action=pose.action(key);set.dest.g.userData.action=pose.action(pose.step?.kind==='check'?'method-plate':key);oven.userData.action=pose.action('method-tool');}
  },targetPoint(key){return last&&scene.visible?kitchenTechniquePoint(last,key):null;}
 };
}
