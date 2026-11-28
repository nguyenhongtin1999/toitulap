import {identifyIngredient} from './kitchen-domain.mjs';
import {foldText} from './everyday-math.mjs';

export const defaultMealOS=()=>({favorites:[],water:[],checks:[],preferences:{budget:40000,minutes:30,vegetarian:false,servings:1,waterGoal:0},timer:{seconds:300,end:0,running:false}});
export const mealOS=pantry=>({...defaultMealOS(),...pantry.os,preferences:{...defaultMealOS().preferences,...pantry.os?.preferences},timer:{...defaultMealOS().timer,...pantry.os?.timer}});
export function ingredientMatches(title,name){
 const a=foldText(title),b=foldText(name);
 const first=identifyIngredient(title),second=identifyIngredient(name);return first&&second?first===second:a===b;
}
export function recipeInventory(recipe,pantry,today){
 const active=pantry.items.filter(i=>!i.used);const matches=(item,name)=>{const id=identifyIngredient(name),itemId=item.food?.ingredientId??identifyIngredient(item.title);return id&&itemId?id===itemId:ingredientMatches(item.title,name);};
 return {missing:recipe.ingredients.filter(i=>!active.some(a=>matches(a,i.name))).map(i=>i.name),check:recipe.ingredients.filter(i=>active.some(a=>matches(a,i.name)&&a.expiry&&a.expiry<=today)).map(i=>i.name)};
}
export function filterRecipes(recipes,pantry,{query='',filter='all',today='' }={}){
 const os=mealOS(pantry),avoid=pantry.avoid.split(/[,;\n]/).map(s=>foldText(s.trim())).filter(Boolean),q=foldText(query.trim());
 const rows=recipes.filter(r=>!q||foldText(r.title+' '+r.subtitle+' '+r.ingredients.map(i=>i.name+' '+i.quantity).join(' ')).includes(q))
 .filter(r=>!avoid.some(a=>foldText(r.title+' '+r.ingredients.map(i=>i.name+' '+i.quantity).join(' ')).includes(a)))
 .filter(r=>(!os.preferences.vegetarian||r.vegetarian)&&r.minutes<=os.preferences.minutes&&r.cost<=os.preferences.budget);
 const yesterday=today?new Date(new Date(today+'T12:00:00Z').getTime()-86400000).toISOString().slice(0,10):'';
 const recent=new Set(pantry.meals.filter(m=>m.day===yesterday&&m.status==='eaten').map(m=>m.recipeId||foldText(m.title)));
 const wasEaten=r=>recent.has(r.id)||recent.has(foldText(r.title));
 const active=pantry.items.some(i=>!i.used);
 const fromPantry=r=>{const missing=recipeInventory(r,pantry,today).missing.length;return {have:r.ingredients.length-missing,missing};};
 return rows.filter(r=>filter==='all'||filter==='fast'&&r.minutes<=15||filter==='vegetarian'&&r.vegetarian||filter==='saved'&&os.favorites.includes(r.id)||filter==='pantry'&&recipeInventory(r,pantry,today).missing.length<r.ingredients.length)
 .sort((a,b)=>(pantry.repeat?0:Number(wasEaten(a))-Number(wasEaten(b)))||(active?fromPantry(b).have-fromPantry(a).have||fromPantry(a).missing-fromPantry(b).missing:0));
}
export const waterTotal=(os,day)=>os.water.filter(w=>w.day===day).reduce((n,w)=>n+w.ml,0);
export const timerRemaining=(timer,now)=>timer.running?Math.min(timer.seconds,Math.max(0,Math.ceil((timer.end-now)/1000))):timer.seconds;
export function mealSummary(pantry,recipes,day){
 const eaten=pantry.meals.filter(m=>m.day===day&&m.status==='eaten'),planned=pantry.meals.filter(m=>m.day===day&&m.status==='planned');
 const groups=Object.fromEntries(['rau','dam','tinhbot','trai'].map(g=>[g,0]));let known=0;
 for(const m of eaten){const r=recipes.find(r=>r.id===m.recipeId);if(!r)continue;known++;for(const g of r.groups)groups[g]++;}
 return {eaten:eaten.length,planned:planned.length,known,unknown:eaten.length-known,groups};
}
export function validMealOS(os){
 if(!os||typeof os!=='object'||Array.isArray(os))return false;
 const list=(a,n,t)=>Array.isArray(a)&&a.length<=n&&a.every(t),num=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b,date=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
 const rowIds=rows=>new Set(rows.map(r=>r.id)).size===rows.length;
 try{return list(os.favorites,100,s=>typeof s==='string'&&s.length<=80)&&new Set(os.favorites).size===os.favorites.length
 &&list(os.water,1200,w=>w&&typeof w.id==='string'&&w.id.length>0&&w.id.length<=120&&date(w.day)&&num(w.ml,1,2000))&&rowIds(os.water)
 &&list(os.checks,1500,s=>typeof s==='string'&&s.length<=80)&&new Set(os.checks).size===os.checks.length
 &&os.preferences&&num(os.preferences.budget,0,1000000)&&num(os.preferences.minutes,5,120)&&typeof os.preferences.vegetarian==='boolean'&&num(os.preferences.servings,1,8)&&num(os.preferences.waterGoal,0,5000)
 &&os.timer&&num(os.timer.seconds,0,7200)&&typeof os.timer.running==='boolean'&&Number.isFinite(os.timer.end)&&os.timer.end>=0;
 }catch{return false;}
}
