'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,ArrowUpRight,Bookmark,ChefHat,Clock3,Coins,Layers3,Salad,Sparkles} from 'lucide-react';
import type {Recipe} from '../content/meal-catalog';
import {MEAL_COLLECTIONS} from '../content/meal-guides';
import {MEAL_COLLECTION_ART,MEAL_STARTER_PICKS} from '../content/meal-discovery';
import {money} from '../lib/everyday';
import {mealCollectionRailState} from '../lib/meal-collection-rail.mjs';

type StarterFilter='all'|'quick'|'noheat';
const STARTER_FILTERS=[{id:'all',label:'Tất cả',Icon:ChefHat},{id:'quick',label:'≤15 phút',Icon:Clock3},{id:'noheat',label:'Không bật bếp',Icon:Salad}] as const;
function matchesStarterFilter(recipe:Recipe,filter:StarterFilter){
 return filter==='all'||(filter==='quick'?recipe.minutes<=15:MEAL_COLLECTIONS.some(collection=>collection.id==='noheat'&&(collection.recipes as readonly string[]).includes(recipe.id)));
}

function measureCollectionRail(node:HTMLDivElement){
 const cards=Array.from(node.querySelectorAll<HTMLElement>('[data-collection-index]'));
 const origin=cards[0]?.getBoundingClientRect().left??0;
 return mealCollectionRailState({scrollLeft:node.scrollLeft,scrollWidth:node.scrollWidth,clientWidth:node.clientWidth,starts:cards.map(card=>card.getBoundingClientRect().left-origin)});
}

function Doodle({kind='spark',className=''}:{kind?:'spark'|'heart';className?:string}){
 return <svg className={'meal-discovery-doodle '+className} viewBox="0 0 48 48" fill="none" aria-hidden="true" focusable="false">{kind==='heart'?<path d="M24 38S7 28 7 17c0-10 13-12 17-3 4-9 17-7 17 3 0 11-17 21-17 21Z" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>:<><path d="m25 5 4 13 13 6-13 5-4 14-5-14-14-5 14-6Z" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round"/><path d="m39 4 1 5 5 1m-36 25-4 4" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round"/></>}</svg>;
}

