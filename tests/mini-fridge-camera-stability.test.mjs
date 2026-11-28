import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {configureMiniFridgeCamera,normalizeMiniFridge3DCamera,MINI_FRIDGE_3D_HOME,MINI_FRIDGE_3D_PIVOT} from '../lib/mini-fridge-3d-camera.mjs';
import {createPacking3DInput,normalizePacking3DCamera} from '../lib/packing-3d-camera.mjs';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} ≈ ${b}`);

test('360° rotation keeps cabinet centre, screen height, zoom and horizon fixed across portrait/landscape, pitches and zoom levels',()=>{
 const camera=new THREE.OrthographicCamera(),pivot=new THREE.Vector3(...MINI_FRIDGE_3D_PIVOT),top=pivot.clone().add(new THREE.Vector3(0,0,40)),bottom=pivot.clone().add(new THREE.Vector3(0,0,-40));
 for(const [width,height]of [[280,350],[390,350],[700,350]])for(const pitch of [.12,.17,.65,1.18])for(const zoom of [.8,1,1.45,2.5]){
  let reference=null;for(let i=0;i<=72;i++){
   const span=configureMiniFridgeCamera(camera,{...MINI_FRIDGE_3D_HOME,yaw:i*Math.PI/36,pitch,zoom,panX:35,panY:-20,panZ:15},width,height),centre=pivot.clone().project(camera),upright=top.clone().project(camera).sub(bottom.clone().project(camera));
   near(centre.x,0);near(centre.y,0);near(upright.x,0);assert.ok(upright.y>0);if(reference){near(span,reference.span);near(camera.top,reference.top);near(upright.y,reference.height);}else reference={span,top:camera.top,height:upright.y};
  }
 }
});

test('a sliding or asymmetric two-finger pinch zooms without panning the fridge; release, reset and other models remain correct',()=>{
 let view={...MINI_FRIDGE_3D_HOME},taps=0;const input=createPacking3DInput({getView:()=>view,setView:v=>view=normalizeMiniFridge3DCamera(v),getSize:()=>({width:340,height:350,worldHeight:180}),onTap:()=>taps++});
 const e=(pointerId,x,y)=>({pointerId,clientX:x,clientY:y,button:0,pointerType:'touch'});
 input.down(e(1,90,120));input.down(e(2,190,120));input.move(e(2,290,120));near(view.zoom,2);near(view.yaw,MINI_FRIDGE_3D_HOME.yaw);assert.deepEqual([view.panX,view.panY,view.panZ],[0,0,0]);input.move(e(1,190,170));input.move(e(2,390,170));near(view.zoom,2);assert.deepEqual([view.panX,view.panY,view.panZ],[0,0,0]);input.up(e(2,390,170));input.move(e(1,220,180));input.up(e(1,220,180));assert.equal(taps,0);
 input.down(e(1,100,100));input.move(e(1,240,100));input.up(e(1,240,100));assert.notEqual(view.yaw,MINI_FRIDGE_3D_HOME.yaw);assert.deepEqual([view.panX,view.panY,view.panZ],[0,0,0]);
 assert.deepEqual(normalizeMiniFridge3DCamera({yaw:NaN,pitch:Infinity,zoom:-Infinity,panX:10}),MINI_FRIDGE_3D_HOME);assert.equal(normalizePacking3DCamera({panX:15}).panX,15,'The packing model keeps its existing pan feature');
});
