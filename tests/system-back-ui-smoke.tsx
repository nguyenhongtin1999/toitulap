import assert from 'node:assert/strict';
import {SystemBackGesture} from '../components/system-back-gesture';
import {useSystemBack} from '../components/use-system-back';
import {listenSystemBack} from '../lib/system-back';

const fakeWindow=Object.assign(new EventTarget(),{Event,getComputedStyle:(node:any)=>({zIndex:node.z||'auto'})});
(globalThis as any).window=fakeWindow;
const root:any={ownerDocument:{defaultView:fakeWindow},modals:[],querySelectorAll(){return this.modals;}};
const sensor={capture:null as number|null,closest:()=>root,setPointerCapture(id:number){this.capture=id;},hasPointerCapture(id:number){return this.capture===id;},releasePointerCapture(){this.capture=null;}};
const pointer=(patch:any={})=>({pointerId:1,isPrimary:true,button:0,clientX:8,clientY:400,timeStamp:100,currentTarget:sensor,stopPropagation(){},preventDefault(){},...patch});
const end=(patch:any={})=>pointer({clientX:108,timeStamp:400,...patch});
const frame:any={index:0,refs:[],effects:[]};(globalThis as any).__backHarness=frame;
const calls:boolean[]=[];
const render=(key='guest:health:visit')=>{frame.index=0;return SystemBackGesture({contextKey:key,onBack:modal=>calls.push(modal)}).props;};
let props=render();const cleanup=frame.effects[0]();
assert.equal(props['aria-hidden'],'true');
props.onPointerDown(pointer());assert.equal(sensor.capture,1);props.onPointerMove(pointer({clientX:48,timeStamp:200}));props.onPointerUp(end());assert.deepEqual(calls,[false]);assert.equal(sensor.capture,null);
props.onPointerUp(end());assert.equal(calls.length,1,'One completed gesture returns once');
props.onPointerDown(pointer({clientX:180,clientY:790}));props.onPointerUp(end({clientX:180,clientY:690}));assert.equal(calls.length,1,'The old upward bottom-edge motion must not navigate');
props.onPointerDown(pointer());props.onPointerMove(pointer({clientY:460}));props.onPointerUp(end());assert.equal(calls.length,1,'A vertical pan must not turn into Back');
for(const cancellation of ['onPointerCancel','onLostPointerCapture']){props.onPointerDown(pointer());props[cancellation](pointer());props.onPointerUp(end());assert.equal(calls.length,1,cancellation);}
props.onPointerDown(pointer());fakeWindow.dispatchEvent(new Event('blur'));props.onPointerUp(end());assert.equal(calls.length,1);
props.onPointerDown(pointer());fakeWindow.dispatchEvent(new Event('resize'));props.onPointerUp(end());assert.equal(calls.length,1);
props.onPointerDown(pointer());const secondTouch=new Event('pointerdown');Object.defineProperty(secondTouch,'isPrimary',{value:false});fakeWindow.dispatchEvent(secondTouch);props.onPointerUp(end());assert.equal(calls.length,1);
props.onPointerDown(pointer());props=render('other-owner:health:visit');props.onPointerUp(end());assert.equal(calls.length,1,'Owner changes invalidate a started gesture');
props.onPointerDown(pointer());props=render('other-owner:health:home');props.onPointerUp(end());assert.equal(calls.length,1,'Route changes invalidate a started gesture');
const modal:any=Object.assign(new EventTarget(),{parentElement:root,z:'220',closest:()=>null,getClientRects:()=>[{}]});
props.onPointerDown(pointer());root.modals=[modal];props.onPointerUp(end());assert.equal(calls.length,1,'A modal opened mid-gesture must remain open');
let closed=0;const stop=listenSystemBack(modal,()=>closed++);
props.onPointerDown(pointer());props.onPointerUp(end());assert.equal(closed,1);assert.equal(calls.length,1,'The page under a modal must not return');
props.onPointerDown(pointer());root.modals=[];props.onPointerUp(end());assert.equal(calls.length,1,'A modal that disappeared mid-gesture must not expose the page to that gesture');
stop();cleanup();

// The shared hook binds after a portal has mounted, cleans up, and consumes Back while busy.
let bound=0;const holder={current:null as HTMLElement|null};
frame.effects=[];useSystemBack(holder,()=>bound++);assert.equal(frame.effects[0](),undefined);
holder.current=modal;root.modals=[modal];frame.effects=[];useSystemBack(holder,()=>bound++);const unbind=frame.effects[0]();
props.onPointerDown(pointer());props.onPointerUp(end());assert.equal(bound,1);
unbind();frame.effects=[];useSystemBack(holder,()=>{});const unbindBusy=frame.effects[0]();
props.onPointerDown(pointer());props.onPointerUp(end());assert.equal(bound,1);assert.equal(calls.length,1);unbindBusy();
console.log('PASS: actual gesture handlers cover completion, capture, cancel, lost capture, blur, multi-touch, owner/route changes and modal changes; shared portal Back mounts and cleans up correctly. Native Safari gesture arbitration is not exercised.');
