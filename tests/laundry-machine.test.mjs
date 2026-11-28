import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import {parseHTML} from 'linkedom';
import postcss from 'postcss';
import {transform} from 'lightningcss';
import {createLaundryMachineFigure} from '../lib/laundry-machine-figure.mjs';
import {advanceLaundryMachine,createLaundryMachineState,laundryMachineAction,laundryMachinePhaseAt,laundryMachineSummary,laundryMachineWaterAt,LAUNDRY_SIM_PROGRAMS} from '../lib/laundry-machine-simulation.mjs';

const tick=(state,seconds)=>{for(let t=0;t<seconds;t+=.05)advanceLaundryMachine(state,Math.min(.05,seconds-t));};
const settle=state=>{for(let i=0;i<140&&state.motion;i++)advanceLaundryMachine(state,.05);assert.equal(state.motion,null);};
const load=state=>{laundryMachineAction(state,'load');settle(state);};
const soap=state=>{laundryMachineAction(state,'soap');settle(state);};

test('empty machine and wrong-order actions explain the next step without creating supplies',()=>{
  const state=createLaundryMachineState();
  laundryMachineAction(state,'start');assert.equal(state.run,false);assert.match(state.notice,/trống/);
  laundryMachineAction(state,'soap');assert.equal(state.soapLvl,0);assert.match(state.notice,/Cho đồ/);
  load(state);assert.equal(state.laundry,'drum');assert.equal(state.door,0);
  assert.equal(laundryMachineSummary(state).step,1);
  laundryMachineAction(state,'start');assert.equal(state.run,false);assert.match(state.notice,/chất giặt/);
  soap(state);assert.equal(state.soapLvl,1);assert.equal(state.drawer,0);
  assert.equal(laundryMachineSummary(state).step,2);
  assert.match(laundryMachineSummary(state).label,/Sẵn sàng chạy/);
  laundryMachineAction(state,'soap');assert.equal(state.soapLvl,1);assert.equal(state.motion,null);
  laundryMachineAction(state,'door');settle(state);
  laundryMachineAction(state,'start');assert.equal(state.run,false);assert.match(state.notice,/Đóng cửa/);
});

test('washing includes fresh-water rinse, drains before spin and preserves water during pause',()=>{
  const program=LAUNDRY_SIM_PROGRAMS[0];
  assert.equal(laundryMachinePhaseAt(program,3),'wash');
  assert.equal(laundryMachineWaterAt(program,program.rinseStart),0);
  assert.equal(laundryMachinePhaseAt(program,10.5),'rinse');
  assert.ok(laundryMachineWaterAt(program,10.5)>0);
  assert.equal(laundryMachinePhaseAt(program,14),'spin');
  assert.equal(laundryMachineWaterAt(program,14),0);
  const state=createLaundryMachineState();load(state);soap(state);laundryMachineAction(state,'start');tick(state,3);
  const tau=state.tau,phase=laundryMachineSummary(state).phase;
  laundryMachineAction(state,'start');tick(state,5);
  assert.equal(state.tau,tau);assert.equal(laundryMachineSummary(state).phase,phase);
  for(const action of ['door','drawer','load','soap','program:1']){
    laundryMachineAction(state,action);assert.equal(state.door,0);assert.equal(state.drawer,0);assert.equal(state.prog,0);
  }
  laundryMachineAction(state,'start');tick(state,20);
  assert.equal(state.run,false);assert.equal(state.done,true);assert.equal(state.soapLvl,0);
  assert.equal(laundryMachineSummary(state).progress,1);
  laundryMachineAction(state,'door');settle(state);
  assert.equal(state.laundry,'basket');assert.equal(state.clean,true);assert.equal(state.door,1);
});

test('only-spin skips detergent and water; switching program cannot bypass prerequisites',()=>{
  const state=createLaundryMachineState();load(state);laundryMachineAction(state,'program:2');
  laundryMachineAction(state,'soap');assert.equal(state.soapLvl,0);assert.match(state.notice,/không cần/);
  laundryMachineAction(state,'start');assert.equal(state.run,true);
  for(let i=0;i<6;i++){assert.equal(laundryMachineWaterAt(LAUNDRY_SIM_PROGRAMS[2],i),0);tick(state,1);}
  assert.equal(state.done,true);
  laundryMachineAction(state,'door');settle(state);load(state);
  laundryMachineAction(state,'program:0');laundryMachineAction(state,'start');assert.equal(state.run,false);
});

