import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import {COMMUNITY_OPEN,LOCKED_LABEL,PLAY_LABEL,lockedText} from '../lib/launch-locks.ts';
import {MINI_APP_DIRECTORY} from '../content/mini-app-directory.ts';
import {appQuickActions} from '../lib/app-quick-actions.ts';
import {EXPLORE_TOPIC_CHIPS,EXPLORE_TOPICS} from '../lib/explore-topics.ts';
import {assistantApp} from '../lib/assistant-catalog.mjs';
import {buildAssistantContext} from '../lib/assistant-context.mjs';
import {respondAssistant} from '../lib/assistant-engine.mjs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

test('khi khoá: Khám phá, Tôi và trang chia sẻ không còn lối vào cộng đồng, bạn bè, nhóm; ô Chơi mở ra trang chưa có gì',{skip:COMMUNITY_OPEN&&'Góc cộng đồng đang mở'},async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('launch-locks-test-',runtime));
 const stubs={'firebase-client':'export const browserAuth=async()=>null, observeIdentity=async()=>()=>{}, logoutIdentity=async()=>{}, authErrorMessage=e=>String(e);','music-provider':'export const useMusic=()=>({playing:false,togglePlay(){}});'};
 try{
  const file=dir+'/smoke.mjs';
  await build({entryPoints:[new URL('./launch-locks-ui-smoke.tsx',import.meta.url).pathname],outfile:file,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning',plugins:[{name:'stubs',setup(b){b.onResolve({filter:/(firebase-client|music-provider)$/},args=>({path:args.path.split('/').at(-1),namespace:'stubs'}));b.onLoad({filter:/.*/,namespace:'stubs'},args=>({contents:stubs[args.path]}));}}]});
  const result=await promisify(execFile)(process.execPath,[file],{maxBuffer:2e6});console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('tìm kiếm, lối tắt và Cò Vàng nói đúng phần đang mở',()=>{
 const card=MINI_APP_DIRECTORY.find(app=>app.id==='explore'),shortcuts=appQuickActions('explore').map(action=>action.target.view);
 assert.equal(card.keywords.includes('cộng đồng'),COMMUNITY_OPEN);
 assert.deepEqual(shortcuts,COMMUNITY_OPEN?['community','friends','groups']:['read','videos','podcasts']);
 assert.deepEqual(EXPLORE_TOPIC_CHIPS.map(topic=>topic.name),EXPLORE_TOPICS.map(topic=>topic.name),'chủ đề nào cũng có nội dung biên tập nên khoá hay mở đều hiện đủ');
 if(COMMUNITY_OPEN)return;
 const context=buildAssistantContext({at:Date.parse('2026-12-26T03:00:00Z'),values:{},tasks:[],ready:true,conflicts:{}});
 assert.equal(context.sources.find(source=>source.id==='explore').summary,'Góc cộng đồng, bạn bè và nhóm '+lockedText);
 for(const question of [assistantApp('explore').prompt,'Bạn bè có gì mới?','Nhóm của tôi','Góc cộng đồng ở đâu?']){
  const reply=respondAssistant(question,context);
  assert.ok(reply.text.includes('Góc cộng đồng, kết nối bạn bè và nhóm '+lockedText),question);assert.equal(reply.detail.title,question===assistantApp('explore').prompt?'Đọc, xem và nghe trong Khám phá':'Bạn bè và nhóm '+lockedText,question);
  assert.deepEqual(reply.detail.actions.map(action=>[action.appId,action.variant]),[['explore',undefined]],question);
 }
});

test('chữ trên ô đang khoá nằm một chỗ, mọi màn hình và máy chủ đều lấy từ đó',()=>{
 assert.ok(LOCKED_LABEL.length>=4&&LOCKED_LABEL.length<=16,LOCKED_LABEL);assert.equal(lockedText,LOCKED_LABEL.toLocaleLowerCase('vi-VN'));
 for(const path of ['components/explore-doors.tsx','components/profile-home.tsx','components/profile-space-dialogs.tsx','components/public-profile.tsx','components/today-view.tsx','lib/assistant-context.mjs','lib/assistant-engine.mjs','server/community-lock.ts']){
  const source=read(path);assert.match(source,/LOCKED_LABEL|lockedText/,path);assert.doesNotMatch(source,/[Ss]ắp ra mắt/,path);
 }
});

test('khoá cộng đồng là công tắc duy nhất và mọi lối vào trong mã nguồn đều đi qua khoá',()=>{
 const locks=read('lib/launch-locks.ts'),today=read('components/today-view.tsx'),explore=read('components/home-explore.tsx'),profile=read('components/profile-home.tsx');
 assert.match(locks,/export const COMMUNITY_OPEN: boolean = (true|false);/);
 assert.match(read('server/community-service.ts'),/env:AccountEnv,open=COMMUNITY_OPEN\)/);
 assert.match(read('app/u/[id]/page.tsx'),/COMMUNITY_OPEN\?<PublicProfile accountId=\{id\}\/>:<PublicProfileSoon\/>/);
 for(const source of [today,explore])assert.match(source,/\{COMMUNITY_OPEN&&groups?(?:Open|Panel)&&<CommunityGroups /);
 assert.match(today,/const socialRows=!COMMUNITY_OPEN\?/);assert.match(today,/\[!COMMUNITY_OPEN\|\|activity\.reload\(\),/);
 assert.match(profile,/\{COMMUNITY_OPEN&&!account\.accountScreen&&share&&/);
});

test('hai mini game cũ đã gỡ hẳn: không còn mã, kiểu dáng, từ khoá hay chữ nào trong app',()=>{
 const old=/BubbleGame|PairGame|shufflePairs|GAMES_OPEN|\bex-(?:games?|pair|bubble|memory|playground|door-bubbles)\b|[Mm]ini[ -]?game|Bóp bong bóng|Ghép đôi/;
 const files=['app','components','content','lib','server','worker','web-pages','mobile','mobile/scripts','mobile/shims','mobile/studio-kit'].flatMap(dir=>readdirSync(new URL('../'+dir,import.meta.url),{recursive:dir!=='mobile',withFileTypes:true}).filter(f=>f.isFile()&&/\.(?:tsx?|mjs|js|css|json|html)$/.test(f.name)).map(f=>f.parentPath+'/'+f.name));
 assert.ok(files.length>200,'đọc được mã nguồn của app');
 for(const file of files){const hit=old.exec(readFileSync(file,'utf8'));assert.equal(hit&&file+': '+hit[0],null);}
 // Chữ trên ô Chơi không hứa ngày mở, không nhắc tới trò chơi nào.
 assert.ok(PLAY_LABEL.length>=4&&PLAY_LABEL.length<=12,PLAY_LABEL);assert.doesNotMatch(PLAY_LABEL,/\d|game|trò chơi/i);
});
