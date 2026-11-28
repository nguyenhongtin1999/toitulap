import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {KITCHEN_RECIPES,kitchenRecipe,kitchenRecipeBatch,kitchenRecipeStep,kitchenRecipeBatchIndex,miniKitchenRecipeAction} from '../lib/mini-kitchen-recipes.ts';
import {createKitchenRecipe,miniKitchenAction,advanceMiniKitchen,miniKitchenGuide} from '../lib/mini-kitchen-state.ts';
import {kitchenCheckpoint,parseKitchenCheckpoint,restoreKitchenCheckpoint,kitchenCheckpointPosition} from '../lib/mini-kitchen-progress.ts';
import {remainingRecipeSeconds} from '../lib/mini-kitchen-timer.ts';
import {kitchenPresentationSlide} from '../lib/mini-kitchen-presentation.ts';
import {createMiniKitchen3DModel} from '../lib/mini-kitchen-3d-model.mjs';
import {createMiniKitchenFigure} from '../lib/mini-kitchen-figure.mjs';
import {kitchenRecipePose} from '../lib/mini-kitchen-recipe-scene.mjs';
const settle=s=>advanceMiniKitchen(s,0,true),act=(s,e)=>settle(miniKitchenAction(s,e));
const finish=s=>{for(let guard=0;!s.done&&guard<40;guard++){const g=miniKitchenGuide(s);s=act(s,g.next?.event||kitchenRecipeStep(s).event);}assert.equal(s.done,true);return s;};
function before(id,servings,kind){let s=act(createKitchenRecipe(id,true,servings),'presentation:start');for(let i=0;i<30;i++){if(kitchenRecipeStep(s).kind===kind)return s;s=act(s,kitchenRecipeStep(s).event);}throw Error(kind);}

