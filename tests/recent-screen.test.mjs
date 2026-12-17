import test from 'node:test';
import assert from 'node:assert/strict';
import {captureRecentScreen,createRecentScreenCache,keepRecentScreen,rememberRecentScreen,mountRecentScreen,resolveRecentScreenTheme,RECENT_SCREEN_MEMORY_LIMIT} from '../lib/recent-screen.ts';

class Style{
 values=new Map();
 constructor(values={}){for(const [key,value] of Object.entries(values))this.setProperty(key,value);}
 setProperty(key,value,priority=''){this.values.set(key,{value,priority});this[key.replace(/-([a-z])/g,(_,c)=>c.toUpperCase())]=value;}
 getPropertyValue(key){return this.values.get(key)?.value||'';}
 get length(){return this.values.size;}
 item(index){return [...this.values.keys()][index]||'';}
 get cssText(){return [...this.values].map(([key,{value,priority}])=>key+':'+value+(priority?'!'+priority:'')+';').join('');}
}
class Text{
 nodeType=3;
 constructor(text){this.textContent=text;}
}
class Element{
 nodeType=1;childNodes=[];attrs=new Map();style=new Style();dataset={};scrollTop=0;scrollLeft=0;clientWidth=390;clientHeight=650;isConnected=true;offsetTop=0;
 constructor(tag,doc){this.localName=tag;this.ownerDocument=doc;this.computed=new Style({display:'block',visibility:'visible',width:'390px',height:'650px',color:'rgb(20, 20, 20)','background-color':'rgba(0, 0, 0, 0)'});this.rect={top:0,left:0,right:390,bottom:650,width:390,height:650};}
 get children(){return this.childNodes.filter(node=>node.nodeType===1);}
 get attributes(){return [...this.attrs].map(([name,value])=>({name,value}));}
 get textContent(){return this._text??this.childNodes.map(node=>node.textContent).join('');}
 set textContent(value){this._text=value;this.childNodes=[];}
 setAttribute(name,value){this.attrs.set(name,String(value));if(name==='data-recent-app')this.dataset.recentApp=value;}
 getAttribute(name){return this.attrs.get(name)??null;}
 hasAttribute(name){return this.attrs.has(name);}
 removeAttribute(name){this.attrs.delete(name);}
 appendChild(node){if(node.parentNode)node.parentNode.childNodes=node.parentNode.childNodes.filter(child=>child!==node);this.childNodes.push(node);node.parentNode=this;return node;}
 replaceChildren(...nodes){for(const child of this.childNodes)child.parentNode=null;this.childNodes=[];for(const node of nodes)this.appendChild(node);}
 closest(selector){if(selector==='[inert]'&&(this.blocked||this.inert))return this;if(selector==='[data-theme]'&&this.attrs.has('data-theme'))return this;return this.parentNode?.closest?.(selector)||null;}
 querySelector(selector){return this.children.find(child=>selector==='.mini-app-header'&&child.attrs.get('class')==='mini-app-header')||this.children.map(child=>child.querySelector(selector)).find(Boolean)||null;}
 getBoundingClientRect(){return this.rect;}
 cloneNode(){const clone=new Element(this.localName,this.ownerDocument);clone.attrs=new Map(this.attrs);clone.dataset={...this.dataset};clone.type=this.type;clone.value=this.value;clone.checked=this.checked;return clone;}
 attachShadow(){this.shadowRoot=new Element('shadow-root',this.ownerDocument);return this.shadowRoot;}
 getContext(){return {drawImage:(...args)=>{this.drawn=args;}};}
}
function fixture(){
 const listeners=new Map(),resizers=[];
 const win={getComputedStyle:(node,pseudo)=>pseudo?node.pseudos?.[pseudo]||new Style({content:'none'}):node.computed,addEventListener:(event,fn)=>listeners.set(event,fn),removeEventListener:event=>listeners.delete(event),ResizeObserver:class{constructor(fn){this.fn=fn;resizers.push(this);}observe(node){this.node=node;}disconnect(){this.disconnected=true;}}};
 const doc={baseURI:'https://example.test/app',defaultView:win,createElement:tag=>new Element(tag,doc),createTextNode:text=>new Text(text)};
 const source=doc.createElement('section');source.setAttribute('data-recent-app','documents');
 const header=doc.createElement('header');header.setAttribute('class','mini-app-header');header.offsetTop=48;source.appendChild(header);
 const scroll=doc.createElement('div');scroll.scrollTop=420;scroll.scrollLeft=36;scroll.computed.setProperty('overflow-y','auto');source.appendChild(scroll);
 const title=doc.createElement('h2');title.appendChild(new Text('Hồ sơ đã mở của mình'));scroll.appendChild(title);
 return {doc,win,source,scroll,title,listeners,resizers};
}
const all=node=>[node,...(node.childNodes||[]).flatMap(all)];

