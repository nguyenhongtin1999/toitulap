import test from 'node:test';
import assert from 'node:assert/strict';
import {KITCHEN_RECIPES,kitchenRecipe,kitchenRecipeForServings,kitchenRecipeStep} from '../lib/mini-kitchen-recipes.ts';
import {createKitchenRecipe,miniKitchenAction,advanceMiniKitchen,miniKitchenGuide} from '../lib/mini-kitchen-state.ts';
import {kitchenPresentationSlide} from '../lib/mini-kitchen-presentation.ts';
import {kitchenIngredientVessel} from '../lib/mini-kitchen-showcase-scene.mjs';
import {createMiniKitchen3DModel} from '../lib/mini-kitchen-3d-model.mjs';
import {createMiniKitchenFigure} from '../lib/mini-kitchen-figure.mjs';
const amount=(r,id)=>r.ingredients.find(i=>i.id===id).amount;

test('single, double and larger meals scale every measured component from immutable recipe data',()=>{
 const original=JSON.stringify(KITCHEN_RECIPES);
 for(const base of KITCHEN_RECIPES)for(const servings of [1,2,3,4,5,6]){const r=kitchenRecipeForServings(base.id,servings);assert.equal(r.servings,servings);assert.equal(kitchenRecipeForServings(base.id,servings),r,'Stable variants do not create new recipe identities per frame');
  for(const [i,item]of r.ingredients.entries())for(const [j,q]of item.quantities.entries()){const source=base.ingredients[i].quantities[j],expected=source.value*servings/2;assert.equal(q.value,['trứng','quả'].includes(q.unit)?Math.ceil(expected):expected);assert.equal(q.unit,source.unit);assert.equal(q.label,source.label);assert.equal(item.prep,base.ingredients[i].prep);}
  assert.deepEqual(r.steps,base.steps,'Cut sizes, heat levels and cooking clocks must not multiply with people');assert.equal(r.cook,base.cook);assert.equal(r.total,base.total);
 }
 assert.equal(JSON.stringify(KITCHEN_RECIPES),original);
 const single=kitchenRecipeForServings('tofu',1),family=kitchenRecipeForServings('tofu',4);assert.equal(amount(single,'tofu'),'125 g');assert.equal(amount(single,'sauce'),'40 ml nước + 2,5 ml nước tương + 1 g đường');assert.equal(amount(family,'tofu'),'500 g');assert.equal(amount(family,'sauce'),'160 ml nước + 10 ml nước tương + 4 g đường');
 assert.equal(amount(kitchenRecipeForServings('omelette',1),'egg'),'2 trứng + 5 g hành lá + 2,5 ml nước mắm');assert.match(kitchenRecipeForServings('omelette',1).portionNote,/Trứng làm tròn/);assert.equal(family.batches,2);assert.equal(kitchenRecipeForServings('pork',6).batches,3);
});
test('localized amounts cannot turn a large soup jug into a small glass and equipment follows the chosen meal size',()=>{
 for(const n of [1,2,4,6]){const r=kitchenRecipeForServings('soup',n),water=r.ingredients.find(i=>i.id==='water');assert.equal(water.quantities[0].value,300*n);assert.equal(kitchenIngredientVessel(water).jug,true);}
 assert.equal(amount(kitchenRecipeForServings('soup',4),'water'),'1.200 ml');assert.match(kitchenRecipeForServings('soup',6).equipment,/4 lít/);assert.match(kitchenRecipeForServings('soup',4).equipment,/3 lít/);
});
test('servings change only before cooking and persist through every dish, completion and review',()=>{
 for(const r of KITCHEN_RECIPES)for(const n of [1,4,6]){let s=createKitchenRecipe(r.id,true);const unchanged=JSON.stringify(s);for(const event of ['recipe:servings:0','recipe:servings:7','recipe:servings:NaN','recipe:servings:1.5'])assert.equal(JSON.stringify(miniKitchenAction(s,event)),unchanged);
  s=miniKitchenAction(s,'recipe:servings:'+n);assert.equal(s.recipe.servings,n);assert.equal(s.power,0);assert.equal(s.recipe.step,0);assert.deepEqual(s.recipe.used,[]);assert.equal(s.recipe.presentation.kind,'ingredients');assert.match(miniKitchenGuide(s).instruction,new RegExp(n+' người ăn'));
  s=miniKitchenAction(s,'presentation:start');const frozen=JSON.stringify(s);assert.equal(JSON.stringify(miniKitchenAction(s,'recipe:servings:2')),frozen,'A running recipe cannot change its measured supplies');
  let guard=0;while(!s.done&&guard++<30){const step=kitchenRecipeStep(s);assert.ok(step);s=advanceMiniKitchen(miniKitchenAction(s,step.event),0,true);assert.equal(kitchenRecipe(s).servings,n);}
  assert.ok(s.done);assert.equal(s.recipe.used.length,r.ingredients.length);assert.equal(s.recipe.presentation.kind,'review');assert.equal(s.power,0);assert.match(kitchenPresentationSlide({...s.recipe.presentation,index:2},kitchenRecipe(s)).text,new RegExp(n+' người ăn'));assert.equal(s.recipe.servings,n);
 }
 const legacy=createKitchenRecipe('tofu');delete legacy.recipe.servings;assert.equal(kitchenRecipe(legacy).servings,2);assert.equal(createKitchenRecipe('tofu',true,NaN).recipe.servings,2);
});
test('changing people updates fallback quantities while reusing the same native food geometry',()=>{
 const model=createMiniKitchen3DModel(),figure=createMiniKitchenFigure();try{for(const r of KITCHEN_RECIPES){model.setState(createKitchenRecipe(r.id,true,2));const resources=Object.values(model.resources).map(a=>a.length);
  for(const n of [1,4,6,2]){const s=createKitchenRecipe(r.id,true,n),selected=kitchenRecipe(s);model.setState(s);assert.deepEqual(Object.values(model.resources).map(a=>a.length),resources);const svg=figure.render(s);for(const item of selected.ingredients)assert.ok(svg.includes(item.amount),'The SVG accessible quantity uses the selected people count');}
 }}finally{model.dispose();}
});
