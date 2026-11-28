import * as THREE from 'three';

const noise=i=>{const n=Math.sin(i*127.1+31.7)*43758.5453;return n-Math.floor(n);};
function leafGeometry(){
 const vertices=[],indices=[];
 for(let i=0;i<=14;i++)for(let j=0;j<=6;j++){
  const u=i/14,v=j/3-1,w=Math.pow(Math.sin(Math.PI*u),.85)*(.7+.24*u);
  vertices.push((u-.4)*5.8,v*w,Math.sin(u*Math.PI)*.55+Math.abs(v)*.22+Math.sin(u*13+v*4)*.055);
 }
 for(let i=0;i<14;i++)for(let j=0;j<6;j++){const a=i*7+j,b=a+7;indices.push(a,b,a+1,a+1,b,b+1);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
function eggGeometry(){
 const g=new THREE.CylinderGeometry(5.6,5.5,.65,64,3);g.rotateX(Math.PI/2);const a=g.attributes.position;
 for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),angle=Math.atan2(y,x),r=Math.hypot(x,y),w=1+.022*Math.sin(angle*7)+.014*Math.cos(angle*11);a.setXYZ(i,x*w,y*w,a.getZ(i)+Math.min(1,r/5.6)*(.07*Math.sin(angle*9)+.045*Math.sin(angle*17)));}
 a.needsUpdate=true;g.computeVertexNormals();return g;
}
function tomatoShape(r=2){const s=new THREE.Shape();s.moveTo(0,0);s.lineTo(r,0);s.absarc(0,0,r,0,Math.PI*.7,false);s.lineTo(0,0);return s;}

/** Organic silhouettes, cut faces and food-specific surfaces; no external textures.
 * Shared geometries and instancing keep repeat visits allocation-free. */
