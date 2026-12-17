import {keepRecentScreen,resolveRecentScreenTheme,stillOverflow,type RecentScreenCache,type RecentScreenSnapshot,type RecentScreenTheme} from './recent-screen.ts';

export type StoredRecentScreen={version:1;owner:string;app:string;theme?:RecentScreenTheme;html:string;css:string;width:number;height:number;cropTop:number;background:string;scrolls:{id:string;top:number;left:number}[];updatedAt:number};
const unsafeTags=new Set(['script','style','link','iframe','object','embed','audio','video','source','track','meta','base','animate','animatetransform','animatemotion','set']);
const finite=(value:unknown,max:number)=>typeof value==='number'&&Number.isFinite(value)&&Math.abs(value)<=max;
/** A saved thumbnail larger than this is not worth rebuilding on a phone; the card shows its plain frame instead. */
export const RECENT_SCREEN_HTML_LIMIT=8_000_000;
export function validStoredRecentScreen(value:unknown):value is StoredRecentScreen{
 const r=value as StoredRecentScreen;
 return !!r&&r.version===1&&typeof r.owner==='string'&&r.owner.length>0&&r.owner.length<=200&&typeof r.app==='string'&&r.app.length>0&&r.app.length<=100
  &&(r.theme===undefined||r.theme==='light'||r.theme==='dark')
  &&typeof r.html==='string'&&r.html.length>0&&r.html.length<=RECENT_SCREEN_HTML_LIMIT&&typeof r.css==='string'&&r.css.length<=2_000_000&&!/@(?:import|font-face|namespace)\b/i.test(r.css)
  &&finite(r.width,16384)&&r.width>0&&finite(r.height,16384)&&r.height>0&&finite(r.cropTop,16384)&&r.cropTop>=0
  &&typeof r.background==='string'&&r.background.length<256&&finite(r.updatedAt,1e16)&&Array.isArray(r.scrolls)&&r.scrolls.length<=10000
  &&r.scrolls.every(s=>!!s&&typeof s.id==='string'&&/^\d{1,8}$/.test(s.id)&&finite(s.top,1e7)&&finite(s.left,1e7));
}

/** Turn the frozen DOM into data; live form properties and canvas pixels are not in outerHTML. */
export function serializeRecentScreen(snapshot:RecentScreenSnapshot):StoredRecentScreen|null{
 const doc=snapshot.root.ownerDocument,root=snapshot.root.cloneNode(true) as HTMLElement;
 const fields=snapshot.root.querySelectorAll<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>('input,textarea,select');
 const copies=root.querySelectorAll<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>('input,textarea,select');
 fields.forEach((field,index)=>{
  const copy=copies[index];if(!copy)return;
  if(field.localName==='input'){
   const input=field as HTMLInputElement,target=copy as HTMLInputElement;
   target.setAttribute('value',input.type==='file'?'':input.type==='password'?'•'.repeat(Math.min(8,input.value.length)):input.value);
   target.toggleAttribute('checked',input.checked);target.toggleAttribute('data-recent-indeterminate',input.indeterminate);
  }else if(field.localName==='textarea')copy.textContent=field.value;
  else Array.from((copy as HTMLSelectElement).options).forEach((option,i)=>option.toggleAttribute('selected',(field as HTMLSelectElement).options[i].selected));
 });
 const canvases=snapshot.root.querySelectorAll('canvas'),canvasCopies=root.querySelectorAll('canvas');
 canvases.forEach((canvas,index)=>{
  try{const image=doc.createElement('img');for(const attr of Array.from(canvasCopies[index].attributes))image.setAttribute(attr.name,attr.value);image.src=canvas.toDataURL('image/webp',.86);image.loading='eager';canvasCopies[index].replaceWith(image);}catch{/* A cross-origin media frame must not discard the rest of the screen. */}
 });
 const scrolls=snapshot.scrolls.flatMap(({node,top,left})=>{const id=node.getAttribute('data-recent-node');return id?[{id,top,left}]:[];});
 const record:StoredRecentScreen={version:1,owner:snapshot.owner,app:snapshot.app,theme:snapshot.theme,html:root.outerHTML,css:snapshot.css,width:snapshot.width,height:snapshot.height,cropTop:snapshot.cropTop,background:snapshot.background,scrolls,updatedAt:Date.now()};
 return validStoredRecentScreen(record)?record:null;
}

