import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {parseHTML} from 'linkedom';
import {KITCHEN_RECIPES,kitchenRecipeStep} from '../lib/mini-kitchen-recipes.ts';
import {createKitchenRecipe,createMiniKitchen,miniKitchenAction,advanceMiniKitchen,miniKitchenGuide} from '../lib/mini-kitchen-state.ts';
import {kitchenPresentationSlide,presentationLast} from '../lib/mini-kitchen-presentation.ts';
import {createMiniKitchen3DModel} from '../lib/mini-kitchen-3d-model.mjs';
import {createMiniKitchenFigure,kitchenFallbackAnchor} from '../lib/mini-kitchen-figure.mjs';
import {configureKitchenCamera,KITCHEN_3D_HOME} from '../lib/mini-kitchen-camera.mjs';
import {KITCHEN_INGREDIENT_VIEW} from '../lib/mini-kitchen-showcase-scene.mjs';
import {pickKitchenObject,projectKitchenIngredients,createMiniKitchenWorld} from '../lib/mini-kitchen-3d.mjs';
import {kitchenIngredientCaption,kitchenOverviewArea,kitchenOverviewPoint,layoutKitchenIngredients} from '../lib/mini-kitchen-ingredient-callouts.mjs';
const settle=s=>advanceMiniKitchen(s,0,true),act=(s,e)=>miniKitchenAction(s,e);
const finish=id=>{let s=createKitchenRecipe(id);while(!s.done)s=settle(act(s,miniKitchenGuide(s).next.event));return s;};
const segmentDistance=(p,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p.x-a.x-dx*t,p.y-a.y-dy*t);};

