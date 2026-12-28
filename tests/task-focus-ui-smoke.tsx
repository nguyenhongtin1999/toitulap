import * as React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import assert from 'node:assert/strict';
import {TaskHubLibrary} from '../components/task-hub-library';
import {TaskFocusControls,type TaskFocusRows} from '../components/task-focus-controls';
import {SourceContentCard} from '../components/source-content-card';
import {useTaskFocus} from '../components/use-task-focus';
import {useFocusSession} from '../components/use-focus-session';
import {collectTaskHub,hubFocusRecord,HUB_APP_IDS,type HubEntry} from '../lib/task-hub';
import {validTaskHubMeta} from '../lib/task-hub-records.mjs';
import {emptyFocus,emptyFocusGoal,focusRemaining,reduceFocus} from '../lib/focus-session.mjs';
import {focusDeviceKey} from '../lib/focus-device.mjs';
import type {PersonalTask,TaskUndo} from '../lib/task-board';

const hooks=React as unknown as {__resetHooks:()=>void;__beginRender:()=>void;__flushEffects:()=>void};
const settle=async()=>{for(let i=0;i<20;i++)await Promise.resolve();};
let at=1793180000000;const realNow=Date.now;Date.now=()=>at;
const task=(id:string,extra:Partial<PersonalTask>={}):PersonalTask=>({id,text:'Việc '+id,createdAt:'08:10',promoted:true,done:false,notes:'',dueOn:'',hub:{stage:'doing',app:'tasks',waitingFor:'',updatedAt:at},...extra});
const plan=(step:number)=>({id:'ke-hoach',templateId:'custom',category:'home' as const,name:'Về quê',outcome:'Có vé',step,total:3});
const wait={stage:'waiting' as const,app:'tasks',waitingFor:'trả lời',updatedAt:at};
const seed=()=>[task('mot'),task('du-dinh',{hub:{stage:'intention',app:'tasks',waitingFor:'',updatedAt:at}}),task('cho',{hub:wait}),task('xong',{done:true,completedAt:at}),task('cat',{archivedAt:at}),task('xoa',{deletedAt:at}),
 task('b1',{done:true,completedAt:at,plan:plan(1)}),task('b2',{plan:plan(2)}),task('b3',{plan:plan(3)}),task('nha',{notes:'Lau khay trên',hub:{stage:'doing',app:'homecare',waitingFor:'',updatedAt:at}})];

// Việc nào có nút.
const meals={pantry:{meals:[{id:'trua',title:'Bữa trưa đã chọn',day:'2026-10-26',status:'planned',slot:'trua'}]}} as any;
const entries=collectTaskHub({items:seed(),values:meals,at});const byId=(id:string)=>entries.find(entry=>entry.id===id)!;
assert.deepEqual(entries.filter(entry=>hubFocusRecord(entry)).map(entry=>[entry.id,hubFocusRecord(entry)!.id]).sort(),[['plan:ke-hoach:kept','b2'],['task:du-dinh','du-dinh'],['task:mot','mot'],['task:nha','nha']]);
assert.equal(hubFocusRecord(collectTaskHub({items:[task('b1',{done:true,completedAt:at,plan:plan(1)}),task('b2',{plan:plan(2),hub:wait}),task('b3',{plan:plan(3)})],values:{},at})[0])?.id,'b3','bước đang chờ được bỏ qua');
assert.ok(entries.some(entry=>!entry.records));

