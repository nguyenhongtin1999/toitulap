import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,writeFile,rm,access} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import {RECIPES} from '../content/meal-catalog.ts';
import {MEAL_COLLECTIONS} from '../content/meal-guides.ts';
import {MEAL_STARTER_PICKS,MEAL_COLLECTION_ART} from '../content/meal-discovery.ts';
import {mealCollectionRailState} from '../lib/meal-collection-rail.mjs';

test('collection rail follows measured card positions and bounds elastic/fractional scrolling',()=>{
 const geometry={scrollWidth:1498,clientWidth:350,starts:[0,300,600,900,1200]};
 assert.deepEqual(mealCollectionRailState({...geometry,scrollLeft:-45}),{active:0,canPrevious:false,canNext:true,targets:[0,300,600,900,1148]});
 assert.equal(mealCollectionRailState({...geometry,scrollLeft:600}).active,2);
 assert.deepEqual(mealCollectionRailState({...geometry,scrollLeft:1800}),{active:4,canPrevious:true,canNext:false,targets:[0,300,600,900,1148]});
 const fractional={scrollWidth:1510.75,clientWidth:320.25,starts:[0,303.5,607,910.5,1214]};
 assert.equal(mealCollectionRailState({...fractional,scrollLeft:607}).active,2);
 const edge=mealCollectionRailState({...fractional,scrollLeft:1189.5});assert.equal(edge.active,4);assert.equal(edge.canNext,false);assert.equal(edge.targets[4],1190.5);
 const wide=mealCollectionRailState({...geometry,clientWidth:1600,scrollLeft:900});assert.equal(wide.active,0);assert.equal(wide.canPrevious,false);assert.equal(wide.canNext,false);
 for(const starts of [[],[0]]){const empty=mealCollectionRailState({...geometry,starts});assert.equal(empty.canPrevious,false);assert.equal(empty.canNext,false);}
});

test('new collection descriptions match their recipes and keep deep links valid',async()=>{
 assert.deepEqual(MEAL_COLLECTIONS.map(c=>c.id),['morning','budget','onepot','noheat','plant']);
 for(const collection of MEAL_COLLECTIONS){
  assert.equal(new Set(collection.recipes).size,collection.recipes.length);assert.ok(MEAL_COLLECTION_ART[collection.id]);
  await access(new URL('../public'+collection.image,import.meta.url));
  for(const id of collection.recipes)assert.ok(RECIPES.some(r=>r.id===id),id);
 }
 const members=id=>MEAL_COLLECTIONS.find(c=>c.id===id).recipes.map(id=>RECIPES.find(r=>r.id===id));
 assert.ok(members('morning').every(r=>r.minutes>=5&&r.minutes<=10&&r.mealTimes.includes('breakfast')));
 assert.ok(members('budget').every(r=>r.cost<=25000));
 assert.ok(members('onepot').every(r=>r.equipment.includes('Nồi')));
 assert.equal(members('noheat').length,4);assert.equal(members('plant').length,8);assert.ok(members('plant').every(r=>r.vegetarian));
 for(const pick of MEAL_STARTER_PICKS){assert.ok(RECIPES.some(r=>r.id===pick.recipeId));await access(new URL('../public'+pick.image,import.meta.url));}
});

