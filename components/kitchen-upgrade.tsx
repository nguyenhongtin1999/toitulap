'use client';
import {useEffect,useState} from 'react';
import {ArrowRight,ArrowUpRight,BookOpen,ChevronRight,CookingPot,PackageOpen,Plus,Refrigerator,ShoppingBasket,UtensilsCrossed} from 'lucide-react';
import {useKitchenLife as useLife} from './use-kitchen-life';
import {LifeDialog} from './life-dialog';
import {KitchenEquipment} from './kitchen-equipment';
import {KitchenMealBuilder,type KitchenBuilderSeed} from './kitchen-meal-builder';
import {KitchenLotEditor,KitchenRecipeDialog} from './kitchen-food-editor';
import {KitchenCookDialog,KitchenBatchEditor,KitchenPortions} from './kitchen-cooking';
import {KitchenPurchasePanel} from './kitchen-purchases';
import {KitchenPortionCard} from './kitchen-cards';
import {kitchenState,quantityLabel,lotInfo} from '../lib/kitchen-domain.mjs';
import {KITCHEN_QUICK_GUIDES,findKitchenVariant} from '../content/kitchen-upgrade';
import {RECIPES,type Recipe} from '../content/meal-catalog';
import type {Pantry} from '../lib/everyday';
import type {KitchenState} from '../lib/kitchen-types';
type Mode={kind:'equipment'}|{kind:'builder';seed:KitchenBuilderSeed}|{kind:'cook';id:string}|{kind:'batch';mealId:string;runId:string|null}|{kind:'portions';id?:string}|{kind:'purchases'}|{kind:'guide';index:number}|null;
export function KitchenUpgrade({view,recipe,item,meal,portionId,onCloseRecipe,onCloseItem,onCloseMeal,onClosePortion,onRecipe,onPractice,onMoving,onShopping,onBusyChange,notify}:{view:string;recipe:Recipe|null;item:Pantry['items'][number]|null;meal:Pantry['meals'][number]|null;portionId:string|null;onCloseRecipe:()=>void;onCloseItem:()=>void;onCloseMeal:()=>void;onClosePortion:()=>void;onRecipe:(r:Recipe)=>void;onPractice:(id:string,servings:number)=>void;onMoving:()=>void;onShopping:()=>void;onBusyChange:(busy:boolean)=>void;notify:(s:string)=>void}){
 const life=useLife(),p=life.values.pantry,k=kitchenState(p) as KitchenState,[mode,setMode]=useState<Mode>(null),[returnRecipe,setReturnRecipe]=useState<Recipe|null>(null),[peek,setPeek]=useState<Recipe|null>(null);
 const close=()=>{setMode(null);if(returnRecipe){onRecipe(returnRecipe);setReturnRecipe(null);}};
 const builder=(seed:KitchenBuilderSeed={})=>{setMode({kind:'builder',seed});};
 useEffect(()=>{onBusyChange(!!mode);return()=>onBusyChange(false);},[!!mode]);
 useEffect(()=>{if(portionId!==null){setMode({kind:'portions',id:portionId});onClosePortion();}},[portionId]);
 const mealBuilder=meal&&(meal.plan||meal.recipeId)?meal:null;
 const entry=['home','recipes','pantry','plan','saved'].includes(view);
 const activePortions=k.portions.filter(p=>p.remaining>0);
 const equipmentCount=k.equipment.filter(e=>e.status==='have'||e.status==='shared').length;
 return <>
  {entry&&<section className="ku-entry" aria-label="Chuẩn bị căn bếp và bữa ăn">
   <div className="ku-entry-heading"><div><h3>Bếp vừa với mình</h3><p>Chuẩn bị đồ bếp, chọn bữa từ những gì đang có.</p></div><span className="ku-entry-art" aria-hidden="true"><CookingPot/><i/><b/></span></div>
   <div className="ku-entry-actions">
    <button onClick={()=>setMode({kind:'equipment'})}><span className="ku-entry-icon ku-mint"><CookingPot size={23}/></span><ArrowUpRight className="ku-tile-arrow" size={17}/><span><strong>Bếp của bạn</strong><small>{equipmentCount?`${equipmentCount} đồ đã có / dùng chung`:'Đồ có, đồ dùng chung'}</small></span></button>
    <button onClick={()=>builder()}><span className="ku-entry-icon ku-yellow"><UtensilsCrossed size={23}/></span><Plus className="ku-tile-arrow" size={18}/><span><strong>Ghép một bữa</strong><small>Chọn 1–2 món từ đồ có</small></span></button>
   </div>
   {activePortions.length>0&&<button className="ku-entry-portions" onClick={()=>setMode({kind:'portions'})}><PackageOpen size={17}/><span>{activePortions.length} phần để dành</span><ChevronRight size={17}/></button>}
   {k.draft&&<button className="ku-resume" onClick={()=>builder({meal:{...k.draft!},sourceSnapshot:k.draft!.sourceSnapshot})}><span><small>BẢN NHÁP CỦA BẠN</small><strong>{k.draft.title||'Bữa đang ghép'}</strong></span><ArrowRight size={18}/></button>}
  </section>}
  {view==='plan'&&<section className="ku-portion-shelf"><div className="ku-section-head"><h3>Phần để dành</h3><button onClick={()=>setMode({kind:'portions'})}>Xem tất cả<ChevronRight size={16}/></button></div>{activePortions.slice(0,2).map(portion=><KitchenPortionCard key={portion.id} portion={portion} batch={k.batches.find(b=>b.id===portion.batchId)} onOpen={()=>setMode({kind:'portions',id:portion.id})}/>)}{!activePortions.length&&<p className="ku-muted">Chưa có phần đã ghi cất. Bạn có thể thêm sau khi nấu một bữa.</p>}</section>}
  {view==='home'&&<section className="ku-guide-shelf" aria-label="Kinh nghiệm cho căn bếp"><div className="ku-guide-heading"><span className="ku-guide-mark" aria-hidden="true"><BookOpen size={21}/></span><div><h3>Một chút kinh nghiệm<br/>cho căn bếp</h3><p>Chọn một chủ đề để xem khi cần.</p></div></div><div className="ku-guide-rail" role="group" aria-label="Các chủ đề kinh nghiệm, cuộn ngang">{KITCHEN_QUICK_GUIDES.map((g,index)=>{const Icon=({equipment:CookingPot,builder:UtensilsCrossed,shopping:ShoppingBasket,pantry:Refrigerator,portions:PackageOpen})[g.action]||BookOpen;return <button key={g.title} onClick={()=>setMode({kind:'guide',index})}><span className="ku-guide-card-top"><Icon size={24}/><small>{String(index+1).padStart(2,'0')}</small></span><strong>{g.title}</strong><span className="ku-guide-card-bottom">Xem gợi ý<ArrowRight size={16}/></span></button>;})}</div><p className="ku-guide-hint">{KITCHEN_QUICK_GUIDES.length} chủ đề · vuốt ngang để xem thêm</p></section>}
  {view==='shopping'&&<button className="ku-purchase-entry" onClick={()=>setMode({kind:'purchases'})}><ShoppingBasket size={24}/><span><strong>Mua rồi, ghi lại cho rõ</strong><small>Lượng thực nhận, giá cùng đơn vị và khoản chi bạn xác nhận</small></span><ChevronRight size={18}/></button>}
  {recipe&&!mode&&<KitchenRecipeDialog recipe={recipe} onClose={onCloseRecipe} onEquipment={()=>{setReturnRecipe(recipe);onCloseRecipe();setMode({kind:'equipment'});}} onBuild={()=>{onCloseRecipe();builder({recipeIds:[recipe.id]});}} onPractice={(id,servings)=>{onCloseRecipe();onPractice(id,servings);}}/>}
  {item&&!mode&&<KitchenLotEditor key={item.id} item={item} onClose={onCloseItem}/>}
  {mealBuilder&&!mode&&<KitchenMealBuilder key={mealBuilder.id} seed={{meal:mealBuilder,recipeIds:mealBuilder.recipeId?[mealBuilder.recipeId]:[]}} onClose={onCloseMeal} onCook={id=>{onCloseMeal();setMode({kind:'cook',id});}} onRecipe={id=>setPeek(RECIPES.find(r=>r.id===id)!)} notify={notify}/>}
  {peek&&<KitchenRecipeDialog previewOnly recipe={peek} onClose={()=>setPeek(null)} onBuild={()=>{setPeek(null);notify('Chọn món trong danh sách ghép bữa để thêm vào bản đang chỉnh.');}} onPractice={()=>{setPeek(null);notify('Giữ bản nháp trước rồi mở bài thực hành từ công thức để tiếp tục.');}} onEquipment={()=>{setPeek(null);notify('Bạn có thể xem Bếp của bạn sau khi giữ bản nháp đang ghép.');}}/>}
  <KitchenEquipment open={mode?.kind==='equipment'} onClose={close} onMoving={onMoving} notify={notify}/>
  {mode?.kind==='builder'&&<KitchenMealBuilder seed={mode.seed} onClose={close} onCook={id=>setMode({kind:'cook',id})} onRecipe={id=>setPeek(RECIPES.find(r=>r.id===id)!)} notify={notify}/>}
  {mode?.kind==='cook'&&<KitchenCookDialog mealId={mode.id} onClose={close} onBatch={runId=>setMode({kind:'batch',mealId:mode.id,runId})} onNewPlan={()=>{const meal=p.meals.find(m=>m.id===mode.id);if(meal)builder({meal,recipeIds:meal.recipeId?[meal.recipeId]:[]});else notify('Bữa gốc không còn. Bản nấu và ghi chú vẫn được giữ.');}}/>}
  {mode?.kind==='batch'&&<KitchenBatchEditor mealId={mode.mealId} runId={mode.runId} onClose={()=>mode.runId?setMode({kind:'cook',id:mode.mealId}):close()} onSaved={id=>setMode({kind:'portions',id})}/>}
  {mode?.kind==='portions'&&<KitchenPortions key={mode.id||'all'} selectedId={mode.id} onClose={close} onSelect={id=>setMode({kind:'portions',id:id||undefined})} onMeal={id=>{const meal=p.meals.find(m=>m.id===id);if(meal)builder({meal,recipeIds:meal.recipeId?[meal.recipeId]:[]});else notify('Bữa gốc không còn. Lịch sử phần để dành vẫn giữ.');}}/>}
  {mode?.kind==='purchases'&&<KitchenPurchasePanel onClose={close} onShopping={onShopping} notify={notify}/>}
  {mode?.kind==='guide'&&<LifeDialog title={KITCHEN_QUICK_GUIDES[mode.index].title} className="ku-panel" scrollBody onClose={close}><p>{KITCHEN_QUICK_GUIDES[mode.index].text}</p><button className="ku-primary" onClick={()=>{const action=KITCHEN_QUICK_GUIDES[mode.index].action;if(action==='equipment')setMode({kind:'equipment'});else if(action==='builder')builder();else if(action==='portions')setMode({kind:'portions'});else if(action==='shopping')setMode({kind:'purchases'});else{setMode(null);onShopping();}}}>Mở phần liên quan<ArrowUpRight size={17}/></button></LifeDialog>}
 </>;
}
