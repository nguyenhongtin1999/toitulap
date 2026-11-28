import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';
import {transform} from 'lightningcss';
import {emptyPantry,emptyShopping,emptyFinance} from '../lib/everyday.ts';
import {validEverydayRecord} from '../lib/everyday-records.mjs';
import {validMealOS,defaultMealOS} from '../lib/meal-os.mjs';
import {normalizeRecords} from '../lib/account-data.mjs';
import {KITCHEN_VARIANTS,findKitchenVariant,needsText} from '../content/kitchen-upgrade.ts';
import {KITCHEN_RECIPES,kitchenRecipeForServings} from '../lib/mini-kitchen-recipes.ts';
import {createKitchenRecipe} from '../lib/mini-kitchen-state.ts';
import {defaultKitchen,kitchenState,lotInfo,identifyIngredient,parseKitchenNumber,convertKitchenAmount,scaleKitchenNeeds,kitchenInventory,kitchenPlanRefs,kitchenPlanSteps,kitchenChange,kitchenTimerRemaining,portionReview,kitchenShoppingPreview,applyKitchenShopping,kitchenCost,kitchenPurchaseCost,validKitchenState,validLotInfo,validKitchenPlan,validInstant,equipmentForKitchen} from '../lib/kitchen-domain.mjs';

