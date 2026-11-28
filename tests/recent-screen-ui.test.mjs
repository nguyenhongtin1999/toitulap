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

test('RecentApps renders all retained cards, shows only the current owner screens and has no fabricated screen blocks',async()=>{
 const source=await readFile(new URL('../app/page.tsx',import.meta.url),'utf8'),tree=ts.createSourceFile('page.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 const component=tree.statements.find(node=>ts.isFunctionDeclaration(node)&&node.name?.text==='RecentApps');assert.ok(component);
 const library=tree.statements.find(node=>ts.isFunctionDeclaration(node)&&node.name?.text==='RecentAppLibrary');assert.ok(library);
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('recent-screen-ui-',runtime));
 try{
  const entry=dir+'/render.tsx',out=dir+'/render.mjs';
  await writeFile(entry,`import React,{useEffect,useRef,useState} from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {X,ChevronLeft,ChevronRight} from 'lucide-react';import {RecentScreenPreview} from '../../components/recent-screen-preview';
type MiniAppId=string;const appById=Object.fromEntries(Array.from({length:40},(_,i)=>['app-'+i,{id:'app-'+i,title:'Ứng dụng '+i,shortTitle:'App '+i,tone:'blue'}]));const AppGlyph=({app}:any)=><span data-app-icon={app.id}/>;
${library.getText(tree)}
${component.getText(tree)}
const recents=Object.keys(appById),screens=new Map(recents.slice(0,30).map((app,index)=>[app,{owner:index<20?'owner-a':'owner-b',app,theme:index%2?'dark':'light',root:{},css:'',width:390,height:602,cropTop:48,background:'#fff',scrolls:[]} ]));
export const html=renderToStaticMarkup(<RecentApps recents={recents} setRecents={()=>{}} onOpen={()=>{}} onClose={()=>{}} owner="owner-a" screens={screens as any}/>);
export const loadingHtml=renderToStaticMarkup(<RecentApps recents={recents} setRecents={()=>{}} onOpen={()=>{}} onClose={()=>{}} owner="owner-a" screens={screens as any} loading/>);
export const libraryHtml=renderToStaticMarkup(<RecentAppLibrary recents={recents} onOpen={()=>{}} onDismiss={()=>{}} onClear={()=>{}} onBack={()=>{}} onClose={()=>{}} owner="owner-a" screens={screens as any}/>);`);
  await build({entryPoints:[entry],outfile:out,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning'});
  const {html,libraryHtml,loadingHtml}=await import(pathToFileURL(out).href);assert.equal((html.match(/class="switcher-card /g)||[]).length,40);assert.equal((html.match(/class="recent-screen-preview"/g)||[]).length,20);assert.equal((html.match(/class="recent-screen-empty"/g)||[]).length,20);assert.match(html,/40 thẻ/);assert.doesNotMatch(html,/switcher-preview|Mang đủ, không mang thừa\.|Ba việc là đủ\.|<i><\/i>/);
  assert.match(loadingHtml,/Đang tải bản xem trước/);assert.doesNotMatch(loadingHtml,/Chưa có ảnh màn hình/);
  for(const markup of [html,libraryHtml]){
   const {document}=parseHTML(markup),frames=document.querySelectorAll('article');assert.equal(frames.length,40);
   for(let i=0;i<frames.length;i++){
    const frame=frames[i],preview=frame.querySelector('.recent-screen-preview');
    if(i<20){const theme=i%2?'dark':'light';assert.equal(frame.getAttribute('data-recent-theme'),theme);assert.equal(preview.getAttribute('data-recent-theme'),theme);assert.equal(preview.style.colorScheme,'only '+theme);}
    else {assert.equal(frame.hasAttribute('data-recent-theme'),false);assert.equal(preview,null);}
   }
  }
  assert.match(html,/Xem tất cả các trang/);assert.doesNotMatch(html,/Chạm để tiếp tục|switcher-actions|Đóng tất cả các trang/);
  assert.equal((libraryHtml.match(/class="recent-library-card"/g)||[]).length,40);assert.equal((libraryHtml.match(/class="recent-screen-preview"/g)||[]).length,20);assert.equal((libraryHtml.match(/class="recent-screen-empty"/g)||[]).length,20);assert.match(libraryHtml,/Trở về/);assert.match(libraryHtml,/Đóng tất cả các trang/);assert.doesNotMatch(libraryHtml,/switcher-card|switcher-open/);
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
  const h=createHarness(),order=[...h.recents()];let root=h.render();assert.equal(root.props.className,'system-overlay switcher-overlay');assert.equal(cards(root).length,40);assert.ok(find(root,'switcher-controls'));assert.equal(find(root,'recent-library-clear'),undefined);
  find(root,'recent-library-trigger').props.onClick();root=h.render();assert.equal(root.props.className,'system-overlay recent-library-overlay');assert.equal(cards(root).length,40);assert.ok(find(root,'recent-library-scroll'));assert.equal(find(root,'switcher-controls'),undefined);assert.deepEqual(h.recents(),order);
  for(const card of cards(root))assert.equal(card.props.onPointerDown,undefined);
  find(root,'recent-library-back').props.onClick();root=h.render();assert.equal(root.props.className,'system-overlay switcher-overlay');assert.deepEqual(h.recents(),order);
  find(root,'recent-library-trigger').props.onClick();root=h.render();const fifth=walk(root).filter(node=>node.props.className==='recent-library-open')[5];fifth.props.onClick();assert.deepEqual(h.opened,['app-5']);
  const dismiss=walk(root).find(node=>node.type==='button'&&node.props['aria-label']==='Đóng thẻ Ứng dụng 0');dismiss.props.onClick();root=h.render();assert.equal(h.recents().length,39);assert.equal(h.recents().includes('app-0'),false);assert.deepEqual(h.opened,['app-5']);
  find(root,'recent-library-clear').props.onClick();root=h.render();assert.deepEqual(h.recents(),[]);assert.equal(cards(root).length,0);assert.ok(find(root,'recent-library-empty'));find(root,'recent-library-back').props.onClick();root=h.render();assert.equal(root.props.className,'system-overlay switcher-overlay');assert.ok(find(root,'switcher-empty'));
  const keyboard=createHarness();root=keyboard.render();find(root,'recent-library-trigger').props.onClick();root=keyboard.render();root.props.onKeyDown({key:'Escape',preventDefault(){},stopPropagation(){}});root=keyboard.render();assert.equal(root.props.className,'system-overlay switcher-overlay');assert.equal(keyboard.closed(),0);
 }finally{await rm(dir,{recursive:true,force:true});}
});