export function MealStarterShelf({recipes,favorites,onOpen,onFavorite,onBrowse,onPreferences}:{recipes:Recipe[];favorites:string[];onOpen:(recipe:Recipe)=>void;onFavorite:(recipe:Recipe)=>void;onBrowse:()=>void;onPreferences:()=>void}){
 const [filter,setFilter]=useState<StarterFilter>('all');
 const eligiblePicks=MEAL_STARTER_PICKS.flatMap(pick=>{const recipe=recipes.find(r=>r.id===pick.recipeId);return recipe?[{pick,recipe}]:[];});
 const picks=eligiblePicks.filter(({recipe})=>matchesStarterFilter(recipe,filter));
 return <section className="meal-discovery meal-starter-shelf" aria-labelledby="meal-starter-heading">
  <header className="meal-discovery-heading"><div><span className="meal-discovery-eyebrow"><ChefHat size={15} aria-hidden="true"/>MỖI MÓN LÀ MỘT KHỞI ĐẦU</span><h3 id="meal-starter-heading">Món dễ bắt đầu<span aria-hidden="true"> ✦</span></h3><p>Chọn món vừa sức. Công thức lo phần từng bước.</p></div><button type="button" className="meal-discovery-heading-action" onClick={onBrowse} aria-label="Xem thư viện món ăn"><ArrowUpRight size={21}/></button></header>
  {!!eligiblePicks.length&&<div className="meal-starter-picker"><div className="meal-starter-filters" role="group" aria-label="Chọn nhanh món dễ bắt đầu">{STARTER_FILTERS.map(({id,label,Icon})=><button type="button" key={id} aria-pressed={filter===id} aria-controls="meal-starter-results" onClick={()=>setFilter(id)}><Icon size={15} aria-hidden="true"/><span>{label}</span><small>{eligiblePicks.filter(({recipe})=>matchesStarterFilter(recipe,id)).length}</small></button>)}</div><span className="meal-starter-result-count" role="status" aria-live="polite" aria-atomic="true">{picks.length} / {eligiblePicks.length} món mở màn · theo lựa chọn của bạn</span></div>}
  <div id="meal-starter-results">
  {picks.length?<div className="meal-starter-cards" data-count={picks.length}>{picks.map(({pick,recipe},index)=><article className="meal-starter-card" data-tone={pick.tone} data-recipe-id={recipe.id} key={recipe.id}>
   <button type="button" className="meal-starter-open" aria-label={`Xem cách nấu ${recipe.title}`} onClick={()=>onOpen({...recipe,image:pick.image})}>
    <span className="meal-starter-photo"><img src={pick.image} alt={pick.alt} width={768} height={768} loading="lazy" decoding="async"/><span className="meal-discovery-sticker">{pick.sticker}</span><span className="meal-starter-step-tag">{recipe.steps.length} bước</span>{index===0&&<><img className="meal-starter-cutout" src="/meal-discovery/mint-pot-v1.webp" alt="" aria-hidden="true" width={384} height={384} loading="lazy"/><Doodle className="meal-starter-spark"/></>}</span>
    <span className="meal-starter-copy"><span className="meal-starter-cue">{pick.cue}</span><strong>{recipe.title}</strong><span className="meal-starter-note">{pick.note}</span><span className="meal-starter-facts"><span><Clock3 size={14} aria-hidden="true"/>{recipe.minutes} phút</span><span><Coins size={14} aria-hidden="true"/>~{money(recipe.cost)}</span></span>{index===0&&<span className="meal-starter-ingredients"><span className="meal-starter-ingredients-label">Cần chuẩn bị <small>{recipe.ingredients.length} nguyên liệu</small></span><span className="meal-starter-ingredient-chips">{recipe.ingredients.map(ingredient=><span key={ingredient.name}>{ingredient.name}</span>)}</span></span>}<span className="meal-starter-cta">Xem cách nấu<ArrowUpRight size={17} aria-hidden="true"/></span></span>
   </button>
   <button type="button" className="meal-starter-save" aria-label={`${favorites.includes(recipe.id)?'Bỏ lưu':'Lưu'} ${recipe.title}`} aria-pressed={favorites.includes(recipe.id)} onClick={()=>onFavorite(recipe)}><Bookmark size={19} fill={favorites.includes(recipe.id)?'currentColor':'none'}/></button>
  </article>)}</div>:<div className="meal-discovery-empty"><ChefHat size={26} aria-hidden="true"/><strong>{eligiblePicks.length?'Nhóm này chưa có món phù hợp':'Chưa có món mở màn khớp lựa chọn'}</strong><p>{eligiblePicks.length?'Thử xem tất cả món mở màn, hoặc chỉnh lựa chọn món để tìm thêm ý tưởng.':'Ba món này đang nằm ngoài thời gian, ngân sách hoặc nguyên liệu bạn chọn tránh.'}</p><div className="meal-discovery-empty-actions">{!!eligiblePicks.length&&<button type="button" onClick={()=>setFilter('all')}>Xem tất cả món mở màn</button>}<button type="button" onClick={onPreferences}>Chỉnh lựa chọn món</button></div></div>}
  </div>
  <p className="meal-discovery-footnote">Giá, thời gian là ước tính cho 1 người. Ảnh minh hoạ; xem nguyên liệu và dụng cụ trong công thức.</p>
 </section>;
}

