import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import {parseHTML} from 'linkedom';
import {createLaundryMachineFigure} from '../lib/laundry-machine-figure.mjs';
import {LAUNDRY_CAMERA_HOME,LAUNDRY_CAMERA_ZOOM_LEVELS,normalizeLaundryCamera} from '../lib/laundry-machine-camera.mjs';
import {createLaundryMachineInput} from '../lib/laundry-machine-3d-input.mjs';
import {advanceLaundryMachine,createLaundryMachineState,laundryMachineAction} from '../lib/laundry-machine-simulation.mjs';

const tick=(state,seconds)=>{for(let i=0;i<seconds/.05;i++)advanceLaundryMachine(state,.05);};
const point=(id,x,y,touch=true)=>({pointerId:id,clientX:x,clientY:y,pointerType:touch?'touch':'mouse',button:0});

test('reviewed Colorfigures artwork keeps smooth mint corners in five animation states',()=>{
  const figure=createLaundryMachineFigure(),state=createLaundryMachineState();
  const hash=()=>createHash('sha256').update(figure.render(state,'reference')).digest('hex');
  // Original model with the requested softer shading and rounded edge blend.
  assert.equal(hash(),'0f7dc3a4731a912e411b494fc5a0fa9de7eafbd301159d11a3a9ded5a0a1bd7d');
  laundryMachineAction(state,'load');tick(state,.9);
  assert.equal(hash(),'41056f0a8e4290306b46e0127198d4f07cdf60cb8a673dbf56d2682611e42f26');
  tick(state,4);assert.equal(hash(),'5ab0906665259ddaa7e82d1e3d94830c79fab105eab1c9442804ad468f31ef49');
  laundryMachineAction(state,'soap');tick(state,.9);
  // The open drawer includes the reviewed I / II / flower compartment hit targets.
  // The other four geometry snapshots remain unchanged.
  assert.equal(hash(),'36014a0ab7d74370336f8d16b7ba3d108e035c932157da1aacc833ed6cad7da8');
  assert.ok(figure.render(state,'reference').includes('✿'),'Softener uses the flower symbol from the reviewed manual');
  for(const id of ['compartment-prewash','compartment-main','compartment-softener'])assert.ok(figure.render(state,'reference').includes(id));
  tick(state,4);laundryMachineAction(state,'start');tick(state,3);
  assert.equal(hash(),'5c1899e1bded6e1c456f0c62beb41ba1f45e4ce4cd7a7d9b3075b75edd1f6876');
});

