import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';
import ts from 'typescript';
import {parseHTML} from 'linkedom';

test('the visible app supplies the capture element and app identity; utility and lock screens do not',async()=>{
 const source=await readFile(new URL('../app/page.tsx',import.meta.url),'utf8'),tree=ts.createSourceFile('page.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),bound=[];
 const visit=node=>{if(ts.isJsxOpeningElement(node)&&node.attributes.properties.some(attribute=>ts.isJsxAttribute(attribute)&&attribute.name.text==='ref'&&attribute.initializer?.expression?.getText(tree)==='miniAppScreenRef'))bound.push(node);ts.forEachChild(node,visit);};visit(tree);
 assert.equal(bound.length,1);const app=bound[0];assert.equal(app.tagName.getText(tree),'section');
 const attrs=Object.fromEntries(app.attributes.properties.filter(ts.isJsxAttribute).map(attribute=>[attribute.name.text,attribute.initializer?.expression?.getText(tree)]));
 assert.equal(attrs['data-recent-app'],'activeApp');assert.equal(attrs.className,'`mini-app-screen app-${activeApp}`');
});

test('RecentApps mounts only the visible stack, the library only nearby cards, and both show only the current owner screens',async()=>{
 const source=await readFile(new URL('../app/page.tsx',import.meta.url),'utf8'),tree=ts.createSourceFile('page.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 const component=tree.statements.find(node=>ts.isFunctionDeclaration(node)&&node.name?.text==='RecentApps');assert.ok(component);
 const library=tree.statements.find(node=>ts.isFunctionDeclaration(node)&&node.name?.text==='RecentAppLibrary');assert.ok(library);
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('recent-screen-ui-',runtime));
 try{
  const entry=dir+'/render.tsx',out=dir+'/render.mjs';
  await writeFile(entry,`import React,{useEffect,useRef,useState} from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {X,ChevronLeft,ChevronRight} from 'lucide-react';import {RecentScreenPreview,RecentScreenBoundary} from '../../components/recent-screen-preview';
type MiniAppId=string;const appById=Object.fromEntries(Array.from({length:40},(_,i)=>['app-'+i,{id:'app-'+i,title:'Ứng dụng '+i,shortTitle:'App '+i,tone:'blue'}]));const AppGlyph=({app}:any)=><span data-app-icon={app.id}/>;
${library.getText(tree)}
${component.getText(tree)}
const recents=Object.keys(appById),screens=new Map(recents.slice(0,30).map((app,index)=>[app,{owner:index<20?'owner-a':'owner-b',app,theme:index%2?'dark':'light',root:{},css:'',width:390,height:602,cropTop:48,background:'#fff',scrolls:[]} ]));
const later=recents.slice(20),load=async()=>null;
export const html=renderToStaticMarkup(<RecentApps recents={recents} setRecents={()=>{}} onOpen={()=>{}} onClose={()=>{}} owner="owner-a" screens={screens as any}/>);
export const loadingHtml=renderToStaticMarkup(<RecentApps recents={later} setRecents={()=>{}} onOpen={()=>{}} onClose={()=>{}} owner="owner-a" screens={screens as any} loading/>);
export const lazyHtml=renderToStaticMarkup(<RecentApps recents={later} setRecents={()=>{}} onOpen={()=>{}} onClose={()=>{}} owner="owner-a" screens={screens as any} loadScreen={load}/>);
export const emptyHtml=renderToStaticMarkup(<RecentApps recents={later} setRecents={()=>{}} onOpen={()=>{}} onClose={()=>{}} owner="owner-a" screens={screens as any}/>);
export const libraryHtml=renderToStaticMarkup(<RecentAppLibrary recents={recents} onOpen={()=>{}} onDismiss={()=>{}} onClear={()=>{}} onBack={()=>{}} onClose={()=>{}} owner="owner-a" screens={screens as any}/>);
export function boundaryCheck(){let retried=0,reset:any=null;const boundary:any=new RecentScreenBoundary({fallback:(retry:()=>void)=>({retry}) as any,onRetry:()=>{retried++;},children:'screens'});boundary.setState=(state:any)=>{reset=state;};
 const healthy=boundary.render();boundary.state=RecentScreenBoundary.getDerivedStateFromError();const failed=boundary.render();failed.retry();
 const plain:any=new RecentScreenBoundary({fallback:'empty card',children:'screen'});plain.state={failed:true};return {healthy,retried,reset,plain:plain.render()};}`);
  await build({entryPoints:[entry],outfile:out,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning'});
  const {html,libraryHtml,loadingHtml,lazyHtml,emptyHtml,boundaryCheck}=await import(pathToFileURL(out).href);
  assert.deepEqual(boundaryCheck(),{healthy:'screens',retried:1,reset:{failed:false},plain:'empty card'});
  // The stack: four visible cards plus the last card waiting behind them, never all forty.
  assert.equal((html.match(/class="switcher-card /g)||[]).length,5);assert.equal((html.match(/class="recent-screen-preview"/g)||[]).length,4);assert.equal((html.match(/class="recent-screen-empty is-idle"/g)||[]).length,1);assert.match(html,/40 thẻ/);assert.doesNotMatch(html,/switcher-preview|Mang đủ, không mang thừa\.|Ba việc là đủ\.|<i><\/i>/);
  {
   const {document}=parseHTML(html),frames=[...document.querySelectorAll('article')];assert.deepEqual(frames.map(frame=>frame.getAttribute('class').match(/switcher-(\d+)/)[1]),['0','1','2','3','39']);
   for(const [i,frame] of frames.slice(0,4).entries()){const theme=i%2?'dark':'light',preview=frame.querySelector('.recent-screen-preview');assert.equal(frame.getAttribute('data-recent-theme'),theme);assert.equal(preview.getAttribute('data-recent-theme'),theme);assert.equal(preview.style.colorScheme,'only '+theme);assert.equal(frame.hasAttribute('inert'),false);}
   const back=frames[4];assert.match(back.getAttribute('class'),/\bis-back\b/);assert.equal(back.getAttribute('aria-hidden'),'true');assert.equal(back.hasAttribute('inert'),true);assert.equal(back.querySelector('.recent-screen-preview'),null);
  }
  assert.match(loadingHtml,/Đang tải bản xem trước/);assert.doesNotMatch(loadingHtml,/Chưa có ảnh màn hình/);
  assert.match(lazyHtml,/class="recent-screen-empty is-loading"/);assert.doesNotMatch(lazyHtml,/Chưa có ảnh màn hình/);
  assert.match(emptyHtml,/Chưa có ảnh màn hình/);assert.doesNotMatch(emptyHtml,/Đang tải bản xem trước|recent-screen-preview/);
  // The library lists every card, but only the first screenful mounts a preview until visibility is measured.
  {
   const {document}=parseHTML(libraryHtml),frames=document.querySelectorAll('article');assert.equal(frames.length,40);
   for(let i=0;i<frames.length;i++){
    const frame=frames[i],preview=frame.querySelector('.recent-screen-preview');assert.equal(frame.getAttribute('data-recent-id'),'app-'+i);
    if(i<20)assert.equal(frame.getAttribute('data-recent-theme'),i%2?'dark':'light');else assert.equal(frame.hasAttribute('data-recent-theme'),false);
    if(i<6){const theme=i%2?'dark':'light';assert.equal(preview.getAttribute('data-recent-theme'),theme);assert.equal(preview.style.colorScheme,'only '+theme);}
    else {assert.equal(preview,null);assert.ok(frame.querySelector('.recent-screen-empty.is-idle'));}
   }
  }
  assert.match(html,/Xem tất cả các trang/);assert.doesNotMatch(html,/Chạm để tiếp tục|switcher-actions|Đóng tất cả các trang/);
  assert.equal((libraryHtml.match(/class="recent-library-card"/g)||[]).length,40);assert.equal((libraryHtml.match(/class="recent-screen-preview"/g)||[]).length,6);assert.equal((libraryHtml.match(/class="recent-screen-empty is-idle"/g)||[]).length,34);assert.match(libraryHtml,/Trở về/);assert.match(libraryHtml,/Đóng tất cả các trang/);assert.doesNotMatch(libraryHtml,/switcher-card|switcher-open/);
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('the separate library opens and returns to the original stack, opens the right app and closes one or all cards',async()=>{
 const source=await readFile(new URL('../app/page.tsx',import.meta.url),'utf8'),tree=ts.createSourceFile('page.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 const components=['RecentAppLibrary','RecentApps'].map(name=>tree.statements.find(node=>ts.isFunctionDeclaration(node)&&node.name?.text===name).getText(tree)).join('\n');
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('recent-library-actions-',runtime));
 try{
  const entry=dir+'/actions.tsx',out=dir+'/actions.mjs';
  await writeFile(entry,`import React from 'react';import {X,ChevronLeft,ChevronRight} from 'lucide-react';import {RecentScreenPreview} from '../../components/recent-screen-preview';
type MiniAppId=string;const appById=Object.fromEntries(Array.from({length:40},(_,i)=>['app-'+i,{id:'app-'+i,title:'Ứng dụng '+i,shortTitle:'App '+i,tone:'blue'}]));const AppGlyph=({app}:any)=><span data-app-icon={app.id}/>;
export function createHarness(){let cursor=0;const stackSlots:any[]=[],librarySlots:any[]=[],opened:string[]=[];let slots=stackSlots,recents=Object.keys(appById),closed=0;const screens=new Map();
const useState=(initial:any)=>{const index=cursor++;if(!slots[index])slots[index]={value:initial};const store=slots;return [store[index].value,(action:any)=>{store[index].value=typeof action==='function'?action(store[index].value):action;}];};
const useRef=(initial:any)=>{const index=cursor++;if(!slots[index])slots[index]={current:initial};return slots[index];};const useEffect=()=>{};
${components}
return {opened,screens,recents:()=>recents,closed:()=>closed,render:()=>{slots=stackSlots;cursor=0;const root=RecentApps({recents,setRecents:(action:any)=>{recents=typeof action==='function'?action(recents):action;},onOpen:(id:string)=>opened.push(id),onClose:()=>{closed++;},owner:'owner-a',screens});if(root.type===RecentAppLibrary){slots=librarySlots;cursor=0;return RecentAppLibrary(root.props);}return root;}};}
`);
  await build({entryPoints:[entry],outfile:out,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning'});
  const {createHarness}=await import(pathToFileURL(out).href),walk=node=>Array.isArray(node)?node.flatMap(walk):node?.props?[node,...walk(node.props.children)]:[],find=(root,className)=>walk(root).find(node=>node.props.className===className),cards=root=>walk(root).filter(node=>node.type==='article');
  const h=createHarness(),order=[...h.recents()];let root=h.render();assert.equal(root.props.className,'system-overlay switcher-overlay');assert.equal(cards(root).length,5);assert.ok(find(root,'switcher-controls'));assert.equal(find(root,'recent-library-clear'),undefined);
  find(root,'recent-library-trigger').props.onClick();root=h.render();assert.equal(root.props.className,'system-overlay recent-library-overlay');assert.equal(cards(root).length,40);assert.ok(find(root,'recent-library-scroll'));assert.equal(find(root,'switcher-controls'),undefined);assert.deepEqual(h.recents(),order);
  for(const card of cards(root))assert.equal(card.props.onPointerDown,undefined);
  find(root,'recent-library-back').props.onClick();root=h.render();assert.equal(root.props.className,'system-overlay switcher-overlay');assert.deepEqual(h.recents(),order);
  find(root,'recent-library-trigger').props.onClick();root=h.render();const fifth=walk(root).filter(node=>node.props.className==='recent-library-open')[5];fifth.props.onClick();assert.deepEqual(h.opened,['app-5']);
  const dismiss=walk(root).find(node=>node.type==='button'&&node.props['aria-label']==='Đóng thẻ Ứng dụng 0');dismiss.props.onClick();root=h.render();assert.equal(h.recents().length,39);assert.equal(h.recents().includes('app-0'),false);assert.deepEqual(h.opened,['app-5']);
  find(root,'recent-library-clear').props.onClick();root=h.render();assert.deepEqual(h.recents(),[]);assert.equal(cards(root).length,0);assert.ok(find(root,'recent-library-empty'));find(root,'recent-library-back').props.onClick();root=h.render();assert.equal(root.props.className,'system-overlay switcher-overlay');assert.ok(find(root,'switcher-empty'));
  const keyboard=createHarness();root=keyboard.render();find(root,'recent-library-trigger').props.onClick();root=keyboard.render();root.props.onKeyDown({key:'Escape',preventDefault(){},stopPropagation(){}});root=keyboard.render();assert.equal(root.props.className,'system-overlay switcher-overlay');assert.equal(keyboard.closed(),0);
  // Cycling keeps the card that moves to (or comes from) the back mounted, so it still slides; hidden cards stay unbuilt.
  const stack=createHarness(),keys=root=>cards(root).map(card=>card.key);root=stack.render();assert.deepEqual(keys(root),['app-0','app-1','app-2','app-3','app-39']);
  const backToFront=walk(root).find(node=>node.props['aria-label']==='Đưa thẻ phía sau lên trước'),frontToBack=walk(root).find(node=>node.props['aria-label']==='Đưa thẻ phía trước ra sau');
  frontToBack.props.onClick();root=stack.render();assert.deepEqual(keys(root),['app-1','app-2','app-3','app-4','app-0']);assert.match(cards(root)[4].props.className,/switcher-39 is-back/);assert.equal(cards(root)[4].props.inert,true);
  backToFront.props.onClick();root=stack.render();assert.deepEqual(keys(root),['app-0','app-1','app-2','app-3','app-39']);assert.equal(cards(root)[0].props.inert,undefined);
  const previews=walk(root).filter(node=>node.props&&'active' in node.props&&'app' in node.props);assert.deepEqual(previews.map(node=>[node.props.app,node.props.active]),[['app-0',true],['app-1',true],['app-2',true],['app-3',true],['app-39',false]]);
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('opening the app no longer rebuilds every saved screen, and a failing switcher cannot blank the whole app',async()=>{
 const source=await readFile(new URL('../app/page.tsx',import.meta.url),'utf8');
 assert.doesNotMatch(source,/recentScreenStore\.list\(|mergeStoredRecentScreens/);
 assert.match(source,/const loadRecentScreen=useCallback<LoadRecentScreen>\(\(app\)=>\{\s*const cache=recentScreenCache\.current;\s*return loadStoredRecentScreen\(cache,app,/);
 assert.match(source,/<RecentScreenBoundary onRetry=\{\(\) => recentScreenCache\.current\.screens\.clear\(\)\} fallback=\{\(retry\) => <RecentAppsUnavailable onRetry=\{retry\} onClose=\{\(\) => setOverlay\(null\)\} \/>\}>\s*<RecentApps [^\n]*loadScreen=\{loadRecentScreen\}/);
 assert.match(source,/<div className="recent-apps-unavailable" role="alert"><strong>Chưa hiện được các trang gần đây<\/strong><span>Ứng dụng và dữ liệu của bạn vẫn bình thường\.<\/span><button onClick=\{onRetry\}>Thử lại<\/button>/);
 const css=await readFile(new URL('../app/globals.css',import.meta.url),'utf8');assert.match(css,/\.switcher-card\.is-back > \* \{ visibility: hidden; \}/);assert.match(css,/\.recent-screen-empty\.is-loading > \* \{ animation: recent-screen-wait 1ms linear 500ms both; \}/);
});
