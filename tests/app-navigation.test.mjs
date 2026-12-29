import test from 'node:test';
import assert from 'node:assert/strict';
import {createAppNavigation,openAppNavigation,backAppNavigation,exitAppNavigation,hasAppBackDestination,shouldUseInternalAppBack} from '../lib/app-navigation.ts';

const route=(app,view='home',scrollTop=0,homePage=0)=>({app,view,entryView:view,scrollTop,homePage});
const open=(state,app,view='home',source=state.current)=>openAppNavigation(state,source,route(app,view,0,source.homePage));

test('Today → Ăn uống → back restores Today and its reading position',()=>{
 let state=open(createAppNavigation('guest',1),'today');
 state=open(state,'meal','recipes',{...state.current,scrollTop:624});
 assert.equal(shouldUseInternalAppBack(state,'recipes',true),false);
 state=backAppNavigation(state);
 assert.equal(state.current.app,'today');
 assert.equal(state.current.scrollTop,624);
 assert.equal(state.current.homePage,1);
 assert.equal(backAppNavigation(state).current.app,null);
 assert.equal(backAppNavigation(state).current.homePage,1);
});

test('Today → Tâm trạng direct link returns to Today; later internal views retain local back',()=>{
 let state=open(open(createAppNavigation('guest'),'today'),'mood','relax');
 assert.equal(shouldUseInternalAppBack(state,'relax',true),false);
 assert.equal(shouldUseInternalAppBack(state,'atmosphere',true),true);
 assert.equal(shouldUseInternalAppBack(state,'home',false),false);
 assert.equal(backAppNavigation(state).current.app,'today');
});

test('three-app chain returns in order and preserves the source app view',()=>{
 let state=open(open(createAppNavigation('member-a'),'today'),'meal','recipes');
 state=open(state,'shopping','home',{...state.current,view:'shopping',scrollTop:311});
 state=backAppNavigation(state);
 assert.equal(state.current.app,'meal');
 assert.equal(state.current.view,'shopping');
 assert.equal(state.current.entryView,'recipes');
 assert.equal(state.current.scrollTop,311);
 assert.equal(shouldUseInternalAppBack(state,'shopping',true),true);
 assert.equal(shouldUseInternalAppBack(state,'home',false),false);
 assert.equal(backAppNavigation(state).current.app,'today');
});

test('home exit clears every return destination before an unrelated app opens',()=>{
 let state=open(open(createAppNavigation('guest',2),'today'),'mood','relax');
 state=exitAppNavigation(state);
 assert.deepEqual(state.history,[]);
 assert.equal(state.current.app,null);
 assert.equal(state.current.homePage,0);
 state=open(state,'money');
 assert.equal(backAppNavigation(state).current.app,null);
 assert.equal(backAppNavigation(state).history.length,0);
});

test('apps opened from the home screen keep their existing internal back action',()=>{
 const state=open(createAppNavigation('guest',2),'meal','water');
 assert.equal(shouldUseInternalAppBack(state,'water',true),true);
 assert.equal(shouldUseInternalAppBack(state,'home',false),false);
 assert.equal(backAppNavigation(state).current.homePage,2);
});

test('a focused task source returns internally before the app link, including Checklist and a detail entry',()=>{
 const fromHome=open(createAppNavigation('guest',1),'tasks');
 const fromToday=open(open(createAppNavigation('guest'),'today'),'tasks','detail');
 const checklist={...route('checklist','home',614,1),checklist:{view:'list'}};
 const fromChecklist=openAppNavigation(open(createAppNavigation('guest',1),'checklist'),checklist,route('tasks','detail',0,1));
 for(const state of [fromHome,fromToday,fromChecklist]){
  const before=JSON.stringify(state);
  assert.equal(hasAppBackDestination(state,true),true);
  assert.equal(shouldUseInternalAppBack(state,'detail',true,true),true,'focused source owns the next return');
  assert.equal(shouldUseInternalAppBack(state,'detail',false,true),false,'a stale preference cannot invent an action');
  assert.equal(JSON.stringify(state),before);
 }
 assert.equal(shouldUseInternalAppBack(fromToday,'detail',true),false,'linked detail behavior is retained after leaving the source');
 assert.equal(shouldUseInternalAppBack(fromChecklist,'detail',true),false,'Checklist keeps its original return after leaving the source');
});

