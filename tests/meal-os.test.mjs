import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultMealOS,mealOS,filterRecipes,recipeInventory,waterTotal,timerRemaining,mealSummary,validMealOS} from '../lib/meal-os.mjs';
import {emptyPantry} from '../lib/everyday.ts';
import {RECIPES} from '../content/meal-catalog.ts';
import {MEAL_GUIDES,MEAL_COLLECTIONS,MEAL_COVERS} from '../content/meal-guides.ts';
import {readFileSync,existsSync} from 'node:fs';
import {validEverydayRecord} from '../lib/everyday-records.mjs';
const day='2026-10-01',key='ttl-life-pantry-v1';
test('old pantry records and new meal state remain valid and safe to roundtrip',()=>{
 const p=emptyPantry();assert.ok(validEverydayRecord(key,p));
 const next={...p,os:{...defaultMealOS(),water:[{id:'w',day,ml:250}],favorites:['bun-trung']},meals:[{id:'m',day,title:'Bún',status:'planned',ingredients:'bún',note:'',recipeId:'bun-trung',slot:'trua'}]};
 assert.ok(validEverydayRecord(key,JSON.parse(JSON.stringify(next))));
 for(const bad of [{...next,os:{...next.os,water:[{id:'w',day:'2026-02-30',ml:250}]}},{...next,os:{...next.os,preferences:{...next.os.preferences,waterGoal:-1}}},{...next,meals:[{...next.meals[0],slot:'unknown'}]}])assert.equal(validEverydayRecord(key,bad),false);
 assert.ok(validMealOS(defaultMealOS()));assert.equal(mealOS(p).preferences.waterGoal,0);
});
test('filters support unaccented search, budget, time, pantry, favorites and avoid list',()=>{
 const p=emptyPantry();assert.equal(filterRecipes(RECIPES,p,{today:day}).length,RECIPES.length);
 assert.ok(filterRecipes(RECIPES,p,{query:'com trung',today:day}).some(r=>r.id==='com-trung'));
 const q={...p,avoid:'trứng',os:{...defaultMealOS(),preferences:{...defaultMealOS().preferences,budget:20000,minutes:15}}};
 const rows=filterRecipes(RECIPES,q,{today:day});assert.ok(rows.length);assert.ok(rows.every(r=>r.cost<=20000&&r.minutes<=15&&!r.ingredients.some(i=>i.name==='trứng')));
 assert.equal(filterRecipes(RECIPES,p,{filter:'pantry',today:day}).length,0);
 assert.deepEqual(filterRecipes(RECIPES,{...p,os:{...defaultMealOS(),favorites:['bun-trung']}},{filter:'saved',today:day}).map(r=>r.id),['bun-trung']);
});
test('pantry matching keeps check dates separate and does not match bread as noodles',()=>{
 const p={...emptyPantry(),items:[{id:'i',title:'Bánh mì',quantity:'1',place:'',expiry:day,used:false}]};
 const r=RECIPES.find(r=>r.id==='micai');assert.ok(recipeInventory(r,p,day).missing.includes('mì'));
 const bread=RECIPES.find(r=>r.id==='banhmi');assert.ok(recipeInventory(bread,p,day).check.includes('bánh mì'));
 p.items[0].used=true;assert.ok(recipeInventory(bread,p,day).missing.includes('bánh mì'));
});
test('food group summary counts only confirmed meals and keeps custom meals unknown',()=>{
 const p={...emptyPantry(),meals:[{title:'A',day,status:'planned',recipeId:'bun-trung'},{title:'B',day,status:'eaten',recipeId:'com-trung'},{title:'C',day,status:'eaten'}]};
 const s=mealSummary(p,RECIPES,day);assert.equal(s.eaten,2);assert.equal(s.known,1);assert.equal(s.unknown,1);assert.equal(s.groups.rau,1);assert.equal(s.planned,1);
});
test('water log stays day scoped; timer uses absolute time across reloads',()=>{
 const os={...defaultMealOS(),water:[{id:'a',day,ml:250},{id:'b',day:'2026-09-30',ml:500}]};
 assert.equal(waterTotal(os,day),250);
 assert.equal(timerRemaining({running:true,end:20000,seconds:30},12000),8);
 assert.equal(timerRemaining({running:true,end:20000,seconds:30},23000),0);
 assert.equal(timerRemaining({running:false,end:0,seconds:13},23000),13);
 assert.equal(timerRemaining({running:true,end:20000,seconds:10},9000),10);
});
test('recommendations prefer ingredients actually in the pantry over a shorter unrelated recipe',()=>{
 const p={...emptyPantry(),items:[{id:'egg',title:'trứng',quantity:'2',place:'',expiry:'',used:false}]};
 const rows=filterRecipes(RECIPES,p,{today:day});assert.equal(rows[0].id,'khoai');assert.ok(rows.findIndex(r=>r.id==='com-trung')<rows.findIndex(r=>r.id==='canh'));
});
test('variety preference de-prioritizes yesterday eaten meals without removing them',()=>{
 const p={...emptyPantry(),meals:[{title:'Bún trứng & rau',day:'2026-09-30',status:'eaten',recipeId:'bun-trung'}]};
 const rows=filterRecipes(RECIPES,p,{today:day});assert.notEqual(rows[0].id,'bun-trung');assert.ok(rows.some(r=>r.id==='bun-trung'));
 p.repeat=true;assert.equal(filterRecipes(RECIPES,p,{today:day})[0].id,'bun-trung');
});
test('seven meal apps have real local covers, useful guides and valid recipe collections without a timer UI',()=>{
 assert.equal(RECIPES.length,29);assert.equal(new Set(RECIPES.map(r=>r.id)).size,29);
 const apps=['recipes','plan','pantry','nutrition','water','shopping','saved'];
 assert.deepEqual(Object.keys(MEAL_COVERS),apps);
 for(const app of apps){
   const rows=MEAL_GUIDES.filter(g=>g.app===app);assert.equal(rows.length,3);
   assert.ok(rows.every(g=>g.sections.length>=3&&g.checklist.length>=3));
   assert.ok(existsSync(new URL('../public'+MEAL_COVERS[app].image,import.meta.url)));
 }
 assert.equal(new Set(MEAL_GUIDES.map(g=>g.id)).size,21);
 for(const c of MEAL_COLLECTIONS)assert.ok(c.recipes.every(id=>RECIPES.some(r=>r.id===id)));
 const component=readFileSync(new URL('../components/pantry-workspace.tsx',import.meta.url),'utf8');
 assert.doesNotMatch(component,/startTimer|open\('timer'\)|label:'Hẹn giờ'/);
 assert.doesNotMatch(readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8'),/meal-live|mealTimer/);
});

test('meal navigation shares the shell header and the application theme in both modes',()=>{
 const component=readFileSync(new URL('../components/pantry-workspace.tsx',import.meta.url),'utf8');
 const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8');
 const css=readFileSync(new URL('../app/meal-os.css',import.meta.url),'utf8');
 assert.doesNotMatch(component,/className="meal-head"|className="meal-back"|className="meal-title-dot"/);
 assert.match(component,/className="meal-navigation"/);
 assert.doesNotMatch(component,/className="meal-tools"/);
 assert.match(component,/useAppTool\('meal'/);
 assert.match(component,/onViewChange\(next\)/);
 assert.match(page,/<MiniAppHeader app=.*onClose=\{goHome\}.*onClick=\{handleAppBack\}/);
 assert.match(page,/meal: 'Về bếp của Ăn uống'/);
 assert.match(page,/view=\{mealView\} onViewChange=\{setMealView\}/);
 for(const token of ['--m-ink:var(--ink)','--m-muted:var(--ink-secondary)','--m-card:var(--glass-high)','--m-border:var(--glass-stroke)'])assert.ok(css.includes(token));
 assert.doesNotMatch(css,/\.app-meal\{background:[^}]*!important/);
});
