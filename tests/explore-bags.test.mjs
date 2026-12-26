// Khám phá, bản “Túi mù”: món trong túi là nội dung có thật, túi nào cũng có hình và màu riêng ở nền sáng lẫn nền tối, và kiểu dáng của bản này không lấn sang bản “Năm cánh cửa”.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,statSync} from 'node:fs';
import postcss from 'postcss';
import {BAG_ITEMS,bagDay,bagPick,bagsAbout,bagsOf} from '../lib/explore-bags.ts';
import {EXPLORE_TOPICS} from '../lib/explore-topics.ts';
import {EXPLORE_EDITORIAL,EXPLORE_PODCASTS,EXPLORE_VIDEOS} from '../content/explore-catalog.ts';

const at=path=>new URL('../'+path,import.meta.url),read=path=>readFileSync(at(path),'utf8'),css=read('app/explore-bags.css'),rules=[];
postcss.parse(css).walkRules(rule=>{if(rule.parent.type!=='atrule'||!/keyframes/.test(rule.parent.name))rules.push(rule);});
const ROOMS=['read','watch','listen','play','story','saved'],TOPICS=EXPLORE_TOPICS.map(topic=>topic.tone);

test('món trong túi là đủ bài viết, video, podcast đang có, xếp xen kẽ',()=>{
 assert.deepEqual(BAG_ITEMS.map(item=>item.id).sort(),[...EXPLORE_EDITORIAL,...EXPLORE_VIDEOS,...EXPLORE_PODCASTS].map(item=>item.id).sort());
 assert.deepEqual([bagsOf('read').length,bagsOf('watch').length,bagsOf('listen').length],[EXPLORE_EDITORIAL.length,EXPLORE_VIDEOS.length,EXPLORE_PODCASTS.length]);
 for(const item of BAG_ITEMS){assert.ok(item.title&&item.meta&&item.alt,item.id);assert.ok(existsSync(at('public'+item.image)),item.image);assert.ok(bagsAbout(item.topic).includes(item),item.topic);}
});

test('mỗi ngày bắt đầu từ một món khác, xé hết các món rồi mới gặp lại',()=>{
 const total=BAG_ITEMS.length,day=bagDay(Date.parse('2026-12-26T08:00:00Z'));
 // Ngày đổi lúc nửa đêm giờ Việt Nam.
 assert.equal(bagDay(Date.parse('2026-12-26T16:59:59Z')),day);assert.equal(bagDay(Date.parse('2026-12-26T17:00:00Z')),day+1);
 for(let shift=0;shift<40;shift++){
  const round=Array.from({length:total},(_,turn)=>bagPick(day+shift,turn).id);assert.equal(new Set(round).size,total,'ngày '+shift);assert.equal(bagPick(day+shift,total).id,round[0]);
  assert.notEqual(round[0],bagPick(day+shift+1,0).id,'hai ngày liền nhau bắt đầu khác nhau');
 }
 // Danh mục dài ngắn thế nào cũng đi hết, kể cả chỉ còn một món.
 for(const length of [1,2,5,8,9]){const items=Array.from({length},(_,id)=>({id}));for(let shift=0;shift<12;shift++)assert.equal(new Set(items.map((_,turn)=>bagPick(day+shift,turn,items).id)).size,length);}
});

test('túi nào cũng có hình, nhẹ, và phông tiêu đề nằm sẵn trong app kèm giấy phép',()=>{
 let sum=0;for(const name of ['today',...ROOMS,...TOPICS]){const file=at(`public/explore-bags/${name}.webp`);assert.ok(existsSync(file),name);sum+=statSync(file).size;}
 assert.ok(sum<450_000,sum+' byte');
 const fonts=read('app/fonts.css');for(const file of ['dela-gothic-one-latin.woff2','dela-gothic-one-vietnamese.woff2']){assert.ok(fonts.includes('/fonts/'+file),file);assert.ok(existsSync(at('public/fonts/'+file)),file);}
 assert.match(read('public/fonts/dela-gothic-one-OFL.txt'),/SIL OPEN FONT LICENSE Version 1\.1/);assert.match(read('THIRD_PARTY_NOTICES.md'),/Dela Gothic One/);
});

