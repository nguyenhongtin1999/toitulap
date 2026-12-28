import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyFocus,emptyFocusGoal,validFocus,validFocusGoal,reduceFocus,focusRemaining,focusMinutes,focusClockJump,legacyFocusSeconds} from '../lib/focus-session.mjs';
import {focusDeviceKey,readFocusDevice,writeFocusDevice} from '../lib/focus-device.mjs';
import {IDBFactory} from 'fake-indexeddb';
const at=1793180000000;let seq=0;
const source={id:'task:uuid-1',title:'Viết bài thật',app:'tasks',taskId:'uuid-1',link:{app:'tasks',kind:'task',recordId:'uuid-1'}};
const goal=(patch={})=>({...emptyFocusGoal(),objective:'Viết phần mở đầu',source,...patch});
const command=(r,type,patch={},time=at)=>reduceFocus(r,{type,opId:'op-'+(++seq),revision:r.revision,...patch},time);
const prepared=(patch={})=>command(emptyFocus(),'prepare',{goal:goal(patch),sessionId:'session-1'});
const memory=()=>{const values=new Map();return {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};};

test('Focus requires an explicit real goal, stable source and valid whole minutes',()=>{
 assert.equal(emptyFocus().session,null);assert.equal(emptyFocus().sound,'Không âm thanh');
 for(const minutes of ['0','121','1.5','1e2','-1','NaN',''])assert.throws(()=>prepared({minutes}),/phút/);
 for(const minutes of ['1','10','25','45','120'])assert.equal(focusMinutes(minutes),Number(minutes));
 assert.throws(()=>prepared({objective:' '}),/chọn hoặc nhập/);assert.throws(()=>prepared({objective:'x'.repeat(161)}),/chọn hoặc nhập/);
 const r=prepared();assert.equal(r.session.source.taskId,'uuid-1');assert.equal(r.session.state,'ready');assert.equal(r.session.deadline,null);
 assert.equal(validFocusGoal({...goal(),source:{...source,id:''}}),false);
});
test('pause, JSON reload and resume preserve the same session with one timing truth',()=>{
 let r=command(prepared({minutes:'10'}),'start',{},at);assert.equal(r.session.remaining,0);assert.equal(r.session.deadline,at+600000);
 assert.equal(focusRemaining(r,at+121999),479);const original=JSON.stringify(r);
 r=command(r,'pause',{},at+122000);assert.equal(r.session.remaining,478);assert.equal(r.session.deadline,null);assert.equal(focusRemaining(r,at+999999),478);
 r=JSON.parse(JSON.stringify(r));assert.ok(validFocus(r));r=command(r,'start',{},at+999999);assert.equal(r.session.id,'session-1');assert.equal(r.session.deadline,at+999999+478000);assert.notEqual(original,JSON.stringify(r));
});
test('hidden-tab/reload expiry records only time expiry and never completes the source',()=>{
 let r=command(prepared({minutes:'1'}),'start');const original=structuredClone(source);r=JSON.parse(JSON.stringify(r));r=command(r,'reconcile',{},at+3600000);
 assert.equal(r.session.state,'expired');assert.equal(r.session.remaining,0);assert.equal(r.session.deadline,null);assert.deepEqual(source,original);assert.deepEqual(r.session.source,source);assert.equal(r.session.done,undefined);assert.equal(r.productiveMinutes,undefined);
});
test('reset needs confirmation and new identity; adding time respects 120 minute total',()=>{
 let r=command(prepared({minutes:'115'}),'start');r=command(r,'add5',{},at+1000);assert.equal(r.session.duration,7200);assert.equal(r.session.deadline,at+7200000);
 assert.throws(()=>command(r,'add5'),/120/);assert.throws(()=>command(r,'reset',{sessionId:'new'}),/xác nhận/);assert.throws(()=>command(r,'reset',{confirm:true,sessionId:r.session.id}),/xác nhận/);
 r=command(r,'reset',{confirm:true,sessionId:'new'},at+2000);assert.equal(r.session.state,'ready');assert.equal(r.session.id,'new');assert.equal(r.session.remaining,7200);assert.equal(r.session.startedAt,null);
});
test('external and untimed objectives never create a timer',()=>{
 for(const mode of ['external','untimed']){const r=prepared({mode,minutes:''});assert.equal(r.session.mode,mode);assert.equal(r.session.duration,0);assert.equal(r.session.deadline,null);assert.equal(focusRemaining(r,at+999999),0);assert.throws(()=>command(r,'start'),/hẹn giờ/);}
});
test('clock changes enter review rather than claiming invented work time',()=>{
 assert.equal(focusClockJump(1000,1000),false);assert.equal(focusClockJump(3600000,1000),true);
 let r=command(prepared(),'start');r=command(r,'clock-review',{seconds:1400},at+3600000);assert.equal(r.session.state,'review');assert.equal(r.session.deadline,null);assert.equal(r.session.remaining,1400);
 assert.throws(()=>command(r,'start'),/chưa thể chạy/);r=command(r,'review-accept',{seconds:600});assert.equal(r.session.state,'paused');assert.equal(r.session.remaining,600);
 r=command(prepared(),'start');r=command(r,'reconcile',{},at-120000);assert.equal(r.session.state,'review');
});
test('legacy seconds require explicit paused restoration and never infer a task from index',()=>{
 assert.equal(legacyFocusSeconds({focusSeconds:65,focusTaskIndex:11}),65);for(const focusSeconds of [0,-1,1.2,7201,'1500'])assert.equal(legacyFocusSeconds({focusSeconds}),null);
 const r=command(emptyFocus(),'prepare',{goal:goal({source:null}),sessionId:'legacy',legacySeconds:65});assert.equal(r.session.state,'paused');assert.equal(r.session.remaining,65);assert.equal(r.session.source,null);
});
test('drafts keep raw invalid minutes and retry IDs are idempotent',()=>{
 let r=command(emptyFocus(),'draft',{goal:goal({minutes:'-1'})});assert.equal(r.draft.minutes,'-1');assert.ok(validFocus(r));
 const c={type:'sound',sound:'Quán nhỏ',opId:'same',revision:r.revision};r=reduceFocus(r,c,at);assert.equal(reduceFocus(r,c,at+1),r);assert.throws(()=>command(r,'prepare',{sessionId:'bad',goal:goal({minutes:'-1'})}),/phút/);
 assert.equal(validFocus({...r,session:{...prepared().session,remaining:5,deadline:at+5000,state:'running'}}),false);
 assert.equal(validFocus({...r,ops:['x'.repeat(17000)]}),false);assert.equal(validFocus({...r,audio:'data:base64'}),false);assert.equal(validFocusGoal({...goal(),image:'data:base64'}),false);
});
test('replacing active sessions and source detachment are explicit',()=>{
 let r=prepared();assert.throws(()=>command(r,'prepare',{goal:goal({objective:'Khác'}),sessionId:'second'}),/xác nhận/);
 r=command(r,'prepare',{goal:goal({objective:'Khác'}),sessionId:'second',replace:true});r=command(r,'disconnect-source');assert.equal(r.session.source,null);assert.equal(r.session.objective,'Khác');
});
test('device writes isolate owners, preserve malformed data, and fail before success is reported',async()=>{
 const storage=memory(),c={type:'prepare',goal:goal(),sessionId:'stored',revision:0,opId:'one'};
 const saved=await writeFocusDevice(storage,'a',null,c,at);assert.equal(saved.value.session.id,'stored');assert.equal(readFocusDevice(storage,'b').value.session,null);
 await assert.rejects(writeFocusDevice(storage,'a',null,c,at),/cửa sổ khác/);storage.setItem(focusDeviceKey('bad'),'{broken');assert.throws(()=>readFocusDevice(storage,'bad'),/Bản cũ vẫn được giữ/);assert.equal(storage.getItem(focusDeviceKey('bad')),'{broken');
 const failed={getItem:()=>null,setItem:()=>{throw new Error('quota');}};await assert.rejects(writeFocusDevice(failed,'x',null,c,at),/quota/);assert.equal(readFocusDevice(storage,'a').value.session.id,'stored');
});
test('two tabs serialized by Web Locks have exactly one winner for the same baseline',async()=>{
 const storage=memory();let queue=Promise.resolve();const locks={request:(_name,_options,fn)=>{const next=queue.then(fn);queue=next.catch(()=>{});return next;}};
 const make=id=>({type:'prepare',goal:goal(),sessionId:id,revision:0,opId:id});
 const out=await Promise.allSettled([writeFocusDevice(storage,'a',null,make('one'),at,locks),writeFocusDevice(storage,'a',null,make('two'),at,locks)]);
 assert.equal(out.filter(r=>r.status==='fulfilled').length,1);assert.equal(out.filter(r=>r.status==='rejected').length,1);assert.equal(readFocusDevice(storage,'a').value.session.id,'one');
});
test('IndexedDB fallback serializes tabs and rechecks owner/lock before a delayed write',async()=>{
 const storage=memory(),db=new IDBFactory(),make=id=>({type:'prepare',goal:goal(),sessionId:id,revision:0,opId:id});
 const out=await Promise.allSettled([writeFocusDevice(storage,'a',null,make('one'),at,null,()=>true,db),writeFocusDevice(storage,'a',null,make('two'),at,null,()=>true,db)]);
 assert.equal(out.filter(r=>r.status==='fulfilled').length,1);assert.equal(readFocusDevice(storage,'a').value.session.id,'one');
 let release;const locks={request:async(_n,_o,fn)=>{await new Promise(resolve=>release=resolve);return fn();}};let allowed=true;const delayed=writeFocusDevice(storage,'b',null,make('blocked'),at,locks,()=>allowed);allowed=false;release();await assert.rejects(delayed,/Phạm vi/);assert.equal(readFocusDevice(storage,'b').value.session,null);
});
