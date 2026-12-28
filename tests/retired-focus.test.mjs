import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {RETIRED_APPS,isRetiredApp,liveAction,liveAppId,liveAppIds} from '../lib/retired-apps.mjs';
import {MINI_APP_DIRECTORY} from '../content/mini-app-directory.ts';
import {APP_LIBRARY_GROUPS} from '../lib/app-library.ts';
import {ASSISTANT_APPS} from '../lib/assistant-catalog.mjs';
import {respondAssistant} from '../lib/assistant-engine.mjs';
import {buildAssistantContext} from '../lib/assistant-context.mjs';
import {restoreCoachHistory,validCoachHistoryRecord} from '../lib/coach-history.mjs';
import {CHECKLIST_TEMPLATES} from '../content/checklist-catalog.mjs';
import {P30_TASKS} from '../lib/program30.ts';
import {checklistToolTarget} from '../lib/checklist-tools.ts';

const root=new URL('../',import.meta.url),ids=new Set(MINI_APP_DIRECTORY.map(app=>app.id));
const source=path=>readFile(new URL(path,root),'utf8');

test('mã trang đã gỡ dẫn sang trang thay thế có thật, mã khác giữ nguyên',()=>{
 for(const [old,next] of Object.entries(RETIRED_APPS)){assert.ok(!ids.has(old),old);assert.ok(ids.has(next),next);}
 assert.equal(liveAppId('focus'),'tasks');assert.equal(liveAppId('money'),'money');assert.equal(liveAppId('toString'),'toString');assert.ok(!isRetiredApp('constructor'));
 assert.deepEqual(liveAppIds(['focus','money','tasks',3]),['tasks','money',3]);
 assert.deepEqual(liveAction({label:'Mở Focus',appId:'focus'}),{label:'Mở Việc',appId:'tasks'});
 const money={label:'Mở Ví',appId:'money'};assert.equal(liveAction(money),money);
});

test('trang Focus không còn ở thư viện, trợ lý, checklist, lộ trình; tìm "focus" hay "pomodoro" thì ra Việc',()=>{
 assert.ok(!APP_LIBRARY_GROUPS.some(group=>group.ids.includes('focus')));
 assert.ok(!ASSISTANT_APPS.some(app=>app.id==='focus'));
 const tasks=MINI_APP_DIRECTORY.find(app=>app.id==='tasks');for(const word of ['focus','pomodoro','hẹn giờ','tập trung','25 phút'])assert.ok(tasks.keywords.includes(word),word);
 for(const template of CHECKLIST_TEMPLATES)assert.notEqual(template.tool,'focus',template.id);
 for(const id of ['study-session','workspace-ready']){const template=CHECKLIST_TEMPLATES.find(item=>item.id===id);assert.equal(checklistToolTarget(template).app,'tasks');assert.equal(checklistToolTarget(template,template.items[0]).label,'Bắt đầu một việc');}
 assert.equal(checklistToolTarget({id:'mau-cua-toi',tool:'focus'}).app,'tasks','mẫu người dùng đã chép từ trước');
 const steps=Object.values(P30_TASKS).flat();assert.equal(steps.length,60);for(const step of steps)assert.notEqual(step.target.app,'focus');
 const sessions=steps.filter(step=>/phiên tập trung/.test(step.title));assert.equal(sessions.length,2);for(const step of sessions){assert.equal(step.target.app,'tasks');assert.equal(step.signal,null,'tự đánh dấu xong được');assert.match(step.desc,/Bắt đầu.*25 phút/);}
});

test('không còn chữ nào trên màn hình nhắc tới trang Focus, và tệp của trang đã đi',async()=>{
 const found=[];
 for(const dir of ['app','components','lib','content','content/library'])for(const name of await readdir(new URL(dir+'/',root))){
  if(!/\.(tsx?|mjs)$/.test(name))continue;
  assert.notEqual(dir+'/'+name,'components/focus-workspace.tsx');
  const code=(await source(dir+'/'+name)).split('\n').filter(line=>!/^\s*(\/\/|\/?\*|import )/.test(line)).join('\n');
  // Chữ "Focus" đứng riêng trong câu hay trên nút; tên hàm và tên biến không tính.
  for(const match of code.matchAll(/(?:[\p{L}\d.,:·"'“>] ?)\bFocus\b(?=[ .,:;"'<”]|$)(?!\s*[=:(])/gu)){const line=code.slice(code.lastIndexOf('\n',match.index)+1,code.indexOf('\n',match.index));if(/focus:Focus|\[Focus,string\]|type Focus/.test(line))continue;found.push(dir+'/'+name+': '+code.slice(Math.max(0,match.index-30),match.index+30));}
 }
 assert.deepEqual(found,[]);
 const page=await source('app/page.tsx');
 assert.doesNotMatch(page,/openMiniApp\(['"]focus['"]|id === "focus"|target: "focus"|FocusWorkspace/);
 assert.match(page,/const id = liveAppId\(requested\) as MiniAppId;/);
});

test('cuộc trò chuyện cũ với Cò Vàng có nút Mở Focus vẫn còn nguyên',()=>{
 const at=1793180000000;
 const stored={conversations:[{id:'cu',updatedAt:at,messages:[{id:2,role:'user',text:'Tôi cần một khoảng tập trung'},
  {id:3,role:'assistant',text:'Hẹn giờ tập trung.',action:{label:'Mở Focus',appId:'focus'},detail:{title:'Focus',mode:'help',sourceIds:['focus','tasks'],steps:[],followUps:[],actions:[{label:'Mở Focus',appId:'focus'},{label:'Mở Việc',appId:'tasks'}],at}}]}],activeId:null,drafts:{},sourcesOff:['focus','money']};
 assert.ok(validCoachHistoryRecord(stored),'bản trên tài khoản không bị từ chối');
 const restored=restoreCoachHistory(JSON.stringify(stored),{},id=>ids.has(liveAppId(id)));
 assert.deepEqual(restored.conversations[0].messages,stored.conversations[0].messages);assert.deepEqual(restored.sourcesOff,['money']);
 assert.equal(validCoachHistoryRecord({...stored,conversations:[{...stored.conversations[0],messages:[stored.conversations[0].messages[0],{id:3,role:'assistant',text:'x',detail:{...stored.conversations[0].messages[1].detail,sourceIds:['khong-co']}}]}]}),false);
});

test('Cò Vàng chỉ sang nút Bắt đầu ở trang Việc',()=>{
 const context=buildAssistantContext({at:Date.parse('2026-12-28T09:00:00+07:00'),ready:true,values:{}});
 assert.ok(!context.sources.some(item=>item.id==='focus'));
 for(const prompt of ['Tôi cần một khoảng tập trung','pomodoro là gì','Làm sao để tập trung hơn','Mở Focus','Hẹn giờ làm bài 25 phút']){
  const reply=respondAssistant(prompt,context);assert.ok(reply.detail.actions.some(action=>action.appId==='tasks'),prompt);assert.doesNotMatch(JSON.stringify(reply),/focus/i,prompt);
 }
 assert.match(respondAssistant('Tôi cần một khoảng tập trung',context).text,/Bắt đầu.*25 phút/);
});
