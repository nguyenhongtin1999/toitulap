import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {parseHTML} from 'linkedom';
import {createKitchenRecipe,createMiniKitchen,miniKitchenAction,advanceMiniKitchen,miniKitchenGuide,miniKitchenObjectAction} from '../lib/mini-kitchen-state.ts';
import {KITCHEN_RECIPES,kitchenRecipeStep,recipeNeedsResume} from '../lib/mini-kitchen-recipes.ts';
import {kitchenRecipePose,RECIPE_SLOTS} from '../lib/mini-kitchen-recipe-scene.mjs';
import {createMiniKitchen3DModel} from '../lib/mini-kitchen-3d-model.mjs';
import {createMiniKitchenFigure} from '../lib/mini-kitchen-figure.mjs';
import {configureKitchenCamera,KITCHEN_3D_HOME} from '../lib/mini-kitchen-camera.mjs';
import {pickKitchenObject} from '../lib/mini-kitchen-3d.mjs';
import {remainingRecipeSeconds} from '../lib/mini-kitchen-timer.ts';
const settle=s=>advanceMiniKitchen(s,0,true),perform=(s,event)=>settle(miniKitchenAction(s,event));
const next=s=>perform(s,miniKitchenGuide(s).next.event);

test('five full recipes use each measured portion once, in order, and end off with the food served',()=>{
 assert.equal(KITCHEN_RECIPES.length,5);assert.equal(new Set(KITCHEN_RECIPES.map(r=>r.id)).size,5);
 for(const r of KITCHEN_RECIPES){let s=createKitchenRecipe(r.id);const original=JSON.stringify(s);
  const wrong=miniKitchenAction(s,'heat');assert.equal(wrong.recipe.step,0);assert.equal(wrong.power,0);assert.equal(JSON.stringify(s),original);
  for(const step of r.steps){assert.equal(kitchenRecipeStep(s),step);assert.ok(step.text&&step.cue&&step.time);const prior=s.recipe.step;s=miniKitchenAction(s,step.event);if(s.motion){assert.equal(s.recipe.step,prior);assert.equal(miniKitchenGuide(s).next,null);const blocked=miniKitchenAction(s,'ingredient:not-ready');assert.equal(blocked.recipe.step,prior);s=settle(s);}}
  assert.equal(s.done,true,r.id);assert.equal(s.power,0);assert.equal(s.hot,true);assert.equal(s.recipe.served,true);assert.deepEqual([...s.recipe.used].sort(),r.ingredients.map(i=>i.id).sort());assert.ok(miniKitchenGuide(s).takeaway);assert.equal('meals' in s,false);assert.equal('pantry' in s,false);
 }
});
test('all heated steps can recover after an early stop, preserving ingredients and partial cooking',()=>{
 for(const r of KITCHEN_RECIPES){let s=createKitchenRecipe(r.id);let limit=0;while(!s.done&&limit++<100){const step=kitchenRecipeStep(s);s=miniKitchenAction(s,step.event);
   if(s.motion&&s.power){s=advanceMiniKitchen(s,.1);const used=[...s.recipe.used];s=miniKitchenAction(s,'off');assert.equal(s.power,0);assert.equal(s.hot,true);assert.deepEqual(s.recipe.used,used);s=settle(s);if(recipeNeedsResume(s)){const before=s.recipe.cooked,guide=miniKitchenGuide(s);assert.equal(guide.next.event,'recipe:resume');s=miniKitchenAction(s,guide.next.event);assert.ok(s.power>0);assert.ok(s.recipe.cooked>=before);if(kitchenRecipeStep(s)===step)s=miniKitchenAction(s,step.event);}}
   s=settle(s);
  }assert.ok(s.done,r.id);assert.ok(limit<100);assert.equal(s.recipe.used.length,r.ingredients.length);
 }
});
test('ingredient transfers and serving conserve every portion through the motion, including multiple soup ladles',()=>{
 for(const r of KITCHEN_RECIPES){let s=createKitchenRecipe(r.id);for(const step of r.steps){const moving=miniKitchenAction(s,step.event);
   if(moving.motion)for(let i=0;i<=20;i++){const frame={...moving,motion:{...moving.motion,progress:i/20}},pose=kitchenRecipePose(frame);assert.ok(Math.abs(pose.inPot+pose.carried+pose.served-1)<1e-8);for(const item of pose.ingredients){assert.ok(Math.abs(item.remaining+item.added-1)<1e-8);assert.ok(item.at.every(Number.isFinite));assert.ok(item.foodAt.every(Number.isFinite));}if(step.kind==='place'&&i===20)assert.deepEqual(pose.pot,[28,28,88]);}
   s=settle(moving);
  }const done=kitchenRecipePose(s);assert.equal(done.served,1);assert.equal(done.inPot,0);assert.ok(done.ingredients.every(i=>i.remaining===0));
 }
 assert.ok(RECIPE_SLOTS.every(([x,y])=>x>=6&&x<=49&&y>=60&&y<=118));
});
test('native pans, prepared dishes and cooked portions match the current recipe and remain bounded on reuse',()=>{
 const model=createMiniKitchen3DModel(),camera=new THREE.OrthographicCamera();let counts;
 try{for(let round=0;round<2;round++)for(const r of KITCHEN_RECIPES){let s=createKitchenRecipe(r.id);for(const step of r.steps){model.setState(s);assert.equal(model.parts.recipe.pan.visible,r.tool==='pan');assert.equal(model.parts.vegetables.visible,false);assert.equal(model.parts.jug.visible,false);configureKitchenCamera(camera,KITCHEN_3D_HOME,340,320,s);
    if(step.kind!=='ready'){const p=model.targetPoint(step.target).clone().project(camera);assert.equal(pickKitchenObject(model,camera,p.x,p.y),step.kind==='off'?'off':step.event,'Native ray: '+r.id+' / '+step.kind);}
    if(step.kind==='add'){const part='ingredient-'+step.item,point=model.targetPoint(part);assert.ok(point,part);assert.equal(model.targets.get(part).userData.action,step.event);const ndc=point.clone().project(camera);assert.ok(Math.abs(ndc.x)<1&&Math.abs(ndc.y)<1,part+' fits');}
    s=next(s);
   }model.setState(s);const set=model.parts.recipe.sets.find(set=>set.recipe.id===r.id);assert.ok(set.items.every(e=>!e.raw.group.visible&&!e.dest.group.visible&&e.served.group.visible));
   if(round===0&&r===KITCHEN_RECIPES.at(-1))counts=Object.fromEntries(Object.entries(model.resources).map(([key,value])=>[key,value.length]));
   if(round===1)assert.deepEqual(Object.fromEntries(Object.entries(model.resources).map(([key,value])=>[key,value.length])),counts,'Revisiting does not allocate new food geometry');
  }
  const free=createMiniKitchen();model.setState(free);assert.equal(model.parts.recipe.scene.visible,false);assert.equal(model.parts.recipe.pan.visible,false);assert.equal(model.parts.vegetables.visible,true);assert.equal(model.targets.get('ladle'),model.parts.ladle);assert.equal(model.parts.ladle.userData.action,miniKitchenObjectAction(free,'ladle'));
  for(const side of ['left','right'])assert.ok(model.parts.stored.children.filter(o=>o.userData.cabinetSide===side).every(o=>!o.visible));
  const disposals=[];for(const resource of Object.values(model.resources).flat()){let count=0;resource.addEventListener('dispose',()=>count++);disposals.push(()=>assert.equal(count,1));}model.dispose();model.dispose();disposals.forEach(check=>check());
 }finally{model.dispose();}
});
test('fallback illustration exposes the same prepared quantities and actionable parts for each dish',()=>{
 const figure=createMiniKitchenFigure();for(const r of KITCHEN_RECIPES){let s=createKitchenRecipe(r.id);for(const step of r.steps){const {document}=parseHTML('<svg>'+figure.render(s,'recipe-test')+'</svg>');assert.equal(document.querySelector('[data-recipe-scene]').getAttribute('data-recipe-scene'),r.id);for(const item of r.ingredients){const bowl=document.querySelector('[data-recipe-ingredient="'+item.id+'"]');assert.equal(Number(bowl.getAttribute('data-remaining')),s.recipe.used.includes(item.id)?0:1);}
    const target=document.querySelector('[data-kitchen-part="'+step.target+'"]');assert.ok(target,step.target);if(step.kind!=='ready')assert.equal(target.getAttribute('data-kitchen-act'),step.kind==='off'?'off':step.event);const anchor=figure.guideAnchor(s,step.target);assert.ok(anchor&&anchor.x>0&&anchor.x<100&&anchor.y>0&&anchor.y<100);
    s=next(s);
   }}
});
test('the real cooking clock accounts for background elapsed time and never claims food is done',()=>{
 const start=10000,timer={remaining:150,deadline:start+150000};assert.equal(remainingRecipeSeconds(timer,start),150);assert.equal(remainingRecipeSeconds(timer,start+90500),60);assert.equal(remainingRecipeSeconds(timer,start+300000),0);assert.equal(remainingRecipeSeconds({remaining:35,deadline:null},start+300000),35);
});
