import test from 'node:test';
import assert from 'node:assert/strict';
import {access} from 'node:fs/promises';
import {todayChoiceDeck} from '../lib/today-choices.ts';
import {todayRhythmFeatures} from '../lib/today-rhythm.ts';
import {RHYTHM_FEATURES,rhythmGuide} from '../content/today-rhythm.ts';
import {BUYING_DISHES} from '../content/today-buying.ts';
import {RECIPES} from '../content/meal-catalog.ts';
import {reliefDestination} from '../lib/day-relief-destinations.ts';
import {emptyDiary,emptyFinance,emptyShopping,emptyPantry} from '../lib/everyday.ts';
import {emptyHome,emptyPacking,emptyWriting} from '../lib/life-tools.ts';
import {emptyDayRhythm,rhythmContext,recordRhythmAnswer} from '../lib/day-rhythm.mjs';

const day='2026-10-06',at=(clock)=>Date.parse(day+'T'+clock+':00+07:00');
const empty=()=>({diary:emptyDiary(),finance:emptyFinance(),shopping:emptyShopping(),pantry:emptyPantry(),home:emptyHome(),packing:emptyPacking(),writing:emptyWriting(),papers:{version:1,updatedAt:0,items:[],dossiers:{}}});
const freeze=value=>{if(value&&typeof value==='object'){Object.freeze(value);Object.values(value).forEach(freeze);}return value;};
const deck=(clock='06:30',values=empty(),rhythm=emptyDayRhythm(),conflicts={},history=true,preview=null)=>{
 const context=rhythmContext(at(clock),conflicts.diary?emptyDayRhythm():history?rhythm:{...rhythm,answers:[]},preview);
 return todayChoiceDeck(todayRhythmFeatures([],values,null,at(clock),context,rhythm,conflicts,history,!!preview),values,context,rhythm,conflicts,history,!!preview);
};

