import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {IDBFactory} from 'fake-indexeddb';
import {createRecentScreenStore,serializeRecentScreen,restoreRecentScreen,mergeStoredRecentScreens,persistRecentScreen} from '../lib/recent-screen-persistence.ts';
import {createRecentScreenCache,mountRecentScreen} from '../lib/recent-screen.ts';
import {watchRecentScreen} from '../lib/recent-screen-lifecycle.ts';

function fixture(owner='owner-a',app='documents'){
 const {document:doc}=parseHTML('<html><body><section data-recent-app="'+app+'" data-recent-node="1"><div data-recent-node="2"><h2>Phiếu khám đang chuẩn bị</h2><input type="text" value="Cũ"><input type="checkbox"><input type="password" value="secret"><textarea>Cũ</textarea><select><option>A</option><option>B</option></select><canvas width="120" height="80"></canvas><svg><defs><linearGradient id="own-gradient"></linearGradient></defs><path fill="url(#own-gradient)"></path></svg></div></section></body></html>');
 const root=doc.querySelector('section'),scroll=root.querySelector('div'),inputs=root.querySelectorAll('input');
 Object.defineProperty(inputs[0],'value',{value:'Bản vừa nhập',writable:true});inputs[1].checked=true;inputs[1].indeterminate=true;inputs[2].value='password-never-store';root.querySelector('textarea').value='Nội dung mới đang đọc';
 root.querySelectorAll('option')[1].selected=true;root.querySelector('canvas').toDataURL=()=> 'data:image/webp;base64,AQID';
 return {doc,root,screen:{owner,app,theme:'light',root,css:'[data-recent-node="1"]::before{content:"✓";color:green}',width:390,height:602,cropTop:48,background:'#f8f9fd',scrolls:[{node:scroll,top:420,left:36}]}};
}

test('a real serialized DOM survives a fresh document with form state, media pixels, SVG and scrolls',()=>{
 const f=fixture(),record=serializeRecentScreen(f.screen);assert.ok(record);assert.doesNotMatch(record.html,/password-never-store|secret/);assert.match(record.html,/data:image\/webp;base64,AQID/);assert.match(record.html,/Bản vừa nhập/);
 const next=fixture().doc,restored=restoreRecentScreen(JSON.parse(JSON.stringify(record)),next,'owner-a','documents');assert.ok(restored);assert.notEqual(restored.root,f.root);assert.equal(restored.root.ownerDocument,next);assert.match(restored.root.textContent,/Phiếu khám đang chuẩn bị|Nội dung mới đang đọc/);
 const inputs=restored.root.querySelectorAll('input');assert.equal(inputs[0].getAttribute('value'),'Bản vừa nhập');assert.equal(inputs[1].checked,true);assert.equal(inputs[1].indeterminate,true);assert.equal(inputs[0].readOnly,true);assert.equal(inputs[2].getAttribute('value'),'••••••••');assert.equal(restored.root.querySelector('option[selected]').textContent,'B');assert.equal(restored.root.querySelector('path').getAttribute('fill'),'url(#own-gradient)');assert.equal(restored.root.inert,true);
 const host=next.createElement('div');Object.defineProperties(host,{clientWidth:{value:195},clientHeight:{value:301}});const stop=mountRecentScreen(host,restored);assert.equal(host.shadowRoot.children[1].style.transform,'scale(0.5)');assert.equal(restored.scrolls[0].node.scrollTop,420);assert.equal(restored.scrolls[0].node.scrollLeft,36);stop();
});

test('restoring revalidates identity and strips executable, embedded and event content',()=>{
 const f=fixture(),record=serializeRecentScreen(f.screen);record.html=record.html.replace('</section>','<script>unsafe()</script><iframe src="https://bad.test"></iframe><img src="javascript:unsafe()" onerror="unsafe()"><a href="javascript:unsafe()">link</a><svg><animate attributeName="x" values="0;9"></animate></svg></section>');
 const restored=restoreRecentScreen(record,f.doc,'owner-a','documents');assert.ok(restored);assert.equal(restored.root.querySelector('script,iframe,animate,[onerror]'),null);assert.equal(restored.root.querySelector('a').hasAttribute('href'),false);assert.equal([...restored.root.querySelectorAll('img')].some(img=>img.getAttribute('src')?.startsWith('javascript:')),false);
 assert.equal(restoreRecentScreen(record,f.doc,'owner-b','documents'),null);assert.equal(restoreRecentScreen(record,f.doc,'owner-a','health'),null);assert.equal(restoreRecentScreen({...record,version:99},f.doc,'owner-a','documents'),null);assert.equal(restoreRecentScreen({...record,css:'@import "https://bad.test/style.css";'},f.doc,'owner-a','documents'),null);
});

