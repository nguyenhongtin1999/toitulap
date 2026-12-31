import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import {GUIDES} from '../content/guides.ts';
import {GUIDE_PAGES} from '../content/guide-pages.ts';
import {BRANCH,branchPaths,exampleBlocks,guidePage,titleWidth} from '../lib/guide-page.ts';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

test('trang đọc Cẩm nang: cả 33 bài mở ra đủ chữ, tích việc, chép ví dụ, nhớ lại cả bài',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('guide-page-ui-',runtime));
 try{
  const outfile=dir+'/smoke.mjs',stub=(filter,contents)=>build=>{build.onResolve({filter},()=>({path:String(filter),namespace:'phan-phu'}));build.onLoad({filter:/.*/,namespace:'phan-phu'},args=>args.path===String(filter)?{contents,loader:'js'}:undefined);};
  // Phần lưu và Bộ sưu tập có bài kiểm thử riêng; ở đây chỉ cần chúng có mặt.
  await build({entryPoints:[new URL('./guide-page-ui-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning',plugins:[
   {name:'life',setup:stub(/^\.\/life-workspace$/,'export const useLife=()=>({ready:true,conflicts:{},values:{}});export const LifeSaveStatus=()=>null;')},
   {name:'collection',setup:stub(/^\.\/collection-save$/,'export const CollectionSaveButton=()=>null;')}]});
  const result=await promisify(execFile)(process.execPath,[outfile],{cwd:new URL('../',import.meta.url),maxBuffer:2*1024*1024});console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('phần trình bày riêng khớp với từng bài: tên chia theo cụm, một nhân vật, mỗi bước một từ khoá ngắn',()=>{
 assert.deepEqual(Object.keys(GUIDE_PAGES).sort(),GUIDES.map(g=>g.sourceId).sort());
 for(const guide of GUIDES){
  const own=GUIDE_PAGES[guide.sourceId],page=guidePage(guide);
  assert.equal(own.title.join(' '),guide.title,guide.sourceId+': sửa tên bài thì sửa cả cách chia dòng');
  assert.equal(own.keys.length,guide.steps.length,guide.sourceId+': mỗi bước một từ khoá');assert.equal(new Set(own.keys).size,own.keys.length,guide.sourceId);
  for(const key of own.keys)assert.ok([...key].length<=17,key);
  assert.ok([...own.name].length<=22,own.name);assert.ok(existsSync(new URL(`../public/explore-finds/${own.art}.webp`,import.meta.url)),own.art);
  // Ở máy rộng 390px cột tên bài còn 235px; dòng dài nhất vẫn phải từ 20px trở lên.
  assert.ok(own.title.length>=2&&own.title.length<=4&&235/Math.max(...own.title.map(titleWidth))>=20,guide.sourceId+': dòng tên bài quá dài');
  assert.deepEqual([page.lines,page.recall?.keys],[own.title,own.keys]);
 }
 const guide=GUIDES[0];
 assert.equal(guidePage({...guide,title:'Tên khác'}).lines,null);assert.equal(guidePage({...guide,steps:guide.steps.slice(1)}).recall,null);assert.equal(guidePage({...guide,cmsDocument:{}}).recall,null);
 assert.deepEqual(guidePage({...guide,sourceId:'CMS'}),{lines:null,art:null,recall:null,example:undefined},'bài người quản trị tự thêm');
});

test('ví dụ mẫu được bày theo đúng cấu trúc, chữ giữ nguyên',()=>{
 const types=text=>exampleBlocks(text).map(block=>block.type);
 assert.deepEqual(exampleBlocks('Phút 0–2: gom rác\nPhút 2–5: lau bàn'),[{type:'pairs',rows:[['Phút 0–2','gom rác'],['Phút 2–5','lau bàn']]}]);
 assert.deepEqual(types('Cần có:\n• Băng cá nhân\n• Nước muối\n\n1. Rửa tay\n2. Lau khô'),['head','points','steps']);
 assert.deepEqual(exampleBlocks('Nhạc — 15/1 — giữ'),[{type:'table',rows:[['Nhạc','15/1','giữ']]}]);
 assert.deepEqual(exampleBlocks('Chào anh,\nem báo trễ.','message'),[{type:'message',rows:[['Chào anh,\nem báo trễ.']]}],'lời nhắn giữ nguyên chỗ xuống dòng');
 const seen=new Set(GUIDES.flatMap(guide=>exampleBlocks(guide.example.text,GUIDE_PAGES[guide.sourceId].example).map(block=>block.type)));
 for(const type of ['message','steps','points','tags','table','code','pairs'])assert.ok(seen.has(type),type);
});

test('nhánh sơ đồ: nét kín từ gốc ra đúng chỗ gạch dưới của từng từ khoá, khớp số đo trong CSS',()=>{
 const css=read('app/guide-page.css');
 assert.match(css,new RegExp(`\\.gd-map li \\{ height: ${BRANCH.row}px; \\}`));
 const line=css.match(/\.gd-map button \{[^}]*padding: 0 0 (\d+)px 4px/),mark=css.match(/\.gd-map button > span::after \{[^}]*bottom: -(\d+)px; left: 0; height: (\d+)px/),under=css.match(/\.gd-map button > span \{[^}]*padding: 0 12px (\d+)px 2px/);
 assert.equal(BRANCH.row-Number(line[1])+Number(mark[1])-Number(mark[2])/2,BRANCH.line,'giữa nét gạch dưới');assert.equal(Number(under[1]),Number(mark[1]));
 for(const count of [4,5,6]){
  const paths=branchPaths(count);assert.equal(paths.length,count);
  paths.forEach((path,index)=>{
   assert.match(path,/^M0 [\d.]+(?:Q[\d. -]+)+L[\d. -]+(?:Q[\d. -]+)+Z$/);assert.doesNotMatch(path,/NaN|undefined/);
   const end=index*BRANCH.row+BRANCH.line,points=[...path.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(([,x,y])=>[Number(x),Number(y)]).filter(([x])=>x===BRANCH.width).map(([,y])=>y);
   assert.deepEqual(points,[end-2,end+2],'đầu nhánh dày 4px, nối liền nét gạch dưới');
  });
 }
});

test('trang đọc giữ thứ tự: tóm lại, việc cần làm, ví dụ, cờ xanh, cờ đỏ, cách nhẹ hơn, nhớ lại, công cụ, phần thêm',()=>{
 const page=read('components/guide-page.tsx'),lib=read('components/guide-library.tsx'),ws=read('components/explore-workspace.tsx');let at=0;
 for(const part of ['<header className="gd-head">','<WorkspaceAlert/>','className="gd-tldr"','className="gd-todo"','<GuideExample','gd-flag gd-flag-green','gd-flag gd-flag-red','className="gd-light"','<GuideRecall','{children}','className="gd-more"','<WorkspaceFooter group="guides"/>']){const found=page.indexOf(part,at);assert.ok(found>=at,part);at=found;}
 assert.match(page,/<GuideShareButton guide=\{guide\}\/><CollectionSaveButton compact source=\{\{kind:"guide"/);
 assert.match(page,/Chạm vào từng việc để tích khi xong\. Dấu tích giúp bạn tiếp tục, không tự tạo việc hoặc tính thành tích\./);
 assert.match(page,/target="_blank" rel="noopener noreferrer"/);
 assert.match(lib,/<GuidePage key=\{guide\.id\} rootRef=\{rootRef\}/,'sang bài khác thì phần nhớ lại che lại từ đầu');
 assert.match(lib,/if\(selected\)box\.scrollTop=0;else if\(listScroll\.current!=null\)\{box\.scrollTop=listScroll\.current;/);
 assert.match(ws,/\(screen==='guides'&&!!selected\)/,'ẩn thanh chuyển trang khi đọc bài Cẩm nang');
});

test('kiểu dáng trang đọc: nạp ở cả hai bản, đủ rõ trên nền sáng và tối, chữ từ 12px, tôn trọng giảm chuyển động',()=>{
 const css=read('app/guide-page.css');
 for(const [file,prefix] of [['app/layout.tsx','./'],['web-pages/app-styles.ts','../app/']]){const src=read(file),at=name=>src.indexOf(`"${prefix}${name}"`)<0?src.indexOf(`'${prefix}${name}'`):src.indexOf(`"${prefix}${name}"`);assert.ok(at('guide-notebook.css')>0&&at('guide-page.css')>at('guide-notebook.css')&&at('motion.css')>at('guide-page.css'),file);}
 assert.doesNotMatch(read('app/guide-notebook.css'),/\.gd-/,'kiểu dáng trang đọc chỉ nằm ở một tệp');
 for(const [,size] of css.matchAll(/font-size: ([\d.]+)px/g))assert.ok(Number(size)>=12,size);
 assert.doesNotMatch(css,/translateY/);assert.match(css,/@media \(prefers-reduced-motion: reduce\)/);assert.match(css,/html\[data-reduce-motion="true"\] \.gd-page/);
 assert.match(css,/\.gd-actions \.gd-save\.is-saved \{ background: var\(--gn-strong\); color: var\(--gn-ink\) !important; \}/,'nút đã lưu theo màu chủ đề, không theo màu xanh chung');
 // Màu vàng của lá cờ chỉ ở phần tóm lại và Cách nhẹ hơn; việc cần làm và mọi dấu tích theo màu chủ đề.
 for(const part of [/\.gd-todo-item > b \{ color: var\(--gd-num\);/,/\.gd-count i \[data-on\] \{ background: var\(--gd-bar\); \}/,/\[aria-pressed="true"\] \.gd-todo-mark \{ background: var\(--gd-step\);/,/input\[type="checkbox"\]:checked \{ background: var\(--gd-step\);/,/input\[type="checkbox"\]:disabled \{ background: var\(--gd-field\); box-shadow: inset 0 0 0 2px var\(--gd-line\); \}/,/\.life-checkline:has\(input:disabled\) \{ color: var\(--gd-muted\); \}/])assert.match(css,part);
 assert.deepEqual([...css.matchAll(/^([^{}\n]+) \{[^}]*var\(--gd-flag\)/gm)].map(([,selector])=>selector.trim()),['.gd-pole::before','.gd-tldr h3 svg','.gd-light i']);
 assert.match(css,/\.gd-example-text \{[^}]*user-select: text; -webkit-user-select: text;/,'khung app chặn chọn chữ, riêng ví dụ mẫu thì giữ ngón tay là chọn được');
 const dark='\\.iphone-shell\\[data-theme="dark"\\] ',rule=(selector,theme)=>[...css.matchAll(new RegExp('^'+(theme?dark:'')+selector+' \\{([^}]*)\\}','gm'))].map(([,body])=>body).join(';');
 const value=(selector,name,theme)=>(theme&&rule(selector,true).match(new RegExp('(?:^|[;\\s])'+name+': (#[0-9a-f]{6})'))||rule(selector).match(new RegExp('(?:^|[;\\s])'+name+': (#[0-9a-f]{6})')))[1];
 const light=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0),contrast=(a,b)=>{const [x,y]=[light(a),light(b)].sort((m,n)=>n-m);return (x+.05)/(y+.05);};
 for(const theme of [false,true]){
  const page=name=>value('\\.gd-page',name,theme),name=theme?'tối':'sáng';
  for(const ink of ['--gd-ink','--gd-text','--gd-muted'])for(const paper of ['--gd-paper','--gd-field'])assert.ok(contrast(page(ink),page(paper))>=4.5,`${ink} trên ${paper}, nền ${name}`);
  assert.ok(contrast('#ffffff',page('--gd-night'))>=7,'chữ trắng trong khung Tóm lại là');assert.ok(contrast('#24124d',page('--gd-flag'))>=7,'chữ trên lá cờ vàng');
  for(const card of ['\\.gd-flag-green','\\.gd-flag-red','\\.gd-light'])assert.ok(contrast(value(card,'color',theme),value(card,'background',theme))>=4.5,card+' '+name);
  const recall=key=>value('\\.gd-recall',key,theme);for(const paper of ['--rc-face','--rc-line'])assert.ok(contrast(page('--gd-ink'),recall(paper))>=4.5,paper+' '+name);
  assert.ok(contrast(recall('--rc-deep'),recall('--rc-face'))>=4.5,'số của nhánh '+name);assert.ok(contrast(recall('--rc-lit'),recall('--rc-face'))>=3,'nhánh đã mở '+name);
 }
});

test('việc cần làm theo màu chủ đề: đủ chín bộ màu, số và dấu tích đủ rõ trên nền sáng và tối',()=>{
 const css=read('app/guide-page.css'),notes=read('app/guide-notebook.css'),tones=['home','money','meal','talk','work','learn','care','safe','docs'];
 const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),light=c=>c.map(v=>v/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
 const contrast=(a,b)=>{const [x,y]=[light(a),light(b)].sort((m,n)=>n-m);return (x+.05)/(y+.05);};
 const vars=body=>Object.fromEntries([...body.matchAll(/(--[a-z-]+): ([^;]+);/g)].map(([,name,value])=>[name,value])),rule=(text,selector)=>vars([...text.matchAll(new RegExp('^'+selector+' \\{([^}]*)\\}','gm'))].map(([,body])=>body).join(' '));
 const dark='\\.iphone-shell\\[data-theme="dark"\\] ',seen=new Set();
 for(const theme of ['sáng','tối'])for(const tone of tones){
  const own=theme==='sáng'?{...rule(css,'\\.gd-page'),...rule(notes,'\\.gn-tone-'+tone),...rule(css,'\\.gd-page\\.gn-tone-'+tone)}:{...rule(css,'\\.gd-page'),...rule(notes,dark+'\\.gn-tone-'+tone),...rule(css,dark+'\\.gd-page')};
  const color=value=>{const link=/^var\((--[a-z-]+)\)$/.exec(value),mix=/^color-mix\(in srgb, (.+) (\d+)%, (#[0-9a-f]{6})\)$/.exec(value);if(link)return color(own[link[1]]);if(mix){const [a,b]=[color(mix[1]),rgb(mix[3])];return a.map((v,i)=>v*mix[2]/100+b[i]*(1-mix[2]/100));}assert.match(value,/^#[0-9a-f]{6}$/,`${tone} ${theme}: ${value}`);return rgb(value);},pair=(a,b)=>contrast(color(own[a]),color(own[b]));
  for(const [ink,paper,least] of [['--gd-num','--gd-paper',3],['--gd-step-ink','--gd-step',3],['--gd-step-ink','--gd-full',4.5],['--gd-done-num','--gd-done',3],['--gd-done-ink','--gd-done',4.5],['--gd-muted','--gd-done',4.5]])assert.ok(pair(ink,paper)>=least,`${tone}, nền ${theme}: ${ink} trên ${paper} chỉ ${pair(ink,paper).toFixed(2)}`);
  for(const name of ['--gd-ring','--gd-step-off','--gd-bar'])color(own[name]);
  if(theme==='sáng')seen.add(own['--gd-num']);
 }
 assert.equal(seen.size,tones.length,'mỗi chủ đề một màu số riêng');
});