export function MealCollectionShelf({recipes,onOpen}:{recipes:Recipe[];onOpen:(id:string)=>void}){
 const rail=useRef<HTMLDivElement>(null);
 const [position,setPosition]=useState({active:0,canPrevious:false,canNext:MEAL_COLLECTIONS.length>1});
 const syncPosition=useCallback(()=>{const node=rail.current;if(!node)return;const {active,canPrevious,canNext}=measureCollectionRail(node);setPosition(previous=>previous.active===active&&previous.canPrevious===canPrevious&&previous.canNext===canNext?previous:{active,canPrevious,canNext});},[]);
 useEffect(()=>{const node=rail.current;if(!node)return;syncPosition();const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(syncPosition);observer?.observe(node);window.addEventListener('resize',syncPosition);return()=>{observer?.disconnect();window.removeEventListener('resize',syncPosition);};},[syncPosition]);
 const scrollTo=(index:number)=>{const node=rail.current;if(!node)return;const state=measureCollectionRail(node),target=state.targets[Math.max(0,Math.min(MEAL_COLLECTIONS.length-1,index))];if(target===undefined)return;node.scrollTo({left:target,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.reduceMotion==='true'?'auto':'smooth'});};
 const slide=(direction:number)=>{const node=rail.current;if(!node)return;scrollTo(measureCollectionRail(node).active+direction);};
 return <section className="meal-discovery meal-collection-shelf" aria-labelledby="meal-collection-heading">
  <header className="meal-discovery-heading"><div><span className="meal-discovery-eyebrow"><Layers3 size={15} aria-hidden="true"/>CHỌN MỘT MOOD CHO BỮA ĂN</span><h3 id="meal-collection-heading">Bộ sưu tập bữa nhỏ</h3><p>Mỗi tình huống, một nhóm món hợp gu.</p></div><Doodle kind="heart" className="meal-collection-heart"/></header>
  <div className="meal-collection-rail" id="meal-collection-rail" ref={rail} onScroll={syncPosition} aria-label="Bộ sưu tập món ăn">{MEAL_COLLECTIONS.map((collection,index)=>{const art=MEAL_COLLECTION_ART[collection.id],available=collection.recipes.flatMap(id=>{const recipe=recipes.find(recipe=>recipe.id===id);return recipe?[recipe]:[];});return <button type="button" className="meal-collection-card" data-collection-index={index} data-tone={art.tone} data-art={art.art} key={collection.id} onClick={()=>onOpen(collection.id)}>
   <span className="meal-collection-visual"><img src={collection.image} alt={collection.alt} width={768} height={768} loading="lazy" decoding="async"/><span className="meal-collection-paper-tab">{String(index+1).padStart(2,'0')} / {String(MEAL_COLLECTIONS.length).padStart(2,'0')}</span><span className="meal-discovery-sticker">{art.sticker}</span><Doodle className="meal-collection-spark"/>{collection.id==='morning'&&<img className="meal-collection-mini-cutout" src="/meal-discovery/lilac-bowl-v1.webp" alt="" aria-hidden="true" width={384} height={384} loading="lazy"/>}</span>
   <span className="meal-collection-copy"><span className="meal-collection-label">{art.label}</span><strong>{collection.title}</strong><span className="meal-collection-note">{collection.note}</span><span className="meal-collection-preview"><span className="meal-collection-preview-label">GỢI Ý BÊN TRONG</span>{available.length?available.slice(0,2).map(recipe=><span className="meal-collection-preview-row" key={recipe.id} data-preview-recipe={recipe.id}><span className="meal-collection-preview-emoji" aria-hidden="true">{recipe.emoji}</span><span><strong>{recipe.title}</strong><small><Clock3 size={11} aria-hidden="true"/>{recipe.minutes} phút · ~{money(recipe.cost)}</small></span></span>):<span className="meal-collection-preview-empty">Chưa có món khớp lựa chọn hiện tại. Mở bộ sưu tập để điều chỉnh.</span>}</span><span className="meal-collection-card-footer"><span><Sparkles size={14} aria-hidden="true"/>{available.length} món hợp lựa chọn</span><span className="meal-collection-open-icon"><ArrowUpRight size={20} aria-hidden="true"/></span></span></span>
  </button>;})}</div>
  <div className="meal-collection-status" role="status" aria-live="polite" aria-atomic="true"><strong>{String(position.active+1).padStart(2,'0')} / {String(MEAL_COLLECTIONS.length).padStart(2,'0')}</strong><span>{MEAL_COLLECTIONS[position.active].title}</span></div>
  <div className="meal-collection-rail-footer"><div className="meal-collection-progress" role="group" aria-label="Chuyển đến bộ sưu tập">{MEAL_COLLECTIONS.map((collection,index)=><button type="button" key={collection.id} aria-label={`Cuộn đến bộ sưu tập ${collection.title}`} aria-controls="meal-collection-rail" aria-current={index===position.active?'true':undefined} onClick={()=>scrollTo(index)}><span/></button>)}</div><div className="meal-collection-arrows" role="group" aria-label="Cuộn bộ sưu tập"><button type="button" onClick={()=>slide(-1)} aria-controls="meal-collection-rail" disabled={!position.canPrevious} aria-label="Cuộn bộ sưu tập về trước"><ArrowLeft size={18}/></button><button type="button" onClick={()=>slide(1)} aria-controls="meal-collection-rail" disabled={!position.canNext} aria-label="Cuộn bộ sưu tập tiếp theo"><ArrowRight size={18}/></button></div></div>
 </section>;
}
