// Khám phá: thẻ chia sẻ, link riêng và trang đọc nhẹ của từng món. Link đã gửi đi không được hỏng, trang mở là đọc được, chữ trên thẻ không tràn.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs';
import postcss from 'postcss';
import {EXPLORE_EDITORIAL,EXPLORE_PODCASTS,EXPLORE_VIDEOS} from '../content/explore-catalog.ts';
import {LINKS} from '../content/explore-links.ts';
import {GUIDES} from '../content/guides.ts';
import {LIBRARY,LIBRARY_ALIASES} from '../content/library-articles.ts';
import {CARD_SIZES,drawShareCard} from '../lib/explore-card.ts';
import {OPEN_PARAM,SITE,linkPath,linkTarget,shareLink,slugOf} from '../lib/explore-links.ts';
import {articleShare,entryShare,guideShare} from '../lib/explore-share.ts';
import {CARD_TONES,NIGHT} from '../lib/explore-tones.ts';
import {EXPLORE_TOPICS} from '../lib/explore-topics.ts';
import {coverNames,explorePages,robotsTxt,sitemapXml} from '../scripts/lib/explore-page.ts';

const at=path=>new URL('../'+path,import.meta.url),read=path=>readFileSync(at(path),'utf8'),DAY='2027-01-10';
const entries=[...EXPLORE_EDITORIAL,...EXPLORE_VIDEOS,...EXPLORE_PODCASTS],items=[...entries,...GUIDES,...LIBRARY],pages=explorePages(DAY),byPath=new Map(pages.map(page=>[page.path,page.html]));
const specs=[...entries.map(item=>entryShare(item.id,DAY)),...GUIDES.map(guide=>guideShare(guide,'/library-art/nha-cua.webp')),...LIBRARY.map(articleShare)];

test('món nào cũng có một link riêng, chữ thường không dấu, không trùng, và dẫn về đúng món đó',()=>{
 const slugs=items.map(item=>slugOf(item.id));assert.equal(new Set(slugs).size,items.length);for(const slug of slugs)assert.match(slug,/^[a-z0-9]+(-[a-z0-9]+)*$/,slug);
 for(const [slug,id] of Object.entries(LINKS)){assert.match(slug,/^[a-z0-9]+(-[a-z0-9]+)+$/,slug);assert.ok(slug.length<=64,slug);assert.ok(!LIBRARY.some(article=>article.id===slug)&&!LIBRARY_ALIASES[slug],slug+' trùng với mã bài trong Thư viện');assert.match(id,/^(editorial|video|podcast):|^cnt_/);}
 assert.equal(new Set(Object.values(LINKS)).size,Object.keys(LINKS).length,'mỗi món một tên');
 for(const item of entries){assert.ok(Object.values(LINKS).includes(item.id),'thêm tên link cho '+item.id);assert.deepEqual(linkTarget(slugOf(item.id)),{kind:'entry',id:item.id});}
 for(const guide of GUIDES)assert.deepEqual(linkTarget(slugOf(guide.id)),{kind:'guide',id:guide.id});for(const article of LIBRARY)assert.deepEqual(linkTarget(slugOf(article.id)),{kind:'article',id:article.id});
 for(const bad of ['','ab','A-B','../x','<script>','a'.repeat(99),null,undefined])assert.equal(linkTarget(bad),null,String(bad));
 // Link gửi đi luôn trỏ về trang chính, và trang chính khai cùng một địa chỉ ở metadataBase.
 assert.equal(shareLink('editorial:runway'),SITE+'/kham-pha/'+slugOf('editorial:runway'));assert.ok(read('app/layout.tsx').includes(`metadataBase: new URL("${SITE}")`));
});

