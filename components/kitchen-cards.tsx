'use client';
import {ArrowUpRight,ChefHat,PackageOpen,UtensilsCrossed} from 'lucide-react';
import type {Pantry} from '../lib/everyday';
import type {CookingBatch,StoredPortion} from '../lib/kitchen-types';
import {portionReview,quantityLabel} from '../lib/kitchen-domain.mjs';
export function KitchenMealCard({meal,onOpen,week=false}:{meal:Pantry['meals'][number];onOpen:()=>void;week?:boolean}){
 return <button className="ku-native-card ku-meal-card" onClick={onOpen}><span className="ku-card-icon"><UtensilsCrossed size={25}/></span><span className="ku-card-copy"><small>{week?'THỰC ĐƠN TUẦN':'BỮA CỦA BẠN'}</small><strong>{meal.title}</strong><span>{meal.day.split('-').reverse().join('/')} · {meal.plan?`${meal.plan.servings} người · ${meal.plan.variantRefs.length} món`:week?['Từ Thực đơn tuần',meal.note].filter(Boolean).join(' · '):'Bữa đã ghi'}</span><span className="ku-state">{meal.status==='eaten'?'Bạn xác nhận đã ăn':'Dự kiến · chưa ghi đã ăn'}</span></span><ArrowUpRight size={18}/></button>;
}
export function KitchenPortionCard({portion,batch,onOpen}:{portion:StoredPortion;batch?:CookingBatch;onOpen:()=>void}){
 const status=portionReview(portion,batch);
 return <button className="ku-native-card ku-portion-card" onClick={onOpen}><span className="ku-card-icon"><PackageOpen size={25}/></span><span className="ku-card-copy"><small>PHẦN ĐỂ DÀNH</small><strong>{portion.title}</strong><span>{quantityLabel(portion.remaining,'phần')} còn theo bạn ghi</span><span className={'ku-state '+(status.state==='review'?'ku-state-review':'')}>{status.label}</span></span><ArrowUpRight size={18}/></button>;
}
export function KitchenCover({title,note,kind='pan',compact=false}:{title:string;note:string;kind?:'pan'|'box';compact?:boolean}){
 return <div className={'ku-cover ku-cover-'+kind+(compact?' ku-cover-compact':'')}><div>{!compact&&<span className="ku-eyebrow">BẾP THEO CÁCH CỦA BẠN</span>}<h3>{title}</h3><p>{note}</p></div><span className="ku-cover-art" aria-hidden="true">{kind==='box'?<PackageOpen/>:<ChefHat/>}<i/><b/></span></div>;
}