export function createKitchenFoodBuilder(api){
 const {box,cylinder,tube,mesh,mat,trackMaterial,batch}=api;
 const leaf=leafGeometry(),egg=eggGeometry(),unit=new THREE.SphereGeometry(1,16,10),crumb=new THREE.IcosahedronGeometry(1,1),ring=new THREE.TorusGeometry(.28,.095,6,12);
 const wedge=new THREE.ExtrudeGeometry(tomatoShape(),{depth:1.1,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.1,bevelThickness:.1,curveSegments:16});
 const cut=new THREE.ShapeGeometry(tomatoShape(1.85),20),matrix=new THREE.Matrix4(),quaternion=new THREE.Quaternion();
 const scatter=(parent,g,material,n,name,pose)=>{
  const instances=batch(parent,g,material,n,name);
  for(let i=0;i<n;i++){const p=pose(i),e=new THREE.Euler(...(p.rotation||[0,0,0]));quaternion.setFromEuler(e);matrix.compose(new THREE.Vector3(...p.at),quaternion,new THREE.Vector3(...p.scale));instances.setMatrixAt(i,matrix);}
  instances.instanceMatrix.needsUpdate=true;return instances;
 };
 return function food(parent,item,recipe,mutable=false){
  const group=new THREE.Group();group.name=item.kind+'-food';parent.add(group);const changing=[],finishes=[];
  const foodMat=(colour,kind='grain')=>{const material=mutable?trackMaterial(mat(colour,kind).clone()):mat(colour,kind);if(mutable)changing.push(material);return material;};
  const fixed=(colour,roughness=.5)=>{const m=trackMaterial(mat(colour,'grain').clone());m.roughness=roughness;return m;};
  const ellipsoid=(parent,at,scale,material,name)=>{const o=mesh(parent,unit,material,at,name);o.scale.set(...scale);return o;};
  const scallions=(parent,n,r,z)=>scatter(parent,ring,mat('#5f9445','leaf'),n,'cut-scallion-rings',i=>{const a=i*2.3999,d=Math.sqrt((i+.5)/n)*r;return {at:[Math.cos(a)*d,Math.sin(a)*d,z+(i%3)*.05],scale:[.7+noise(i)*.6,1,1],rotation:[noise(i+1)*.5,noise(i+2)*.5,a]};});
  if(['oil','water','seasoning'].includes(item.kind)){
   const colour=mutable&&item.kind==='water'&&recipe.id==='soup'?'#dc9c57':mutable&&item.kind==='seasoning'&&recipe.id==='tofu'?'#c9663f':item.colour;
   const material=foodMat(colour,item.kind==='water'?'water':'enamel');material.roughness=.16;
   cylinder(group,[0,0,.08],4.5,.18,material,'matte','liquid-meniscus');
   if(mutable&&recipe.id==='soup')scatter(group,unit,mat('#edc27c','enamel'),12,'broth-oil-droplets',i=>({at:[Math.sin(i*2.4)*3.8,Math.cos(i*2.4)*3.8,.2],scale:[.12+noise(i)*.15,.12,.015]}));
  }
  if(item.kind==='egg'&&!mutable){
   cylinder(group,[0,0,.1],5.6,.22,'#edc04e','enamel','beaten-egg-mixture');
   scatter(group,unit,mat('#f7dc83','enamel'),16,'egg-mixture-bubbles',i=>({at:[Math.sin(i*2.4)*4.4,Math.cos(i*2.4)*4.4,.23],scale:[.08+noise(i)*.12,.1,.025]}));
   if(recipe.tool==='pan')scallions(group,22,4.8,.24);
  }else if(item.kind==='egg'&&recipe.tool==='pan'){
   mesh(group,egg,foodMat('#f2c552','enamel'),[0,0,.4],'omelette-soft-scalloped-edge');
   const browning=new THREE.Group();browning.name='omelette-golden-speckles';group.add(browning);finishes.push(browning);
   scatter(browning,unit,mat('#bf8538','grain'),42,'lightly-browned-egg',i=>{const a=i*2.4,r=Math.sqrt((i+.5)/42)*5.25;return {at:[Math.cos(a)*r,Math.sin(a)*r,.74],scale:[.09+noise(i)*.32,.06+noise(i+4)*.18,.017]};});
   scallions(group,28,5.15,.79);
  }else if(item.kind==='egg'){
   const material=foodMat('#f5d991','enamel');material.roughness=.5;
   for(let i=0;i<23;i++){
    const a=i*2.3999,r=Math.sqrt((i+.5)/23)*5.1,x=Math.cos(a)*r,y=Math.sin(a)*r,geometry=new THREE.PlaneGeometry(2.4,.38,8,2),p=geometry.attributes.position;
    for(let j=0;j<p.count;j++){const u=p.getX(j);p.setZ(j,Math.sin(u*4+i)*.16+Math.sin(p.getY(j)*6+i)*.05);}geometry.computeVertexNormals();
    const ribbon=mesh(group,geometry,material,[x,y,.25+noise(i)*.6],'silken-egg-ribbon');ribbon.rotation.set(.15,noise(i)*.35,a);material.side=THREE.DoubleSide;
   }
  }
  if(item.kind==='greens')for(let i=0;i<23;i++){
   const a=i*2.3999,r=Math.sqrt((i+.5)/23)*3.6,g=new THREE.Group();group.add(g);g.position.set(Math.cos(a)*r,Math.sin(a)*r,.2+(i%4)*.38);g.rotation.set(0,(noise(i)-.5)*.35,a);
   tube(g,[[-2.9,0,0],[-.7,.1,.15],[1.1,-.1,.3],[3.1,.25,.45]],.115,'#9fb45c','leaf','hollow-water-spinach-stem');
   const l=mesh(g,leaf,foodMat(i%3===0?'#3e7937':i%3===1?'#598e3f':'#6b9b4e','leaf'),[.15,.4,.45],'lanceolate-water-spinach-leaf');l.rotation.set(.1,-.18,(i%2?1:-1)*.45);
   tube(l,[[-2.1,0,0],[0,0,.54],[3.35,0,0]],.025,'#9db26c','leaf','leaf-central-vein');
  }
  if(item.kind==='tomato')for(let i=0;i<8;i++){
   const a=i*2.3999,r=Math.sqrt((i+.4)/8)*3.4,g=new THREE.Group();group.add(g);g.position.set(Math.cos(a)*r,Math.sin(a)*r,.18+(i%3)*.28);g.rotation.set((noise(i)-.5)*.25,(noise(i+2)-.5)*.2,a);
   mesh(g,wedge,foodMat('#d95037','enamel'),[0,0,0],'tomato-skin-and-flesh');mesh(g,cut,mat('#ed936a','enamel'),[0,0,1.22],'tomato-cut-face');
   for(const angle of [.55,1.55]){
    ellipsoid(g,[Math.cos(angle)*1.2,Math.sin(angle)*1.2,1.24],[.46,.35,.04],mat('#db7650','enamel'),'tomato-seed-locule');
    for(let j=0;j<4;j++){const t=angle+(j-1.5)*.21;const seed=ellipsoid(g,[Math.cos(t)*(1.12+j%2*.12),Math.sin(t)*(1.12+j%2*.12),1.3],[.075,.15,.025],mat('#f3d793','enamel'),'tomato-teardrop-seed');seed.rotation.z=t;}
   }
  }
  if(item.kind==='tofu')for(let i=0;i<8;i++){
   const g=new THREE.Group();group.add(g);g.position.set((i%3-1)*3.55,(Math.floor(i/3)-1)*3.5,.12+(i%2)*.12);g.rotation.set((noise(i)-.5)*.08,(noise(i+2)-.5)*.08,(noise(i+3)-.5)*.24);
   const skin=box(g,[0,0,1.4],[3.18,3.05,2.7],foodMat('#d6a158'),.42,'grain','tofu-crisp-golden-crust');skin.material.roughness=.68;
   box(g,[0,0,2.73],[2.72,2.55,.16],'#ebcc8d',.26,'grain','tofu-porous-cut-face');
   scatter(g,unit,mat('#be904e','grain'),18,'tofu-fine-pores',j=>({at:[(noise(j+i*18)-.5)*2.45,(noise(j+54+i*17)-.5)*2.2,2.84],scale:[.035+noise(j)*.1,.04+noise(j+2)*.06,.018]}));
   if(mutable){const sauce=new THREE.Group();g.add(sauce);finishes.push(sauce);const glaze=ellipsoid(sauce,[.2,-.4,2.86],[.9,1.1,.025],fixed('#ca7749',.25),'tomato-sauce-on-tofu');glaze.rotation.z=i*.7;}
  }
  if(item.kind==='pork'){
   const material=foodMat('#d6978f');material.roughness=.7;
   scatter(group,crumb,material,115,'irregular-minced-pork',i=>{const a=i*2.3999,r=Math.sqrt((i+.5)/115)*5.35;return {at:[Math.cos(a)*r,Math.sin(a)*r,.32+(1-r/6)*1.2+noise(i)*.7],scale:[.26+noise(i)*.5,.23+noise(i+3)*.32,.2+noise(i+5)*.28],rotation:[noise(i),noise(i+2),a]};});
   scatter(group,crumb,mat('#e7c0aa','grain'),32,'small-fat-flecks',i=>{const a=i*2.4,r=Math.sqrt((i+.5)/32)*5;return {at:[Math.cos(a)*r,Math.sin(a)*r,.8+noise(i)*.55],scale:[.12,.16,.12],rotation:[0,i,i]};});
  }
  if(item.kind==='aromatics'){
   if(item.id==='shallot')for(let i=0;i<16;i++){
    const a=i*2.4,r=Math.sqrt((i+.5)/16)*3.5,x=Math.cos(a)*r,y=Math.sin(a)*r;
    tube(group,[[x-.65,y,0],[x-.35,y+.45,.1],[x+.25,y+.5,.12],[x+.7,y+.1,.05]],.13,i%2?'#d6b3c1':'#e6d4ce','grain','thin-shallot-crescent');
   }else{
    scatter(group,crumb,mat(item.id==='garlic'?'#ebdab0':'#dcd2aa','grain'),36,'chopped-garlic-and-lemongrass',i=>{const a=i*2.4,r=Math.sqrt((i+.5)/36)*3.8;return {at:[Math.cos(a)*r,Math.sin(a)*r,.25+noise(i)*.3],scale:[.22+noise(i)*.3,.28+noise(i+1)*.25,.15+noise(i+2)*.2],rotation:[0,noise(i)*.4,a]};});
    if(item.id==='aromatics')scallions(group,12,3.5,.65);
   }
  }
  if(item.kind==='herbs')scallions(group,35,3.8,.28);
  return {group,changing,finishes};
 };
}
