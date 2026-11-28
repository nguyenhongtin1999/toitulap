import * as THREE from 'three';
import {KITCHEN_CABINET_ITEMS,KITCHEN_CABINET_PROFILES} from './mini-kitchen-cabinet.mjs';

function roundedPath(path,w,d,r){const x=-w/2,y=-d/2;return path.moveTo(x+r,y).lineTo(x+w-r,y).quadraticCurveTo(x+w,y,x+w,y+r).lineTo(x+w,y+d-r).quadraticCurveTo(x+w,y+d,x+w-r,y+d).lineTo(x+r,y+d).quadraticCurveTo(x,y+d,x,y+d-r).lineTo(x,y+r).quadraticCurveTo(x,y,x+r,y);}
const roundedLoop=(w,d,z,r=1.8)=>{const points=[];for(const [x,y,start]of [[w/2-r,-d/2+r,-Math.PI/2],[w/2-r,d/2-r,0],[-w/2+r,d/2-r,Math.PI/2],[-w/2+r,-d/2+r,Math.PI]])for(let i=0;i<5;i++){const a=start+i*Math.PI/8;points.push([x+r*Math.cos(a),y+r*Math.sin(a),z]);}points.push(points[0]);return points;};

/** Built once: real hollow containers, glazed profiles and instanced dry-food grains. */
export function buildKitchenCabinetProps(stored,{box,cup,tube,cylinder,mesh,mat,batch}){
 for(const item of KITCHEN_CABINET_ITEMS){
  const group=new THREE.Group();group.name=item.id;group.position.set(...item.at);group.userData.cabinetSide=item.side;stored.add(group);
  if(item.kind==='bowls')for(let i=0;i<3;i++){
   const b=cup(group,KITCHEN_CABINET_PROFILES.bowl,i===1?'#b6c8b9':'#f4ecdd','ceramic','ceramic-bowl');b.position.z=i*2.2;
   mesh(group,new THREE.TorusGeometry(8,.1,6,48),mat(i===1?'#91a99c':'#ded3ba','ceramic'),[0,0,6.15+i*2.2],'bowl-rolled-lip');
  }
  if(item.kind==='plates')for(let i=0;i<4;i++){
   const p=cup(group,KITCHEN_CABINET_PROFILES.plate,'#f3ecda','ceramic','ceramic-plate');p.position.z=i*.75;
   mesh(group,new THREE.TorusGeometry(8.6,.065,5,48),mat('#c8b68f','ceramic'),[0,0,1.62+i*.75],'plate-edge');
  }
  if(item.kind==='containers')for(let i=0;i<2;i++){
   const z=i*7.3,shape=roundedPath(new THREE.Shape(),18,16,1.5);shape.holes.push(roundedPath(new THREE.Path(),17.35,15.35,1.17));
   const wall=new THREE.ExtrudeGeometry(shape,{depth:5.8,steps:1,bevelEnabled:false,curveSegments:8});
   mesh(group,wall,mat('#d9e6e0','plastic'),[0,0,z+.45],'hollow-container-wall');box(group,[0,0,z+.3],[17.9,15.9,.6],'#d9e6e0',1.4,'plastic','container-bottom');
   box(group,[0,0,z+6.3],[18.6,16.6,.45],'#ecece0',1.55,'plastic','lid-seal');box(group,[0,0,z+6.8],[19,17,.8],i?'#a7bcb0':'#dbc9a5',1.6,'matte','snap-lid');
   box(group,[9.35,0,z+6.1],[.8,4.4,1.1],i?'#8ea69a':'#c6ae82',.3,'matte','lid-catch');
  }
  if(item.kind==='basket'){
   box(group,[0,0,.5],[18.5,15.5,1],'#cfc5a7',1.8,'matte','basket-bottom');
   for(const z of [2.3,5.5,8.7,10.2])tube(group,roundedLoop(19+z*.25,16+z*.25,z),z===10.2?.48:.24,'#d9cfb1','matte','basket-woven-rim');
   for(const sign of [-1,1]){for(let x=-7.5;x<=7.5;x+=2.5)tube(group,[[x,sign*7.8,1],[x*1.12,sign*9.3,10.2]],.2,'#c9bda0','matte','basket-weave');for(let y=-5;y<=5;y+=2.5)tube(group,[[sign*9.3,y,1],[sign*10.9,y*1.15,10.2]],.2,'#c9bda0','matte','basket-weave');}
  }
  if(item.kind==='jar'){
   const h=item.height,fill=h*.68;
   cup(group,[[0,0],[4.9,0],[5.8,.5],[6,1.3],[6,h-2.6],[5.65,h-1.3],[5.65,h-.5],[5.2,h-.5],[5.2,h-1.5],[5.5,h-2.8],[5.5,1.1],[0,1.1]],'#dfebe5','glass','thick-glass-jar');
   cylinder(group,[0,0,1+fill/2],4.85,fill,item.colour,'grain','dry-food-core');
   const food=batch(group,new THREE.SphereGeometry(1,10,7),mat('#ffffff','grain'),220,item.id+'-grains'),matrix=new THREE.Matrix4(),q=new THREE.Quaternion(),colour=new THREE.Color(item.colour);
   for(let i=0;i<220;i++){
    const a=i*2.399963,t=(i*37%101)/101,top=i>=160,r=top?Math.sqrt((i-159.5)/60)*4.6:4.75,z=top?fill+1.1+(i%3)*.08:1.4+(fill-.8)*(i+.5)/160;
    q.setFromEuler(new THREE.Euler(t*2,a,t));matrix.compose(new THREE.Vector3(Math.cos(a)*r,Math.sin(a)*r,z),q,new THREE.Vector3(item.id==='rice-jar'?.25:.48,item.id==='rice-jar'?.62:.64,item.id==='rice-jar'?.22:.4));food.setMatrixAt(i,matrix);food.setColorAt(i,colour.clone().multiplyScalar(.9+t*.15));
   }
   cylinder(group,[0,0,h-.55],5.8,.45,'#d7cfb8','matte','jar-gasket');cylinder(group,[0,0,h+.1],6.3,1.25,'#c1a27a','wood','wooden-jar-lid');
   mesh(group,new THREE.TorusGeometry(5.85,.12,5,40),mat('#a88b65','wood'),[0,0,h+.76],'lid-grain-ring');
  }
  if(item.kind==='stockpot'){
   cup(group,KITCHEN_CABINET_PROFILES.pot,'#c8cfcb','brushed','stored-pot');
   cylinder(group,[0,0,.45],10.6,.8,'#b4bdb9','brushed','pot-sandwich-base');
   const lid=cup(group,[[0,3.1],[5,2.9],[10,1.5],[12.3,.25],[12.2,0],[10,1.2],[5,2.6],[0,2.8]],'#e1e9e3','glass','glass-pot-lid');lid.position.z=18.25;
   mesh(group,new THREE.TorusGeometry(12.25,.25,8,48),mat('#bfc7c3','metal'),[0,0,18.5],'lid-steel-rim');cylinder(group,[0,0,22.25],1.8,1.9,'#465049','matte','lid-knob');
   for(const sign of [-1,1]){tube(group,[[-4,sign*11.8,12.5],[-4,sign*15,14],[4,sign*15,14],[4,sign*11.8,12.5]],.5,'#b9c2bc','metal','pot-handle-bracket');box(group,[0,sign*15.2,14],[7.2,2,2.1],'#48534b',.7,'matte','pot-cool-grip');}
  }
  if(item.kind==='pan'){
   group.rotation.y=Math.PI/2;cup(group,KITCHEN_CABINET_PROFILES.pan,'#47544d','matte','nonstick-pan');
   mesh(group,new THREE.TorusGeometry(8.35,.15,6,48),mat('#b9c5bc','metal'),[0,0,3.12],'pan-rolled-rim');box(group,[-8.8,0,1.7],[3,1.5,.65],'#bac3bd',.3,'metal','pan-handle-join');
   const handle=roundedPath(new THREE.Shape(),7.3,2.6,1.1),hole=new THREE.Path();hole.absellipse(-2.3,0,.55,.65,0,Math.PI*2,true);handle.holes.push(hole);
   mesh(group,new THREE.ExtrudeGeometry(handle,{depth:1.55,steps:1,bevelEnabled:true,bevelSegments:2,bevelSize:.12,bevelThickness:.12,curveSegments:10}),mat('#b99c76','wood'),[-12.5,0,.9],'pan-grip-with-hanging-hole');
  }
 }
}
