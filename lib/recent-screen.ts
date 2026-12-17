export type RecentScreenTheme='light'|'dark';
export type RecentScreenSnapshot={owner:string;app:string;theme:RecentScreenTheme;root:HTMLElement;css:string;width:number;height:number;cropTop:number;background:string;scrolls:{node:HTMLElement;top:number;left:number}[]};
export type RecentScreenCache={owner:string;screens:Map<string,RecentScreenSnapshot>;loads:Map<string,Promise<RecentScreenSnapshot|null>>};
export const createRecentScreenCache=(owner:string):RecentScreenCache=>({owner,screens:new Map(),loads:new Map()});

/** Memory keeps only the most recently used frozen screens. Every card keeps its saved screen on the device and rebuilds it when it is about to show. */
export const RECENT_SCREEN_MEMORY_LIMIT=10;
export function keepRecentScreen(cache:RecentScreenCache,app:string,snapshot:RecentScreenSnapshot){
 cache.screens.delete(app);cache.screens.set(app,snapshot);
 for(const oldest of cache.screens.keys()){if(cache.screens.size<=RECENT_SCREEN_MEMORY_LIMIT)break;cache.screens.delete(oldest);}
}

const layoutProperties=`display position top right bottom left z-index box-sizing float clear width height min-width min-height max-width max-height aspect-ratio margin-top margin-right margin-bottom margin-left padding-top padding-right padding-bottom padding-left flex-direction flex-wrap flex-grow flex-shrink flex-basis order justify-content justify-items justify-self align-content align-items align-self gap row-gap column-gap grid-template-columns grid-template-rows grid-template-areas grid-auto-columns grid-auto-rows grid-auto-flow grid-column-start grid-column-end grid-row-start grid-row-end overflow overflow-x overflow-y`.split(' ');
const properties=[...layoutProperties,...`visibility opacity color background-color background-image background-position background-size background-repeat background-origin background-clip background-blend-mode border-top-width border-top-style border-top-color border-right-width border-right-style border-right-color border-bottom-width border-bottom-style border-bottom-color border-left-width border-left-style border-left-color border-top-left-radius border-top-right-radius border-bottom-right-radius border-bottom-left-radius border-collapse border-spacing box-shadow outline-width outline-style outline-color outline-offset font-family font-size font-weight font-style font-stretch font-variant line-height letter-spacing word-spacing text-align text-indent text-transform text-decoration-line text-decoration-style text-decoration-color text-decoration-thickness text-shadow text-overflow white-space word-break overflow-wrap vertical-align list-style-type list-style-position writing-mode direction object-fit object-position image-rendering appearance -webkit-appearance accent-color color-scheme transform transform-origin translate rotate scale perspective perspective-origin filter backdrop-filter -webkit-backdrop-filter clip-path mask-image mask-size mask-position mask-repeat -webkit-mask-image -webkit-mask-size -webkit-mask-position -webkit-mask-repeat mix-blend-mode isolation fill fill-opacity fill-rule stroke stroke-width stroke-linecap stroke-linejoin stroke-dasharray stroke-dashoffset stroke-opacity stop-color stop-opacity flood-color flood-opacity lighting-color vector-effect paint-order -webkit-line-clamp -webkit-box-orient -webkit-text-fill-color -webkit-text-stroke-width -webkit-text-stroke-color content`.split(' ')];
const unsafeTags=new Set(['script','style','link','iframe','object','embed','audio','source','track','meta','base']);
// A preview is never scrolled by touch. On iPhone every native scroll area becomes its own GPU layer;
// hidden overflow keeps the same clip and still accepts the saved scroll offsets.
const scrollable=/\b(?:auto|scroll|overlay)\b/g;
export const stillOverflow=(value:string)=>value.replace(scrollable,'hidden');
const overflowProperties=new Set(['overflow','overflow-x','overflow-y']);

