import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {startBackSwipe,moveBackSwipe,finishBackSwipe,topSystemBackModal,listenSystemBack,dispatchSystemBack} from '../lib/system-back.ts';
import {createAppNavigation,openAppNavigation,backAppNavigation,shouldUseInternalAppBack} from '../lib/app-navigation.ts';
import {openIncidentScreen,readIncidentScreen} from '../lib/incident-navigation.ts';

const pointer=(patch={})=>({pointerId:1,clientX:8,clientY:400,timeStamp:100,isPrimary:true,button:0,...patch});
const right=patch=>pointer({clientX:108,timeStamp:400,...patch});

test('a rightward left-edge gesture returns once; taps, vertical/bottom swipes, leftward drags and cancelled paths do not',()=>{
 const start=startBackSwipe(pointer());assert.ok(finishBackSwipe(start,right()));
 for(const end of [right({clientX:18}),right({clientX:-50}),right({clientY:520}),right({clientX:8,clientY:300}),right({timeStamp:1400}),right({timeStamp:0}),right({pointerId:2}),right({isPrimary:false})])assert.equal(finishBackSwipe(start,end),false);
 assert.equal(startBackSwipe(pointer({isPrimary:false})),null);assert.equal(startBackSwipe(pointer({button:2})),null);
 const vertical=moveBackSwipe(start,pointer({clientX:18,clientY:460}));assert.equal(finishBackSwipe(vertical,right()),false);
 const leftward=moveBackSwipe(start,pointer({clientX:-20}));assert.equal(finishBackSwipe(leftward,right()),false);
 assert.equal(moveBackSwipe(start,pointer({pointerId:2})),null);assert.equal(finishBackSwipe(null,right()),false);
});

function shell(){
 const root={modals:[],ownerDocument:{defaultView:{Event,getComputedStyle:node=>({zIndex:node.z||'auto'})}},querySelectorAll(){return this.modals;}};
 const modal=(z='auto',parentElement=root)=>Object.assign(new EventTarget(),{z,parentElement,hidden:false,closest(){return this.hidden?{}:null;},getClientRects(){return this.visible===false?[]:[{}];}});
 return {root,modal};
}

test('only the painted modal receives Back; hidden/inert layers and lower z-index portals stay untouched',()=>{
 const {root,modal}=shell(),lower=modal('220'),upper=modal('350');root.modals=[upper,lower];
 assert.equal(topSystemBackModal(root),upper);
 let lowerCalls=0,upperCalls=0,pages=0;
 const cleanupLower=listenSystemBack(lower,()=>lowerCalls++),cleanupUpper=listenSystemBack(upper,()=>upperCalls++);
 dispatchSystemBack(root,()=>pages++);assert.deepEqual([lowerCalls,upperCalls,pages],[0,1,0]);
 upper.hidden=true;dispatchSystemBack(root,()=>pages++);assert.deepEqual([lowerCalls,upperCalls,pages],[1,1,0]);
 upper.hidden=false;upper.visible=false;assert.equal(topSystemBackModal(root),lower);
 cleanupLower();cleanupUpper();let hasModal;
 dispatchSystemBack(root,value=>{hasModal=value;});assert.equal(hasModal,true,'An unregistered modal must not be treated as an ordinary page');
 root.modals=[];dispatchSystemBack(root,value=>{hasModal=value;pages++;});assert.equal(hasModal,false);assert.equal(pages,1);
});

test('modal listener cleanup removes stale close callbacks and a busy consumer can consume Back without closing',()=>{
 const {root,modal}=shell(),dialog=modal('220');root.modals=[dialog];let closes=0,fallback=0;
 const cleanup=listenSystemBack(dialog,()=>closes++);dispatchSystemBack(root,()=>fallback++);assert.equal(closes,1);
 cleanup();dispatchSystemBack(root,()=>fallback++);assert.equal(closes,1);assert.equal(fallback,1);
 const busy=listenSystemBack(dialog,()=>{});dispatchSystemBack(root,()=>fallback++);assert.equal(fallback,1);busy();
});

test('back swipes traverse every app root and return to the correct home page, without opening Recents',()=>{
 const apps=['today','tasks','profile','explore','coach','message','pack','incident','shopping','meal','documents','money','health','transport','mood','clothing','homecare','notes','journal','calendar','focus','moving','pets','laundry','pausebuy','roommate','mentalMath'];
 for(const app of apps)for(const homePage of [0,1,2]){
  let state=openAppNavigation(createAppNavigation('guest',homePage),{app:null,homePage,scrollTop:0},{app,homePage,scrollTop:0,view:'home',entryView:'home'});
  if(finishBackSwipe(startBackSwipe(pointer()),right()))state=backAppNavigation(state);
  assert.equal(state.current.app,null,app);assert.equal(state.current.homePage,homePage);assert.equal(state.history.length,0);
 }
});

test('a gesture uses the existing local-back decision and preserves an incident detail, linked tool and catalogue return',()=>{
 let state=openIncidentScreen(createAppNavigation('guest',1),{app:null,homePage:1,scrollTop:0},'incident','rent','ticket');
 const incident={...state.current,scrollTop:611};
 state=openAppNavigation(state,incident,{app:'money',homePage:1,scrollTop:0,view:'budget',entryView:'budget'});
 assert.equal(shouldUseInternalAppBack(state,'budget',true),false);
 state=backAppNavigation(state);assert.equal(state.current.scrollTop,611);assert.deepEqual(readIncidentScreen(state.current.view),{kind:'detail',id:'rent',tab:'ticket'});
 state=backAppNavigation(state);assert.equal(state.current.view,'home');
 const direct=openAppNavigation(createAppNavigation('guest'),{app:null,homePage:0,scrollTop:0},{app:'health',homePage:0,scrollTop:0,view:'home',entryView:'home'});
 assert.equal(shouldUseInternalAppBack(direct,'visit',true),true);
});

test('the shell has no bottom gesture; the left edge allows native vertical pans and keeps the Recents icon',async()=>{
 const page=await readFile(new URL('../app/page.tsx',import.meta.url),'utf8');
 assert.doesNotMatch(page,/dragStart|onPointerDown=\{pointerDown\}|onPointerUp=\{pointerUp\}|Mở ứng dụng gần đây/);
 assert.match(page,/aria-label="Hoạt động gần đây"/);
 assert.match(page,/onBack=\{handleSystemBack\}/);
 const css=await readFile(new URL('../app/system-back-gesture.css',import.meta.url),'utf8');
 assert.match(css,/\.iphone-shell>\.system-back-gesture\{/);assert.match(css,/inset:0 auto 0 0/);assert.match(css,/width:max\(18px,env\(safe-area-inset-left\)\)/);assert.match(css,/touch-action:pan-y/);
 assert.doesNotMatch(css,/safe-area-inset-bottom|touch-action:none/);assert.doesNotMatch(page,/vuốt lên từ mép dưới/);
});
