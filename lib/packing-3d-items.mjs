import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {packingItemShape} from './packing-figure-layout.mjs';
/** Recognisable solids at real relative dimensions. Soft meshes have independent, deformable vertices. */
export function createPackingItemFactory({geometry,mesh,finish,rod,curve}){
 const dynamic=new Set();
 const V=p=>new THREE.Vector3(...p);
 function part(parent,key,make,colour,style='plastic',at=[0,0,0]){return mesh(parent,geometry('real:'+key,make),finish(colour,style),at);}
 function box(parent,x,y,z,w,d,h,r,colour,style='plastic'){
  const radius=Math.max(.008,Math.min(r,w*.48,d*.48,h*.48));return part(parent,['box',w,d,h,radius].join(),()=>new RoundedBoxGeometry(w,d,h,3,radius),colour,style,[x,y,z+h/2]);
 }
 function line(parent,points,colour,r=.035,style='cotton',closed=false){const object=curve(parent,points,colour,r,closed);object.material=finish(colour,style);return object;}
 function path(parent,points,z,depth,colour,style='plastic',bevel=.08){
  return part(parent,'path:'+JSON.stringify([points,depth,bevel]),()=>{const s=new THREE.Shape();s.moveTo(...points[0]);for(let i=1;i<points.length;i++)s.lineTo(...points[i]);s.closePath();return new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3,steps:1,curveSegments:16});},colour,style,[0,0,z]);
 }
 function disk(parent,x,y,z,rx,ry,colour,style='plastic'){
  const o=part(parent,'disc',()=>new THREE.CircleGeometry(1,40),colour,style,[x,y,z]);o.scale.set(rx,ry,1);return o;
 }
 function torus(parent,x,y,z,r,tube,colour,style='metal',sx=1,sy=1){const o=part(parent,'torus:'+r+':'+tube,()=>new THREE.TorusGeometry(r,tube,8,40),colour,style,[x,y,z]);o.scale.set(sx,sy,1);return o;}
 function cylinder(parent,a,b,r,colour,style='plastic',r2=r){
  const A=V(a),B=V(b),length=A.distanceTo(B);const o=part(parent,['cyl',r,r2,length].join(),()=>new THREE.CylinderGeometry(r2,r,length,32),colour,style,A.clone().add(B).multiplyScalar(.5).toArray());o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),B.sub(A).normalize());return o;
 }
 function soft(parent,x,y,z,w,d,h,colour,style='cotton',seed=1){
  const radius=Math.min(h*.45,1.8),base=geometry('real:soft:'+JSON.stringify([w,d,h,seed]),()=>{
   const g=new RoundedBoxGeometry(w,d,h,4,radius),p=g.attributes.position;
   for(let i=0;i<p.count;i++){
    const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i),u=X/(w/2),v=Y/(d/2),top=Math.max(0,Z/h+.5),edge=Math.pow(Math.max(0,(1-u*u)*(1-v*v)),.65);
    const fold=(Math.sin(v*6+u*2+seed)*.12+Math.sin(u*8-v*3+seed)*.07)*h;
    p.setXYZ(i,X+Math.sin(v*7+seed)*.035*h*top,Y+Math.sin(u*5+seed)*.045*h*top,Z+top*edge*fold+.06*h*Math.cos(v*4)*top);
   }g.computeVertexNormals();return g;
  });
  const g=base.clone(),o=mesh(parent,g,finish(colour,style),[x,y,z+h/2]);dynamic.add(g);
  o.userData.soft={rest:g.attributes.position.array.slice(),h,compression:0,velocity:0,phase:seed};o.userData.dynamicGeometry=true;return o;
 }
 function seams(parent,w,d,h,colour,style='cotton'){
  line(parent,[[-w*.43,-d*.36,h*.92],[-w*.46,0,h*.98],[-w*.43,d*.4,h*.93],[0,d*.43,h*.96],[w*.43,d*.4,h*.93]],colour,.027,style);
 }
 function zipper(parent,x,y,z,length,colour='#aaa99c',along='x'){
  const p=(a,b,c)=>along==='x'?[x+a,y+b,z+c]:[x+b,y+a,z+c];
  line(parent,[p(-length/2,0,0),p(0,0,.015),p(length/2,0,0)],'#464e50',.075,'nylon');
  // The zipper teeth share one geometry/material and do not create dozens of draw calls.
  const positions=[],indices=[];
  for(let t=-length/2;t<length/2;t+=.28){const at=positions.length/3;for(const q of [p(t,-.09,.035),p(t+.12,-.09,.035),p(t+.12,.09,.035),p(t,.09,.035)])positions.push(...q);indices.push(at,at+1,at+2,at,at+2,at+3);}
  part(parent,'teeth:'+JSON.stringify([x,y,z,length,along]),()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();return g;},colour,'metal');
  const pull=box(parent,...p(length*.31,.2,.06),.35,.85,.12,.05,colour,'metal');pull.rotation.z=-.2;
 }
 function garment(parent,kind,w,d,h){
  const col={clothes:'#caa28b',jacket:'#829ba3',sleepwear:'#99b0be',trousers:'#597d94',laundrybag:'#b9baa1'}[kind];
  if(kind==='trousers'){
   for(const s of [-1,1]){soft(parent,s*w*.235,.2,0,w*.46,d*.96,h*.82,col,'denim',s+4);line(parent,[[s*w*.39,-d*.33,h*.76],[s*w*.4,0,h*.84],[s*w*.39,d*.4,h*.77]],'#b8ab82',.031,'cotton');}
   soft(parent,0,-d*.4,h*.7,w*.97,d*.15,h*.23,'#54758c','denim',2);
   for(const s of [-1,1]){line(parent,[[s*.8,-d*.35,h*.95],[s*w*.25,-d*.19,h*.88],[s*w*.43,-d*.24,h*.84]],'#bcae85',.04);box(parent,s*w*.32,-d*.4,h*.96,.55,d*.17,.1,.045,col,'denim');}
   cylinder(parent,[.4,-d*.42,h*.96],[.4,-d*.42,h*1.02],.23,'#bba477','metal');
   line(parent,[[0,-d*.34,h*.94],[.3,-d*.14,h*.9],[.1,d*.05,h*.86]],'#a29573',.04);
   for(const s of [-1,1])line(parent,[[s*w*.43,d*.38,h*.76],[s*w*.24,d*.39,h*.79],[s*w*.04,d*.38,h*.76]],'#b8ab82',.034);
  }else if(kind==='laundrybag'){
   soft(parent,0,.25,0,w*.97,d*.94,h*.88,col,'nylon',5);seams(parent,w,d,h,'#92987d','nylon');
   for(let i=-3;i<=3;i++)line(parent,[[i*w*.1,-d*.32,h*.9],[i*w*.075,-d*.4,h*.96]],'#9da285',.04,'nylon');
   line(parent,[[-w*.35,-d*.36,h*.95],[0,-d*.4,h],[w*.35,-d*.36,h*.95]],'#6f7c68',.065,'nylon');
   line(parent,[[-w*.15,-d*.39,h],[0,-d*.49,h],[w*.11,-d*.44,h],[-w*.05,-d*.39,h]],'#e0d8bb',.08,'cotton');
  }else{
   soft(parent,0,0,0,w*.99,d*.98,h*.34,col,'cotton',1);soft(parent,0,-.12,h*.25,w*.94,d*.93,h*.63,col,kind==='jacket'?'nylon':'cotton',3);
   // Folded sleeves and the rolled hem remain visibly layered rather than a single cuboid.
   for(const s of [-1,1]){const sleeve=soft(parent,s*w*.34,-d*.17,h*.82,w*.25,d*.42,h*.2,col,'cotton',s+6);sleeve.rotation.z=s*.18;line(parent,[[s*w*.46,-d*.36,h*.78],[s*w*.32,-d*.08,h*.82],[s*w*.27,d*.02,h*.77]],kind==='clothes'?'#b78f78':'#738f9b',.038);}
   seams(parent,w*.95,d*.94,h,kind==='clothes'?'#dfbba0':'#d0d9d7');
   if(kind==='clothes'){
    disk(parent,0,-d*.32,h*1.04,w*.145,d*.115,'#99725e','cotton');torus(parent,0,-d*.32,h*1.065,w*.15,.1,'#e0b99c','cotton',1,.59);
    box(parent,0,-d*.42,h*1.08,1.1,.45,.025,.01,'#eee7d4','cotton');
   }else if(kind==='jacket'){
    line(parent,[[-w*.2,-d*.35,h*.94],[-w*.16,-d*.46,h*1.03],[0,-d*.48,h*1.04],[w*.16,-d*.46,h*1.03],[w*.2,-d*.35,h*.94]],'#adc0c4',.19,'nylon');
    zipper(parent,0,0,h*.94,d*.69,'#c0c9c6','y');
    for(const s of [-1,1])line(parent,[[s*w*.26,d*.05,h*.96],[s*w*.35,d*.19,h*.91]],'#5d7c87',.05,'nylon');
   }else{
    for(const s of [-1,1]){path(parent,[[s*.2,-d*.23],[s*w*.21,-d*.41],[s*w*.17,-d*.17],[s*.1,-d*.07]],h*.89,.06,'#b9ccd2','cotton',.025);line(parent,[[s*w*.2,-d*.4,h*.99],[s*w*.17,-d*.17,h*.99],[s*.1,-d*.07,h*.99]],'#eee7d7',.055);}
    line(parent,[[0,-d*.07,h*.98],[0,d*.38,h*.95]],'#e9e2d4',.045);for(const y of [-.04,.12,.28])cylinder(parent,[.4,d*y,h*.97],[.4,d*y,h*1.01],.18,'#ece6d6');
    line(parent,[[w*.2,d*.03,h*.97],[w*.38,d*.03,h*.97],[w*.38,d*.2,h*.95],[w*.2,d*.2,h*.95],[w*.2,d*.03,h*.97]],'#dedfd3',.035);
   }
  }
 }
 function sneaker(parent,x){
  const g=new THREE.Group();g.position.x=x;g.rotation.z=x<0?-.025:.025;parent.add(g);
  const outline=[[-2.2,-12],[-3.1,-10.6],[-3.3,-5],[-3,2],[-2.7,9.4],[-1.7,12],[1.5,12],[2.7,10.5],[3,3],[3.3,-5],[3,-10.5],[1.8,-12]];
  path(g,outline,.22,.75,'#e4e1d6','rubber',.25);path(g,outline,0,.19,'#64716d','rubber',.1);
  // Foot-shaped upper: a low toe, arched vamp and a genuinely open heel collar.
  const stations=[[-11,1.5,1.1],[-9,2.8,2.2],[-5,3,3.2],[0,2.75,4.1],[4,2.6,5.3],[9,2.4,5.6],[11,1.5,4.6]];
  const pts=[],idx=[],N=16;for(const [y,rx,height] of stations)for(let j=0;j<=N;j++){const a=j/N*Math.PI;pts.push(-rx*Math.cos(a),y,1.1+height*Math.sin(a));}
  for(let k=0;k<stations.length-1;k++)for(let j=0;j<N;j++){const a=k*(N+1)+j,b=a+N+1;const midY=(stations[k][0]+stations[k+1][0])/2,arc=(j+.5)/N*Math.PI;if(!(midY>4&&midY<10&&arc>.65&&arc<2.5))idx.push(a,b,b+1,a,b+1,a+1);}
  const upper=part(g,'shoe-upper',()=>{const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));geo.setIndex(idx);geo.computeVertexNormals();return geo;},'#bdb4a4','nylon');upper.material.side=THREE.DoubleSide;
  // Toe/end caps and heel patch; dark recessed opening replaces the old painted circle.
  box(g,0,-10,1.1,4.5,3.2,1.65,.7,'#c9bfab','leather');box(g,0,10,1.2,3.5,2.9,2.5,.65,'#8f9c95','leather');
  const opening=part(g,'shoe-opening',()=>new THREE.CylinderGeometry(1.52,1.23,1.1,32,1,true), '#707971','cotton',[0,7.5,4.8]);opening.rotation.x=Math.PI/2;opening.scale.z=1.6;opening.material.side=THREE.DoubleSide;
  disk(g,0,7.5,4.26,1.22,2.1,'#626d65','cotton');torus(g,0,7.5,5.5,1.7,.25,'#cec5b3','cotton',1,1.55);
  function arch(y,x=0){let a=stations[0],b=stations[1];for(let i=0;i<stations.length-1;i++)if(y>=stations[i][0]){a=stations[i];b=stations[i+1];}const t=Math.max(0,Math.min(1,(y-a[0])/(b[0]-a[0]))),radius=a[1]+(b[1]-a[1])*t,height=a[2]+(b[2]-a[2])*t;return 1.1+height*Math.sqrt(Math.max(0,1-(x/radius)**2));}
  const tongue=part(g,'shoe-tongue',()=>{const points=[],uv=[],index=[];for(let j=0;j<=12;j++)for(let i=0;i<=6;i++){const x=(i/6-.5)*2.4,y=-5+j/12*10;points.push(x,y,arch(y,x)+.09);uv.push(i/6,j/12);if(j<12&&i<6){const k=j*7+i;index.push(k,k+1,k+8,k,k+8,k+7);}}const out=new THREE.BufferGeometry();out.setAttribute('position',new THREE.Float32BufferAttribute(points,3));out.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));out.setIndex(index);out.computeVertexNormals();return out;},'#cec6b4','cotton');
  for(const y of [-4,-1,2,4.2]){
   for(const s of [-1,1])torus(g,s*1.38,y,arch(y,s*1.38)+.12,.19,.06,'#a4a99d','metal');
   line(g,[[-1.38,y,arch(y,-1.38)+.22],[0,y+.65,arch(y+.65,0)+.24],[1.38,y+.15,arch(y+.15,1.38)+.22]],'#ede5d2',.1);
  }
  line(g,[[-1,4.3,arch(4.3,-1)+.22],[-1.6,5.2,6.9],[-.2,5.3,7],[.1,4.3,6.82],[1.4,5,6.9],[.7,5.5,7],[0,4.4,6.88]],'#eee6d3',.09);
  for(const s of [-1,1])line(g,[[s*2.6,-8,2.2],[s*2.8,-3,2.6],[s*2.4,2,2.7],[s*2.3,8,2]],'#dfd6c3',.035);
  for(let y=-9;y<10;y+=2.5)line(g,[[-2.8,y,.55],[-1,y-.2,.55]],'#b0b6a8',.025,'rubber');
 }
 function build(item){
  const parent=new THREE.Group(),kind=item.kind,{w,d,h}=packingItemShape(kind);parent.name='item:'+kind;parent.userData.kind=kind;parent.userData.itemId=item.id;
  if(item.demo===true&&item.practiceRoll===true&&kind==='clothes'){
   const radius=3.4;parent.name='item:clothes:practice-roll';
   cylinder(parent,[-w*.43,0,radius],[w*.43,0,radius],radius,'#caa28b','cotton');
   for(const sign of [-1,1]){const points=[];for(let i=0;i<=60;i++){const a=i/60*Math.PI*4,r=.3+i/60*(radius-.55);points.push([sign*(w*.43+.025),Math.cos(a)*r,radius+Math.sin(a)*r]);}line(parent,points,'#dfbba0',.045);}
  }else if(['clothes','jacket','sleepwear','trousers','laundrybag'].includes(kind))garment(parent,kind,w,d,h);
  else if(kind==='underwear'){
   const contour=[[-5.3,-4],[5.3,-4],[5,-1.8],[3.5,-1],[2,1],[1.3,4],[-1.3,4],[-2,1],[-3.5,-1],[-5,-1.8]];
   const cloth=path(parent,contour,.12,.55,'#e7dcc7','cotton',.17),g=cloth.geometry.clone();cloth.geometry=g;dynamic.add(g);cloth.userData.dynamicGeometry=true;cloth.userData.soft={rest:g.attributes.position.array.slice(),h:1,compression:0,velocity:0,phase:1};
   soft(parent,0,-3.4,.62,10.4,1.1,.26,'#c9c5ae','cotton',6);
   for(const s of [-1,1])line(parent,[[s*4.7,-1.8,.85],[s*2.7,-.2,.91],[s*1.2,3.65,.82]],'#c0b59e',.065);
   line(parent,[[-1,-2.5,.88],[-1.3,0,.9],[0,2.9,.86],[1.3,0,.9],[1,-2.5,.88]],'#f0e7d4',.035);
  }else if(kind==='shoes'){sneaker(parent,-4.4);sneaker(parent,4.4);}
  else if(kind==='phone'){
   box(parent,0,0,0,w,d,.72,.35,'#788b8c','metal');box(parent,0,0,.7,w-.24,d-.24,.07,.03,'#24363d','glass');
   box(parent,0,0,.77,w-.65,d-1.05,.025,.012,'#71979c','glass');box(parent,0,-d*.41,.8,2.45,.36,.026,.01,'#162b31','glass');
   for(const y of [-3.2,-1.5])box(parent,-w/2-.05,y,.23,.14,1.05,.3,.06,'#a9b7b2','metal');box(parent,w/2+.04,-1,.2,.12,1.6,.32,.04,'#a9b7b2','metal');
   box(parent,0,d/2+.02,.2,1.35,.05,.22,.02,'#303d40');for(const x of [-2.5,-2,2,2.5])box(parent,x,d/2+.03,.28,.13,.055,.13,.04,'#303d40');
   // Back camera housing is visible when the phone tips over.
   box(parent,-1.7,-4.7,-.14,2.5,3.5,.15,.06,'#9baea8','metal');for(const y of [-5.5,-3.9]){const c=cylinder(parent,[-1.8,y,-.2],[-1.8,y,-.13],.58,'#2b3d40','glass');c.name='phone-back-camera';}
   line(parent,[[-1.2,5.65,.81],[1.2,5.65,.81]],'#c5d9d4',.045,'glass');
  }else if(kind==='laptop'){
   box(parent,0,0,.05,w,d,h*.43,.3,'#b7c5c5','metal');box(parent,0,0,h*.51,w,d,h*.43,.3,'#c6cfca','metal');
   line(parent,[[-w*.47,-d*.47,h*.48],[w*.47,-d*.47,h*.48]],'#657b7e',.045,'rubber');cylinder(parent,[-w*.38,d*.45,h*.49],[w*.38,d*.45,h*.49],.19,'#7f9598','metal');
   for(const x of [-w*.37,w*.37])for(const y of [-d*.36,d*.36])box(parent,x,y,-.03,1.7,.8,.1,.04,'#65736e','rubber');
   for(const y of [-6,-3.5])box(parent,-w/2-.02,y,.25,.06,1.3,.27,.035,'#536767','metal');disk(parent,0,0,h*.97,1.15,1.15,'#8ca3a4','metal');
  }else if(kind==='wallet'||kind==='documents'||kind==='book'){
   const wallet=kind==='wallet',book=kind==='book',card=item.id==='work_access',colour=wallet?'#b78d66':book?'#728f9b':card?'#e1ded0':'#41655f';
   box(parent,0,0,.05,w,d,h,.25,colour,wallet||!book&&!card?'leather':card?'plastic':'cotton');
   if(book||kind==='documents'&&!card){
    box(parent,.12,.1,.17,w-.5,d-.5,h-.24,.08,'#e4dfcd','paper');box(parent,0,0,h*.94,w,d,.11,.05,colour,book?'cotton':'leather');
    for(let z=.3;z<h-.14;z+=.17)line(parent,[[w*.48,-d*.43,z],[w*.48,d*.43,z]],'#c6c3af',.013,'paper');
    box(parent,-w*.44,0,.05,.45,d,h,.13,colour,book?'cotton':'leather');
    if(book){box(parent,w*.23,d*.48,h*.45,.6,1.4,.07,.025,'#cba579','cotton');line(parent,[[-w*.23,-d*.19,h+ .075],[w*.25,-d*.19,h+.075]],'#cad5ca',.07);line(parent,[[-w*.15,-d*.07,h+.075],[w*.18,-d*.07,h+.075]],'#cad5ca',.04);}
    else{torus(parent,0,-1,h+.09,1.5,.045,'#d2ba77','metal');for(const t of [-1,0,1])line(parent,[[-1.2,-1+t*.5,h+.09],[1.2,-1+t*.5,h+.09]],'#d2ba77',.035,'metal');line(parent,[[-2,3.3,h+.1],[2,3.3,h+.1]],'#d2ba77',.08,'metal');}
   }else if(wallet){
    line(parent,[[-w*.43,-d*.41,h+.05],[-w*.43,d*.41,h+.05],[w*.42,d*.41,h+.05],[w*.42,-d*.41,h+.05],[-w*.43,-d*.41,h+.05]],'#e0c29b',.027);
    box(parent,w*.33,0,h*.95,w*.31,2.1,.19,.07,'#a97f59','leather');cylinder(parent,[w*.35,0,h+ .2],[w*.35,0,h+.27],.29,'#c6b17b','metal');
    line(parent,[[-w*.45,-d*.42,.4],[w*.43,-d*.42,.4]],'#816447',.04,'leather');
   }else{box(parent,-w*.23,0,h+.05,w*.34,d*.56,.03,.01,'#99b4bd');disk(parent,-w*.23,-d*.07,h+.09,w*.1,w*.1,'#e2cdaf');box(parent,-w*.23,d*.11,h+.09,w*.24,d*.14,.03,.01,'#546f7b');for(const y of [-2,0,2])line(parent,[[.4,y,h+.09],[w*.36,y,h+.09]],'#7d9896',.065);}
  }else if(kind==='keys'){
   torus(parent,-.3,-2,.4,1.65,.22,'#b9c2b8');torus(parent,-.3,-2,.48,1.47,.13,'#d2d8ca');
   for(const [x,angle,colour] of [[-.6,-.23,'#b7bdaf'],[.7,.15,'#c6ad73']]){
    const g=new THREE.Group();g.position.set(x,-.1,.2);g.rotation.z=angle;parent.add(g);torus(g,0,0,.18,.72,.23,colour);
    path(g,[[-.35,.65],[.35,.65],[.35,3.8],[.95,3.8],[.95,4.4],[.35,4.4],[.35,4.9],[-.35,4.9]],0,.18,colour,'metal',.04);
   }box(parent,-1.3,1.5,.35,2.2,3.8,.5,.23,'#425c59','rubber');box(parent,-1.3,1.6,.85,1.4,2.5,.025,.01,'#718782');
  }else if(kind==='charger'){
   box(parent,-2.6,-1.3,.05,4.5,4.9,2.7,.5,'#e6e3d7');for(const x of [-3.6,-1.7])box(parent,x,-4.4,.8,.52,1.55,.68,.12,'#b8c3b9','metal');
   box(parent,-2.6,1.17,1,.06,1.15,.6,.06,'#384e50');
   for(let i=0;i<3;i++)line(parent,[[2.3,3.7-i*.3,.36+i*.21],[4,1,.36+i*.21],[3,-1.7,.36+i*.21],[.5,-1.2,.36+i*.21],[.3,1.6,.36+i*.21],[2.3,3.7-i*.3,.36+i*.21]],'#dfdfd2',.19,'rubber');
   line(parent,[[2.3,3.3,.8],[1.7,4.1,.7],[.2,4.2,.6]],'#dfdfd2',.18,'rubber');box(parent,-.4,4.2,.35,1.3,.65,.48,.17,'#d6d8cb');box(parent,-1.2,4.2,.4,.45,.55,.35,.1,'#9caaa4','metal');
   box(parent,3.1,-2.2,.25,1.5,.9,.65,.23,'#e8e6d8');box(parent,3.1,-3,.4,.7,.7,.3,.1,'#a9b6ac','metal');
  }else if(kind==='bottle'){
   cylinder(parent,[0,-7.1,3.3],[0,8.5,3.3],3.2,'#87a99b','metal');cylinder(parent,[0,-8.7,3.3],[0,-7.1,3.3],1.65,'#98b1a0','metal',3.2);
   cylinder(parent,[0,-10.1,3.3],[0,-8.7,3.3],1.77,'#d7c59d','plastic');cylinder(parent,[0,8.5,3.3],[0,8.8,3.3],3.05,'#819890','rubber');
   for(let i=0;i<20;i++){const a=i/20*Math.PI*2,x=Math.cos(a)*1.79,z=3.3+Math.sin(a)*1.79;cylinder(parent,[x,-10,z],[x,-8.9,z],.04,'#b9ad8b');}
   line(parent,[[0,-9.4,4.9],[0,-10.5,5.7],[0,-11,4.5],[0,-9.4,4.9]],'#6b8174',.2,'rubber');
  }else if(kind==='umbrella'){
   cylinder(parent,[0,-9,2.1],[0,9.5,2.1],1.9,'#6e839c','nylon',1.25);
   for(let i=0;i<8;i++){const a=i/8*Math.PI*2;line(parent,[[Math.cos(a)*1.25,-8.8,2.1+Math.sin(a)*1.25],[Math.cos(a)*1.9,-2,2.1+Math.sin(a)*1.9],[Math.cos(a)*1.9,8.7,2.1+Math.sin(a)*1.9]],'#a0afbd',.045,'nylon');}
   box(parent,0,0,4,3.2,1.45,.2,.08,'#506b85','nylon');cylinder(parent,[0,-11.9,2.1],[0,-9,2.1],.17,'#b3c1b5','metal');line(parent,[[0,9.5,2.1],[0,11,2.1],[1.2,11.6,2.1],[1.7,10.6,2.1]],'#485f5a',.35,'rubber');
  }else if(kind==='dental'){
   line(parent,[[-4.4,6.2,.55],[-4.6,2,.5],[-4.3,-1,.55],[-4.7,-4.8,.8]],'#89adae',.48,'plastic');box(parent,-4.7,-5.1,.65,1.7,3.1,.55,.25,'#e4e0d2');
   // Bristles are merged in one indexed geometry, not represented by a solid painted block.
   const bristles=[];for(let y=-6.2;y<=-4.1;y+=.42)for(let x=-5.2;x<=-4.1;x+=.34)bristles.push([x,y,1.2]);
   const bg=geometry('real:bristles',()=>{const g=new THREE.BufferGeometry(),p=[],idx=[];for(const [x,y,z] of bristles){const at=p.length/3;for(const [u,v,w] of [[-.08,-.09,0],[.08,-.09,0],[.08,.09,0],[-.08,.09,0],[-.07,-.08,.62],[.07,-.08,.62],[.07,.08,.62],[-.07,.08,.62]])p.push(x+u,y+v,z+w);for(const face of [[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7]])idx.push(at+face[0],at+face[1],at+face[2],at+face[0],at+face[2],at+face[3]);}g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();return g;});mesh(parent,bg,finish('#bdcec1','nylon'));
   soft(parent,1.7,-1,.17,4.9,8.6,1.3,'#e6e1d0','plastic',7);box(parent,1.7,-5.4,.3,5.2,.4,.95,.08,'#d9d7c5');box(parent,1.7,-1,1.51,3.3,3.8,.025,.01,'#6d9d8c');cylinder(parent,[1.7,3.3,.9],[1.7,4.4,.9],.9,'#d2d4bd');cylinder(parent,[1.7,4.4,.9],[1.7,6,.9],1.1,'#a3b7ac');
  }else{
   const colour=kind==='pouch'?'#bea77c':kind==='care'?'#99ad9a':'#8b9d8c',fabric=kind==='pouch'?'nylon':'cotton';
   soft(parent,0,0,.05,w*.96,d*.95,h*.88,colour,fabric,8);soft(parent,0,0,h*.75,w*.9,d*.86,h*.21,kind==='pouch'?'#c9b58b':'#b0bda6',fabric,3);
   zipper(parent,0,0,h*.98,w*.79);line(parent,[[-w*.42,-d*.34,h*.79],[-w*.43,d*.33,h*.78],[0,d*.43,h*.83],[w*.43,d*.33,h*.78]],'#d5cfb4',.038,fabric);
   if(kind!=='pouch'){line(parent,[[-w*.14,-d*.33,h*.91],[-w*.13,-d*.48,h*1.01],[w*.13,-d*.48,h*1.01],[w*.14,-d*.33,h*.91]],'#62796a',.13,'nylon');box(parent,0,-d*.22,h*.99,w*.22,1.25,.035,.012,'#dedac7','cotton');}
  }
  parent.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(parent);parent.userData.dimensions={w:bounds.max.x-bounds.min.x,d:bounds.max.y-bounds.min.y,h:bounds.max.z-bounds.min.z,cx:(bounds.min.x+bounds.max.x)/2,cy:(bounds.min.y+bounds.max.y)/2,cz:(bounds.min.z+bounds.max.z)/2};
  return parent;
 }
 /** Damped elastic surface response: a landing compresses cloth; inertia shears it slightly before recovery. */
 function deform(object,dt,impact=0,velocity=[0,0]){
  let moving=false;object.traverse(o=>{const s=o.userData.soft;if(!s)return;if(!impact&&s.compression===0&&s.velocity===0&&Math.abs(velocity[0])+Math.abs(velocity[1])<.001&&!s.deformed)return;const step=Math.min(.04,Math.max(0,dt));s.velocity-=Math.min(impact,3)*s.h*.9;
   s.velocity+=(-85*s.compression-15*s.velocity)*step;s.compression=Math.max(-s.h*.15,Math.min(s.h*.045,s.compression+s.velocity*step));
   if(Math.abs(s.compression)+Math.abs(s.velocity)<.0003){s.compression=0;s.velocity=0;}else moving=true;s.deformed=Math.abs(s.compression)+Math.abs(velocity[0])+Math.abs(velocity[1])>.0001;
   const p=o.geometry.attributes.position,a=s.rest;for(let i=0;i<p.count;i++){const k=i*3,z=a[k+2],weight=Math.max(0,Math.min(1,z/s.h+.5));p.setXYZ(i,a[k]+weight*velocity[0]*.012,a[k+1]+weight*velocity[1]*.012,z+s.compression*weight*(.7+.3*Math.cos(a[k+1]*.7)));}p.needsUpdate=true;o.geometry.computeVertexNormals();o.geometry.computeBoundingSphere();
  });return moving;
 }
 function release(object){object.traverse(o=>{if(o.userData.dynamicGeometry&&dynamic.delete(o.geometry))o.geometry.dispose();});}
 return {build,deform,release,dispose(){for(const g of dynamic)g.dispose();dynamic.clear();}};
}
