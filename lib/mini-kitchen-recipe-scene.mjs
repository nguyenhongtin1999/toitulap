import {KITCHEN_POINTS,kitchenTravel} from './mini-kitchen-scene.mjs';
import {kitchenRecipe,kitchenRecipeBatch,kitchenRecipeStep,recipeFoodProgress} from './mini-kitchen-recipes.ts';
import {kitchenShowcasePose} from './mini-kitchen-showcase-scene.mjs';
export const RECIPE_SLOTS=Object.freeze([[9,99,84.5],[9,117,84.5],[29,99,84.5],[29,117,84.5],[48,99,84.5],[48,117,84.5]]);
export const RECIPE_PLATE=Object.freeze([43,74,84.6]);
const clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
const back=t=>t<.27?smooth(t/.27):t<.72?1:1-smooth((t-.72)/.28);
export function kitchenRecipePose(s){
 const recipe=s.recipe?.presentation?.kind==='ingredients'?kitchenRecipe(s):kitchenRecipeBatch(s);if(!recipe)return null;const step=kitchenRecipeStep(s),p=s.motion?.kind==='recipe'?s.motion.progress:0,active=!!s.motion,showcase=kitchenShowcasePose(s,recipe);
 const pot=active&&step?.kind==='place'?kitchenTravel(KITCHEN_POINTS.trivet,KITCHEN_POINTS.hob,p,23):[...(s.pot==='hob'?KITCHEN_POINTS.hob:KITCHEN_POINTS.trivet)];
 const foodZ=recipe.tool==='pot'?8.7:3.1,centre=[pot[0],pot[1],pot[2]+foodZ];
 const ingredients=recipe.ingredients.map((item,i)=>{
  const adding=active&&step?.kind==='add'&&step.item===item.id,part=s.recipe.used.includes(item.id)?1:adding?smooth((p-.32)/.28):0;
  const travel=adding?back(p):0,at=kitchenTravel(RECIPE_SLOTS[i],[pot[0],pot[1]+9,pot[2]+23],travel,8),tilt=travel*1.12;
  const from=[at[0],at[1]-3*Math.sin(tilt),at[2]+3*Math.cos(tilt)];
  const to=adding&&part<1?kitchenTravel(from,centre,smooth((p-.32)/.3),5):centre;
  const shown=showcase?.ingredientPositions[i];return {item,at:shown?.at||at,tilt,rotation:shown?.rotation||0,scale:shown?.scale||1,visible:shown?.visible??true,remaining:1-part,added:part,foodAt:to,stream:adding&&p>.36&&p<.62};
 });
 const serving=active&&step?.kind==='serve',cycles=recipe.id==='omelette'?1:3,cycle=serving?Math.min(cycles-1,Math.floor(p*cycles)):0,t=serving?Math.min(1,p*cycles-cycle):0;
 const pickup=serving?smooth((t-.14)/.14):0,deposit=serving?smooth((t-.65)/.13):0;
 const served=s.recipe.served?1:serving?(cycle+deposit)/cycles:0,carried=serving?(pickup-deposit)/cycles:0,inPot=1-served-carried;
 const plate=showcase?.kind==='review'?[...showcase.centre]:RECIPE_PLATE,servingAt=[...plate];servingAt[2]+=recipe.tool==='pot'?5.7:1.8;
 const above=[servingAt[0],servingAt[1],servingAt[2]+6];
 let ladle=[...KITCHEN_POINTS.ladle],payloadAt=centre;
 if(serving){payloadAt=t<.28?centre:t<.65?kitchenTravel(centre,above,(t-.28)/.37,21):kitchenTravel(above,servingAt,(t-.65)/.13,0);ladle=t<.14?kitchenTravel(KITCHEN_POINTS.ladle,centre,t/.14,15):t<.78?payloadAt:kitchenTravel(servingAt,KITCHEN_POINTS.ladle,(t-.78)/.22,15);}
 if(active&&['stir','flip'].includes(step?.kind)){const a=back(p),flip=step.kind==='flip';ladle=kitchenTravel(KITCHEN_POINTS.ladle,[pot[0]+Math.cos(p*Math.PI*4)*5,pot[1]+Math.sin(p*Math.PI*4)*5,pot[2]+foodZ+(flip?Math.sin(p*Math.PI)*9:1)],a,10);}
 if(active&&step?.kind==='add'&&step.item==='egg'&&recipe.tool==='pot')ladle=kitchenTravel(KITCHEN_POINTS.ladle,[pot[0]+Math.cos(p*Math.PI*4)*4,pot[1]+Math.sin(p*Math.PI*4)*4,pot[2]+foodZ+1],back(p),10);
 return {recipe,step,p,pot,ingredients,centre,foodZ,cooked:recipeFoodProgress(s),plate,servingAt,ladle,payloadAt,inPot,carried,served,showcase,flip:active&&step?.kind==='flip'?smooth(p)*Math.PI:0,flipLift:active&&step?.kind==='flip'?Math.sin(p*Math.PI)*8:0,stir:active&&step?.kind==='stir'?Math.sin(p*Math.PI*6)*.16:0};
}
