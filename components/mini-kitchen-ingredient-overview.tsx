'use client';
import {useEffect,useRef,type RefObject} from 'react';
import type {KitchenRecipe} from '../lib/mini-kitchen-recipes';
import {kitchenIngredientCaption,kitchenOverviewArea,layoutKitchenIngredients} from '../lib/mini-kitchen-ingredient-callouts.mjs';

export type IngredientAnchor={id:string;x:number;y:number;trayBottom?:number;bounds?:{x:number;y:number;width:number;height:number};outline?:{x:number;y:number}[]};
export function useKitchenIngredientOverview(stage:RefObject<HTMLDivElement|null>,recipe:KitchenRecipe|null){
 const labels=useRef(new Map<string,HTMLDivElement>()),paths=useRef(new Map<string,SVGPathElement>()),lines=useRef<SVGSVGElement>(null),last=useRef<IngredientAnchor[]>([]),current=useRef(recipe);current.current=recipe;
 const place=(points:IngredientAnchor[])=>{
  last.current=points;const surface=stage.current;if(!surface||!current.current)return;const rect=surface.getBoundingClientRect(),width=rect.width||340,height=rect.height||400,area=kitchenOverviewArea(width,height,current.current.ingredients.length);
  surface.style.setProperty('--mk-overview-top',area.y+'px');surface.style.setProperty('--mk-overview-height',area.height+'px');
  lines.current?.setAttribute('viewBox',`0 0 ${width} ${height}`);
  // First set widths, then read the actual wrapped text height at the user's font size.
  const weighted=points.map(p=>({...p,weight:kitchenIngredientCaption(current.current!.ingredients.find(i=>i.id===p.id)||{name:'',amount:''}).weight}));
  const estimates=layoutKitchenIngredients(width,height,weighted.map(p=>({...p,labelHeight:44})));
  for(const p of estimates){const el=labels.current.get(p.id);if(el)el.style.width=p.box.width+'px';}
  const placed=layoutKitchenIngredients(width,height,weighted.map(p=>({...p,labelHeight:labels.current.get(p.id)?.offsetHeight||52})));
  for(const p of placed){const el=labels.current.get(p.id);if(el){el.style.left=p.box.x+'px';el.style.top=p.box.y+'px';el.dataset.band=String(p.row);el.style.width=p.box.width+'px';}const path=paths.current.get(p.id);if(path){path.setAttribute('d',p.path);path.dataset.anchorX=p.point.x.toFixed(2);path.dataset.anchorY=p.point.y.toFixed(2);}}
 };
 useEffect(()=>{place(last.current);},[recipe?.id,recipe?.servings]);
 return {labels,paths,lines,place};
}
export function KitchenIngredientOverview({recipe,guide}:{recipe:KitchenRecipe;guide:ReturnType<typeof useKitchenIngredientOverview>}){
 return <div className="mk-ingredient-overview" role="group" aria-label={`Nguyên liệu và định lượng cho ${recipe.servings} người ăn`}>
  <svg className="mk-ingredient-arrows" ref={guide.lines} preserveAspectRatio="xMidYMid meet" aria-hidden="true">{recipe.ingredients.map(item=><path key={item.id} ref={el=>{if(el)guide.paths.current.set(item.id,el);else guide.paths.current.delete(item.id);}} data-ingredient-arrow={item.id}/>)}</svg>
  {recipe.ingredients.map(item=>{const caption=kitchenIngredientCaption(item);return <div className="mk-ingredient-label" key={item.id} ref={el=>{if(el)guide.labels.current.set(item.id,el);else guide.labels.current.delete(item.id);}} data-ingredient-label={item.id} aria-label={item.name+' · '+item.amount}><b>{item.name}</b><span>{caption.parts.map((part:string,i:number)=><i key={i}>{i>0?'+ ':''}{part}</i>)}</span></div>;})}
 </div>;
}