test('app mở được link: vào thẳng món, bỏ qua màn giới thiệu, gỡ tên món khỏi thanh địa chỉ',()=>{
 const page=read('app/page.tsx'),open=read('lib/open-link.ts');assert.match(page,/setOnboardingOpen\(!onboardingSeen && !openAsked\(\)/);assert.match(page,/import\('\.\.\/lib\/explore-links'\)/,'danh sách link chỉ tải khi cần');assert.match(page,/target\.kind==='entry'\?\{entryId:target\.id\}:\{articleId:target\.id\}/);
 assert.match(open,/searchParams\.delete\(OPEN_PARAM\)/);assert.match(open,/history\.replaceState/);assert.equal(OPEN_PARAM,'mo');
});

test('màu trên thẻ và trang nhẹ đúng bằng màu của túi trong app',()=>{
 const rules=[];postcss.parse(read('app/explore-bags.css')).walkRules(rule=>{rules.push(rule);});
 assert.deepEqual(Object.keys(CARD_TONES).sort(),EXPLORE_TOPICS.map(topic=>topic.tone).sort());
 for(const [tone,{page,on,strong,ink}] of Object.entries(CARD_TONES)){const own=rules.find(rule=>rule.selector.includes(`.eb-tint[data-tone="${tone}"]`)&&!rule.selector.includes('data-theme')),value=name=>own.nodes.find(node=>node.prop===name).value;assert.deepEqual([page,on,strong,ink],['--eb-page','--eb-on','--eb-strong','--eb-strong-ink'].map(value),tone);}
 assert.ok(read('app/explore-bags.css').includes(NIGHT));
});

/** Bút vẽ giả: ghi lại mọi dòng chữ, đo chữ rộng hơn phông thật một chút. */
function pen(){
 const texts=[],state={font:'',at:[0,0]},stack=[],size=()=>Number(/ ([\d.]+)px/.exec(' '+state.font)[1]),wide=()=>state.font.startsWith('400');
 const width=text=>text.length*size()*(wide()?.7:.56);
 return {texts,ctx:new Proxy({},{get(target,key){if(key==='measureText')return text=>({width:width(text)});if(key==='fillText')return (text,x,y)=>texts.push({text,x,y,width:width(text),size:size()});if(key==='save')return ()=>stack.push({...state});if(key==='restore')return ()=>Object.assign(state,stack.pop());if(/^create(Radial|Linear)Gradient$/.test(String(key)))return ()=>({addColorStop(){}});if(key==='font')return state.font;if(key in target)return target[key];return ()=>{};},set(target,key,value){if(key==='font')state.font=value;else target[key]=value;return true;}})};
}
test('thẻ nào cũng vẽ được ở cả ba khổ, chữ nằm gọn trong thẻ và không đè lên nhau',()=>{
 for(const spec of specs){
  assert.ok(existsSync(at('public'+spec.art)),spec.art);assert.ok(CARD_TONES[spec.tone],spec.id);
  for(const shape of Object.keys(CARD_SIZES)){
   const [W,H]=CARD_SIZES[shape],{ctx,texts}=pen();drawShareCard(ctx,spec,shape,null,'');assert.ok(texts.length>=2,spec.id);
   for(const line of texts){assert.ok(line.x>=0&&line.x+line.width<=W+1,`${spec.id} ${shape}: “${line.text}” tràn ngang ${Math.round(line.x+line.width)}`);assert.ok(line.y-line.size*.8>=0&&line.y<=H-20,`${spec.id} ${shape}: “${line.text}” tràn dọc`);assert.doesNotMatch(line.text,/undefined|NaN|null/);}
   const foot=texts.findIndex(line=>line.text==='Tôi Tự Lập');assert.ok(foot>0,spec.id+': có tên app ở chân thẻ');
   const alone=spec.cover.kind==='steps'||spec.cover.kind==='lead',first=texts.findIndex((line,index)=>index<foot&&line.text.startsWith(alone?spec.note.split(' ')[0]:spec.title.split(' ')[0])&&texts.slice(index,foot).map(part=>part.text).join(' ').replaceAll('\u00a0',' ')===(alone?spec.note:spec.title));
   assert.ok(first>0,`${spec.id} ${shape}: tên bài đứng ngay trên tên app`);const above=Math.max(...texts.slice(0,first).map(line=>line.y)),below=texts[first].y-texts[first].size*.8;assert.ok(above<=below+2,`${spec.id} ${shape}: phần trên chạm tên bài`);
  }
 }
 const {ctx,texts}=pen();drawShareCard(ctx,specs[0],'story',null,'toitulap.com');assert.ok(texts.some(line=>line.text==='toitulap.com'),'có tên miền ngắn thì in tên miền');
});

test('ảnh hiện dưới link có đủ, đúng cỡ và nhẹ',()=>{
 const names=coverNames(),dir=at('public/explore-cards/');assert.equal(new Set(names).size,names.length);assert.deepEqual(readdirSync(dir).sort(),names.map(name=>name+'.jpg').sort(),'thêm món mới thì chạy node scripts/render-explore-cards.mjs');
 for(const name of names){
  const file=new URL(name+'.jpg',dir),data=readFileSync(file);assert.ok(statSync(file).size<90_000,name);let spot=2,size=null;while(spot<data.length&&!size){const mark=data[spot+1];if(mark>=0xc0&&mark<=0xc3)size=[data.readUInt16BE(spot+7),data.readUInt16BE(spot+5)];spot+=2+data.readUInt16BE(spot+2);}assert.deepEqual(size,[1200,630],name);
 }
});

test('mỗi món một trang mở là đọc được: nhẹ, không có mã chạy, đủ tên và ảnh cho Zalo, Messenger và Google',()=>{
 assert.deepEqual([...byPath.keys()].sort(),[...items.map(item=>linkPath(item.id)),'/kham-pha/'].sort());
 const known=new Set(['/','/dieu-khoan','/quyen-rieng-tu',...byPath.keys()]);
 for(const {path,html} of pages){
  assert.ok(Buffer.byteLength(html)<(path.endsWith('/')?90_000:34_000),path+' '+Buffer.byteLength(html));assert.equal(html.match(/<h1>/g).length,1,path);assert.doesNotMatch(html.replace(/<style>[\s\S]*?<\/style>/,''),/undefined|\bNaN\b|\[object/,path);
  // Chỉ có một khối dữ liệu cho máy tìm kiếm, không có mã chạy trên máy người đọc.
  assert.deepEqual([...html.matchAll(/<script([^>]*)>/g)].map(([,kind])=>kind.trim()),['type="application/ld+json"'],path);const data=JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)[1]);assert.equal(data.inLanguage,'vi');assert.doesNotMatch(html,/ on[a-z]+="|javascript:/i,path);
  const meta=name=>new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)"`).exec(html)?.[1];
  assert.equal(/<link rel="canonical" href="([^"]+)"/.exec(html)[1],SITE+path);assert.equal(meta('og:url'),SITE+path);assert.ok(meta('og:title')&&meta('description').length>=25&&meta('description').length<=190,path+' '+meta('description').length);
  const image=meta('og:image');assert.ok(image.startsWith(SITE+'/'),path);assert.ok(existsSync(at('public'+image.slice(SITE.length).replace(/\?.*/,''))),image);
  for(const [,href] of html.matchAll(/<a [^>]*?href="([^"]+)"/g)){if(/^https:\/\//.test(href)||/^tel:\d+$/.test(href))continue;const clean=href.replaceAll('&amp;','&');if(clean.startsWith('/?')){assert.ok(linkTarget(new URL(clean,SITE).searchParams.get(OPEN_PARAM)),clean);continue;}assert.ok(known.has(clean),path+' → '+clean);}
  for(const [tag] of html.matchAll(/<a [^>]*href="https:[^>]*>/g))assert.match(tag,/target="_blank" rel="noopener nofollow"/,path);
  for(const [,source] of html.matchAll(/<img [^>]*?src="([^"]+)"/g))assert.ok(existsSync(at('public'+source)),path+' '+source);
  for(const [,source] of html.matchAll(/<iframe [^>]*?src="([^"]+)"/g))assert.match(source,/^https:\/\/(www\.youtube-nocookie\.com|open\.spotify\.com)\/embed\//,path);
 }
 // Mở vào món nào thì nút dưới cùng dẫn đúng món đó trong app, và thanh chứa nút nằm sát đáy màn hình.
 assert.match(pages[0].html,/main>\.in-w>\.bar\{position:fixed;inset:auto 0 0;margin:0;/);
 for(const item of items)assert.ok(byPath.get(linkPath(item.id)).includes(`<a class="go" href="/?${OPEN_PARAM}=${slugOf(item.id)}" rel="nofollow">`),item.id);
 const text=byPath.get(linkPath('editorial:never-mix'));assert.match(text,/Khí clo/);assert.match(byPath.get(linkPath('editorial:emergency-numbers')),/<a href="tel:115">/);
});

test('dấu tích và dấu đầu dòng trên trang nhẹ thấy rõ ở mọi màu túi, sáng lẫn tối',()=>{
 const light=hex=>[1,3,5].map(at=>parseInt(hex.slice(at,at+2),16)/255).map(part=>part<=.04045?part/12.92:((part+.055)/1.055)**2.4).reduce((sum,part,at)=>sum+part*[.2126,.7152,.0722][at],0),contrast=(a,b)=>{const [x,y]=[light(a),light(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05);};
 const night=/@media\(prefers-color-scheme:dark\)\{:root\{[^}]*--paper:(#[0-9a-f]{6})[^}]*--night:(#[0-9a-f]{6})/.exec(pages[0].html);assert.ok(night,'có nền tối');
 for(const {path,html} of pages){const value=name=>new RegExp(`${name}:(#[0-9a-f]{6})`).exec(/<body style="([^"]+)"/.exec(html)[1])[1];for(const [name,ground] of [['--tick',NIGHT],['--tick-dark',night[2]],['--dot-dark',night[1]]])assert.ok(contrast(value(name),ground)>=3,`${path} ${name} ${contrast(value(name),ground).toFixed(1)}`);}
});

test('trang nhẹ nằm yên giữa hai lần đưa app lên nên không được ghi điều chỉ đúng trong ngày dựng',()=>{
 for(const day of ['2026-12-27','2026-12-31','2027-01-01','2027-08-20'])for(const {path,html} of explorePages(day))assert.equal(html,byPath.get(path),`${path} đổi theo ngày dựng ${day}`);
 const [shift,power,quit]=['shift-pay','room-power','quit-well'].map(name=>byPath.get(linkPath('editorial:'+name)).replaceAll('\u00a0',' '));
 for(const html of [shift,power])assert.match(html,/Một ví dụ, theo mức từ 1\/1\/2027/);assert.match(shift,/không được dưới 27\.400đ/);assert.doesNotMatch(shift,/25\.500đ/);assert.match(power,/thuế GTGT 10%/);
 assert.match(quit,/<dt>Từ 1 tới 3 năm<\/dt><dd>30 ngày<\/dd>/);assert.match(quit,/<dt>Dưới 1 năm<\/dt><dd>3 ngày làm việc<\/dd>/);
 for(const {path,html} of pages)assert.doesNotMatch(html.replace(/<style>[\s\S]*?<\/style>/,''),/hôm nay là mùng|ngày là mùng 1|undefined/i,path);
});

test('sitemap và robots chỉ đường tới mọi trang nhẹ, chặn máy chủ và link mở app',()=>{
 const map=sitemapXml(pages,DAY),robots=robotsTxt();assert.equal(map.match(/<url>/g).length,pages.length+1);for(const {path} of pages)assert.ok(map.includes(`<loc>${SITE}${path}</loc>`),path);
 assert.match(robots,/Disallow: \/api\//);assert.ok(robots.includes(`Disallow: /*?${OPEN_PARAM}=`));assert.ok(robots.includes(`Sitemap: ${SITE}/sitemap.xml`));
 const build=read('scripts/build-verified.sh');assert.ok(build.indexOf('build-explore-pages.mjs')>build.indexOf('"${vinext}" build')&&build.indexOf('build-explore-pages.mjs')<build.indexOf('validate-artifact.sh"'),'dựng trang nhẹ ngay sau khi dựng app');
 assert.match(read('scripts/build-explore-pages.mjs'),/default-src 'none'/);
 // Link gõ sai hay món đã gỡ thì về trang liệt kê; chính trang liệt kê thì không chuyển vòng quanh.
 const rule=/if \((\/.+?\/)\.test\(url\.pathname\)\) return Response\.redirect\(new URL\("\/kham-pha\/", url\)/.exec(read('worker/index.ts')),lost=new RegExp(rule[1].slice(1,-1));
 for(const path of ['/kham-pha/khong-co','/kham-pha/do-an-thua-con-an-duoc-khong.'])assert.ok(lost.test(path),path);for(const path of ['/kham-pha/','/kham-pha','/','/api/kham-pha/x'])assert.ok(!lost.test(path),path);
});
