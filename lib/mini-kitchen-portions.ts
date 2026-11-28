import type {KitchenIngredient,KitchenRecipe} from './mini-kitchen-recipes';
import {scaleKitchenQuantity} from './kitchen-domain.mjs';

export const KITCHEN_BASE_SERVINGS=2;
export const KITCHEN_MAX_SERVINGS=6;
export type KitchenQuantity={value:number;unit:'g'|'ml'|'trứng'|'quả';label?:string};
export type KitchenMeasureHint={value:number;unit:string;approximate?:boolean};
export const q=(value:number,unit:KitchenQuantity['unit'],label?:string):KitchenQuantity=>({value,unit,...(label?{label}:{})});
export function normalizeKitchenServings(value:unknown){return typeof value==='number'&&Number.isFinite(value)?Math.max(1,Math.min(KITCHEN_MAX_SERVINGS,Math.round(value))):KITCHEN_BASE_SERVINGS;}
export const kitchenQuantityNumber=(value:number)=>Number(value.toFixed(2)).toLocaleString('vi-VN',{maximumFractionDigits:2});
export function formatKitchenIngredient(item:Pick<KitchenIngredient,'quantities'|'equivalent'|'qualifier'>){
 const main=item.quantities.map(q=>`${kitchenQuantityNumber(q.value)} ${q.unit}${q.label?' '+q.label:''}`).join(' + '),hint=item.equivalent;
 return main+(item.qualifier?' '+item.qualifier:'')+(hint?` · ${hint.approximate?'khoảng ':''}${kitchenQuantityNumber(hint.value)} ${hint.unit}`:'');
}
/** Scale measured ingredients from the same recipe data used by every UI surface.
 * Whole eggs round up; heat levels, cut sizes and cooking times do not scale. */
export function portionKitchenRecipe(base:KitchenRecipe,value:unknown):KitchenRecipe{
 const servings=normalizeKitchenServings(value);if(servings===base.servings)return base;const factor=servings/base.servings;
 const ingredients=base.ingredients.map(item=>{const quantities=item.quantities.map(q=>({...q,value:Number(scaleKitchenQuantity(q.value,servings,base.servings,q.unit==='trứng'||q.unit==='quả').toFixed(2))})),equivalent=item.equivalent?{...item.equivalent,value:Number((item.equivalent.value*factor).toFixed(2))}:undefined;const next={...item,quantities,equivalent};return {...next,amount:formatKitchenIngredient(next)};});
 const batches=base.tool==='pan'?Math.ceil(servings/2):1,equipment=base.tool==='pot'?(servings<=2?'Nồi 1,5–2 lít':servings<=4?'Nồi khoảng 3 lít':'Nồi khoảng 4 lít'):'Chảo 20–24 cm';
 const roundedEgg=base.ingredients.some(i=>i.quantities.some(q=>(q.unit==='trứng'||q.unit==='quả')&&!Number.isInteger(q.value*factor)));
 const portionNote=(batches>1?`Tổng lượng cho ${servings} người; nên chia khoảng ${batches} mẻ và chia đều nguyên liệu giữa các mẻ. `:base.tool==='pot'&&servings>2?'Dùng nồi đủ rộng, không vượt vạch đầy của nồi. ':'')+(roundedEgg?'Trứng làm tròn lên theo quả. ':'')+'Gia vị là mức khởi đầu; nêm từ ít rồi điều chỉnh.';
 return {...base,servings,ingredients,batches,equipment,portionNote};
}

const batchRecipes=new WeakMap<KitchenRecipe,KitchenRecipe>();
/** The overview is the whole shopping/preparation amount. The cooking scene is one batch. */
export function portionKitchenBatch(recipe:KitchenRecipe):KitchenRecipe{
 if(recipe.batches<=1)return recipe;const cached=batchRecipes.get(recipe);if(cached)return cached;
 const ingredients=recipe.ingredients.map(item=>{
  const quantities=item.quantities.map(q=>({...q,value:q.value/recipe.batches})),equivalent=item.equivalent?{...item.equivalent,value:item.equivalent.value/recipe.batches,approximate:true}:undefined;
  const mixedEgg=item.kind==='egg',next={...item,quantities,equivalent};
  return {...next,amount:mixedEgg?`1/${recipe.batches} hỗn hợp trứng đã đánh`:formatKitchenIngredient(next),prep:mixedEgg?`Trước mẻ đầu: ${item.prep} Đánh chung toàn bộ phần cho ${recipe.servings} người rồi chia ${recipe.batches} phần bằng nhau; mỗi mẻ lấy một phần đã chuẩn bị.`:item.prep};
 });
 const view={...recipe,ingredients};batchRecipes.set(recipe,view);return view;
}