test('all ten day contexts expose bounded concrete choices with valid destinations and local images',async()=>{
 for(const phase of Object.keys(RHYTHM_FEATURES)){
  const rhythm=emptyDayRhythm(),context={...rhythmContext(at('06:30'),rhythm),phase};
  const choices=todayChoiceDeck(RHYTHM_FEATURES[phase],empty(),context,rhythm);
  assert.ok(choices.length>2);assert.ok(choices[0].choices?.length);
  for(const row of choices){
   await access(new URL('../public'+row.photo,import.meta.url));
   if(!row.choices)continue;
   assert.ok(row.choices.length>=1&&row.choices.length<=3);
   assert.equal(new Set(row.choices.map(choice=>choice.id)).size,row.choices.length);
   assert.equal(row.choices.filter(choice=>choice.recommended).length,1);
   for(const choice of row.choices){
    assert.ok(choice.title&&choice.detail);
    if(choice.action.kind==='recipe'){const recipe=RECIPES.find(value=>value.id===choice.action.recipeId);assert.ok(recipe);assert.equal(choice.title,recipe.title);assert.ok(choice.detail.includes(recipe.minutes+' phút'));assert.ok(choice.detail.includes(new Intl.NumberFormat('vi-VN').format(recipe.cost)));}
    else if(choice.action.kind==='rhythm-guide')assert.ok(rhythmGuide(choice.action.id));
    else if(choice.action.kind==='rhythm-music')assert.equal(choice.action.id,'rhythm:music');
    else assert.ok(reliefDestination(choice.action.id));
   }
  }
 }
});
test('breakfast, lunch, dinner and snack choices open a real recipe with the matching draft meal slot',()=>{
 for(const [clock,slot] of [['06:30','sang'],['12:00','trua'],['17:30','toi'],['15:30','phu']]){
  const row=deck(clock).find(row=>row.choices?.some(choice=>choice.action.kind==='recipe'));
  assert.ok(row);
  for(const choice of row.choices.filter(choice=>choice.action.kind==='recipe'))assert.equal(choice.action.mealSlot,slot);
 }
});
test('food choices respect recorded avoid names, time, budget and vegetarian preference',()=>{
 const values=empty();values.pantry.avoid='trứng, cá';values.pantry.os={preferences:{budget:25000,minutes:20,vegetarian:true}};
 for(const clock of ['06:30','12:00','15:30','17:30'])for(const row of deck(clock,values))for(const choice of row.choices||[]){
  if(choice.action.kind!=='recipe')continue;
  const recipe=RECIPES.find(row=>row.id===choice.action.recipeId);
  assert.ok(recipe.vegetarian);assert.ok(recipe.cost<=25000);assert.ok(recipe.minutes<=20);
  assert.ok(!recipe.ingredients.some(ingredient=>/trứng|cá/.test(ingredient.name)));
 }
});
test('a zero cooking budget never fabricates a free recipe or claims a bought dish fits that budget',()=>{
 const values=empty();values.pantry.os={preferences:{budget:0,minutes:5,vegetarian:true}};
 const rows=deck('06:30',values),first=rows[0];assert.equal(first.choices.length,1);assert.equal(first.choices[0].action.kind,'rhythm-guide');assert.equal(first.choices[0].recommended,true);
 assert.ok(!rows.some(row=>row.choices?.some(choice=>choice.action.kind==='recipe')));
 assert.doesNotMatch(first.choices[0].detail,/0đ|miễn phí|trong ngân sách/);
});
test('night shift suggestions that say no cooking never require a stove, pot or microwave',()=>{
 const rhythm=recordRhythmAnswer(emptyDayRhythm(),'night-intent','shift',at('03:00'));
 const first=deck('03:10',empty(),rhythm)[0];assert.equal(first.action.id,'rhythm:noheat');
 const recipes=first.choices.filter(choice=>choice.action.kind==='recipe');assert.ok(recipes.length>0);
 for(const choice of recipes){const recipe=RECIPES.find(row=>row.id===choice.action.recipeId);assert.ok(!/bếp|nồi|vi sóng/.test(recipe.equipment));assert.match(choice.detail,/Không cần nấu/);}
});
test('only an observed meal moves meal ideas down; future intent and planned meals keep food useful',()=>{
 const rhythm=emptyDayRhythm(),values=empty(),before=deck('06:30',values,rhythm)[0].action.id;
 const later=recordRhythmAnswer(rhythm,'breakfast','later',at('06:25'));
 assert.equal(deck('06:30',values,later)[0].action.id,before);
 values.pantry.meals=[{id:'meal',title:'Bữa sáng riêng',day,slot:'sang',status:'planned',ingredients:'',note:''}];
 assert.equal(deck('06:30',values,rhythm)[0].action.recordId,'meal');
 const eaten=recordRhythmAnswer(rhythm,'breakfast','eaten',at('06:25'));
 assert.notEqual(deck('06:30',values,eaten)[0].action.id,before);
 assert.equal(values.pantry.meals[0].status,'planned');
 values.pantry.meals[0].status='eaten';assert.equal(deck('06:30',values,rhythm)[0].action.id,'rhythm:pack');
});
test('conflicting meal and journal records are not used as evidence of eating',()=>{
 const rhythm=recordRhythmAnswer(emptyDayRhythm(),'breakfast','eaten',at('06:20'));
 const values=empty();values.pantry.meals=[{id:'m',title:'Không lấy từ bản cần đối chiếu',day,slot:'sang',status:'eaten',ingredients:'',note:''}];
 assert.equal(deck('06:30',values,rhythm,{diary:{},pantry:{}})[0].action.id,'rhythm:breakfast');
});
test('history disabled and time previews ignore private meals, surveys and shopping counts',()=>{
 const values=empty();values.pantry.meals=[{id:'private',title:'Món riêng không được đưa lên',day,slot:'sang',status:'eaten',ingredients:'',note:''}];
 values.shopping.items=[{id:'private',title:'Món mua riêng',bought:false,need:'now',deletedAt:0}];
 const rhythm=recordRhythmAnswer(emptyDayRhythm(),'breakfast','eaten',at('06:20'));
 assert.equal(deck('06:30',values,rhythm,{},false)[0].action.id,'rhythm:breakfast');
 assert.equal(deck('06:30',values,rhythm,{},true,'morning')[0].action.id,'rhythm:breakfast');
 assert.doesNotMatch(JSON.stringify(deck('17:30',values,rhythm,{},false)),/Món riêng|Món mua riêng|1 món bạn/);
});
test('a day-off confirmation de-emphasizes commuting without removing its access',()=>{
 const rhythm=recordRhythmAnswer(recordRhythmAnswer(emptyDayRhythm(),'breakfast','eaten',at('06:20')),'workday','dayoff',at('06:25'));
 const rows=deck('06:30',empty(),rhythm);
 assert.notEqual(rows[0].action.id,'rhythm:pack');assert.ok(rows.some(row=>row.action.id==='rhythm:pack'));
});
test('real shopping counts are shown only for active unbought entries',()=>{
 const values=empty();values.shopping.items=[{id:'active',title:'Dầu ăn',need:'now',bought:false},{id:'bought',title:'Trứng',bought:true,need:'soon'},{id:'deleted',title:'Muối',bought:false,deletedAt:1,need:'later'}];
 const row=deck('17:30',values).find(row=>row.action.id==='rhythm:shopping');
 assert.match(row.choices[0].detail,/1 món/);
 assert.ok(!deck('17:30',values,emptyDayRhythm(),{shopping:{}}).some(row=>row.action.id==='rhythm:shopping'));
});
test('empty storage does not promote blank shopping or pantry screens as suggestions',()=>{
 assert.ok(deck('17:30').every(row=>!['rhythm:shopping','relief:story:food'].includes(row.action.id)));
});
test('pantry matches open the exact recipe shown, with recorded counts rather than an inferred safety claim',()=>{
 const values=empty();values.pantry.items=[{id:'egg',title:'trứng',quantity:'2',place:'Tủ lạnh',expiry:'',used:false},{id:'tomato',title:'cà chua',quantity:'1',place:'',expiry:'',used:false}];
 const row=deck('12:00',values).find(row=>row.key.startsWith('pantry:'));
 assert.ok(row);assert.equal(row.choices[0].action.recipeId,row.key.slice('pantry:'.length));assert.equal(row.title,RECIPES.find(recipe=>recipe.id===row.choices[0].action.recipeId).title);
 assert.match(row.value,/khớp tên đã ghi/);assert.doesNotMatch(row.value,/đủ chất|an toàn|còn tươi/);
});
test('a recorded meal from yesterday retains the existing preference to favor a different recipe',()=>{
 const values=empty(),firstRecipe=rows=>rows.flatMap(row=>row.choices||[]).find(choice=>choice.action.kind==='recipe'),before=firstRecipe(deck('06:30',values)).action.recipeId;
 values.pantry.repeat=false;values.pantry.meals=[{id:'yesterday',title:RECIPES.find(recipe=>recipe.id===before).title,day:'2026-10-05',status:'eaten',ingredients:'',note:'',recipeId:before,slot:'sang'}];
 assert.notEqual(firstRecipe(deck('06:30',values)).action.recipeId,before);
});
test('clock and daily variety are read-only even when all sources are frozen',()=>{
 const values=freeze(empty()),rhythm=freeze(emptyDayRhythm()),before=JSON.stringify({values,rhythm});
 const initial=deck('06:30',values,rhythm),later=deck('06:31',values,rhythm);
 assert.deepEqual(initial,later);
 for(const clock of ['03:00','05:30','06:30','12:00','15:30','17:30','20:00','23:00'])deck(clock,values,rhythm);
 assert.equal(JSON.stringify({values,rhythm}),before);
});
test('buying breakfast is first in both morning windows, while home preparation remains an optional later card',()=>{
 for(const clock of ['05:30','06:30']){
  const rows=deck(clock),first=rows[0];
  assert.deepEqual(first.choices.map(choice=>choice.title),['Bánh mì trứng','Xôi mặn','Bánh bao']);
  assert.ok(first.choices.every(choice=>choice.action.kind==='rhythm-guide'));
  assert.ok(rows.findIndex(row=>row.choices?.some(choice=>choice.action.kind==='recipe'))>2);
  const named=new Set(rows.flatMap(row=>row.choices||[]).filter(choice=>choice.id.startsWith('rhythm-guide:buy-')).map(choice=>choice.title));
  assert.ok(named.size>=9);assert.ok(named.has('Phở bò'));assert.ok(named.has('Bánh cuốn'));assert.ok(named.has('Cháo gà'));
 }
});
test('named buying suggestions filter recorded ingredient exclusions and vegetarian choices without assuring restaurant ingredients',()=>{
 const values=empty();values.pantry.avoid='trứng; thịt';values.pantry.os={preferences:{vegetarian:true}};
 for(const clock of ['06:30','12:00','17:30']){
  const named=deck(clock,values).flatMap(row=>row.choices||[]).filter(choice=>choice.id.startsWith('rhythm-guide:buy-'));
  assert.ok(named.length);
  for(const choice of named){const dish=BUYING_DISHES.find(dish=>'rhythm-guide:buy-'+dish.id===choice.id);assert.ok(dish?.vegetarian);assert.doesNotMatch(dish.ingredients,/trứng|thịt/);}
  assert.match(deck(clock,values).find(row=>row.presentation==='menu').choiceNote,/hỏi lại/i);
 }
 const excludeAll=empty();excludeAll.pantry.avoid='gạo, bột mì, sữa, trái cây';
 const first=deck('06:30',excludeAll)[0];assert.equal(first.choices[0].title,'Chọn món theo nguyên liệu cần tránh');
});
test('buying preferences are not read from conflicting pantry data or after opting out of history',()=>{
 const values=empty();values.pantry.avoid='trứng';values.pantry.os={preferences:{vegetarian:true}};
 assert.equal(deck('06:30',values,emptyDayRhythm(),{pantry:{}})[0].choices[0].title,'Bánh mì trứng');
 assert.equal(deck('06:30',values,emptyDayRhythm(),{},false)[0].choices[0].title,'Bánh mì trứng');
});
test('all periods have additional usable suggestions with several presentation types and distinct feature keys',()=>{
 for(const [phase,features] of Object.entries(RHYTHM_FEATURES)){
  const rhythm=emptyDayRhythm(),context={...rhythmContext(at('06:30'),rhythm),phase};
  const rows=todayChoiceDeck(features,empty(),context,rhythm);
  assert.ok(rows.length>=6,phase);assert.equal(new Set(rows.map(row=>row.key)).size,rows.length);
  assert.ok(new Set(rows.map(row=>row.presentation)).size>=2);
 }
});
