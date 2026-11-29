import React from 'react';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {HouseWorkspace} from '../components/house-workspace';
import {HouseRoomArt,HouseItemArt,HouseSticker,HouseDecorObjectArt} from '../components/house-genz-art';
import {HouseGenZHero,HouseGenZSpaces,HouseGenZDecor,HouseGenZLookStrip,HouseGenZApps,HouseGenZGuides,HouseGenZObjects,HouseGenZProgress,HouseGenZGuideCover} from '../components/house-genz';
import {HOUSE_SPACES,HOUSE_APPS,HOUSE_LOOKS,HOUSE_GUIDES,HOUSE_CLEAN,HOUSE_ORGANIZE,HOUSE_ESSENTIALS,HOUSE_OBJECTS} from '../content/house-catalog';
import {emptyHome,type HomeState} from '../lib/life-tools';
import {emptyHouseOS} from '../lib/house-os.mjs';
import {validLifeRecord} from '../lib/life-records.mjs';
import type {HouseOSState,HouseView} from '../lib/house-types';
import {fixture} from './house-ui-fixture';

const noop=()=>{},events:string[]=[];
const nodes=(element:any):any[]=>!element||typeof element!=='object'?[]:Array.isArray(element)?element.flatMap(nodes):[element,...nodes(element.props?.children)];
const controls=(element:any)=>nodes(element).filter(node=>node.type==='button');
const catalogBefore=JSON.stringify({HOUSE_SPACES,HOUSE_APPS,HOUSE_LOOKS,HOUSE_GUIDES});
const hero=HouseGenZHero({space:'desk',onDecor:()=>events.push('decor'),onClean:()=>events.push('clean')});
for(const button of controls(hero))button.props.onClick();assert.deepEqual(events.splice(0),['decor','clean']);
for(const space of HOUSE_SPACES){
 const picker=HouseGenZSpaces({space:space.id,allRooms:false,onPick:id=>events.push(id)}),buttons=controls(picker);
 assert.equal(buttons.length,8);assert.equal(buttons.filter(b=>b.props['aria-pressed']).length,1);
 assert.ok(buttons.find(b=>b.props['aria-pressed'])!.props['aria-label'].includes(space.title));
 for(const [index,button] of buttons.entries()){
  const room=HOUSE_SPACES[index],count=HOUSE_LOOKS.filter(look=>look.space===room.id).length;
  assert.equal(button.props['aria-label'],`Chọn ${room.title} · ${count} ý tưởng`);button.props.onClick();
 }
 assert.deepEqual(events.splice(0),HOUSE_SPACES.map(room=>room.id));
 assert.equal(controls(HouseGenZSpaces({space:space.id,allRooms:true,onPick:noop})).filter(b=>b.props['aria-pressed']).length,0);
 const html=renderToStaticMarkup(<HouseGenZHero space={space.id} onDecor={noop} onClean={noop}/>);
 assert.ok(html.includes(`data-house-room="${space.id}"`));assert.ok(html.includes(space.title));
}
const apps=HouseGenZApps({onNavigate:id=>events.push(id)});
for(const button of controls(apps))button.props.onClick();assert.deepEqual(events.splice(0),['decor','clean','organize','essentials','objects','chores','homebook','fix','guides']);
const look=HOUSE_LOOKS[1],decor=HouseGenZDecor({look,pinned:true,onOpen:item=>events.push('open:'+item.id),onPin:()=>events.push('pin'),onStudio:()=>events.push('objects')});
for(const button of controls(decor))button.props.onClick();assert.deepEqual(events.splice(0),['pin','open:'+look.id,'open:'+look.id,'objects']);
assert.equal(controls(decor).find(b=>b.props['aria-pressed'])!.props['aria-label'],'Bỏ ghim '+look.title);
for(const button of controls(HouseGenZLookStrip({looks:HOUSE_LOOKS,onOpen:item=>events.push(item.id)})))button.props.onClick();assert.deepEqual(events.splice(0),HOUSE_LOOKS.map(item=>item.id));
const guideCards=HouseGenZGuides({guides:HOUSE_GUIDES,onOpen:item=>events.push(item.id)});
for(const [index,button] of controls(guideCards).entries()){
 assert.ok(renderToStaticMarkup(button).includes(HOUSE_GUIDES[index].steps.length+' bước'));button.props.onClick();
}
assert.deepEqual(events.splice(0),HOUSE_GUIDES.map(item=>item.id));