test('an introduction presents all portions and waits for an explicit start without consuming food or starting the hob',()=>{
 for(const recipe of KITCHEN_RECIPES){let s=createKitchenRecipe(recipe.id,true);assert.equal(s.recipe.presentation.kind,'ingredients');assert.equal(miniKitchenGuide(s).marker,null);for(const event of ['heat','cabinet-left',recipe.steps[0].event,recipe.steps[2].event,'presentation:review']){const blocked=act(s,event);assert.equal(blocked.recipe.step,0);assert.equal(blocked.power,0);assert.deepEqual(blocked.recipe.used,[]);assert.equal(blocked.recipe.presentation.kind,'ingredients');assert.deepEqual(blocked.doors,s.doors);}
  const initial=JSON.stringify(s);for(let frame=0;frame<600;frame++)s=advanceMiniKitchen(s,.1);assert.equal(JSON.stringify(s),initial,'The overview never advances to one ingredient');const p=s.recipe.presentation;assert.equal(p.complete,false);assert.equal(p.index,presentationLast(p,recipe));assert.equal(p.playing,false);assert.equal(s.recipe.step,0);assert.equal(s.power,0);assert.deepEqual(s.recipe.used,[]);assert.equal(s.recipe.served,false);
  s=act(s,'presentation:start');assert.equal(s.recipe.presentation,null);assert.equal(kitchenRecipeStep(s).kind,'place');assert.equal(s.power,0);assert.deepEqual(s.recipe.used,[]);
 }
});
test('the overview is one stable scene under old playback controls, reduced motion and elapsed time',()=>{
 const recipe=KITCHEN_RECIPES[2];let s=createKitchenRecipe(recipe.id,true);const frozen=JSON.stringify(s);
 for(const event of ['presentation:next','presentation:prev','presentation:play','presentation:pause','presentation:restart'])assert.equal(JSON.stringify(act(s,event)),frozen);
 assert.equal(JSON.stringify(settle(s)),frozen);assert.equal(JSON.stringify(advanceMiniKitchen(s,NaN)),frozen);assert.equal(kitchenPresentationSlide(s.recipe.presentation,recipe).item,null);assert.match(kitchenPresentationSlide(s.recipe.presentation,recipe).text,/Tất cả/);
 s=act(s,'presentation:start');assert.equal(s.recipe.presentation,null);s=act(s,'presentation:review');assert.equal(s.recipe.presentation,null,'A dish cannot be reviewed before it is cooked');
});
test('serving all five dishes starts the review and replay never cooks or serves a second copy',()=>{
 for(const r of KITCHEN_RECIPES){let s=finish(r.id);assert.equal(s.recipe.presentation.kind,'review');assert.equal(s.recipe.served,true);const used=[...s.recipe.used],step=s.recipe.step;
  for(let i=0;i<190;i++)s=advanceMiniKitchen(s,.1);assert.equal(s.recipe.presentation.complete,true);assert.equal(s.recipe.presentation.index,2);assert.equal(s.recipe.presentation.playing,false);assert.equal(s.power,0);assert.equal(s.recipe.step,step);assert.deepEqual(s.recipe.used,used);
  s=act(s,'presentation:close');assert.equal(s.recipe.presentation,null);s=act(s,'presentation:review');assert.equal(s.recipe.presentation.index,0);assert.equal(s.recipe.presentation.playing,true);assert.equal(s.done,true);assert.equal(s.recipe.served,true);assert.deepEqual(s.recipe.used,used);
 }
});
test('native overview objects are all the actual prepared portions and review restores the same finished plate to the kitchen',()=>{
 const model=createMiniKitchen3DModel(),camera=new THREE.OrthographicCamera(),figure=createMiniKitchenFigure();try{
  for(const r of KITCHEN_RECIPES){let s=createKitchenRecipe(r.id,true);model.setState(s);const scene=model.parts.recipe.scene,set=model.parts.recipe.sets.find(x=>x.recipe.id===r.id);
   assert.ok(model.root.children.filter(x=>x!==scene).every(x=>!x.visible));assert.equal(set.items.filter(x=>x.bowl.visible).length,r.ingredients.length);assert.equal(model.parts.recipe.plate.visible,false);assert.equal(model.parts.recipe.ladle.visible,false);assert.ok(set.items.every(x=>x.bowl.userData.action===''));
   for(const width of [280,340,430])for(const yaw of [0,KITCHEN_INGREDIENT_VIEW.yaw,.7,Math.PI,Math.PI*1.5]){
    const height=r.ingredients.length<=2?320:400,area=kitchenOverviewArea(width,height,r.ingredients.length);configureKitchenCamera(camera,{...KITCHEN_INGREDIENT_VIEW,yaw},width,area.height,s);
    for(const item of set.items){const box=new THREE.Box3().setFromObject(item.bowl);for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){const p=new THREE.Vector3(x,y,z).project(camera);assert.ok(Math.abs(p.x)<=1.01&&Math.abs(p.y)<=1.01,r.id+' ingredient fits');}}
    const anchors=projectKitchenIngredients(model,camera,r).map(p=>({...p,...kitchenOverviewPoint(p,width,height,r.ingredients.length),weight:kitchenIngredientCaption(r.ingredients.find(i=>i.id===p.id)).weight,labelHeight:52})),labels=layoutKitchenIngredients(width,height,anchors);
    assert.equal(labels.length,r.ingredients.length);assert.equal(new Set(labels.map(p=>p.id)).size,r.ingredients.length);
    for(const label of labels){assert.match(label.path,/ C/,`${r.id} / ${width}px / ${yaw} / ${label.id} keeps a curved arrow`);assert.ok(Math.hypot(label.tip.x-label.start.x,label.tip.y-label.start.y)>=20,'A connector cannot collapse to an arrowhead');const clearance=Math.min(...label.outline.map((p,i)=>segmentDistance(label.tip,p,label.outline[(i+1)%label.outline.length])));assert.ok(clearance>=2.9&&clearance<=4.5,'The tip stays close to the real vessel silhouette without touching it');assert.ok(label.box.x>=8&&label.box.x+label.box.width<=width-8+.001);assert.ok(label.box.y>=5&&label.box.y+label.box.height<=height-9,'Compact labels remain inside the mobile frame');assert.ok(label.point.y>=area.y&&label.point.y<=area.y+area.height);for(const other of labels)if(other!==label)assert.ok(label.box.x+label.box.width<=other.box.x||other.box.x+other.box.width<=label.box.x||label.box.y+label.box.height<=other.box.y||other.box.y+other.box.height<=label.box.y,'No overlapping labels');}
    const enlarged=layoutKitchenIngredients(width,height,anchors.map((p,i)=>i===0?{...p,y:-10}:p));assert.equal(enlarged.length,labels.length,'Quantities stay readable when an ingredient is zoomed outside the drawing area');assert.equal(enlarged.find(p=>p.id===anchors[0].id).path,'','An arrow cannot point at a clipped or hidden portion');
   }
   const svg=parseHTML('<svg>'+figure.render(s)+'</svg>').document;assert.equal(svg.querySelectorAll('[data-recipe-ingredient]').length,r.ingredients.length);assert.equal(svg.querySelector('[data-kitchen-part="cabinet-left"]'),null);
  s=act(s,'presentation:start');model.setState(s);assert.equal(model.parts.cabinet.visible,true);assert.equal(model.parts.recipe.pan.visible,r.tool==='pan');assert.ok(figure.render(s).includes('data-kitchen-part="cabinet-left"'));
  s=finish(r.id);model.setState(s);assert.equal(model.parts.recipe.plate.visible,true);assert.deepEqual(model.parts.recipe.plate.position.toArray(),[28,63,96]);assert.ok(model.parts.recipe.sets.find(x=>x.recipe.id===r.id).items.every(x=>!x.bowl.visible&&x.served.group.visible));assert.equal(pickKitchenObject(model,camera,0,0),null,'Review does not trigger cooking');
  s=act(s,'presentation:close');model.setState(s);assert.deepEqual(model.parts.recipe.plate.position.toArray(),[43,74,84.6]);assert.equal(model.parts.cabinet.visible,true);
  }
  const counts=Object.values(model.resources).map(x=>x.length);for(let i=0;i<4;i++){let s=createKitchenRecipe('soup',true);model.setState(s);model.setState(finish('soup'));model.setState(createMiniKitchen());}assert.deepEqual(Object.values(model.resources).map(x=>x.length),counts);assert.equal(model.parts.cabinet.visible,true);
 }finally{model.dispose();}
});

