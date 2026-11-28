'use client';
import {Bookmark} from 'lucide-react';
import type {Recipe} from '../content/meal-catalog';
import {money} from '../lib/everyday';
export function RecipePhoto({recipe}:{recipe:Recipe}){return recipe.image?<img className="meal-photo" src={recipe.image} alt={`Ảnh minh họa ${recipe.title}`} loading="lazy"/>:<span className={`meal-food-art meal-tone-${recipe.color}`} aria-hidden="true">{recipe.emoji}</span>;}
export function RecipeCard({recipe:r,onOpen,onSave,saved=false,note}:{recipe:Recipe;onOpen:()=>void;onSave?:()=>void;saved?:boolean;note?:string}){
 return <article className="meal-recipe-card"><button type="button" className="meal-recipe-open" onClick={onOpen} aria-label={'Mở công thức '+r.title}><RecipePhoto recipe={r}/><div><strong>{r.title}</strong><span>{r.minutes} phút · ~{money(r.cost)}</span><small>{note||r.subtitle}</small></div></button>{onSave&&<button type="button" className={`meal-save ${saved?'selected':''}`} aria-label={`${saved?'Bỏ lưu':'Lưu'} ${r.title}`} aria-pressed={saved} onClick={onSave}><Bookmark size={19} fill={saved?'currentColor':'none'}/></button>}</article>;
}