/** Rebuild only inert visual content, never an application or an executable saved page. */
export function restoreRecentScreen(value:unknown,doc:Document,owner:string,app:string):RecentScreenSnapshot|null{
 if(!validStoredRecentScreen(value)||value.owner!==owner||value.app!==app)return null;
 const template=doc.createElement('template');template.innerHTML=value.html;
 const root=template.content.firstElementChild as HTMLElement|null;
 if(!root||template.content.childElementCount!==1||root.localName!=='section'||root.getAttribute('data-recent-app')!==app)return null;
 for(const element of [root,...Array.from(root.querySelectorAll('*'))]){
  if(unsafeTags.has(element.localName.toLowerCase())||element.localName.includes('-')){element.remove();continue;}
  for(const attr of Array.from(element.attributes)){
   if(/^on/i.test(attr.name)||['autofocus','autoplay','action','formaction','srcdoc','contenteditable','name'].includes(attr.name))element.removeAttribute(attr.name);
   else if(['href','xlink:href'].includes(attr.name)&&!attr.value.startsWith('#'))element.removeAttribute(attr.name);
   else if(['src','srcset','poster'].includes(attr.name)&&!(/^(?:https?:|\/(?!\/)|\.\.?\/|data:image\/(?:png|jpeg|webp|gif|avif);base64,)/i.test(attr.value)))element.removeAttribute(attr.name);
  }
  // Older saves kept live scroll areas; freeze them the same way a new capture does.
  const style=(element as HTMLElement).style;
  if(style)for(const property of ['overflow','overflow-x','overflow-y']){const value=style.getPropertyValue(property);if(value&&stillOverflow(value)!==value)style.setProperty(property,stillOverflow(value));}
 }
 for(const input of root.querySelectorAll('input')){
  input.readOnly=true;input.autocomplete='off';input.checked=input.hasAttribute('checked');input.indeterminate=input.hasAttribute('data-recent-indeterminate');
  if(input.type==='password')input.setAttribute('value','•'.repeat(Math.min(8,(input.getAttribute('value')||'').length)));
  if(input.type==='file')input.removeAttribute('value');
 }
 for(const textarea of root.querySelectorAll('textarea'))textarea.readOnly=true;
 root.inert=true;root.setAttribute('aria-hidden','true');root.style.pointerEvents='none';
 const theme=resolveRecentScreenTheme(value.theme||root.getAttribute('data-recent-theme')||root.getAttribute('data-theme'),root.style.getPropertyValue('color-scheme'),value.background);
 root.setAttribute('data-recent-theme',theme);root.style.setProperty('color-scheme','only '+theme);
 const scrolls=value.scrolls.flatMap(scroll=>{const node=root.getAttribute('data-recent-node')===scroll.id?root:root.querySelector<HTMLElement>('[data-recent-node="'+scroll.id+'"]');return node?[{node,top:scroll.top,left:scroll.left}]:[];});
 return {owner,app,theme,root,css:value.css,width:value.width,height:value.height,cropTop:value.cropTop,background:value.background,scrolls};
}

export function mergeStoredRecentScreens(cache:RecentScreenCache,records:unknown[],retained:ReadonlySet<string>,doc:Document){
 for(const record of records){if(!validStoredRecentScreen(record)||record.owner!==cache.owner||!retained.has(record.app)||cache.screens.has(record.app))continue;const screen=restoreRecentScreen(record,doc,cache.owner,record.app);if(screen)keepRecentScreen(cache,record.app,screen);}
}

/** Rebuild one saved screen only when its card is about to show. A late answer never replaces a newer
 *  capture, never brings back a card closed while loading, and never crosses accounts. */
export function loadStoredRecentScreen(cache:RecentScreenCache,app:string,retained:()=>ReadonlySet<string>,doc:Document,store:Pick<RecentScreenStore,'get'>=recentScreenStore):Promise<RecentScreenSnapshot|null>{
 const ready=cache.screens.get(app);if(ready){keepRecentScreen(cache,app,ready);return Promise.resolve(ready);}
 if(!retained().has(app))return Promise.resolve(null);
 const pending=cache.loads.get(app);if(pending)return pending;
 const load=Promise.resolve().then(()=>store.get(cache.owner,app)).then(record=>{
  if(record)mergeStoredRecentScreens(cache,[record],retained(),doc);
  return cache.screens.get(app)??null;
 },()=>cache.screens.get(app)??null).finally(()=>{if(cache.loads.get(app)===load)cache.loads.delete(app);});
 cache.loads.set(app,load);return load;
}

