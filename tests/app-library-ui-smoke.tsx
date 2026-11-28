import {MINI_APP_DIRECTORY} from '../content/mini-app-directory.ts';
import React, {act, useState} from 'react';
import {mock} from 'node:test';
import {createRoot} from 'react-dom/client';
import {parseHTML} from 'linkedom';
import assert from 'node:assert/strict';
import {AppLibrary} from '../components/app-library';
import {APP_LIBRARY_GROUPS, createLibraryScrollMemory, searchLibraryApps, type LibraryApp} from '../lib/app-library';
import {AppQuickActionPanel} from '../components/app-quick-action-panel';
import {findAppQuickAction} from '../lib/app-quick-actions';
import {readFile} from 'node:fs/promises';
import {SYSTEM_BACK_EVENT} from '../lib/system-back';

const {window, document} = parseHTML('<html><body><main class="iphone-shell"><div class="account-underlay"><div id="root"></div></div></main></body></html>');
Object.assign(globalThis, {window, document, HTMLElement:window.HTMLElement, IS_REACT_ACT_ENVIRONMENT:true});
Object.defineProperty(document,'hidden',{value:false,writable:true});
Object.defineProperty(document,'activeElement',{value:null,writable:true});
(window.HTMLElement.prototype as any).focus=function(){Object.defineProperty(document,'activeElement',{value:this,writable:true});};
mock.timers.enable({apis:['setTimeout']});
const groups = APP_LIBRARY_GROUPS;
assert.equal(groups.length,8);
assert.ok(groups.every(group=>group.ids.length>=2&&group.ids.length<=4));
const actualIds = MINI_APP_DIRECTORY.map(app=>app.id);
const groupedIds = groups.flatMap(group=>[...group.ids]);
assert.equal(new Set(groupedIds).size,groupedIds.length,'An app belongs to exactly one category');
assert.deepEqual([...groupedIds].sort(),actualIds.sort(),'Categories cover the actual full app catalogue');
const overrides: Record<string,Partial<Omit<LibraryApp,'id'>>> = {
  homecare:{title:'Nhà ở',shortTitle:'Nhà ở',subtitle:'Góc sống của bạn',keywords:['bàn làm việc','decor']},
  laundry:{title:'Giặt đồ',shortTitle:'Giặt đồ',subtitle:'Chăm đồ mỗi ngày',keywords:['khăn','vết bẩn']},
  documents:{title:'Giấy tờ',shortTitle:'Giấy tờ',subtitle:'Giữ giấy tờ cần thiết'},
};
const apps: LibraryApp<(typeof groupedIds)[number]>[] = groupedIds.map(id => ({id,title:id,shortTitle:id,subtitle:'Công cụ hằng ngày',keywords:[],...overrides[id]}));
assert.equal(apps.length,27);
assert.deepEqual(searchLibraryApps(apps,'  NHA   O ').map(a=>a.id),['homecare']);
assert.deepEqual(searchLibraryApps(apps,'giat do').map(a=>a.id),['laundry']);
assert.deepEqual(searchLibraryApps(apps,'khan vet').map(a=>a.id),['laundry']);
assert.deepEqual(searchLibraryApps(apps,'giay to').map(a=>a.id),['documents']);
assert.equal(searchLibraryApps(apps,'không có từ này').length,0);
assert.equal(searchLibraryApps(apps,'   ').length,27);
const overlaps = [{id:'other',title:'Lời nhắn',shortTitle:'Lời nhắn',subtitle:'Cho bạn',keywords:[]}, ...apps];
assert.equal(searchLibraryApps(overlaps,'nha o')[0].id,'homecare','An exact app name ranks before incidental keyword matches');

