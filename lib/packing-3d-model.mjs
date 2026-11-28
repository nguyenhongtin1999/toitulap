/* Native mesh model for Soạn đồ. Coordinates are centimetres, with Z up.
 * The existing packing list remains the only source of inventory and quantities. */
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {packingFigureView} from './packing-figure-state.mjs';
import {packingCaseTransform,packingTransferPosition,PACKING_TRANSFER_SOURCE} from './packing-figure-layout.mjs';
import {normalizePacking3DCamera,packing3DSpan} from './packing-3d-camera.mjs';
import {PACKING_CASE_COLOURS as CASE} from './packing-visuals.mjs';
import {normalizePackingCaseAppearance,packingCaseAppearanceKey,packingCaseColour} from './packing-case-appearance.mjs';
import {createPackingMaterials} from './packing-3d-materials.mjs';
import {createPackingItemFactory} from './packing-3d-items.mjs';
import {packingShellHeight} from './packing-case-shell.mjs';
import {createPackingPhysics,packingRealisticPlacement,packingPhysicsOrigin} from './packing-3d-physics.mjs';
const ease=t=>t*t*(3-2*t),clamp=t=>Math.max(0,Math.min(1,t));
const W=36,D=49,HINGE=13,RADIUS=2.55;
export const PACKING_3D_CASTERS=Object.freeze([
 {id:'base-left',half:'base',x:5,z:4.5},{id:'base-right',half:'base',x:31,z:4.5},
 {id:'lid-left',half:'lid',x:5,z:8.5},{id:'lid-right',half:'lid',x:31,z:8.5}
]);
/** The load-bearing pair stays on the floor while the case is lowered; all four meet it upright. */
export function packing3DBodyTransform(laid){
 const t=clamp(laid),angle=(1-ease(t))*Math.PI/2,transform=packingCaseTransform(t),drop=1.95*Math.cos(angle);
 return p=>{const q=transform(p);return [q[0],q[1],q[2]-drop];};
}
export function packing3DTransferPosition(placement,fromPacked,progress){
 return packingTransferPosition({...placement,z:(placement.z??4.4)-1.95},fromPacked,progress);
}
function rounded(x0,y0,x1,y1,r,n=8){
 const out=[];for(const [cx,cy,start] of [[x1-r,y0+r,-Math.PI/2],[x1-r,y1-r,0],[x0+r,y1-r,Math.PI/2],[x0+r,y0+r,Math.PI]])for(let i=0;i<n;i++){const a=start+i/n*Math.PI/2;out.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r]);}return out;
}
const xyz=(profile,z)=>profile.map(([x,y])=>[x,y,z]);
const vector=p=>new THREE.Vector3(...p);
export function configurePacking3DCamera(camera,view,pose,width,height){
 const v=normalizePacking3DCamera(view),laid=clamp(pose.laid??0),t=ease(laid),aspect=Math.max(.65,width/Math.max(1,height));
 // The fit depends on the physical pose, never on yaw: a drag cannot change size or pivot.
 const span=packing3DSpan(laid),target=new THREE.Vector3(18-8*t+v.panX,30-5*t+v.panY,30-16*t+v.panZ),radius=180;
 camera.left=-span*aspect/2;camera.right=span*aspect/2;camera.top=span/2;camera.bottom=-span/2;camera.near=.1;camera.far=600;camera.zoom=v.zoom;
 camera.up.set(0,0,1);camera.position.set(target.x+radius*Math.cos(v.yaw)*Math.cos(v.pitch),target.y+radius*Math.sin(v.yaw)*Math.cos(v.pitch),target.z+radius*Math.sin(v.pitch));
 camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld();return camera;
}

/** Fit one real object in the same orbit controls, independently of the closed/laid suitcase pose. */
export function configurePackingInspectionCamera(camera,view,object,width,height){
 const v=normalizePacking3DCamera(view),bounds=new THREE.Box3().setFromObject(object),size=bounds.getSize(new THREE.Vector3()),target=bounds.getCenter(new THREE.Vector3()).add(new THREE.Vector3(v.panX,v.panY,v.panZ)),aspect=Math.max(.65,width/Math.max(1,height)),span=Math.max(size.x,size.y,size.z)*1.48,radius=160;
 camera.left=-span*aspect/2;camera.right=span*aspect/2;camera.top=span/2;camera.bottom=-span/2;camera.near=.1;camera.far=500;camera.zoom=v.zoom;camera.up.set(0,0,1);
 camera.position.set(target.x+radius*Math.cos(v.yaw)*Math.cos(v.pitch),target.y+radius*Math.sin(v.yaw)*Math.cos(v.pitch),target.z+radius*Math.sin(v.pitch));camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld();return span;
}

