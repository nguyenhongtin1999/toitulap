import * as THREE from 'three';
import {normalizePacking3DCamera} from './packing-3d-camera.mjs';
export const MINI_FRIDGE_3D_HOME=Object.freeze({yaw:Math.PI*2-.32,pitch:.17,zoom:1,panX:0,panY:0,panZ:0});
export const MINI_FRIDGE_3D_PIVOT=Object.freeze([26,23,44.5]);
/** The cabinet stays anchored: pinch changes zoom, never its centre. Other models keep their own pan gestures. */
export function normalizeMiniFridge3DCamera(value={}){
 const valid=Object.fromEntries(Object.entries(MINI_FRIDGE_3D_HOME).map(([k,defaultValue])=>[k,Number.isFinite(value?.[k])?value[k]:defaultValue]));
 return {...normalizePacking3DCamera(valid),panX:0,panY:0,panZ:0};
}
export const MINI_FRIDGE_3D_VIEWS=Object.freeze([{id:'front',label:'Trước',yaw:0},{id:'back',label:'Sau',yaw:Math.PI},{id:'left',label:'Trái',yaw:Math.PI/2},{id:'right',label:'Phải',yaw:Math.PI*1.5}]);
// Fixed envelope includes the fully open door, prep table and the complete lid/food paths.
export const MINI_FRIDGE_3D_BOUNDS=Object.freeze([[-2,-46,-1],[99,72,92]]);
// Fit the actual fixed swept envelope rather than a box with large empty diagonal corners.
const supports=[];
const corners=(a,b)=>{for(const x of [a[0],b[0]])for(const y of [a[1],b[1]])for(const z of [a[2],b[2]])supports.push([x,y,z]);};
corners([-1,0,0],[54.8,46.5,89]);corners([33,-45,0],[68,-11,41]);corners([30,-37,29],[42,-19,48]);
for(let i=0;i<=24;i++){const a=i/24*1.96,cs=Math.cos(a),sn=Math.sin(a);for(const x of [-7,8.6])for(const y of [-46,0])for(const z of [4,89])supports.push([48.7+x*cs-y*sn,46+x*sn+y*cs,z]);}
for(const y of [-35,-21,12,21,22,27])corners([58.5,y-6.3,29],[69.5,y+6.3,58.5]);
export function configureMiniFridgeCamera(camera,value,width,height,inspection=null){
 const view=normalizeMiniFridge3DCamera(value),aspect=Math.max(.35,width/Math.max(1,height));
 let target=new THREE.Vector3(...MINI_FRIDGE_3D_PIVOT),points=supports;
 if(inspection){const box=new THREE.Box3().setFromObject(inspection);target=box.getCenter(new THREE.Vector3());points=[];for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])points.push([x,y,z]);}
 const direction=new THREE.Vector3(Math.cos(view.yaw)*Math.cos(view.pitch),Math.sin(view.yaw)*Math.cos(view.pitch),Math.sin(view.pitch));
 camera.up.set(0,0,1);camera.position.copy(target).addScaledVector(direction,340);camera.lookAt(target);camera.updateMatrixWorld(true);
 // Fit the full horizontal sweep, once per aspect/pitch rather than once per yaw. This
 // prevents zoom "breathing" while every open-door and transfer pose still fits at 100%.
 let sx=0,sy=0;
 for(const [x,y,z]of points){const radius=Math.hypot(x-target.x,y-target.y);sx=Math.max(sx,radius);sy=Math.max(sy,Math.abs(z-target.z)*Math.cos(view.pitch)+radius*Math.sin(view.pitch));}
 const span=Math.max(sy*2,sx*2/aspect)*(inspection?1.16:1.045),half=span/2/view.zoom;
 camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;camera.near=.1;camera.far=850;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);return span;
}