const host = document.querySelector('#root')!;
const root = createRoot(host);
let query = '', closed = 0, shown = true, scope = 'owner-a';
let scrollMemory = createLibraryScrollMemory();
const opened: string[] = [];
const quickOpened: string[] = [];
const actions: {app:string;key:string;target:unknown}[] = [];
function Fixture() {
  const [quickApp,setQuickApp] = useState<string|null>(null);
  const app = apps.find(item=>item.id===quickApp);
  return <>{shown && <AppLibrary key={scope} apps={apps} groups={groups} query={query}
    onQueryChange={value=>{query=value;}} scrollMemory={scrollMemory}
    onClose={()=>closed++} onOpen={id=>opened.push(id)}
    onQuickActions={id=>{quickOpened.push(id);setQuickApp(id);}}
    renderGlyph={item=><span className="app-glyph" data-id={item.id}/>}/>}
    {shown && app && <AppQuickActionPanel app={app} icon={<span className="app-glyph" data-panel-icon={app.id}/>}
      onClose={()=>setQuickApp(null)} onAction={key=>{actions.push({app:app.id,key,target:findAppQuickAction(app.id,key)?.target});setQuickApp(null);}}/>}</>;
}
const render = async (value=query) => {
  query = value;
  await act(async () => { root.render(<Fixture/>); });
};
const click = async (selector:string) => {
  const button = host.querySelector(selector);
  assert.ok(button,selector);
  await act(async()=>{button.dispatchEvent(new window.Event('click',{bubbles:true}));});
};
const escape = async () => {
  const event = new window.Event('keydown',{bubbles:true,cancelable:true});
  Object.defineProperty(event,'key',{value:'Escape'});
  await act(async()=>{host.querySelector('[role=dialog]')!.dispatchEvent(event);});
  assert.equal(event.defaultPrevented,true);
};
const systemBack = async () => {
  const event = new window.Event(SYSTEM_BACK_EVENT,{bubbles:true,cancelable:true});
  await act(async()=>{host.querySelector('[role=dialog]')!.dispatchEvent(event);});
  assert.equal(event.defaultPrevented,true);
};
await render();
assert.equal(host.querySelectorAll('.app-library-folder').length,8);
assert.equal(host.querySelectorAll('.app-library-app-grid .app-library-app').length,27);
assert.equal(host.querySelectorAll('.app-library-more,.app-library-group-panel').length,0);
assert.deepEqual(Array.from(host.querySelectorAll('.app-library-folder header em')).map(n=>Number(n.textContent)),groups.map(g=>g.ids.length));
for (const button of host.querySelectorAll('.app-library-app-grid button')) {
  await act(async()=>{button.dispatchEvent(new window.Event('click',{bubbles:true}));});
}
assert.deepEqual([...opened].sort(),[...groupedIds].sort(),'Every icon directly launches its correct app once');
assert.equal(host.querySelectorAll('.app-library-folder').length,8);
await render('NHA O');
assert.equal(host.querySelectorAll('.app-library-results > button').length,1);
assert.equal(host.querySelector('.app-library-results strong')!.textContent,'Nhà ở');
await act(async()=>{host.querySelector('form')!.dispatchEvent(new window.Event('submit',{bubbles:true,cancelable:true}));});
assert.equal(opened.at(-1),'homecare');
await escape();
assert.equal(query,'','Escape clears active search first');
assert.equal(closed,0);
await render();
assert.equal(host.querySelectorAll('.app-library-folder').length,8);
await render('không có từ này');
assert.equal(host.querySelectorAll('.app-library-results > button').length,0);
assert.ok(host.textContent?.includes('Chưa tìm thấy ứng dụng'));
await click('[aria-label="Xóa tìm kiếm"]');
assert.equal(query,'');
await render('giat do');
await systemBack();
assert.equal(query,'','System Back clears search first');
assert.equal(closed,0);
await render('   ');
assert.equal(host.querySelectorAll('.app-library-folder').length,8);
const before=opened.length;
await act(async()=>{host.querySelector('form')!.dispatchEvent(new window.Event('submit',{bubbles:true,cancelable:true}));});
assert.equal(opened.length,before,'Submitting empty search never opens an arbitrary app');
await systemBack();
assert.equal(closed,1,'System Back closes the library when no search is active');
await escape();
assert.equal(closed,2);
await click('[aria-label="Đóng thư viện ứng dụng"]');
assert.equal(closed,3);

// Position is retained by the live parent session, across real component unmounts.
await render('');
const region = () => host.querySelector<HTMLElement>('.app-library-scroll')!;
const emit = async (element:Element|Document|Window,type:string,patch:object={}) => act(async()=>{
  const event = new window.Event(type,{bubbles:true,cancelable:true});Object.assign(event,patch);element.dispatchEvent(event);
});
const scrollTo = async (top:number) => {region().scrollTop=top;await emit(region(),'scroll');};
const remount = async () => {shown=false;await render();shown=true;await render();};
await scrollTo(137);
assert.equal(scrollMemory.overviewTop,137);
await remount();
assert.equal(region().scrollTop,137,'Closing and reopening restores the overview position');
await render('nha o');
assert.equal(region().scrollTop,0,'A new search starts at its own top');
await scrollTo(31);
await remount();
assert.equal(region().scrollTop,31,'Reopening the same search restores its result position');
await click('[aria-label="Xóa tìm kiếm"]');
await render();
assert.equal(region().scrollTop,137,'Clearing search returns to the previous group position');