test('reset cancels every transfer and cycle without delayed callbacks or leaking supplies',()=>{
  for(const stage of ['load','soap','wash','unload']){
    const state=createLaundryMachineState();
    laundryMachineAction(state,'load');if(stage!=='load')settle(state);
    if(stage!=='load'){laundryMachineAction(state,'soap');if(stage!=='soap')settle(state);}
    if(stage==='wash'||stage==='unload'){laundryMachineAction(state,'start');tick(state,stage==='unload'?20:2);}
    if(stage==='unload')laundryMachineAction(state,'door');
    laundryMachineAction(state,'reset');tick(state,25);
    assert.deepEqual(state,createLaundryMachineState(),stage);
  }
});

test('SVG stays finite, scoped and deterministic through loading, soap, all programs and unloading',()=>{
  const state=createLaundryMachineState(),figure=createLaundryMachineFigure();let frames=0;
  const draw=()=>{
    const markup=figure.render(state,'washer-test');frames++;
    assert.doesNotMatch(markup,/NaN|Infinity|undefined|<script|<foreignObject|https?:\/\//);
    assert.equal(markup,figure.render(state,'washer-test'));
    const {document}=parseHTML('<html><body><svg>'+markup+'</svg></body></html>');
    const ids=[...document.querySelectorAll('[id]')].map(n=>n.id);
    assert.equal(ids.length,new Set(ids).size);
    for(const match of markup.matchAll(/url\(#([^)]*)\)/g))assert.ok(ids.includes(match[1]),match[1]);
    assert.ok(document.querySelector('[data-act=door]'));assert.ok(document.querySelector('[data-act=drawer]'));
  };
  draw();laundryMachineAction(state,'load');tick(state,.9);draw();settle(state);draw();
  laundryMachineAction(state,'soap');tick(state,1);draw();settle(state);draw();
  for(let program=0;program<3;program++){
    if(program>0){laundryMachineAction(state,'reset');load(state);}
    laundryMachineAction(state,'program:'+program);if(program===1)soap(state);laundryMachineAction(state,'start');
    assert.equal(state.prog,program);assert.equal(state.run,true);
    for(let i=0;i<5;i++){tick(state,LAUNDRY_SIM_PROGRAMS[program].T/5);draw();}
    tick(state,.1);laundryMachineAction(state,'door');tick(state,1.2);draw();settle(state);draw();
  }
  assert.ok(frames>=20);
});

test('model styles are Laundry-scoped, support both themes and compile for Safari 16',async()=>{
  const code=await readFile(new URL('../app/laundry-machine.css',import.meta.url));
  const sheet=postcss.parse(code);
  sheet.walkRules(rule=>{for(const selector of rule.selectors)assert.match(selector,/\.laundry-studio/);});
  assert.match(code.toString(),/data-theme=dark/);
  const result=transform({filename:'laundry-machine.css',code,targets:{safari:16<<16},errorRecovery:false});
  assert.equal(result.warnings.length,0);
});

test('React DOM controls complete a real model cycle, pause safely, link to drying and clean up animation',async()=>{
  const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});
  const dir=await mkdtemp(new URL('washer-interaction-',runtime));
  try{
    const entry=dir+'/entry.tsx',bundle=dir+'/bundle.mjs';
    await writeFile(entry,`import React from 'react';import {createRoot} from 'react-dom/client';import {LaundryMachineModel} from '../../components/laundry-machine-model';export {React,createRoot,LaundryMachineModel};`);
    await build({entryPoints:[entry],outfile:bundle,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning'});
    const runner=dir+'/run.mjs';
    await writeFile(runner,`import assert from 'node:assert/strict';import {parseHTML} from 'linkedom';
const {window,document}=parseHTML('<html><body><div class="iphone-shell"><main id="root"></main></div></body></html>');
globalThis.window=window;globalThis.document=document;globalThis.IS_REACT_ACT_ENVIRONMENT=true;
Object.defineProperty(document,'hidden',{value:false,writable:true});
window.Element.prototype.getClientRects=()=>[{width:350,height:700}];
window.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});
globalThis.IntersectionObserver=class{constructor(callback){this.callback=callback;}observe(){this.callback([{isIntersecting:true}]);}disconnect(){}};
let next=0,now=0;const pending=new Map();globalThis.requestAnimationFrame=callback=>{pending.set(++next,callback);return next;};globalThis.cancelAnimationFrame=id=>pending.delete(id);
const {React,createRoot,LaundryMachineModel}=await import('./bundle.mjs');const root=createRoot(document.getElementById('root')),follow=[];
const render=async suspended=>React.act(async()=>root.render(React.createElement(LaundryMachineModel,{onFollow:id=>follow.push(id),suspended})));
const button=prefix=>{const element=[...document.querySelectorAll('button')].find(el=>el.textContent.trim().startsWith(prefix));assert.ok(element,prefix);return element;};
const click=async prefix=>React.act(async()=>button(prefix).dispatchEvent(new window.Event('click',{bubbles:true})));
const named=async label=>React.act(async()=>{const el=[...document.querySelectorAll('button')].find(n=>n.getAttribute('aria-label')===label);assert.ok(el,label);el.dispatchEvent(new window.Event('click',{bubbles:true}));});
const advance=async frames=>React.act(async()=>{for(let i=0;i<frames;i++){now+=50;const callbacks=[...pending.values()];pending.clear();for(const fn of callbacks)fn(now);}});
const status=()=>document.querySelector('.la-machine-notice')?.textContent||'';
const visual=()=>document.querySelector('.la-machine-stage>svg>g').innerHTML;
await render(false);assert.equal(button('Thử máy giặt').getAttribute('aria-expanded'),'false');assert.ok(document.querySelectorAll('svg path').length>100);assert.equal(pending.size,0);
await click('Thử máy giặt');const emptyVisual=visual();
await click('Chạy thử');assert.match(status(),/trống/);
const pointer=async(target,type,x,y)=>React.act(async()=>{const e=new window.Event(type,{bubbles:true});Object.assign(e,{button:0,pointerId:1,pointerType:'touch',clientX:x,clientY:y});target.dispatchEvent(e);});
const canvas=()=>document.querySelector('.la-machine-stage>svg');
await pointer(document.querySelector('[data-act=door] path'),'pointerdown',120,100);await pointer(canvas(),'pointermove',120,140);await pointer(canvas(),'pointerup',120,140);assert.equal(visual(),emptyVisual,'Scrolling on the machine must not open its door');assert.equal(pending.size,0);
await pointer(document.querySelector('[data-act=door] path'),'pointerdown',120,100);await advance(3);await pointer(canvas(),'pointerup',120,100);await advance(20);assert.ok(button('Đóng cửa'),'A held tap opens the door');await click('Đóng cửa');await advance(20);
await click('Cho đồ vào');await advance(80);assert.match(status(),/Đã cho đồ/);
assert.notEqual(visual(),emptyVisual,'Loaded model must not flash back to the empty machine when React updates controls');
const loadedVisual=visual();await render(false);assert.equal(visual(),loadedVisual,'Parent render must preserve the current SVG frame');
await click('Thêm chất giặt');await advance(65);assert.match(status(),/Đã thêm chất giặt/);
await click('Nhanh');await click('Chạy thử');await advance(40);assert.ok(button('Tạm dừng'));
const guideVisual=visual();await named('Xem bài: Chất giặt cho vào đâu?');assert.ok(document.querySelector('[role="dialog"]'));assert.equal(pending.size,0);await named('Bước 2: Nước xả');await advance(40);assert.equal(visual(),guideVisual,'Reading a lesson pauses the background model');assert.deepEqual(follow,[]);await named('Đóng');assert.equal(document.querySelector('[role="dialog"]'),null);
await pointer(document.querySelector('[data-act=start] path'),'pointerdown',160,100);await advance(3);await pointer(canvas(),'pointerup',160,100);assert.ok(button('Tiếp tục'),'A held tap on the animated machine still pauses it');
const paused=document.querySelector('.la-machine-cycle strong').textContent,pausedVisual=visual();await advance(50);await render(false);assert.equal(visual(),pausedVisual,'Paused artwork must survive a React render');assert.equal(document.querySelector('.la-machine-cycle strong').textContent,paused);assert.equal(pending.size,0);
assert.equal(button('Cửa đang khóa').getAttribute('aria-disabled'),'true');await click('Cửa đang khóa');assert.match(status(),/khóa/);
await click('Tiếp tục');await render(true);assert.equal(pending.size,0);await advance(20);assert.equal(document.querySelector('.la-machine-cycle strong').textContent,paused);
await render(false);await advance(300);assert.match(status(),/Xong rồi/);assert.equal(document.querySelector('.la-machine-primary').textContent,'Lấy đồ ra');await click('Lấy đồ ra');await advance(80);assert.match(status(),/về giỏ/);assert.equal(document.querySelector('.la-machine-primary').textContent,'Thử mẻ mới');
await click('Chọn cách phơi');assert.deepEqual(follow,['dry']);await click('Làm lại');assert.match(status(),/trong giỏ/);assert.equal(pending.size,0);
await React.act(async()=>root.unmount());assert.equal(pending.size,0);console.log('PASS: real React DOM model flow, pause/locks, suspended panel, drying action, reset and RAF cleanup.');`);
    const result=await promisify(execFile)(process.execPath,[runner],{cwd:new URL('../',import.meta.url),maxBuffer:1024*1024});
    console.log(result.stdout.trim());
  }finally{await rm(dir,{recursive:true,force:true});}
});
