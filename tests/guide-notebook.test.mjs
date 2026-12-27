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

test('bảng màu của Cẩm nang được nạp ở cả app và bản web, trước motion.css', () => {
  for(const [file,prefix] of [['app/layout.tsx','./'],['web-pages/app-styles.ts','../app/']]){
    const src=read(file);
    assert.ok(src.includes(`import "${prefix}guide-notebook.css";`),file);
    assert.ok(src.indexOf('guide-notebook.css')<src.indexOf('motion.css'),file);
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
  const nb=read('app/guide-notebook.css');
  assert.doesNotMatch(nb,/font: [^;]*\d+px[^;]* inherit;/,'font viết tắt có inherit bị trình duyệt bỏ qua');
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
  assert.match(nb,/:focus-within \{ border-color: var\(--life-border\); \}/,'không viền xanh khi gõ');
  assert.doesNotMatch(nb,/2f5fe3/);
  assert.match(nb,/input:focus-visible \{ outline: none; box-shadow: none; \}/);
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