test('continuous rotation reprojects the original geometry, keeps rear controls occluded and restores the original view',()=>{
  const figure=createLaundryMachineFigure(),state=createLaundryMachineState(),home=figure.render(state,'rotation');
  const frames=new Set();
  for(let i=0;i<32;i++){
    const camera={yaw:i*Math.PI/16,pitch:i%2?.23:-.15,zoom:1};
    const markup=figure.render(state,'rotation',camera);frames.add(markup);
    assert.doesNotMatch(markup,/NaN|Infinity|undefined|<script|<foreignObject|https?:\/\//);
    const {document}=parseHTML('<html><body><svg>'+markup+'</svg></body></html>');
    const ids=[...document.querySelectorAll('[id]')].map(n=>n.id);assert.equal(ids.length,new Set(ids).size);
    for(const match of markup.matchAll(/url\(#([^)]*)\)/g))assert.ok(ids.includes(match[1]));
    const gradients=[...document.querySelectorAll('linearGradient')];assert.ok(gradients.length>0);
    for(const gradient of gradients){
      const stops=[...gradient.querySelectorAll('stop')].map(stop=>+stop.getAttribute('offset'));
      assert.ok(stops.length>=2);assert.equal(stops[0],0);assert.equal(stops.at(-1),1);
      for(let j=1;j<stops.length;j++)assert.ok(stops[j]>=stops[j-1],'Shared rounded-edge shading remains continuous and ordered');
    }
    const backFacing=Math.cos(camera.yaw)-Math.sin(camera.yaw)<=1e-6;
    if(backFacing){
      for(const button of document.querySelectorAll('[data-act]'))assert.ok(button.closest('[data-obscured=front][pointer-events=none]'),'Closed front controls are inert from the rear');
      if(Math.sin(camera.yaw)-Math.cos(camera.yaw)>1e-6)assert.ok(markup.includes('DEMO MODEL'),'Rear rating label is present when the rear face is visible');
    }
  }
  assert.equal(frames.size,32);
  assert.equal(figure.render(state,'rotation',{yaw:Math.PI*2,pitch:0,zoom:1}),home);
  const a=figure.render(state,'rotation',{yaw:.11,pitch:0,zoom:1}),b=figure.render(state,'rotation',{yaw:.12,pitch:0,zoom:1});
  assert.notEqual(a,b,'Rotation changes projected paths at arbitrary angles, not just a CSS transform');
  assert.ok(a.includes('#93d3b0')||a.includes('#71b693'));assert.ok(a.includes('#231e16'));
});

test('rotation keeps one camera frame, one machine axis and a constant scale through 360 degrees',()=>{
  const figure=createLaundryMachineFigure(),state=createLaundryMachineState(),axis=[31,32.5,44];
  const center=figure.project(axis),frame={...figure.rotationFrame},viewBox=figure.rotationViewBox;
  const inFrame=([x,y])=>x>=frame.x&&x<=frame.x+frame.width&&y>=frame.y&&y<=frame.y+frame.height;
  for(let i=0;i<=120;i++){
    const yaw=i*Math.PI/60,camera={yaw,pitch:0,zoom:1};
    assert.deepEqual(figure.project(axis,camera),center,'The same axis must stay at the same screen position');
    const bottom=figure.project([31,32.5,4],camera),top=figure.project([31,32.5,88],camera);
    assert.ok(Math.abs(Math.hypot(top[0]-bottom[0],top[1]-bottom[1])-84)<1e-8,'Vertical machine scale must not shrink at the rear');
    const svg=figure.render(state,'stable',camera);
    assert.ok(!/^<g transform="translate\([^)]*\) scale\(/.test(svg),'No automatic fit or translation is allowed during rotation');
    assert.equal(figure.rotationViewBox,viewBox);assert.deepEqual(figure.rotationFrame,frame);
    for(const pitch of [-.45,0,.5])for(const x of [0,62])for(const y of [0,65])for(const z of [4,88]){
      assert.ok(inFrame(figure.project([x,y,z],{yaw,pitch,zoom:1})),'The cabinet must fit at every supported angle');
    }
    assert.deepEqual(figure.project(axis,{yaw,pitch:.5,zoom:1.9}),center,'Zoom and elevation keep the same axis');
  }
  assert.ok(figure.render(state,'zoom',{yaw:2,pitch:0,zoom:1.4}).includes('scale(1.4000)'),'Only an explicit zoom changes scale');
});

test('rear views keep their service panel while omitting all cables, hoses and connector labels',()=>{
  const figure=createLaundryMachineFigure(),state=createLaundryMachineState();
  for(const yaw of [Math.PI/2,Math.PI,Math.PI*1.15]){
    const {document}=parseHTML('<html><body><svg>'+figure.render(state,'rear',{yaw,pitch:0,zoom:1})+'</svg></body></html>');
    const texts=[...document.querySelectorAll('text')].map(node=>node.textContent);
    assert.ok(texts.includes('DEMO MODEL'));
    assert.ok(!texts.includes('IN')&&!texts.includes('OUT'));
    assert.equal(document.querySelectorAll('path[style*="stroke-width:"]').length,0,'No thick cable or hose paths remain');
    assert.equal(document.querySelectorAll('path[stroke-dasharray=".45 1.1"]').length,0,'No corrugated hose remains');
  }
});

test('camera limits preserve the original home and touch gestures distinguish rotation, scrolling and taps',()=>{
  assert.equal(LAUNDRY_CAMERA_ZOOM_LEVELS.length,7);assert.equal(LAUNDRY_CAMERA_HOME.zoom,LAUNDRY_CAMERA_ZOOM_LEVELS[2]);
  let view={...LAUNDRY_CAMERA_HOME};const taps=[];
  const input=createLaundryMachineInput({getView:()=>view,setView:v=>{view=normalizeLaundryCamera(v);},onTap:part=>taps.push(part),getSize:()=>({width:320,height:230})});
  input.down(point(1,100,100),'door');input.up(point(1,102,101));assert.deepEqual(taps,['door']);
  input.down(point(1,100,100),'start');assert.equal(input.move(point(1,100,150)),false);input.up(point(1,100,150));
  assert.deepEqual(taps,['door']);assert.equal(view.yaw,0);
  input.down(point(1,100,100),'start');assert.equal(input.move(point(1,165,103)),true);input.up(point(1,165,103));
  assert.notEqual(view.yaw,0);assert.equal(view.pitch,0);assert.deepEqual(taps,['door']);
  input.down(point(1,100,100),'door');input.down(point(2,200,100),'door');input.move(point(2,260,100));
  assert.ok(view.zoom>1.5);input.up(point(2,260,100));input.up(point(1,100,100));assert.deepEqual(taps,['door']);
  input.down(point(1,100,100),'door');input.cancel();input.up(point(1,100,100));assert.deepEqual(taps,['door']);
  input.down(point(1,100,100,false),null);input.move(point(1,100,160,false));input.up(point(1,100,160,false));assert.ok(view.pitch>0);
  input.key('Home');assert.deepEqual(view,{...LAUNDRY_CAMERA_HOME});
  input.key('-');assert.equal(view.zoom,LAUNDRY_CAMERA_ZOOM_LEVELS[1]);input.key('-');assert.equal(view.zoom,1);
  const sizes=[view.zoom];for(let i=0;i<6;i++){input.key('+');sizes.push(view.zoom);}
  assert.deepEqual(sizes,LAUNDRY_CAMERA_ZOOM_LEVELS,'Buttons visit exactly seven sizes, including two above the old maximum');
  assert.equal(sizes[4],1.9);input.key('Home');assert.equal(view.zoom,LAUNDRY_CAMERA_ZOOM_LEVELS[2]);
  input.down(point(1,100,100),null);input.down(point(2,200,100),null);input.move(point(2,110,100));
  input.up(point(2,110,100));input.up(point(1,100,100));assert.equal(view.zoom,1,'Pinching cannot bypass the minimum');
  for(let i=0;i<30;i++)input.wheel(-150);assert.equal(view.zoom,2.62);
  for(let i=0;i<30;i++)input.key('-');assert.equal(view.zoom,1);
  for(let i=0;i<30;i++)input.wheel(150);assert.equal(view.zoom,1);
  assert.deepEqual(normalizeLaundryCamera({yaw:NaN,pitch:Infinity,zoom:-10}),{yaw:0,pitch:0,zoom:1});
  assert.equal(input.key('Tab'),false);
});

test('native React opens at zoom level three, supports seven sizes, and preserves the model, wash state and suspension',async()=>{
  const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});
  const dir=await mkdtemp(new URL('washer-original-interaction-',runtime));
  try{
    const entry=dir+'/entry.tsx',bundle=dir+'/bundle.mjs';
    await writeFile(entry,`import React from 'react';import {createRoot} from 'react-dom/client';import {LaundryMachineModel} from '../../components/laundry-machine-model';export {React,createRoot,LaundryMachineModel};`);
    await build({entryPoints:[entry],outfile:bundle,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning'});
    const runner=dir+'/run.mjs';
    await writeFile(runner,`import assert from 'node:assert/strict';import {parseHTML} from 'linkedom';
const {window,document}=parseHTML('<html><body><main id="root"></main></body></html>');
globalThis.window=window;globalThis.document=document;globalThis.IS_REACT_ACT_ENVIRONMENT=true;
Object.defineProperty(document,'hidden',{value:false,writable:true});
window.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});
const savedLooks=new Map();window.localStorage={getItem:key=>savedLooks.get(key)||null,setItem:(key,value)=>savedLooks.set(key,value)};
globalThis.IntersectionObserver=class{constructor(callback){this.callback=callback;}observe(){this.callback([{isIntersecting:true}]);}disconnect(){}};
window.Element.prototype.getBoundingClientRect=function(){return {left:0,top:0,width:320,height:230,right:320,bottom:230};};
let next=0,now=0;const pending=new Map();globalThis.requestAnimationFrame=callback=>{pending.set(++next,callback);return next;};globalThis.cancelAnimationFrame=id=>pending.delete(id);
const {React,createRoot,LaundryMachineModel}=await import('./bundle.mjs');const root=createRoot(document.getElementById('root'));
const render=async suspended=>React.act(async()=>root.render(React.createElement(LaundryMachineModel,{onFollow:()=>{},suspended})));
const button=label=>{const element=[...document.querySelectorAll('button')].find(el=>el.textContent.trim()===label||el.getAttribute('aria-label')===label);assert.ok(element,label);return element;};
const click=async label=>React.act(async()=>button(label).dispatchEvent(new window.Event('click',{bubbles:true})));
const advance=async frames=>React.act(async()=>{for(let i=0;i<frames;i++){now+=50;const callbacks=[...pending.values()];pending.clear();for(const fn of callbacks)fn(now);}});
const canvas=()=>document.querySelector('.la-machine-stage>svg'),visual=()=>canvas().firstElementChild.innerHTML;
const pointer=async(type,x,y,id=1,target=canvas())=>React.act(async()=>{const event=new window.Event(type,{bubbles:true,cancelable:true});Object.assign(event,{button:0,pointerType:'touch',pointerId:id,clientX:x,clientY:y});target.dispatchEvent(event);});
await render(false);const minimum=visual();assert.equal(document.querySelectorAll('canvas').length,0);
await click('Thử máy giặt');const initial=visual();assert.ok(initial.includes('scale(1.3800)'),'Opening uses level three');
assert.equal(button('Thu nhỏ mô hình').disabled,false);
await click('Thu nhỏ mô hình');await click('Thu nhỏ mô hình');assert.equal(visual(),minimum);
assert.equal(button('Thu nhỏ mô hình').disabled,true,'Two smaller sizes remain below the default');
await click('Thu nhỏ mô hình');assert.equal(visual(),minimum,'The toolbar cannot shrink below level one');
await click('Góc ban đầu');assert.equal(visual(),initial);
const orbitFrame=canvas().getAttribute('viewBox');
await click('Xoay máy sang phải');assert.notEqual(visual(),initial);await click('Góc ban đầu');assert.equal(visual(),initial);
await click('Phóng to mô hình');assert.notEqual(visual(),initial);assert.equal(button('Thu nhỏ mô hình').disabled,false);const zoomed=visual();await render(false);assert.equal(visual(),zoomed);
for(let i=0;i<8;i++)await click('Phóng to mô hình');assert.equal(button('Phóng to mô hình').disabled,true);
for(let i=0;i<8;i++)await click('Thu nhỏ mô hình');assert.equal(visual(),minimum);assert.equal(button('Thu nhỏ mô hình').disabled,true);
await click('Phóng to mô hình');await click('Góc ban đầu');assert.equal(visual(),initial);assert.equal(button('Thu nhỏ mô hình').disabled,false);
await pointer('pointerdown',100,100,1,document.querySelector('[data-act=door] path'));await pointer('pointermove',100,150);await pointer('pointerup',100,150);assert.equal(visual(),initial,'Vertical page scrolling leaves the model and its door alone');
await pointer('pointerdown',100,100);for(let x=110;x<=170;x+=10)await pointer('pointermove',x,101);
assert.equal(pending.size,1,'Rapid touch moves queue only one display frame');assert.equal(visual(),initial,'Touch moves do not redraw repeatedly inside one display frame');
await advance(1);assert.notEqual(visual(),initial);assert.equal(pending.size,0);assert.equal(canvas().getAttribute('viewBox'),orbitFrame,'The camera frame stays fixed while dragging');
await pointer('pointerup',170,101);assert.notEqual(visual(),initial);await click('Góc ban đầu');
await pointer('pointerdown',90,100);await pointer('pointerdown',190,100,2);await pointer('pointermove',250,100,2);await pointer('pointerup',250,100,2);await pointer('pointerup',90,100);assert.notEqual(visual(),initial);await click('Góc ban đầu');assert.equal(visual(),initial);
await pointer('pointerdown',90,100);await pointer('pointerdown',190,100,2);await pointer('pointermove',100,100,2);await pointer('pointerup',100,100,2);await pointer('pointerup',90,100);assert.equal(visual(),minimum);assert.equal(button('Thu nhỏ mô hình').disabled,true);await click('Góc ban đầu');assert.equal(visual(),initial);
await click('Cho đồ vào');await advance(80);await click('Thêm chất giặt');await advance(65);await click('Chạy thử');await advance(35);
const beforeStyle=document.querySelector('.la-machine-cycle strong').textContent;
await click('Màu và trang trí máy giặt');assert.equal(document.querySelectorAll('.la-machine-colours button').length,8);assert.equal(document.querySelectorAll('.la-machine-decorations button').length,6);
await click('Màu máy: Vàng kim');await click('Trang trí: Y2K Pop');
assert.equal(document.querySelector('.la-machine-cycle strong').textContent,beforeStyle,'Changing the coat preserves the running cycle');
assert.ok(canvas().querySelector('[data-washer-colour=gold][data-washer-decoration=y2k]'));assert.ok(visual().includes('scale(1.3800)'),'Changing the coat preserves zoom');
assert.equal(button('Màu máy: Vàng kim').getAttribute('aria-pressed'),'true');assert.equal(button('Trang trí: Y2K Pop').getAttribute('aria-pressed'),'true');
assert.deepEqual(JSON.parse(savedLooks.get('ttl-laundry-machine-look-v1')),{colour:'gold',decoration:'y2k'});
const styled=visual();await render(false);assert.equal(visual(),styled,'A React render cannot replace the new coat with the initial mint model');
await click('Màu và trang trí máy giặt');assert.equal(document.querySelector('.la-machine-look-picker'),null);
await click('Xoay máy sang trái');assert.equal(document.querySelector('.la-machine-primary').textContent,'Tạm dừng');
await click('Thu gọn');assert.equal(pending.size,0);await click('Thử máy giặt');assert.ok(button('Tiếp tục'),'Collapse keeps the loaded wash and pauses it');
await click('Tiếp tục');await advance(20);await render(true);assert.equal(pending.size,0);const frozen=visual();
await click('Xoay máy sang trái');await pointer('pointerdown',100,100);await pointer('pointermove',180,100);await pointer('pointerup',180,100);assert.equal(visual(),frozen,'A covering app panel disables camera input');
await render(false);await advance(380);assert.equal(document.querySelector('.la-machine-primary').textContent,'Lấy đồ ra');
await click('Góc ban đầu');assert.equal(document.querySelectorAll('canvas,iframe').length,0,'All artwork stays in the original SVG DOM for recent-page snapshots');
await pointer('pointerdown',100,100);await pointer('pointermove',150,100);assert.equal(pending.size,1);
await React.act(async()=>root.unmount());assert.equal(pending.size,0,'Unmount cancels a queued camera redraw');
const restoredRoot=createRoot(document.getElementById('root'));await React.act(async()=>restoredRoot.render(React.createElement(LaundryMachineModel,{onFollow:()=>{}})));
assert.ok(canvas().querySelector('[data-washer-colour=gold][data-washer-decoration=y2k]'),'The chosen coat survives closing and reopening the app');
await click('Màu và trang trí máy giặt');await click('Đặt lại màu và trang trí');assert.ok(canvas().querySelector('[data-washer-colour=mint][data-washer-decoration=plain]'));
window.localStorage.setItem=()=>{throw Error('Storage blocked');};await click('Màu máy: Hồng đào');assert.ok(canvas().querySelector('[data-washer-colour=rose]'),'Appearance still works when browser storage is unavailable');
await React.act(async()=>restoredRoot.unmount());assert.equal(pending.size,0);
console.log('PASS: original SVG identity, camera controls, gestures, parent re-render, wash state, collapse and suspension; actual browser layout is not exercised.');`);
    const result=await promisify(execFile)(process.execPath,[runner],{cwd:new URL('../',import.meta.url),maxBuffer:1024*1024});console.log(result.stdout.trim());
  }finally{await rm(dir,{recursive:true,force:true});}
});
