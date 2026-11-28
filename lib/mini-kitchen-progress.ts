import {createKitchenRecipe,createKitchenTechnique,miniKitchenAction,advanceMiniKitchen,type KitchenState} from './mini-kitchen-state.ts';
import {KITCHEN_TECHNIQUES,techniqueEvent} from './mini-kitchen-techniques.ts';
import {kitchenRecipeForServings,kitchenRecipeBatchIndex} from './mini-kitchen-recipes.ts';
import {normalizeMethodContext,methodTimerRemaining,kitchenMethodPlan,type MethodContext,type MethodMode,type MethodTimer} from './mini-kitchen-method-plan.ts';

/** Public practice preferences on this device only; excluded from account-data sync. */
export const KITCHEN_PROGRESS_KEY='ttl-mini-kitchen-practice-v1';
const MAX_AGE=30*24*60*60*1000;
export type KitchenCheckpoint={version:1;kind:'method'|'recipe';id:string;step:number;servings:number;context?:MethodContext;mode?:MethodMode;batch?:number;timer?:MethodTimer;updatedAt:number};
export function kitchenCheckpoint(state:KitchenState,now=Date.now()):KitchenCheckpoint|null{
 if(state.motion)return null;
 if(state.technique){const run=state.technique,context=normalizeMethodContext(run.context),batch=run.batch||1;
  if(state.done){const tech=KITCHEN_TECHNIQUES.find(t=>t.id===run.id);if(!tech||batch>=kitchenMethodPlan(tech,context).batches)return null;return {version:1,kind:'method',id:run.id,step:0,servings:context.servings,context,mode:run.mode||'guided',batch:batch+1,updatedAt:now};}
  if(run.step===0&&batch===1)return null;return {version:1,kind:'method',id:run.id,step:run.step,servings:context.servings,context,mode:run.mode||'guided',batch,...(run.timer?{timer:run.timer}:{}),updatedAt:now};}
 if(state.recipe){const run=state.recipe,recipe=kitchenRecipeForServings(run.id,run.servings),batch=kitchenRecipeBatchIndex(state);if(!recipe)return null;
  if(state.done)return batch<recipe.batches?{version:1,kind:'recipe',id:run.id,step:2,servings:recipe.servings,batch:batch+1,updatedAt:now}:null;
  if(!run.presentation&&run.step>0)return {version:1,kind:'recipe',id:run.id,step:run.step,servings:recipe.servings,batch,...(run.timer?{timer:run.timer}:{}),updatedAt:now};
 }
 return null;
}
export function parseKitchenCheckpoint(raw:string|null,now=Date.now()):KitchenCheckpoint|null{
 if(!raw||raw.length>3000)return null;
 try{
  const p=JSON.parse(raw);if(!p||p.version!==1||!Number.isFinite(p.updatedAt)||now-p.updatedAt>MAX_AGE||p.updatedAt>now+60000||!Number.isInteger(p.servings)||p.servings<1||p.servings>6||!Number.isInteger(p.step)||p.step<0)return null;
  if(p.kind==='recipe'){
   const recipe=kitchenRecipeForServings(p.id,p.servings),batch=p.batch??1;if(!recipe||p.step<1||p.step>=recipe.steps.length||!Number.isInteger(batch)||batch<1||batch>recipe.batches||batch>1&&p.step<2)return null;
   const t=p.timer,seconds=recipe.steps[p.step].seconds,timer=t&&seconds&&t.step===p.step&&t.duration===seconds&&Number.isFinite(t.remaining)&&t.remaining>=0&&t.remaining<=14400&&(t.deadline===null||Number.isFinite(t.deadline)&&t.deadline>0&&t.deadline<=now+14400000)?{step:p.step,duration:seconds,remaining:t.remaining,deadline:t.deadline}:undefined;
   return {version:1,kind:'recipe',id:p.id,step:p.step,servings:p.servings,batch,...(timer?{timer}:{}),updatedAt:p.updatedAt};
  }
  const tech=KITCHEN_TECHNIQUES.find(t=>t.id===p.id);if(p.kind!=='method'||!tech||p.step>=tech.steps.length||!['guided','solo','cook'].includes(p.mode)||!p.context||p.context.servings!==p.servings||!['compact','standard'].includes(p.context.vessel)||!['regular','thicker'].includes(p.context.cut))return null;
  const context=normalizeMethodContext(p.context),batch=p.batch??1;if(!Number.isInteger(batch)||batch<1||batch>kitchenMethodPlan(tech,context).batches)return null;
  let timer:MethodTimer|undefined;if(p.timer){const t=p.timer;if(t.step===p.step&&tech.steps[p.step].kind==='cook'&&Number.isFinite(t.duration)&&t.duration>0&&t.duration<=7200&&Number.isFinite(t.remaining)&&t.remaining>=0&&t.remaining<=14400&&(t.deadline===null||Number.isFinite(t.deadline)&&t.deadline>0&&t.deadline<now+14400000))timer={step:p.step,duration:t.duration,remaining:t.remaining,deadline:t.deadline};}
  return {version:1,kind:'method',id:p.id,step:p.step,servings:p.servings,context,mode:p.mode,batch,...(timer?{timer}:{}),updatedAt:p.updatedAt};
 }catch{return null;}
}
/** Rebuild completed operations; never restore live heat, autoplay or spoken audio. */
export function restoreKitchenCheckpoint(checkpoint:KitchenCheckpoint,now=Date.now()):KitchenState|null{
 const p=parseKitchenCheckpoint(JSON.stringify(checkpoint),now);if(!p)return null;
 let s=p.kind==='method'?createKitchenTechnique(p.id,{context:p.context,mode:p.mode,batch:p.batch}):createKitchenRecipe(p.id,false,p.servings);
 if(s.recipe)s={...s,recipe:{...s.recipe,batch:p.batch||1}};
 for(let guard=0;guard<60;guard++){
  const index=s.technique?.step??s.recipe?.step??0;if(index===p.step)break;if(index>p.step||s.done)return null;
  let event:string;if(s.technique){const tech=KITCHEN_TECHNIQUES.find(t=>t.id===p.id)!;event=p.mode==='cook'?`method:confirm:${index}`:techniqueEvent(tech.steps[index],tech);}
  else event=kitchenRecipeForServings(p.id,p.servings)!.steps[index].event;
  s=advanceMiniKitchen(miniKitchenAction(s,event),0,true);
 }
 if((s.technique?.step??s.recipe?.step)!==p.step)return null;
 const timer=p.timer?{...p.timer,remaining:methodTimerRemaining(p.timer,now),deadline:null}:undefined;
 return {...s,power:0,hot:s.hot||!!(s.recipe&&(p.batch||1)>1),motion:null,feedback:'Đã mở lại bước đang dở. Nguồn nhiệt mẫu đang tắt; kiểm tra tình hình ở bếp thật trước khi tiếp tục.',...(s.technique?{technique:{...s.technique,level:0,heatTrial:undefined,paused:true,timer}}:s.recipe?{recipe:{...s.recipe,timer}}:{})};
}
export function kitchenCheckpointTitle(p:KitchenCheckpoint){return p.kind==='method'?KITCHEN_TECHNIQUES.find(t=>t.id===p.id)?.name||'Bài cách nấu':kitchenRecipeForServings(p.id,p.servings)?.title||'Món đang tập';}
export function kitchenCheckpointPosition(p:KitchenCheckpoint){const count=p.kind==='method'?kitchenMethodPlan(KITCHEN_TECHNIQUES.find(t=>t.id===p.id)!,p.context).batches:kitchenRecipeForServings(p.id,p.servings)?.batches||1;return `${count>1?`Mẻ ${p.batch||1}/${count} · `:''}bước ${p.kind==='recipe'?p.step:p.step+1}`;}