test('a preview freezes the real content, current input values, pseudo art and every scroll position without changing its source',()=>{
 const f=fixture(),input=f.doc.createElement('input'),password=f.doc.createElement('input'),area=f.doc.createElement('textarea'),select=f.doc.createElement('select');
 input.type='checkbox';input.checked=true;input.indeterminate=true;input.value='Bản đang nhập';input.setAttribute('onclick','unsafe()');input.setAttribute('autofocus','');
 password.type='password';password.value='do-not-retain-this';password.setAttribute('value',password.value);area.value='Nội dung mới chưa lưu';select.selectedIndex=2;
 f.scroll.appendChild(input);f.scroll.appendChild(password);f.scroll.appendChild(area);f.scroll.appendChild(select);
 f.title.pseudos={'::before':new Style({content:'"✓"',display:'block',color:'rgb(0, 150, 0)'})};f.title.computed.setProperty('fill','url("https://example.test/app#own-gradient")');
 const snapshot=captureRecentScreen(f.source,'owner-a','documents');assert.ok(snapshot);assert.equal(snapshot.width,390);assert.equal(snapshot.height,602);assert.equal(snapshot.cropTop,48);
 assert.match(snapshot.root.textContent,/Hồ sơ đã mở của mình/);assert.notEqual(snapshot.root,f.source);assert.equal(snapshot.root.inert,true);assert.equal(snapshot.root.getAttribute('aria-hidden'),'true');
 const inputs=all(snapshot.root).filter(node=>node.localName==='input');assert.equal(inputs[0].value,'Bản đang nhập');assert.equal(inputs[0].checked,true);assert.equal(inputs[0].indeterminate,true);assert.equal(inputs[0].readOnly,true);assert.equal(inputs[0].autocomplete,'off');assert.equal(inputs[0].getAttribute('onclick'),null);assert.equal(inputs[0].getAttribute('autofocus'),null);assert.equal(inputs[1].value,'••••••••');assert.equal(inputs[1].getAttribute('value'),null);
 assert.equal(all(snapshot.root).find(node=>node.localName==='textarea').value,'Nội dung mới chưa lưu');assert.equal(all(snapshot.root).find(node=>node.localName==='select').selectedIndex,2);
 assert.match(snapshot.css,/::before/);assert.match(snapshot.css,/rgb\(0, 150, 0\)/);assert.equal(all(snapshot.root).find(node=>node.localName==='h2').style.fill,'url("#own-gradient")');assert.equal(snapshot.scrolls[0].top,420);assert.equal(snapshot.scrolls[0].left,36);
 f.title.textContent='Bản mới sau khi chụp';input.value='Giá trị mới';assert.match(snapshot.root.textContent,/Hồ sơ đã mở của mình/);assert.equal(inputs[0].value,'Bản đang nhập');assert.equal(f.scroll.scrollTop,420);assert.equal(password.value,'do-not-retain-this');
});
test('offscreen and hidden content is reduced to layout spacers; executable or embedded content is never mounted',()=>{
 const f=fixture(),offscreen=f.doc.createElement('article'),hidden=f.doc.createElement('div');
 offscreen.rect={top:1400,bottom:1600,left:0,right:390,width:390,height:200};offscreen.appendChild(new Text('Offscreen content'));hidden.computed.setProperty('display','none');hidden.appendChild(new Text('Hidden content'));
 f.scroll.appendChild(offscreen);f.scroll.appendChild(hidden);
 for(const tag of ['script','iframe','style','audio']){const node=f.doc.createElement(tag);node.appendChild(new Text('Executable content'));f.scroll.appendChild(node);}
 const snapshot=captureRecentScreen(f.source,'owner-a','documents');assert.ok(snapshot);assert.doesNotMatch(snapshot.root.textContent,/Offscreen content|Hidden content|Executable content/);assert.equal(all(snapshot.root).filter(node=>['script','iframe','style','audio'].includes(node.localName)).length,0);
});
test('canvas, video and temporary image pixels survive app teardown without exporting data or restarting media',()=>{
 const f=fixture();for(const tag of ['canvas','video','img']){const media=f.doc.createElement(tag);media.width=800;media.height=600;if(tag==='img')media.src='blob:temporary-cover';f.scroll.appendChild(media);}
 const snapshot=captureRecentScreen(f.source,'owner-a','documents'),canvases=all(snapshot.root).filter(node=>node.localName==='canvas');assert.equal(canvases.length,3);for(const canvas of canvases){assert.ok(canvas.drawn);assert.ok(canvas.width<=1024);assert.ok(canvas.height<=1024);}assert.equal(all(snapshot.root).some(node=>node.localName==='video'),false);
});
test('snapshots are owner scoped, memory keeps only the most recently used screens, and invalid captures retain the previous good screen',()=>{
 const f=fixture(),cache=createRecentScreenCache('owner-a');rememberRecentScreen(cache,'owner-b','documents',f.source);assert.equal(cache.screens.size,0);
 rememberRecentScreen(cache,'owner-a','documents',f.source);const previous=cache.screens.get('documents');assert.ok(previous);
 f.source.isConnected=false;rememberRecentScreen(cache,'owner-a','documents',f.source);assert.equal(cache.screens.get('documents'),previous);f.source.isConnected=true;
 for(let i=0;i<40;i++){const app='app-'+i;f.source.dataset.recentApp=app;rememberRecentScreen(cache,'owner-a',app,f.source);}
 assert.equal(RECENT_SCREEN_MEMORY_LIMIT,10);assert.equal(cache.screens.size,10);assert.deepEqual([...cache.screens.keys()],Array.from({length:10},(_,i)=>'app-'+(30+i)));
 // Showing an older screen again keeps it ahead of newer screens nobody looked at.
 keepRecentScreen(cache,'app-30',cache.screens.get('app-30'));f.source.dataset.recentApp='app-40';rememberRecentScreen(cache,'owner-a','app-40',f.source);
 assert.equal(cache.screens.has('app-30'),true);assert.equal(cache.screens.has('app-31'),false);assert.equal(cache.screens.size,10);
 assert.equal(captureRecentScreen(f.source,'owner-a','wrong-app'),null);
 const next=createRecentScreenCache('owner-b');assert.equal(next.screens.size,0);assert.notEqual(next.screens,cache.screens);assert.equal(next.loads.size,0);
});
test('media pixels become an encoded image and each temporary drawing surface is released at once',()=>{
 const f=fixture();for(const tag of ['canvas','video','img']){const media=f.doc.createElement(tag);media.width=800;media.height=600;if(tag==='img')media.src='blob:temporary-cover';f.scroll.appendChild(media);}
 const surfaces=[],create=f.doc.createElement;f.doc.createElement=tag=>{const node=create(tag);if(tag==='canvas'){node.toDataURL=(type,quality)=>{node.encoded=[type,quality];return 'data:image/webp;base64,AQID';};surfaces.push(node);}return node;};
 const snapshot=captureRecentScreen(f.source,'owner-a','documents'),nodes=all(snapshot.root);
 assert.equal(nodes.some(node=>['canvas','video'].includes(node.localName)),false);
 const images=nodes.filter(node=>node.localName==='img');assert.equal(images.length,3);for(const image of images){assert.equal(image.src,'data:image/webp;base64,AQID');assert.equal(image.alt,'');assert.equal(image.style.getPropertyValue('animation'),'none');}
 assert.equal(surfaces.length,3);for(const surface of surfaces){assert.ok(surface.drawn);assert.deepEqual(surface.encoded,['image/webp',.86]);assert.equal(surface.width,0);assert.equal(surface.height,0);}
});
test('frozen screens never keep live scroll areas but still show the scrolled position',()=>{
 const f=fixture(),rail=f.doc.createElement('div');rail.scrollLeft=120;rail.computed.setProperty('overflow','scroll hidden');rail.computed.setProperty('overflow-x','scroll');rail.computed.setProperty('overflow-y','hidden');rail.computed.setProperty('overflow-wrap','anywhere');f.scroll.appendChild(rail);
 f.scroll.computed.setProperty('overflow','hidden auto');f.scroll.computed.setProperty('overflow-x','hidden');
 const snapshot=captureRecentScreen(f.source,'owner-a','documents'),scroll=snapshot.scrolls.find(item=>item.top===420).node,capturedRail=snapshot.scrolls.find(item=>item.left===120).node;
 assert.equal(scroll.style.getPropertyValue('overflow'),'hidden hidden');assert.equal(scroll.style.getPropertyValue('overflow-y'),'hidden');assert.equal(capturedRail.style.getPropertyValue('overflow-x'),'hidden');assert.equal(capturedRail.style.getPropertyValue('overflow-wrap'),'anywhere');
 const host=f.doc.createElement('div');host.clientWidth=195;host.clientHeight=301;const stop=mountRecentScreen(host,snapshot);
 assert.equal(scroll.scrollTop,420);assert.equal(capturedRail.scrollLeft,120);
 const css=host.shadowRoot.children[0].textContent;assert.match(css,/\*,\*::before,\*::after\{-webkit-backdrop-filter:none!important;backdrop-filter:none!important;\}/);stop();
});
test('confirming an exit still captures the app while its dialog has made the underlay inert',()=>{
 const f=fixture(),underlay=f.doc.createElement('main'),cache=createRecentScreenCache('owner-a');
 underlay.inert=true;underlay.appendChild(f.source);
 rememberRecentScreen(cache,'owner-a','documents',f.source);
 const snapshot=cache.screens.get('documents');assert.ok(snapshot);assert.match(snapshot.root.textContent,/Hồ sơ đã mở của mình/);
 assert.equal(underlay.inert,true);assert.equal(f.source.isConnected,true);assert.equal(f.scroll.scrollTop,420);
});
test('isolated previews restore scrolls, fit without distortion, resize and clean up before another card owns the host',()=>{
 const f=fixture(),snapshot=captureRecentScreen(f.source,'owner-a','documents'),host=f.doc.createElement('div');host.clientWidth=195;host.clientHeight=301;
 const stop=mountRecentScreen(host,snapshot),stage=host.shadowRoot.children[1];assert.equal(stage.style.transform,'scale(0.5)');assert.equal(stage.inert,true);assert.equal(snapshot.scrolls[0].node.scrollTop,420);assert.equal(snapshot.scrolls[0].node.scrollLeft,36);assert.equal(stage.children[0],snapshot.root);
 host.clientWidth=390;host.clientHeight=602;f.resizers[0].fn();assert.equal(stage.style.transform,'scale(1)');stop();assert.equal(host.shadowRoot.childNodes.length,0);assert.equal(f.resizers[0].disconnected,true);assert.equal(f.listeners.size,0);
 const reopened=mountRecentScreen(host,snapshot);assert.equal(host.shadowRoot.children[1].children[0],snapshot.root);reopened();
});