test('IndexedDB reopens across store instances, retains all apps and isolates owners',async()=>{
 const idb=new IDBFactory(),store=createRecentScreenStore(()=>idb),record=serializeRecentScreen(fixture().screen);
 for(let i=0;i<35;i++)await store.write({...record,app:'app-'+i,html:record.html.replace('data-recent-app="documents"','data-recent-app="app-'+i+'"')});
 await store.write({...record,owner:'owner-b'});await store.close();
 const reopened=createRecentScreenStore(()=>idb);assert.equal((await reopened.list('owner-a')).length,35);assert.equal((await reopened.list('owner-b')).length,1);assert.equal((await reopened.list('guest')).length,0);
 const saved=(await reopened.list('owner-a'))[8];assert.ok(restoreRecentScreen(saved,fixture().doc,'owner-a',saved.app));await reopened.close();
});

test('queued saves cannot resurrect closed cards or close-all; other accounts are untouched',async()=>{
 const idb=new IDBFactory(),store=createRecentScreenStore(()=>idb),record=serializeRecentScreen(fixture().screen);
 const first=store.write(record),other=store.write({...record,owner:'owner-b'}),close=store.retain('owner-a',new Set());await Promise.all([first,other,close]);assert.deepEqual(await store.list('owner-a'),[]);assert.equal((await store.list('owner-b')).length,1);
 await store.write(record);await store.write({...record,app:'health'});await store.retain('owner-a',new Set(['documents']));assert.deepEqual((await store.list('owner-a')).map(r=>r.app),['documents']);
 await assert.rejects(store.write({...record,version:2}));assert.equal((await store.list('owner-a')).length,1);await store.close();
 const reopened=createRecentScreenStore(()=>idb);assert.equal((await reopened.list('owner-a')).length,1);await reopened.retain('owner-a',new Set());await reopened.close();const again=createRecentScreenStore(()=>idb);assert.deepEqual(await again.list('owner-a'),[]);assert.equal((await again.list('owner-b')).length,1);await again.close();
});

test('late restoration cannot replace a newer screen or bring back a card closed while loading',()=>{
 const f=fixture(),record=serializeRecentScreen(f.screen),cache=createRecentScreenCache('owner-a');cache.screens.set('documents',f.screen);mergeStoredRecentScreens(cache,[record],new Set(['documents']),f.doc);assert.equal(cache.screens.get('documents'),f.screen);
 const empty=createRecentScreenCache('owner-a');mergeStoredRecentScreens(empty,[record],new Set(),f.doc);assert.equal(empty.screens.size,0);mergeStoredRecentScreens(empty,[{...record,owner:'owner-b'}],new Set(['documents']),f.doc);assert.equal(empty.screens.size,0);mergeStoredRecentScreens(empty,[record],new Set(['documents']),f.doc);assert.equal(empty.screens.size,1);
});

test('storage unavailability does not break the live preview or navigation',async()=>{
 const f=fixture(),unavailable=createRecentScreenStore(()=>undefined);assert.equal(await persistRecentScreen(f.screen,unavailable),false);assert.match(f.root.textContent,/Phiếu khám/);assert.equal(f.screen.scrolls[0].top,420);
});

test('stored light/dark screens retain their captured appearance after reopening under the opposite theme',async()=>{
 for(const theme of ['light','dark']){
  const f=fixture(),idb=new IDBFactory(),store=createRecentScreenStore(()=>idb);
  f.screen.theme=theme;f.screen.background=theme==='dark'?'#11151f':'#f8f9fd';f.root.style.setProperty('--ink',theme==='dark'?'#f4f6ff':'#111318');f.root.style.setProperty('color-scheme','only '+theme);
  const record=serializeRecentScreen(f.screen);assert.equal(record.theme,theme);await store.write(record);await store.close();
  const reopened=createRecentScreenStore(()=>idb),next=fixture().doc;next.documentElement.setAttribute('data-theme',theme==='light'?'dark':'light');next.documentElement.style.setProperty('--ink','opposite-palette');
  const restored=restoreRecentScreen((await reopened.list('owner-a'))[0],next,'owner-a','documents');assert.equal(restored.theme,theme);assert.equal(restored.root.style.getPropertyValue('--ink'),f.root.style.getPropertyValue('--ink'));assert.equal(restored.root.style.getPropertyValue('color-scheme'),'only '+theme);
  const host=next.createElement('div');Object.defineProperties(host,{clientWidth:{value:195},clientHeight:{value:301}});const stop=mountRecentScreen(host,restored);assert.equal(host.shadowRoot.children[1].style.colorScheme,'only '+theme);stop();await reopened.close();
 }
});

