// Khám phá: ô tìm chung, mùa Tết và Kệ của bạn. Món nào cũng tìm ra được bằng tên, gõ có dấu hay không dấu; kệ chỉ nằm trên máy và không vỡ khi dữ liệu hỏng.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import postcss from 'postcss';
import {EXPLORE_EDITORIAL,EXPLORE_PODCASTS,EXPLORE_VIDEOS} from '../content/explore-catalog.ts';
import {FRIENDS,FRIEND_DROP} from '../content/explore-friends.ts';
import {GUIDES} from '../content/guides.ts';
import {LIBRARY,LIBRARY_TOPICS} from '../content/library-articles.ts';
import {EXPLORE_TOPICS} from '../lib/explore-topics.ts';
import {LIBRARY_LOOK,SEARCH_KINDS,guideLook,searchExplore,searchHints,searchIndex} from '../lib/explore-search.ts';
import {TET_READY,inSeason,tetCount,tetSeason,tetTag} from '../lib/explore-season.ts';
import {tagText} from '../lib/explore-tag.ts';
import {meetFriend,readShelf,shelfCount,shelfFriends,shelfTag} from '../lib/explore-shelf.ts';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8'),IN='2027-01-10',OUT='2027-06-01',index=searchIndex(IN,GUIDES),find=(query,list=index)=>searchExplore(list,query);
const bare=text=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D');

test('ô tìm có đủ bài, video, podcast, Cẩm nang và Thư viện; ngoài mùa thì không có món Tết',()=>{
 const all=[...EXPLORE_EDITORIAL,...EXPLORE_VIDEOS,...EXPLORE_PODCASTS,...GUIDES,...LIBRARY].map(item=>item.id);
 assert.deepEqual(index.map(entry=>entry.id).sort(),all.sort());assert.equal(new Set(index.map(entry=>entry.kind)).size,SEARCH_KINDS.length);
 const tet=EXPLORE_EDITORIAL.filter(item=>item.topic==='Tết').map(item=>item.id),summer=searchIndex(OUT,GUIDES);assert.equal(summer.length,index.length-tet.length);assert.ok(!summer.some(entry=>tet.includes(entry.id)));
 assert.ok(!searchIndex(IN).some(entry=>entry.kind==='steps'),'chưa có Cẩm nang thì không bày');
 const tones=new Set(EXPLORE_TOPICS.map(topic=>topic.tone));for(const entry of index){assert.ok(entry.title&&entry.meta,entry.id);assert.ok(tones.has(entry.tone),entry.id+' '+entry.tone);assert.ok(entry.art||entry.guide,entry.id);}
 for(const topic of LIBRARY_TOPICS)assert.ok(LIBRARY_LOOK[topic],topic);for(const guide of GUIDES)assert.ok(tones.has(guideLook(guide.category)),guide.category);
});

test('gõ đúng tên bài thì bài đó đứng đầu, có dấu hay không dấu cũng vậy',()=>{
 for(const entry of index)for(const query of [entry.title,bare(entry.title),entry.title.toLocaleUpperCase('vi-VN')]){
  const found=find(query),same=found.findIndex(item=>item.id===entry.id);assert.ok(same>=0&&same<=1,`“${query}” ra ${found.slice(0,3).map(item=>item.title).join(' | ')}`);
 }
});

test('những chữ người dùng hay gõ đều ra bài, kể cả khi bài viết bằng chữ khác',()=>{
 const first=(query,wanted,within=3)=>assert.ok(find(query).slice(0,within).some(entry=>entry.id===wanted),`“${query}” → ${wanted}, đang ra ${find(query).slice(0,within).map(entry=>entry.id)}`);
 first('tiền điện','editorial:room-power',1);first('quỹ khẩn cấp','editorial:runway');first('quy khan cap','editorial:runway');first('tăng ca','editorial:overtime');first('bánh chưng','editorial:tet-food');first('phỏng vấn','editorial:interview-answers',1);first('dat coc','editorial:before-deposit');first('sốt','editorial:fever-signs');first('nghỉ việc','editorial:quit-well');first('27.400','editorial:shift-pay',1);first('27400','editorial:shift-pay',1);
 assert.equal(find('podcast').filter(entry=>entry.kind==='media').length,EXPLORE_PODCASTS.length);
 // Hoá hay hóa, khoẻ hay khỏe là một; “tiề” gõ dở vẫn ra “tiền”.
 assert.deepEqual(find('hoá đơn').map(entry=>entry.id),find('hóa đơn').map(entry=>entry.id));assert.deepEqual(find('sức khoẻ').map(entry=>entry.id),find('sức khỏe').map(entry=>entry.id));assert.ok(find('tiề').length>20);
 // Gõ có dấu thì khớp đúng dấu: “mốc” không lẫn với “móc”, “bàn” không lẫn với “bạn”.
 assert.ok(find('mốc').length);assert.ok(!find('móc').some(entry=>entry.id==='editorial:sixty-percent'));assert.notDeepEqual(find('bàn').slice(0,5).map(entry=>entry.id),find('bạn').slice(0,5).map(entry=>entry.id));
 for(const nothing of ['','   ','?!…','🙂','xyzxyz'])assert.deepEqual(find(nothing),[],nothing);
 for(const [day,tet] of [[IN,true],[OUT,false]]){const hints=searchHints(tet);assert.equal(new Set(hints).size,hints.length);for(const hint of hints)assert.ok(find(hint,searchIndex(day,GUIDES)).length,hint);}
});

