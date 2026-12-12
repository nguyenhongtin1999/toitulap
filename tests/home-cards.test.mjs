import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm,stat} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';
import ts from 'typescript';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {parseHTML} from 'linkedom';
import {normalizeRecords} from '../lib/account-data.mjs';

const source=await readFile(new URL('../app/page.tsx',import.meta.url),'utf8'),tree=ts.createSourceFile('page.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
let openHomeCard;
const visit=node=>{if(ts.isVariableDeclaration(node)&&node.name.getText(tree)==='openHomeCard')openHomeCard='const '+node.getText(tree)+';';ts.forEachChild(node,visit);};visit(tree);assert.ok(openHomeCard);
const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('home-cards-',runtime)),out=dir+'/test.mjs';
await build({stdin:{contents:`export * from './lib/home-cards.ts';export * from './lib/home-card-tools.ts';export {applyTaskAction} from './lib/task-board.ts';export {HomeMomentCard,HomeHighlights} from './components/home-highlights.tsx';export {RECIPES} from './content/meal-catalog.ts';export {INCIDENT_BY_ID} from './content/incident-catalog.ts';import {INCIDENT_BY_ID as incidentById} from './content/incident-catalog.ts';
export function routingHarness(){const calls=[];const navigationOwner='owner-a',navigationOwnerRef={current:'owner-a'};const openMiniApp=(...args)=>calls.push({kind:'app',args});const account={navigate:(...args)=>calls.push({kind:'membership',args})};const setHomeCardTool=value=>calls.push({kind:'tool',value});const openIncidentPlaybook=incident=>calls.push({kind:'incident',incident});${openHomeCard}return {calls,owner:navigationOwnerRef,open:openHomeCard};}`,resolveDir:new URL('../',import.meta.url).pathname,sourcefile:'home-cards-tests.tsx',loader:'tsx'},outfile:out,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning'});
const {createHomeCardTask,EMPTY_HOME_TOOL_DRAFT,applyTaskAction,restoreHomeCards,ADDED_HOME_CARDS,DEFAULT_HOME_CARDS,HOME_CARD_CATALOG,HOME_CARD_LAYOUT_VERSION,HOME_MEAL_PICKS,HOME_DEPARTURE_TOOLS,HOME_INCIDENT_PICKS,HomeMomentCard,HomeHighlights,RECIPES,INCIDENT_BY_ID,routingHarness}=await import(pathToFileURL(out).href);
after(()=>rm(dir,{recursive:true,force:true}));
const nodes=(element,predicate)=>{if(!element||typeof element!=='object')return [];if(Array.isArray(element))return element.flatMap(child=>nodes(child,predicate));return [...(predicate(element)?[element]:[]),...nodes(element.props?.children,predicate)];};
const renderAppIcon=id=>createElement('span',{'data-source-icon':id});
const renderCard=(id,onOpen=()=>{})=>HomeMomentCard({id,onOpen,renderAppIcon});

test('the rejected decks migrate once; later visits retain hidden cards, order and valid identifiers',()=>{
 assert.deepEqual(DEFAULT_HOME_CARDS.slice(0,5),['calendar','meal','departure','space','situations']);assert.deepEqual(ADDED_HOME_CARDS,['tasks','pro','bill','gift','repair']);assert.equal(HOME_CARD_CATALOG.length,10);
 for(const oldVersion of [null,'calendar-first-five','life-cards-v1','home-stories-v2'])assert.deepEqual(restoreHomeCards('["calendar","coach","meal","bill","words"]',oldVersion),DEFAULT_HOME_CARDS);
 assert.deepEqual(restoreHomeCards('["space","calendar","space","departure","coach"]',HOME_CARD_LAYOUT_VERSION),['space','calendar','departure']);
 for(const raw of ['[]','{}','null','bad','["missing","words"]'])assert.deepEqual(restoreHomeCards(raw,HOME_CARD_LAYOUT_VERSION),DEFAULT_HOME_CARDS);
 assert.deepEqual(restoreHomeCards('["space","calendar"]','home-moments-v3'),['space','calendar',...ADDED_HOME_CARDS]);
 assert.deepEqual(restoreHomeCards('["gift","calendar","gift","pro"]',HOME_CARD_LAYOUT_VERSION),['gift','calendar','pro']);
 const copy=restoreHomeCards(null,null);copy.reverse();assert.equal(DEFAULT_HOME_CARDS[0],'calendar');
});

test('meal previews use canonical recipe names and times and point to existing illustrated recipes',()=>{
 assert.equal(HOME_MEAL_PICKS.length,4);assert.deepEqual(HOME_MEAL_PICKS.map(row=>row.id),['com-trung','dauhu','yenmach-sua-chua','goicuon']);for(const row of HOME_MEAL_PICKS)assert.match(row.image,/^\/meal-(discovery|assets)\/.+\.webp$/);
 for(const row of HOME_MEAL_PICKS){const recipe=RECIPES.find(item=>item.id===row.id);assert.ok(recipe);assert.equal(row.title,recipe.title);assert.equal(row.minutes,recipe.minutes);}
});

test('each visible choice opens its specific source without acting during render',async()=>{
 const opened=[],expected={
  tasks:[{kind:'tasks'}],pro:[{kind:'membership',plan:'Pro'}],bill:[{kind:'bill'}],gift:[{kind:'tool',tool:'gift'}],repair:[{kind:'tool',tool:'repair'}],
  meal:[{kind:'meal-library'},...HOME_MEAL_PICKS.map(row=>({kind:'recipe',id:row.id}))],
  departure:HOME_DEPARTURE_TOOLS.map(row=>({kind:'app',app:row.id})),
  space:[{kind:'house',view:'decor'},{kind:'house',view:'clean'}],
  situations:[{kind:'incident-library'},...HOME_INCIDENT_PICKS.map(row=>({kind:'incident',id:row.id}))],
 };
 for(const id of DEFAULT_HOME_CARDS.filter(id=>id!=='calendar')){
  const element=renderCard(id,action=>opened.push(action)),doc=parseHTML(renderToStaticMarkup(element)).document;
  assert.equal(opened.length,0);assert.equal(doc.querySelector('article').getAttribute('data-home-moment'),id);
  assert.equal(doc.querySelectorAll('button').length,expected[id].length);
  for(const button of doc.querySelectorAll('button'))assert.equal(button.getAttribute('type'),'button');
  for(const img of doc.querySelectorAll('img')){assert.equal(img.getAttribute('alt'),'');assert.ok((await stat(new URL('../public'+img.getAttribute('src'),import.meta.url))).isFile());}
  for(const button of nodes(element,node=>node.type==='button'))button.props.onClick();
  assert.deepEqual(opened.splice(0),expected[id]);
 }
 const departure=parseHTML(renderToStaticMarkup(renderCard('departure'))).document;
 assert.deepEqual([...departure.querySelectorAll('[data-source-icon]')].map(node=>node.getAttribute('data-source-icon')),['pack','clothing','documents']);
 for(const row of HOME_INCIDENT_PICKS)assert.equal(row.title,INCIDENT_BY_ID[row.id].title);
});

test('the actual page callback preserves recipe IDs, native app roots, house views and incident records',()=>{
 const h=routingHarness();
 h.open({kind:'tasks'});assert.deepEqual(h.calls.at(-1),{kind:'app',args:['tasks']});
 h.open({kind:'membership',plan:'Pro'});assert.deepEqual(h.calls.at(-1),{kind:'membership',args:['plans','Pro']});
 h.open({kind:'bill'});assert.deepEqual(h.calls.at(-1),{kind:'app',args:['money','bill']});
 for(const tool of ['gift','repair']){h.open({kind:'tool',tool});assert.deepEqual(h.calls.at(-1),{kind:'tool',value:{kind:tool,owner:'owner-a'}});}
 for(const recipe of HOME_MEAL_PICKS){h.open({kind:'recipe',id:recipe.id});assert.deepEqual(h.calls.at(-1),{kind:'app',args:['meal',undefined,'recipes',undefined,{meal:{kind:'recipe',id:recipe.id}}]});}
 h.open({kind:'meal-library'});assert.deepEqual(h.calls.at(-1),{kind:'app',args:['meal',undefined,'recipes',undefined,{recipeFilter:'all'}]});
 for(const {id} of HOME_DEPARTURE_TOOLS){h.open({kind:'app',app:id});assert.deepEqual(h.calls.at(-1),{kind:'app',args:[id]});}
 for(const view of ['decor','clean']){h.open({kind:'house',view});assert.deepEqual(h.calls.at(-1),{kind:'app',args:['homecare',undefined,undefined,undefined,{houseView:view}]});}
 for(const row of HOME_INCIDENT_PICKS){h.open({kind:'incident',id:row.id});assert.equal(h.calls.at(-1).kind,'incident');assert.strictEqual(h.calls.at(-1).incident,INCIDENT_BY_ID[row.id]);}
 const count=h.calls.length;h.open({kind:'incident',id:'missing'});assert.equal(h.calls.length,count);
 h.open({kind:'incident-library'});assert.deepEqual(h.calls.at(-1),{kind:'app',args:['incident']});
 h.owner.current='owner-b';const currentCount=h.calls.length;
 for(const action of [{kind:'tasks'},{kind:'membership',plan:'Pro'},{kind:'bill'},{kind:'tool',tool:'gift'},{kind:'tool',tool:'repair'},{kind:'recipe',id:'com-trung'},{kind:'app',app:'pack'},{kind:'house',view:'clean'},{kind:'incident',id:'key'}])h.open(action);
 assert.equal(h.calls.length,currentCount);
});

test('the ten-card carousel keeps the original calendar and inert loop copies',()=>{
 const doc=parseHTML(renderToStaticMarkup(createElement(HomeHighlights,{active:true,ids:DEFAULT_HOME_CARDS,index:0,onIndexChange:()=>{},calendar:createElement('div',{'data-original-calendar':'yes'},'Original calendar'),onOpen:()=>{},renderAppIcon}))).document;
 const slides=doc.querySelectorAll('.widget-carousel-slide');assert.equal(slides.length,12);assert.equal(doc.querySelectorAll('[data-original-calendar]').length,2);
 assert.ok(slides[0].hasAttribute('inert'));assert.equal(slides[0].getAttribute('aria-hidden'),'true');assert.ok(slides[11].hasAttribute('inert'));assert.equal(slides[1].getAttribute('aria-hidden'),'false');
 const controls=doc.querySelector('.widget-carousel-footer');assert.equal(controls.querySelectorAll('button').length,2);
 assert.equal(controls.querySelector('select'),null);assert.equal(controls.querySelectorAll('.widget-carousel-mark').length,10);assert.equal(controls.querySelector('.widget-carousel-count').textContent,'01/10');
 assert.deepEqual([...controls.querySelectorAll('button')].map(button=>button.getAttribute('aria-label')),['Thẻ trước','Thẻ tiếp theo']);
});

test('page one reuses its native app glyphs, calendar and TaskHub navigation',async()=>{
 assert.match(source,/renderAppIcon=\{id=><AppGlyph app=\{appById\[id\]\} size="small"\/>\}/);
 assert.match(source,/calendar=\{renderCalendarWidget\(\)\}/);assert.match(source,/\[-3, -2, -1, 0, 1, 2, 3\]/);assert.match(source,/nextCalendarMark\(\{ reminders: life\.values\.diary\.reminders/);assert.match(source,/Mở Lịch nhỏ/);assert.match(source,/onOpen=\{openTaskHubLink\}/);
 const layout=await readFile(new URL('../app/layout.tsx',import.meta.url),'utf8'),css=await readFile(new URL('../app/home-highlights.css',import.meta.url),'utf8');assert.match(layout,/home-highlights\.css/);assert.match(css,/data-theme=dark/);assert.doesNotMatch(css,/calendar-widget/);
});


test('gift intentions and repair records retain their full details in the shared task store',()=>{
 const at=1792410000000;
 const gift=createHomeCardTask('gift',{...EMPTY_HOME_TOOL_DRAFT,recipient:'Bạn A',idea:'Một món tự tay làm',preferences:'Thích sổ tay',amount:'300.000',dueOn:'2026-10-25'},'gift-test',at);
 assert.equal(gift.source,'Chọn quà');assert.equal(gift.hub.stage,'intention');assert.equal(gift.dueOn,'2026-10-25');assert.match(gift.notes,/300\.000 đ/);assert.match(gift.notes,/Thích sổ tay/);
 const repair=createHomeCardTask('repair',{...EMPTY_HOME_TOOL_DRAFT,item:'Quạt bàn',issue:'Kêu khi chạy',shop:'Tiệm A',next:'Chờ sửa xong',amount:'120000'},'repair-test',at);
 assert.equal(repair.hub.stage,'waiting');assert.equal(repair.hub.waitingFor,'Tiệm A');assert.match(repair.notes,/Kêu khi chạy/);assert.match(repair.notes,/120\.000 đ/);
 const {items}=applyTaskAction(applyTaskAction([],{type:'save',item:gift}).items,{type:'save',item:repair});
 const records=normalizeRecords({'ttl-os-quick-captures':JSON.stringify(items)});const restored=JSON.parse(records['ttl-os-quick-captures']);assert.equal(restored.length,2);assert.deepEqual(restored.find(item=>item.id==='gift-test'),gift);assert.deepEqual(restored.find(item=>item.id==='repair-test'),repair);
 const reopened=applyTaskAction(restored,{type:'start',id:'gift-test',app:'tasks',at:at+1});assert.equal(reopened.items.find(item=>item.id==='gift-test').hub.stage,'doing');
});
test('invalid or incomplete home tool drafts are rejected before writing tasks',()=>{
 assert.throws(()=>createHomeCardTask('gift',{...EMPTY_HOME_TOOL_DRAFT},'x'),/Chọn một hướng/);
 assert.throws(()=>createHomeCardTask('repair',{...EMPTY_HOME_TOOL_DRAFT},'x'),/Ghi món đồ/);
 for(const amount of ['-20','NaN','1e8','300k','.','1,5','1.5','99999999999999999'])assert.throws(()=>createHomeCardTask('gift',{...EMPTY_HOME_TOOL_DRAFT,idea:'Sách',amount},'x'));
 assert.throws(()=>createHomeCardTask('repair',{...EMPTY_HOME_TOOL_DRAFT,item:'Quạt',dueOn:'2026-02-30'},'x'),/Mốc dự kiến/);
 assert.throws(()=>createHomeCardTask('repair',{...EMPTY_HOME_TOOL_DRAFT,item:'Quạt',next:'Không hợp lệ'},'x'),/Chọn bước/);
});
