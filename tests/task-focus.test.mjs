import test from 'node:test';
import assert from 'node:assert/strict';
import {asksAfter,heldFocus,ranSmallStep,smallStep,taskFocusActive,taskFocusPlan,withSmallStep} from '../lib/task-focus.ts';
import {validTaskRecord} from '../lib/task-records.mjs';
import {emptyFocus,isTaskFocus,reduceFocus,validFocus,validFocusGoal} from '../lib/focus-session.mjs';
import {createTaskBell,BELL_NOTES} from '../lib/task-bell.mjs';

const at=1793180000000;
const task=(extra={})=>({id:'viec-1',text:'Viết phần mở đầu CV',createdAt:'08:10',promoted:true,done:false,notes:'',dueOn:'',hub:{stage:'doing',app:'tasks',waitingFor:'',updatedAt:at},...extra});
let op=0;const run=(record,command,when=at)=>reduceFocus(record,{revision:record.revision,opId:'op-'+(++op),...command},when);

test('bước nhỏ nằm ở dòng đầu ghi chú, giữ nguyên phần còn lại và không vượt giới hạn',()=>{
 const noted=withSmallStep(task({notes:'Gửi trước thứ Sáu\nHỏi chị Lan'}),'  mở lại   tệp CV cũ ');
 assert.equal(noted.notes,'Bước nhỏ: mở lại tệp CV cũ\nGửi trước thứ Sáu\nHỏi chị Lan');assert.equal(smallStep(noted),'mở lại tệp CV cũ');assert.ok(validTaskRecord(noted));
 assert.equal(withSmallStep(noted,'đọc lại câu đầu').notes,'Bước nhỏ: đọc lại câu đầu\nGửi trước thứ Sáu\nHỏi chị Lan','bước mới thay bước cũ');
 assert.equal(withSmallStep(noted,'').notes,'Gửi trước thứ Sáu\nHỏi chị Lan');assert.equal(withSmallStep(withSmallStep(task(),'một bước'),'').notes,'');
 assert.equal(smallStep(task({notes:'Ghi chú có chữ Bước nhỏ: ở giữa'})),'');assert.equal(smallStep(task({notes:undefined})),'');
 assert.throws(()=>withSmallStep(task({notes:'x'.repeat(995)}),'một bước'),/đã đầy/);assert.equal(smallStep(withSmallStep(task(),'y'.repeat(300))).length,120);
});

test('một lần chạm tạo mục tiêu hợp lệ; có bước nhỏ thì chạy đúng bước đó',()=>{
 for(const minutes of [2,25]){const plan=taskFocusPlan(task(),minutes,'Mưa nhẹ');assert.ok(validFocusGoal(plan.goal));assert.equal(plan.goal.sound,'Mưa nhẹ');assert.ok(isTaskFocus(plan.sessionId));assert.equal(ranSmallStep({id:plan.sessionId}),false);
  const record=run(run(emptyFocus(),{type:'prepare',...plan,replace:true}),{type:'start'});assert.equal(record.session.duration,minutes*60);assert.equal(record.session.state,'running');}
 const small=taskFocusPlan(withSmallStep(task(),'mở lại tệp CV cũ'),2,'Không âm thanh');assert.equal(small.goal.objective,'mở lại tệp CV cũ');assert.equal(small.goal.source.title,'Viết phần mở đầu CV');assert.ok(ranSmallStep({id:small.sessionId}));
 const long=taskFocusPlan(task({text:'Đọc '.repeat(120)}),2,'Không âm thanh');assert.ok(validFocusGoal(long.goal));assert.ok(long.goal.objective.endsWith('…'));
 assert.notEqual(taskFocusPlan(task(),2,'Không âm thanh').sessionId,taskFocusPlan(task(),2,'Không âm thanh').sessionId);
});

