// Khám phá, bản “Túi mù”: món trong túi là nội dung có thật, túi nào cũng có hình và màu riêng ở nền sáng lẫn nền tối, và kiểu dáng của bản này không lấn sang bản “Năm cánh cửa”.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,statSync} from 'node:fs';
import postcss from 'postcss';
import {BAG_ITEMS,BAG_LOOKS,bagDay,bagPick,bagsAbout,bagsOf,bagsOn,nextBagLook} from '../lib/explore-bags.ts';
import {EXPLORE_TOPICS} from '../lib/explore-topics.ts';
import {EXPLORE_EDITORIAL,EXPLORE_PODCASTS,EXPLORE_VIDEOS} from '../content/explore-catalog.ts';

const at=path=>new URL('../'+path,import.meta.url),read=path=>readFileSync(at(path),'utf8'),css=read('app/explore-bags.css'),rules=[];
postcss.parse(css).walkRules(rule=>{if(rule.parent.type!=='atrule'||!/keyframes/.test(rule.parent.name))rules.push(rule);});
const ROOMS=['read','watch','listen','play','story','saved','shelf'],BAGS=ROOMS.filter(room=>room!=='shelf'),TOPICS=EXPLORE_TOPICS.map(topic=>topic.tone);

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

test('ngoài mùa Tết thì túi Hôm nay không ra món Tết, trong mùa thì có đủ',()=>{
 const tet=bagsAbout('Tết').length;assert.ok(tet>=8);assert.equal(bagsOn('2027-01-10').length,BAG_ITEMS.length);assert.equal(bagsOn('2027-06-01').length,BAG_ITEMS.length-tet);assert.ok(bagsOn('2027-06-01').every(item=>item.topic!=='Tết'));
 const page=read('components/home-explore.tsx');assert.match(page,/bagPick\(today,bag\.turn,stock\)/);assert.match(page,/<BagShelf bags=\{shelf\} season=\{tetBag\}\/>/);assert.match(page,/kept=BAG_ITEMS\.filter/,'món Tết đã lưu thì hết mùa vẫn còn trong Đã lưu');
});

test('túi nào cũng có hình, nhẹ, và phông tiêu đề nằm sẵn trong app kèm giấy phép',()=>{
 const weigh=names=>names.reduce((sum,name)=>{const file=at(`public/explore-bags/${name}.webp`);assert.ok(existsSync(file),name);return sum+statSync(file).size;},0);
 assert.ok(weigh([BAG_LOOKS[0],'today-shadow',...BAGS])<200_000,'phần tải khi mở trang');for(const topic of TOPICS)assert.ok(weigh([topic])<27_000,topic);
 // Mỗi màu của túi Hôm nay chỉ tải khi sắp tới lượt; mọi ảnh cùng cỡ để đường xé và miệng túi khít nhau.
 for(const look of BAG_LOOKS){assert.ok(weigh([look])<45_000,look);const head=readFileSync(at(`public/explore-bags/${look}.webp`));assert.equal(head.toString('latin1',12,16),'VP8X',look);assert.deepEqual([head.readUIntLE(24,3)+1,head.readUIntLE(27,3)+1],[640,949],look);}
 const fonts=read('app/fonts.css');for(const file of ['dela-gothic-one-latin.woff2','dela-gothic-one-vietnamese.woff2']){assert.ok(fonts.includes('/fonts/'+file),file);assert.ok(existsSync(at('public/fonts/'+file)),file);}
 assert.match(read('public/fonts/dela-gothic-one-OFL.txt'),/SIL OPEN FONT LICENSE Version 1\.1/);assert.match(read('THIRD_PARTY_NOTICES.md'),/Dela Gothic One/);
});