const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('kitchen-domain-',runtime));
await build({stdin:{contents:"export {collectCollectionNative} from './lib/collection-native.ts'; export {collectTaskHub} from './lib/task-hub.ts'; export {resolveHubDestination} from './lib/task-hub-navigation.ts';",resolveDir:new URL('../',import.meta.url).pathname,sourcefile:'kitchen-links.ts',loader:'ts'},outfile:dir+'/links.mjs',bundle:true,format:'esm',platform:'node',packages:'external',logLevel:'warning'});
const {collectCollectionNative,collectTaskHub,resolveHubDestination}=await import(pathToFileURL(dir+'/links.mjs').href);after(()=>rm(dir,{recursive:true,force:true}));
const now=Date.parse('2026-10-29T10:00:00+07:00'),day='2026-10-29';let serial=0;const id=()=>`test-${++serial}`;
const pantry=()=>({...emptyPantry(),kitchen:defaultKitchen()});
const lot=(name,amount=null,unit='g',patch={})=>({id:id(),title:name,quantity:amount===null?'Một nắm':String(amount)+' '+unit,place:'Ngăn mát',expiry:'',used:false,food:{revision:1,updatedAt:now,ingredientId:identifyIngredient(name),amount,unit,dateKind:'unknown',dateLabel:'',storageNote:'',incident:false,purchaseDay:'',...patch}});
const variant=(amount=150,unit='g',ingredientId='tofu')=>({id:id(),revision:1,baseServings:2,title:'Mẫu phép tính',needs:[{ingredientId,name:'Đậu hũ',amount,unit,whole:false,original:amount+' '+unit}],equipment:['pan'],steps:[{id:'prep',phase:'prepare',title:'Chuẩn bị',text:'Đong riêng.',seconds:null,equipment:'Chảo'},{id:'cook',phase:'cook',title:'Nấu',text:'Kiểm tra thực tế.',seconds:60,equipment:'Chảo'},{id:'off',phase:'finish',title:'Tắt',text:'Tắt bếp thật.',seconds:null,equipment:'Chảo'}]});
const row=(amount=125,extra={})=>({selected:true,name:'Gạo',ingredientId:'rice-dry',amount,unit:'g',...extra});
const add=(p,c,t=now)=>{const r=kitchenChange(p,c,t);assert.equal(r.ok,true,r.error);assert.ok(validEverydayRecord('ttl-life-pantry-v1',r.pantry));return r.pantry;};
function prepared(){let p=pantry();const v=findKitchenVariant('bep-tofu'),plan=kitchenPlanRefs([v],2,[]);p.meals=[{id:'meal1',title:'Bữa đã chọn',day,status:'planned',ingredients:'',note:'',recipeId:v.recipeId,plan}];const run={id:'run1',revision:1,updatedAt:now,mealId:'meal1',plan:structuredClone(plan),steps:kitchenPlanSteps([v],p.kitchen.context,2),step:0,status:'active',timer:null};return add(p,{type:'run',value:run});}
function cooked({cookedAt='2026-10-29T10:00:00+07:00',cooledAt='2026-10-29T10:40:00+07:00',rice=true,stored=2,total=3}={}){
 const p=prepared(),at=now+3600000,batch={id:'batch1',revision:1,updatedAt:at,mealId:'meal1',runId:'run1',title:'Cơm',cookedAt,total,immediate:total-stored,discarded:0,stored};
 const portion=stored?{id:'portion1',revision:1,updatedAt:at,batchId:batch.id,title:'Cơm',initial:stored,remaining:stored,rule:rice?'rice-fsa-v1':'none',events:cooledAt?[{id:'chill1',kind:'chill',at:cooledAt,place:'Ngăn mát',note:'Hộp nông',amount:stored}]:[],followUp:false}:null;
 return add(p,{type:'batch',operationId:'cook1',batch,portion},at);
}
test('T01 first use needs neither an account nor a complete equipment inventory',()=>{
 const p=emptyPantry(),before=JSON.stringify(p);assert.equal(kitchenState(p).equipment.length,0);const plan=kitchenPlanRefs([findKitchenVariant('suachua')],1,[]);assert.ok(validKitchenPlan(plan));assert.equal(JSON.stringify(p),before);assert.ok(validKitchenState(defaultKitchen()));
});
test('T02 ingredient identity separates noodles, bread, raw rice and cooked rice',()=>{
 assert.notEqual(identifyIngredient('mì'),identifyIngredient('bánh mì'));assert.notEqual(identifyIngredient('gạo'),identifyIngredient('cơm'));assert.notEqual(identifyIngredient('đậu khô'),identifyIngredient('đậu đã chín'));assert.equal(identifyIngredient('đậu phụ'),'tofu');assert.equal(identifyIngredient('bánh mì gà'),null);
});
test('T03 a handful cannot be subtracted from grams, and blocked lots do not count as available',()=>{
 const needs=scaleKitchenNeeds([variant(200)],2),items=[lot('Đậu hũ')];const inv=kitchenInventory(needs,items,day);assert.equal(inv[0].status,'unknown');assert.equal(inv[0].missing,null);assert.equal(inv[0].available,0);
 const unsafe=lot('Đậu hũ',300,'g',{incident:true}),known=lot('Đậu hũ',50);const mixed=kitchenInventory(needs,[unsafe,known],day);assert.equal(mixed[0].status,'missing');assert.equal(mixed[0].missing,150);assert.equal(mixed[0].blocked.length,1);
});
test('T04 the whole meal aggregates needs before allocating a lot, including compatible units',()=>{
 const v=variant(150),second=variant(.15,'kg'),needs=scaleKitchenNeeds([v,second],2),stock=lot('Đậu hũ',200);assert.equal(needs.length,1);assert.equal(needs[0].amount,300);const inv=kitchenInventory(needs,[stock],day);assert.equal(inv[0].missing,100);assert.equal(inv[0].lots[0].take,200);
});
test('T05 changing portions always scales from immutable base data',()=>{
 const v=variant(150),before=JSON.stringify(v);assert.equal(scaleKitchenNeeds([v],3)[0].amount,225);assert.equal(scaleKitchenNeeds([v],2)[0].amount,150);assert.equal(scaleKitchenNeeds([v],3)[0].amount,225);assert.equal(JSON.stringify(v),before);
 for(const recipe of KITCHEN_RECIPES)for(let servings=1;servings<=6;servings++){
  const v=findKitchenVariant('bep-'+recipe.id),needs=scaleKitchenNeeds([v],servings),model=kitchenRecipeForServings(recipe.id,servings);
  for(const item of model.ingredients)for(const q of item.quantities){const name=q.label||(q.unit==='trứng'||item.kind==='egg'?'Trứng':item.name),ingredientId=identifyIngredient(name),unit=q.unit==='trứng'?'quả':q.unit;const total=model.ingredients.flatMap(i=>i.quantities.map(n=>({name:n.label||(n.unit==='trứng'||i.kind==='egg'?'Trứng':i.name),unit:n.unit==='trứng'?'quả':n.unit,value:n.value}))).filter(n=>identifyIngredient(n.name)===ingredientId&&n.unit===unit).reduce((n,q)=>n+q.value,0);const need=needs.find(n=>n.ingredientId===ingredientId&&n.unit===unit);assert.ok(need,name);assert.ok(Math.abs(need.amount-total)<.0001,recipe.id+' '+servings+' '+name);}
 }
});
test('T06 processing fractions and whole purchase units are distinct when the recipe allows fractions',()=>{
 const v={...variant(1,'quả','tomato'),baseServings:2};v.needs[0].whole=true;const need=scaleKitchenNeeds([v],1)[0];assert.equal(need.amount,.5);assert.equal(need.purchaseAmount,1);
 const eggs=scaleKitchenNeeds([findKitchenVariant('bep-omelette')],3).find(n=>n.ingredientId==='egg');assert.equal(eggs.amount,5,'The exact practice recipe rounds whole eggs consistently');
});
test('T07 legacy servings 7–8 remain valid and are not silently lowered by data access',()=>{
 const os=defaultMealOS();os.preferences.servings=8;assert.ok(validMealOS(os));const p={...pantry(),os};assert.equal(p.os.preferences.servings,8);const plan=kitchenPlanRefs([findKitchenVariant('dauhu')],8);assert.ok(validKitchenPlan(plan));assert.equal(plan.servings,8);
});
test('T08 compatibility requires a user label check for the current known stove',()=>{
 let p=pantry();p=add(p,{type:'context',value:{stove:'induction'}});p=add(p,{type:'equipment',value:{id:'pan',revision:0,updatedAt:0,status:'shared',compatibility:'unknown',stove:'induction',available:null,note:'inox 304',holder:'Bếp chung'}});const v=findKitchenVariant('bep-tofu');assert.match(equipmentForKitchen([v],p.kitchen).find(e=>e.id==='pan').status,/chưa rõ tương thích/);
 p=add(p,{type:'equipment',value:{...p.kitchen.equipment[0],compatibility:'checked',available:true}});assert.match(equipmentForKitchen([v],p.kitchen).find(e=>e.id==='pan').status,/đã đối chiếu/);p=add(p,{type:'context',value:{stove:'gas'}});assert.match(equipmentForKitchen([v],p.kitchen).find(e=>e.id==='pan').status,/chưa rõ/);
});
test('T09 repeated shopping operations do not duplicate rows or source demands',()=>{
 let s=emptyShopping();let preview=kitchenShoppingPreview(s,[row()],'meal1',1,'op1');let r=applyKitchenShopping(s,preview,id,now);assert.ok(r.ok);s=r.value;assert.equal(s.items.length,1);assert.ok(validEverydayRecord('ttl-life-shopping-v1',s));
 preview=kitchenShoppingPreview(s,[row()],'meal1',1,'op1');r=applyKitchenShopping(s,preview,id,now);assert.ok(r.ok);assert.equal(r.value.items.length,1);assert.equal(r.value.items[0].kitchen.demands.length,1);assert.equal(r.value.items[0].quantity,125);
 const next=kitchenShoppingPreview(r.value,[row(200)],'meal1',2,'op2');r=applyKitchenShopping(r.value,next,id,now);assert.equal(r.value.items[0].quantity,200);assert.equal(r.value.items[0].kitchen.demands.length,1);
});
test('T10 bought rows remain bought and preserve price; no transaction is created by shopping',()=>{
 const s=applyKitchenShopping(emptyShopping(),kitchenShoppingPreview(emptyShopping(),[row()],'meal1',1,'op1'),id,now).value;s.items[0].bought=true;s.items[0].price='24000';const old=JSON.stringify(s.items[0]);const r=applyKitchenShopping(s,kitchenShoppingPreview(s,[row(500)],'meal1',2,'op2'),id,now);assert.equal(JSON.stringify(r.value.items[0]),old);assert.equal(r.skipped,1);assert.deepEqual(emptyFinance().lines,[]);
});
test('T11 missing amount and price remain unknown rather than free',()=>{
 const needs=scaleKitchenNeeds([variant(null)],2);assert.deepEqual(kitchenCost(needs,[]),{total:0,unknown:1});assert.deepEqual(kitchenPurchaseCost([{packs:1,price:null},{packs:1,price:10000}]),{total:10000,unknown:1});assert.equal(parseKitchenNumber('0'),0);assert.equal(parseKitchenNumber(''),null);assert.equal(parseKitchenNumber('0,5'),.5);assert.equal(parseKitchenNumber('1 nắm'),null);
});
test('T12 the document numeric example gives 30150 used value and 44000 at checkout',()=>{
 const v={...variant(),baseServings:2,needs:[['rice-dry',150,'g'],['tofu',300,'g'],['carrot',200,'g'],['oil',10,'ml']].map(([ingredientId,amount,unit])=>({ingredientId,name:ingredientId,amount,unit,whole:false,original:''}))};const needs=scaleKitchenNeeds([v],3);assert.deepEqual(needs.map(n=>n.amount),[225,450,300,15]);
 assert.deepEqual(kitchenCost(needs,[{ingredientId:'rice-dry',amount:1,unit:'kg',price:24000},{ingredientId:'tofu',amount:250,unit:'g',price:10000},{ingredientId:'carrot',amount:500,unit:'g',price:10000},{ingredientId:'oil',amount:1,unit:'ml',price:50}]),{total:30150,unknown:0});assert.equal(kitchenPurchaseCost([{packs:1,price:24000},{packs:1,price:10000},{packs:1,price:10000}]).total,44000);
 const inv=kitchenInventory(needs,[lot('Gạo',100),lot('Đậu hũ',200),lot('Cà rốt')],day);assert.equal(inv[0].missing,125);assert.equal(inv[1].missing,250);assert.equal(inv[2].status,'unknown');
});
test('T13 finishing a guide or constructing a model never confirms cooked, eaten or usage',()=>{
 let p=prepared(),before=JSON.stringify(p.items);p=add(p,{type:'run-step',id:'run1',step:p.kitchen.runs[0].steps.length-1,viewed:true});createKitchenRecipe('tofu',true,2);assert.equal(p.kitchen.runs[0].status,'viewed');assert.equal(p.meals[0].status,'planned');assert.equal(JSON.stringify(p.items),before);assert.equal(p.kitchen.batches.length,0);assert.equal(p.kitchen.usage.length,0);
});
test('T14 a deadline recomputes after background time without advancing the cooking step',()=>{
 let p=prepared();p=add(p,{type:'timer',id:'run1',action:'start',seconds:30});const run=p.kitchen.runs[0];assert.equal(kitchenTimerRemaining(run.timer,now+10000),20);assert.equal(kitchenTimerRemaining(run.timer,now+60000),0);assert.equal(run.step,0);p=add(p,{type:'timer',id:'run1',action:'pause'},now+60000);assert.equal(p.kitchen.runs[0].timer.remaining,0);p=add(p,{type:'timer',id:'run1',action:'extend'},now+61000);assert.equal(p.kitchen.runs[0].timer.remaining,60);assert.equal(p.kitchen.runs[0].timer.deadline,null);
});
test('T15 exactly mapped recipes use the original five models; other meals explicitly use method samples',()=>{
 assert.equal(KITCHEN_VARIANTS.filter(v=>v.simulationId).length,5);for(const v of KITCHEN_VARIANTS.filter(v=>v.simulationId))assert.ok(KITCHEN_RECIPES.some(r=>r.id===v.simulationId));assert.equal(findKitchenVariant('dauhu').simulationId,null);assert.equal(findKitchenVariant('dauhu').methodId,'stir-fry');
});
test('T16 a run snapshots servings, references and ordered batches before the meal changes',()=>{
 const p=prepared(),original=JSON.stringify(p.kitchen.runs[0].plan);p.meals[0].plan.servings=6;p.meals[0].plan.revision=2;assert.equal(JSON.stringify(p.kitchen.runs[0].plan),original);
 const v=findKitchenVariant('bep-tofu'),steps=kitchenPlanSteps([v,findKitchenVariant('bep-omelette')],p.kitchen.context,6);const firstOther=steps.findIndex(s=>s.id.startsWith('bep-omelette:batch'));assert.ok(firstOther>0);assert.ok(steps.slice(0,firstOther).some(s=>s.id.includes('batch-2')&&s.phase==='finish'));assert.ok(new Set(steps.map(s=>s.id)).size===steps.length);
});
test('T17 usage is explicit, atomic and undoable exactly once',()=>{
 let p=prepared();p.items=[lot('Đậu hũ',300)];const lotId=p.items[0].id,command={type:'usage',operationId:'use1',lotId,runId:'run1',amount:100,unit:'g',day};p=add(p,command);assert.equal(p.items[0].food.amount,200);p=add(p,command);assert.equal(p.items[0].food.amount,200);p=add(p,{type:'undo-usage',id:'use1'});assert.equal(p.items[0].food.amount,300);p=add(p,{type:'undo-usage',id:'use1'});assert.equal(p.items[0].food.amount,300);assert.equal(p.meals[0].status,'planned');
 const r=kitchenChange(p,{...command,operationId:'bad',amount:400});assert.equal(r.ok,false);assert.equal(r.pantry.items[0].food.amount,300);
});
test('T18 rice deadline anchors to original cooking time and never slides when a container moves',()=>{
 let p=cooked(),b=p.kitchen.batches[0],portion=p.kitchen.portions[0],deadline=Date.parse('2026-10-30T10:00:00+07:00');assert.equal(portionReview(portion,b,now+3600000).deadline,deadline);assert.equal(portionReview(portion,b,Date.parse('2026-10-30T12:00:00+07:00')).suggest,false);
 p=add(p,{type:'portion',id:portion.id,amount:2,splitId:id(),operationId:'move1',event:{id:id(),kind:'move',at:'2026-10-29T12:00:00+07:00',place:'Hộp khác',note:''}},now+7200000);assert.equal(portionReview(p.kitchen.portions[0],b,now+7200000).deadline,deadline);
});
test('T19 missing cooking or cooling time and reported incidents stop suggestions',()=>{
 for(const input of [{cookedAt:null},{cooledAt:null}]){const p=cooked(input);assert.equal(portionReview(p.kitchen.portions[0],p.kitchen.batches[0],now+3600000).suggest,false);}
 let p=cooked();p=add(p,{type:'portion',id:'portion1',amount:2,operationId:'incident1',splitId:id(),event:{id:id(),kind:'incident',at:'2026-10-29T12:00:00+07:00',place:'',note:'Mất điện, chưa rõ thời gian'}},now+7200000);assert.equal(portionReview(p.kitchen.portions[0],p.kitchen.batches[0],now+7200000).state,'review');
});
test('T20 reheating a selected part preserves the untouched remainder and freezing keeps history',()=>{
 let p=cooked();p=add(p,{type:'portion',id:'portion1',amount:1,operationId:'heat1',splitId:'untouched',event:{id:'h1',kind:'reheat',at:'2026-10-29T12:00:00+07:00',place:'Bếp',note:''}},now+7200000);assert.equal(p.kitchen.portions.length,2);assert.equal(p.kitchen.portions.find(p=>p.id==='untouched').events.some(e=>e.kind==='reheat'),false);
 p=add(p,{type:'portion',id:'portion1',amount:1,operationId:'freeze1',splitId:id(),event:{id:'f1',kind:'freeze',at:'2026-10-29T12:30:00+07:00',place:'Ngăn đông',note:''}},now+9000000);const part=p.kitchen.portions[0];assert.ok(part.events.some(e=>e.kind==='reheat'));assert.ok(part.events.some(e=>e.kind==='freeze'));assert.equal(p.kitchen.batches[0].cookedAt,'2026-10-29T10:00:00+07:00');const r=kitchenChange(p,{type:'portion',id:'portion1',amount:1,operationId:'heat2',splitId:id(),event:{id:'h2',kind:'reheat',at:'2026-10-29T13:00:00+07:00',place:'Bếp',note:''}},now+10800000);assert.equal(r.ok,false);
});
test('T21 reading or importing v1 twice keeps IDs, raw quantities, dates, favorites and notes',()=>{
 const p={...emptyPantry(),items:[{id:'old',title:'Cà rốt',quantity:'Một nắm',place:'Túi riêng',expiry:'2026-10-30',used:false}],equipment:'Nồi dùng chung',avoid:'sữa',os:defaultMealOS()};p.os.favorites=['com-trung'];const raw=JSON.stringify(p);for(let i=0;i<2;i++){assert.equal(lotInfo(p.items[0]).amount,null);assert.equal(lotInfo(p.items[0]).dateKind,'review');assert.deepEqual(normalizeRecords({'ttl-life-pantry-v1':raw}),{'ttl-life-pantry-v1':raw});}assert.equal(JSON.stringify(p),raw);
});
test('T22 stale previews and revisions fail without half applying data',()=>{
 const p=prepared(),r=kitchenChange(p,{type:'context',expectedRevision:0,value:{stove:'gas'}});assert.equal(r.ok,false);assert.deepEqual(r.pantry,p);const s=emptyShopping(),preview=kitchenShoppingPreview(s,[row()],'meal1',1,'op1');s.updatedAt=10;const result=applyKitchenShopping(s,preview,id,now);assert.equal(result.ok,false);assert.equal(s.items.length,0);
 const bad=JSON.parse(JSON.stringify(p));bad.kitchen.context.stove='hologram';assert.equal(validEverydayRecord('ttl-life-pantry-v1',bad),false);assert.equal(p.kitchen.context.stove,'unknown');
});
test('T23 Saved and Work retain stable links to meals and selected portions, and respect conflicts',()=>{
 let p=cooked();p=add(p,{type:'portion-follow',id:'portion1'},now+3600000);const records=collectCollectionNative({values:{pantry:p}});assert.ok(records.some(r=>r.refId==='stored-portion'&&r.runId==='portion1'));const entries=collectTaskHub({items:[],values:{pantry:p},at:now+3600000}),target=entries.find(e=>e.link.kind==='portion');assert.ok(target);assert.equal(resolveHubDestination(target.link).launch.meal.kind,'portion');assert.equal(resolveHubDestination(target.link).launch.meal.id,'portion1');assert.equal(collectTaskHub({items:[],values:{pantry:p},conflicts:{pantry:p},at:now}).some(e=>e.link.kind==='portion'),false);assert.equal(collectCollectionNative({values:{pantry:p},conflicts:{pantry:p}}).some(r=>r.refId==='stored-portion'),false);
});
test('T24 mobile stylesheet parses for Safari and contains no unsupported CSS syntax',async()=>{
 const css=await readFile(new URL('../app/kitchen-upgrade.css',import.meta.url));const out=transform({filename:'kitchen-upgrade.css',code:css,targets:{safari:18<<16},errorRecovery:false});assert.equal(out.warnings.length,0);assert.ok(out.code.length>0);
});
test('decimal values, invalid dates and impossible batch totals remain guarded',()=>{
 assert.equal(convertKitchenAmount(1,'kg','g'),1000);assert.equal(convertKitchenAmount(1,'quả','g'),null);assert.equal(validInstant('2026-02-30T00:00:00Z'),false);assert.equal(validInstant('2026-10-29T10:00'),false);assert.equal(validInstant('2026-10-29T10:00:00+07:00'),true);
 const p=prepared(),b={id:'b',revision:1,updatedAt:now,mealId:'meal1',runId:'run1',title:'Món',cookedAt:null,total:3,immediate:1,stored:1,discarded:0};assert.equal(kitchenChange(p,{type:'batch',batch:b}).ok,false);assert.equal(p.kitchen.batches.length,0);const f=lot('Đậu hũ',0).food;assert.ok(validLotInfo(f));assert.equal(validLotInfo({...f,amount:NaN}),false);
});
test('manual shopping quantities and prices keep their unit when meal demands are linked',()=>{
 const s={...emptyShopping(),items:[{id:'rice',title:'Gạo',quantity:1,unit:'kg',price:'24000',need:'soon',source:'Tôi ghi',bought:false}]};const r=applyKitchenShopping(s,kitchenShoppingPreview(s,[row(125)],'meal1',1,'op1'),id,now);assert.ok(r.ok);assert.equal(r.value.items.length,1);assert.equal(r.value.items[0].unit,'kg');assert.equal(r.value.items[0].quantity,1);assert.equal(r.value.items[0].price,'24000');assert.equal(r.value.items[0].kitchen.demands.length,2);
});
test('new private state roundtrips through account backup without enabling practice sync',()=>{
 const p=cooked(),json=JSON.stringify(p),record=normalizeRecords({'ttl-life-pantry-v1':json});assert.equal(record['ttl-life-pantry-v1'],json);const copy=JSON.parse(json);assert.ok(validEverydayRecord('ttl-life-pantry-v1',copy));assert.equal(copy.meals[0].day,day);assert.equal(copy.kitchen.batches[0].cookedAt,'2026-10-29T10:00:00+07:00');assert.equal(Object.keys(record).length,1);
});
test('a batch operation receipt prevents duplicate stored portions and impossible imports',()=>{
 const p=cooked(),batch=p.kitchen.batches[0],portion=p.kitchen.portions[0];const twice=add(p,{type:'batch',operationId:'cook1',batch,portion},now+3600000);assert.equal(twice.kitchen.batches.length,1);assert.equal(twice.kitchen.portions.length,1);const invalid=structuredClone(p.kitchen);invalid.portions.push({...portion,id:'duplicate'});assert.equal(validKitchenState(invalid),false);
});
test('user-confirmed sufficient oil avoids shopping without inventing numeric stock or overriding a storage incident',()=>{
 const needs=[{ingredientId:'oil',name:'Dầu ăn',amount:15,unit:'ml',original:'10 ml',whole:false}],inventory=kitchenInventory(needs,[],day,null,['oil:2']);assert.equal(inventory[0].status,'enough');assert.equal(inventory[0].manual,true);assert.equal(inventory[0].available,0);const blocked=kitchenInventory(needs,[lot('Dầu ăn',100,'ml',{incident:true})],day,null,['oil:2']);assert.equal(blocked[0].manual,false);assert.equal(blocked[0].status,'missing');
});
test('near-date shopping without a usable storage plan stays a later intention',()=>{
 const buyPlan={useAt:null,canStore:'unknown',labelDate:'2026-10-30',labelText:'HSD'},s=emptyShopping(),preview=kitchenShoppingPreview(s,[row(125,{buyPlan})],'meal1',1,'dated-op');const r=applyKitchenShopping(s,preview,id,now);assert.equal(r.ok,true);assert.equal(r.value.items[0].need,'later');assert.deepEqual(r.value.items[0].kitchen.buyPlan,buyPlan);assert.ok(validEverydayRecord('ttl-life-shopping-v1',r.value));assert.equal(r.value.items[0].bought,false);
});