const icon = (id:string) => {const button=host.querySelector(`[data-id="${id}"]`)?.closest('button');assert.ok(button,id);return button as HTMLButtonElement;};
const point = (patch:object={}) => ({pointerId:1,isPrimary:true,button:0,clientX:120,clientY:400,pointerType:'touch',...patch});
const pointer = (element:Element,type:string,patch:object={}) => emit(element,type,point(patch));
const freshClick = async (element:Element) => {await pointer(element,'pointerdown');await pointer(element,'pointerup');await emit(element,'click',{detail:1});};
const modal = () => document.querySelector<HTMLElement>('.quick-action-menu');
const cancel = () => document.querySelector<HTMLButtonElement>('.quick-action-cancel')!;
const actionButton = (title:string) => {const button=Array.from(document.querySelectorAll<HTMLButtonElement>('.quick-action-list button')).find(e=>e.textContent?.startsWith(title));assert.ok(button,title);return button;};
const hold = async (id:string) => {icon(id).focus();await pointer(icon(id),'pointerdown');await act(async()=>mock.timers.tick(520));assert.ok(modal(),id);};

// A tap saves the latest position even before a queued native scroll event arrives.
region().scrollTop=173;
const beforeLaunch=opened.length;
await freshClick(icon('laundry'));
assert.equal(opened.at(-1),'laundry');
assert.equal(scrollMemory.overviewTop,173);
assert.equal(opened.length,beforeLaunch+1);

await hold('money');
assert.equal(host.querySelectorAll('.app-library-folder').length,8,'The library remains mounted under the shared panel');
assert.equal(document.querySelector<HTMLElement>('.account-underlay')!.inert,true);
assert.equal(document.activeElement,modal());
const routesBeforeRelease=opened.length;
await pointer(actionButton('Chia hoá đơn'),'pointerup');
await emit(actionButton('Chia hoá đơn'),'click',{detail:1});
await emit(icon('money'),'click',{detail:1});
assert.equal(actions.length,0,'The release that opened the panel cannot select an action');
assert.equal(opened.length,routesBeforeRelease,'A held icon never performs a trailing app launch');
assert.ok(modal());
await freshClick(cancel());
assert.equal(modal(),null);
assert.equal(document.activeElement,icon('money'));
assert.equal(region().scrollTop,173);
assert.equal(document.querySelector<HTMLElement>('.account-underlay')!.inert,false);

await hold('money');await freshClick(actionButton('Chia hoá đơn'));
assert.deepEqual(actions.at(-1),{app:'money',key:'bill',target:{app:'money',view:'bill'}});
await hold('laundry');await freshClick(actionButton('Đong nước giặt'));
assert.deepEqual(actions.at(-1),{app:'laundry',key:'dose',target:{app:'laundry',view:'dose'}});

const quickBeforeDrag=quickOpened.length;
await pointer(icon('laundry'),'pointerdown');await pointer(icon('laundry'),'pointermove',{clientY:435});
await act(async()=>mock.timers.tick(600));await emit(icon('laundry'),'click',{detail:1});
assert.equal(quickOpened.length,quickBeforeDrag,'Native vertical scrolling cancels a pending hold');
assert.equal(modal(),null);assert.equal(opened.length,routesBeforeRelease);
await emit(icon('laundry'),'keydown',{key:'F10',shiftKey:true});assert.ok(modal());
await emit(modal()!,SYSTEM_BACK_EVENT);assert.equal(modal(),null);
assert.equal(host.querySelectorAll('.app-library-folder').length,8,'Back closes only the quick-action panel');

await render('giat do');await hold('laundry');
assert.equal(host.querySelectorAll('.app-library-results > button').length,1,'Search results also offer the shared panel');
await emit(document,'keydown',{key:'Escape'});assert.equal(modal(),null);
await scrollTo(29);await remount();assert.equal(region().scrollTop,29);
await click('[aria-label="Xóa tìm kiếm"]');await render();assert.equal(region().scrollTop,173);
await remount();assert.equal(region().scrollTop,173);
scrollMemory=createLibraryScrollMemory();scope='owner-b';await render();
assert.equal(region().scrollTop,0,'A different account session starts with a fresh view position');
await pointer(icon('laundry'),'pointerdown');
await act(async()=>{root.unmount();});
await act(async()=>mock.timers.tick(1000));assert.equal(modal(),null);mock.timers.reset();
console.log('PASS: 27 direct launches; library/shared-panel hold, release, fresh bill/dose actions, scroll cancellation, keyboard, Back/focus; overview/search positions survive remounts and reset for a new owner; pending holds cancel on unmount');
