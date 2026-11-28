import test from 'node:test';
import assert from 'node:assert/strict';
import {createKitchenTechnique,createKitchenRecipe,miniKitchenAction,miniKitchenGuide,advanceMiniKitchen,miniKitchenObjectAction} from '../lib/mini-kitchen-state.ts';
import {KITCHEN_TECHNIQUES,kitchenTechniqueStep,techniqueEvent,kitchenTechniqueAction} from '../lib/mini-kitchen-techniques.ts';
import {kitchenMethodPlan,methodIngredientAmount,methodStepTiming,methodStepInstruction,methodTimerRemaining} from '../lib/mini-kitchen-method-plan.ts';
import {KITCHEN_PROGRESS_KEY,kitchenCheckpoint,parseKitchenCheckpoint,restoreKitchenCheckpoint} from '../lib/mini-kitchen-progress.ts';
import {KITCHEN_RECIPES,kitchenRecipeForServings} from '../lib/mini-kitchen-recipes.ts';
import {kitchenTechniquePose} from '../lib/mini-kitchen-technique-scene.mjs';
import {readFile} from 'node:fs/promises';
const settle=s=>advanceMiniKitchen(s,0,true),act=(s,e)=>settle(miniKitchenAction(s,e));
function before(tech,kind,options){let s=createKitchenTechnique(tech.id,options);for(const step of tech.steps){if(step.kind===kind)return s;s=act(s,options?.mode==='cook'?`method:confirm:${s.technique.step}`:techniqueEvent(step,tech));}throw Error(kind);}