export function createPacking3DModel({makeLabel=()=>null}={}){
 const root=new THREE.Group(),body=new THREE.Group(),lid=new THREE.Group(),contents=new THREE.Group(),lidContents=new THREE.Group(),pending=new THREE.Group(),flying=new THREE.Group(),inspection=new THREE.Group();
 root.name='packing-model';body.name='suitcase-body';lid.name='hinged-lid';lid.userData.action={lid:true};
 root.add(body,pending,flying,inspection);inspection.name='item-inspection';inspection.visible=false;body.add(lid,contents);lid.add(lidContents);lid.position.z=HINGE;
 const geometries=new Map(),materials=new Map(),textures=new Set(),casters=[],finishes=createPackingMaterials(),physics=createPackingPhysics();let disposed=false,weaveTexture=null;
 const finish=finishes.material;
 const geometry=(key,make)=>{if(!geometries.has(key))geometries.set(key,make());return geometries.get(key);};
 const casePaint=finish(CASE.shell,'shell').clone(),caseSide=finish(CASE.shell,'shell').clone(),caseGrain=casePaint.map;materials.set('case-painted',casePaint);materials.set('case-side',caseSide);let lastCaseKey='',lastCaseTexture=null,caseLook=normalizePackingCaseAppearance();
 function caseSurface(object,printed){
  object.userData.caseSurface=printed?'printed':'side';object.material=printed?casePaint:caseSide;
  if(printed){const original=object.geometry;object.updateMatrix();object.geometry=geometry('case-uv:'+original.uuid+':'+object.position.toArray().join(','),()=>{const g=original.clone(),p=g.attributes.position,uv=new Float32Array(p.count*2),point=new THREE.Vector3();for(let i=0;i<p.count;i++){point.fromBufferAttribute(p,i).applyMatrix4(object.matrix);uv[i*2]=point.x/W;uv[i*2+1]=1-point.y/D;}g.setAttribute('uv',new THREE.BufferAttribute(uv,2));return g;});}
  return object;
 }
 function setAppearance(value,texture){
  const look=normalizePackingCaseAppearance(value),key=packingCaseAppearanceKey(look),changed=key!==lastCaseKey;if(changed){caseLook=look;lastCaseKey=key;lastCaseTexture=null;}
  if(texture===undefined)texture=changed?null:lastCaseTexture;
  if(!changed&&texture===lastCaseTexture)return;
  lastCaseTexture=texture;const colour=packingCaseColour(look.colour),metallic=colour.finish==='metallic';
  casePaint.color.set(texture?'#ffffff':colour.m);casePaint.map=texture||caseGrain;casePaint.roughness=metallic?.25:.3;casePaint.metalness=metallic?.76:0;casePaint.clearcoat=metallic?.35:.58;casePaint.clearcoatRoughness=.24;casePaint.bumpScale=metallic?.012:.005;casePaint.needsUpdate=true;
  caseSide.color.set(colour.m);caseSide.roughness=metallic?.29:.34;caseSide.metalness=metallic?.76:0;caseSide.clearcoat=metallic?.35:.5;caseSide.clearcoatRoughness=.28;caseSide.needsUpdate=true;
 }

 function clothMap(){
  if(weaveTexture)return weaveTexture;const data=new Uint8Array(32*32*4);
  for(let y=0;y<32;y++)for(let x=0;x<32;x++){const at=(y*32+x)*4,k=(((x*17+y*29)%13)-6)*.7,thread=(x%4===0||y%4===0)?-17:0,c=Math.round(246+thread+k);data.set([c,c,c,255],at);}
  weaveTexture=new THREE.DataTexture(data,32,32);weaveTexture.colorSpace=THREE.SRGBColorSpace;weaveTexture.wrapS=weaveTexture.wrapT=THREE.RepeatWrapping;weaveTexture.repeat.set(5,5);weaveTexture.minFilter=THREE.LinearMipmapLinearFilter;weaveTexture.magFilter=THREE.LinearFilter;weaveTexture.generateMipmaps=true;weaveTexture.anisotropy=2;weaveTexture.needsUpdate=true;textures.add(weaveTexture);return weaveTexture;
 }
 function mat(colour,roughness=.7,metalness=0,cloth=false){
  const key=[colour,roughness,metalness,cloth].join(':');if(!materials.has(key))materials.set(key,new THREE.MeshStandardMaterial({color:colour,roughness,metalness,...(cloth?{map:clothMap(),bumpMap:clothMap(),bumpScale:.035}:{} )}));return materials.get(key);
 }
 function mesh(parent,g,m,at=[0,0,0],name=''){
  const object=new THREE.Mesh(g,m);object.position.set(...at);object.castShadow=true;object.receiveShadow=true;object.name=name;parent.add(object);return object;
 }
 function rb(parent,x,y,z,w,d,h,r,colour,cloth=false){
  const radius=Math.max(.015,Math.min(r,w/2-.001,d/2-.001,h/2-.001));
  return mesh(parent,geometry(['rb',w,d,h,radius].join(':'),()=>new RoundedBoxGeometry(w,d,h,3,radius)),mat(colour,cloth ? .98 : .56,0,cloth),[x,y,z+h/2]);
 }
 function rod(parent,a,b,r,colour,metal=.15){
  const A=vector(a),B=vector(b),length=A.distanceTo(B),g=geometry(['cyl',r,length].join(':'),()=>new THREE.CylinderGeometry(r,r,length,24));
  const part=mesh(parent,g,mat(colour,.55,metal),A.clone().add(B).multiplyScalar(.5).toArray());part.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),B.sub(A).normalize());return part;
 }
 function curve(parent,points,colour,r=.055,closed=false){
  const key='curve:'+JSON.stringify([points,r,closed]);const g=geometry(key,()=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(vector),closed),Math.max(8,points.length*4),r,5,closed));
  const part=mesh(parent,g,mat(colour,.85));part.castShadow=false;return part;
 }
 function polygon(parent,profile,z,colour,flip=false){
  const key='poly:'+JSON.stringify([profile,flip]);const g=geometry(key,()=>{
   const shape=new THREE.Shape(profile.map(([x,y])=>new THREE.Vector2(x,y))),g=new THREE.ShapeGeometry(shape);
   if(flip){const index=g.index;for(let i=0;i<index.count;i+=3){const a=index.getX(i+1);index.setX(i+1,index.getX(i+2));index.setX(i+2,a);}g.computeVertexNormals();}return g;
  });const object=mesh(parent,g,finish(colour,colour===CASE.liningFloor?'lining':'shell'),[0,0,z]);return colour===CASE.shellDark?caseSurface(object,true):object;
 }
 function mouldedFace(parent,rear){
  const g=geometry('moulded-face:'+rear,()=>{
   const nx=64,ny=84,positions=[],indices=[];
   for(let i=0;i<=nx;i++){
    const x=1.4+(W-2.8)*i/nx,dx=Math.max(0,4.8-x,x-(W-4.8)),cut=4.8-Math.sqrt(Math.max(0,3.4**2-dx**2));
    for(let j=0;j<=ny;j++){const y=cut+(D-2*cut)*j/ny;positions.push(x,y,packingShellHeight(x,y,rear));}
   }
   for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const a=i*(ny+1)+j,b=a+ny+1;indices.push(a,a+1,b,b,a+1,b+1);}
   const out=new THREE.BufferGeometry();out.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));out.setIndex(indices);out.computeVertexNormals();return out;
  });
  const part=caseSurface(mesh(parent,g,casePaint,[0,0,0],rear?'rear-moulded-shell':'front-moulded-shell'),true);part.userData.mouldedFlutes=5;return part;
 }
 function shell(parent,rear=false){
  const contour=(inset,r,z)=>xyz(rounded(inset,inset,W-inset,D-inset,r,12),z);
  function loft(key,rings,material){
   const object=mesh(parent,geometry(key,()=>{const g=new THREE.BufferGeometry(),n=rings[0].length,index=[];for(let k=0;k<rings.length-1;k++)for(let i=0;i<n;i++){const j=(i+1)%n,a=k*n+i,b=k*n+j,c=(k+1)*n+j,d=(k+1)*n+i;index.push(a,b,c,a,c,d);}g.setAttribute('position',new THREE.Float32BufferAttribute(rings.flat(2),3));g.setAttribute('uv',new THREE.Float32BufferAttribute(rings.flatMap((ring,k)=>ring.flatMap((_,i)=>[i/n,k/(rings.length-1)])),2));g.setIndex(index);g.computeVertexNormals();return g;}),material);return material===caseSide?caseSurface(object,false):object;
  }
  // Continuous cross-sections make a rounded polycarbonate mould, with no hard shading band at its rolled edges.
  loft('smooth-shell',[[1.4,3.4,2],[.85,3.75,2.15],[.35,4.05,2.55],[.05,4.25,3.2],[0,4.3,4.1],[0,4.3,11.7],[.08,4.25,12.2],[.3,4.05,12.65],[.62,3.8,12.87]].map(([inset,r,z])=>contour(inset,r,z)),caseSide);
  loft('padded-lining',[[1.6,3.1,12.8],[1.63,3.08,12.3],[1.68,3.03,5.3],[1.9,2.9,4.7],[2.5,2.5,4.4]].map(([inset,r,z])=>contour(inset,r,z)),finish(CASE.lining,'lining'));
  const outer=rounded(.62,.62,W-.62,D-.62,3.8,12),inner=rounded(1.6,1.6,W-1.6,D-1.6,3.1,12);
  polygon(parent,rounded(2.5,2.5,W-2.5,D-2.5,2.5,12),4.4,CASE.liningFloor);mouldedFace(parent,rear);
  const ring=geometry('rolled-rim',()=>{const s=new THREE.Shape(outer.map(([x,y])=>new THREE.Vector2(x,y)));s.holes.push(new THREE.Path(inner.slice().reverse().map(([x,y])=>new THREE.Vector2(x,y))));return new THREE.ShapeGeometry(s);});
  mesh(parent,ring,finish('#87908c','metal'),[0,0,12.87]);const track=rounded(.85,.85,W-.85,D-.85,3.7,12);curve(parent,xyz(track,12.93),'#3e484b',.085,true);
  const teeth=geometry('case-zipper-teeth',()=>{const pos=[],index=[];for(let i=0;i<track.length;i++){const a=track[i],b=track[(i+1)%track.length],length=Math.hypot(b[0]-a[0],b[1]-a[1]),count=Math.max(1,Math.ceil(length/.55)),tx=(b[0]-a[0])/length,ty=(b[1]-a[1])/length;for(let k=0;k<count;k++){const t=k/count,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,at=pos.length/3;for(const [u,v] of [[-.09,-.14],[.09,-.14],[.09,.14],[-.09,.14]])pos.push(x+tx*u-ty*v,y+ty*u+tx*v,13);index.push(at,at+1,at+2,at,at+2,at+3);}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(index);g.computeVertexNormals();return g;});mesh(parent,teeth,finish('#a7b7b1','metal'));
  curve(parent,contour(3,2.1,4.46),'#a6b1a3',.045,true);
 }
 shell(body,true);
 const invertedShell=new THREE.Group();invertedShell.position.z=13;invertedShell.scale.z=-1;lid.add(invertedShell);shell(invertedShell);
 for(const half of [body,invertedShell]){
  // Piped seams, fabric wall pockets and a metal zipper slider.
  for(const y of [5.5,43.5]){const pocket=rb(half,18,y,4.46,20,5.2,.16,.07,'#bac5b7',true);pocket.material=finish('#bac5b7','lining');curve(half,[[8.3,y-2.2,4.66],[18,y-2.4,4.68],[27.7,y-2.2,4.66]],'#8c9e8e',.04);}
  const slider=rb(half,35.95,23,12.67,.7,1.45,.34,.12,'#aebebc');slider.material=finish('#aebebc','metal');const pull=rb(half,36.18,24.25,12.73,.44,1.9,.15,.055,'#bdc9c2');pull.rotation.z=.2;pull.material=finish('#bdc9c2','metal');
 }
 const badge=rb(lid,18,6.2,11.22,4.9,1.45,.12,.055,'#aab2b4');badge.name='inset-brand-plaque';badge.material=finish('#9ea9ac','metal');
 for(const x of [17.45,18,18.55])rb(lid,x,6.2,11.345,.1,.45,.025,.01,'#4a5659');
 // Slim sleeves meet the recessed back channels; brushed aluminium tubes enter the same housing.
 for(const x of [10.4,25.6]){
  const sleeve=rb(body,x,7.2,1.05,1.6,7.2,.7,.33,'#424b50');sleeve.name='handle-sleeve';sleeve.material=finish('#424b50','plastic');
  const rail=rod(body,[x,-7.6,1.35],[x,5,1.35],.38,'#acb4ba',.82);rail.name='telescopic-rail';rail.material=finish('#acb4ba','metal');
  const collar=rb(body,x,3.8,1,1.3,.7,.7,.28,'#303b40');collar.material=finish('#303b40','rubber');
 }
 const grip=rb(body,18,-7.75,.48,17.3,2.1,1.75,.74,'#303b40');grip.name='telescopic-grip';grip.material=finish('#303b40','rubber');
 const button=rb(body,18,-8.84,1.06,3.5,.15,.55,.065,'#909b9f');button.material=finish('#909b9f','metal');
 // Top and side carry handles attach at both ends; no floating hardware on a rotating view.
 for(const x of [11.8,24.2]){
  const mount=rb(body,x,-.12,7.65,2.2,2.1,1.45,.6,'#404b50');mount.material=finish('#404b50','rubber');
  rod(body,[x,-.3,8.5],[x,-1.6,8.5],.4,'#aeb8bd',.82).material=finish('#aeb8bd','metal');
 }
 rb(body,18,-1.75,7.82,13.2,1.55,1.35,.64,'#303b40').material=finish('#303b40','rubber');
 for(const y of [19.6,31.4]){
  rb(body,35.95,y,7.5,1.3,2.1,1.6,.55,'#404b50').material=finish('#404b50','rubber');
  rod(body,[36,y,8.3],[37.25,y,8.3],.4,'#aeb8bd',.82).material=finish('#aeb8bd','metal');
 }
 rb(body,37.2,25.5,7.62,1.55,12.1,1.4,.62,'#303b40').material=finish('#303b40','rubber');
 const lock=rb(body,36.02,11.9,7.65,.66,6.1,2.5,.28,'#424c51');lock.name='combination-lock';lock.material=finish('#424c51','plastic');
 for(const y of [10.6,11.85,13.1]){
  const dial=rod(body,[36.37,y,8.1],[36.37,y,9.7],.4,'#adb5b8',.75);dial.material=finish('#adb5b8','metal');
  rb(body,36.78,y,8.62,.025,.14,.45,.01,'#404b50');
 }
 for(const y of [9,36])rod(body,[.1,y,12.4],[.1,y+4.4,12.4],.7,'#aab5ac',.6);
 const looseStraps=new THREE.Group(),crossedStraps=new THREE.Group();body.add(looseStraps,crossedStraps);
 function band(parent,a,b,width=1.2){
  const sideways=new THREE.Vector3(b[1]-a[1],a[0]-b[0],0).normalize().multiplyScalar(width/2),A=vector(a),B=vector(b),points=[A.clone().add(sideways),B.clone().add(sideways),B.clone().sub(sideways),A.clone().sub(sideways)];
  const g=geometry('band:'+JSON.stringify([a,b,width]),()=>{const out=new THREE.BufferGeometry();out.setAttribute('position',new THREE.Float32BufferAttribute(points.flatMap(p=>p.toArray()),3));out.setIndex([0,1,2,0,2,3]);out.computeVertexNormals();return out;});
  const m=mat('#697a70',.95);m.side=THREE.DoubleSide;mesh(parent,g,m);
 }
 band(looseStraps,[3.4,6,12.4],[6.1,12,4.7]);band(looseStraps,[6.1,12,4.7],[6.1,17,4.7]);band(looseStraps,[32.6,43,12.4],[29.8,37,4.7]);band(looseStraps,[29.8,37,4.7],[29.8,32,4.7]);rb(looseStraps,6.1,17,4.7,1.8,1.6,.4,.18,'#8b9b8d');
 band(crossedStraps,[3.4,6,12.4],[32.6,43,12.4]);band(crossedStraps,[32.6,6,12.4],[3.4,43,12.4]);rb(crossedStraps,18,24.5,12.42,3,3,.35,.17,'#52695e');
 // Four double-spinner assemblies, each fixed to one bottom corner, not to a front panel.
 for(const c of PACKING_3D_CASTERS){
  const part=new THREE.Group();part.name='caster:'+c.id;part.userData.caster=c.id;part.position.set(c.x,D,c.z);(c.half==='lid'?lid:body).add(part);casters.push(part);
  rod(part,[0,-.5,0],[0,.85,0],1.24,'#526066',.45).material=finish('#526066','metal');rb(part,0,1.2,-.65,2.3,1.25,1.3,.46,'#303b40').material=finish('#303b40','plastic');
  for(const x of [-.72,.72])rb(part,x,2.35,-.5,.48,2.6,1,.23,'#3e494f').material=finish('#3e494f','plastic');rod(part,[-1.8,3.4,0],[1.8,3.4,0],.38,'#a8b1b6',.82).material=finish('#a8b1b6','metal');
  for(const x of [-1.24,1.24]){
   const tire=mesh(part,geometry('rounded-spinner-tire',()=>new THREE.LatheGeometry([[.72,-.48],[2.14,-.48],[2.37,-.41],[2.51,-.27],[RADIUS,-.1],[RADIUS,.1],[2.51,.27],[2.37,.41],[2.14,.48],[.72,.48]].map(([r,a])=>new THREE.Vector2(r,a)),48)),finish('#242e34','rubber'),[x,3.4,0],'spinner-tire');tire.rotation.z=-Math.PI/2;
   for(const side of [-.5,.5]){const hub=rod(part,[x+side,3.4,0],[x+side+Math.sign(side)*.05,3.4,0],1.13,'#9eabb1',.82);hub.material=finish('#9eabb1','metal');rod(part,[x+side*1.13,3.4,0],[x+side*1.16,3.4,0],.42,'#3e494f',.35);}
  }
 }
 const itemsFactory=createPackingItemFactory({geometry,mesh,finish,rod,curve});
 const itemObject=itemsFactory.build;let inspectedKey='',inspectionObject=null;
 function inspect(itemId){
  const item=view?.items.find(v=>v.id===itemId),key=item?item.id+':'+item.kind:'';
  if(inspectedKey!==key){itemsFactory.release(inspection);inspection.clear();inspectionObject=item?itemObject(item):null;if(inspectionObject){inspectionObject.position.set(18,25,12);inspection.add(inspectionObject);}inspectedKey=key;}
  const active=!!item;inspection.visible=active;body.visible=!active;pending.visible=!active&&currentFrame?.open===1&&currentFrame?.laid===1&&!currentFrame?.flight;flying.visible=!active&&!!currentFrame?.flight&&currentFrame?.open===1;root.updateMatrixWorld(true);
  return inspectionObject;
 }
 function place(parent,object,p){
  const group=new THREE.Group();group.position.set(p.x,p.y,p.half==='lid'?13-(p.z??4.4):(p.z??4.4));if(p.half==='lid')group.rotation.y=Math.PI;
  object.rotation.z=p.turn*Math.PI/2;object.scale.setScalar(p.scale??1);group.add(object);parent.add(group);return group;
 }
 let lastItems=null,lastSelection=null,lastFlight=null,lastZone=null,view=null,selected=null,flightPlacement=null,currentFrame=null,lastOpen=0,lastScene=null,lastLanded=null,flightStart=null,released=false,softMoving=false,stableObjects=new Map();
 const labelTextures=new Set();
 function clearDynamic(){for(const group of [contents,lidContents,pending,flying]){itemsFactory.release(group);group.clear();}stableObjects.clear();for(const t of labelTextures){t.texture.dispose();t.material.dispose();}labelTextures.clear();}
 function dimensions(object){return object.userData.dimensions;}
 function updateItems(frame){
  const flightKey=frame.flight?.id||null;if(lastItems===frame.packing?.items&&lastSelection===frame.selectedId&&lastFlight===flightKey&&lastZone===frame.zone)return;
  if(lastFlight&&lastFlight!==flightKey){if(lastLanded)physics.promote('flight:'+lastFlight,lastLanded);lastLanded=null;flightStart=null;released=false;}
  lastItems=frame.packing?.items;lastSelection=frame.selectedId;lastFlight=flightKey;lastZone=frame.zone;clearDynamic();view=packingFigureView(frame.packing,frame.selectedId);selected=view.items.find(v=>v.id===frame.selectedId);
  const retained=new Set();
  for(const zone of view.groups){
   const group=new THREE.Group();group.name='zone:'+zone.id;group.userData.action={zone:zone.id};const parent=zone.half==='lid'?lidContents:contents;
   const pad=rb(group,0,0,0,zone.w,zone.d,.22,.1,zone.id===frame.zone?'#c5bc9c':'#c9d1bf',true);pad.material=finish(zone.id===frame.zone?'#c5bc9c':'#c9d1bf','lining');
   place(parent,group,{...zone,turn:0,z:4.43,scale:1});
   const members=zone.packed.filter(item=>item.id!==flightKey),kinds=[...new Set(members.map(item=>item.kind))];
   for(const kind of kinds){const records=members.filter(v=>v.kind===kind),item=records[0],p=packingRealisticPlacement({...view.placements.find(p=>p.id===item.id),kind:item.kind}),object=itemObject(item);object.userData.action=records.length===1?{item:item.id}:{zone:zone.id};const holder=place(parent,object,p);stableObjects.set(kind,{object,holder,p});const newBody=!physics.records.has(kind);physics.ensure(kind,p,dimensions(object));if(newBody&&frame.open===1)physics.activate();retained.add(kind);}
   const label=makeLabel('×'+zone.quantity);if(label){
    label.sprite.name='quantity:'+zone.id;label.sprite.userData.action={zone:zone.id};const x=zone.x+zone.w/2-3,y=zone.y+zone.d/2-2,z=12.8;
    const labelGroup=new THREE.Group();labelGroup.add(label.sprite);place(parent,labelGroup,{half:zone.half,x,y,z,turn:0,scale:1});labelTextures.add(label);
   }
  }
  if(selected&&selected.state!=='PACKED'&&!frame.flight){const mat=rb(pending,54,30,.03,28,32,.13,.06,'#d5decb');mat.material=finish('#d5decb','lining');const object=itemObject(selected);object.position.set(...PACKING_TRANSFER_SOURCE);object.userData.action={item:selected.id};pending.add(object);mat.userData.action={item:selected.id};}
  if(frame.flight){const item=view.items.find(i=>i.id===frame.flight.id);flightPlacement=packingRealisticPlacement({...frame.flight.placement||view.placements.find(v=>v.id===frame.flight.id),kind:item?.kind});if(item&&flightPlacement){
   flying.add(itemObject(item));const key='flight:'+flightKey;retained.add(key);
   if(!flightStart){flightStart=physics.snapshot(item.kind)?.position||packingPhysicsOrigin(flightPlacement);released=false;}
   if(!frame.flight.fromPacked)lastLanded=item.kind;
  }}
  physics.retain(retained);
 }
 function applyPhysics(){
  const flip=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI);
  for(const [kind,{object,holder,p}] of stableObjects){const state=physics.snapshot(kind);if(!state)continue;const [x,y,z]=state.position;holder.position.set(p.half==='lid'?-x:x,y,p.half==='lid'?13-z-1.95:z+1.95);holder.quaternion.fromArray(state.quaternion);if(p.half==='lid')holder.quaternion.premultiply(flip);object.rotation.z=0;}
 }
 const setState=(frame={})=>{
  if(disposed)return;setAppearance(frame.appearance);const sceneKey=JSON.stringify([frame.packing?.title,frame.packing?.context]);if(lastScene!==sceneKey){physics.retain(new Set());lastScene=sceneKey;lastItems=null;lastFlight=null;lastLanded=null;flightStart=null;released=false;}currentFrame=frame;const laid=clamp(frame.laid??0),open=laid<1?0:clamp(frame.open??0),a=(1-ease(laid))*Math.PI/2,at=packing3DBodyTransform(laid)([0,0,0]);
  body.rotation.x=-a;body.position.set(...at);lid.rotation.y=-ease(open)*Math.PI;
  looseStraps.visible=open>.94;crossedStraps.visible=!looseStraps.visible;
  updateItems(frame);pending.visible=open>.999&&laid===1&&!frame.flight;flying.visible=open===1&&!!frame.flight;
  for(const label of labelTextures)label.sprite.visible=open>.98;
  if((open<.999||laid<1)&&physics.moving)physics.settle();
  if(open===1&&lastOpen<1&&!frame.flight)physics.activate();lastOpen=open;
  applyPhysics();
  if(frame.flight&&flightPlacement&&flying.children[0]){
   const t=clamp(frame.flight.progress),reverse=frame.flight.fromPacked,object=flying.children[0],target=packingPhysicsOrigin(flightPlacement),source=PACKING_TRANSFER_SOURCE;
   if(reverse){
    const weight=ease(clamp((t-.22)/.56)),from=flightStart||target,z=t<.22?from[2]+(22-from[2])*ease(t/.22):t>.78?22+(source[2]-22)*ease((t-.78)/.22):22;object.position.set(from[0]+(source[0]-from[0])*weight,from[1]+(source[1]-from[1])*weight,z);object.scale.setScalar((flightPlacement.scale??1)+(1-(flightPlacement.scale??1))*weight);object.rotation.z=(1-weight)*(flightPlacement.turn||0)*Math.PI/2;
   }else if(t<.65){
    const weight=ease(clamp((t-.18)/.47)),height=22;object.position.set(source[0]+(target[0]-source[0])*weight,source[1]+(target[1]-source[1])*weight,source[2]+(height-source[2])*Math.min(1,t/.18));object.scale.setScalar(1+((flightPlacement.scale??1)-1)*weight);object.rotation.z=weight*(flightPlacement.turn||0)*Math.PI/2;
   }else{
    const key='flight:'+frame.flight.id;if(!released){physics.release(key,flightPlacement,dimensions(object),[target[0],target[1],22]);released=true;for(let i=0;i<Math.floor(Math.min(.4,(t-.65)*1.05)*90);i++)physics.step(1/90);}
    const state=physics.snapshot(key);object.position.fromArray(state.position);object.quaternion.fromArray(state.quaternion);object.scale.setScalar(flightPlacement.scale??1);
   }
  }
  root.updateMatrixWorld(true);
 };
 function step(dt){
  if(disposed||!currentFrame||currentFrame.open<.999||currentFrame.laid<1)return false;physics.step(dt);softMoving=false;
  for(const [kind,{object}] of stableObjects){const s=physics.snapshot(kind);if(s)softMoving=itemsFactory.deform(object,dt,physics.consumeImpact(kind),s.velocity)||softMoving;}
  const f=currentFrame.flight,key=f&&'flight:'+f.id;if(key&&released&&flying.children[0]){const s=physics.snapshot(key);if(s)softMoving=itemsFactory.deform(flying.children[0],dt,physics.consumeImpact(key),s.velocity)||softMoving;}
  setState(currentFrame);return physics.moving||softMoving;
 }
 function settle(){physics.settle();for(const group of [contents,lidContents,flying])group.traverse(o=>{const s=o.userData.soft;if(s){s.compression=0;s.velocity=0;}});for(const group of [contents,lidContents,flying])itemsFactory.deform(group,0,0,[0,0]);softMoving=false;if(currentFrame)setState(currentFrame);}
 setState({packing:{items:[]},laid:0,open:0});
 return {root,body,lid,casters,setState,step,settle,physics,inspect,setAppearance,getAppearance:()=>({...caseLook}),get moving(){return physics.moving||softMoving;},nudge(){if(currentFrame?.open<.999||currentFrame?.laid<1||currentFrame?.flight)return false;return physics.nudge();},getView:()=>view,itemObject,
  dispose(){if(disposed)return;disposed=true;clearDynamic();itemsFactory.release(inspection);inspection.clear();itemsFactory.dispose();physics.dispose();finishes.dispose();for(const g of geometries.values())g.dispose();for(const m of materials.values())m.dispose();for(const t of textures)t.dispose();geometries.clear();materials.clear();textures.clear();root.clear();}
 };
}