/** Legacy records use their saved style/background, never the current document's theme. */
export function resolveRecentScreenTheme(theme:unknown,scheme:string,background:string,fallback:RecentScreenTheme='light'):RecentScreenTheme{
 if(theme==='light'||theme==='dark')return theme;
 const schemes=scheme.toLowerCase().split(/\s+/),light=schemes.includes('light'),dark=schemes.includes('dark');
 if(light!==dark)return dark?'dark':'light';
 const hex=background.match(/^#([\da-f]{3}|[\da-f]{6})$/i),rgb=background.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)$/i);
 const channels=hex?(hex[1].length===3?[...hex[1]].map(c=>parseInt(c+c,16)):hex[1].match(/../g)!.map(c=>parseInt(c,16))):rgb&&(!rgb[4]||Number(rgb[4])===1)?rgb.slice(1,4).map(Number):null;
 return channels?(channels[0]*.2126+channels[1]*.7152+channels[2]*.0722<128?'dark':'light'):fallback;
}

function freezeStyle(target:HTMLElement|SVGElement,source:CSSStyleDeclaration,theme:RecentScreenTheme,layoutOnly=false,inheritedVariables?:ReadonlyMap<string,string>){
 // Custom properties cross shadow boundaries and can still be referenced by SVG attributes.
 // Save the root palette and only local overrides below it, avoiding a full palette per node.
 const variables=new Map<string,string>();
 if(!layoutOnly)for(let i=0;i<source.length;i++){
  const property=source.item(i);if(!property.startsWith('--'))continue;
  const value=source.getPropertyValue(property);variables.set(property,value);
  if(inheritedVariables?.get(property)!==value)target.style.setProperty(property,value);
 }
 for(const property of layoutOnly?layoutProperties:properties){
  let value=source.getPropertyValue(property);
  if(value.includes('url('))value=value.replace(/url\((["']?)([^)"']+)\1\)/g,(original,quote,ref:string)=>{
   try{const base=new URL(target.ownerDocument.baseURI),url=new URL(ref,base);return url.hash&&url.href.split('#')[0]===base.href.split('#')[0]?'url("'+url.hash+'")':original;}catch{return original;}
  });
  if(overflowProperties.has(property))value=stillOverflow(value);
  if(value)target.style.setProperty(property,value);
 }
 target.style.setProperty('animation','none','important');target.style.setProperty('transition','none','important');
 target.style.setProperty('caret-color','transparent');
 if(!layoutOnly){const scheme=source.getPropertyValue('color-scheme');target.style.setProperty('color-scheme','only '+(scheme.trim()==='normal'?'light':resolveRecentScreenTheme(undefined,scheme,'',theme)));}
 return variables;
}

/** Media pixels stay as an encoded image. A canvas would keep a full drawing surface alive
 *  (and, on iPhone, its own GPU layer) for as long as the preview stays in memory. */
function encodedPixels(canvas:HTMLCanvasElement,computed:CSSStyleDeclaration,theme:RecentScreenTheme,inheritedVariables?:ReadonlyMap<string,string>):HTMLCanvasElement|HTMLImageElement{
 let image:HTMLImageElement|null=null;
 try{
  const url=canvas.toDataURL('image/webp',.86);
  if(/^data:image\/(?:webp|png|jpeg);base64,/.test(url)){image=canvas.ownerDocument.createElement('img');image.alt='';image.decoding='async';image.src=url;}
 }catch{/* A tainted or unsupported frame still shows from the canvas for this session. */}
 const target=image||canvas;freezeStyle(target,computed,theme,false,inheritedVariables);
 if(image){canvas.width=0;canvas.height=0;}
 return target;
}

/** Capture only the already-rendered app. No React tree, data loader or app effect is mounted. */
export function captureRecentScreen(source:HTMLElement,owner:string,app:string):RecentScreenSnapshot|null{
 const doc=source.ownerDocument,win=doc.defaultView;
 // A confirmation dialog makes the app underlay inert while its confirmed exit runs.
 // Capture that still-connected app before navigation unmounts it.
 if(!win||!source.isConnected||source.dataset.recentApp!==app)return null;
 const width=source.clientWidth,height=source.clientHeight,viewport=source.getBoundingClientRect();
 if(width<1||height<1)return null;
 const sourceStyle=win.getComputedStyle(source),theme=resolveRecentScreenTheme(source.closest('[data-theme]')?.getAttribute('data-theme'),sourceStyle.getPropertyValue('color-scheme'),sourceStyle.backgroundColor);
 const header=source.querySelector<HTMLElement>('.mini-app-header');
 const cropTop=Math.max(0,Math.min(height/3,header?header.offsetTop:0));
 const scrolls:RecentScreenSnapshot['scrolls']=[],pseudoRules:string[]=[];
 let serial=0;
 const copy=(node:Node,inheritedVariables?:ReadonlyMap<string,string>):Node|null=>{
  if(node.nodeType===3)return doc.createTextNode(node.textContent||'');
  if(node.nodeType!==1)return null;
  const element=node as HTMLElement|SVGElement,tag=element.localName;
  if(unsafeTags.has(tag))return null;
  const computed=win.getComputedStyle(element),rect=element.getBoundingClientRect();
  const outside=rect.width>0&&rect.height>0&&(rect.bottom<viewport.top-40||rect.top>viewport.bottom+40||rect.right<viewport.left-40||rect.left>viewport.right+40);
  const hidden=computed.display==='none'||computed.visibility==='hidden';
  const clone=(outside||hidden||tag.includes('-')?doc.createElement('div'):element.cloneNode(false)) as HTMLElement|SVGElement;
  for(const attribute of Array.from(clone.attributes))if(/^on/i.test(attribute.name)||['autofocus','autoplay','action','formaction','srcdoc','contenteditable','name'].includes(attribute.name))clone.removeAttribute(attribute.name);
  const variables=freezeStyle(clone,computed,theme,outside||hidden,inheritedVariables);
  if(outside||hidden)return clone;
  const marker=String(++serial);clone.setAttribute('data-recent-node',marker);
  for(const pseudo of ['::before','::after',...(['input','textarea'].includes(tag)&&element.hasAttribute('placeholder')?['::placeholder']:[])]){
   const style=win.getComputedStyle(element,pseudo),content=style.getPropertyValue('content');
   if(style.display==='none'||pseudo!=='::placeholder'&&(!content||content==='none'||content==='normal'))continue;
   const holder=doc.createElement('span');freezeStyle(holder,style,theme,false,variables);
   pseudoRules.push('[data-recent-node="'+marker+'"]'+pseudo+'{'+holder.style.cssText+'}');
  }
  if(tag==='canvas'||tag==='video'||tag==='img'&&/^(blob:|data:)/.test((element as HTMLImageElement).currentSrc||(element as HTMLImageElement).src)){
   const media=element as HTMLCanvasElement&HTMLVideoElement&HTMLImageElement;
   const naturalWidth=media.videoWidth||media.naturalWidth||media.width,naturalHeight=media.videoHeight||media.naturalHeight||media.height;
   if(naturalWidth>0&&naturalHeight>0){
    const canvas=doc.createElement('canvas'),limit=Math.min(1024,Math.max(64,Math.max(element.clientWidth,element.clientHeight)*2)),ratio=Math.min(1,limit/Math.max(naturalWidth,naturalHeight));
    canvas.width=Math.max(1,Math.round(naturalWidth*ratio));canvas.height=Math.max(1,Math.round(naturalHeight*ratio));
    try{const context=canvas.getContext('2d');if(context){context.drawImage(media,0,0,canvas.width,canvas.height);return encodedPixels(canvas,computed,theme,inheritedVariables);}}catch{/* Keep the existing element's appearance if a media frame cannot be read. */}
   }
  }
  if(tag==='input'){
   const input=element as HTMLInputElement,target=clone as HTMLInputElement;
   target.removeAttribute('value');
   target.readOnly=true;target.autocomplete='off';
   target.value=input.type==='file'?'':input.type==='password'?'•'.repeat(Math.min(8,input.value.length)):input.value;
   target.checked=input.checked;target.indeterminate=input.indeterminate;
  }else if(tag==='textarea'){
   (clone as HTMLTextAreaElement).value=(element as HTMLTextAreaElement).value;
   (clone as HTMLTextAreaElement).readOnly=true;
  }else{
   for(const child of Array.from(element.childNodes)){const captured=copy(child,variables);if(captured)clone.appendChild(captured);}
  }
  if(tag==='select')(clone as HTMLSelectElement).selectedIndex=(element as HTMLSelectElement).selectedIndex;
  if(tag==='img'){const image=element as HTMLImageElement,target=clone as HTMLImageElement;target.removeAttribute('srcset');target.removeAttribute('sizes');if(image.currentSrc)target.src=image.currentSrc;target.loading='eager';}
  if(element.scrollTop||element.scrollLeft)scrolls.push({node:clone as HTMLElement,top:element.scrollTop,left:element.scrollLeft});
  return clone;
 };
 const root=copy(source) as HTMLElement|null;if(!root)return null;
 Object.assign(root.style,{position:'absolute',inset:'auto',top:-cropTop+'px',left:'0',width:width+'px',height:height+'px',minWidth:'0',minHeight:'0',maxWidth:'none',maxHeight:'none',margin:'0',transform:'none',translate:'none',rotate:'none',scale:'none',opacity:'1',overflow:'hidden',pointerEvents:'none'});
 root.inert=true;root.setAttribute('aria-hidden','true');
 root.setAttribute('data-recent-theme',theme);root.style.setProperty('color-scheme','only '+theme);
 const background=sourceStyle.backgroundColor;
 return {owner,app,theme,root,css:pseudoRules.join('\n'),width,height:height-cropTop,cropTop,background:!background||background==='transparent'||background==='rgba(0, 0, 0, 0)'?theme==='dark'?'#11151f':'#f8f9fd':background,scrolls};
}

export function rememberRecentScreen(cache:RecentScreenCache,owner:string,app:string,source:HTMLElement|null){
 if(cache.owner!==owner||!source)return null;
 try{const snapshot=captureRecentScreen(source,owner,app);if(snapshot)keepRecentScreen(cache,app,snapshot);return snapshot;}catch{/* A preview must never prevent an app from closing or replace a good earlier image. */}
 return null;
}

/** Mount the frozen DOM inside an isolated, inert shadow root, then restore nested scrolls. */
export function mountRecentScreen(host:HTMLElement,snapshot:RecentScreenSnapshot){
 const doc=host.ownerDocument,win=doc.defaultView,shadow=host.shadowRoot||host.attachShadow({mode:'open'}),stage=doc.createElement('div'),style=doc.createElement('style');
 // The app resets native button borders in its stylesheet. Repeat that baseline here;
 // explicit saved border longhands override it, including on older restored captures.
 // A thumbnail needs no live backdrop blur: each blurred element would get its own GPU layer on iPhone.
 style.textContent=':host{color-scheme:only '+snapshot.theme+';}\n:where(button,input,textarea,select,fieldset){border:0 solid transparent;}\n*,*::before,*::after{-webkit-backdrop-filter:none!important;backdrop-filter:none!important;}\n'+snapshot.css;
 stage.style.setProperty('all','initial');
 Object.assign(stage.style,{display:'block',position:'absolute',width:snapshot.width+'px',height:snapshot.height+'px',overflow:'hidden',transformOrigin:'0 0',pointerEvents:'none',isolation:'isolate',colorScheme:'only '+snapshot.theme,color:snapshot.root.style.color||(snapshot.theme==='dark'?'#f4f6ff':'#111318'),backgroundColor:snapshot.background});
 stage.inert=true;stage.appendChild(snapshot.root);shadow.replaceChildren(style,stage);
 const fit=()=>{const width=host.clientWidth,height=host.clientHeight;if(width<1||height<1)return;const scale=Math.min(width/snapshot.width,height/snapshot.height);stage.style.transform='scale('+scale+')';stage.style.left=(width-snapshot.width*scale)/2+'px';stage.style.top=(height-snapshot.height*scale)/2+'px';};
 fit();for(const scroll of snapshot.scrolls){scroll.node.scrollTop=scroll.top;scroll.node.scrollLeft=scroll.left;}
 const observer=win&&typeof win.ResizeObserver==='function'?new win.ResizeObserver(fit):null;
 observer?.observe(host);win?.addEventListener('resize',fit);
 return()=>{observer?.disconnect();win?.removeEventListener('resize',fit);if(stage.parentNode===shadow)shadow.replaceChildren();};
}
