import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { emptyPantry } from '../lib/everyday.ts';
import { validEverydayRecord } from '../lib/everyday-records.mjs';
import { mealPlanChange, mealPrep, ingredientNames } from '../lib/home-more.ts';
import { eatenFromWeek, isWeekMeal, mergeMeals, prepEntries, slotTitles, weekMealDay, weekSlots, weekText } from '../lib/meal-merge.ts';
import { chalkMenu } from '../lib/quick-wall.ts';
import { buildAssistantContext } from '../lib/assistant-context.mjs';
import { resolveAssistantLaunch } from '../lib/assistant-navigation.mjs';

// Bữa ghi ở trang Bữa và món xếp ở Thực đơn tuần: xếp ở nơi này thì nơi kia cũng thấy, không lặp, không chép dữ liệu.
const T = '2026-12-23', MON = '2026-12-21', src = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const plan = (day, slot, title, ref = null, note = '') => { const c = mealPlanChange(day, slot, { ref, title, note }); return { id: c.id, kind: c.kind, day: c.day, data: c.data }; };
const meal = (id, title, patch = {}) => ({ id, title, day: T, status: 'planned', ingredients: '', note: '', slot: 'trua', ...patch });
const recipes = [{ id: 'ga', title: 'Cơm gà', minutes: 25, ingredients: [{ name: 'Gà', quantity: '200g' }] }];

test('món ở Thực đơn tuần thành bữa dự kiến của trang Bữa; trùng ngày, bữa và tên thì chỉ hiện một lần', () => {
  const items = [plan(T, 'toi', 'Cơm gà', 'r:ga', 'nấu sẵn'), plan(T, 'trua', 'Phở bò'), { id: 'd1', kind: 'dish', day: null, data: {} }];
  const own = [meal('a', 'phở  Bò', { status: 'eaten' }), meal('b', 'Chè', { slot: 'phu' })];
  const all = mergeMeals(own, items);
  assert.deepEqual(all.map(m => [m.title, m.status]), [['phở  Bò', 'eaten'], ['Chè', 'planned'], ['Cơm gà', 'planned']]);
  assert.deepEqual(all[2], { id: 'mp-20261223-toi', title: 'Cơm gà', day: T, slot: 'toi', status: 'planned', ingredients: '', note: 'nấu sẵn', recipeId: 'ga' });
  assert.ok(isWeekMeal(all[2].id)); assert.equal(isWeekMeal('a'), false); assert.equal(weekMealDay(all[2].id), T);
  assert.equal(mergeMeals(own, []), own, 'chưa xếp món nào thì giữ nguyên danh sách'); assert.equal(mergeMeals(own, undefined), own);
});

test('xác nhận đã ăn một món của Thực đơn tuần: thành bữa thật, món trong Thực đơn tuần không hiện lặp', () => {
  const items = [plan(T, 'toi', 'Cơm gà', 'r:ga')], [week] = mergeMeals([], items);
  const eaten = eatenFromWeek(week, 'moi', 'Gà · 200g');
  assert.deepEqual([eaten.id, eaten.status, eaten.recipeId, eaten.ingredients], ['moi', 'eaten', 'ga', 'Gà · 200g']);
  assert.deepEqual(mergeMeals([eaten], items), [eaten]);
  assert.ok(validEverydayRecord('ttl-life-pantry-v1', { ...emptyPantry(), meals: [eaten] }));
});

test('Thực đơn tuần thấy bữa ghi ở trang Bữa: hiện trong ô, đếm, chép, gom nguyên liệu; bữa đã ăn không cần nấu nữa', () => {
  const items = [plan(T, 'toi', 'Cơm gà', 'r:ga')];
  const own = [meal('a', 'Canh chua', { ingredients: 'Cà chua · 2 quả\nMe' }), meal('b', 'Cơm gà', { slot: 'toi' }), meal('c', 'Bánh mì', { slot: 'sang', status: 'eaten', ingredients: 'Bánh mì' }), meal('cu', 'Bữa cũ', { day: '2026-12-01' })];
  const week = weekSlots(items, own, MON), day = week.days[2];
  assert.equal(day.day, T); assert.equal(week.planned, 3);
  assert.deepEqual(['sang', 'trua', 'toi', 'phu'].map(s => slotTitles(day.slots[s]).join()), ['Bánh mì', 'Canh chua', 'Cơm gà', '']);
  assert.deepEqual(prepEntries(day).map(e => e.title), ['Canh chua', 'Cơm gà']);
  assert.deepEqual(ingredientNames(prepEntries(day), recipes, []), ['Cà chua', 'Gà', 'Me']);
  assert.deepEqual(mealPrep(prepEntries(day), recipes, []).freeform, []);
  assert.equal(weekText(week.days), 'Thứ tư 23/12: Sáng: Bánh mì · Trưa: Canh chua · Tối: Cơm gà');
});

test('Xem nhanh, bảng phấn và Cò Vàng cũng thấy món đã xếp', () => {
  const kitchen = [plan(T, 'trua', 'Canh chua')];
  assert.equal(chalkMenu({ items: [], meals: mergeMeals([], kitchen) }, T).meal, 'Bữa trưa: Canh chua');
  const context = buildAssistantContext({ at: Date.parse(T + 'T09:00:00+07:00'), ready: true, values: { pantry: emptyPantry() }, kitchen, tasks: [] });
  assert.equal(context.counts.plannedMeals, 1);
  const fact = context.facts.find(f => f.id === 'meal:mp-20261223-trua');
  assert.match(fact.text, /Canh chua/);
  assert.deepEqual(resolveAssistantLaunch(fact.action, { values: { pantry: emptyPantry() } }).launch.meal, { kind: 'meal', id: 'mp-20261223-trua' });
  assert.match(src('lib/quick-summary.ts'), /const meals=mergeMeals\(/);
  assert.match(src('components/today-view.tsx'), /chalkMenu\(\{\.\.\.life\.values\.pantry,meals:mergeMeals\(/);
});

test('hai trang mở qua lại đúng ngày, và không nơi nào ghi chép dữ liệu sang nơi kia', () => {
  const page = src('components/pantry-workspace.tsx'), week = src('components/home-more.tsx');
  assert.match(page, /const chosen=meals\.filter\(m=>m\.day===day\)/);
  assert.match(page, /summary=mealSummary\(\{\.\.\.p,meals\},RECIPES,today\)/);
  assert.match(page, /onOpen=\{\(\)=>isWeekMeal\(m\.id\)\?openWeek\(m\.day\):setMeal\(\{\.\.\.m\}\)\}/);
  assert.match(page, /onOpenDay=\{d=>\{setKitchenBook\(null\);setDay\(d\);open\('plan'\);\}\}/);
  assert.match(page, /else if\(weekMealDay\(initialRecord\.id\)\)setDay\(weekMealDay\(initialRecord\.id\)!\);/);
  assert.doesNotMatch(page, /mealPlanChange|kitchen\.apply/);
  assert.match(week, /onClick=\{\(\) => elsewhere \? onOpenDay\(d\.day\) : setPick\(/);
  assert.doesNotMatch(week, /life\.set\(/);
});
