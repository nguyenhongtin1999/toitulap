import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';

const read=(path)=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

test('Cẩm nang là cuốn sổ: tab chủ đề, tờ giấy dán băng dính, vẫn mở được từng hướng dẫn', () => {
  const lib=read('components/guide-library.tsx'),note=read('components/guide-note.tsx'),css=read('app/guide-notebook.css');
  assert.match(lib,/<div className="gn-tabs" role="group" aria-label="Lọc theo chủ đề">/);
  assert.match(lib,/<GuideNote key=\{g\.id\} guide=\{g\} index=\{i\} onOpen=\{\(\)=>openGuide\(g\.id\)\} onSave=\{\(\)=>toggleSaved\(g\)\}/);
  assert.match(note,/aria-pressed=\{saved\}/);
  assert.match(css,/\.gn-page \{[^}]*radial-gradient/);
  for(const [,size] of css.matchAll(/font-size: (\d+)px/g))assert.ok(Number(size)>=12,size);
  assert.match(css,/\.gn-save \{[^}]*width: 40px; height: 40px/);
  assert.match(css,/prefers-reduced-motion/);
  assert.ok(existsSync(new URL('../public/incident-art/key-v1.webp',import.meta.url)));
});

test('Thư viện là chồng thẻ chủ đề: thẻ trước mở bài, vé đúng mùa, bộ lọc vẫn tìm trên cả thư viện', () => {
  const shelf=read('components/library-shelf.tsx'),css=read('app/library-wallet.css');
  for(const slug of ['tai-chinh','suc-khoe','nha-cua','nau-an','nang-suat','ky-nang'])assert.ok(existsSync(new URL(`../public/library-art/${slug}.webp`,import.meta.url)),slug);
  assert.match(shelf,/const filtered = seasonOnly \|\| savedOnly \|\| unreadOnly \|\| !!query\.trim\(\);/);
  assert.match(shelf,/filterLibrary\(states, \{ topic: null,/);
  assert.match(shelf,/Xem cả \$\{frontArticles\.length\} bài/);
  assert.match(shelf,/aria-expanded=\{wholeTopic\}/);
  for(const [,size] of css.matchAll(/font-size: (\d+)px/g))assert.ok(Number(size)>=12,size);
  for(const tone of ['money','health','home','cook','focus','skills'])assert.match(css,new RegExp(`\\.lw-${tone} \\{ --lw-a: #[0-9a-f]{6}; --lw-b: #`),tone);
});

test('hai bảng màu mới được nạp ở cả app và bản web, trước motion.css', () => {
  for(const [file,prefix] of [['app/layout.tsx','./'],['web-pages/app-styles.ts','../app/']]){
    const src=read(file);
    assert.ok(src.includes(`import "${prefix}guide-notebook.css";`)&&src.includes(`import "${prefix}library-wallet.css";`),file);
    assert.ok(src.indexOf('library-wallet.css')<src.indexOf('motion.css'),file);
  }
});

test('Cẩm nang không còn mục Công cụ; ô tìm kiếm và nút Đã lưu vẫn ở đầu trang', () => {
  const lib=read('components/guide-library.tsx'),css=read('app/workspace-redesign.css');
  assert.doesNotMatch(lib,/Công cụ|explore-tools|explore-tool-grid|quickTools|setView/);
  assert.match(lib,/<div className="gn-searchrow"><label className="life-search explore-search">/);
  assert.match(lib,/aria-label=\{onlySaved\?'Xem tất cả hướng dẫn':'Xem hướng dẫn đã lưu'\} aria-pressed=\{onlySaved\}/);
  assert.match(lib,/onTool\('incident'\)/,'liên kết tới Trung tâm Sự Cố trong trang chi tiết vẫn giữ');
  assert.doesNotMatch(css,/\.explore-mode|\.explore-tool-grid/);
});

test('dải tab Cẩm nang chỉ cuộn ngang, chữ tab nằm gọn phần nhìn thấy, ô tìm kiếm không viền xanh', () => {
  for(const file of ['app/guide-notebook.css','app/library-wallet.css'])assert.doesNotMatch(read(file),/font: [^;]*\d+px[^;]* inherit;/,'font viết tắt có inherit bị trình duyệt bỏ qua: '+file);
  const nb=read('app/guide-notebook.css'),lw=read('app/library-wallet.css');
  const tabs=nb.match(/\.gn-tabs \{[^}]*\}/)[0];
  assert.match(tabs,/overflow-y: hidden/);
  assert.match(tabs,/touch-action: pan-x/);
  assert.match(tabs,/height: 54px/);
  assert.match(tabs,/margin: 6px -2px -12px/);
  assert.match(tabs,/mask-image: linear-gradient\(to right, transparent 4px, #000 16px, #000 calc\(100% - 30px\), transparent\)/,'hai mép dải tab mờ dần, tab bị cắt không lòi ra ở góc bo của trang');
  assert.doesNotMatch(nb,/translateY/,'tab không được đẩy lệch dọc, tránh dải tab cuộn dọc');
  const tab=nb.match(/\.gn-tab \{[^}]*\}/)[0];
  assert.match(tab,/display: flex; align-items: center;/);
  assert.match(tab,/height: 48px;/);
  assert.match(tab,/padding: 0 14px 12px;/,'chừa đúng 12px bị trang đè, chữ căn giữa phần còn lại');
  assert.match(tab,/font-size: 14px; font-weight: 600;/);
  assert.match(nb,/\.gn-tab\[aria-pressed="true"\] \{ height: 54px;/);
  assert.match(nb,/\.explore-workspace \.life-discovery \{ padding-top: 0; \}\n\.explore-workspace \.gn-searchrow \{ margin-top: 0; \}/,'ô tìm kiếm cách thanh chuyển trang 16px như Bảng tin và Thư viện');
  assert.match(nb,/\.gn-empty \{ padding: 12px 10px 4px;/);
  assert.match(nb,/\.gn-empty p \{ margin: 0; \}/);
  assert.match(nb,/\.gn-empty \.life-secondary \{ margin-top: 24px; \}/);
  for(const css of [nb,lw]){
    assert.match(css,/:focus-within \{ border-color: var\(--life-border\); \}/,'không viền xanh khi gõ');
    assert.doesNotMatch(css,/2f5fe3/);
    assert.match(css,/input:focus-visible \{ outline: none; box-shadow: none; \}/);
  }
});

test('Cẩm nang: ô tìm và nút lưu là hai khối cao bằng nhau, chỉ dùng màu trắng, xám và màu chữ của app; hình góc phải là hộp thẻ mục lục', () => {
  const lib=read('components/guide-library.tsx'),css=read('app/guide-notebook.css');
  assert.match(lib,/<button type="button" className="life-icon" aria-label=\{onlySaved\?/,'nút lọc đã lưu không mang lớp is-saved, vì lớp đó tô xanh');
  assert.match(lib,/className="gn-clear" aria-label="Xoá chữ đang tìm" onClick=\{\(\)=>\{setQuery\(''\);searchBox\.current\?\.focus\(\);\}\}/);
  assert.match(css,/\.gn-searchrow > :is\(\.life-search, \.life-icon\) \{ box-sizing: border-box; height: 52px;/);
  assert.match(css,/\.gn-clear \{[^}]*width: 40px; height: 44px;/);
  const row=css.replace(/\/\*[\s\S]*?\*\//g,'').split('}').filter(rule=>/\.gn-(searchrow|clear)/.test(rule));
  assert.ok(row.length>=10,'đọc được luật của hàng ô tìm');
  for(const rule of row)assert.doesNotMatch(rule,/#[0-9a-f]{3,8}\b|rgba?\(|hsl|oklch|--(?!life-(?:text|muted|surface|border)\b|workspace-shadow\b)[a-z]/i,'hàng ô tìm có màu lạ: '+rule.trim());
  assert.ok(existsSync(new URL('../public/guide-art/card-box-v1.webp',import.meta.url)));
  assert.match(lib,/<img className=\{'gn-sticker'\+\(lead\?'':' gn-sticker-small'\)\} src="\/guide-art\/card-box-v1\.webp" alt=""/);
  // Không có dòng dẫn thì thẻ bắt đầu ngay dưới tiêu đề (20 + 30 + 22px), băng dính nhô lên 9px: hình phải hết trước đó.
  const small=css.match(/\.gn-sticker-small \{ top: (\d+)px; width: (\d+)px; height: (\d+)px; \}/);
  assert.ok(small&&Number(small[1])+Number(small[3])<=63&&small[2]===small[3]);
});

test('Cẩm nang: dấu đã lưu trên mỗi tờ giấy lấy màu của chính tờ đó, đủ rõ trên nền sáng và tối, không dùng màu xanh chung của app', () => {
  const css=read('app/guide-notebook.css');
  assert.match(css,/\.gn-save\.is-saved \{ background: rgba\(255, 255, 255, \.6\); color: var\(--gn-saved\) !important; \}/,'lớp .is-saved chung tô xanh bằng !important nên chỗ này phải mạnh hơn');
  const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),light=c=>c.map(v=>v/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
  const contrast=(a,b)=>{const [x,y]=[light(a),light(b)].sort((m,n)=>n-m);return (x+.05)/(y+.05);};
  for(const [theme,start,white] of [['sáng','^',.6],['tối','^\\.iphone-shell\\[data-theme="dark"\\] ',.1]]){
    const seen=new Set();
    for(const tone of ['home','money','meal','talk','work','learn','care','safe','docs']){
      const rule=css.match(new RegExp(start+'\\.gn-tone-'+tone+' \\{([^}]*)\\}','m'))[1],soft=rgb(rule.match(/--gn-soft: (#[0-9a-f]{6})/)[1]),saved=rule.match(/--gn-saved: (#[0-9a-f]{6})/)[1];
      assert.ok(contrast(rgb(saved),soft.map(v=>v+(255-v)*white))>=3,`${tone} ${theme}: dấu đã lưu phải rõ trên vòng tròn`);
      seen.add(saved);
    }
    assert.equal(seen.size,9,theme+': mỗi màu giấy một màu dấu riêng');
  }
});

test('Thư viện: thẻ màu Hoàng hôn, chữ trắng nằm trên tông đậm đủ tương phản, hàng lọc sát ô tìm kiếm và thẻ', () => {
  const css=read('app/library-wallet.css');
  const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2];};
  const tones=[...css.matchAll(/\.lw-(health|home|cook|focus|skills|money) \{ --lw-a: (#[0-9a-f]{6}); --lw-b: (#[0-9a-f]{6}); \}/g)];
  assert.equal(tones.length,6,'đủ sáu chủ đề');
  assert.equal(new Set(tones.map(t=>t[2])).size,6,'mỗi thẻ một màu riêng');
  for(const [,name,a,b] of tones){
    assert.ok(1.05/(lum(a)+.05)>=4.5,`${name}: chữ trắng trên ${a} chưa đủ tương phản`);
    assert.ok(lum(b)>lum(a),`${name}: ${b} phải sáng hơn ${a}`);
  }
  assert.match(css,/\.lw-card \{[^}]*background: linear-gradient\(110deg, var\(--lw-a\) 45%, var\(--lw-b\)\)/,'nửa trái giữ tông đậm sau chữ, chuyển sáng dần sang phải');
  assert.match(css,/\.lw-more \{[^}]*background: rgba\(255, 255, 255, \.94\); color: var\(--lw-a\);/,'nút Xem cả nằm trên phần sáng nên dùng nền trắng chữ tông đậm');
  assert.doesNotMatch(css,/--lw-bg/,'bỏ biến màu phẳng cũ');
  assert.doesNotMatch(css.match(/\.lw-name small \{[^}]*\}/)[0],/opacity/,'chữ nhỏ không làm mờ để giữ tương phản');
  assert.match(css,/\.lw-filters \{[^}]*margin-top: -4px;/);
  assert.match(css,/\.lw-stack \{[^}]*margin: -2px 0 6px;/);
});

test('Thư viện chế độ tối: thẻ dùng tông trầm như Cẩm nang, chữ cùng tông sáng nhạt, không dùng dải màu chói của giao diện sáng', () => {
  const css=read('app/library-wallet.css'),nb=read('app/guide-notebook.css');
  const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2];};
  const ratio=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((m,n)=>n-m);return (x+.05)/(y+.05);};
  const dark=[...css.matchAll(/\.iphone-shell\[data-theme="dark"\] \.lw-(health|home|cook|focus|skills|money) \{ --lw-a: (#[0-9a-f]{6}); --lw-b: (#[0-9a-f]{6}); --lw-ink: (#[0-9a-f]{6}); \}/g)];
  assert.equal(dark.length,6,'đủ sáu chủ đề ở chế độ tối');
  for(const [,name,a,b,ink] of dark){
    assert.ok(lum(a)<.06&&lum(b)<.08,`${name}: nền tối phải trầm, không chói`);
    assert.ok(ratio(a,ink)>=7&&ratio(b,ink)>=7,`${name}: chữ ${ink} cần đọc rõ trên ${a} và ${b}`);
  }
  for(const [tone,gn] of [['home','home'],['money','money'],['health','talk'],['cook','work'],['focus','learn']]){
    const g=nb.match(new RegExp(`\\[data-theme="dark"\\] \\.gn-tone-${gn} \\{ --gn-soft: (#[0-9a-f]{6}); --gn-strong: (#[0-9a-f]{6}); --gn-ink: (#[0-9a-f]{6});`));
    const d=dark.find(x=>x[1]===tone);
    assert.deepEqual([d[2],d[3],d[4]],[g[1],g[2],g[3]],`${tone} dùng đúng màu tối của Cẩm nang (${gn})`);
  }
  assert.match(css,/\[data-theme="dark"\] \.lw-card \{ color: var\(--lw-ink\);/);
  assert.match(css,/\[data-theme="dark"\] \.lw-more \{ background: rgba\(255, 255, 255, \.1\); color: var\(--lw-ink\); \}/);
});

test('Thư viện: chạm thẻ khác thì cuộn tới đúng thẻ vừa mở, dưới thanh tiêu đề, tôn trọng giảm chuyển động', () => {
  const src=read('components/library-shelf.tsx'),css=read('app/library-wallet.css');
  assert.match(src,/const pick = \(t: LibraryTopic\) => \{ picked\.current = true; setTopic\(t\);/,'chỉ cuộn khi người dùng chạm chọn thẻ, không cuộn lúc mở trang');
  assert.match(src,/card\.style\.scrollMarginTop = guideScrollMargin\(card, 0\) \+ 'px';/,'chừa chỗ cho thanh tiêu đề che phía trên');
  assert.match(src,/card\.scrollIntoView\(\{ block: 'start', behavior: still \? 'auto' : 'smooth' \}\);/);
  assert.match(src,/prefers-reduced-motion: reduce/);
  assert.match(src,/card\.focus\(\{ preventScroll: true \}\);/,'đưa tiêu điểm tới thẻ mới mở cho người dùng bàn phím, trình đọc màn hình');
  assert.match(src,/<section ref=\{cardRef\} tabIndex=\{-1\} className=\{`lw-card is-front/);
  assert.match(css,/\.lw-card\.is-front:focus:not\(:focus-visible\) \{ outline: none; \}/);
});

test('Thư viện: thẻ "Nên đọc lúc này" là thẻ trắng viền màu chủ đề, có hình minh hoạ và nút Đọc bài', () => {
  const src=read('components/library-shelf.tsx'),css=read('app/library-wallet.css');
  assert.match(src,/className=\{`lw-pick lw-\$\{WALLET\[a\.topic\]\.tone\}`\}/,'màu theo chủ đề của bài được gợi ý');
  assert.match(src,/<img src=\{WALLET\[a\.topic\]\.art\} alt="" width=\{56\} height=\{56\}/);
  assert.match(src,/aria-label=\{`Đọc bài: \$\{a\.title\}\$\{done \? ', đã đọc' : ''\}`\}/);
  assert.match(src,/<span className="lw-pick-go" aria-hidden="true">\{done \? <><Check size=\{16\} \/>Đã đọc<\/> : <>Đọc bài<ArrowRight size=\{16\} \/><\/>\}<\/span>/);
  assert.doesNotMatch(src+css,/lw-ticket/,'bỏ hẳn kiểu vé cũ');
  const pick=css.match(/\.lw-pick \{[^}]*\}/)[0];
  assert.match(pick,/border: 2px solid transparent;/);
  assert.match(pick,/background: linear-gradient\(#ffffff, #ffffff\) padding-box/,'lòng thẻ trắng đặc, viền màu không nhìn xuyên qua');
  assert.match(pick,/padding-box, linear-gradient\(120deg, var\(--lw-a\), var\(--lw-b\)\) border-box;/,'viền màu chủ đề, có màu dự phòng khi máy chưa hỗ trợ color-mix');
  assert.match(css,/\.lw-pick-go \{[^}]*background: var\(--lw-a\); color: #ffffff;/,'chữ trắng trên tông đậm, đạt tương phản');
  assert.match(css,/\[data-theme="dark"\] \.lw-pick-go \{ background: var\(--lw-b\); color: var\(--lw-ink\); \}/);
  assert.match(css,/:is\(\.lw-card, \.lw-rows button, \.lw-more, \.lw-pick\):focus-visible/);
});

test('Thư viện: mục gợi ý theo thời điểm nói bằng lời dễ hiểu, không dùng chữ "vé"', () => {
  const src=read('components/library-shelf.tsx');
  assert.doesNotMatch(src,/Vé đúng mùa|Bài đúng mùa/,'người dùng không hiểu "vé đúng mùa"');
  assert.match(src,/<h4 id="lw-now-title">[\s\S]*?Nên đọc lúc này<\/h4>/);
  assert.match(src,/<p>\{SEASON_INFO\[season\]\.label\} \(\{SEASON_INFO\[season\]\.months\}\)\. \{SEASON_INFO\[season\]\.hint\}\.<\/p>/,'nói rõ vì sao bài được gợi ý: dịp nào, tháng nào');
});

test('Thư viện: trang đọc bài kiểu tạp chí, có "Trong bài này", nút trở về nằm trên thanh trên cùng', () => {
  const src=read('components/library-shelf.tsx'),css=read('app/library-reader.css'),page=read('app/page.tsx'),ws=read('components/explore-workspace.tsx');
  assert.doesNotMatch(src,/Quay lại thư viện|lib-back/,'bỏ nút Quay lại thư viện trong trang');
  assert.match(src,/useEffect\(\(\) => \{ onBackChange\?\.\(openId \? \(\) => closeRef\.current\(\) : null\); return \(\) => onBackChange\?\.\(null\); \}/,'đăng ký và gỡ nút trở về theo bài đang mở');
  assert.match(page,/activeApp === 'explore' && libraryCanGoBack \? \(\) => libraryBack\.current\?\.\(\)/);
  assert.match(page,/activeApp==='explore' && libraryCanGoBack \? libraryBackLabel/);
  assert.match(page,/registerLibraryBack=useCallback\(\(back:\(\(\)=>void\)\|null,label='Trở về Thư viện'\)/);
  assert.match(page,/onLibraryBack=\{registerLibraryBack\}/);
  assert.match(ws,/hidden=\{screen==='search'\|\|\(screen==='library'&&reading\)\|\|\(screen==='guides'&&!!selected\)\}/,'ẩn thanh Bảng tin, Cẩm nang, Thư viện khi đang đọc hoặc đang tìm');
  assert.match(css,/\.explore-workspace-switch\[hidden\] \{ display: none; \}/);
  assert.match(src,/className=\{`lib-reader lr-mag lw-\$\{WALLET\[open\.topic\]\.tone\}`\}/,'màu theo chủ đề của bài');
  assert.match(src,/<h3 id="lr-toc-title"><List size=\{16\} aria-hidden="true" \/>Trong bài này<\/h3>/);
  assert.match(src,/<p className="lr-lead">\{open\.lead\}<\/p>/,'mở bài riêng, trước các mục');
  assert.match(src,/aria-pressed=\{!!st\?\.saved\} aria-label=\{st\?\.saved \? 'Bỏ lưu bài này' : 'Lưu đọc sau'\}/);
  assert.match(src,/if \(openId\) \{ if \(box\) box\.scrollTop = 0; titleRef\.current\?\.focus\(\{ preventScroll: true \}\); \}/,'mở bài thì về đầu trang');
  assert.match(src,/else if \(restoreList\.current\) \{ restoreList\.current = false; if \(box\) box\.scrollTop = listScroll\.current; \}/,'trở về thì quay lại đúng chỗ trong danh sách');
  assert.match(css,/\.lr-toc ul \{[^}]*list-style: disc;/);
  assert.match(css,/\[data-theme="dark"\] \.lib-reader\.lr-mag \{ background: #1d212c;/);
  for(const f of ['app/layout.tsx','web-pages/app-styles.ts'])assert.match(read(f),/library-wallet\.css";\nimport "[^"]*library-reader\.css";/,f);
});

test('Thư viện: trang đọc có mục tiêu đề nhỏ, "Trong bài này" theo tiêu đề mục, Ví dụ, Thử ngay hôm nay và Nguồn tham khảo', () => {
  const src=read('components/library-shelf.tsx'),css=read('app/library-reader.css'),lib=read('lib/library.ts');
  assert.match(lib,/export const articlePoints = \(article: LibraryArticle\): readonly string\[\] => article\.sections\.map\(s => s\.heading\);/,'"Trong bài này" liệt kê tiêu đề các mục');
  assert.match(src,/open\.sections\.map\(\(sec, i\) => <section key=\{sec\.heading\} className="lr-sec" aria-labelledby=\{`lr-sec-\$\{i\}`\}><h3 id=\{`lr-sec-\$\{i\}`\}>\{sec\.heading\}<\/h3>/,'mỗi mục có tiêu đề h3');
  assert.match(src,/<span className="lr-example-tag"><Lightbulb size=\{15\} aria-hidden="true" \/>Ví dụ<\/span>/);
  assert.match(src,/<h3 id="lr-act-title">Thử ngay hôm nay<\/h3>\s*<ul>\{open\.tryToday\.map/);
  assert.match(src,/\{open\.refs\.length > 0 && <details className="lr-refs">/,'nguồn chỉ hiện khi bài có nguồn');
  assert.match(src,/<a href=\{r\.url\} target="_blank" rel="noopener noreferrer">/);
  assert.match(src,/learning\.apply\(\[change, \.\.\.aliasRecordDeletes\(learning\.items, id\)\]\)/,'đổi trạng thái thì xoá bản ghi của bài đã gộp');
  assert.doesNotMatch(src,/Đọc xong rồi, biến nó thành hành động/);
  assert.match(css,/\.lr-example-tag \{[^}]*background: #1b2030; color: #ffd75e;/);
  assert.match(css,/\[data-theme="dark"\] \.lr-refs \{ border-color: #2e3442; background: #232836; \}/);
  assert.match(css,/@media \(prefers-reduced-motion: reduce\) \{ \.lr-refs summary svg \{ transition: none; \} \}/);
});

test('Cẩm nang: trang chi tiết mẫu 19 "Cờ xanh, cờ đỏ": tiêu đề đậm có hình dán, thẻ Tóm lại là, danh sách việc để tích, cờ xanh và cờ đỏ', () => {
  const lib=read('components/guide-library.tsx'),css=read('app/guide-notebook.css'),ws=read('components/explore-workspace.tsx'),note=read('components/guide-note.tsx');
  assert.match(lib,/gd-page gn-tone-\$\{tone\}/,'màu theo nhóm của bài');
  assert.match(lib,/<CollectionSaveButton compact source=\{\{kind:"guide"/,'giữ nút Bộ sưu tập');
  assert.match(lib,/aria-label=\{saved\?'Bỏ lưu hướng dẫn':'Lưu hướng dẫn'\}/,'giữ nút Lưu');
  assert.match(lib,/<div className="gd-head-main"><div><h2>\{guide\.title\}<\/h2><p>\{guide\.done\}<\/p><\/div><img className="gd-sticker" src=\{guideSticker\(guide\)\} alt=""/,'hình dán 3D cạnh tiêu đề, chỉ để trang trí');
  assert.match(lib,/<section className="gd-tldr" aria-labelledby="gd-tldr-title"><h3 id="gd-tldr-title">Tóm lại là<\/h3>/);
  assert.match(lib,/<h3 id="gd-steps-title">Việc cần làm<\/h3><span>\{doneSteps\}\/\{guide\.steps\.length\} xong<\/span>/);
  assert.match(lib,/className="gd-todo-item" aria-pressed=\{on\} onClick=\{\(\)=>toggleCheck\(String\(n\)\)\}/,'mỗi việc bấm để tích');
  assert.match(lib,/\{on\?<CircleCheck size=\{24\}\/>:<Circle size=\{24\}\/>\}/);
  assert.match(lib,/Chạm vào từng việc để tích khi xong\. Dấu tích giúp bạn tiếp tục, không tự tạo việc hoặc tính thành tích\./);
  assert.match(lib,/<section className="gd-flag gd-flag-green"[^>]*><h3 id="gd-green-title"><Flag[^>]*\/>Cờ xanh: nên làm<\/h3>/);
  assert.match(lib,/<section className="gd-flag gd-flag-red"[^>]*><h3 id="gd-red-title"><Flag[^>]*\/>Cờ đỏ: tránh nha<\/h3>/);
  assert.doesNotMatch(lib,/gd-tape|gd-note|gd-quick|gd-advice/,'bỏ giấy nhớ, băng dính và khung mẹo cũ');
  assert.match(lib,/if\(selected\)box\.scrollTop=0;else if\(listScroll\.current!=null\)\{box\.scrollTop=listScroll\.current;/);
  assert.match(ws,/\(screen==='guides'&&!!selected\)/,'ẩn thanh chuyển trang khi đọc bài Cẩm nang');
  assert.match(css,/\.gd-tldr \{[^}]*background: #1b2030;/,'thẻ Tóm lại là nền tối');
  assert.match(css,/\.gd-tldr h3 \{[^}]*background: #ffd84a; color: #111111;/,'nhãn vàng chữ đen');
  assert.match(css,/\.gd-flag-green \{ background: #dff8e7; color: #0f3d22; \}/);assert.match(css,/\.gd-flag-red \{ background: #ffe1dc; color: #5c1409; \}/);
  assert.match(css,/\[data-theme="dark"\] \.gd-flag-green \{/);assert.match(css,/\[data-theme="dark"\] \.gd-flag-red \{/);assert.match(css,/\[data-theme="dark"\] \.gd-tldr \{/);
  assert.match(css,/\.gd-todo-mark \{[^}]*color: #8a909c;/,'vòng tích đủ tương phản với nền trắng');
  assert.match(css,/\.gd-page \.life-caution > summary::-webkit-details-marker \{ display: none; \}/,'mũi tên của Điều cần lưu ý không lòi ra mép trái');
  for(const [,path] of note.matchAll(/'(\/[a-z-]+\/[a-z0-9-]+\.webp)'/g))assert.ok(existsSync(new URL('../public'+path,import.meta.url)),path);
});

test('Cẩm nang 14/12/2026: mỗi bài có cách làm từng bước, mẹo hay, lỗi hay gặp, ví dụ mẫu; bài mới về Sức khoẻ, An toàn, Giấy tờ', async () => {
  const {GUIDES}=await import('../content/guides.ts');
  assert.equal(GUIDES.length,33);
  assert.equal(new Set(GUIDES.map(g=>g.id)).size,33);
  for(const g of GUIDES){
    assert.equal(g.how.length,g.steps.length,g.sourceId+': mỗi bước một đoạn cách làm');
    assert.ok(g.steps.length>=4&&g.steps.length<=5,g.sourceId);
    for(const step of g.steps)assert.ok([...step].length<=40,g.sourceId+': tên bước ngắn để vừa tờ giấy nhớ');
    for(const how of g.how)assert.ok(how.length>=30&&how.length<=200,g.sourceId+': cách làm 1–2 câu');
    assert.equal(g.tips.length,3,g.sourceId);assert.equal(g.mistakes.length,3,g.sourceId);
    assert.ok(g.example?.title&&g.example.text.length>40,g.sourceId+': có ví dụ mẫu');
    assert.equal(g.reviewedAt,'2026-12-14');
    for(const r of g.refs??[])assert.match(r.url,/^https:\/\//);
  }
  const cats=new Set(GUIDES.map(g=>g.category));
  for(const c of ['Sức khoẻ','An toàn','Giấy tờ'])assert.ok(cats.has(c),c);
  for(const gone of ['Chi tiêu','Nhịp sống','Di chuyển','Nhớ và chuẩn bị'])assert.ok(!cats.has(gone),'gộp chủ đề trùng: '+gone);
  const by=id=>GUIDES.find(g=>g.sourceId===id);
  // Số khẩn cấp, cư trú, căn cước, phòng cháy và sốt xuất huyết có nguồn đối chiếu năm 2026.
  for(const id of ['HEALTH-01','SAFE-01','SAFE-02','SAFE-03','DOC-01','DOC-03'])assert.ok(by(id).refs?.length>=1,id+' có nguồn');
  assert.match(by('SAFE-03').summary.join(' '),/Từ 1\/11\/2026, gọi 113 cũng được chuyển đến nhân viên y tế/);
  assert.match(by('DOC-01').how.join(' '),/3 ngày làm việc/);assert.match(by('DOC-01').how.join(' '),/tối đa 2 năm/);
  assert.match(by('SAFE-02').how.join(' '),/LD số_điện_thoại nội_dung gửi 156 hoặc 5656/);
  assert.match(by('HEALTH-01').mistakes.join(' '),/aspirin hoặc ibuprofen/);
  for(const g of GUIDES)assert.doesNotMatch(JSON.stringify(g),/liều \d|\d+ ?mg\b/,g.sourceId+': không ghi liều thuốc');
  const lib=read('components/guide-library.tsx'),css=read('app/guide-notebook.css'),note=read('components/guide-note.tsx');
  assert.match(lib,/<span className="gd-todo-body"><span className="gd-step">\{step\}<\/span>\{guide\.how\?\.\[n\]&&<span className="gd-how">/);
  assert.match(lib,/<h3 id="gd-example-title">Ví dụ mẫu<\/h3><button type="button" className="gd-copy"/);
  assert.match(lib,/navigator\.clipboard\.writeText\(text\)/);
  assert.match(lib,/Cờ xanh: nên làm<\/h3>/);assert.match(lib,/Cờ đỏ: tránh nha<\/h3>/);
  assert.match(lib,/<details className="life-details gd-refs"><summary>Nguồn tham khảo<\/summary>/);
  assert.match(lib,/rel="noopener noreferrer"/);
  assert.match(note,/category==='Sức khoẻ'\|\|category==='Sức khỏe'\?'care':category==='An toàn'\?'safe':category==='Giấy tờ'\?'docs'/);
  for(const tone of ['care','safe','docs']){
    assert.match(css,new RegExp(`^\\.gn-tone-${tone} \\{ --gn-soft: #[0-9a-f]{6};`,'m'),tone);
    assert.match(css,new RegExp(`\\[data-theme="dark"\\] \\.gn-tone-${tone} \\{`),tone+' tối');
  }
  assert.doesNotMatch(css,/translateY/);
});
