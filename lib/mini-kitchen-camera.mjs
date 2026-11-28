import * as THREE from 'three';
import {normalizePacking3DCamera} from './packing-3d-camera.mjs';
import {miniKitchenPose} from './mini-kitchen-scene.mjs';
import {kitchenCabinetSupports} from './mini-kitchen-cabinet.mjs';
import {kitchenRecipe} from './mini-kitchen-recipes.ts';
import {kitchenShowcasePose} from './mini-kitchen-showcase-scene.mjs';
export const KITCHEN_3D_HOME=Object.freeze({yaw:Math.PI*.22,pitch:.72,zoom:1,panX:0,panY:0,panZ:0});
export const KITCHEN_3D_PIVOT=Object.freeze([28,62,68]);
export const KITCHEN_3D_BOUNDS=Object.freeze([[-2,-12,-1],[118,136,133]]);
// Fit the actual swept parts, not an empty tall box above the entire worktop.
const supports=[];
function corners(a,b){for(const x of [a[0],b[0]])for(const y of [a[1],b[1]])for(const z of [a[2],b[2]])supports.push([x,y,z]);}
corners([-.6,0,0],[55.9,124,84.6]);corners([54,100,50],[57,118,68]);
for(const kind of ['pot-on','handle','water','greens','stir','serve','pot-off','wipe'])for(let i=0;i<=20;i++){
 const pose=miniKitchenPose({pot:kind==='pot-on'?'trivet':'hob',handle:kind!=='pot-on'&&kind!=='handle',water:kind!=='water',veg:kind==='greens'?'bowl':'pot',clean:false,motion:{kind,progress:i/20}});
 corners(pose.pot.map((v,j)=>v+[-13,-13,0][j]),pose.pot.map((v,j)=>v+[13,13,13][j]));
 for(const x of [11,32])for(const y of [-2,2])for(const z of [7,11])supports.push([pose.pot[0]+x*Math.cos(pose.handle)-y*Math.sin(pose.handle),pose.pot[1]+x*Math.sin(pose.handle)+y*Math.cos(pose.handle),pose.pot[2]+z]);
 for(const x of [-6.5,6.5])for(const y of [-8,10])for(const z of [0,18.5])supports.push([pose.jug[0]+x,pose.jug[1]+y*Math.cos(pose.jugTilt)-z*Math.sin(pose.jugTilt),pose.jug[2]+y*Math.sin(pose.jugTilt)+z*Math.cos(pose.jugTilt)]);
 corners(pose.bowl.map((v,j)=>v+[-8,-8,-1][j]),pose.bowl.map((v,j)=>v+[8,8,8][j]));corners(pose.veg.map((v,j)=>v+[-8,-8,-1][j]),pose.veg.map((v,j)=>v+[8,8,5][j]));
 corners(pose.ladle.map((v,j)=>v+[-10,-8,-2][j]),pose.ladle.map((v,j)=>v+[10,27,9][j]));corners(pose.cloth.map(v=>v-7),pose.cloth.map(v=>v+7));
}
export function normalizeKitchenCamera(value={}){return {...normalizePacking3DCamera({...KITCHEN_3D_HOME,...value}),panX:0,panY:0,panZ:0};}
export function configureKitchenCamera(camera,value,width,height,frame){
 const recipe=frame?.recipe?kitchenRecipe(frame):null,showcase=recipe?kitchenShowcasePose(frame,recipe):null;
 const cooking=!!(frame?.recipe||frame?.technique)&&!frame?.doors?.left&&!frame?.doors?.right;
 const view=normalizeKitchenCamera(value);if(showcase)view.pitch=Math.min(1.45,view.pitch+showcase.pitchOffset);
 const aspect=Math.max(.35,width/Math.max(1,height)),target=new THREE.Vector3(...(showcase?[28,63,showcase.targetZ]:cooking?[28,63,98]:KITCHEN_3D_PIVOT)),direction=new THREE.Vector3(Math.cos(view.yaw)*Math.cos(view.pitch),Math.sin(view.yaw)*Math.cos(view.pitch),Math.sin(view.pitch));
 camera.up.set(0,0,1);camera.position.copy(target).addScaledVector(direction,350);camera.lookAt(target);camera.updateMatrixWorld(true);
 const cookingSupports=[];if(cooking)for(const x of [-3,frame?.technique?.id==='roast'?87:59])for(const y of [0,129])for(const z of [80,142])cookingSupports.push([x,y,z]);
 const showcaseSupports=[];if(showcase)for(const x of [-showcase.extent,showcase.extent])for(const y of [-showcase.extent,showcase.extent])for(const z of [94,showcase.ceiling])showcaseSupports.push([28+x,63+y,z]);
 const fitted=showcase?.overview?showcase.supports:showcase?showcaseSupports:cooking?cookingSupports:frame?.doors?.left||frame?.doors?.right?[...supports,...kitchenCabinetSupports(frame)]:supports;
 let radius=0,top=-Infinity,bottom=Infinity;for(const [x,y,z]of fitted){const r=Math.hypot(x-target.x,y-target.y),h=(z-target.z)*Math.cos(view.pitch),dy=r*Math.sin(view.pitch);radius=Math.max(radius,r);top=Math.max(top,h+dy);bottom=Math.min(bottom,h-dy);}
 const span=Math.max(top-bottom,radius*2/aspect)*1.045,half=span/2/view.zoom,centre=(top+bottom)/2;camera.left=-half*aspect;camera.right=half*aspect;camera.top=centre+half;camera.bottom=centre-half;camera.near=.1;camera.far=900;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);return span;
}