test('all method plans scale food and sauce, split crowded pans, and retain fill-water semantics',()=>{
 for(const tech of KITCHEN_TECHNIQUES)for(let servings=1;servings<=6;servings++)for(const vessel of ['compact','standard'])for(const cut of ['regular','thicker']){
  const plan=kitchenMethodPlan(tech,{servings,vessel,cut});assert.equal(plan.grams,(tech.id==='toast'?100:200)*servings/2);assert.ok(plan.batches>=1&&plan.batches<=6);assert.equal(plan.perBatch*plan.batches,plan.grams);
  for(const row of plan.ingredients){assert.ok(row.amount>0&&Number.isFinite(row.amount));if(!row.refill)assert.ok(Math.abs(row.perBatch*plan.batches-row.amount)<1e-8);assert.doesNotMatch(methodIngredientAmount(row),/NaN|undefined|Infinity/);}
  for(const [i,step]of tech.steps.entries()){assert.doesNotMatch(methodStepInstruction(tech,plan.context,i),/NaN|undefined|Infinity/);const time=methodStepTiming(tech,plan.context,i);if(step.kind==='cook'){assert.ok(time.seconds>0);assert.equal(time.seconds,methodStepTiming(tech,{servings:2,vessel:'standard',cut:'regular'},i).seconds,'Time is a first-check reference, never multiplied by servings or cut thickness');}}
 }
 const fry=KITCHEN_TECHNIQUES.find(t=>t.id==='fry');assert.ok(kitchenMethodPlan(fry,{servings:6,vessel:'compact'}).batches>kitchenMethodPlan(fry,{servings:6,vessel:'standard'}).batches);
 const steam=KITCHEN_TECHNIQUES.find(t=>t.id==='steam');assert.equal(kitchenMethodPlan(steam,{servings:6}).ingredients.find(i=>i.id==='water').amount,400);
 const braise=KITCHEN_TECHNIQUES.find(t=>t.id==='braise');assert.equal(kitchenMethodPlan(braise,{servings:6}).ingredients.find(i=>i.id==='soy').amount,30);
});
test('setup is editable only before use, resets preserve explicit choices, and linked recipes exist',()=>{
 let s=createKitchenTechnique('fry');for(const e of ['method:servings:6','method:vessel:compact','method:cut:thicker','method:mode:solo'])s=miniKitchenAction(s,e);
 assert.deepEqual(s.technique.context,{servings:6,vessel:'compact',cut:'thicker'});assert.equal(s.technique.mode,'solo');s=act(s,'method:tool:pan');const context=s.technique.context;s=miniKitchenAction(s,'method:servings:2');assert.deepEqual(s.technique.context,context);assert.match(s.feedback,/đã được chốt/);
 for(const t of KITCHEN_TECHNIQUES)for(const related of kitchenMethodPlan(t).sample.related||[])assert.ok(KITCHEN_RECIPES.some(r=>r.id===related.id));
 for(const invalid of ['method:servings:0','method:servings:7','method:servings:NaN','method:mode:bad','method:vessel:bad']){const initial=createKitchenTechnique('fry');assert.deepEqual(miniKitchenAction(initial,invalid),initial);}
 const second=createKitchenTechnique('fry',{context:{servings:4},batch:2});assert.equal(miniKitchenAction(second,'method:servings:1').technique.context.servings,4,'Later batches cannot invalidate the original preparation');
});
test('solo practice hides the expected action until requested, explains missing preparation, and uses independent object taps',()=>{
 let s=createKitchenTechnique('fry',{mode:'solo'}),g=miniKitchenGuide(s);assert.equal(g.marker,null);assert.equal(g.next,null);assert.equal(g.question,null);assert.doesNotMatch(g.instruction,/Chảo|dầu/);
 s=act(s,'method:tool:pan');const bad=miniKitchenAction(s,'method:food');assert.equal(bad.technique.step,s.technique.step);assert.match(bad.feedback,/Đáy chảo đang khô/);
 assert.equal(miniKitchenObjectAction(s,'method-food'),'method:food');assert.equal(kitchenTechniquePose(s).action('method-food'),'method:food');assert.equal(miniKitchenObjectAction(s,'method-oil'),'method:oil');
 s=miniKitchenAction(s,'method:hint');assert.ok(miniKitchenGuide(s).next);assert.ok(miniKitchenGuide(s).marker);s=act(s,'method:oil');assert.equal(s.technique.hint,false);assert.equal(miniKitchenGuide(s).marker,null);
});
test('every cook-along step needs its own confirmation, including real switch-off, and stale inputs cannot advance',()=>{
 for(const tech of KITCHEN_TECHNIQUES){let s=createKitchenTechnique(tech.id,{mode:'cook',context:{servings:4}});
  for(const step of tech.steps){const index=s.technique.step,g=miniKitchenGuide(s);assert.equal(g.question,null);assert.equal(g.marker,null);assert.equal(g.next.event,`method:confirm:${index}`);assert.equal(miniKitchenObjectAction(s,'method-food'),'');
   const stale=miniKitchenAction(s,`method:confirm:${index+1}`);assert.equal(stale.technique.step,index);assert.equal(stale.motion,null);
   if(step.kind==='off'){s=miniKitchenAction(s,'off');assert.equal(s.technique.step,index,'A model-only stop is not a real-stove confirmation');assert.equal(s.technique.level,0);assert.match(miniKitchenGuide(s).next.label,/bếp\/lò thật/);}
   else {const direct=miniKitchenAction(s,techniqueEvent(step,tech));assert.equal(direct.technique.step,index);if(!['off'].includes(step.kind))assert.equal(direct.motion,null);}
   s=act(s,`method:confirm:${index}`);
  }
  assert.equal(s.done,true);assert.equal(s.technique.level,0);assert.match(miniKitchenGuide(s).instruction,/đã xác nhận/);
 }
});
test('checking timer follows elapsed wall time, can extend, survives model pause and never advances food state',()=>{
 const tech=KITCHEN_TECHNIQUES.find(t=>t.id==='fry');let s=before(tech,'cook',{mode:'cook'}),index=s.technique.step;
 s=kitchenTechniqueAction(s,'method:timer:start',1000);assert.equal(s.technique.timer.deadline,181000);assert.equal(methodTimerRemaining(s.technique.timer,61000),120);
 s=kitchenTechniqueAction(s,'method:pause',61000);assert.equal(methodTimerRemaining(s.technique.timer,1000000),0);assert.equal(s.technique.step,index);assert.equal(s.done,false);
 s=kitchenTechniqueAction(s,'method:timer:pause',1000000);assert.equal(s.technique.timer.remaining,0);s=kitchenTechniqueAction(s,'method:timer:extend',1000000);assert.equal(s.technique.timer.remaining,60);
 s=kitchenTechniqueAction(s,'method:timer:start',1000000);s=kitchenTechniqueAction(s,'method:timer:pause',1010000);assert.equal(s.technique.timer.remaining,50);assert.equal(s.technique.timer.deadline,null);
 s=kitchenTechniqueAction(s,'method:timer:reset',1010000);assert.equal(s.technique.timer.remaining,180);assert.equal(s.technique.step,index);
});
test('local checkpoints replay every stable step across ten methods and five recipes with all heat stopped',()=>{
 const now=1800000000000;
 for(const tech of KITCHEN_TECHNIQUES)for(const mode of ['guided','solo','cook']){let s=createKitchenTechnique(tech.id,{mode,context:{servings:6,vessel:'compact',cut:'thicker'},batch:2});for(const expected of tech.steps){const p=kitchenCheckpoint(s,now);if(p){const restored=restoreKitchenCheckpoint(p,now+1000);assert.ok(restored,tech.id+':'+mode+':'+s.technique.step);assert.equal(restored.technique.step,s.technique.step);assert.deepEqual(restored.technique.used,s.technique.used);assert.equal(restored.technique.level,0);assert.equal(restored.power,0);assert.equal(restored.technique.paused,true);assert.equal(restored.motion,null);assert.deepEqual(restored.technique.context,s.technique.context);assert.equal(restored.technique.batch,2);}
   s=act(s,mode==='cook'?`method:confirm:${s.technique.step}`:techniqueEvent(expected,tech));
  }const remaining=kitchenCheckpoint(s,now),batches=kitchenMethodPlan(tech,s.technique.context).batches;
  if(batches>2){assert.equal(remaining.batch,3);assert.equal(remaining.step,0);assert.equal(restoreKitchenCheckpoint(remaining,now).technique.level,0);}
  else assert.equal(remaining,null);
  let last=createKitchenTechnique(tech.id,{mode,context:s.technique.context,batch:batches});for(const step of tech.steps)last=act(last,mode==='cook'?`method:confirm:${last.technique.step}`:techniqueEvent(step,tech));assert.equal(kitchenCheckpoint(last,now),null,'Only the last completed batch clears the whole practice');
 }
 for(const recipe of KITCHEN_RECIPES){let s=createKitchenRecipe(recipe.id,false,4);for(const step of recipe.steps){const p=kitchenCheckpoint(s,now);if(p){const restored=restoreKitchenCheckpoint(p,now);assert.ok(restored,recipe.id+':'+s.recipe.step);assert.equal(restored.recipe.step,s.recipe.step);assert.deepEqual(restored.recipe.used,s.recipe.used);assert.equal(restored.recipe.servings,4);assert.equal(restored.power,0);assert.equal(restored.motion,null);}s=act(s,step.event);}const pending=kitchenCheckpoint(s,now);if(kitchenRecipeForServings(recipe.id,4).batches>1){assert.equal(pending.batch,2);assert.equal(pending.step,2);assert.equal(restoreKitchenCheckpoint(pending,now).recipe.batch,2);}else assert.equal(pending,null);}
});
test('malformed, expired or foreign checkpoints are ignored, and restored timers are paused with elapsed time accounted for',async()=>{
 const now=1800000000000,tech=KITCHEN_TECHNIQUES.find(t=>t.id==='steam');let s=before(tech,'cook',{mode:'cook'});s=kitchenTechniqueAction(s,'method:timer:start',now);const p=kitchenCheckpoint(s,now),restored=restoreKitchenCheckpoint(p,now+10000);assert.equal(restored.technique.timer.deadline,null);assert.equal(restored.technique.timer.remaining,410);
 for(const raw of [null,'bad','null','{}',' '.repeat(3100),JSON.stringify({...p,version:2}),JSON.stringify({...p,id:'foreign'}),JSON.stringify({...p,updatedAt:now-31*86400000}),JSON.stringify({...p,step:999}),JSON.stringify({...p,servings:Infinity}),JSON.stringify({...p,batch:100}),JSON.stringify({...p,context:{...p.context,servings:5}})])assert.equal(parseKitchenCheckpoint(raw,now),null);
 const moving=miniKitchenAction(createKitchenTechnique('fry'),'method:tool:pan');assert.equal(kitchenCheckpoint(moving,now),null,'In-flight poses are not written on every animation frame');
 const account=await readFile(new URL('../lib/account-data.mjs',import.meta.url),'utf8');assert.equal(account.includes(KITCHEN_PROGRESS_KEY),false,'Practice never enters account sync');
});