test('legacy saved previews migrate without being cleared or inheriting the new document theme',()=>{
 for(const [scheme,background,expected] of [['dark','#f8f9fd','dark'],['light','#11151f','light'],['normal','#11151f','dark'],['normal','#f8f9fd','light']]){
  const f=fixture(),record=serializeRecentScreen(f.screen);delete record.theme;record.background=background;record.html=record.html.replace('data-recent-node="1"','data-recent-node="1" style="color-scheme:'+scheme+'"');f.doc.documentElement.setAttribute('data-theme',expected==='light'?'dark':'light');
  const restored=restoreRecentScreen(record,f.doc,'owner-a','documents');assert.ok(restored);assert.equal(restored.theme,expected);assert.equal(restored.root.style.getPropertyValue('color-scheme'),'only '+expected);assert.match(restored.root.textContent,/Phiếu khám/);assert.equal(restored.scrolls[0].top,420);assert.equal(serializeRecentScreen(restored).theme,expected);
 }
 const f=fixture();assert.equal(restoreRecentScreen({...serializeRecentScreen(f.screen),theme:'auto'},f.doc,'owner-a','documents'),null);
});

test('restored legacy controls use the app border reset while explicit saved borders still take precedence',()=>{
 const f=fixture(),button=f.doc.createElement('button');button.textContent='Công cụ';button.style.setProperty('border-left-width','1px');button.style.setProperty('border-left-style','solid');button.style.setProperty('border-left-color','rgb(98, 93, 113)');f.root.appendChild(button);
 const record=serializeRecentScreen(f.screen);delete record.theme;const next=fixture().doc,restored=restoreRecentScreen(record,next,'owner-a','documents'),host=next.createElement('div');Object.defineProperties(host,{clientWidth:{value:195},clientHeight:{value:301}});
 const stop=mountRecentScreen(host,restored),style=host.shadowRoot.querySelector('style').textContent,saved=restored.root.querySelector('button');assert.match(style,/:where\(button,input,textarea,select,fieldset\)\{border:0 solid transparent;\}/);assert.doesNotMatch(style,/border:[^;}]*!important/);assert.equal(saved.style.getPropertyValue('border-left-width'),'1px');assert.equal(saved.style.getPropertyValue('border-left-style'),'solid');assert.equal(saved.style.getPropertyValue('border-left-color'),'rgb(98, 93, 113)');stop();
});

test('a theme change on the shell or document schedules a fresh settled screen without editing the app',t=>{
 t.mock.timers.enable({apis:['setTimeout']});const doc=new EventTarget(),win=new EventTarget(),source=new EventTarget(),shell={parentElement:{parentElement:null}},observed=[];let mutation,theme='light';const saved=[];
 win.MutationObserver=class{constructor(callback){mutation=callback;}observe(node,options){observed.push({node,options});}disconnect(){}};doc.defaultView=win;source.ownerDocument=doc;source.isConnected=true;source.parentElement=shell;
 const stop=watchRecentScreen(source,()=>saved.push(theme));t.mock.timers.tick(450);assert.deepEqual(saved,['light']);assert.equal(observed[1].node,shell);assert.equal(observed[2].node,shell.parentElement);assert.ok(observed.slice(1).every(({options})=>options.attributes&&options.attributeFilter.includes('data-theme')));
 theme='dark';mutation([{target:shell,attributeName:'data-theme'}]);t.mock.timers.tick(449);assert.deepEqual(saved,['light']);t.mock.timers.tick(1);assert.deepEqual(saved,['light','dark']);
 theme='light';mutation([{target:shell.parentElement,attributeName:'style'}]);t.mock.timers.tick(450);assert.deepEqual(saved,['light','dark','light']);stop();
});

test('visible changes save early, repeated changes have a deadline, hiding flushes and teardown cancels',t=>{
 t.mock.timers.enable({apis:['setTimeout']});const doc=new EventTarget(),win=new EventTarget(),source=new EventTarget();let mutation,disconnected=false,count=0;
 win.MutationObserver=class{constructor(callback){mutation=callback;}observe(){}disconnect(){disconnected=true;}};doc.defaultView=win;doc.visibilityState='visible';source.ownerDocument=doc;source.isConnected=true;
 const stop=watchRecentScreen(source,()=>{count++;});t.mock.timers.tick(450);assert.equal(count,1);
 for(let i=0;i<5;i++){mutation();t.mock.timers.tick(400);}assert.equal(count,2);
 source.dispatchEvent(new Event('scroll'));t.mock.timers.tick(200);doc.visibilityState='hidden';doc.dispatchEvent(new Event('visibilitychange'));assert.equal(count,3);win.dispatchEvent(new Event('pagehide'));assert.equal(count,4);
 source.isConnected=false;source.dispatchEvent(new Event('input'));t.mock.timers.tick(450);assert.equal(count,4);source.isConnected=true;stop();assert.equal(disconnected,true);source.dispatchEvent(new Event('change'));t.mock.timers.tick(2500);assert.equal(count,4);
});
