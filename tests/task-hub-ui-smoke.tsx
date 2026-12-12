import {cloneElement,isValidElement,type ReactElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import assert from 'node:assert/strict';
import {TaskHub} from '../components/task-hub';
import {collectTaskHub,hubQuickDays,HUB_APP_IDS,HUB_APP_NAMES,type HubSession} from '../lib/task-hub';
import {localDay,shiftDay,applyTaskAction,type PersonalTask} from '../lib/task-board';
import {CHECKLIST_TEMPLATES} from '../content/checklist-catalog.mjs';
import {checklistPeriod} from '../lib/checklists.mjs';
import {emptyFinance,emptyDiary,emptyPantry,emptyShopping} from '../lib/everyday';
import {emptyPacking,emptyHome} from '../lib/life-tools';
import {emptyClothing} from '../lib/clothing-records.mjs';
import {emptyPapers} from '../lib/papers-os.mjs';
import {emptyMoving,newRoom} from '../lib/moving';
import {emptyPets,newPet,PET_AWAY_CHECKS} from '../lib/pet-care.mjs';
import {PAPER_TEMPLATES} from '../content/papers-catalog';
import {HOUSE_CLEAN} from '../content/house-catalog';
import {PET_SCENARIOS} from '../content/pet-catalog';
import {dispatchSystemBack,finishBackSwipe,startBackSwipe} from '../lib/system-back';

type Harness={state:number;ref:number;values:Record<number,any>;refs:Record<number,any>;updates:number[];effects:(()=>void|(()=>void))[];life:any;connections:any};
let frame:Harness={state:0,ref:0,values:{},refs:{},updates:[],effects:[],life:null,connections:null},records:PersonalTask[]=[],writes=0,fail=false,renders=0,actions=0;
const state=(index:number):any=>frame.values[index];
const events:{notices:string[];sources:any[]}={notices:[],sources:[]},at=Date.now();
const basic:HubSession={filter:'all',app:'all',query:'',sort:'smart'};
const task=(extra:Partial<PersonalTask>={}):PersonalTask=>({id:'test-task',text:'Chuẩn bị cho buổi khám',createdAt:'10:00',promoted:true,done:false,hub:{stage:'intention',app:'health',waitingFor:'',updatedAt:at},...extra});
const text=(tree:any):string=>tree==null||typeof tree==='boolean'?'':Array.isArray(tree)?tree.map(text).join(''):typeof tree==='object'?text(tree.props?.children):String(tree);
const expand=(tree:any):any=>{if(tree==null||typeof tree!=='object')return tree;if(Array.isArray(tree))return tree.map(expand);if(typeof tree.type==='function')return expand(tree.type(tree.props));if(!isValidElement(tree))return tree;const element=tree as ReactElement<any>,children=expand(element.props?.children);return cloneElement(element,{},...(Array.isArray(children)?children:[children]));};
const nodes=(tree:any):any[]=>tree==null||typeof tree!=='object'?[]:Array.isArray(tree)?tree.flatMap(nodes):[tree,...nodes(tree.props?.children)];
const find=(tree:any,label:string)=>{const item=nodes(tree).find(n=>n.type==='button'&&(n.props['aria-label']===label||text(n)===label));assert.ok(item,label);return item;};
const click=(tree:any,label:string)=>{const item=find(tree,label);assert.notEqual(item.props.disabled,true,label+' enabled');item.props.onClick();actions++;};
const render=(values:Record<number,any>={},life:any={},connections:any={},rootReady=true,props:Partial<Parameters<typeof TaskHub>[0]>={},refs:Record<number,any>={})=>{
 frame={state:0,ref:0,values:{8:at,...values},refs,updates:[],effects:[],life:{ready:true,conflicts:{},values:{},...life},connections:{ready:true,errors:[],extras:{checklists:null,laundry:null},...connections}};(globalThis as any).__hubHarness=frame;
 const raw=TaskHub({owner:'owner-A',ready:rootReady,items:records,tickets:{},onChange:next=>{writes++;if(fail)return false;records=next;return true;},notify:m=>events.notices.push(m),onOpen:link=>events.sources.push(link),renderAppIcon:(id,size)=> <span className={'app-glyph glyph-'+size} data-home-glyph={id}/>,receiptIds:[],onUndoImport:()=>{},...props}),effects=[...frame.effects],tree=expand(raw),html=renderToStaticMarkup(raw);renders++;
 assert.doesNotMatch(html,/NaN|undefined|Mẫu việc|Mở theo điều đang cần|task-template-library|th-connections|Việc ở khắp nơi/);return {tree,html,effects,refs:frame.refs};
};
let view=render();assert.match(view.html,/Một chỗ trống, cho dự định mới/);assert.match(view.html,/task-art\/work-desk-v2.webp/);assert.equal(records.length,0);assert.equal(writes,0);assert.equal(nodes(view.tree).filter(n=>n.type==='button'&&n.props['aria-pressed']===true).length,0,'no filters before the first work');assert.equal(nodes(view.tree).some(n=>n.props?.className==='th-stats'||n.props?.className==='th-controls'),false,'an empty page shows no zero counts or controls');assert.equal(nodes(view.tree).filter(n=>n.type==='button'&&/Thêm dự định|Giữ một dự định/.test(text(n))).length,1,'one way to add the first work');
click(view.tree,'Giữ một dự định');assert.equal(state(3).item.hub.stage,'intention');assert.equal(writes,0,'opening editor does not save');
const newDraft=state(3);newDraft.item.text='Một dự định thực tế';newDraft.item.notes='Bước nhỏ tiếp theo';
view=render({3:newDraft});assert.match(view.html,/data-initial-focus="field"/);assert.equal(nodes(view.tree).find(n=>n.props?.role==='dialog').props['data-scroll-body'],true);
nodes(view.tree).find(n=>n.type==='form').props.onSubmit({preventDefault(){}});assert.equal(records.length,1);assert.equal(records[0].text,'Một dự định thực tế');assert.equal(records[0].hub?.stage,'intention');assert.equal(state(3),null);actions++;
let saved=records[0],entry=collectTaskHub({items:records,values:{},at})[0];
view=render({2:entry.id});click(view.tree,'Hoàn thành '+saved.text);assert.equal(records[0].done,true);const completionUndo=state(6);
view=render({6:completionUndo});click(view.tree,'Hoàn tác');assert.equal(records[0].done,false);assert.equal(state(6),null);
view=render({2:entry.id});click(view.tree,'Tạm cất');assert.ok(records[0].archivedAt);view=render({0:{...basic,filter:'parked'},2:entry.id});click(view.tree,'Đưa về bàn');assert.equal(records[0].archivedAt,undefined);
view=render({2:entry.id});click(view.tree,'Xoá');assert.ok(records[0].deletedAt);view=render({0:{...basic,filter:'trash'},2:entry.id});click(view.tree,'Khôi phục');assert.equal(records[0].deletedAt,undefined);
view=render({2:entry.id});click(view.tree,'Xoá');const trashBefore=JSON.stringify(records);view=render({0:{...basic,filter:'trash'},2:entry.id});click(view.tree,'Xoá vĩnh viễn');assert.equal(JSON.stringify(records),trashBefore,'opening permanent deletion does not delete');const purgeRecord=state(9);view=render({9:purgeRecord});click(view.tree,'Giữ lại');assert.equal(JSON.stringify(records),trashBefore);view=render({9:purgeRecord});click(view.tree,'Xác nhận xoá');assert.equal(records.length,0);records=[saved];
// Storage failure retains both the draft and the prior record, with a visible retry message.
const before=JSON.stringify(records),draft={item:{...records[0],text:'Bản sửa chưa lưu'},baseline:JSON.stringify(records[0])};fail=true;
view=render({3:draft});nodes(view.tree).find(n=>n.type==='form').props.onSubmit({preventDefault(){}});assert.equal(JSON.stringify(records),before);assert.ok(state(3));assert.match(state(7),/Chưa lưu được/);fail=false;
// The snapshot guard rejects overwriting a newer saved record.
records=[{...records[0],text:'Bản mới từ nơi khác'}];const attempts=writes;view=render({3:draft});nodes(view.tree).find(n=>n.type==='form').props.onSubmit({preventDefault(){}});assert.equal(writes,attempts);assert.ok(state(3));assert.match(state(7),/đã thay đổi/);
view=render({3:draft});click(view.tree,'Đóng');assert.equal(state(5),true);assert.ok(state(3));view=render({3:draft,5:true});click(view.tree,'Bỏ thay đổi');assert.equal(state(3),null);
// All sources can hold a manual intention, without generating an example record.
view=render({4:'browse'});for(const id of HUB_APP_IDS){assert.ok(text(view.tree).includes(HUB_APP_NAMES[id]));find(view.tree,'Thêm dự định cho '+HUB_APP_NAMES[id]);const panel=nodes(view.tree).find(n=>n.props?.role==='dialog');assert.match(find(panel,'Xem việc từ '+HUB_APP_NAMES[id]).props.className,/home-app-icon/);assert.equal(nodes(panel).filter(n=>n.props?.['data-home-glyph']===id).length,1,'canonical source glyph '+id);}click(view.tree,'Thêm dự định cho Sức khoẻ');assert.equal(state(3).item.hub.app,'health');assert.equal(writes,attempts);
// Native source work exposes a source action, no hub completion shortcut.
records=[];const life={values:{pantry:{meals:[{id:'lunch',title:'Bữa trưa đã chọn',day:localDay(),status:'planned',slot:'trua'}]}}};view=render({},life);assert.match(view.html,/Bữa trưa đã chọn/);click(view.tree,'Mở Ăn uống: Bữa trưa đã chọn');assert.equal(events.sources.at(-1).recordId,'lunch');assert.equal(nodes(view.tree).some(n=>n.props?.['aria-label']==='Hoàn thành Bữa trưa đã chọn'),false);assert.equal(records.length,0);
view=render({},life,{ready:false});assert.doesNotMatch(view.html,/Bữa trưa đã chọn/);assert.equal(find(view.tree,'Thêm dự định').props.disabled,true);view=render({},life,{},false);assert.doesNotMatch(view.html,/Bữa trưa đã chọn/);
view=render({}, {...life,conflicts:{pantry:true}});assert.match(view.html,/Một số nguồn cần bạn đối chiếu/);assert.doesNotMatch(view.html,/Bữa trưa đã chọn/);click(view.tree,'Ăn uống');assert.equal(events.sources.at(-1).app,'meal');
view=render({}, {},{errors:['Checklist']});assert.match(view.html,/Chưa đọc được Checklist/);
click(view.tree,'Checklist');assert.equal(events.sources.at(-1).app,'checklist');
// Editing legacy source work must save the source and stage actually displayed.
records=[task({id:'legacy',text:'Nhận áo ở tiệm',source:'Giặt đồ',hub:undefined})];let legacyEntry=collectTaskHub({items:records,values:{},at})[0];view=render({2:legacyEntry.id});click(view.tree,'Sửa Nhận áo ở tiệm');let legacyEditor=state(3);
view=render({2:legacyEntry.id,3:legacyEditor});let selects=nodes(view.tree).filter(n=>n.type==='select');assert.equal(selects.at(-1).props.value,'laundry');nodes(view.tree).find(n=>n.type==='form').props.onSubmit({preventDefault(){}});assert.equal(records[0].hub?.app,'laundry');
records=[task({id:'idea',text:'Một dự định chưa chọn làm',promoted:false,kind:'idea',source:'Sức khoẻ',hub:undefined})];legacyEntry=collectTaskHub({items:records,values:{},at})[0];view=render({2:legacyEntry.id});click(view.tree,'Sửa Một dự định chưa chọn làm');legacyEditor=state(3);view=render({2:legacyEntry.id,3:legacyEditor});selects=nodes(view.tree).filter(n=>n.type==='select');assert.equal(selects.find(n=>n.props.children?.some?.((c:any)=>c?.props?.value==='intention')).props.value,'intention');click(view.tree,'Đóng');assert.equal(state(3),null);assert.notEqual(state(5),true,'closing untouched legacy work should not report an unsaved change');
// Native receipt launches preserve their specific record identity.
records=[];
// Start/resume are explicit writes with undo; native source cards never get these controls.
records=[task({id:'startable'})];let startEntry=collectTaskHub({items:records,values:{},at})[0];view=render({2:startEntry.id});click(view.tree,'Bắt đầu làm');assert.equal(records[0].hub?.stage,'doing');let startUndo=state(6);view=render({6:startUndo});click(view.tree,'Hoàn tác');assert.equal(records[0].hub?.stage,'intention');
records=[task({id:'resume',hub:{stage:'waiting',app:'health',waitingFor:'Chờ bản trả lời',updatedAt:at}})];startEntry=collectTaskHub({items:records,values:{},at})[0];fail=true;view=render({2:startEntry.id});click(view.tree,'Tiếp tục làm');assert.equal(records[0].hub?.stage,'waiting');assert.match(state(7),/Chưa lưu được/);fail=false;view=render({2:startEntry.id});click(view.tree,'Tiếp tục làm');assert.equal(records[0].hub?.stage,'doing');startUndo=state(6);view=render({6:startUndo});click(view.tree,'Hoàn tác');assert.equal(records[0].hub?.waitingFor,'Chờ bản trả lời');
records=[];
view=render({}, {},{extras:{checklists:null,laundry:{receipts:[{id:'receipt-1',shop:'Tiệm A',status:'waiting',items:[{id:'shirts',count:2}],received:{shirts:0},qualityChecked:false,note:'',issueNote:'',estimatedTotal:null,pickupDate:localDay(),createdAt:new Date().toISOString()}]}}});click(view.tree,'Mở Giặt đồ: Nhận đồ ở Tiệm A');assert.equal(events.sources.at(-1).recordId,'receipt-1');
records=Array.from({length:28},(_,i)=>task({id:'row-'+i,text:'Việc số '+i}));view=render();assert.equal(nodes(view.tree).filter(n=>n.type==='article').length,4);click(view.tree,'Xem 28 mục của Sức khoẻ');assert.equal(state(0).app,'health');view=render({0:{...basic,app:'health'}});assert.equal(nodes(view.tree).filter(n=>n.type==='article').length,12);click(view.tree,'Xem thêm 12 mục');assert.equal(state(1),24);view=render({0:{...basic,query:'khong co ket qua'}});assert.match(view.html,/Chưa có việc phù hợp/);assert.equal(nodes(view.tree).filter(n=>n.type==='article').length,0);
// The source filter is a dialog action, and choosing a source retains the current search/stage/sort.
records=[task({id:'health-waiting',text:'Hẹn lịch khám',hub:{stage:'waiting',app:'health',waitingFor:'Chờ lịch',updatedAt:at}}),task({id:'money-intention',text:'Ghi chi phí',hub:{stage:'intention',app:'money',waitingFor:'',updatedAt:at}})];
const sourceSnapshot=JSON.stringify(records),sourceWrites=writes,filtered={...basic,filter:'waiting',query:'hẹn',sort:'date'} as HubSession;
view=render({0:filtered});click(view.tree,'Nguồn công việc');assert.equal(state(4),'filter');assert.equal(find(view.tree,'Nguồn công việc').props['aria-haspopup'],'dialog');
const search=nodes(view.tree).find(n=>n.props?.role==='search');assert.equal(search.type,'div');assert.equal(nodes(search).find(n=>n.type==='input').props.type,'search');
view=render({0:filtered,4:'filter'});assert.match(view.html,/Chọn nguồn công việc/);assert.equal(text(nodes(view.tree).find(n=>n.props?.className==='th-source-group')).includes('Sức khoẻ'),true);assert.equal(text(nodes(view.tree).find(n=>n.props?.className==='th-source-group')).includes('Ví'),false);assert.equal(nodes(view.tree).find(n=>n.type==='details').props.open,false);
const sourcePanel=nodes(view.tree).find(n=>n.props?.role==='dialog');assert.equal(sourcePanel.props['data-initial-focus'],'panel');for(const id of HUB_APP_IDS){const glyphs=nodes(sourcePanel).filter(n=>n.props?.['data-home-glyph']===id);assert.equal(glyphs.length,1);assert.match(glyphs[0].props.className,/glyph-regular/);assert.equal(nodes(sourcePanel).some(n=>n.props?.['aria-label']==='Thêm dự định cho '+HUB_APP_NAMES[id]),false,'filter only selects a source');}
click(view.tree,'Xem việc từ Sức khoẻ');assert.deepEqual(state(0),{...filtered,app:'health'});assert.equal(state(4),null);
view=render({0:{...filtered,app:'health'}});click(view.tree,'Thêm dự định');assert.equal(state(3).item.hub.app,'health');assert.equal(writes,sourceWrites,'the page add action opens a source-specific draft without saving');
for(const sort of ['smart','date','source'] as const){view=render({0:{...filtered,app:'health'},1:24});const control=nodes(view.tree).find(n=>n.type==='select'&&n.props['aria-label']==='Sắp xếp công việc');assert.deepEqual(nodes(control).filter(n=>n.type==='option').map(n=>n.props.value),['smart','date','source']);control.props.onChange({target:{value:sort}});actions++;assert.deepEqual(state(0),{...filtered,app:'health',sort});assert.equal(state(1),sort==='date'?24:12);assert.equal(writes,sourceWrites,'sorting never writes source data');}
view=render({0:{...filtered,app:'health'},4:'filter'});click(view.tree,'Xem mọi nguồn');assert.deepEqual(state(0),{...filtered,app:'all'});
view=render({0:{...filtered,app:'health'},4:'filter'});click(view.tree,'Đóng');assert.equal(state(4),null);assert.equal(state(0).app,'health');
// Browse shows all active sources; empty sources stay available inside the collapsed section.
view=render({0:filtered,4:'browse'});assert.equal(text(nodes(view.tree).find(n=>n.props?.className==='th-source-group')).includes('Ví'),true);click(view.tree,'Xem việc từ Ví');assert.deepEqual(state(0),{...basic,app:'money',sort:'date'});assert.equal(JSON.stringify(records),sourceSnapshot);assert.equal(writes,sourceWrites);
view=render({4:'browse'}, {},{},false);assert.equal(find(view.tree,'Thêm dự định cho Sức khoẻ').props.disabled,true);assert.match(view.html,/Đang đọc bản lưu/);
// Contextual chip counts include only the selected source and query, across each state.
records=[task({id:'wait-match',text:'Hẹn buổi khám',hub:{stage:'waiting',app:'health',waitingFor:'Chờ lịch',updatedAt:at}}),task({id:'done-match',text:'Hẹn tái khám',done:true}),task({id:'other-source',text:'Hẹn chuyển khoản',hub:{stage:'doing',app:'money',waitingFor:'',updatedAt:at}})];
view=render({0:{...basic,app:'health',query:'hen'}});let rail=nodes(view.tree).find(n=>n.props?.['aria-label']==='Lọc trạng thái');assert.ok(rail);for(const label of ['Còn giữ1','Đang chờ1','Đã xong1','Đang dở0','Dự định0'])assert.ok(text(rail).includes(label),label);assert.match(text(nodes(view.tree).find(n=>n.props?.className==='th-stats')),/Quá hạn.*Hôm nay.*Đang chờ/);
// Persist loaded pages, wait for native sources, then restore the retained route position once.
records=Array.from({length:28},(_,i)=>task({id:'return-'+i,text:'Việc giữ '+i}));const pageBefore=JSON.stringify(records),pageWrites=writes,retained={...basic,app:'health',visibleLimit:24};const remembered:{value?:HubSession}={};
const oldWindow=(globalThis as any).window,oldDocument=(globalThis as any).document,frames=new Map<number,()=>void>();let frameId=0,position=0;
const pane={scrollHeight:300,clientHeight:600,get scrollTop(){return position;},set scrollTop(value:number){position=Math.min(Math.max(0,this.scrollHeight-this.clientHeight),Math.max(0,value));}};
(globalThis as any).window={setInterval:()=>1,clearInterval:()=>{},addEventListener:()=>{},removeEventListener:()=>{},requestAnimationFrame:(run:()=>void)=>{frames.set(++frameId,run);return frameId;},cancelAnimationFrame:(id:number)=>frames.delete(id)};
(globalThis as any).document={addEventListener:()=>{},removeEventListener:()=>{}};
const props={session:retained,initialScrollTop:880,onSession:(value:HubSession)=>{remembered.value=value;}};
const runEffects=(current:ReturnType<typeof render>)=>{nodes(current.tree).find(n=>n.props?.className==='mini-app-content life-app task-hub').props.ref.current={closest:(selector:string)=>{assert.equal(selector,'.mini-app-scroll');return pane;}};return current.effects.map(effect=>effect()).filter((cleanup):cleanup is ()=>void=>typeof cleanup==='function');};
try{
 view=render({}, {},{ready:false},true,props);let cleanup=runEffects(view);pane.scrollTop=880;assert.equal(position,0);assert.equal(frames.size,0);assert.equal(remembered.value?.visibleLimit,24);assert.equal(nodes(view.tree).filter(n=>n.type==='article').length,0);cleanup.forEach(fn=>fn());
 const retainedRefs=view.refs;pane.scrollHeight=4000;view=render({}, {},{},true,props,retainedRefs);assert.equal(nodes(view.tree).filter(n=>n.type==='article').length,24);cleanup=runEffects(view);assert.equal(frames.size,1);cleanup.forEach(fn=>fn());assert.equal(frames.size,0,'leaving cancels a queued scroll');
 view=render({}, {},{},true,props,retainedRefs);cleanup=runEffects(view);for(const run of frames.values())run();frames.clear();assert.equal(position,880);assert.equal(remembered.value?.visibleLimit,24);cleanup.forEach(fn=>fn());
 pane.scrollTop=1200;view=render({}, {},{},true,props,retainedRefs);cleanup=runEffects(view);assert.equal(frames.size,0,'later source refresh must not move the user');assert.equal(position,1200);cleanup.forEach(fn=>fn());
 rail=nodes(view.tree).find(n=>n.props?.['aria-label']==='Lọc trạng thái');nodes(rail).find(n=>n.type==='button'&&text(n).startsWith('Còn giữ')).props.onClick();assert.equal(frame.updates.includes(1),false,'reselecting the same filter keeps loaded pages');nodes(rail).find(n=>n.type==='button'&&text(n).startsWith('Dự định')).props.onClick();assert.equal(state(1),12);assert.equal(state(0).filter,'intention');actions+=2;
 for(const visibleLimit of [undefined,NaN,Infinity,-1,0,12.5,2001]){view=render({}, {},{},true,{session:{...basic,app:'health',visibleLimit}});assert.equal(nodes(view.tree).filter(n=>n.type==='article').length,12);}
 view=render({}, {},{},true,{owner:'owner-B'});cleanup=runEffects(view);assert.equal(frames.size,0);assert.equal(nodes(view.tree).filter(n=>n.type==='article').length,4);cleanup.forEach(fn=>fn());
 assert.equal(JSON.stringify(records),pageBefore);assert.equal(writes,pageWrites);
}finally{(globalThis as any).window=oldWindow;(globalThis as any).document=oldDocument;}
// Selecting a source does not turn an empty waiting list into a search result.
records=[];
view=render({0:{...basic,app:'health',filter:'waiting'}});assert.match(view.html,/task-art\/empty-waiting-v4.webp/);
view=render({0:{...basic,app:'health',filter:'waiting',query:'   '}});assert.match(view.html,/task-art\/empty-waiting-v4.webp/);
view=render({0:{...basic,app:'health',filter:'waiting',query:'hẹn'}});assert.match(view.html,/task-art\/empty-search-v4.webp/);
// Every active source gets a shelf; a large manual list cannot push other sources out.
const nativeTemplate=CHECKLIST_TEMPLATES.find(template=>template.id==='work-start')!;
const sourceRun={id:'kept-work-run',templateId:nativeTemplate.id,title:'Lượt kiểm tra cho ca làm của mình',cadence:nativeTemplate.cadence,period:checklistPeriod(nativeTemplate.cadence,at),archived:false,updatedAt:at,items:nativeTemplate.items.map((item:any,index:number)=>({...item,done:index===0,state:index===0?'checked':'unchecked'}))};
const libraryValues={finance:{...emptyFinance(),lines:[{id:'kept-payment',title:'Tiền phòng cần đối chiếu',kind:'expense',amount:'3000000',paid:false,day:shiftDay(localDay(),-1)}]},clothing:{...emptyClothing(),mixEntered:true,name:'Bản phối đi làm đã chọn',updatedAt:at},pantry:{...emptyPantry(),meals:[{id:'kept-meal',title:'Bữa trưa đang chuẩn bị',day:localDay(),status:'planned',slot:'trua',ingredients:'Trứng · rau',note:''}]},packing:{...emptyPacking(),updatedAt:at,title:'Túi cho chuyến về nhà',items:[{id:'key',title:'Chìa khoá nhà',state:'PACKED',active:true},{id:'ticket',title:'Vé chuyến xe',state:'WAITING',active:true}]},shopping:{...emptyShopping(),items:[{id:'eggs',title:'Trứng',quantity:1,unit:'hộp',price:'',need:'now',bought:false,source:''}]},diary:{...emptyDiary(),reminders:[{id:'kept-reminder',title:'Buổi hẹn đã ghi',day:localDay(),time:'18:30',repeat:'none',active:true,ack:''}]}};
Object.assign(libraryValues.pantry.meals[0],{recipeId:'bun-trung'});
const libraryExtras={checklists:{runs:[sourceRun],custom:[]},laundry:{receipts:[{id:'kept-receipt',shop:'Tiệm của mình',createdAt:new Date(at).toISOString(),pickupDate:localDay(),note:'',issueNote:'',estimatedTotal:null,items:[{id:'shirts',count:3}],received:{shirts:1},qualityChecked:false,status:'waiting'}]}};
records=[...Array.from({length:9},(_,i)=>task({id:'many-'+i,text:'Dự định giữ '+i})),task({id:'manual-checklist',text:'Dự định tự ghi cho Checklist',hub:{stage:'intention',app:'checklist',waitingFor:'',updatedAt:at}})];
const libraryBefore=JSON.stringify({records,libraryValues,libraryExtras}),libraryWrites=writes,railMemory:{value?:HubSession}={};
view=render({}, {values:libraryValues},{extras:libraryExtras},true,{onSession:value=>{railMemory.value=value;}});
const shelves=nodes(view.tree).filter(node=>node.props?.['data-source-shelf']);assert.equal(shelves[0].props['data-source-shelf'],'money');assert.equal(shelves.length,9);assert.equal(new Set(shelves.map(node=>node.props['data-source-shelf'])).size,9);
const personalShelf=shelves.find(node=>node.props['data-source-shelf']==='health');assert.equal(nodes(personalShelf).filter(node=>node.type==='article').length,4);
const checklistShelf=shelves.find(node=>node.props['data-source-shelf']==='checklist'),nativeCover=nodes(checklistShelf).find(node=>node.props?.['data-checklist-run']===sourceRun.id);assert.ok(nativeCover);assert.equal(nativeCover.props['data-checklist-style'],nativeTemplate.style);assert.match(text(nativeCover),/Lượt kiểm tra cho ca làm của mình/);assert.ok(nodes(checklistShelf).some(node=>node.props?.['data-source-card']==='note'),'a manual intention does not impersonate a checklist run');
for(const kind of ['receipt','outfit','payment','meal','packing','shopping','agenda'])assert.ok(nodes(view.tree).some(node=>node.props?.['data-source-card']===kind),kind+' source card');
assert.match(view.html,/3\.000\.000/);assert.match(view.html,/18:30/);assert.match(view.html,/Áo các loại/);assert.match(view.html,/× 3/);assert.match(view.html,/Đã đối chiếu 1 món/);assert.match(view.html,/clothing-outfit-canvas/);assert.match(view.html,/meal-assets\/noodles.webp/);
const checklistRail=nodes(checklistShelf).find(node=>node.props?.['data-source-rail']);assert.equal(checklistRail.props.tabIndex,0);checklistRail.props.onScroll({currentTarget:{scrollLeft:180,closest:()=>null}});
click(view.tree,'Dùng checklist: '+sourceRun.title);assert.deepEqual(events.sources.at(-1),{app:'checklist',recordId:nativeTemplate.id,runId:sourceRun.id});assert.equal(railMemory.value?.railOffsets?.checklist,180);
view=render({}, {values:libraryValues},{extras:libraryExtras},true,{session:railMemory.value});const returningRail=nodes(view.tree).find(node=>node.props?.id==='th-work-rail-checklist');const railNode={dataset:{},scrollLeft:0,closest:()=>null};returningRail.props.ref(railNode);assert.equal(railNode.scrollLeft,180,'returning to the library restores the source strip position');
click(view.tree,'Xem 2 mục của Checklist');assert.deepEqual(state(0),{...basic,app:'checklist'});assert.equal(JSON.stringify({records,libraryValues,libraryExtras}),libraryBefore);assert.equal(writes,libraryWrites,'browsing source cards never writes to a source');
// A shortened custom cover retains all item totals and its own native paper style.
const customTemplate={...nativeTemplate,id:'custom-kept-preview',title:'Checklist của mình',style:'planner',items:Array.from({length:8},(_,i)=>({id:'custom-row-'+i,label:'Mục đã giữ '+i}))};
const customRun={...sourceRun,id:'custom-kept-run',templateId:customTemplate.id,title:'Phiếu riêng cho buổi bàn giao',items:customTemplate.items.map((item,index)=>({...item,done:index===0,state:index===0?'checked':'unchecked'}))};
records=[];view=render({}, {},{extras:{checklists:{runs:[customRun],custom:[customTemplate]},laundry:null}});
const customCover=nodes(view.tree).find(node=>node.props?.['data-checklist-run']===customRun.id);assert.ok(customCover);assert.equal(customCover.props['data-checklist-style'],'planner');assert.ok(text(customCover).includes('1/8'));assert.ok(text(customCover).includes(customRun.title));const week=nodes(customCover).find(node=>node.props?.className==='ck-mini-week');assert.equal(nodes(week).filter(node=>node.props?.['data-item-state']).length,5);
// Owned objects in a home project are counted as objects, rather than completed steps.
view=render({}, {values:{home:{...emptyHome(),updatedAt:at,os:{version:1,room:'desk',palette:'warm',pins:[],checks:{},essentials:{},objects:[],project:{name:'Góc làm việc đang chuẩn bị',note:'',budget:'',items:[{id:'lamp',name:'Đèn bàn',quantity:1,price:'',owned:true},{id:'chair',name:'Ghế',quantity:1,price:'',owned:false}]}}}}});
assert.match(view.html,/1\/2 món/);assert.doesNotMatch(view.html,/1\/2 bước/);
// A dossier previews only applicable items. Preparation marks never advance its tracking stage.
const paperTemplate=PAPER_TEMPLATES.find(item=>item.id==='identity')!,conditional=paperTemplate.items.find(item=>item.when)!;
const papers={...emptyPapers(),updatedAt:at,items:[{id:'paper-to-find',title:'Giấy cần tìm lại',category:'education',format:'original',state:'lost',place:'Ngăn hồ sơ xanh',expiry:'',note:'Kiểm tra ngăn kéo',archived:false}],dossiers:{identity:{saved:true,checks:['info',conditional.id],applies:[],tracking:{stage:'submitted',followUp:localDay(),recipient:'Bộ phận đã liên hệ',note:'Hỏi lại lịch nhận'}}}};
const paperSnapshot=JSON.stringify(papers),previewWrites=writes;
view=render({}, {values:{papers}});
let dossier=nodes(view.tree).find(node=>node.props?.['data-entry-id']==='documents:dossier:identity');assert.ok(dossier);assert.equal(dossier.props['data-stage'],'waiting');assert.ok(text(dossier).includes('1/3 mục chuẩn bị'));assert.ok(text(dossier).includes('Hỏi lại lịch nhận'));assert.ok(text(dossier).includes('Bộ phận đã liên hệ'));assert.equal(text(dossier).includes(conditional.title),false,'inactive conditional paperwork is not shown or counted');
const paperCard=nodes(view.tree).find(node=>node.props?.['data-entry-id']==='documents:paper:paper-to-find');assert.ok(text(paperCard).includes('Bạn ghi chưa tìm thấy'));assert.ok(text(paperCard).includes('Bản chính'));assert.ok(text(paperCard).includes('Ngăn hồ sơ xanh'));click(view.tree,'Mở Giấy tờ: '+paperTemplate.title);assert.deepEqual(events.sources.at(-1),{app:'documents',kind:'dossier',recordId:'identity',view:'dossiers'});assert.equal(JSON.stringify(papers),paperSnapshot);
const fullyPrepared={...papers,dossiers:{identity:{...papers.dossiers.identity,checks:paperTemplate.items.filter(item=>!item.when).map(item=>item.id)}}};
view=render({}, {values:{papers:fullyPrepared}});dossier=nodes(view.tree).find(node=>node.props?.['data-entry-id']==='documents:dossier:identity');assert.equal(dossier.props['data-stage'],'waiting');assert.ok(text(dossier).includes('3/3 mục chuẩn bị'));assert.equal(text(dossier).includes('Đã xong'),false);
// Room comparison retains missing and zero prices; unsettled costs cannot inherit 100% handover progress.
const rooms={...emptyMoving(),rooms:[{...newRoom(),id:'room-a',name:'Phòng gần trường',area:'Khu A',rent:'2500000'},{...newRoom(),id:'room-b',name:'Phòng chưa có giá'},{...newRoom(),id:'room-c',name:'Phòng ghi giá bằng không',rent:'0'}]};
view=render({}, {values:{moving:rooms}});assert.match(view.html,/Phòng gần trường/);assert.match(view.html,/2\.500\.000/);assert.match(view.html,/Chưa ghi tiền thuê/);assert.match(text(view.tree),/0\s₫/);assert.ok(nodes(view.tree).some(node=>node.props?.['data-moving-preview']==='rooms'));click(view.tree,'Mở Chuyển phòng: Cân nhắc 3 chỗ ở');assert.equal(events.sources.at(-1).recordId,'room-a');
const costs={...emptyMoving(),day:localDay(),costs:[{id:'pending-cost',title:'Khoản chuyển đã ghi',amount:'1200000',kind:'expense',day:localDay(),settled:false},{id:'unknown-cost',title:'Khoản chưa có số tiền',amount:'',kind:'expense',day:localDay(),settled:false}],handover:emptyMoving().handover.map(item=>({...item,done:true}))};
const movingSnapshot=JSON.stringify(costs);view=render({}, {values:{moving:costs}});const movingCard=nodes(view.tree).find(node=>node.props?.['data-source-card']==='moving');assert.ok(text(movingCard).includes('1.200.000'));assert.ok(text(movingCard).includes('Chưa ghi tiền'));assert.ok(text(movingCard).includes('2 khoản chưa đối chiếu'));assert.equal(nodes(movingCard).some(node=>node.props?.role==='progressbar'),false);click(view.tree,'Mở Chuyển phòng: Chuyển phòng của tôi');assert.equal(events.sources.at(-1).view,'plan');assert.equal(JSON.stringify(costs),movingSnapshot);
// Home plans show the actual next unmarked step and reuse the source illustration.
const homePlan=HOUSE_CLEAN[0],home={...emptyHome(),updatedAt:at,os:{version:1,room:'desk',palette:'warm',pins:[],checks:{[homePlan.id]:[homePlan.steps[0]]},essentials:{},objects:[],project:{name:'',note:'',budget:'',items:[]}}};
const homeSnapshot=JSON.stringify(home);view=render({}, {values:{home}});const homeCard=nodes(view.tree).find(node=>node.props?.['data-source-card']==='home'),homeRows=nodes(homeCard).find(node=>node.props?.className==='th-record-lines');assert.ok(text(homeRows).startsWith(homePlan.steps[1]));assert.ok(text(homeCard).includes('1/4 bước'));assert.ok(nodes(homeCard).some(node=>node.props?.['data-house-art']==='clean'));click(view.tree,'Mở Nhà ở: '+homePlan.title);assert.equal(events.sources.at(-1).recordId,homePlan.id);assert.equal(JSON.stringify(home),homeSnapshot);
// Five pet record types keep separate data, dates and next steps in their source shelf.
const pet={...newPet(),id:'pet-muop',name:'Mướp'},scenario=PET_SCENARIOS[0],pets={...emptyPets(),updatedAt:at,selected:pet.id,pets:[pet],days:[{petId:pet.id,day:localDay(),items:[{id:'done-care',title:'Việc chăm đã xong',done:true,at},{id:'next-care',title:'Việc chăm mình còn giữ',done:false,at}],note:''}],milestones:[{id:'pet-appointment',petId:pet.id,title:'Mốc khám mình đã hẹn',day:localDay(),time:'09:15',note:'Mang sổ đang giữ',done:false}],supplies:[{id:'next-supply',petId:pet.id,title:'Món cần chuẩn bị cho Mướp',needed:true},{id:'already-supplied',petId:pet.id,title:'Món đã đủ không hiện lại',needed:false}],away:[{petId:pet.id,title:'Phiếu dặn cuối tuần',from:localDay(),until:shiftDay(localDay(),2),carer:'Bạn đã trao đổi',phone:'',note:'Đồ ở ngăn dưới',checks:[PET_AWAY_CHECKS[0].id]}],extras:{observations:[],memories:[],budgets:[],savedGuides:[],plans:[{petId:pet.id,scenario:scenario.id,checks:[scenario.steps[0].id]}]}};
const petsSnapshot=JSON.stringify(pets);view=render({}, {values:{pets}},{},true,{session:{...basic,app:'pets'}});assert.equal(nodes(view.tree).filter(node=>node.props?.['data-source-card']==='pet').length,5);assert.doesNotMatch(view.html,/Món đã đủ không hiện lại/);
const dailyCard=nodes(view.tree).find(node=>node.props?.['data-entry-id']==='pets:day:'+pet.id);assert.ok(text(dailyCard).includes('1/2 việc'));assert.ok(text(nodes(dailyCard).find(node=>node.props?.className==='th-record-lines')).startsWith('Việc chăm mình còn giữ'));
const milestoneCard=nodes(view.tree).find(node=>node.props?.['data-entry-id']==='pets:milestone:pet-appointment');assert.ok(text(milestoneCard).includes('09:15'));assert.ok(text(milestoneCard).includes('Mang sổ đang giữ'));const awayCard=nodes(view.tree).find(node=>node.props?.['data-entry-id']==='pets:away:'+pet.id);assert.ok(text(awayCard).includes('Bạn đã trao đổi'));assert.ok(text(awayCard).includes('1/6 bước'));
const petPlan=nodes(view.tree).find(node=>node.props?.['data-entry-id']==='pets:plan:'+pet.id+':'+scenario.id);assert.ok(text(petPlan).includes(scenario.steps[1].title));assert.ok(text(petPlan).includes('1/5 bước'));click(view.tree,'Mở Thú cưng: Nhịp chăm Mướp');assert.deepEqual(events.sources.at(-1),{app:'pets',petId:pet.id});assert.equal(JSON.stringify(pets),petsSnapshot);assert.equal(writes,previewWrites,'all typed previews and their source actions stay read-only');
// Header Back, the left-edge return and Mọi nguồn share one source transition.
records=[task({id:'back-health',text:'Hẹn khám đang chờ',hub:{stage:'waiting',app:'health',waitingFor:'Chờ lịch',updatedAt:at}}),task({id:'back-money',text:'Hẹn đối chiếu khoản chi',hub:{stage:'waiting',app:'money',waitingFor:'Chờ đối chiếu',updatedAt:at}})];
const backRecords=JSON.stringify(records),backWrites=writes,backContext={...basic,filter:'waiting',query:'hẹn',sort:'date'} as HubSession;
const registration:{action:(()=>void)|null;sourceFocused:boolean;session?:HubSession}={action:null,sourceFocused:false};
const backProps={session:{...backContext,visibleLimit:24,railOffsets:{health:162}},onBackChange:(action:(()=>void)|null,sourceFocused=false)=>{registration.action=action;registration.sourceFocused=sourceFocused;},onSession:(value:HubSession)=>{registration.session=value;}};
const anchors:string[]=[];let sourceFocuses=0;
const heading={focus:(options:any)=>{assert.equal(options.preventScroll,true);sourceFocuses++;}},sourceAnchor={getBoundingClientRect:()=>({top:460}),querySelector:(selector:string)=>selector==='h4'?heading:null};
const backPane=Object.assign(pane,{getBoundingClientRect:()=>({top:100})});
const mountBackEffects=(current:ReturnType<typeof render>)=>{nodes(current.tree).find(node=>node.props?.className==='mini-app-content life-app task-hub').props.ref.current={closest:()=>backPane,querySelector:(selector:string)=>{anchors.push(selector);return sourceAnchor;}};return current.effects.map(effect=>effect()).filter((cleanup):cleanup is ()=>void=>typeof cleanup==='function');};
const flushBackFrames=()=>{for(const run of frames.values())run();frames.clear();};
(globalThis as any).window={setInterval:()=>1,clearInterval:()=>{},addEventListener:()=>{},removeEventListener:()=>{},requestAnimationFrame:(run:()=>void)=>{frames.set(++frameId,run);return frameId;},cancelAnimationFrame:(id:number)=>frames.delete(id)};
(globalThis as any).document={addEventListener:()=>{},removeEventListener:()=>{}};
try{
 for(const method of ['header','gesture','all-sources']){
  view=render({}, {},{},true,backProps);let cleanup=mountBackEffects(view);assert.equal(registration.action,null);assert.equal(registration.sourceFocused,false);
  click(view.tree,'Xem 1 mục của Sức khoẻ');const focusedState={...frame.values},focusedRefs=view.refs;cleanup.forEach(stop=>stop());
  view=render(focusedState, {},{},true,backProps,focusedRefs);cleanup=mountBackEffects(view);flushBackFrames();assert.equal(typeof registration.action,'function');assert.equal(registration.sourceFocused,true);assert.equal(state(0).app,'health');
  if(method==='header'){registration.action!();actions++;}
  else if(method==='gesture'){
   const pointer={pointerId:1,clientX:8,clientY:400,timeStamp:100,isPrimary:true,button:0};assert.equal(finishBackSwipe(startBackSwipe(pointer),{...pointer,clientX:108,timeStamp:400}),true);
   dispatchSystemBack({ownerDocument:{defaultView:{Event}},querySelectorAll:()=>[]} as any,modal=>{assert.equal(modal,false);registration.action!();});actions++;
  }else click(view.tree,'Mọi nguồn');
  assert.deepEqual(state(0),{...backContext,app:'all'},method+' retains the query, status and sort');const returnedState={...frame.values},returnedRefs=view.refs;cleanup.forEach(stop=>stop());
  view=render(returnedState, {},{},true,backProps,returnedRefs);cleanup=mountBackEffects(view);flushBackFrames();assert.equal(registration.action,null);assert.equal(registration.sourceFocused,false);assert.equal(registration.session?.railOffsets?.health,162);assert.equal(anchors.at(-1),'[data-source-shelf="health"]');cleanup.forEach(stop=>stop());
 }
 assert.equal(sourceFocuses,6,'all three paths focus the source heading on entry and return');
 // A changed draft consumes Back before its source list can return.
 const focused={...backContext,app:'health'},edited={item:{...records[0],text:'Nội dung chưa lưu'},baseline:JSON.stringify(records[0])};
 view=render({0:focused,3:edited}, {},{},true,backProps);let cleanup=mountBackEffects(view);registration.action!();actions++;assert.equal(state(5),true);assert.ok(state(3));assert.equal(state(0).app,'health');const dirtyState={...frame.values},dirtyRefs=view.refs;cleanup.forEach(stop=>stop());
 view=render(dirtyState, {},{},true,backProps,dirtyRefs);cleanup=mountBackEffects(view);registration.action!();actions++;assert.equal(state(5),false);assert.ok(state(3));assert.equal(state(0).app,'health');cleanup.forEach(stop=>stop());assert.equal(registration.action,null,'unmount clears the registered shell action');
 assert.equal(JSON.stringify(records),backRecords);assert.equal(writes,backWrites,'returning and closing a draft never writes source data');
}finally{frames.clear();(globalThis as any).window=oldWindow;(globalThis as any).document=oldDocument;}
// The Hôm nay strip lists only overdue and due-today work, oldest first, without moving on its own.
const yesterday=shiftDay(localDay(),-1),twoDaysAgo=shiftDay(localDay(),-2);
records=[task({id:'due-working',text:'Việc mình muốn tiếp tục',dueOn:localDay(),hub:{stage:'doing',app:'health',waitingFor:'',updatedAt:at}}),task({id:'due-review',text:'Mốc mình đã ghi để xem lại',dueOn:yesterday,hub:{stage:'waiting',app:'laundry',waitingFor:'Chờ tiệm',updatedAt:at}}),task({id:'due-old',text:'Gửi lại giấy hẹn',dueOn:twoDaysAgo}),task({id:'due-plan',text:'Kế hoạch trong tuần',dueOn:shiftDay(localDay(),3)}),task({id:'due-later',text:'Một dự định khác'})];
const dueLife={values:{pantry:{...emptyPantry(),meals:[{id:'due-meal',title:'Bữa mình đã chọn cho hôm nay',day:localDay(),status:'planned',slot:'trua',ingredients:'',note:''}]}}};
const dueSnapshot=JSON.stringify({records,dueLife}),dueWrites=writes;
view=render({},dueLife);let strip=nodes(view.tree).find(node=>node.props?.['aria-labelledby']==='th-today-title');assert.ok(strip);assert.match(text(strip),/Hôm nay/);
const rows=nodes(strip).filter(node=>node.type==='li');assert.equal(rows.length,3,'at most three rows');
assert.deepEqual(rows.map(row=>text(nodes(row).find(n=>n.props?.className==='th-today-open'))).map(value=>value.split('Quá')[0].split('Hôm nay')[0].split('Xem lại')[0]),['Gửi lại giấy hẹn','Mốc mình đã ghi để xem lại','Việc mình muốn tiếp tục'],'oldest overdue first');
assert.match(text(rows[0]),/Quá hạn 2 ngày/);assert.match(text(rows[1]),/Quá mốc 1 ngày/,'waiting work uses a review date');assert.match(text(rows[2]),/Hôm nay/);
assert.match(text(strip),/2 quá hạn · 2 đến hạn/);find(strip,'Còn 1 việc có hạn đến hôm nay · Xếp theo ngày');
assert.equal(nodes(view.tree).some(node=>node.props?.id==='th-recommendation-rail'||node.props?.className==='th-recommendation-position'),false,'no auto-rotating suggestion strip');
assert.match(text(nodes(view.tree).find(n=>n.props?.className==='th-stats')),/02Quá hạn02Hôm nay01Đang chờ/);
click(view.tree,'Xem việc hôm nay: Việc mình muốn tiếp tục');assert.equal(state(2),'task:due-working');
view=render({},dueLife);click(view.tree,'Còn 1 việc có hạn đến hôm nay · Xếp theo ngày');assert.equal(state(0).sort,'date');
assert.equal(JSON.stringify({records,dueLife}),dueSnapshot);assert.equal(writes,dueWrites,'reading the strip changes no work');
// Native source work in the strip opens its source and has no completion shortcut.
view=render({},dueLife);assert.equal(nodes(view.tree).some(n=>n.props?.['aria-label']==='Đánh dấu xong: Bữa mình đã chọn cho hôm nay'),false);
// Own one-step work completes from the strip or its card, with a single undo notice.
const noticesBefore=events.notices.length;view=render({},dueLife);click(view.tree,'Đánh dấu xong: Gửi lại giấy hẹn');assert.equal(records.find(r=>r.id==='due-old')!.done,true);assert.equal(events.notices.length,noticesBefore,'no second toast while the inline notice shows');const quickUndo=state(6);assert.ok(quickUndo);assert.equal(state(10),'Đã ghi nhận hoàn thành.');
view=render({6:quickUndo,10:'Đã ghi nhận hoàn thành.'},dueLife);const toast=nodes(view.tree).find(n=>n.props?.className==='th-undo-toast');assert.ok(toast);assert.match(text(toast),/Đã ghi nhận hoàn thành/);click(toast,'Hoàn tác');assert.equal(records.find(r=>r.id==='due-old')!.done,false);assert.equal(state(6),null);
view=render({},dueLife);const card=nodes(view.tree).find(n=>n.type==='article'&&n.props['data-entry-id']==='task:due-plan');assert.ok(card);assert.equal(card.props['data-quick'],true);click(card,'Đánh dấu xong: Kế hoạch trong tuần');assert.equal(records.find(r=>r.id==='due-plan')!.done,true);
const overdueCard=nodes(render({},dueLife).tree).find(n=>n.type==='article'&&n.props['data-entry-id']==='task:due-review');assert.equal(overdueCard.props['data-due'],'overdue');assert.match(text(overdueCard),/Quá mốc 1 ngày/);
// A dialog hides the inline notice, so its actions keep the app toast.
const dialogEntry=collectTaskHub({items:records,values:{},at}).find(e=>e.id==='task:due-later')!;view=render({2:dialogEntry.id});const toastsBefore=events.notices.length;click(view.tree,'Hoàn thành Một dự định khác');assert.equal(events.notices.length,toastsBefore+1);view=render({2:dialogEntry.id,6:state(6),10:state(10)});assert.equal(nodes(view.tree).some(n=>n.props?.className==='th-undo-toast'),false,'the notice waits until the dialog closes');
for(const context of [{...basic,query:'việc'},{...basic,app:'health'},{...basic,filter:'done'}]){view=render({0:context},dueLife);assert.equal(nodes(view.tree).some(node=>node.props?.['aria-labelledby']==='th-today-title'),false,'explicit searches and filtered views retain their own results');}
records=[task({id:'only-waiting',hub:{stage:'waiting',app:'health',waitingFor:'Chờ phản hồi',updatedAt:at}})];view=render();assert.equal(nodes(view.tree).some(node=>node.props?.['aria-labelledby']==='th-today-title'),false,'undated waiting work is not presented as due');
assert.equal(find(view.tree,'Quá hạn: 0').props.disabled,true);assert.equal(find(view.tree,'Đang chờ: 1').props.disabled,false);click(view.tree,'Đang chờ: 1');assert.equal(state(0).filter,'waiting');
// Detail quick actions: move a due task to tomorrow, or mark it as waiting through the editor.
records=[task({id:'move-me',text:'Gửi giấy hẹn',dueOn:shiftDay(localDay(),-1),hub:{stage:'doing',app:'tasks',waitingFor:'',updatedAt:at}}),task({id:'later-one',text:'Việc tuần sau',dueOn:shiftDay(localDay(),5),hub:{stage:'intention',app:'tasks',waitingFor:'',updatedAt:at}})];
let moveEntry=collectTaskHub({items:records,values:{},at}).find(e=>e.id==='task:move-me')!;view=render({2:moveEntry.id});click(view.tree,'Dời sang mai');assert.equal(records.find(r=>r.id==='move-me')!.dueOn,shiftDay(localDay(),1));assert.equal(state(10),'Đã dời sang ngày mai.');
const laterEntry=collectTaskHub({items:records,values:{},at}).find(e=>e.id==='task:later-one')!;view=render({2:laterEntry.id});assert.equal(nodes(view.tree).some(n=>n.type==='button'&&text(n)==='Dời sang mai'),false,'future work is not moved earlier');
const writesBeforeWait=writes;click(view.tree,'Đang chờ…');assert.equal(state(3).item.hub.stage,'waiting');assert.equal(writes,writesBeforeWait,'choosing waiting opens the editor first');view=render({2:laterEntry.id,3:state(3)});assert.match(view.html,/Đang chờ điều gì\?/);
// Quick date choices in the editor.
const dayChoices=hubQuickDays('2026-12-12');assert.deepEqual(dayChoices.map(c=>c.day),['2026-12-12','2026-12-13','2026-12-19']);assert.equal(dayChoices[2].label,'Cuối tuần sau');assert.deepEqual(hubQuickDays('2026-12-09')[2],{id:'weekend',label:'Cuối tuần',day:'2026-12-12'});assert.equal(hubQuickDays('2026-12-13')[2].day,'2026-12-19');
records=[];click(render().tree,'Giữ một dự định');let dateDraft=state(3);view=render({3:dateDraft});const chips=nodes(view.tree).find(n=>n.props?.['aria-label']==='Chọn nhanh ngày dự kiến');assert.ok(chips);assert.equal(find(chips,'Không có ngày').props['aria-pressed'],true);click(chips,'Ngày mai');assert.equal(state(3).item.dueOn,shiftDay(localDay(),1));view=render({3:state(3)});assert.equal(find(nodes(view.tree).find(n=>n.props?.['aria-label']==='Chọn nhanh ngày dự kiến'),'Ngày mai').props['aria-pressed'],true);click(view.tree,'Không có ngày');assert.equal(state(3).item.dueOn,'');
// Việc riêng is a compact list; other sources keep their cards.
records=[task({id:'own-1',text:'Mua bóng đèn',dueOn:localDay(),hub:{stage:'doing',app:'tasks',waitingFor:'',updatedAt:at}}),task({id:'own-2',text:'Chờ thợ báo giá',hub:{stage:'waiting',app:'tasks',waitingFor:'Thợ gọi lại',updatedAt:at}}),task({id:'other-1',text:'Hẹn khám mắt'})];
view=render();const list=nodes(view.tree).find(n=>n.props?.className==='th-task-list');assert.ok(list);assert.equal(nodes(list).filter(n=>n.type==='li').length,2);assert.match(text(list),/Hôm nay/);assert.match(text(list),/Chờ: Thợ gọi lại/);
assert.equal(nodes(view.tree).filter(n=>n.type==='article'&&String(n.props['data-entry-id']).startsWith('task:own')).length,0,'own tasks are rows, not cards');assert.ok(nodes(view.tree).some(n=>n.type==='article'&&n.props['data-entry-id']==='task:other-1'));
assert.equal(nodes(list).some(n=>n.props?.className==='th-task-check'&&n.props['aria-label']==='Đánh dấu xong: Mua bóng đèn'),true);click(list,'Xem việc: Chờ thợ báo giá');assert.equal(state(2),'task:own-2');
view=render();click(nodes(view.tree).find(n=>n.props?.className==='th-task-list'),'Đánh dấu xong: Mua bóng đèn');assert.equal(records.find(r=>r.id==='own-1')!.done,true);
console.log(`Task hub: ${renders} semantic renders and ${actions} actions verified; native source data remains owned by its mini app.`);

// The amount on the prominent native card is the same debt as its detail line.
{
 const {newBudgetDraft,applyBudgetCommand}=await import('../lib/wallet-budget.mjs');
 let finance=emptyFinance(),operation=0;const apply=(type:string,payload:any)=>finance=applyBudgetCommand(finance,{type,id:'ui-money-'+(++operation),at:operation,expectedRevision:finance.budget?.revision||0,...payload});
 const budget=newBudgetDraft(finance,localDay(),null,'ui-cycle');budget.sourceVnd=6000000;budget.envelopes.forEach((e:any)=>e.plannedVnd=1000000);apply('apply',{draft:budget,excludesFund:true});
 apply('line',{line:{id:'partial-rent',title:'Tiền nhà còn lại',amountVnd:2000000,envelopeId:null,dueDate:localDay()}});apply('pay',{lineId:'partial-rent',amountVnd:1000000,day:localDay()});apply('refund',{expenseId:finance.lines.find(l=>l.paymentFor)?.id,amountVnd:200000,day:localDay()});
 records=[];view=render({}, {values:{finance}});const card=nodes(view.tree).find(n=>n.type==='article'&&n.props?.['data-source-card']==='payment');assert.ok(card);assert.match(text(card),/Còn phải trả1\.200\.000/);assert.doesNotMatch(text(card),/Số tiền đã ghi2\.000\.000/);
}