test('day tabs and links back to a previously opened app retain chronological history',()=>{
 let state=open(createAppNavigation('guest'),'today');
 state=open(state,'journal');
 state=open(state,'calendar');
 state=open(state,'today');
 assert.deepEqual(state.history.map(item=>item.app),[null,'today','journal','calendar']);
 for(const app of ['calendar','journal','today',null]){state=backAppNavigation(state);assert.equal(state.current.app,app);}
});

test('repeated taps do not insert stale or duplicate source screens',()=>{
 let state=open(createAppNavigation('guest'),'today');
 const source=state.current;
 state=open(state,'meal','recipes',source);
 state=open(state,'meal','recipes',source);
 assert.deepEqual(state.history.map(item=>item.app),[null,'today']);
 state=open(state,'shopping','home',source);
 assert.deepEqual(state.history.map(item=>item.app),[null,'today','meal']);
});

test('owner changes start fresh and navigation does not mutate saved snapshots',()=>{
 const initial=open(open(createAppNavigation('member-a'),'today'),'mood','relax');
 const snapshot=JSON.stringify(initial);
 const reset=createAppNavigation('member-b');
 assert.equal(backAppNavigation(reset).current.app,null);
 assert.equal(reset.owner,'member-b');
 backAppNavigation(initial);exitAppNavigation(initial);open(initial,'meal','water');
 assert.equal(JSON.stringify(initial),snapshot);
 assert.deepEqual(Object.keys(initial.current).sort(),['app','entryView','homePage','scrollTop','view']);
});

test('back with no history has a deterministic home fallback',()=>{
 const state=createAppNavigation('guest',1);
 assert.deepEqual(backAppNavigation(state),state);
});

test('unified app headers hide Back when opened directly from a home page',()=>{
 for(const app of ['today','tasks','profile','explore','coach','message','pack','incident'])for(const page of [0,1,2]){
  const state=open(createAppNavigation('guest',page),app);
  assert.equal(hasAppBackDestination(state),false);
  assert.equal(state.history.at(-1).app,null);
 }
});

test('Back is shown for a linked app and disappears after returning to its root source',()=>{
 for(const app of ['tasks','profile','explore','coach','message','pack','incident']){
  let state=open(open(createAppNavigation('guest'),'today'),app);
  assert.equal(hasAppBackDestination(state),true);
  state=backAppNavigation(state);
  assert.equal(state.current.app,'today');
  assert.equal(hasAppBackDestination(state),false);
  state=exitAppNavigation(state);
  assert.equal(hasAppBackDestination(state,true),false);
 }
});

test('Profile edits and avatar selection use local Back before leaving the profile',()=>{
 for(const linked of [false,true]){
  const initial=linked?open(createAppNavigation('guest'),'today'):createAppNavigation('guest');
  const state=open(initial,'profile');
  assert.equal(hasAppBackDestination(state,true),true);
  assert.equal(shouldUseInternalAppBack(state,'detail',true),true);
  assert.equal(hasAppBackDestination(state,false),linked);
 }
});

test('Explore guide Back returns to the catalog before leaving Explore and hides at its root',()=>{
 for(const linked of [false,true]){
  const initial=linked?open(createAppNavigation('guest'),'today'):createAppNavigation('guest');
  let state=open(initial,'explore');
  assert.equal(hasAppBackDestination(state,true),true);
  assert.equal(shouldUseInternalAppBack(state,'detail',true),true);
  assert.equal(hasAppBackDestination(state,false),linked);
  state=open(state,'meal','recipes',{...state.current,view:'detail',scrollTop:310});
  state=backAppNavigation(state);
  assert.equal(state.current.app,'explore');
  assert.equal(state.current.view,'detail');
  assert.equal(state.current.scrollTop,310);
  assert.equal(shouldUseInternalAppBack(state,'detail',true),true);
 }
});

