import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {parseHTML} from 'linkedom';
import {ModelFieldGuide} from '../components/model-field-guide';
import {ModelGuideScene} from '../components/model-guide-scenes';
import {MODEL_GUIDE_LESSONS as lessons,type ModelGuideKind} from '../content/model-guides';
import {MODEL_GUIDE_BOOKMARKS_KEY as key} from '../lib/model-guide-bookmarks.mjs';
import {dispatchSystemBack} from '../lib/system-back';

// Render every frame, including the unchanged base trousers in all three outfits.
for(const l of lessons){
 const frames=l.steps.map((_,step)=>renderToStaticMarkup(<ModelGuideScene lesson={l} step={step} scope={l.id} peek={false} onSelect={()=>{}} onPeek={()=>{}}/>));
 assert.ok(new Set(frames).size>=3,l.id+' changes the actual illustration');
 for(const html of frames){
  const {document}=parseHTML(html),ids=new Set(Array.from(document.querySelectorAll('[id]')).map(n=>n.id));
  for(const match of html.matchAll(/url\(#([^)]*)\)/g))assert.ok(ids.has(match[1]),l.id+' resolves '+match[1]);
  assert.doesNotMatch(html,/NaN|Infinity|undefined/);
 }
 if(l.id==='closet-outfit')for(const html of frames)assert.ok(html.includes('Quần suông xanh navy'));
}

const {window,document}=parseHTML('<html><body><div class="iphone-shell" data-theme="light"><div class="account-underlay"><div id="root"></div></div></div></body></html>');
Object.assign(globalThis,{window,document,IS_REACT_ACT_ENVIRONMENT:true});
Object.defineProperty(document,'hidden',{value:false,writable:true});
let focused:any=null;Object.defineProperty(document,'activeElement',{get:()=>focused});
(window.HTMLElement.prototype as any).focus=function(){focused=this;};
(window.Element.prototype as any).getClientRects=()=>[{width:350,height:700}];
window.getComputedStyle=((el:any)=>({zIndex:el.style.zIndex||'0'})) as any;
const mediaListeners=new Set<any>(),media={matches:false,addEventListener:(_e:any,f:any)=>mediaListeners.add(f),removeEventListener:(_e:any,f:any)=>mediaListeners.delete(f)};
window.matchMedia=(()=>media) as any;
const observations=new Set<any>();
(globalThis as any).IntersectionObserver=class{callback:any;constructor(f:any){this.callback=f;}observe(){observations.add(this);this.callback([{isIntersecting:true}]);}disconnect(){observations.delete(this);}};
const store=new Map([['ttl-life-device-v1:guest','real-source-records'],['ttl-demo-packing','original-list']]),writes:string[]=[];let failSave=false;
Object.defineProperty(window,'localStorage',{value:{getItem:(k:string)=>store.get(k)??null,setItem:(k:string,v:string)=>{if(failSave)throw new Error('storage disabled');writes.push(k);store.set(k,v);}}});
let copied='',copyDelay:Promise<void>|null=null;Object.defineProperty(globalThis,'navigator',{value:{userAgent:'Node model-guide test',clipboard:{writeText:async(text:string)=>{copied=text;if(copyDelay)await copyDelay;}}},configurable:true});
const realTimeout=globalThis.setTimeout,realClear=globalThis.clearTimeout;let serial=0;const timers=new Map<number,()=>void>();
window.setTimeout=((f:any,delay:number,...args:any[])=>delay===6000?(timers.set(++serial,()=>f(...args)),serial):realTimeout(f,delay,...args)) as any;
window.clearTimeout=((id:any)=>{if(timers.has(id))timers.delete(id);else realClear(id);}) as any;
const {createRoot}=await import('react-dom/client');let root=createRoot(document.getElementById('root')!);
let kind:ModelGuideKind='laundry',suspended=false,still=false;const opened:boolean[]=[],tools:string[]=[];
const onOpen=(v:boolean)=>opened.push(v),onTool=(v:string)=>tools.push(v);
const render=()=>root.render(<ModelFieldGuide kind={kind} suspended={suspended} still={still} onOpenChange={onOpen} onTool={onTool}/>);
const node=(selector:string)=>{const el=document.querySelector<HTMLElement>(selector);assert.ok(el,selector);return el;};
const button=(name:string)=>{const el=Array.from(document.querySelectorAll('button')).find(b=>b.getAttribute('aria-label')===name||b.textContent?.trim()===name);assert.ok(el,name);return el;};
const click=async(name:string)=>React.act(async()=>button(name).dispatchEvent(new window.Event('click',{bubbles:true})));
const hit=async(name:string)=>React.act(async()=>node('.mfg-scene [aria-label="'+name+'"]').dispatchEvent(new window.Event('click',{bubbles:true})));
const step=()=>node('.mfg-board').getAttribute('data-step');
const tick=async()=>React.act(async()=>{const current=[...timers.values()];timers.clear();current.forEach(f=>f());});
const open=async(id:string)=>{const l=lessons.find(l=>l.id===id)!;await click('Xem bài: '+l.title);assert.equal(opened.at(-1),true);assert.equal(step(),'0');};
const keyboard=async(target:HTMLElement,keyName:string,modifiers={})=>React.act(async()=>{const e=new window.Event('keydown',{bubbles:true,cancelable:true});Object.assign(e,{key:keyName,...modifiers});target.dispatchEvent(e);});
await React.act(async()=>render());assert.equal(document.querySelectorAll('.mfg-lesson-list button').length,3);assert.equal(writes.length,0);
button('Xem bài: Chất giặt cho vào đâu?').focus();const opener=document.activeElement;
await open('washer-drawer');assert.equal(node('.account-underlay').inert,true);assert.equal(document.activeElement?.getAttribute('aria-label'),'Đóng');assert.equal(button('Bước trước').hasAttribute('disabled'),true);
assert.ok(!node('.mfg-transport').closest('.life-editor-scroll-body'),'Step controls stay outside the independently scrolling lesson');
node('.life-editor-scroll-body').scrollTop=680;
await hit('Xem khoang Nước xả');assert.equal(step(),'1');assert.ok(node('.mfg-step-copy h4').textContent?.includes('khoang riêng'));
assert.equal(node('.life-editor-scroll-body').scrollTop,0,'Changing a step returns the illustration to view');
await keyboard(node('.mfg-controls'),'ArrowLeft',{altKey:true});assert.equal(step(),'1','Browser navigation shortcuts are not consumed as lesson navigation');
await keyboard(node('.mfg-scene [aria-label="Xem khoang Giặt sơ"]'),'Enter');assert.equal(step(),'2');
await click('Bước tiếp theo');assert.equal(step(),'3');assert.equal(button('Bước tiếp theo').hasAttribute('disabled'),true);
await keyboard(node('.mfg-reader'),'ArrowRight');assert.equal(step(),'3');await click('Xem lại từ đầu');assert.equal(step(),'0');
await click('Tự chuyển từng bước');assert.equal(timers.size,1);await tick();assert.equal(step(),'1');assert.equal(timers.size,1);
await tick();await tick();assert.equal(step(),'3');assert.equal(timers.size,0);assert.equal(node('.mfg-reader').hasAttribute('data-playing'),false);
await click('Tự chuyển từng bước');assert.equal(step(),'0');assert.equal(timers.size,1);
await click('Bước 2: Nước xả');assert.equal(timers.size,0,'manual changes cancel autoplay');
await click('Tự chuyển từng bước');await React.act(async()=>{suspended=true;render();});assert.equal(timers.size,0);assert.equal(button('Tự chuyển từng bước').hasAttribute('disabled'),true);
await React.act(async()=>{suspended=false;render();});assert.equal(timers.size,0);
await click('Tự chuyển từng bước');await React.act(async()=>{Object.defineProperty(document,'hidden',{value:true,writable:true});document.dispatchEvent(new window.Event('visibilitychange'));});assert.equal(timers.size,0);
await React.act(async()=>{Object.defineProperty(document,'hidden',{value:false,writable:true});document.dispatchEvent(new window.Event('visibilitychange'));});assert.equal(timers.size,0);
await click('Tự chuyển từng bước');await React.act(async()=>{observations.forEach(o=>o.callback([{isIntersecting:false}]));});assert.equal(timers.size,0);
await React.act(async()=>observations.forEach(o=>o.callback([{isIntersecting:true}])));
await click('Tự chuyển từng bước');await React.act(async()=>{media.matches=true;mediaListeners.forEach(f=>f());});assert.equal(timers.size,0);assert.ok(!Array.from(document.querySelectorAll('button')).some(b=>b.getAttribute('aria-label')==='Tự chuyển từng bước'));
await React.act(async()=>{media.matches=false;mediaListeners.forEach(f=>f());still=true;render();});assert.ok(!Array.from(document.querySelectorAll('button')).some(b=>b.getAttribute('aria-label')==='Tự chuyển từng bước'));
await React.act(async()=>{still=false;render();});
await click('Lưu bài: Chất giặt cho vào đâu?');assert.deepEqual(JSON.parse(store.get(key)!),['washer-drawer']);assert.equal(button('Bỏ lưu bài: Chất giặt cho vào đâu?').getAttribute('aria-pressed'),'true');
await click('Sao chép hướng dẫn');assert.ok(copied.includes('1. Chất giặt dùng cho lượt giặt chính'));assert.ok(copied.includes('https://www.samsung.com/'));
assert.ok(copied.includes('Vì sao: '+lessons[0].steps[0].why),'Copied guide retains the explanation as well as its scope and sources');
failSave=true;await click('Bỏ lưu bài: Chất giặt cho vào đâu?');assert.equal(button('Bỏ lưu bài: Chất giặt cho vào đâu?').getAttribute('aria-pressed'),'true');assert.ok(node('.mfg-message').textContent?.includes('Chưa lưu được'));failSave=false;
await keyboard(document.body,'Escape');assert.equal(document.querySelector('[role="dialog"]'),null);assert.equal(node('.account-underlay').inert,false);assert.equal(document.activeElement,opener);assert.equal(opened.at(-1),false);
await React.act(async()=>root.unmount());assert.equal(observations.size,0);assert.equal(mediaListeners.size,0);root=createRoot(document.getElementById('root')!);await React.act(async()=>render());
await click('Xem bài đã lưu của máy giặt');assert.equal(document.querySelectorAll('.mfg-lesson-list button').length,1,'bookmark survives remount');await open('washer-drawer');
let pageBack=0;await React.act(async()=>dispatchSystemBack(node('.iphone-shell'),()=>pageBack++));assert.equal(pageBack,0);assert.equal(document.querySelector('[role="dialog"]'),null);
await click('Xem bài đã lưu của máy giặt');await open('washer-dose');await click('Tính ml và số nắp');assert.equal(tools.at(-1),'dose');assert.equal(document.querySelector('[role="dialog"]'),null);

for(const nextKind of ['laundry','wardrobe','packing'] as ModelGuideKind[]){
 await React.act(async()=>root.render(null));kind=nextKind;await React.act(async()=>render());
 for(const l of lessons.filter(l=>l.kind===kind)){
  await open(l.id);for(let i=0;i<4;i++){await click('Bước '+(i+1)+': '+l.steps[i].label);assert.equal(node('.mfg-step-copy h4').textContent,l.steps[i].title);assert.equal(node('.mfg-step-copy p').textContent,l.steps[i].text);}
  if(l.id==='closet-hang'){await click('Bước 1: Nhận diện');await hit('Xem áo len dệt kim khi treo');assert.equal(step(),'1');}
  if(l.id==='case-access'){await click('Bước 1: Để sâu');await click('Tách lớp minh hoạ');assert.equal(button('Tách lớp minh hoạ').getAttribute('aria-pressed'),'true');assert.ok(document.querySelector('.mfg-peek-note'));await hit('Xem đường lấy sạc dưới các lớp áo');assert.equal(button('Tách lớp minh hoạ').getAttribute('aria-pressed'),'false');await click('Bước 3: Mang theo');assert.equal(document.querySelector('.mfg-peek-note'),null);await hit('Xem đường lấy sạc trong túi mang theo');assert.ok(document.querySelector('.mfg-peek-note'));}
  if(l.id==='closet-store'){await click('Bước 3: Chia nhóm');const count=()=>document.querySelectorAll('.mfg-scene [data-guide-item]').length;assert.equal(count(),4);const before=node('[data-guide-item="store-left-top"]').outerHTML;await click('Tách lớp minh hoạ');assert.equal(count(),4,'Lifting a shirt moves the actual illustrated item without leaving a duplicate');assert.notEqual(node('[data-guide-item="store-left-top"]').outerHTML,before);}
  await click('Đóng');assert.equal(document.querySelector('[role="dialog"]'),null);
 }
}
await open('case-fold');let finishCopy!:()=>void;copyDelay=new Promise<void>(resolve=>{finishCopy=resolve;});await click('Sao chép hướng dẫn');await click('Đọc bài: Túi cho đêm đầu chuyển trọ');await React.act(async()=>{finishCopy();await Promise.resolve();});assert.equal(node('.mfg-message').textContent,'','An old clipboard completion cannot announce success in a different lesson');copyDelay=null;await click('Đóng');
await open('case-arrival');await click('Thêm món cần mang');assert.equal(tools.at(-1),'add');
await open('case-fold');await click('Tự chuyển từng bước');assert.equal(timers.size,1);await React.act(async()=>root.unmount());assert.equal(timers.size,0);assert.equal(observations.size,0);assert.equal(mediaListeners.size,0);
assert.ok(writes.length>0&&writes.every(k=>k===key));assert.equal(store.get('ttl-life-device-v1:guest'),'real-source-records');assert.equal(store.get('ttl-demo-packing'),'original-list');
window.setTimeout=realTimeout as any;window.clearTimeout=realClear as any;
console.log(JSON.stringify({lessons:11,frames:44,real_react_reader:true,keyboard_hotspots:true,manual_and_autoplay:true,cancel_hidden_suspended_offscreen:true,reduced_motion:true,bookmark_reload_and_failure:true,copy:true,system_back_and_focus:true,related_tools:true,no_life_record_writes:true,browser_layout_verified:false}));