test('new shelves honor preferences, preserve recipe data and dispatch explicit actions',async()=>{
 const root=fileURLToPath(new URL('../',import.meta.url)),runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('meal-discovery-',runtime));
 try{
  const react=fileURLToPath(new URL('../node_modules/react/index.js',import.meta.url)),hooks=dir+'/hooks.mjs',outfile=dir+'/smoke.mjs';
  await writeFile(hooks,`export * from ${JSON.stringify(react)};export const useRef=()=>({current:globalThis.__mealDiscoveryRail??null});export const useCallback=fn=>fn;export const useEffect=()=>{};export const useState=initial=>{const key=typeof initial==='string'?'__mealStarterFilter':'__mealDiscoveryPosition';return [globalThis[key]??initial,next=>{const before=globalThis[key]??initial;globalThis[key]=typeof next==='function'?next(before):next;}];};`);
  const contents=`
import {cloneElement,isValidElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import assert from 'node:assert/strict';
import {MealCollectionShelf,MealStarterShelf} from './components/meal-discovery-shelves';
import {RECIPES} from './content/meal-catalog';
import {MEAL_COLLECTIONS} from './content/meal-guides';
import {MEAL_STARTER_PICKS} from './content/meal-discovery';
import {emptyPantry} from './lib/everyday';
import {filterRecipes,defaultMealOS} from './lib/meal-os.mjs';
const before=JSON.stringify(RECIPES),events={open:[],saved:[],collection:[],browse:0,preferences:0,scroll:[]};let renders=0,actions=0;
const text=n=>n==null||typeof n==='boolean'?'':Array.isArray(n)?n.map(text).join(''):typeof n==='object'?text(n.props?.children):String(n);
const nodes=n=>n==null||typeof n!=='object'?[]:Array.isArray(n)?n.flatMap(nodes):[n,...nodes(n.props?.children)];
const props={favorites:[],onOpen:r=>events.open.push(r),onFavorite:r=>events.saved.push(r),onBrowse:()=>events.browse++,onPreferences:()=>events.preferences++};
const localFilters=[['Tất cả','all',()=>true],['≤15 phút','quick',r=>r.minutes<=15],['Không bật bếp','noheat',r=>MEAL_COLLECTIONS.find(c=>c.id==='noheat').recipes.includes(r.id)]];
const variants=[emptyPantry(),{...emptyPantry(),avoid:'trứng'},{...emptyPantry(),os:{...defaultMealOS(),preferences:{...defaultMealOS().preferences,minutes:5}}},{...emptyPantry(),os:{...defaultMealOS(),preferences:{...defaultMealOS().preferences,budget:18000}}}];
for(const dark of [false,true])for(const pantry of variants){
 const recipes=filterRecipes(RECIPES,pantry,{today:'2026-10-16'}),tree=MealStarterShelf({...props,recipes}),expected=MEAL_STARTER_PICKS.filter(p=>recipes.some(r=>r.id===p.recipeId));
 const html=renderToStaticMarkup(<div className="iphone-shell" data-theme={dark?'dark':'light'}><main className="app-meal"><div className="meal-os">{tree}<MealCollectionShelf recipes={recipes} onOpen={id=>events.collection.push(id)}/></div></main></div>);renders++;
 assert.doesNotMatch(html,/NaN|undefined/);assert.equal(nodes(tree).filter(n=>n.type==='article').length,expected.length);assert.match(html,/meal-collection-rail/);
 const allIds=[...html.matchAll(/\\sid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(allIds).size,allIds.length);
 if(!expected.length){assert.ok(text(tree).includes('Chưa có món mở màn'));nodes(tree).find(n=>n.type==='button'&&text(n)==='Chỉnh lựa chọn món').props.onClick();actions++;}
 for(const pick of expected){
  const recipe=RECIPES.find(r=>r.id===pick.recipeId),article=nodes(tree).find(n=>n.props?.['data-recipe-id']===pick.recipeId);
  assert.ok(text(article).includes(recipe.steps.length+' bước'));assert.ok(text(article).includes(recipe.minutes+' phút'));
  if(pick===expected[0]){assert.ok(text(article).includes(recipe.ingredients.length+' nguyên liệu'));for(const ingredient of recipe.ingredients)assert.ok(text(article).includes(ingredient.name));}
  const open=nodes(article).find(n=>n.type==='button'&&n.props.className==='meal-starter-open');open.props.onClick();actions++;
  const opened=events.open.at(-1);assert.equal(opened.id,recipe.id);assert.equal(opened.image,pick.image);const {image,...actual}=opened,{image:old,...original}=recipe;assert.deepEqual(actual,original);
  nodes(article).find(n=>n.type==='button'&&n.props.className==='meal-starter-save').props.onClick();actions++;assert.equal(events.saved.at(-1).id,recipe.id);
 }
 const collection=MealCollectionShelf({recipes,onOpen:id=>events.collection.push(id)}),cards=nodes(collection).filter(n=>n.type==='button'&&n.props.className==='meal-collection-card');
 assert.equal(cards.length,5);for(let i=0;i<cards.length;i++){
  const c=MEAL_COLLECTIONS[i],available=c.recipes.flatMap(id=>{const r=recipes.find(r=>r.id===id);return r?[r]:[];});
  assert.ok(text(cards[i]).includes(available.length+' món hợp lựa chọn'));
  const preview=nodes(cards[i]).filter(n=>n.props?.['data-preview-recipe']);assert.deepEqual(preview.map(n=>n.props['data-preview-recipe']),available.slice(0,2).map(r=>r.id));
  for(let j=0;j<preview.length;j++){assert.ok(text(preview[j]).includes(available[j].title));assert.ok(text(preview[j]).includes(available[j].minutes+' phút'));}
  if(!available.length)assert.ok(text(cards[i]).includes('Chưa có món khớp lựa chọn hiện tại'));
  assert.ok(nodes(cards[i]).slice(1).every(n=>n.type!=='button'));cards[i].props.onClick();actions++;assert.equal(events.collection.at(-1),c.id);
 }
 if(expected.length){
  for(const [label,id,matches] of localFilters){
   const before=MealStarterShelf({...props,recipes}),control=nodes(before).find(n=>n.type==='button'&&text(n).startsWith(label));
   assert.ok(control);assert.ok(text(control).endsWith(String(expected.filter(p=>matches(recipes.find(r=>r.id===p.recipeId))).length)));assert.equal(control.props['aria-controls'],'meal-starter-results');control.props.onClick();actions++;
   const filtered=MealStarterShelf({...props,recipes}),visible=expected.filter(p=>matches(recipes.find(r=>r.id===p.recipeId)));
   assert.deepEqual(nodes(filtered).filter(n=>n.type==='article').map(n=>n.props['data-recipe-id']),visible.map(p=>p.recipeId));
   const active=nodes(filtered).filter(n=>n.type==='button'&&n.props['aria-pressed']===true);assert.equal(active.length,1);assert.ok(text(active[0]).startsWith(label));
   assert.ok(text(nodes(filtered).find(n=>n.props?.role==='status')).includes(visible.length+' / '+expected.length));
   const filteredHtml=renderToStaticMarkup(filtered);assert.doesNotMatch(filteredHtml,/NaN|undefined/);renders++;
  }
  globalThis.__mealStarterFilter='all';
 }
}
globalThis.__mealStarterFilter='noheat';
const noDairy=RECIPES.filter(r=>!r.ingredients.some(i=>i.name.includes('sữa'))),emptyGroup=MealStarterShelf({...props,recipes:noDairy});
assert.equal(nodes(emptyGroup).filter(n=>n.type==='article').length,0);assert.ok(text(emptyGroup).includes('Nhóm này chưa có món phù hợp'));
nodes(emptyGroup).find(n=>n.type==='button'&&text(n)==='Xem tất cả món mở màn').props.onClick();actions++;
assert.equal(nodes(MealStarterShelf({...props,recipes:noDairy})).filter(n=>n.type==='article').length,2);
globalThis.__mealStarterFilter='noheat';const allExcluded=MealStarterShelf({...props,recipes:[]});assert.ok(text(allExcluded).includes('Chưa có món mở màn khớp lựa chọn'));assert.equal(nodes(allExcluded).filter(n=>n.props?.className==='meal-starter-filters').length,0);
globalThis.__mealStarterFilter='all';
const saved=MealStarterShelf({...props,recipes:RECIPES,favorites:['com-trung']});const bookmark=nodes(saved).find(n=>n.props?.['aria-label']==='Bỏ lưu Cơm trứng cà chua');assert.equal(bookmark.props['aria-pressed'],true);bookmark.props.onClick();actions++;assert.equal(events.saved.at(-1).id,'com-trung');
nodes(saved).find(n=>n.props?.['aria-label']==='Xem thư viện món ăn').props.onClick();actions++;assert.equal(events.browse,1);
let reduced=false;globalThis.window={matchMedia:()=>({matches:reduced})};globalThis.document={documentElement:{dataset:{}}};
const domRail={clientWidth:350,scrollWidth:1498,scrollLeft:0,scrollTo(args){events.scroll.push(args);this.scrollLeft=args.left;},querySelectorAll(){return [0,300,600,900,1200].map(left=>({getBoundingClientRect:()=>({left:137+left-this.scrollLeft})}));}};globalThis.__mealDiscoveryRail=domRail;
const renderRail=()=>MealCollectionShelf({recipes:RECIPES,onOpen:()=>{}}),find=(tree,label)=>nodes(tree).find(n=>n.props?.['aria-label']===label),sync=tree=>nodes(tree).find(n=>n.props?.className==='meal-collection-rail').props.onScroll();
let rail=renderRail();assert.equal(find(rail,'Cuộn bộ sưu tập về trước').props.disabled,true);assert.equal(find(rail,'Cuộn bộ sưu tập tiếp theo').props.disabled,false);
find(rail,'Cuộn bộ sưu tập tiếp theo').props.onClick();actions++;assert.equal(events.scroll.at(-1).behavior,'smooth');assert.equal(events.scroll.at(-1).left,300);sync(rail);rail=renderRail();assert.equal(find(rail,'Cuộn bộ sưu tập về trước').props.disabled,false);assert.equal(find(rail,'Cuộn đến bộ sưu tập '+MEAL_COLLECTIONS[1].title).props['aria-current'],'true');
find(rail,'Cuộn đến bộ sưu tập '+MEAL_COLLECTIONS[4].title).props.onClick();actions++;assert.equal(events.scroll.at(-1).left,1148);sync(rail);rail=renderRail();assert.equal(find(rail,'Cuộn bộ sưu tập tiếp theo').props.disabled,true);assert.ok(text(nodes(rail).find(n=>n.props?.role==='status')).includes(MEAL_COLLECTIONS[4].title));
find(rail,'Cuộn bộ sưu tập về trước').props.onClick();actions++;assert.equal(events.scroll.at(-1).left,900);sync(rail);rail=renderRail();
reduced=true;find(rail,'Cuộn đến bộ sưu tập '+MEAL_COLLECTIONS[2].title).props.onClick();actions++;assert.equal(events.scroll.at(-1).behavior,'auto');assert.equal(events.scroll.at(-1).left,600);
reduced=false;document.documentElement.dataset.reduceMotion='true';find(rail,'Cuộn đến bộ sưu tập '+MEAL_COLLECTIONS[1].title).props.onClick();actions++;assert.equal(events.scroll.at(-1).behavior,'auto');
domRail.scrollLeft=-30;sync(rail);rail=renderRail();assert.equal(find(rail,'Cuộn bộ sưu tập về trước').props.disabled,true);
domRail.scrollLeft=2000;sync(rail);rail=renderRail();assert.equal(find(rail,'Cuộn bộ sưu tập tiếp theo').props.disabled,true);
domRail.clientWidth=1600;sync(rail);rail=renderRail();assert.equal(find(rail,'Cuộn bộ sưu tập tiếp theo').props.disabled,true);assert.equal(find(rail,'Cuộn bộ sưu tập về trước').props.disabled,true);
assert.equal(JSON.stringify(RECIPES),before);assert.equal(events.preferences,2);
console.log('PASS: '+renders+' SSR variants and '+actions+' explicit actions; quick filters preserve preferences, collection previews match the destination, saved state and reduced-motion scrolling. Browser layout and focus are not exercised.');
`;
  await build({stdin:{contents,loader:'tsx',resolveDir:root,sourcefile:'meal-discovery-smoke.tsx'},outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning',plugins:[{name:'shelf-ref',setup(b){b.onResolve({filter:/node_modules\/react\/index\.js$/},args=>({path:args.path,external:true}));b.onResolve({filter:/^react$/},()=>({path:hooks}));}}]});
  const result=await promisify(execFile)(process.execPath,[outfile],{cwd:root,maxBuffer:1024*1024});console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});
