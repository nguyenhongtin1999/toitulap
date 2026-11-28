import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {placeModelGuide,guideRectIntersectsHull,modelGuideName,guideArrowPath} from '../lib/model-guide-placement.mjs';
import {projectModelGuideFootprint} from '../lib/model-guide-footprint.mjs';
import {createMiniFridge3DWorld} from '../lib/mini-fridge-3d-renderer.mjs';
import {createMiniKitchenWorld,projectKitchenGuide} from '../lib/mini-kitchen-3d.mjs';
import {projectMiniFridgeGuide} from '../lib/mini-fridge-3d-guide.mjs';
import {createMiniFridge} from '../lib/mini-fridge-state.ts';
import {createMiniKitchen} from '../lib/mini-kitchen-state.ts';
import {configureMiniFridgeCamera,MINI_FRIDGE_3D_HOME} from '../lib/mini-fridge-3d-camera.mjs';
import {configureKitchenCamera,KITCHEN_3D_HOME} from '../lib/mini-kitchen-camera.mjs';

function assertClearRays(world,layout,width,height){
 const r=layout.box,ray=new THREE.Raycaster();
 for(const u of [.05,.3,.5,.7,.95])for(const v of [.05,.5,.95]){
  ray.setFromCamera(new THREE.Vector2((r.x+r.width*u)/width*2-1,1-(r.y+r.height*v)/height*2),world.camera);
  const hit=ray.intersectObject(world.model.root,true).find(h=>{for(let p=h.object;p;p=p.parent)if(!p.visible)return false;const m=Array.isArray(h.object.material)?h.object.material[h.face?.materialIndex||0]:h.object.material;return m?.visible!==false&&!(m?.transparent&&m.opacity===0);});
  assert.equal(hit,undefined,'The readable label must not cover visible native geometry');
 }
 assert.ok(layout.length<=72);assert.ok(r.x>=8&&r.y>=8&&r.x+r.width<=width-8&&r.y+r.height<=height-8);
}
test('the supplied open-freezer/front-view case gets a nearby label with safe placements at mobile widths',()=>{
 const world=createMiniFridge3DWorld();let placed=0;try{
  world.model.setState({...createMiniFridge(),colour:'sky',freezer:1,freezerTarget:1});
  for(const width of [280,320,353,390,430]){configureMiniFridgeCamera(world.camera,{...MINI_FRIDGE_3D_HOME,yaw:0,pitch:.12},width,330);const anchor=projectMiniFridgeGuide(world.model,world.camera,'ice'),outline=projectModelGuideFootprint(world.model.root,world.camera);
   const result=placeModelGuide({width,height:330,labelWidth:78,labelHeight:28,anchor,outline,obstacles:[{x:10,y:10,width:63,height:24},{x:width-111,y:6,width:102,height:44}]});
   // The supplied 353 px front view has a clear gap to the left. Other widths
   // may use a closer gap above, or retain just the point if no safe gap fits.
   if(width===353){assert.ok(result);assert.ok(result.box.x+result.box.width<result.point.x);assert.ok(Math.abs(result.box.y+14-result.point.y)<20);assert.match(result.path,/ C.+ M.+ L.+ L/,'A curved open-head arrow points to the actual freezer part');}
   if(result){placed++;assertClearRays(world,result,width,330);}
  }
  assert.ok(placed>=3,'Nearby labels fit at multiple mobile widths');
 }finally{world.dispose();}
});
test('native kitchen labels avoid cookware, the worktop and other controls through view changes',()=>{
 const world=createMiniKitchenWorld();let placed=0;try{
  world.model.setState({...createMiniKitchen(),colour:'sage'});
  for(const width of [280,390])for(const yaw of [0,KITCHEN_3D_HOME.yaw,Math.PI/2]){configureKitchenCamera(world.camera,{...KITCHEN_3D_HOME,yaw},width,330);const outline=projectModelGuideFootprint(world.model.root,world.camera);
   for(const target of ['pot','jug','bowl','power','handle']){const anchor=projectKitchenGuide(world.model,world.camera,target);if(!anchor)continue;const result=placeModelGuide({width,height:330,labelWidth:68,labelHeight:28,anchor,outline,obstacles:[{x:10,y:10,width:70,height:24},{x:width-110,y:4,width:100,height:44}]});if(result){placed++;assertClearRays(world,result,width,330);}}
  }assert.ok(placed>=6,'Useful nearby placements remain available');
 }finally{world.dispose();}
});
test('crowded or enlarged views do not force a visual guide over the object',()=>{
 const full=[[{x:0,y:0},{x:100,y:0},{x:100,y:100},{x:0,y:100}]],options={width:320,height:330,labelWidth:84,labelHeight:28,anchor:{x:50,y:50},outline:full};assert.equal(placeModelGuide(options),null);assert.equal(placeModelGuide({...options,outline:null}),null);assert.equal(placeModelGuide({...options,anchor:{x:NaN,y:50}}),null);
 const outline=[[{x:45,y:20},{x:70,y:20},{x:70,y:90},{x:45,y:90}]],first=placeModelGuide({...options,outline});assert.ok(first);
 const resized=placeModelGuide({...options,outline,labelWidth:110,labelHeight:48,previous:first.box});if(resized){assert.equal(resized.box.width,110);assert.equal(resized.box.height,48);assert.ok(!guideRectIntersectsHull(resized.box,outline[0].map(p=>({x:p.x*3.2,y:p.y*3.3}))));}
});
test('short part names retain the specific sample and safely handle unknown targets',()=>{
 assert.equal(modelGuideName('fridge','ice'),'Khay đá');assert.equal(modelGuideName('fridge','freezer'),'');assert.equal(modelGuideName('fridge','door'),'');assert.equal(modelGuideName('fridge','rice-a',[{id:'rice-a',name:'Hộp cơm A'}]),'Hộp cơm A');assert.equal(modelGuideName('kitchen','jug'),'Bình nước');assert.equal(modelGuideName('fridge','__proto__'),'Vị trí đang học');assert.equal(modelGuideName('kitchen','constructor'),'Vị trí đang học');
});