test('light and dark captures pin their own palette, SVG paints, native controls and placeholders in the opposite theme',()=>{
 for(const theme of ['light','dark']){
  const f=fixture(),shell=f.doc.createElement('main'),host=f.doc.createElement('div'),ink=theme==='dark'?'rgb(244, 246, 255)':'rgb(17, 19, 24)',localInk='rgb(20, 80, 180)';
  shell.setAttribute('data-theme',theme);shell.appendChild(f.source);
  for(const node of [f.source,f.scroll,f.title]){node.computed.setProperty('--ink',ink);node.computed.setProperty('color',ink);node.computed.setProperty('color-scheme',theme);}
  const input=f.doc.createElement('input');input.type='checkbox';input.setAttribute('placeholder','Điền nội dung');input.computed.setProperty('accent-color',localInk);input.computed.setProperty('color-scheme','light');input.pseudos={'::placeholder':new Style({content:'normal',display:'inline',color:localInk})};f.scroll.appendChild(input);
  const svg=f.doc.createElement('svg'),stop=f.doc.createElement('stop');stop.setAttribute('stop-color','var(--ink)');stop.computed.setProperty('--ink',localInk);stop.computed.setProperty('stop-color',localInk);stop.computed.setProperty('stop-opacity','.65');svg.appendChild(stop);f.scroll.appendChild(svg);
  const snapshot=captureRecentScreen(f.source,'owner-a','documents');assert.ok(snapshot);assert.equal(snapshot.theme,theme);assert.equal(snapshot.root.getAttribute('data-recent-theme'),theme);assert.equal(snapshot.root.style.colorScheme,'only '+theme);assert.equal(snapshot.background,theme==='dark'?'#11151f':'#f8f9fd');
  assert.equal(snapshot.root.style.getPropertyValue('--ink'),ink);assert.equal(all(snapshot.root).find(node=>node.localName==='h2').style.getPropertyValue('--ink'),'');
  const capturedStop=all(snapshot.root).find(node=>node.localName==='stop');assert.equal(capturedStop.style.getPropertyValue('--ink'),localInk);assert.equal(capturedStop.style.getPropertyValue('stop-color'),localInk);assert.equal(capturedStop.style.getPropertyValue('stop-opacity'),'.65');
  const capturedInput=all(snapshot.root).find(node=>node.localName==='input');assert.equal(capturedInput.style.getPropertyValue('accent-color'),localInk);assert.equal(capturedInput.style.colorScheme,'only light');assert.match(snapshot.css,/::placeholder/);assert.match(snapshot.css,/rgb\(20, 80, 180\)/);
  shell.setAttribute('data-theme',theme==='light'?'dark':'light');f.source.computed.setProperty('--ink','new theme');host.computed.setProperty('color-scheme',theme==='light'?'dark':'light');
  const stopMount=mountRecentScreen(host,snapshot),stage=host.shadowRoot.children[1];assert.equal(stage.style.getPropertyValue('all'),'initial');assert.equal(stage.style.colorScheme,'only '+theme);assert.equal(stage.style.backgroundColor,snapshot.background);assert.equal(stage.style.color,ink);assert.equal(stage.style.isolation,'isolate');assert.match(host.shadowRoot.children[0].textContent,new RegExp(':host\\{color-scheme:only '+theme));assert.equal(snapshot.root.style.getPropertyValue('--ink'),ink);assert.equal(snapshot.root.style.color,ink);assert.equal(f.source.style.getPropertyValue('color-scheme'),'');stopMount();
 }
});