test('all meal sizes conserve each measured component between total preparation and repeated equal batches',()=>{
 const original=JSON.stringify(KITCHEN_RECIPES);
 for(const base of KITCHEN_RECIPES)for(let count=1;count<=6;count++){
  const state=createKitchenRecipe(base.id,true,count),total=kitchenRecipe(state),batch=kitchenRecipeBatch(state);assert.equal(kitchenRecipeBatch(state),batch,'Per-batch views are cached');
  for(let i=0;i<total.ingredients.length;i++)for(let j=0;j<total.ingredients[i].quantities.length;j++)assert.ok(Math.abs(batch.ingredients[i].quantities[j].value*total.batches-total.ingredients[i].quantities[j].value)<1e-8);
  assert.equal(batch.steps,total.steps,'Heat, cut sizes and checking times do not multiply');assert.equal(batch.cook,total.cook);assert.equal(total.servings,count);
  if(total.batches===1)assert.equal(total,batch);else for(const item of batch.ingredients){assert.doesNotMatch(item.amount,/undefined|NaN|Infinity/);if(item.kind==='egg'){assert.match(item.amount,/hỗn hợp trứng đã đánh/);assert.doesNotMatch(item.amount,/,5 trứng/);assert.match(item.prep,new RegExp(`chia ${total.batches} phần`));}}
 }
 assert.equal(JSON.stringify(KITCHEN_RECIPES),original);
 const state=before('tofu',4,'add');assert.equal(kitchenRecipe(state).ingredients.find(i=>i.id==='tofu').amount,'500 g');assert.equal(kitchenRecipeBatch(state).ingredients.find(i=>i.id==='tofu').amount,'250 g');
 assert.equal(kitchenRecipeBatch(state).ingredients.find(i=>i.id==='sauce').quantities[0].value,80);
});
test('the overview shows total supplies, cooking exposes one batch in the real scene and SVG, and native resources stay bounded',()=>{
 const model=createMiniKitchen3DModel(),figure=createMiniKitchenFigure();try{
  for(const base of KITCHEN_RECIPES){let s=createKitchenRecipe(base.id,true,6);model.setState(s);const counts=Object.values(model.resources).map(a=>a.length),total=kitchenRecipe(s),overview=kitchenRecipePose(s);
   for(const item of overview.ingredients)assert.equal(item.item.amount,total.ingredients.find(i=>i.id===item.item.id).amount);
   s=act(s,'presentation:start');const cooking=kitchenRecipePose(s),batch=kitchenRecipeBatch(s),markup=figure.render(s,'measured-batch'),document=parseHTML('<svg>'+markup+'</svg>').document;
   for(const portion of cooking.ingredients){assert.equal(portion.item.amount,batch.ingredients.find(i=>i.id===portion.item.id).amount);assert.equal(portion.remaining,1);assert.ok(document.querySelector(`[data-recipe-ingredient="${portion.item.id}"]`).closest('[aria-label]').getAttribute('aria-label').includes(portion.item.amount));}
   for(let index=1;index<=total.batches;index++){s=finish(s);model.setState(s);assert.deepEqual(Object.values(model.resources).map(a=>a.length),counts);if(index<total.batches){s=miniKitchenAction(s,'recipe:next-batch');model.setState(s);assert.deepEqual(Object.values(model.resources).map(a=>a.length),counts);for(const item of kitchenRecipePose(s).ingredients){assert.equal(item.remaining,1);assert.equal(item.added,0);}}}
  }
 }finally{model.dispose();}
});
test('only a served, switched-off batch can advance; the hot pan stays put and no further batch appears after the last',()=>{
 for(const base of KITCHEN_RECIPES)for(let people=1;people<=6;people++){
  let s=createKitchenRecipe(base.id,true,people),recipe=kitchenRecipe(s);assert.equal(miniKitchenAction(s,'recipe:next-batch'),s);s=act(s,'presentation:start');
  for(let batch=1;batch<=recipe.batches;batch++){
   assert.equal(kitchenRecipeBatchIndex(s),batch);const beforeDone=s;s=finish(s);assert.equal(s.power,0);assert.equal(s.recipe.served,true);assert.equal(s.recipe.used.length,recipe.ingredients.length);
   const review=miniKitchenAction(s,'presentation:review');assert.equal(review.recipe.batch,s.recipe.batch);assert.equal(review.recipe.used.length,recipe.ingredients.length);
   if(batch<recipe.batches){const pending=kitchenCheckpoint(s);assert.equal(pending.batch,batch+1);assert.equal(pending.step,2);assert.equal(s.recipe.batch,batch,'Remembering a later batch never starts it');s=miniKitchenAction(s,'recipe:next-batch');assert.equal(s.recipe.step,2);assert.equal(s.pot,'hob');assert.equal(s.hot,true);assert.equal(s.power,0);assert.equal(s.done,false);assert.deepEqual(s.recipe.used,[]);assert.equal(s.recipe.timer,undefined);assert.equal(s.recipe.presentation,null);assert.equal(miniKitchenAction(s,'recipe:next-batch'),s);assert.notEqual(s,beforeDone);}
   else{assert.equal(kitchenCheckpoint(s),null);assert.equal(miniKitchenAction(s,'recipe:next-batch'),s);}
  }
 }
});
test('recipe clocks measure wall time, pause and extend without changing cooking or advancing on expiry',()=>{
 let s=before('omelette',3,'cook'),step=s.recipe.step,power=s.power,used=s.recipe.used;s=miniKitchenRecipeAction(s,'recipe:timer:start',1000);assert.equal(s.recipe.timer.deadline,26000);
 const first=s.recipe.timer;s=miniKitchenRecipeAction(s,'recipe:timer:start',1500);assert.deepEqual(s.recipe.timer,first,'Repeated start cannot postpone a running timer');assert.equal(remainingRecipeSeconds(first,11000),15);
 s=miniKitchenRecipeAction(s,'recipe:timer:pause',11000);assert.equal(s.recipe.timer.remaining,15);assert.equal(s.recipe.timer.deadline,null);s=miniKitchenRecipeAction(s,'recipe:timer:extend',11000);assert.equal(s.recipe.timer.remaining,75);
 s=miniKitchenRecipeAction(s,'recipe:timer:start',11000);assert.equal(remainingRecipeSeconds(s.recipe.timer,900000),0);assert.equal(s.recipe.step,step);assert.equal(s.done,false);assert.equal(s.power,power);assert.deepEqual(s.recipe.used,used);
 s=miniKitchenRecipeAction(s,'recipe:timer:extend',900000);assert.equal(remainingRecipeSeconds(s.recipe.timer,900000),60);s=miniKitchenRecipeAction(s,'recipe:timer:reset',900000);assert.equal(s.recipe.timer.remaining,25);assert.equal(s.recipe.timer.deadline,null);
 s=act(s,kitchenRecipeStep(s).event);assert.equal(s.recipe.timer,undefined,'Leaving a step deliberately clears its clock');
 const initial=createKitchenRecipe('omelette');assert.equal(miniKitchenRecipeAction(initial,'recipe:timer:start',1000),initial);
});
test('saved recipe clocks and batches rebuild every stable step, account for elapsed time and restore without heat or a running clock',()=>{
 const now=1800000000000;
 for(const base of KITCHEN_RECIPES){let s=act(createKitchenRecipe(base.id,true,6),'presentation:start');for(let batch=1;batch<=kitchenRecipe(s).batches;batch++){
  for(let guard=0;!s.done&&guard<40;guard++){const p=kitchenCheckpoint(s,now),restored=restoreKitchenCheckpoint(p,now);assert.ok(restored);assert.equal(restored.recipe.step,s.recipe.step);assert.equal(restored.recipe.batch,batch);assert.deepEqual(restored.recipe.used,s.recipe.used);assert.equal(restored.power,0);assert.equal(restored.motion,null);
   const step=kitchenRecipeStep(s);if(step.seconds){const timed=miniKitchenRecipeAction(s,'recipe:timer:start',now),saved=kitchenCheckpoint(timed,now),resume=restoreKitchenCheckpoint(saved,now+10000);assert.equal(resume.recipe.timer.remaining,Math.max(0,step.seconds-10));assert.equal(resume.recipe.timer.deadline,null);assert.equal(resume.recipe.step,s.recipe.step);assert.equal(resume.recipe.batch,batch);}
   s=act(s,step.event);
  }
  if(batch<kitchenRecipe(s).batches){const next=restoreKitchenCheckpoint(kitchenCheckpoint(s,now),now);assert.equal(next.recipe.batch,batch+1);assert.equal(next.recipe.step,2);assert.equal(next.pot,'hob');assert.equal(next.power,0);s=miniKitchenAction(s,'recipe:next-batch');}
 }}
});
test('old recipe checkpoints remain compatible; invalid batch indices and clocks are rejected without hiding a valid lesson',()=>{
 const now=1800000000000,s=before('omelette',4,'cook'),p=kitchenCheckpoint(s,now),legacy={...p};delete legacy.batch;delete legacy.timer;assert.equal(restoreKitchenCheckpoint(legacy,now).recipe.batch,1);
 for(const bad of [{...p,batch:0},{...p,batch:3},{...p,batch:1.5},{...p,batch:2,step:1},{...p,step:0}])assert.equal(parseKitchenCheckpoint(JSON.stringify(bad),now),null);
 for(const timer of [{step:p.step+1,duration:25,remaining:25,deadline:null},{step:p.step,duration:999,remaining:25,deadline:null},{step:p.step,duration:25,remaining:-1,deadline:null},{step:p.step,duration:25,remaining:10,deadline:'bad'}]){const parsed=parseKitchenCheckpoint(JSON.stringify({...p,timer}),now);assert.ok(parsed);assert.equal(parsed.timer,undefined);}
 assert.equal(kitchenCheckpointPosition({...p,batch:2}),'Mẻ 2/2 · bước 4','The checkpoint uses the same recipe step number as the coach');
 const complete=finish(s),slide=kitchenPresentationSlide({...complete.recipe.presentation,index:2},kitchenRecipe(complete),1);assert.match(slide.text,/Còn 1 mẻ/);assert.match(slide.text,/4 người ăn/);
});