/** IndexedDB commits are serialized so a late save cannot undo close-one / close-all. */
export function createRecentScreenStore(factory:()=>IDBFactory|undefined=()=>globalThis.indexedDB){
 let database:IDBDatabase|null=null,opening:Promise<IDBDatabase>|null=null,tail:Promise<unknown>=Promise.resolve();
 const open=()=>{
  if(opening)return opening;
  opening=new Promise<IDBDatabase>((resolve,reject)=>{
   const idb=factory();if(!idb){reject(new Error('Device storage unavailable'));return;}
   const request=idb.open('toi-tu-lap-recent-screens',1);let abandoned=false;
   request.onupgradeneeded=()=>{request.result.createObjectStore('screens',{keyPath:['owner','app']}).createIndex('owner','owner');};
   request.onsuccess=()=>{if(abandoned){request.result.close();return;}const connection=request.result;database=connection;const reset=()=>{if(database===connection){database=null;opening=null;}};connection.onclose=reset;connection.onversionchange=()=>{connection.close();reset();};resolve(connection);};
   request.onerror=()=>{abandoned=true;reject(request.error);};request.onblocked=()=>{abandoned=true;reject(new Error('Device storage busy'));};
  }).catch(error=>{opening=null;throw error;});return opening;
 };
 const run=<T,>(mode:IDBTransactionMode,work:(store:IDBObjectStore,done:(value:T)=>void)=>void):Promise<T>=>{
  const operation=tail.then(async()=>{const db=await open();return new Promise<T>((resolve,reject)=>{
   const tx=db.transaction('screens',mode);let result:T;
   tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(tx.error||new Error('Device write aborted'));tx.onerror=()=>reject(tx.error);
   try{work(tx.objectStore('screens'),value=>{result=value;});}catch(error){tx.abort();reject(error);}
  });});tail=operation.catch(()=>{});return operation;
 };
 return {
  list:(owner:string)=>run<StoredRecentScreen[]>('readonly',(store,done)=>{const request=store.index('owner').getAll(owner);request.onsuccess=()=>done(request.result.filter(validStoredRecentScreen));}),
  // A save that is no longer valid (for example one above the size limit) is removed the first time it is asked for.
  get:(owner:string,app:string)=>run<StoredRecentScreen|null>('readwrite',(store,done)=>{const request=store.get([owner,app]);request.onsuccess=()=>{const value=request.result;if(validStoredRecentScreen(value)&&value.owner===owner&&value.app===app){done(value);return;}if(value!==undefined)store.delete([owner,app]);done(null);};}),
  write:(record:StoredRecentScreen)=>{if(!validStoredRecentScreen(record))return Promise.reject(new Error('Invalid screen'));return run<void>('readwrite',store=>{store.put(record);});},
  // Pruning walks keys only: opening an app no longer reads every saved screen just to keep the open cards.
  retain:(owner:string,apps:ReadonlySet<string>)=>{const retained=new Set(apps);return run<void>('readwrite',store=>{const cursor=store.index('owner').openKeyCursor(owner);cursor.onsuccess=()=>{const entry=cursor.result;if(!entry)return;const key=entry.primaryKey;if(!Array.isArray(key)||typeof key[1]!=='string'||!retained.has(key[1]))store.delete(key);entry.continue();};});},
  close:async()=>{await tail;database?.close();database=null;opening=null;}
 };
}
export type RecentScreenStore=ReturnType<typeof createRecentScreenStore>;
export const recentScreenStore=createRecentScreenStore();
export function persistRecentScreen(snapshot:RecentScreenSnapshot,store=recentScreenStore):Promise<boolean>{
 try{const record=serializeRecentScreen(snapshot);return record?store.write(record).then(()=>true,()=>false):Promise.resolve(false);}catch{return Promise.resolve(false);}
}