// Trang không truyền đồng hồ thì giữ nguyên như cũ; có đồng hồ thì chỉ thêm phần mới.
const events:any[]=[];const rows=(extra:Partial<TaskFocusRows>={}):TaskFocusRows=>({active:null,open:null,onToggle:id=>events.push(['mở',id]),onStart:(entry,minutes)=>events.push(['chạy',entry.id,minutes]),...extra});
const library=(focus?:TaskFocusRows)=>renderToStaticMarkup(<TaskHubLibrary entries={entries.filter(entry=>['doing','intention','waiting'].includes(entry.stage))} values={meals} extras={{checklists:null,laundry:null}} today="2026-10-26" focused={false} limit={12} contextKey="" railOffsets={{}} onRailScroll={()=>{}} onOpen={()=>{}} onComplete={()=>{}} onSource={()=>{}} renderAppIcon={()=>null} focus={focus}/>);
const plain=library(),added=library(rows());assert.doesNotMatch(plain,/th-focus|th-record-main/);assert.equal(added.match(/class="th-focus-go"/g)!.length,4);
assert.equal(added.replace(/<button type="button" class="th-focus-go".*?<\/button>/g,'').replace('<div class="th-focus-foot"></div>','').replace(/<div class="th-record-main">([\s\S]*?)<\/div>(?=<\/article>)/,'$1'),plain,'phần còn lại của trang không đổi');
const opened=library(rows({open:'task:nha'}));assert.match(opened,/th-focus-foot"><div class="th-focus-pick"/,'ở thẻ lớn hai lựa chọn thay chỗ nút');assert.match(library(rows({open:'task:mot'})),/data-focus-open="true"/);
for(const [state,label] of [['running','Đang làm'],['paused','Tạm dừng'],['asking','Hết giờ']] as const){const html=library(rows({active:{taskId:'b2',state}}));assert.match(html,new RegExp('data-state="'+state+'"><i aria-hidden="true"></i>'+label));assert.equal(html.match(/class="th-focus-go"/g)!.length,3);}
const nodes=(tree:any):any[]=>tree==null||typeof tree!=='object'?[]:Array.isArray(tree)?tree.flatMap(nodes):[tree,...nodes(tree.props?.children)];
const controls=(entry:HubEntry,focus:TaskFocusRows)=>nodes(TaskFocusControls({entry,focus}));
controls(byId('task:mot'),rows()).find(node=>node.props?.className==='th-focus-go').props.onClick();for(const button of controls(byId('task:mot'),rows({open:'task:mot'})).filter(node=>node.type==='button'&&!node.props.className))button.props.onClick();
assert.deepEqual(events,[['mở','task:mot'],['chạy','task:mot',2],['chạy','task:mot',25]]);
assert.doesNotMatch(renderToStaticMarkup(<SourceContentCard kind="note" label="Thẻ" title="Thẻ nơi khác" onOpen={()=>{}}/>),/th-record-main/);
console.log('PASS nút: chỉ ở việc tự ghi còn làm được, phần còn lại của danh sách giữ nguyên');

// Đồng hồ thật của app (reduceFocus), bản lưu giả lập.
let items=seed(),record:any=emptyFocus(),op=0,saveFails=false,focusFails=false,inHub=true;const said:{message:string;undo?:TaskUndo|null}[]=[],sent:string[]=[];
const controller:any={get record(){return record;},ready:true,get seconds(){return focusRemaining(record,at);},error:'',send:async(command:any)=>{sent.push(command.type);if(focusFails)return null;record=reduceFocus(record,{...command,revision:record.revision,opId:'op-'+(++op)},at);return record;}};
const use=()=>{hooks.__beginRender();const result=useTaskFocus({controller,items,at,save:next=>{if(saveFails)return false;items=next;return true;},command:command=>controller.send(command),prime:()=>null,inHub,say:(message,undo)=>said.push({message,undo})});hooks.__flushEffects();return result;};
const find=(id:string)=>items.find(item=>item.id===id)!;const expire=(seconds:number)=>{at+=seconds*1000;record=reduceFocus(record,{type:'reconcile',revision:record.revision,opId:'op-'+(++op)},at);};
const begin=async(id:string,minutes:2|25)=>{use().ui.start(find(id),'tasks',minutes);await settle();return use();};
hooks.__resetHooks();let view=use();assert.equal(view.ui.active,null);
view=await begin('du-dinh',2);assert.deepEqual(view.ui.active,{taskId:'du-dinh',state:'running'});assert.equal(find('du-dinh').hub!.stage,'doing','dự định thành đang dở');assert.equal(view.ui.notice,null);assert.deepEqual(sent,['prepare','start']);
// Đổi việc rồi hoàn tác.
at+=30_000;view=await begin('mot',25);assert.equal(record.session.source.taskId,'mot');assert.equal(view.ui.notice!.message,'Đã chuyển sang việc này.');view.ui.notice!.undo();await settle();view=use();assert.deepEqual(view.ui.active,{taskId:'du-dinh',state:'paused'});assert.equal(record.session.remaining,90);assert.equal(view.ui.notice,null);
// Hết giờ, làm tiếp, chia nhỏ, xong bước nhỏ, xong việc.
view=await begin('mot',2);expire(120);view=use();assert.equal(view.ui.active!.state,'asking');assert.equal(await view.answers.more(),'');view=use();assert.equal(record.session.duration,1500);assert.equal(view.ui.active!.state,'running');expire(1500);view=use();
assert.match(await view.answers.split('   '),/bước thật nhỏ/);assert.equal(find('mot').notes,'');saveFails=true;assert.match(await view.answers.split('mở lại tệp'),/Chưa lưu được/);assert.equal(record.session.state,'expired','lưu hỏng thì vẫn còn hỏi');saveFails=false;
assert.equal(await view.answers.split('mở lại tệp'),'');view=use();assert.equal(find('mot').notes,'Bước nhỏ: mở lại tệp');assert.equal(record.session.state,'ended');assert.match(view.ui.notice!.message,/^Đã giữ bước nhỏ/);
view=await begin('mot',2);assert.equal(record.session.objective,'mở lại tệp');expire(120);view=use();assert.equal(await view.answers.done(),'');view=use();assert.equal(find('mot').done,false);assert.equal(find('mot').notes,'');assert.match(view.ui.notice!.message,/^Xong bước nhỏ/);view.ui.notice!.undo();view=use();assert.equal(find('mot').notes,'Bước nhỏ: mở lại tệp');
items=items.map(item=>item.id==='mot'?{...item,notes:''}:item);view=await begin('mot',2);expire(120);view=use();saveFails=true;assert.match(await view.answers.done(),/Chưa lưu được/);assert.equal(find('mot').done,false);saveFails=false;assert.equal(await view.answers.done(),'');view=use();assert.equal(find('mot').done,true);assert.equal(view.ui.notice!.message,'Đã ghi nhận hoàn thành.');view.ui.notice!.undo();assert.equal(find('mot').done,false);
// Kế hoạch ghi từng bước; ở trang khác thì lời báo chung kèm hoàn tác.
view=await begin('b2',2);expire(120);inHub=false;view=use();said.length=0;assert.equal(await view.answers.done(),'');assert.equal(find('b2').done,true);assert.equal(find('b3').done,false);assert.equal(said.at(-1)!.message,'Xong một bước của kế hoạch.');assert.equal(said.at(-1)!.undo!.id,'b2');inHub=true;
// Đánh dấu xong ở chỗ khác thì đồng hồ dừng; không lưu được phiên thì việc không đổi.
view=await begin('nha',25);items=items.map(item=>item.id==='nha'?{...item,done:true,completedAt:at}:item);use();await settle();assert.equal(record.session.state,'ended');
items=seed();focusFails=true;said.length=0;await begin('du-dinh',2);assert.match(said[0].message,/Chưa chạy được giờ/);assert.equal(find('du-dinh').hub!.stage,'intention');focusFails=false;
hooks.__resetHooks();console.log('PASS đồng hồ: bắt đầu, đổi việc, hết giờ, làm tiếp, chia nhỏ, xong, hoàn tác và lỗi lưu');

// Phiên cũ không gắn với việc nào (tạo ở trang Focus trước đây): hết giờ thì báo một câu rồi thôi, không hỏi.
hooks.__resetHooks();items=seed();said.length=0;record=reduceFocus(emptyFocus(),{type:'prepare',goal:{...emptyFocusGoal(),objective:'Đọc chương 3',minutes:'25'},sessionId:'phien-cu',revision:0,opId:'cu-1'},at);record=reduceFocus(record,{type:'start',revision:record.revision,opId:'cu-2'},at);
view=use();assert.equal(view.ui.active,null);expire(1500);view=use();assert.deepEqual(said,[{message:'Hết 25 phút: Đọc chương 3',undo:undefined}]);use();assert.equal(said.length,1,'chỉ báo một lần');
// Việc đã lưu với nguồn là trang Focus cũ vẫn còn, và nằm trong Việc riêng.
const kept=collectTaskHub({items:[task('cu',{hub:{stage:'doing',app:'focus',waitingFor:'',updatedAt:at}})],values:{},at})[0];assert.equal(kept.app,'tasks');assert.ok(validTaskHubMeta({stage:'doing',app:'focus',waitingFor:'',updatedAt:at}));assert.ok(!HUB_APP_IDS.includes('focus'));
hooks.__resetHooks();console.log('PASS bản lưu cũ: phiên tự do báo hết giờ, việc cũ vẫn còn');

// Khoá màn hình giữa chừng: giờ trôi theo giờ thật, kể cả phiên cũ. Vặn lùi giờ máy: việc thì hỏi, phiên cũ tạm dừng.
const values=new Map<string,string>(),timers=new Map<number,()=>void>();const mono=0;let timer=0;
const define=(name:string,value:any)=>Object.defineProperty(globalThis,name,{configurable:true,value});
define('localStorage',{getItem:(k:string)=>values.get(k)??null,setItem:(k:string,v:string)=>{values.set(k,v);}});define('window',{setInterval:(fn:()=>void)=>{timers.set(++timer,fn);return timer;},clearInterval:(id:number)=>timers.delete(id),addEventListener(){},removeEventListener(){}});define('document',{hidden:false,addEventListener(){},removeEventListener(){}});define('navigator',{locks:{request:(_:string,__:any,fn:()=>unknown)=>Promise.resolve().then(fn)}});define('performance',{now:()=>mono});
const device=()=>{hooks.__beginRender();const result=useFocusSession('chu',true,false);hooks.__flushEffects();return result;};
const tick=async()=>{for(const fn of timers.values())fn();await settle();return device();};
for(const [sessionId,after] of [['viec:khoa-man','review'],['phien-cu','paused']] as const){
 values.clear();hooks.__resetHooks();device();let current=device();await current.send({type:'prepare',goal:{...emptyFocusGoal(),objective:'Một việc'},sessionId});current=device();await current.send({type:'start'});current=device();
 at+=300_000;current=await tick();current=device();assert.equal(current.record.session!.state,'running',sessionId);
 {assert.equal(current.seconds,1200);at+=1_300_000;current=await tick();assert.equal(current.record.session!.state,'expired');
  await current.send({type:'prepare',goal:{...emptyFocusGoal(),objective:'Một việc'},sessionId:sessionId+':van-lui'});current=device();await current.send({type:'start'});current=device();at-=7_200_000;current=await tick();device();await settle();current=device();assert.equal(current.record.session!.state,after,'vặn lùi giờ máy');assert.equal(current.record.session!.remaining,1500);at+=7_200_000;}
}
assert.ok(values.has(focusDeviceKey('chu')));hooks.__resetHooks();Date.now=realNow;
console.log('PASS khoá màn hình: giờ vẫn trôi, vặn lùi giờ máy thì việc được hỏi và phiên cũ tạm dừng');
process.exit(0);