test('mùa Tết tính đúng theo âm lịch, và chỉ mở cho năm đã rà nội dung',()=>{
 assert.deepEqual(['2026-12-25','2026-12-26','2027-02-05','2027-02-06','2027-02-20','2027-02-21'].map(day=>tetSeason(day)?.left??null),[null,42,1,0,-14,null]);
 assert.deepEqual(['2026-12-27','2027-02-05','2027-02-06','2027-02-15','2027-02-20'].map(day=>tetCount(tetSeason(day))),['Còn 41 ngày là mùng 1','Mai là mùng 1','Hôm nay là mùng 1','Hôm nay là mùng 10','Hôm nay là 15 tháng Giêng']);
 const tags=['2026-12-27','2027-02-04','2027-02-05','2027-02-06','2027-02-15','2027-02-20'].map(day=>tetTag(tetSeason(day)));
 assert.deepEqual(tags.map(tagText),['41 ngày nữa là mùng 1','2 ngày nữa là mùng 1','Mai là mùng 1','Hôm nay là mùng 1','Hôm nay là mùng 10','Hôm nay là 15 tháng Giêng']);assert.deepEqual(tags.map(tag=>tag.count??tag.icon),[41,2,'tet','tet','tet','tet'],'còn từ hai ngày trở lên thì mới đếm bằng số lớn');
 assert.deepEqual([...TET_READY],[...TET_READY].sort());assert.equal(tetSeason('2028-01-20'),null,'năm sau rà lại rồi mới bày');assert.equal(inSeason('Bữa ăn',OUT),true);assert.equal(inSeason('Tết',OUT),false);
});

test('mỗi bài một bạn trên kệ, tên gọn và không trùng',()=>{
 assert.deepEqual(Object.keys(FRIENDS).sort(),EXPLORE_EDITORIAL.map(item=>item.id).sort());const names=Object.values(FRIENDS);assert.equal(new Set(names).size,names.length);for(const name of names)assert.match(name,/^\p{Lu}.{2,14}$/u,name);
 for(const [id,drop] of Object.entries(FRIEND_DROP)){assert.ok(FRIENDS[id],id);assert.ok(drop>2&&drop<=25,id);}
});