test('xé túi khác thì túi Hôm nay đổi sang một màu ngẫu nhiên, khác ba túi vừa ra',()=>{
 assert.equal(BAG_LOOKS[0],'today');assert.equal(new Set(BAG_LOOKS).size,BAG_LOOKS.length);assert.ok(BAG_LOOKS.length>=8);
 for(const edge of [0,.5,.999999]){let looks=['today'];for(let turn=0;turn<30;turn++){const next=nextBagLook(looks,()=>edge);assert.ok(BAG_LOOKS.includes(next));assert.ok(!looks.slice(-3).includes(next),next);looks.push(next);}}
 // Màu nào cũng có dịp ra, và không ra theo một thứ tự cố định.
 const run=()=>{const looks=['today'];for(let turn=0;turn<400;turn++)looks.push(nextBagLook(looks));return looks;},first=run();assert.equal(new Set(first).size,BAG_LOOKS.length);assert.notDeepEqual(first,run());
 // Màu chữ in trên túi (đường xé dùng lại) và màu lòng túi khai báo đủ cho từng màu.
 for(const look of BAG_LOOKS){const rule=rules.find(item=>item.selector===(look==='today'?'.eb-bag':`.eb-bag[data-look="${look}"]`)&&item.nodes.some(node=>node.prop==='--bag-in'));assert.ok(rule,look);const value=name=>rule.nodes.find(node=>node.prop===name)?.value||'';for(const name of ['--bag-ink','--bag-in'])assert.match(value(name),/^#[0-9a-f]{6}$/,look+name);}
 const bags=read('components/explore-bags.tsx');assert.equal(bags.match(/bagArt\(look\)/g).length,4,'thân, mép, túi đã xé và ảnh tải trước cùng một màu');assert.doesNotMatch(bags,/bagArt\('today'\)/);
});

test('thanh đầu trang giữ nền chung của app: màu túi chỉ trải từ dưới thanh đó',()=>{
 for(const rule of rules)assert.doesNotMatch(rule.selector,/\.mini-app-header|\.mini-app-screen[^,]*::before|\.app-explore[^,]*::before/,rule.selector);
 const page=rules.find(rule=>/\.app-explore:has\(\[data-view="feed"\] \.eb\)$/.test(rule.selector)&&rule.nodes.some(node=>node.prop==='background'));
 assert.equal(page.nodes.find(node=>node.prop==='background').value,'linear-gradient(var(--eb-page) 0 0) 0 var(--eb-bar)/100% 100% no-repeat,var(--app-canvas)');
 // Đúng chiều cao thanh kính chung (app/globals.css), cả trên điện thoại có tai thỏ.
 const bars=rules.flatMap(rule=>rule.nodes.filter(node=>node.prop==='--eb-bar').map(node=>node.value)),globals=read('app/globals.css'),glass=globals.slice(globals.indexOf('.mini-app-screen::before {'));
 assert.deepEqual(bars,['114px','calc(110px + env(safe-area-inset-top))']);for(const bar of bars)assert.ok(glass.slice(0,1500).includes('height: '+bar),bar);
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
 assert.match(page,/useExploreDesign\(\)==='tui-mu'/);assert.match(page,/\{bags\?<>/);assert.match(page,/<ExploreDoors reads=/,'bản Năm cánh cửa còn nguyên');assert.match(workspace,/data-design=\{design\} data-view=\{screen==='search'\?'feed':screen\}/);assert.match(workspace,/useAppTool\('explore',tool=>\{if\(tool==='search'\)openSearch\(\);\}\)/,'nút tìm nằm ở thanh tiêu đề');assert.doesNotMatch(workspace,/ks-open/);assert.match(read('app/explore-shelf.css'),/\.app-explore:has\(\.explore-workspace\[data-design="canh-cua"\]\) \.app-header-search \{ display:none; \}/,'bản Năm cánh cửa không có ô tìm này');
});

test('nút đủ to để bấm, chữ không quá nhỏ, chuyển động tắt được, xé được bằng vuốt, chạm và phím',()=>{
 for(const [,size] of css.matchAll(/font-size:([\d.]+)rem/g))assert.ok(Number(size)*16>=12.5,'chữ '+size+'rem');
 for(const name of ['.explore-workspace[data-design="tui-mu"]>.explore-workspace-switch button','.eb-topics button','.eb-social button','.eb-season']){const rule=rules.find(item=>item.selector===name);assert.ok(Number(/min-height:(\d+)px/.exec(rule.toString())[1])>=44,name);}
 assert.match(css,/html\[data-reduce-motion="true"\] :is\(\.eb,\.eb \*,\.eb-panel \*\) \{ animation:none!important; transition:none!important; \}/);
 assert.match(read('app/home-explore.css'),/@media\(prefers-reduced-motion:reduce\)\{\.home-explore \*,\.ex-panel \*\{animation:none!important/,'trang và bảng mới vẫn là .home-explore và .ex-panel');
 const bags=read('components/explore-bags.tsx');assert.match(bags,/<button ref=\{bag\} type="button" className="eb-bag"[^\n]*aria-label="Xé túi Hôm nay để nhận một món" onPointerDown/);assert.match(bags,/event\.detail===0/);assert.match(bags,/role="status"/);assert.match(css,/button\.eb-bag \{[^}]*touch-action:pan-y/);
 // Không gợi trò chơi, may rủi hay phần thưởng: túi nào cũng ra một món để đọc, xem hoặc nghe.
 assert.doesNotMatch(bags+read('components/home-explore.tsx'),/[Tt]rò chơi|trúng thưởng|may mắn|vòng quay|phần thưởng|điểm thưởng/);
});

test('ba mục ghi đúng số món, nút quay lại của túi nằm ở thanh tiêu đề, đầu trang có nhãn và lời mô tả',()=>{
 const page=read('components/home-explore.tsx'),workspace=read('components/explore-workspace.tsx'),bags=read('components/explore-bags.tsx'),shelf=read('components/explore-shelf.tsx'),preview=read('components/explore-preview.tsx');
 // Số món lấy từ danh mục đang bày, không gõ tay; hết mùa Tết thì tự bớt.
 assert.match(workspace,/count:bagsOn\(today\)\.length,unit:'món'/);assert.match(workspace,/count:guides\?\.length\|\|0,unit:'hướng dẫn'/);assert.match(workspace,/count:LIBRARY\.length,unit:'bài'/);
 assert.match(workspace,/aria-label=\{count\?`\$\{name\}, \$\{count\} \$\{unit\}`:undefined\}/);assert.match(workspace,/<sup aria-hidden="true">\{count\}<\/sup>/);assert.match(workspace,/<Icon size=\{18\}\/>\{name\}/,'bản Năm cánh cửa giữ biểu tượng');
 // Quay lại: trang gửi cách về, khung ba mục đăng ký với thanh tiêu đề, dùng chung chỗ với bài Thư viện và Cẩm nang.
 assert.match(page,/onRoom\?\.\(backTo\?\{back:\(\)=>goBack\.current\(\),label:backTo\}:null\)/);assert.match(workspace,/if\(screen!=='feed'\|\|!room\)return;onLibraryBack\?\.\(room\.back,room\.label\);return\(\)=>onLibraryBack\?\.\(null\);/);
 assert.match(preview,/leading=\{back&&<button type="button" className="round-icon-button app-header-back"/);for(const [file,text] of [['túi',bags],['kệ',shelf]])assert.doesNotMatch(text,/Quay lại|onBack|eb-back/,file);assert.doesNotMatch(css,/eb-back/);
 // Lời mô tả ngắn để vừa một dòng trên máy thường, và không nhắc lại con số đã nằm ở nhãn.
 const notes=[...page.matchAll(/const BAG_NOTES[^=]*=\{([^}]*)\}/g)].flatMap(match=>[...match[1].matchAll(/(\w+):'([^']+)'/g)]).map(([,room,note])=>({room,note}));
 assert.deepEqual(notes.map(item=>item.room),['read','videos','podcasts','play','community']);for(const {room,note} of [...notes,...EXPLORE_TOPICS.map(topic=>({room:topic.name,note:topic.note}))]){assert.ok(note.length<=26,room+': '+note);assert.doesNotMatch(note,/\d|bài viết|podcast|[.!]$/,room);}
 // Chữ của ba mục đọc rõ trên nền trang chính, ở cả hai nền.
 for(const [ink,muted,paper] of [['#24124d','#5b4b82','#dccfff'],['#efe7ff','#c3b6e6','#26184a']]){assert.ok(css.includes(ink)&&css.includes(muted)&&css.includes(paper));assert.ok(contrast(ink,paper)>=7);assert.ok(contrast(muted,paper)>=4.5,muted);}
});