const checkMarkup=(html:string)=>{
 assert.doesNotMatch(html,/undefined|NaN|Lorem ipsum/);
 for(const match of html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g))assert.ok(/aria-label=/.test(match[1])||match[2].replace(/<[^>]*>/g,'').trim(),'Accessible control name');
 for(const image of html.matchAll(/<img\b([^>]*)>/g))assert.match(image[1],/alt="[^"]+"/);
};
for(const app of HOUSE_APPS){
 const html=renderToStaticMarkup(<HouseItemArt kind={app.id}/>);checkMarkup(html);assert.match(html,/<svg[^>]*aria-hidden="true"/);
 assert.ok(html.includes(`data-house-art="${app.id}"`));checkMarkup(renderToStaticMarkup(<HouseSticker kind={app.id}/>));
}
for(const space of HOUSE_SPACES){const html=renderToStaticMarkup(<HouseRoomArt space={space.id}/>);checkMarkup(html);assert.match(html,/<svg[^>]*aria-hidden="true"/);}

const chosen=HOUSE_OBJECTS.slice(0,3).map(object=>object.id),objectBefore=JSON.stringify(HOUSE_OBJECTS);
const objectCards=HouseGenZObjects({objects:HOUSE_OBJECTS,selected:chosen,onToggle:id=>events.push(id)});
const objectInputs=nodes(objectCards).filter(node=>node.type==='input');
assert.equal(objectInputs.length,HOUSE_OBJECTS.length);
for(const [index,input] of objectInputs.entries()){
 assert.equal(input.props.checked,chosen.includes(HOUSE_OBJECTS[index].id));
 assert.equal(input.props['aria-label'],'Chọn '+HOUSE_OBJECTS[index].name);input.props.onChange();
}
assert.deepEqual(events.splice(0),HOUSE_OBJECTS.map(object=>object.id));assert.equal(JSON.stringify(HOUSE_OBJECTS),objectBefore);
assert.deepEqual(chosen,HOUSE_OBJECTS.slice(0,3).map(object=>object.id));
for(const object of HOUSE_OBJECTS){const html=renderToStaticMarkup(<HouseDecorObjectArt id={object.id}/>);checkMarkup(html);assert.ok(html.includes('data-house-object="'+object.id+'"'));assert.match(html,/<svg[^>]*aria-hidden="true"/);}
for(const plan of [...HOUSE_CLEAN,...HOUSE_ORGANIZE])for(let checked=0;checked<=plan.steps.length;checked++){
 const html=renderToStaticMarkup(<HouseGenZProgress title={plan.title} checked={checked} total={plan.steps.length}/>);checkMarkup(html);
 assert.equal((html.match(/role="progressbar"/g)||[]).length,1);assert.ok(html.includes('aria-valuenow="'+checked+'"'));assert.ok(html.includes('aria-valuemax="'+plan.steps.length+'"'));
 assert.ok(html.includes(checked+'/'+plan.steps.length+' bước đã đánh dấu'));assert.doesNotMatch(html,/hoàn tất|nhà đã sạch/i);
}
checkMarkup(renderToStaticMarkup(<HouseGenZProgress title="Không có bước" checked={0} total={0}/>));
for(const guide of HOUSE_GUIDES){const html=renderToStaticMarkup(<HouseGenZGuideCover guide={guide}/>);checkMarkup(html);assert.ok(html.includes(guide.note));assert.ok(html.includes(guide.steps.length+' bước'));}