test('kệ nằm trên máy: đọc lần đầu thì bạn về, video và podcast không tính, dữ liệu hỏng hay máy chặn lưu cũng không vỡ',()=>{
 const kept=new Map();let blocked=false;globalThis.localStorage={getItem:key=>{if(blocked)throw Error('chặn');return kept.get(key)??null;},setItem:(key,value)=>{if(blocked)throw Error('chặn');kept.set(key,String(value));}};
 try{
  assert.deepEqual(readShelf(),{});assert.equal(meetFriend('editorial:runway',IN),true);assert.equal(meetFriend('editorial:runway','2027-01-11'),false);assert.equal(readShelf()['editorial:runway'],IN,'giữ ngày đọc lần đầu');
  for(const other of ['video:money','podcast:present','cnt_work_notes_to_actions_v1','ngu-du-giac'])assert.equal(meetFriend(other,IN),false,other);
  assert.equal(meetFriend('editorial:lucky-money',IN),true);assert.equal(readShelf(),readShelf(),'không đổi thì trả về cùng một đối tượng');
  const now=shelfFriends(readShelf(),IN);assert.deepEqual(now.home.map(item=>item.id),['editorial:lucky-money','editorial:runway'],'bạn mới về đứng đầu');assert.equal(now.total,EXPLORE_EDITORIAL.length);
  // Hết Tết: bạn đã về thì ở lại, bạn chưa về thì cất đi.
  const later=shelfFriends(readShelf(),OUT),tet=EXPLORE_EDITORIAL.filter(item=>item.topic==='Tết').length;assert.equal(later.home.length,2);assert.equal(later.total,EXPLORE_EDITORIAL.length-tet+1);
  for(const broken of ['{','null','[]','7','{"editorial:runway":5,"la":"2027-01-01"}']){kept.set('ttl-explore-shelf',broken);assert.deepEqual(readShelf(),{},broken);}
  kept.set('ttl-explore-shelf','{"editorial:da-go":"2026-12-27","editorial:runway":"2026-12-28"}');assert.deepEqual(shelfFriends(readShelf(),IN).home.map(item=>item.id),['editorial:runway'],'bài đã gỡ thì bỏ qua');
  blocked=true;assert.equal(meetFriend('editorial:bedtime',IN),true);assert.equal(readShelf()['editorial:bedtime'],IN,'kệ vẫn đầy lên tới khi đóng trang');assert.equal(meetFriend('editorial:bedtime',IN),false);
 }finally{delete globalThis.localStorage;}
 assert.deepEqual([shelfCount(0,66),shelfCount(12,54),shelfCount(66,0)].map(text=>text.replaceAll('\u00a0',' ')),['66 bạn đang chờ trong túi','12 bạn đã về, còn 54 bạn trong túi','Đủ cả 66 bạn rồi!']);
 assert.deepEqual([shelfTag(0,66),shelfTag(12,54),shelfTag(66,0)].map(tagText),['66 bạn đang chờ','12 bạn đã về','66 bạn đã về đủ']);
 // Không điểm, không quà, không bảng xếp hạng, và không gửi gì lên máy chủ.
 const source=read('components/explore-shelf.tsx')+read('lib/explore-shelf.ts');assert.doesNotMatch(source,/fetch\(|\/api\//);assert.doesNotMatch(source.replace(/^\s*\/\/.*$/gm,''),/[Đđ]iểm|[Pp]hần thưởng|xếp hạng|[Tt]rò chơi/);
 for(const file of ['content/privacy-catalog.ts','release/data-inventory.json'])assert.match(read(file),/Kệ của bạn|ttl-explore-shelf/,file);
});

test('kiểu dáng của kệ, ô tìm và chia sẻ: nạp ngay sau phần bên trong túi ở cả ba nơi, nút đủ to, chữ đủ đọc',()=>{
 const css=read('app/explore-shelf.css'),rules=[];postcss.parse(css).walkRules(rule=>{if(rule.parent.type!=='atrule'||!/keyframes/.test(rule.parent.name))rules.push(rule);});
 for(const rule of rules)for(const part of rule.selectors)assert.match(part,/\.(ke|ks|kt)(?![a-z])|\.eb-panel>\.life-editor-footer|\.ef-media>button:only-child|\.spotlight-explore|\.app-header-search/,part);
 for(const [file,line] of [['app/layout.tsx','import "./explore-finds.css";\nimport "./explore-shelf.css";'],['web-pages/app-styles.ts','import "../app/explore-finds.css";\nimport "../app/explore-shelf.css";'],['mobile/app-styles.ts',"import '../app/explore-finds.css';\nimport '../app/explore-shelf.css';"]])assert.ok(read(file).includes(line),file);
 for(const [,size] of css.matchAll(/font-size:([\d.]+)rem/g))assert.ok(Number(size)*16>=12.5,'chữ '+size+'rem');assert.doesNotMatch(css.replace(/\/\*[\s\S]*?\*\//g,''),/text-wrap:\s*balance/);
 const rule=name=>rules.filter(item=>item.selectors.includes(name)).map(String).join('\n');for(const name of ['.ks-kinds button','.ke-came>:is(button,p)','.kt-shapes button','.kt-more>:is(a,button)'])assert.ok(Number(/min-height:(\d+)px/.exec(rule(name))?.[1])>=44,name);
 assert.ok(Number(/font-size:([\d.]+)rem/.exec(rule('.iphone-shell .ks .ks-field>input'))[1])*16>=17,'iPhone không tự phóng to ô tìm');assert.match(css,/html\[data-reduce-motion="true"\] :is\(\.ke,\.ke-strip,\.ke-came,\.kt\) \*/);
 for(const item of rules)assert.doesNotMatch(item.selector,/:is\([^)]*::/,'phần tử giả trong :is() thì trình duyệt bỏ cả dòng: '+item.selector);
 // Chữ đang gõ chỉ lọc trên máy.
 assert.doesNotMatch(read('lib/explore-search.ts')+read('components/explore-search.tsx'),/fetch\(|localStorage|sessionStorage/);
});