test('the soup screenshot layout keeps complete curved connectors beside a tall mixture caption in native and SVG modes',()=>{
 const model=createMiniKitchen3DModel(),camera=new THREE.OrthographicCamera(),figure=createMiniKitchenFigure(),r=KITCHEN_RECIPES.find(r=>r.id==='soup'),s=createKitchenRecipe(r.id,true);try{model.setState(s);
 for(const width of [280,340,430])for(const fallback of [false,true]){
  const height=400,area=kitchenOverviewArea(width,height,r.ingredients.length);configureKitchenCamera(camera,KITCHEN_INGREDIENT_VIEW,width,area.height,s);
  const points=fallback?r.ingredients.map(item=>{const p=kitchenFallbackAnchor(figure.guideAnchor(s,'ingredient-'+item.id),width,area.height,s),b=figure.ingredientBounds(s,item.id),lo=kitchenFallbackAnchor({x:b.x,y:b.y},width,area.height,s),hi=kitchenFallbackAnchor({x:b.x+b.width,y:b.y+b.height},width,area.height,s),tray=kitchenFallbackAnchor({x:50,y:figure.trayBottom(s)},width,area.height,s);return {id:item.id,...p,bounds:{x:lo.x,y:lo.y,width:hi.x-lo.x,height:hi.y-lo.y},trayBottom:tray.y,outline:figure.ingredientOutline(s,item.id).map(p=>kitchenFallbackAnchor(p,width,area.height,s))};}):projectKitchenIngredients(model,camera,r);
  const placed=layoutKitchenIngredients(width,height,points.map(p=>({...p,...kitchenOverviewPoint(p,width,height,r.ingredients.length),weight:kitchenIngredientCaption(r.ingredients.find(i=>i.id===p.id)).weight,labelHeight:p.id==='finish'?80:34})));
  for(const p of placed){assert.match(p.path,/ C/,`${fallback?'SVG':'native'} / ${width}px / ${p.id}`);assert.ok(Math.hypot(p.tip.x-p.start.x,p.tip.y-p.start.y)>=19.5,`${fallback?'SVG':'native'} / ${width}px / ${p.id}: stem ${Math.hypot(p.tip.x-p.start.x,p.tip.y-p.start.y)}px`);const clearance=Math.min(...p.outline.map((a,i)=>segmentDistance(p.tip,a,p.outline[(i+1)%p.outline.length])));assert.ok(clearance>=2.9&&clearance<=4.5,'Keep the head near the vessel instead of a loose rectangular bounding box');assert.ok(p.box.y>=5&&p.box.y+p.box.height<=height-9);}
 }
 }finally{model.dispose();}
});

test('prepared eggs, curved leaves, cut tomatoes, porous tofu and cooked dishes use distinct real geometry',()=>{
 const model=createMiniKitchen3DModel();try{for(const r of KITCHEN_RECIPES){model.setState(createKitchenRecipe(r.id,true));const set=model.parts.recipe.sets.find(x=>x.recipe.id===r.id);
  for(const item of set.items){if(item.item.kind==='egg'){assert.ok(item.raw.group.getObjectByName('beaten-egg-mixture'));assert.equal(item.raw.group.getObjectByName('omelette-soft-scalloped-edge'),undefined);assert.ok(item.served.group.getObjectByName(r.tool==='pan'?'omelette-soft-scalloped-edge':'silken-egg-ribbon'));}if(item.item.kind==='tomato')assert.ok(item.raw.group.getObjectByName('tomato-teardrop-seed'));if(item.item.kind==='greens')assert.ok(item.raw.group.getObjectByName('leaf-central-vein'));if(item.item.kind==='tofu')assert.ok(item.raw.group.getObjectByName('tofu-fine-pores'));if(item.item.kind==='pork')assert.ok(item.raw.group.getObjectByName('irregular-minced-pork'));}
  model.setState(finish(r.id));assert.ok(set.items.every(x=>x.served.group.visible&&!x.raw.group.visible&&!x.dest.group.visible));
 }}finally{model.dispose();}
});

test('the presentation shadow follows the tray instead of being cast down to the kitchen floor',()=>{
 const world=createMiniKitchenWorld();try{world.setState(createKitchenRecipe('greens',true));assert.equal(world.ground.position.z,94.25);assert.ok(world.ground.material.opacity<=.1);world.setState(finish('greens'));assert.equal(world.ground.position.z,94.25);world.setState(createMiniKitchen());assert.equal(world.ground.position.z,-.1);assert.equal(world.ground.material.opacity,.16);}finally{world.dispose();}
});
