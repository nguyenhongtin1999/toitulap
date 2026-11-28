import assert from 'node:assert/strict';
import test from 'node:test';
import {RECIPES} from '../content/meal-catalog.ts';
import {filterRecipes} from '../lib/meal-os.mjs';
import {nextWidgetRecipe,prioritizeWidgetFuel,widgetMealPeriod,widgetMealRecipes} from '../lib/home-widgets.mjs';

test('meal titles and pools switch at Vietnam meal boundaries, including after midnight',()=>{
 const times=[['00:00','dinner','Ăn gì tối nay?'],['04:59','dinner','Ăn gì tối nay?'],['05:00','breakfast','Ăn gì sáng nay?'],['10:59','breakfast','Ăn gì sáng nay?'],['11:00','lunch','Ăn gì trưa nay?'],['13:59','lunch','Ăn gì trưa nay?'],['14:00','afternoon','Ăn gì chiều nay?'],['16:59','afternoon','Ăn gì chiều nay?'],['17:00','dinner','Ăn gì tối nay?'],['23:59','dinner','Ăn gì tối nay?']];
 for(const [time,id,title] of times){const period=widgetMealPeriod(new Date('2026-10-03T'+time+':00+07:00'));assert.equal(period.id,id,time);assert.equal(period.title,title,time);}
 assert.equal(widgetMealPeriod(new Date('2026-10-02T22:00:00Z')).id,'breakfast');
});

test('each period has real catalog choices and changing a dish stays in that period without repeating',()=>{
 for(const period of ['breakfast','lunch','afternoon','dinner']){
  const rows=widgetMealRecipes(RECIPES,period);
  assert.ok(rows.length>1);
  assert.ok(rows.every(r=>r.mealTimes.includes(period)));
  const next=nextWidgetRecipe(rows,rows[0].id,()=>0);
  assert.notEqual(next.id,rows[0].id);assert.ok(next.mealTimes.includes(period));
 }
 assert.ok(widgetMealRecipes(RECIPES,'breakfast').some(r=>r.id==='yenmach'));
 assert.ok(!widgetMealRecipes(RECIPES,'dinner').some(r=>r.id==='yenmach'));
 assert.ok(widgetMealRecipes(RECIPES,'afternoon').some(r=>r.id==='suachua'));
 assert.ok(!widgetMealRecipes(RECIPES,'lunch').some(r=>r.id==='suachua'));
});

test('time-aware suggestions preserve preferences and keep an empty pool instead of bypassing filters',()=>{
 const pantry={avoid:'trứng',items:[],meals:[],os:{preferences:{vegetarian:true,minutes:20,budget:25000}}};
 const filtered=filterRecipes(RECIPES,pantry);
 for(const period of ['breakfast','lunch','afternoon','dinner']){
  const rows=widgetMealRecipes(filtered,period);
  assert.ok(rows.every(r=>r.vegetarian&&r.minutes<=20&&r.cost<=25000&&!r.ingredients.some(i=>i.name==='trứng')));
 }
 const empty=widgetMealRecipes(filterRecipes(RECIPES,{...pantry,os:{preferences:{...pantry.os.preferences,budget:0}}}),'dinner');
 assert.equal(nextWidgetRecipe(empty,null),null);
 assert.deepEqual(widgetMealRecipes([{id:'untagged'}],'dinner'),[]);
});

test('fuel widget prioritizes E10 by ID regardless of source ordering without mutating source data',()=>{
 const source=[{id:'e5',price:26569},{id:'diesel',price:29717},{id:'e10',price:27189}];
 const ranked=prioritizeWidgetFuel(source);
 assert.deepEqual(ranked.map(p=>p.id),['e10','e5','diesel']);
 assert.equal(ranked[0].price,27189);
 assert.deepEqual(source.map(p=>p.id),['e5','diesel','e10']);
 assert.deepEqual(prioritizeWidgetFuel([]),[]);
});