const loaded=emptyHouseOS() as HouseOSState;loaded.room='desk';loaded.pins=[HOUSE_LOOKS[0].id];
loaded.checks[HOUSE_CLEAN.find(p=>p.space==='desk')!.id]=[HOUSE_CLEAN.find(p=>p.space==='desk')!.steps[0]];
loaded.checks[HOUSE_ORGANIZE.find(p=>p.space==='desk')!.id]=[HOUSE_ORGANIZE.find(p=>p.space==='desk')!.steps[0]];
loaded.essentials[HOUSE_ESSENTIALS[0].id]='have';loaded.project.name='Góc của mình';loaded.project.items=[{id:'manual-1',name:'Phí giao',quantity:1,price:'',owned:false}];
const cases:HomeState[]=[{...emptyHome(),os:emptyHouseOS() as HouseOSState},{...emptyHome(),os:loaded},{...emptyHome(),light:true,sessions:{desk:{checks:[],done:false}}}];
const render=(view:HouseView,dark=false)=>renderToStaticMarkup(<div className="iphone-shell" data-theme={dark?'dark':'light'}><HouseWorkspace view={view} isDark={dark} onViewChange={noop} onAppearance={noop} onOpen={noop} onExitGuardChange={noop} onLiveChange={noop} onTask={noop} onOpenShopping={noop} onReminder={noop} legacy={<div data-legacy-home="true">Việc nhà cũ</div>}/></div>);
let screens=0;
for(const home of cases){
 assert.equal(validLifeRecord('ttl-life-home-v1',home),true);fixture.values.home=structuredClone(home);const before=JSON.stringify(fixture.values.home);
 for(const view of ['home',...HOUSE_APPS.map(app=>app.id)] as HouseView[])for(const dark of [false,true]){
  const html=render(view,dark);screens++;checkMarkup(html);assert.match(html,/house-os house-genz/);
  if(view==='chores')assert.match(html,/data-legacy-home="true"/);else assert.match(html,/data-save-group="home"/);
  if(view==='home'){assert.match(html,/house-genz-hero/);assert.match(html,/house-genz-look-strip/);assert.match(html,/house-genz-tool-grid/);assert.match(html,/house-genz-guide-grid/);}
  else assert.ok(html.includes('house-genz-section-heading heading-'+view),'Each subview has its own illustrated heading');
  if(view==='clean'){assert.match(html,/Không trộn chất tẩy/);assert.match(html,/house-genz-plan-banner/);}
  if(view==='organize')assert.match(html,/house-genz-plan-banner plan-organize/);
  if(view==='objects'){assert.match(html,/app không báo giá thị trường/);assert.match(html,/house-genz-object-grid/);for(const object of HOUSE_OBJECTS)assert.ok(html.includes('data-house-object="'+object.id+'"'));}
 }
 assert.equal(JSON.stringify(fixture.values.home),before,'Rendering must preserve old and current Home data');
}
fixture.values.home={...emptyHome(),os:loaded};
assert.match(render('clean'),/aria-valuenow="1"/);assert.match(render('organize'),/aria-valuenow="1"/);
// A hub launch selects the actual plan/room on its first render, without saving a new room preference.
const returnState=JSON.stringify(fixture.values.home);
const continued=(view:HouseView,initialTask:any)=>renderToStaticMarkup(<HouseWorkspace view={view} initialTask={initialTask} isDark={false} onViewChange={noop} onAppearance={noop} onOpen={noop} onExitGuardChange={noop} onLiveChange={noop} onTask={noop} onOpenShopping={noop} onReminder={noop} legacy={null}/>);
let resume=continued('clean',{kind:'plan',id:'clean-sink',nonce:1});assert.ok(resume.includes('Bồn rửa gọn một lượt'));assert.match(resume,/data-house-room="kitchen"/);assert.match(resume,/<button[^>]*aria-pressed="true"[^>]*>Bồn rửa gọn một lượt/);
resume=continued('objects',{kind:'project',nonce:2});assert.match(resume,/Bản decor của mình/);assert.ok(resume.includes('Phí giao'));assert.doesNotMatch(resume,/house-genz-object-grid/);
const pendingEssential=HOUSE_ESSENTIALS.find(e=>e.space==='kitchen')!;fixture.values.home.os!.essentials[pendingEssential.id]='need';resume=continued('essentials',{kind:'essentials',status:'need',nonce:3});assert.ok(resume.includes(pendingEssential.name),'a needed item in another room is visible immediately');delete fixture.values.home.os!.essentials[pendingEssential.id];assert.equal(JSON.stringify(fixture.values.home),returnState);assert.equal(fixture.writes.length,0);
fixture.conflicts={home:{}};const conflicted=render('home');assert.match(conflicted,/Chọn bản Nhà ở muốn tiếp tục/);assert.doesNotMatch(conflicted,/house-genz-hero/);
fixture.conflicts={};fixture.ready=false;assert.match(render('home'),/Đang mở không gian Nhà/);assert.doesNotMatch(render('home'),/house-genz-hero/);
assert.equal(fixture.writes.length,0);assert.equal(JSON.stringify({HOUSE_SPACES,HOUSE_APPS,HOUSE_LOOKS,HOUSE_GUIDES}),catalogBefore);
console.log(JSON.stringify({screens,room_illustrations:8,tool_illustrations:8,object_illustrations:HOUSE_OBJECTS.length,exact_callbacks:true,legacy_and_conflict_states:true,browser_layout_tested:false}));