test('hỏi khi hết giờ chỉ dành cho phiên mở từ trang Việc và thôi hỏi sau nửa ngày',()=>{
 const start=(sessionId,extra={})=>run(run(emptyFocus(),{type:'prepare',goal:{...taskFocusPlan(task(),2,'Không âm thanh').goal,...extra},sessionId}),{type:'start'});
 let mine=start('viec:1');assert.deepEqual(taskFocusActive(mine.session,at),{taskId:'viec-1',state:'running'});assert.equal(asksAfter(mine.session,at),false);
 mine=run(mine,{type:'reconcile'},at+120_000);assert.equal(mine.session.state,'expired');assert.equal(asksAfter(mine.session,at+121_000),true);assert.deepEqual(taskFocusActive(mine.session,at+121_000),{taskId:'viec-1',state:'asking'});
 assert.equal(asksAfter(mine.session,at+13*3600_000),false);assert.equal(taskFocusActive(mine.session,at+13*3600_000),null);
 const focus=run(start('phien-focus'),{type:'reconcile'},at+120_000);assert.equal(focus.session.state,'expired');assert.equal(asksAfter(focus.session,at+121_000),false);assert.equal(taskFocusActive(focus.session,at+121_000),null);
 assert.equal(taskFocusActive(start('viec:2',{source:null}).session,at),null);assert.equal(asksAfter(null,at),false);
});

test('phiên bị thay khi đổi việc quay lại được, đang tạm dừng với đúng số giây còn lại',()=>{
 let record=run(run(emptyFocus(),{type:'prepare',...taskFocusPlan(task(),25,'Quán nhỏ')}),{type:'start'});
 const held=heldFocus(record,1450);assert.ok(isTaskFocus(held.sessionId));assert.equal(held.legacySeconds,1450);
 record=run(record,{type:'prepare',...taskFocusPlan(task({id:'viec-2'}),2,'Quán nhỏ'),replace:true},at+50_000);const back=run(record,{type:'prepare',...held,replace:true},at+51_000);
 assert.ok(validFocus(back));assert.equal(back.session.state,'paused');assert.equal(back.session.remaining,1450);assert.equal(back.session.source.taskId,'viec-1');
 const outside=run(emptyFocus(),{type:'prepare',goal:{objective:'Dọn bàn',source:null,mode:'external',minutes:'',sound:'Không âm thanh'},sessionId:'ngoai'}),kept=heldFocus(outside,0);assert.equal(kept.legacySeconds,undefined);assert.equal(isTaskFocus(kept.sessionId),false);assert.equal(run(emptyFocus(),{type:'prepare',...kept}).session.mode,'external');
 assert.equal(heldFocus(run(record,{type:'end',confirm:true},at+52_000),0),null);assert.equal(heldFocus(emptyFocus(),0),null);
});

test('chuông được mở từ cú chạm, nghỉ trong lúc chờ và kêu đủ ba nốt; thiếu âm thanh thì im lặng',async()=>{
 const log=[];class Context{state='suspended';currentTime=3;destination={};async resume(){log.push('resume');this.state='running';}async suspend(){log.push('suspend');this.state='suspended';}async close(){this.state='closed';}
  createOscillator(){return{frequency:{value:0},connect:gain=>gain,start(when){log.push([this.frequency.value,Math.round((when-3)*100)/100]);},stop(){}};}createGain(){return{gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(value){assert.ok(value>0);}},connect:()=>{}};}}
 let buzz=0;const bell=createTaskBell({AudioContext:Context,navigator:{vibrate:()=>{buzz++;}}});assert.equal(await bell.ring(),false,'chưa chạm thì không kêu');
 assert.equal(bell.wake(),true);await new Promise(done=>setImmediate(done));assert.deepEqual(log,['resume','suspend']);
 assert.equal(await bell.ring(),true);assert.deepEqual(log.slice(3).map(note=>note[0]),BELL_NOTES);assert.deepEqual(log.slice(3).map(note=>note[1]),[.02,.24,.46]);assert.equal(buzz,2);bell.close();assert.equal(await bell.ring(),false);
 const silent=createTaskBell({});assert.equal(silent.wake(),false);assert.equal(await silent.ring(),false);
 const blocked=createTaskBell({AudioContext:class{state='suspended';async resume(){throw new Error('chặn');}}});assert.equal(blocked.wake(),true);assert.equal(await blocked.ring(),false);
});
