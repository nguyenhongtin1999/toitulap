// Trang 2 của Màn hình chính: ô Đọc, Xem, Nghe, Chơi, nút chủ đề và nút Đã lưu mở ra tại chỗ (components/explore-widget.tsx, lib/explore-widget.ts, lib/explore-flight.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import postcss from 'postcss';
import {EXPLORE_EDITORIAL,EXPLORE_PODCASTS,EXPLORE_VIDEOS} from '../content/explore-catalog.ts';
import {FINDS} from '../content/explore-finds.ts';
import {MEDIA} from '../content/explore-media.ts';
import {WIDGET_ART} from '../content/explore-widget-art.ts';
import {CALCS} from '../lib/explore-calcs.ts';
import {COMBINES} from '../lib/explore-combines.ts';
import {spring,stepSpring} from '../lib/explore-flight.ts';
import {STAGE_ROOM,countOf,share,shelfPages,stageFor,topicItems,topicOf,topicRoom,videoCues,widgetItems,widgetPages} from '../lib/explore-widget.ts';
import {EXPLORE_TOPICS,exploreTopicContent} from '../lib/explore-topics.ts';
import {TOPIC_ROOMS} from '../content/explore-finds.ts';

const at=path=>new URL('../'+path,import.meta.url),read=path=>readFileSync(at(path),'utf8'),css=read('app/explore-widget.css').replace(/\/\*[\s\S]*?\*\//g,''),part=read('components/explore-widget.tsx');
/** Mọi giá trị nằm trong một trang, kể cả các khối mà trang giữ nguyên. */
const SHADE=/^(?:\.iphone-shell\[data-theme="dark"\] )?\.home-page :is\(\.ex-doors,\.xw-fly\) :is\(\.ex-door-watch,\.xw\[data-room="watch"\]\)$/;
const inside=value=>typeof value==='string'?[value]:value&&typeof value==='object'?Object.values(value).flatMap(inside):[];

test('chia trang không làm rơi chữ nào: từng câu, từng số điện thoại, từng nguồn của 66 bài đều có trang',()=>{
 let pages=0;
 for(const item of EXPLORE_EDITORIAL){
  const find=FINDS[item.id],made=widgetPages(item),text=new Set(made.flatMap(inside));pages+=made.length;
  assert.equal(made[0].t,'cover');assert.equal(made.filter(page=>page.t==='keep').length,1);assert.deepEqual(made.find(page=>page.t==='keep').items,item.steps);
  for(const block of find.blocks){
   if(block.type==='calc'){const fields=made.filter(page=>page.t==='fields'&&page.calc===block.calc).flatMap(page=>page.fields);assert.deepEqual(fields,CALCS[block.calc].fields,item.id);assert.ok(made.some(page=>page.t==='answer'&&page.calc===block.calc));continue;}
   if(block.type==='combine'){assert.deepEqual(made.filter(page=>page.t==='mix').map(page=>page.group),COMBINES[block.combine].groups.map((_,index)=>index));assert.ok(made.some(page=>page.t==='mixed'));continue;}
   // Chỉ có một tình huống, một giọng nhắn thì tên của nó không hiện, giống trong Khám phá.
   if(block.type==='messages'){for(const [index,each] of block.cases.entries()){const page=made.find(page=>page.t==='message'&&page.texts===each.texts);assert.ok(page,item.id);assert.equal(page.name,block.cases.length>1?each.name:undefined,item.id+index);assert.deepEqual(page.tones,block.tones);}continue;}
   for(const words of inside(Object.fromEntries(Object.entries(block).filter(([key])=>!['type','look','kind','copy'].includes(key)))))assert.ok(text.has(words),`${item.id}: thiếu “${words}”`);
  }
  const phones=find.blocks.flatMap(block=>block.type==='facts'?block.rows.flatMap(row=>row.tel||[]):[]);
  assert.deepEqual(made.flatMap(page=>page.t==='facts'?page.rows.flatMap(row=>row.tel||[]):[]),phones,item.id+': số gọi nhanh');
  assert.deepEqual(made.flatMap(page=>page.t==='sources'?page.rows:[]),find.sources||[]);assert.equal(made.filter(page=>page.t==='sources'&&page.last).length,find.sources?.length?1:0,item.id+': lời nhắc cuối nguồn');
 }
 assert.ok(pages>400);
 const sad=EXPLORE_EDITORIAL.find(item=>item.title.startsWith('Bạn mình đang buồn'));
 assert.ok(widgetPages(sad).some(page=>page.t==='text'&&page.text.includes('096 306 1414')&&page.text.includes('115')));
});

test('trang nào cũng có một nhân vật có thật, và mỗi lựa chọn một nhân vật',()=>{
 assert.deepEqual(Object.keys(WIDGET_ART).sort(),EXPLORE_EDITORIAL.map(item=>item.id).sort());
 for(const item of EXPLORE_EDITORIAL)for(const page of widgetPages(item))for(const art of [page.art,...('arts' in page?page.arts:[])])assert.ok(existsSync(at('public'+art)),`${item.id}: ${art}`);
});

test('chia đều: ít trang nhất mà trang nào cũng vừa, món phải đi cùng thì không bị tách',()=>{
 const same=size=>size;
 assert.deepEqual(share([5,5,5,5,5],same,15),[[5,5,5],[5,5]]);
 assert.deepEqual(share([9,1,1,9],same,11),[[9,1],[1,9]]);
 assert.deepEqual(share([40],same,10),[[40]],'món quá dài vẫn có trang của nó');
 assert.deepEqual(share([6,6,3],same,9,item=>item===3),[[6],[6,3]]);assert.deepEqual(share([],same,9),[]);
 assert.equal(stageFor(100),'l');assert.equal(stageFor(STAGE_ROOM.m),'m');assert.equal(stageFor(900),'s');
});

test('mỗi ngày bắt đầu từ một món khác, đi hết một vòng là gặp đủ; ngoài mùa Tết thì không ra bài Tết',()=>{
 for(const [kind,all] of [['read',EXPLORE_EDITORIAL],['watch',EXPLORE_VIDEOS],['listen',EXPLORE_PODCASTS]]){
  const today=widgetItems(kind,'2027-01-10',5),next=widgetItems(kind,'2027-01-10',6);
  assert.equal(new Set(today.map(item=>item.id)).size,all.length,kind);assert.equal(next[0].id,today[1].id);
 }
 assert.ok(widgetItems('read','2027-07-10',5).every(item=>item.topic!=='Tết'));
});

test('các đoạn của video: có giờ thì xếp theo giờ từ 0:00, không có thì đi qua từng ý',()=>{
 for(const video of EXPLORE_VIDEOS){
  const cues=videoCues(video.id),{moments,points}=MEDIA[video.id];assert.equal(cues.length,moments?moments.length+1:points.length);
  if(moments){assert.equal(cues[0].at,0);assert.ok(cues.every((cue,index)=>!index||cue.at>cues[index-1].at&&cue.at<video.minutes*60),video.id);}
 }
});

test('thẻ chủ đề: đủ mọi bài, video, podcast của chủ đề, món nên thử trước đứng đầu, mỗi trang nhiều nhất bốn món',()=>{
 for(const topic of EXPLORE_TOPICS){
  const items=topicItems(topic.name),{editorial,videos,podcasts}=exploreTopicContent(topic.name),pages=shelfPages(items,topic.art);
  assert.deepEqual(items.map(item=>item.id).sort(),[...editorial,...videos,...podcasts].map(item=>item.id).sort(),topic.name);assert.equal(items[0].id,TOPIC_ROOMS[topic.name].hero,topic.name);
  assert.deepEqual(items.slice(1).map(item=>item.kind),items.slice(1).map(item=>item.kind).sort((a,b)=>['read','watch','listen'].indexOf(a)-['read','watch','listen'].indexOf(b)),topic.name+': bài viết, video rồi podcast');
  assert.deepEqual(pages.flatMap(page=>page.rows),items);assert.ok(pages.every((page,index)=>page.rows.length<=4&&page.rows.length>0&&(!index||page.rows.length<=pages[index-1].rows.length)),topic.name);
  assert.ok(countOf(items).startsWith(editorial.length+' bài viết'));assert.equal(topicOf(topicRoom(topic.name)),topic.name);
 }
 const some=topicItems('Bữa ăn');for(const [count,shape] of [[1,[1]],[4,[4]],[5,[3,2]],[7,[4,3]],[9,[3,3,3]],[10,[4,3,3]]])assert.deepEqual(shelfPages(some.slice(0,count),'').map(page=>page.rows.length),shape);
 assert.equal(countOf([]),'');assert.equal(topicOf('saved'),null);assert.equal(topicOf(null),null);
});

test('chỉ trang 2 của Màn hình chính mở thẻ tại chỗ; trang Khám phá vẫn như cũ',()=>{
 const page=read('app/page.tsx'),home=/<HomeExplore key=\{`home-explore[\s\S]*?>\n/.exec(page)[0];
 assert.match(home,/onAll=\{/);assert.match(home,/onWidget=\{registerHomeWidget\}/);
 assert.doesNotMatch(read('components/explore-workspace.tsx'),/onAll|onWidget|explore-widget/);
 assert.match(page,/else homeWidgetClose\.current\?\.\(\);/,'phím Esc');assert.match(page,/else if\(homeWidgetClose\.current\)homeWidgetClose\.current\(\);\n\s+else if\(homePage!==0\)/,'nút quay lại đóng thẻ trước khi về trang 1');
 for(const file of ['app/layout.tsx','web-pages/app-styles.ts','mobile/app-styles.ts'])assert.match(read(file),/explore-widget\.css/,file);
});

test('kiểu dáng của thẻ không chạm tới trang lúc chưa mở, và khung phát theo đúng điều kiện của YouTube',()=>{
 const root=postcss.parse(css);
 root.walkRules(rule=>{if(rule.parent.type==='atrule'&&/keyframes/.test(rule.parent.name))return;for(const selector of rule.selectors){if(!SHADE.test(selector))assert.match(selector,/\.xw|\.ex-doors\[data-opened\]|\.home-explore\[data-flying\]/,'chỉ chạm tới thẻ: '+selector);}});
 const rule=name=>{let found='';root.walkRules(each=>{if(each.selector===name&&each.parent.type==='root')found=String(each);});assert.ok(found,name);return found;};
 assert.ok(Number(/height:(\d+)px/.exec(rule('.xw-screen'))[1])>=200);assert.doesNotMatch(rule('.xw-screen'),/border-radius|overflow/);assert.ok(Number(/height:(\d+)px/.exec(rule('.xw-spotify'))[1])>=152);
 assert.doesNotMatch(part,/<script|iframe-api|iframe_api/);
});

test('ô Xem màu nâu chỉ ở trang 2, đủ tương phản cả nền sáng và nền tối; Khám phá giữ màu cũ',()=>{
 const light=hex=>{const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b;},contrast=(a,b)=>(Math.max(light(a),light(b))+.05)/(Math.min(light(a),light(b))+.05);
 const blend=(ink,bg,part)=>'#'+[1,3,5].map(i=>Math.round(parseInt(ink.slice(i,i+2),16)*part+parseInt(bg.slice(i,i+2),16)*(1-part)).toString(16).padStart(2,'0')).join('');
 let shades=0;postcss.parse(css).walkRules(rule=>{if(!SHADE.test(rule.selector))return;shades++;const value=Object.fromEntries(rule.nodes.map(node=>[node.prop,node.value])),bg=value['--door-bg'],ink=value['--door-ink'];
  const [r,g,b]=[1,3,5].map(i=>parseInt(bg.slice(i,i+2),16));assert.ok(r>g+30&&g>b+30,'nâu ấm: '+bg);
  assert.ok(contrast(ink,bg)>=4.5);assert.ok(contrast(blend(ink,bg,.95),bg)>=4.5,'chữ phụ trên nền nâu');
  const soft=value['--soft'];assert.ok(contrast(ink,blend(soft.slice(0,7),bg,parseInt(soft.slice(7),16)/255))>=4.5,'chữ trên nút dài');});
 assert.equal(shades,2,'một cho nền sáng, một cho nền tối');assert.match(css,/\.home-page :is\(\.ex-doors,\.xw-fly\) :is\(\.ex-door-watch \.ex-door-copy small,\.xw\[data-room="watch"\] :is\(\.xw-top>span,\.xw-cap small\)\) \{ opacity:\.95; \}/);
 // Ảnh trong khung của ô Xem cũng vậy: tấm mới chỉ ở trang 2, khung thì như ô Đọc.
 const doors=read('components/explore-doors.tsx'),[,old]=/DOOR_ART=\{read:'[^']+',watch:'([^']+)'/.exec(doors),[,shot]=/HOME_DOOR_ART=\{\.\.\.DOOR_ART,watch:'([^']+)'\}/.exec(doors);
 assert.notEqual(shot,old);for(const art of [old,shot])assert.ok(existsSync(at('public'+art)),art);assert.match(doors,/art=home\?HOME_DOOR_ART:DOOR_ART/);assert.doesNotMatch(doors,/data-cut/);assert.match(read('components/home-explore.tsx'),/home=\{inPlace\}/);
 assert.doesNotMatch(read('components/explore-workspace.tsx'),/home-page/);
});

test('chuyển động của thẻ: đi thẳng tới nơi, không nảy, máy 30 hay 120 hình một giây ra cùng một đường',()=>{
 const run=(fps,seconds,start=0)=>{const s=spring(0,100);s.v=start;let top=0;for(let i=0;i<Math.round(fps*seconds);i++){const was=s.x;stepSpring(s,12.5,1/fps);if(!start)assert.ok(s.x>=was);top=Math.max(top,s.x);}return {...s,top};};
 for(const at of [.1,.3,.6])assert.ok(Math.abs(run(30,at).x-run(120,at).x)<1e-6);
 assert.ok(run(60,.8).top<=100);assert.ok(run(60,.8).x>99.5,'dưới một giây là tới nơi');
 // Bấm giữa chừng: đổi đích mà vị trí và đà không nhảy.
 const s=spring(0,100);for(let i=0;i<8;i++)stepSpring(s,12.5,1/60);const {x,v}=s;s.to=0;stepSpring(s,12.5,1e-6);assert.ok(Math.abs(s.x-x)<.01&&Math.abs(s.v-v)<1);
});

test('mở thật từng thẻ, đổi thẻ, đóng thẻ và rời trang 2',async()=>{
 const runtime=at('.sites-runtime/');await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('explore-widget-test-',runtime));
 const stubs={'firebase-client':'export const browserAuth=async()=>null, observeIdentity=async()=>()=>{}, logoutIdentity=async()=>{}, authErrorMessage=e=>String(e);','music-provider':'export const useMusic=()=>globalThis.testMusic;'};
 try{
  const file=dir+'/smoke.mjs';
  await build({entryPoints:[at('tests/explore-widget-ui-smoke.tsx').pathname],outfile:file,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning',plugins:[{name:'stubs',setup(b){b.onResolve({filter:/(firebase-client|music-provider)$/},args=>({path:args.path.split('/').at(-1),namespace:'stubs'}));b.onLoad({filter:/.*/,namespace:'stubs'},args=>({contents:stubs[args.path],loader:'js'}));}}]});
  const result=await promisify(execFile)(process.execPath,[file],{maxBuffer:4e6});console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});