test('Coach, Writing and Packing return through their source apps and Home clears the chain',()=>{
 let state=open(createAppNavigation('guest',2),'coach');
 state=open(state,'message','home',{...state.current,scrollTop:472});
 state=open(state,'pack','home',{...state.current,scrollTop:205});
 assert.equal(hasAppBackDestination(state),true);
 state=backAppNavigation(state);
 assert.equal(state.current.app,'message');
 assert.equal(state.current.scrollTop,205);
 assert.equal(hasAppBackDestination(state),true);
 state=backAppNavigation(state);
 assert.equal(state.current.app,'coach');
 assert.equal(state.current.scrollTop,472);
 assert.equal(hasAppBackDestination(state),false);
 state=open(state,'pack');
 state=exitAppNavigation(state);
 assert.equal(state.current.app,null);
 assert.deepEqual(state.history,[]);
 assert.equal(hasAppBackDestination(state),false);
});

test('tools opened from Checklist expose Back at their entry and restore the exact Checklist location',()=>{
 const checklist={view:'detail',id:'day-start',runId:'run-kept',scrollTop:527,focusIds:['day-start-1']};
 for(const app of ['tasks','notes','calendar','shopping','meal','moving','pack','documents','money','mood','homecare','message','focus','transport','health','incident','roommate','pausebuy']){
  const source={...route('checklist','home',214,1),checklist};
  const state=open(open(createAppNavigation('guest',1),'checklist'),app,'detail',source),snapshot=JSON.stringify(state);
  assert.equal(hasAppBackDestination(state),true);assert.equal(shouldUseInternalAppBack(state,'detail',true),false);
  assert.equal(shouldUseInternalAppBack(state,'another-view',true),false);
  const returned=backAppNavigation(state);assert.equal(returned.current.app,'checklist');assert.equal(returned.current.scrollTop,214);assert.equal(returned.current.homePage,1);assert.deepEqual(returned.current.checklist,checklist);
  assert.equal(JSON.stringify(state),snapshot);
 }
});

test('Checklist returns survive a tool chain, while Home and owner changes clear them',()=>{
 const checklist={view:'history',id:'custom-kept',runId:'old-run',scrollTop:312};
 let state=open(open(createAppNavigation('member-a',1),'checklist'),'meal','plan',{...route('checklist','home',0,1),checklist});
 state=open(state,'shopping');state=backAppNavigation(state);assert.equal(state.current.app,'meal');assert.equal(hasAppBackDestination(state),true);
 state=backAppNavigation(state);assert.deepEqual(state.current.checklist,checklist);
 const exited=exitAppNavigation(state);assert.deepEqual(exited.history,[]);assert.equal(exited.current.checklist,undefined);
 assert.equal(createAppNavigation('member-b').current.checklist,undefined);
 const unrelated=open(exited,'notes');assert.equal(hasAppBackDestination(unrelated),false);assert.equal(backAppNavigation(unrelated).current.checklist,undefined);
});

test('a Checklist list location returns to the Checklist app without opening another list',()=>{
 const state=open(open(createAppNavigation('guest',1),'checklist'),'calendar','home',{...route('checklist','home',0,1),checklist:{view:'list'}});
 assert.equal(hasAppBackDestination(state),true);const returned=backAppNavigation(state);assert.equal(returned.current.app,'checklist');assert.deepEqual(returned.current.checklist,{view:'list'});
 assert.equal(hasAppBackDestination(returned),false,'opened from a home page, Checklist only needs the Home button');
});

test('apps opened from Khám phá on page two go back to that page; other home pages keep only the Home button',()=>{
 const state=open(createAppNavigation('guest',1),'transport','home',{...route(null,'home',0,1),discover:true});
 assert.equal(hasAppBackDestination(state),true);assert.equal(shouldUseInternalAppBack(state,'detail',true),true,'an inner screen still closes first');
 const returned=backAppNavigation(state);assert.equal(returned.current.app,null);assert.equal(returned.current.homePage,1);assert.equal(returned.current.discover,true);assert.equal(returned.current.checklist,undefined);
 assert.equal(hasAppBackDestination(open(createAppNavigation('guest',2),'transport')),false);
 assert.equal(exitAppNavigation(state).current.discover,undefined);
});

test('desk decor returns inside Nhà ở before following its saved-content source link',()=>{
 const state=open(open(createAppNavigation('guest'),'profile'),'homecare');
 assert.equal(shouldUseInternalAppBack(state,'home',true,true),true);
 assert.equal(hasAppBackDestination(state,true),true);
 assert.equal(shouldUseInternalAppBack(state,'home',false,false),false);
 assert.equal(backAppNavigation(state).current.app,'profile');
});