test('saved-theme inference prefers explicit capture data and supports older scheme/background records',()=>{
 assert.equal(resolveRecentScreenTheme('light','dark','#11151f'),'light');assert.equal(resolveRecentScreenTheme(undefined,'only dark','#f8f9fd'),'dark');assert.equal(resolveRecentScreenTheme(undefined,'light','#11151f'),'light');
 for(const background of ['#11151f','#123','rgb(17, 21, 31)','rgba(17, 21, 31, 1)'])assert.equal(resolveRecentScreenTheme(undefined,'normal',background),'dark');
 assert.equal(resolveRecentScreenTheme(undefined,'normal','#f8f9fd'),'light');assert.equal(resolveRecentScreenTheme(undefined,'light dark','transparent','dark'),'dark');assert.equal(resolveRecentScreenTheme(undefined,'','rgba(0, 0, 0, 0)'),'light');
});

test('borderless controls and styled cards keep exact border/outline longhands when shorthand serialization is empty',()=>{
 for(const theme of ['light','dark']){
  const f=fixture(),button=f.doc.createElement('button'),card=f.doc.createElement('article');f.source.setAttribute('data-theme',theme);f.scroll.appendChild(button);f.scroll.appendChild(card);
  const color=theme==='dark'?'rgb(98, 93, 113)':'rgb(188, 183, 199)';
  for(const side of ['top','right','bottom','left'])for(const [part,value] of [['width','0px'],['style','none'],['color',color]]){
   button.computed.setProperty('border-'+side+'-'+part,value);card.computed.setProperty('border-'+side+'-'+part,part==='width'?'1px':part==='style'?'solid':value);
  }
  for(const node of [button,card]){node.computed.setProperty('outline-width','0px');node.computed.setProperty('outline-style','none');node.computed.setProperty('outline-color',color);}
  card.computed.setProperty('border-top-left-radius','19px');card.computed.setProperty('border-bottom-right-radius','22px');assert.equal(card.computed.getPropertyValue('border-top'),'');assert.equal(card.computed.getPropertyValue('outline'),'');
  const snapshot=captureRecentScreen(f.source,'owner-a','documents'),capturedButton=all(snapshot.root).find(n=>n.localName==='button'),capturedCard=all(snapshot.root).find(n=>n.localName==='article');
  for(const side of ['top','right','bottom','left']){assert.equal(capturedButton.style.getPropertyValue('border-'+side+'-width'),'0px');assert.equal(capturedButton.style.getPropertyValue('border-'+side+'-style'),'none');assert.equal(capturedCard.style.getPropertyValue('border-'+side+'-width'),'1px');assert.equal(capturedCard.style.getPropertyValue('border-'+side+'-color'),color);}
  assert.equal(capturedButton.style.getPropertyValue('outline-style'),'none');assert.equal(capturedCard.style.getPropertyValue('border-top-left-radius'),'19px');assert.equal(capturedCard.style.getPropertyValue('border-bottom-right-radius'),'22px');assert.equal(button.style.cssText,'');
 }
});
