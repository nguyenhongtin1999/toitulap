import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';

const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});
const dir=await mkdtemp(new URL('task-hub-rotation-',runtime)),outfile=dir+'/rotation.mjs';
await build({entryPoints:[new URL('../lib/task-hub-rotation.ts',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',logLevel:'warning'});
const {startHubAutoRotation,advanceHubRail}=await import(pathToFileURL(outfile).href);
test.after(()=>rm(dir,{recursive:true,force:true}));

class Target{
 listeners=new Map();
 addEventListener(type,fn){if(!this.listeners.has(type))this.listeners.set(type,new Set());this.listeners.get(type).add(fn);}
 removeEventListener(type,fn){this.listeners.get(type)?.delete(fn);}
 emit(type,event={}){for(const fn of this.listeners.get(type)||[])fn(event);}
 count(){return [...this.listeners.values()].reduce((sum,set)=>sum+set.size,0);}
}
function harness(count=5){
 const original={window:globalThis.window,document:globalThis.document,IntersectionObserver:globalThis.IntersectionObserver};
 let now=0,serial=0,reduced=false,observer;
 const timers=new Map(),window=new Target(),document=new Target(),rail=new Target(),moves=[];
 window.setTimeout=(fn,ms)=>{const id=++serial;timers.set(id,{at:now+ms,fn});return id;};window.clearTimeout=id=>timers.delete(id);window.matchMedia=()=>({matches:reduced});
 document.hidden=false;document.activeElement=null;document.documentElement={dataset:{}};
 Object.assign(rail,{children:Array.from({length:count},(_,index)=>({offsetLeft:9+index*200})),scrollLeft:0,clientWidth:192,scrollWidth:count*192+Math.max(0,count-1)*8});
 rail.contains=node=>node===rail||rail.children.includes(node);
 rail.scrollTo=options=>{moves.push({...options,at:now});rail.scrollLeft=options.left;rail.emit('scroll');};
 globalThis.window=window;globalThis.document=document;globalThis.IntersectionObserver=class{constructor(fn){this.fn=fn;observer=this;}observe(node){assert.equal(node,rail);}disconnect(){this.disconnected=true;}};
 const advance=ms=>{const end=now+ms;for(;;){const next=[...timers.entries()].filter(([,timer])=>timer.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;now=next[1].at;timers.delete(next[0]);next[1].fn();}now=end;};
 return {rail,window,document,moves,timers,advance,show:(visible=true)=>observer?.fn([{isIntersecting:visible,intersectionRatio:visible?1:0}]),reduce:()=>{reduced=true;},restore:()=>Object.assign(globalThis,original),observer:()=>observer};
}

test('suggestions advance only after seven seconds, retain the reading interval, and loop at the last card',()=>{
 const h=harness();let stop;
 try{stop=startHubAutoRotation(h.rail);h.show();h.advance(6999);assert.equal(h.moves.length,0);h.advance(1);assert.deepEqual(h.moves[0],{left:200,behavior:'smooth',at:7000});h.advance(200);h.rail.emit('scroll');h.advance(20800);assert.equal(h.rail.scrollLeft,800);assert.equal(h.moves[1].at,14000,'native animation scroll events do not postpone the seven-second clock');h.advance(7000);assert.deepEqual(h.moves.at(-1),{left:0,behavior:'auto',at:35000});}
 finally{stop?.();h.restore();}
});
test('manual scrolling, touch, focus and mouse hover pause or restart a full seven-second interval',()=>{
 const h=harness();let stop;
 try{
  stop=startHubAutoRotation(h.rail);h.show();h.advance(6000);h.rail.scrollLeft=400;h.rail.emit('wheel');h.advance(6999);assert.equal(h.moves.length,0);h.advance(1);assert.equal(h.rail.scrollLeft,600);
  h.rail.emit('pointerdown');h.rail.emit('touchstart');h.window.emit('pointercancel');h.advance(21000);assert.equal(h.moves.length,1,'native touch scrolling stays paused after pointer cancellation');h.window.emit('touchend');h.advance(6999);assert.equal(h.moves.length,1);h.advance(1);assert.equal(h.moves.length,2);
  h.rail.emit('focusin');h.advance(14000);assert.equal(h.moves.length,2);h.rail.emit('focusout',{relatedTarget:null});h.advance(7000);assert.equal(h.moves.length,3);
  h.rail.emit('pointerenter',{pointerType:'mouse'});h.advance(14000);assert.equal(h.moves.length,3);h.rail.emit('pointerleave',{pointerType:'mouse'});h.advance(7000);assert.equal(h.moves.length,4);
 }finally{stop?.();h.restore();}
});
test('hidden and offscreen suggestions never rotate; cleanup cancels the clock and all listeners',()=>{
 const h=harness();let stop;
 try{
  stop=startHubAutoRotation(h.rail);h.advance(14000);assert.equal(h.moves.length,0);h.show();h.advance(6000);h.document.hidden=true;h.document.emit('visibilitychange');h.advance(14000);assert.equal(h.moves.length,0);
  h.document.hidden=false;h.document.emit('visibilitychange');h.advance(6999);assert.equal(h.moves.length,0);h.advance(1);assert.equal(h.moves.length,1);
  h.show(false);h.advance(14000);assert.equal(h.moves.length,1);h.show();assert.equal(h.timers.size,1);stop();assert.equal(h.timers.size,0);assert.equal(h.rail.count()+h.window.count()+h.document.count(),0);assert.equal(h.observer().disconnected,true);h.advance(14000);assert.equal(h.moves.length,1);
 }finally{stop?.();h.restore();}
});
test('reduced motion changes cards without animation and suggestions use their current measured offsets',()=>{
 const h=harness();let stop;
 try{h.reduce();stop=startHubAutoRotation(h.rail);h.show();h.advance(7000);assert.equal(h.moves[0].behavior,'auto');h.rail.children.forEach((card,index)=>card.offsetLeft=11+index*250);h.rail.scrollWidth=1192;advanceHubRail(h.rail);assert.equal(h.moves.at(-1).left,500);}
 finally{stop?.();h.restore();}
});
test('a single suggestion creates neither a timer nor listeners',()=>{
 const h=harness(1);try{const stop=startHubAutoRotation(h.rail);h.advance(28000);assert.equal(h.timers.size,0);assert.equal(h.moves.length,0);assert.equal(h.rail.count()+h.window.count()+h.document.count(),0);stop();}finally{h.restore();}
});
