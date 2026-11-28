import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {kitchenIngredientArrowPath} from '../lib/mini-kitchen-ingredient-arrow.mjs';
import {KITCHEN_RECIPES} from '../lib/mini-kitchen-recipes.ts';
import {createKitchenRecipe} from '../lib/mini-kitchen-state.ts';
import {createMiniKitchen3DModel} from '../lib/mini-kitchen-3d-model.mjs';
import {projectKitchenIngredients} from '../lib/mini-kitchen-3d.mjs';
import {configureKitchenCamera} from '../lib/mini-kitchen-camera.mjs';
import {KITCHEN_INGREDIENT_VIEW} from '../lib/mini-kitchen-showcase-scene.mjs';
import {kitchenIngredientCaption,kitchenOverviewArea,kitchenOverviewPoint,layoutKitchenIngredients} from '../lib/mini-kitchen-ingredient-callouts.mjs';

const numbers=s=>s.match(/-?\d+(?:\.\d+)?/g).map(Number),point=(a,i=0)=>({x:a[i],y:a[i+1]}),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),dot=(a,b)=>a.x*b.x+a.y*b.y;
function assertOpenHead(path,expected){
 const commands=path.match(/[A-Z][^A-Z]*/g);assert.deepEqual(commands.map(s=>s[0]),['M','C','M','L','L'],'The arrowhead consists of two open strokes');assert.doesNotMatch(path,/Z/);
 const body=numbers(commands[1]),bodyTip=point(body,4),control=point(body,2),left=point(numbers(commands[2])),tip=point(numbers(commands[3])),right=point(numbers(commands[4])),centre={x:(left.x+right.x)/2,y:(left.y+right.y)/2},tangent={x:bodyTip.x-control.x,y:bodyTip.y-control.y},length=Math.hypot(tangent.x,tangent.y),u={x:tangent.x/length,y:tangent.y/length};
 assert.deepEqual(tip,bodyTip,'Both strokes meet at the exact curve endpoint');assert.ok(distance(tip,expected)<.001);assert.ok(Math.abs(distance(left,right)-4.6)<.003,'The head width stays fixed in screen pixels');assert.ok(Math.abs(distance(centre,tip)-4.5)<.003,'The head depth stays fixed in screen pixels');
 assert.ok(Math.abs(distance(left,tip)-distance(right,tip))<.003,'The two wings retain equal lengths');assert.ok(Math.abs(dot({x:left.x-right.x,y:left.y-right.y},u))<.004,'The open head stays symmetric about the actual terminal tangent');
 for(const p of [left,right])assert.ok(dot({x:tip.x-p.x,y:tip.y-p.y},u)>0,'Both wings trail the point');
}
test('the original open head keeps its proportions and tangent at every screen direction',()=>{
 for(const length of [20,52,116])for(let i=0;i<32;i++){
  const angle=i*Math.PI/16,start={x:150,y:150},tip={x:150+Math.cos(angle)*length,y:150+Math.sin(angle)*length};assertOpenHead(kitchenIngredientArrowPath(start,tip,300,300),tip);
 }
 assert.equal(kitchenIngredientArrowPath({x:50,y:50},{x:55,y:50},100,100),'');
});
test('all five real ingredient trays keep an undistorted open head throughout orbit, pitch and zoom',()=>{
 const model=createMiniKitchen3DModel(),camera=new THREE.OrthographicCamera();let checked=0;try{
  for(const r of KITCHEN_RECIPES){const state=createKitchenRecipe(r.id,true);model.setState(state);
   for(const width of [280,340,430])for(const zoom of [.85,1,1.15])for(let i=0;i<12;i++){
    const height=r.ingredients.length<=2?320:400,area=kitchenOverviewArea(width,height,r.ingredients.length);configureKitchenCamera(camera,{...KITCHEN_INGREDIENT_VIEW,yaw:i*Math.PI/6,pitch:i%2?.35:.95,zoom},width,area.height,state);
    const anchors=projectKitchenIngredients(model,camera,r).map(p=>({...p,...kitchenOverviewPoint(p,width,height,r.ingredients.length),weight:kitchenIngredientCaption(r.ingredients.find(q=>q.id===p.id)).weight,labelHeight:52}));
    for(const p of layoutKitchenIngredients(width,height,anchors))if(p.path){assertOpenHead(p.path,p.tip);checked++;}
   }
  }
  assert.ok(checked>500,'The check covers the projected native portions, including narrow mobile views');
 }finally{model.dispose();}
});
