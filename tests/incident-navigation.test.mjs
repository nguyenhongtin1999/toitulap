import test from 'node:test';
import assert from 'node:assert/strict';
import {createAppNavigation,openAppNavigation,backAppNavigation,exitAppNavigation,hasAppBackDestination} from '../lib/app-navigation.ts';
import {openIncidentScreen,readIncidentScreen,incidentDetailView,incidentCatalogueNavigation} from '../lib/incident-navigation.ts';
const route=(app,view='home',scrollTop=0,homePage=0)=>({app,view,entryView:view,scrollTop,homePage});

test('an incident opens a full detail destination and Back restores the catalogue reading position',()=>{
 const initial=openAppNavigation(createAppNavigation('A'),route(null),route('incident'));
 const source={...initial.current,scrollTop:568},before=JSON.stringify(initial);
 const detail=openIncidentScreen(initial,source,'incident','power');
 assert.deepEqual(readIncidentScreen(detail.current.view),{kind:'detail',id:'power',tab:'guide'});
 assert.ok(hasAppBackDestination(detail));assert.equal(detail.current.scrollTop,0);
 const back=backAppNavigation(detail);assert.equal(back.current.app,'incident');assert.equal(back.current.view,'home');assert.equal(back.current.scrollTop,568);
 assert.equal(JSON.stringify(initial),before);
});

test('search, assistant and live-activity launches retain a catalogue before returning to their source',()=>{
 for(const app of [null,'coach','today'])for(const tab of ['guide','ticket']){
  const initial=app?openAppNavigation(createAppNavigation('A',2),route(null,'home',0,2),route(app,'home',0,2)):createAppNavigation('A',2);
  const source={...initial.current,scrollTop:309};let state=openIncidentScreen(initial,source,'incident','scam',tab);
  assert.equal(state.history.at(-1).app,'incident');assert.equal(state.history.at(-1).view,'home');
  state=backAppNavigation(state);assert.equal(state.current.app,'incident');
  state=backAppNavigation(state);assert.equal(state.current.app,app);assert.equal(state.current.scrollTop,309);assert.equal(state.current.homePage,2);
 }
});

test('switching guide and ticket replaces the detail and never duplicates Back entries or restores a wrong scroll position',()=>{
 let state=openIncidentScreen(createAppNavigation('A'),route(null),'incident','key');
 const count=state.history.length;state=openIncidentScreen(state,{...state.current,scrollTop:870},'incident','key','ticket');
 assert.equal(state.history.length,count);assert.equal(state.current.scrollTop,0);assert.equal(readIncidentScreen(state.current.view).tab,'ticket');
 state=openIncidentScreen(state,state.current,'incident','key','guide');assert.equal(state.history.length,count);
 assert.equal(backAppNavigation(state).current.view,'home');
});

test('repeated taps and replacing the incident from search do not grow a stale route stack',()=>{
 const source=route(null),first=openIncidentScreen(createAppNavigation('A'),source,'incident','key');
 assert.equal(openIncidentScreen(first,source,'incident','key'),first);
 const second=openIncidentScreen(first,source,'incident','vehicle');assert.equal(second.history.length,first.history.length);assert.equal(readIncidentScreen(second.current.view).id,'vehicle');
 assert.equal(backAppNavigation(second).current.view,'home');
});

test('a linked tool returns to the exact incident and tab, and Home or owner change clears it',()=>{
 let state=openIncidentScreen(createAppNavigation('A'),route(null),'incident','rent','ticket');
 state=openAppNavigation(state,{...state.current,scrollTop:611},route('money','budget'));
 state=backAppNavigation(state);assert.equal(state.current.view,incidentDetailView('rent','ticket'));assert.equal(state.current.scrollTop,611);
 assert.equal(backAppNavigation(state).current.view,'home');assert.equal(exitAppNavigation(state).history.length,0);
 assert.deepEqual(createAppNavigation('B').history,[]);assert.equal(createAppNavigation('B').current.app,null);
 assert.ok(!JSON.stringify(state).includes('completedSteps'));
});

test('Checklist destinations and their selected record survive an incident detour',()=>{
 const initial=createAppNavigation('A',1),checklist={view:'detail',id:'prepare-room',runId:'r2'},source={...initial.current,checklist,scrollTop:217};
 let state=openIncidentScreen(initial,source,'incident','fire-flood');state=backAppNavigation(backAppNavigation(state));
 assert.deepEqual(state.current.checklist,checklist);assert.equal(state.current.scrollTop,217);
});

test('invalid route shapes fall back to the catalogue instead of rendering an unrelated view',()=>{
 for(const value of [undefined,'home','incident/scam','incident/scam/other','incident/../../guide','incident/<script>/guide'])assert.deepEqual(readIncidentScreen(value),{kind:'list'});
 assert.throws(()=>incidentDetailView('../scam'));
});

test('reopening the incident app catalogue consumes the detail return and does not leave a duplicate catalogue in Back',()=>{
 const initial=openAppNavigation(createAppNavigation('A'),route(null),route('coach'));
 const detail=openIncidentScreen(initial,{...initial.current,scrollTop:197},'incident','phone','ticket');
 const catalogue=incidentCatalogueNavigation(detail,'incident');assert.equal(catalogue.current.view,'home');assert.equal(backAppNavigation(catalogue).current.app,'coach');
 assert.equal(incidentCatalogueNavigation(catalogue,'incident'),catalogue);
});
