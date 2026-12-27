import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import {LIBRARY,LIBRARY_TOPICS} from '../content/library-articles.ts';
import {LIBRARY_BOOKS,LIBRARY_MONTHS} from '../content/library-books.ts';
import {SHELF,allBooks,fitSize,shelfPicks,tie,timelyBooks,topicBooks} from '../lib/library-books.ts';
import {findLibrary} from '../lib/explore-search.ts';
import {articlePoints} from '../lib/library.ts';

const at=path=>new URL('../'+path,import.meta.url),read=path=>readFileSync(at(path),'utf8');
const css=read('app/library-books.css'),reader=read('app/library-reader.css'),rules=css.replace(/\/\*[\s\S]*?\*\//g,'');
const state=(readOn=null,saved=false)=>({saved,readOn});
const light=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
const ratio=(a,b)=>{const [x,y]=[light(a),light(b)].sort((m,n)=>n-m);return (x+.05)/(y+.05);};

test('mỗi bài của Thư viện là một cuốn: tên ngắn riêng, nhân vật riêng có thật, dòng phụ nói rõ trong đó có gì',()=>{
 const books=[...allBooks().values()];
 assert.equal(books.length,LIBRARY.length);assert.deepEqual(Object.keys(LIBRARY_BOOKS).sort(),LIBRARY.map(a=>a.id).sort());
 assert.equal(new Set(books.map(b=>b.short)).size,books.length,'tên trên gáy không trùng nhau');assert.equal(new Set(books.map(b=>b.art)).size,books.length,'mỗi cuốn một nhân vật');
 for(const b of books){
  assert.ok(existsSync(at('public'+b.art)),b.art);assert.ok(b.short.length>=5&&b.short.length<=24,`${b.id}: “${b.short}” phải vừa gáy và bìa`);
  assert.ok(b.sub.length>=10&&b.sub.length<=60,b.id+': '+b.sub);assert.doesNotMatch(b.short+b.head+b.sub,/ - |—/);
  // Tên trên bìa xuống dòng ở chỗ đã chọn sẵn và chừa lề, nên trình duyệt nào cũng ra cùng một hình.
  assert.equal(b.cover.join(' '),b.short);assert.ok(b.cover.length<=3&&b.cover.every(line=>line.length<=12)&&b.type>=11&&b.type<=16.6,b.id+' '+b.type);
  assert.equal(b.lines.join(' '),b.short);assert.ok(b.lines.length<=2&&b.width>=44&&b.width<=60&&b.height>=142&&b.height<=176,b.id);
 }
 assert.deepEqual(LIBRARY_TOPICS.flatMap(topic=>topicBooks(topic).map(b=>b.id)).sort(),LIBRARY.map(a=>a.id).sort());
 // Hai cuốn đứng cạnh nhau không cùng màu, và ngăn nào cũng đủ năm kiểu bìa.
 for(const topic of LIBRARY_TOPICS){const looks=topicBooks(topic).map(b=>b.look);looks.slice(1).forEach((look,i)=>assert.notEqual(look,looks[i],topic));assert.equal(new Set(looks).size,5,topic);assert.ok(existsSync(at(`public/explore-finds/${SHELF[topic].end}.webp`)));}
 for(const [id,months] of Object.entries(LIBRARY_MONTHS)){assert.ok(allBooks().has(id),id);assert.ok(months.length&&months.every(m=>m>=1&&m<=12),id);}
});

test('chữ trên gáy, bìa và nút đọc rõ ở cả sáu màu, sáng lẫn tối; gáy và bìa của một cuốn cùng màu',()=>{
 const tones=LIBRARY_TOPICS.map(topic=>SHELF[topic].tone),looks=Object.fromEntries([...rules.matchAll(/\.lb-look-([a-e]) \{ --bg: ([^;]+); --fg: ([^;]+); \}/g)].map(([,look,bg,fg])=>[look,[bg,fg]]));
 assert.deepEqual(Object.keys(looks),['a','b','c','d','e']);
 for(const tone of tones){
  const day=Object.fromEntries([...rules.match(new RegExp(`^\\.lb-${tone} \\{([^}]*)\\}`,'m'))[1].matchAll(/--([a-z-]+): (#[0-9a-f]{6})/g)].map(m=>m.slice(1))),night={...day,...Object.fromEntries([...rules.match(new RegExp(`\\[data-theme="dark"\\] \\.lb-${tone} \\{([^}]*)\\}`))[1].matchAll(/--([a-z-]+): (#[0-9a-f]{6})/g)].map(m=>m.slice(1)))};
  for(const [theme,color,sheet] of [['sáng',day,'#fffefc'],['tối',night,'#20153d']]){
   const of=value=>value.startsWith('#')?value:color[value.match(/--([a-z-]+)/)[1]];
   for(const [look,[bg,fg]] of Object.entries(looks))assert.ok(ratio(of(bg),of(fg))>=4.5,`${tone} ${theme}, kiểu ${look}: ${ratio(of(bg),of(fg)).toFixed(2)}`);
   assert.ok(ratio(color['pale-ink'],color.pale)>=4.5&&ratio(color['on-tone'],color.tone)>=4.5,`${tone} ${theme}: nút đọc và nút lưu`);
   // Nhãn số phút trong nút đọc: nền là màu nút pha thêm trắng, riêng nút xanh dương pha thêm đen.
   const [,tint,alpha]=rules.match(tone==='home'?/\.lb-home \.lb-read small \{ background: (#[0-9a-f]{6})([0-9a-f]{2}); \}/:/\.lb-read small \{[^}]*background: (#[0-9a-f]{6})([0-9a-f]{2});/),share=parseInt(alpha,16)/255,mix='#'+[1,3,5].map(i=>Math.round(parseInt(tint.slice(i,i+2),16)*share+parseInt(color.tone.slice(i,i+2),16)*(1-share)).toString(16).padStart(2,'0')).join('');
   assert.ok(ratio(color['on-tone'],mix)>=4.5,`${tone} ${theme}: số phút trong nút đọc ${ratio(color['on-tone'],mix).toFixed(2)}`);assert.ok(ratio(color.deep,theme==='sáng'?'#eaf1ff':'#10142e')>=3,`${tone} ${theme}: chấm chỉ chỗ`);assert.ok(ratio(color.deep,sheet)>=4.5,`${tone} ${theme}: chữ màu trên trang giấy`);
  }
 }
 const src=read('components/library-shelf.tsx')+read('components/library-stand.tsx');assert.match(src,/lb-spine lb-look-\$\{b\.look\}/);assert.match(src,/lb-cover lb-\$\{book\.tone\} lb-look-\$\{book\.look\}/);
});

test('“Nên đọc lúc này”: năm cuốn không trùng, đúng dịp đứng trước, rồi cuốn đã lưu; bài đã đọc nhường chỗ',()=>{
 const none=new Map();
 for(let day=0;day<366;day+=3){const today=new Date(Date.UTC(2027,0,1+day)).toISOString().slice(0,10),picks=shelfPicks(none,today);assert.equal(picks.length,5,today);assert.equal(new Set(picks.map(p=>p.book.id)).size,5,today);assert.ok(picks.every(p=>p.why),today);}
 const ids=(today,states=none)=>shelfPicks(states,today).map(p=>p.book.id),why=(today,id)=>timelyBooks(today).find(p=>p.book.id===id)?.why;
 assert.deepEqual(shelfPicks(none,'2026-12-27')[0],{book:allBooks().get('cuoi-nam-tong-ket-don-dep'),why:'Dịp cuối năm'});
 // Tết: bày từ sáu tuần trước cho tới mùng 1 (6/2/2027), qua mùng 1 thì thôi khuyên dọn nhà đón Tết.
 assert.equal(why('2026-12-27','tet-don-nha-7-ngay'),'Sắp tới Tết');assert.equal(why('2027-01-20','tet-don-nha-7-ngay'),'Sắp tới Tết');assert.equal(why('2027-02-06','tet-don-nha-7-ngay'),undefined);assert.equal(why('2027-02-10','tet-don-nha-7-ngay'),undefined);assert.equal(why('2027-07-01','mua-mua-chong-am-moc'),'Mùa mưa');
 const [first,second]=ids('2026-12-27'),read1=new Map([[first,state('2026-12-26')],['the-khan-cap',state(null,true)]]);
 assert.ok(!ids('2026-12-27',read1).includes(first));assert.equal(ids('2026-12-27',read1)[0],second);assert.equal(shelfPicks(read1,'2026-12-27').find(p=>p.book.id==='the-khan-cap').why,'Bạn đã lưu');
 const done=new Map(LIBRARY.map(a=>[a.id,state('2026-12-01')])),again=shelfPicks(done,'2026-12-27');assert.equal(again.length,5);assert.ok(again.every(p=>p.why==='Đọc lại cũng hay'),'đọc hết kệ thì quầy vẫn có sách');
});

test('ô tìm của Thư viện: có dấu hay không dấu, theo tên trên gáy, tên bài và nội dung',()=>{
 assert.equal(findLibrary('tiền điện')[0],'tien-dien-phong-tro');assert.equal(findLibrary('tien dien')[0],'tien-dien-phong-tro');assert.equal(findLibrary('phong bì chi tiêu')[0],'ngan-sach-theo-danh-muc','tên trên gáy');assert.deepEqual(findLibrary('zzzz'),[]);
 for(const b of allBooks().values()){assert.ok(findLibrary(b.short).slice(0,3).includes(b.id),`gõ “${b.short}” phải thấy đúng cuốn đó`);assert.ok(findLibrary(b.article.title).slice(0,3).includes(b.id),b.article.title);}
});

test('hai chữ cuối ngắn đi cùng nhau, cỡ chữ lùi dần theo độ dài',()=>{
 assert.equal(tie('Uống đủ nước'),'Uống đủ\u00a0nước');assert.equal(tie('Pin cơ thể'),'Pin cơ\u00a0thể');assert.equal(tie('Hai chữ'),'Hai chữ');
 assert.equal(fitSize('ngắn',[[6,30],[20,20]]),30);assert.equal(fitSize('dài hơn sáu chữ',[[6,30],[20,20]]),20);assert.equal(fitSize('x'.repeat(50),[[6,30],[20,20]]),20,'dài quá mọi bậc thì lấy cỡ nhỏ nhất');
});

test('kiểu dáng: ô tìm chỉ dùng trắng, xám, đen; vùng chạm đủ lớn; mặt sách không lồng khối 3D; tắt chuyển động thì đứng yên',()=>{
 const rule=selector=>{const found=[...rules.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find(([,name])=>name.trim()===selector);assert.ok(found,selector);return found[2];};
 const grey=hex=>{const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));return Math.max(r,g,b)-Math.min(r,g,b)<=30;};
 for(const name of ['--lb-field-ink','--lb-field-hint'])for(const [,hex] of rules.matchAll(new RegExp(`${name}: (#[0-9a-f]{6})`,'g')))assert.ok(grey(hex),name+' '+hex);
 assert.match(rule('.lb-search'),/height: 52px;/,'cao bằng ô tìm của Cẩm nang');assert.match(rule('.lb .lb-search input:is(:focus, :focus-visible)'),/outline: none; box-shadow: none;/);assert.match(rule('.lb-search input'),/font-size: 16px/,'nhỏ hơn 16px thì iPhone tự phóng to trang');
 for(const selector of ['.lb .lb-filters button, .lb .lb-face','.lb .lb-read','.lb .lb-none button'])assert.match(rule(selector),/min-height: 44px/,selector);assert.match(rule('.lb .lb-keep'),/width: 44px; height: 44px/);assert.match(reader,/\.lr-toc button \{[^}]*min-height: 44px/);
 assert.doesNotMatch(rules+reader,/preserve-3d|backface-visibility|text-wrap/);assert.doesNotMatch(rules+reader,/font: [^;]*\d+px[^;]* inherit;/);
 for(const file of [css,reader]){assert.match(file,/@media \(prefers-reduced-motion: reduce\)/);assert.match(file,/html\[data-reduce-motion="true"\]/);}
 assert.match(reader,/\.explore-workspace-switch\[hidden\] \{ display: none; \}/);
 // Thẻ khi “Xem bìa” (không có bìa nhỏ) căn giữa; thẻ của cuốn vừa rút không căn giữa.
 assert.match(rule('.lb-card > div:only-child'),/^ text-align: center; $/);assert.match(rule('.lb-card > div:only-child > .lb-do'),/^ justify-content: center; $/);for(const selector of ['.lb-card','.lb-card > div','.lb-card .lb-do','.lb-do'])assert.doesNotMatch(rule(selector),/text-align|justify-content/,selector);
 assert.match(read('components/library-shelf.tsx'),/\{!faced && <button type="button" className="lb-card-cover"/);
 // Khung ngăn mà đặt overflow thì đè mất kiểu vuốt ngang của hàng gáy bên trong nó.
 assert.match(rule('.lb-row'),/overflow: auto hidden/);assert.match(rule('.lb-turn'),/overflow: auto hidden/);assert.doesNotMatch(rule('.lb-case > div'),/overflow/);
 // Nền trang là đúng hai màu của mẫu 1C. Thanh đầu trang giữ nền kính chung của app: màu trang chỉ bắt đầu từ dưới thanh đó.
 assert.match(rules,/^\.app-explore \{ --lb-page: #eaf1ff; \} \.iphone-shell\[data-theme="dark"\] \.app-explore \{ --lb-page: #10142e; \}$/m);
 assert.match(rules,/background: linear-gradient\(var\(--lb-page\) 0 0\) 0 var\(--eb-bar\)\/100% 100% no-repeat, var\(--app-canvas\)/);
});

test('lòng kệ cùng tông với nền trang mà vẫn ra cái kệ, ở cả nền sáng và nền tối; mặt kệ của sáu ngăn và của quầy là một',()=>{
 const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),light=hex=>rgb(hex).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
 const hue=hex=>{const [r,g,b]=rgb(hex),top=Math.max(r,g,b),span=top-Math.min(r,g,b);return 60*(top===r?((g-b)/span+6)%6:top===g?(b-r)/span+2:(r-g)/span+4);},apart=(a,b)=>{const [x,y]=[light(a),light(b)].sort((m,n)=>n-m);return (x+.05)/(y+.05);};
 const all=name=>[...rules.matchAll(new RegExp(`${name}: (#[0-9a-f]{6});`,'g'))].map(([,hex])=>hex),page=['#eaf1ff','#10142e'],inside=all('--lb-case'),top=all('--lb-case-deep');
 for(const name of ['--lb-case','--lb-case-deep','--lb-board','--lb-board-edge'])assert.equal(all(name).length,2,name+': một màu cho nền sáng, một màu cho nền tối');
 page.forEach((hex,i)=>{for(const tone of [inside[i],top[i]])assert.ok(Math.abs(hue(tone)-hue(hex))<=12,`${tone} lệch tông với nền ${hex}`);assert.ok(Math.max(apart(inside[i],hex),apart(top[i],hex))>=1.3,`lòng kệ ${inside[i]}, ${top[i]} tan vào nền ${hex}`);});
 // Lòng kệ nhạt gần bằng nền trang, nên cái kệ phải có đủ bóng trong khung, bóng dưới ván và bóng sách.
 const rule=start=>rules.slice(rules.indexOf('\n'+start+' {')).split('}')[0];
 assert.match(rule('.lb-case > div'),/linear-gradient\(var\(--lb-case-deep\), var\(--lb-case\) \d+%\)[^}]*inset 0 \d+px \d+px -\d+px var\(--lb-nook\)/);
 assert.match(rule('.lb-case .lb-board'),/box-shadow: 0 10px 14px -5px var\(--lb-cast\)/,'ván cao 13px: co bóng từ 7px trở lên thì mất bóng');for(const book of ['.lb .lb-spine','.lb-case .lb-front .lb-cover'])assert.match(rule(book),/0 0 5px var\(--lb-cast\)/,book);
});

test('hai tệp kiểu dáng được nạp ở cả app và bản web, trước motion.css; không trang nào khác dùng chung tên lớp',()=>{
 for(const [file,prefix] of [['app/layout.tsx','./'],['web-pages/app-styles.ts','../app/']]){const src=read(file);assert.ok(src.includes(`import "${prefix}library-books.css";\nimport "${prefix}library-reader.css";`),file);assert.ok(src.indexOf('library-reader.css')<src.indexOf('motion.css'),file);}
 for(const file of readdirSync(at('app')).filter(name=>name.endsWith('.css')&&!name.startsWith('library-')))assert.doesNotMatch(read('app/'+file).replace(/\/\*[\s\S]*?\*\//g,''),/\.l[br]\b/,file);
 const used=['library-shelf','library-stand','library-reader'].map(name=>read(`components/${name}.tsx`)).join('\n'),all=rules+reader;
 for(const [,name] of used.matchAll(/["'` ]((?:lb|lr)-[a-z-]*[a-z])["'` ]/g))if(!/^l[br]-(now|found|toc|act|example)-title$/.test(name))assert.ok(all.includes('.'+name),'chưa có kiểu cho .'+name);
 for(const [,name] of all.matchAll(/\.(l[br]-[a-z-]*[a-z])\b/g))assert.ok(used.includes(name)||/^lb-(look-[a-e]|band-(one|fine|low)|money|health|home|cook|focus|skills)$/.test(name),'kiểu thừa: .'+name);
});

test('trang đọc: nút quay lại ở thanh tiêu đề, ẩn ba mục lúc đọc, đổi trạng thái thì xoá bản ghi của bài đã gộp',()=>{
 const shelf=read('components/library-shelf.tsx'),paper=read('components/library-reader.tsx'),page=read('app/page.tsx'),work=read('components/explore-workspace.tsx');
 assert.match(shelf,/useEffect\(\(\) => \{ onBackChange\?\.\(openId \? \(\) => closeRef\.current\(\) : null\); return \(\) => onBackChange\?\.\(null\); \}/);
 assert.match(page,/activeApp === 'explore' && libraryCanGoBack \? \(\) => libraryBack\.current\?\.\(\)/);assert.match(page,/activeApp==='explore' && libraryCanGoBack \? libraryBackLabel/);assert.match(page,/registerLibraryBack=useCallback\(\(back:\(\(\)=>void\)\|null,label='Trở về Thư viện'\)/);assert.match(page,/onLibraryBack=\{registerLibraryBack\}/);
 assert.match(work,/hidden=\{screen==='search'\|\|\(screen==='library'&&reading\)\|\|\(screen==='guides'&&!!selected\)\}/);
 assert.match(shelf,/learning\.apply\(\[change, \.\.\.aliasRecordDeletes\(learning\.items, id\)\]\)/);
 assert.match(paper,/target="_blank" rel="noopener noreferrer"/);assert.match(paper,/spec=\{\(\) => articleShare\(article\)\}/);assert.match(paper,/<h3 id="lr-act-title">Thử ngay hôm nay<\/h3>/);
 for(const article of LIBRARY)assert.deepEqual(articlePoints(article),article.sections.map(section=>section.heading));
});

test('mở thật trang Thư viện: rút từng cuốn, quay bìa sáu ngăn, tìm, lọc và đọc thử mọi bài',async()=>{
 const runtime=at('.sites-runtime/');await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('library-books-test-',runtime).pathname);
 try{
  const file=dir+'/smoke.mjs',firebase='export const browserAuth=async()=>null, observeIdentity=async()=>()=>{}, logoutIdentity=async()=>{}, authErrorMessage=e=>String(e);';
  await build({entryPoints:[at('tests/library-ui-smoke.tsx').pathname],outfile:file,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning',plugins:[{name:'stubs',setup(b){b.onResolve({filter:/firebase-client$/},args=>({path:args.path,namespace:'stubs'}));b.onLoad({filter:/.*/,namespace:'stubs'},()=>({contents:firebase,loader:'js'}));}}]});
  const result=await promisify(execFile)(process.execPath,[file],{maxBuffer:4e6});console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});