test('curved arrows end at the actual part and turn away from viewport controls',()=>{
 const start={x:80,y:90},point={x:140,y:90};
 const path=guideArrowPath(start,point,240,180,[{x:96,y:81,width:14,height:5}]);
 const numbers=path.match(/-?\d+(?:\.\d+)?/g)?.map(Number);assert.ok(numbers);assert.equal(numbers.length,14);
 const [sx,sy,c1x,c1y,c2x,c2y,ex,ey,h1x,h1y,tipx,tipy,h2x,h2y]=numbers;
 assert.ok(c1y>sy,'The curve bends below an intervening control');
 assert.equal(tipx,ex);assert.equal(tipy,ey);assert.equal(ex,point.x);assert.equal(ey,point.y,'The arrow reaches the actual part without a leftover ring gap');
 assert.ok(h1x<tipx&&h2x<tipx&&h1y>tipy&&h2y<tipy,'Both open wings trail a head aimed at the actual target');
 assert.equal(c2y,ey,'The terminal tangent points directly at the target');
 for(let i=0;i<=100;i++){
  const t=i/100,a=1-t,x=a*a*a*sx+3*a*a*t*c1x+3*a*t*t*c2x+t*t*t*ex,y=a*a*a*sy+3*a*a*t*c1y+3*a*t*t*c2y+t*t*t*ey;
  assert.ok(x>=3&&x<=237&&y>=3&&y<=177);assert.ok(!(x>=94&&x<=112&&y>=79&&y<=88),'The curve clears the control with breathing space');
 }
 assert.equal(guideArrowPath(start,{x:90,y:90},240,180),'','Very short gaps omit a cramped arrow');
 assert.equal(guideArrowPath(start,point,240,180,[{x:85,y:70,width:50,height:40}]),'','A blocked connection does not draw through controls');
});
