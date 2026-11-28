import test from 'node:test';
import assert from 'node:assert/strict';
import {clothingRestPose,clothingRestSpring,stepClothingSpring,clothingDragIntent,clothingSwipeDirection,clothingDragPose,clothingHoverPose,clothingPoseStyle,clothingMaterialMotion,clothingBlockPointerClick} from '../lib/clothing-physics.mjs';

test('physical surfaces settle at rest for every material and never mutate the current pose',()=>{
 for(const material of ['print','paper','fabric','metal']){
  const rest=clothingRestSpring();assert.deepEqual(stepClothingSpring(rest,clothingRestPose(),1/60,material),{...rest,settled:true});
  let state={position:clothingDragPose(110,20),velocity:clothingRestPose()},before=structuredClone(state);
  const next=stepClothingSpring(state,clothingRestPose(),1/60,material);assert.deepEqual(state,before);assert.notDeepEqual(next.position,state.position);
  for(let frame=0;frame<120;frame++){const result=stepClothingSpring(state,clothingRestPose(),1/60,material);state={position:result.position,velocity:result.velocity};}
  assert.deepEqual(state,clothingRestSpring());
 }
});

test('delayed frames, extreme drags and corrupt numeric inputs remain bounded and finite',()=>{
 let state=clothingRestSpring();const target=clothingDragPose(1e20,-1e20);assert.equal(target.x,96);assert.equal(target.y,-20);
 for(let frame=0;frame<50;frame++){state=stepClothingSpring(state,target,10);for(const value of [...Object.values(state.position),...Object.values(state.velocity)])assert.ok(Number.isFinite(value));assert.ok(Math.abs(state.position.x)<=96);assert.ok(Math.abs(state.position.roll)<=9);}
 const sanitized=stepClothingSpring({position:{x:NaN,y:Infinity},velocity:{x:Infinity}}, {x:NaN},NaN);assert.deepEqual(sanitized.position,clothingRestPose());
 assert.deepEqual(clothingHoverPose(100,-100),{x:0,y:0,tiltX:5,tiltY:5,roll:.6,lift:4});
});

test('vertical, tiny, diagonal and opposite-velocity gestures do not replace an outfit',()=>{
 assert.equal(clothingDragIntent(8,0),'wait');assert.equal(clothingDragIntent(11,1),'horizontal');assert.equal(clothingDragIntent(12,11),'vertical');
 for(const args of [[0,100,0],[80,120,1],[25,0,3],[40,0,-1],[45,45,1]])assert.equal(clothingSwipeDirection(...args),null);
 assert.equal(clothingSwipeDirection(-70,5,0),'next');assert.equal(clothingSwipeDirection(62,0,0),'previous');assert.equal(clothingSwipeDirection(-30,0,-.9),'next');
});

test('drag suppresses only its pointer click, never keyboard activation or another action',()=>{
 assert.equal(clothingBlockPointerClick(1,100,450),true);assert.equal(clothingBlockPointerClick(0,100,450),false);assert.equal(clothingBlockPointerClick(1,100,450,false),false);assert.equal(clothingBlockPointerClick(1,451,450),false);
 for(const still of [false,true])for(const systemReduced of [false,true])assert.equal(clothingMaterialMotion(still,systemReduced),!still&&!systemReduced);
});

test('surface transforms and material lighting only serialize bounded numeric values',()=>{
 const style=clothingPoseStyle({x:Infinity,y:NaN,roll:1e100,tiltY:-1e100,lift:NaN});for(const value of Object.values(style))assert.doesNotMatch(value,/NaN|Infinity|undefined/);
 assert.match(style.transform,/rotateZ\(9\.000deg\)/);assert.equal(style.lightX,'15.00%');assert.equal(style.metalAngle,'62.00deg');
});

test('hanging motion keeps its attachment fixed while angular drag is bounded and returns to rest',()=>{
 for(const [x,y] of [[80,20],[-80,-20],[1e20,-1e20],[NaN,Infinity]]){
  const pose=clothingDragPose(x,y,'metal');assert.equal(pose.x,0);assert.equal(pose.y,0);assert.equal(pose.lift,0);assert.ok(Math.abs(pose.roll)<=9);assert.ok(Math.abs(pose.tiltY)<=5);
  let state={position:pose,velocity:clothingRestPose()};
  for(let frame=0;frame<120;frame++){state=stepClothingSpring(state,clothingRestPose(),1/60,'metal');assert.equal(state.position.x,0);assert.equal(state.position.y,0);assert.equal(state.position.lift,0);}
  assert.equal(state.settled,true);assert.deepEqual(state.position,clothingRestPose());
 }
 const hover=clothingHoverPose(1e20,-1e20,'metal');assert.equal(hover.roll,3);assert.equal(hover.lift,0);assert.equal(hover.x,0);assert.equal(hover.y,0);
});