const channels=hex=>[1,3,5].map(i=>Number.parseInt(hex.slice(i,i+2),16)/255);
const luminance=hex=>{const [r,g,b]=channels(hex).map(c=>c<=.03928?c/12.92:((c+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b;};
const contrast=(a,b)=>{const [hi,lo]=[luminance(a),luminance(b)].sort((x,y)=>y-x);return (hi+.05)/(lo+.05);};
/** Màu khai báo cho một chỗ, ở nền sáng hoặc tối. */
const colors=(selector,dark)=>Object.fromEntries(rules.filter(rule=>rule.selector.includes('[data-theme="dark"]')===dark&&rule.selector.replace(/^\.iphone-shell\[data-theme="dark"\] :is\((.*)\)$/s,'$1').split(/,(?![^(]*\))/).map(part=>part.trim()).includes(selector)).flatMap(rule=>rule.nodes.filter(node=>node.prop?.startsWith('--eb-')).map(node=>[node.prop,node.value])));

test('trang của từng túi đủ màu sáng và tối, chữ đọc rõ trên nền trang và trên đầu bảng',()=>{
 for(const dark of [false,true]){
  const base=colors('.eb',dark);assert.ok(contrast(base['--eb-on'],base['--eb-page'])>=7,'trang chính');
  for(const tone of [...ROOMS,...TOPICS]){
   const color=colors(`.eb[data-room="${tone}"]`,dark),where=tone+(dark?' (tối)':' (sáng)');for(const key of ['--eb-page','--eb-on','--eb-strong','--eb-strong-ink'])assert.match(color[key]||'',/^#[0-9a-f]{6}$/,where+key);
   assert.ok(contrast(color['--eb-on'],color['--eb-page'])>=7,'chữ trên nền trang '+where);assert.ok(contrast(color['--eb-strong-ink'],color['--eb-strong'])>=4.5,'chữ trên màu túi '+where);
   assert.deepEqual(colors(`.app-explore:has([data-view="feed"] .eb[data-room="${tone}"])`,dark),color,'nền màn hình cùng màu với trang '+where);
   if(ROOMS.includes(tone))assert.deepEqual(colors(`.eb-panel[data-tone="${tone}"]`,dark),color,'đầu bảng cùng màu với trang '+where);
  }
 }
 // Nút cam và chữ trên nút; chữ trên tờ giấy ở cả hai nền.
 assert.ok(contrast('#2a0800','#ff5a3c')>=4.5);for(const [ink,muted,...surfaces] of [['#24124d','#5f5280','#ffffff','#f5f2fc','#f1ecff'],['#f4efff','#b9aed6','#150e28','#221839','#2b2046','#32264f']]){for(const color of [ink,muted,...surfaces])assert.ok(css.includes(color),color);for(const surface of surfaces){assert.ok(contrast(ink,surface)>=7);assert.ok(contrast(muted,surface)>=4.5,muted+' trên '+surface);}}
});

test('kiểu dáng chỉ có tác dụng khi dùng bản Túi mù, nạp ngay sau kiểu dáng của Khám phá',()=>{
 for(const rule of rules)for(const part of rule.selectors){
  if(/\.eb(?![a-z])|\.eb-|\[data-design="tui-mu"\]/.test(part))continue;
  assert.ok(rule.nodes.every(node=>node.type==='comment'||node.prop.startsWith('--eb-')),'chỉ khai báo màu riêng: '+part);
 }
 for(const [file,line] of [['app/layout.tsx','import "./home-explore.css";\nimport "./explore-bags.css";'],['web-pages/app-styles.ts','import "../app/home-explore.css";\nimport "../app/explore-bags.css";'],['mobile/app-styles.ts',"import '../app/home-explore.css';\nimport '../app/explore-bags.css';"]])assert.ok(read(file).includes(line),file);
 const page=read('components/home-explore.tsx'),workspace=read('components/explore-workspace.tsx');
 assert.match(page,/useExploreDesign\(\)==='tui-mu'/);assert.match(page,/\{bags\?<>/);assert.match(page,/<ExploreDoors reads=/,'bản Năm cánh cửa còn nguyên');assert.match(workspace,/data-design=\{design\} data-view=\{view\}/);
});

test('nút đủ to để bấm, chữ không quá nhỏ, chuyển động tắt được, xé được bằng vuốt, chạm và phím',()=>{
 for(const [,size] of css.matchAll(/font-size:([\d.]+)rem/g))assert.ok(Number(size)*16>=12.5,'chữ '+size+'rem');
 for(const name of ['.eb-back','.eb-topics button','.eb-social button']){const rule=rules.find(item=>item.selector===name);assert.ok(Number(/min-height:(\d+)px/.exec(rule.toString())[1])>=44,name);}
 assert.match(css,/html\[data-reduce-motion="true"\] :is\(\.eb,\.eb \*,\.eb-panel \*\) \{ animation:none!important; transition:none!important; \}/);
 assert.match(read('app/home-explore.css'),/@media\(prefers-reduced-motion:reduce\)\{\.home-explore \*,\.ex-panel \*\{animation:none!important/,'trang và bảng mới vẫn là .home-explore và .ex-panel');
 const bags=read('components/explore-bags.tsx');assert.match(bags,/<button ref=\{bag\} type="button" className="eb-bag"[^\n]*aria-label="Xé túi Hôm nay để nhận một món" onPointerDown/);assert.match(bags,/event\.detail===0/);assert.match(bags,/role="status"/);assert.match(css,/button\.eb-bag \{[^}]*touch-action:pan-y/);
 // Không gợi trò chơi, may rủi hay phần thưởng: túi nào cũng ra một món để đọc, xem hoặc nghe.
 assert.doesNotMatch(bags+read('components/home-explore.tsx'),/[Tt]rò chơi|trúng thưởng|may mắn|vòng quay|phần thưởng|điểm thưởng/);
});
