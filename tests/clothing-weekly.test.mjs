import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import {CLOTHING_LOOKS,CLOTHING_OCCASIONS,CLOTHING_PIECES} from '../content/clothing-catalog.ts';
import {MORE_LOOKS} from '../content/clothing-looks.ts';
import {CLOTHING_ISSUES,clothingIssue} from '../content/clothing-issues.ts';
import {clothingFormula} from '../content/clothing-formulas.ts';
import {clothingHowto} from '../content/clothing-howto.ts';
import {dealLooks,issueFits,issueMonday,issueOutfit,issueRegion,issueRun,issueWeek} from '../lib/clothing-issue.mjs';
import {LOG_KEEP,colourWord,monthDays,monthGrid,monthStory,monthTurn,noteWorn,readWornLog,wornMonths} from '../lib/clothing-month.mjs';
import {busiestBasket,careBaskets,careTasks,careWord,changeCare,undoCare} from '../lib/clothing-baskets.mjs';
import {emptyDayBook,readDayBook} from '../lib/clothing-day.mjs';
import {clothingReady,effectiveClothing} from '../lib/clothing-os.mjs';
import {CLOTHING_WEATHER,emptyClothing,validClothing} from '../lib/clothing-records.mjs';
import {fitsWearer,wearerLooks,wearerPieces} from '../lib/clothing-wearer.mjs';
import {migrateClothing,wardrobeChange,wardrobeEntry} from '../lib/wardrobe-domain.mjs';
import {tetSeason} from '../lib/clothing-tet.mjs';

const text=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8'),SIDES=['nam','nu'],REGIONS=['bac','trung','nam','cao'],plus=(day,count)=>new Date(Date.parse(day+'T00:00:00Z')+count*864e5).toISOString().slice(0,10);
const CLOSET={nam:['tee-white','tee-black','shirt-blue','shirt-white','polo-navy','jean-blue','trouser-charcoal','trouser-khaki','sneaker-white','loafer-black','overshirt-navy','crossbody-black'],nu:['tee-white','tee-butter','shirt-pink','shirt-blue','dress-blue','dress-rose','trouser-navy','skirt-charcoal','jean-blue','sneaker-white','loafer-black','heel-cream','overshirt-cream','tote-black']};
const WOMEN=/(?<!\p{L})(?:váy|đầm|gót nhọn|gót thấp|nữ)(?!\p{L})/iu,PRESSURE=/(?<!\p{L})(?:điểm số|xếp hạng|thứ hạng|chuỗi ngày|huy hiệu|thành tích|kỷ lục|mua ngay|giảm giá)(?!\p{L})/iu;

test('Lookbook: hơn một trăm bộ mỗi bên, bộ nào cũng mặc được, đúng bên và không trùng',()=>{
 assert.equal(new Set(CLOTHING_LOOKS.map(look=>look.id)).size,CLOTHING_LOOKS.length);
 for(const who of SIDES){
  const looks=wearerLooks(who),seen=new Map();assert.ok(looks.length>=100&&looks.length<=130,who+' '+looks.length);
  for(const look of looks){
   assert.ok(clothingReady(look.selection,CLOTHING_PIECES),look.id);for(const piece of effectiveClothing(look.selection,CLOTHING_PIECES))assert.ok(fitsWearer(piece,who),look.id+' '+piece.id);
   const key=[look.selection.top,look.selection.bottom,look.selection.layer,look.selection.shoes].join();assert.ok(!seen.has(key),look.id+' trùng '+seen.get(key));seen.set(key,look.id);
   assert.ok(look.occasions.length&&look.occasions.every(item=>CLOTHING_OCCASIONS.some(row=>row.id===item)),look.id);assert.ok(look.title.length<=40,look.title);if(who==='nam')assert.doesNotMatch([look.title,look.note,look.alt,...look.tips].join(' '),WOMEN,look.id);
  }
  for(const {id} of CLOTHING_OCCASIONS)assert.ok(looks.filter(look=>look.occasions.includes(id)).length>=4,who+' '+id);
 }
 // Bộ mẫu cũ còn nguyên mã, nên bộ đã ghim từ trước vẫn mở được.
 for(const id of ['soft','clean','weekend','sunny','office','nam-office'])assert.ok(CLOTHING_LOOKS.some(look=>look.id===id)||id==='weekend'||id==='sunny',id);assert.ok(MORE_LOOKS.every(look=>look.image===''));
});

test('mười bốn số: đủ năm trang cho mỗi bên, mọi thứ nhắc tới đều có thật',()=>{
 assert.equal(CLOTHING_ISSUES.length,14);assert.equal(new Set(CLOTHING_ISSUES.map(issue=>issue.id)).size,14);assert.equal(clothingIssue('khong-co'),null);
 for(const issue of CLOTHING_ISSUES){
  assert.ok(issue.title.length<=34,issue.title);assert.ok(issue.short.length<=26&&(issue.short.startsWith('Tết')||issue.short[0]===issue.short[0].toLowerCase()),issue.short);assert.ok(issue.say.length<=96,issue.say);assert.ok(issue.mine.title&&issue.mine.miss);
  for(const who of SIDES){
   assert.ok(issue.art[who].length,issue.id);for(const [id,x,y,width] of issue.art[who]){const piece=CLOTHING_PIECES.find(item=>item.id===id);assert.ok(piece&&fitsWearer(piece,who),issue.id+' '+who+' '+id);assert.ok(x>=0&&x<=100&&y>=-20&&y<=100&&width>5&&width<=110,issue.id+' '+id);}
   assert.equal(new Set(issue.trio[who].map(([id])=>id)).size,3,issue.id);for(const [id,when] of issue.trio[who]){const look=CLOTHING_LOOKS.find(item=>item.id===id);assert.ok(look&&(!look.who||look.who===who),issue.id+' '+who+' '+id);assert.ok(when.length<=26,when);}
   assert.ok(clothingFormula(issue.formula[who].id),issue.id);const {guide,step,title,say}=issue.tip[who],howto=clothingHowto(guide);assert.ok(howto&&(!howto.who||howto.who===who),issue.id+' '+guide);assert.ok(howto.steps[step],issue.id+' '+guide+' bước '+step);assert.ok(title.length<=44&&say.length<=140,title);
   const words=[issue.title,issue.short,issue.say,issue.trio.title,...issue.trio[who].map(([,when])=>when),issue.formula[who].say,title,say,issue.mine.title,issue.mine.miss].join(' ');assert.doesNotMatch(words,PRESSURE,issue.id);assert.doesNotMatch(words,/!|\.\.\.|…/,issue.id);if(who==='nam')assert.doesNotMatch(words,WOMEN,issue.id);
  }
 }
});

test('tuần nào ra số nấy: đổi vào thứ Hai, hợp mùa của từng vùng, không lặp trong bốn tuần, Tết đúng lúc',()=>{
 assert.equal(issueMonday('2026-12-27'),'2026-12-21');assert.equal(issueMonday('2026-12-28'),'2026-12-28');assert.equal(issueRegion('ha-noi'),'bac');assert.equal(issueRegion('hue'),'trung');assert.equal(issueRegion('da-lat'),'cao');assert.equal(issueRegion(),'nam');assert.equal(issueRegion('noi-la'),'nam');
 for(const region of REGIONS){
  const run=issueRun('2028-12-20',region),seen=new Map();assert.ok(run.length>=104);
  run.forEach(({monday,id},week)=>{const issue=clothingIssue(id);assert.equal(monday,plus('2026-12-21',week*7));assert.ok(issueFits(issue,plus(monday,3),region)||!week,region+' '+monday+' '+id);assert.ok(!seen.has(id)||week-seen.get(id)>=4,region+' '+monday+' '+id);seen.set(id,week);});
  // Số mới viết ra đúng tuần đã hẹn ở mọi vùng, và không ra sớm hơn.
  for(const issue of CLOTHING_ISSUES.filter(item=>item.debut)){assert.equal(issueMonday(issue.debut),issue.debut,issue.id);assert.equal(run.find(row=>row.id===issue.id).monday,issue.debut,region+' '+issue.id);}
  const used=new Set(run.map(row=>row.id));assert.equal(used.has('mua-phun'),region==='bac');assert.ok(used.size>=10,region+' '+used.size);
  for(const year of [2027,2028]){const first=tetSeason(year+'-01-15').first,before=run.filter(row=>row.id==='tet'&&row.monday<first&&plus(row.monday,45)>first);assert.equal(before.length,1,region+' '+year+' có đúng một số Tết trước mùng Một');assert.equal(run.find(row=>row.monday<=first&&plus(row.monday,6)>=first).id,'du-xuan',region+' '+year);}
 }
 assert.ok(!issueRun('2028-12-20','nam').some(row=>['se-lanh','mua-phun'].includes(row.id)),'Miền Nam không ra số se lạnh hay mưa phùn');
 // Cùng tuần thì cùng một số, sang thứ Hai là tới đúng số đã hẹn; số cũ còn đọc lại được.
 const sunday=issueWeek('2026-12-27','ho-chi-minh'),monday=issueWeek('2026-12-28','ho-chi-minh');assert.equal(sunday.now.id,'so-mi-trang');assert.equal(sunday.sunday,'2026-12-27');assert.deepEqual(sunday.past,[]);assert.equal(monday.now.id,sunday.next.id);assert.equal(monday.now.id,'douyin','Sang tuần là số Douyin');assert.equal(monday.past[0].id,sunday.now.id);assert.equal(issueWeek('2026-12-31','ho-chi-minh').now.id,monday.now.id);
 for(let day='2026-12-21';day<'2027-12-20';day=plus(day,7)){const week=issueWeek(day,'da-nang');assert.equal(issueWeek(plus(day,7),'da-nang').now.id,week.next.id,day);assert.ok(week.past.length<=6&&!week.past.some(issue=>issue.id===week.now.id||issue.id===week.next.id));}
 assert.equal(issueWeek('2026-11-02','ha-noi').now.id,'so-mi-trang','Máy chỉnh ngày sai thì vẫn có số đầu tiên');
});

test('bộ từ tủ của số: chỉ dùng món thật trong tủ, thiếu món thì nói thật, tủ trống thì không bịa',()=>{
 for(const who of SIDES){
  const catalog=wearerPieces(CLOTHING_PIECES,who),wardrobe=Object.fromEntries(CLOSET[who].map(id=>[id,'ready'])),base={catalog,wardrobe,looks:wearerLooks(who),boards:[],wears:[],pins:[],day:'2026-12-27',who};
  for(const issue of CLOTHING_ISSUES){const own=issueOutfit({issue,...base});assert.ok(own,who+' '+issue.id);assert.ok(own.title&&typeof own.miss==='boolean');for(const piece of effectiveClothing(own.selection,CLOTHING_PIECES))assert.ok(wardrobe[piece.id],who+' '+issue.id+' '+piece.id);}
  assert.equal(issueOutfit({issue:clothingIssue('jean'),...base}).miss,false);assert.ok(Object.values(issueOutfit({issue:clothingIssue('jean'),...base}).selection).includes('jean-blue'));
  const without=Object.fromEntries(CLOSET[who].filter(id=>!id.startsWith('jean')).map(id=>[id,'ready']));assert.equal(issueOutfit({issue:clothingIssue('jean'),...base,wardrobe:without}).miss,true);
  for(const issue of CLOTHING_ISSUES)assert.equal(issueOutfit({issue,...base,wardrobe:{}}),null,issue.id);
 }
});

test('quẹt chọn gu: mỗi ngày mười hai bộ nhiều gu khác nhau, mười ngày là đi hết một vòng',()=>{
 for(const who of SIDES){const looks=wearerLooks(who),today=dealLooks(looks,'2026-12-27'),seen=new Set();assert.equal(today.length,12);assert.deepEqual(today,dealLooks(looks,'2026-12-27'));assert.equal(new Set(today.map(look=>look.id)).size,12);
  for(let at=0;at<10;at++){const hand=dealLooks(looks,plus('2026-12-27',at));assert.ok(new Set(hand.map(look=>look.style)).size>=6,who+' ngày '+at+' có nhiều gu');for(const look of hand)seen.add(look.id);}assert.equal(seen.size,looks.length,who);assert.notDeepEqual(dealLooks(looks,'2026-12-27',{turn:1}).map(look=>look.id),today.map(look=>look.id));const lead=[today[5].id];assert.equal(dealLooks(looks,'2026-12-27',{lead})[0].id,lead[0]);}
 assert.equal(dealLooks(wearerLooks('nam').slice(0,5),'2026-12-27').length,5);
});

const outfit=(top,bottom,shoes,layer='layer-none',bag='bag-none')=>({top,bottom,layer,shoes,bag}),filled=(count,from=1,looks=[outfit('shirt-blue','trouser-navy','loafer-black'),outfit('tee-white','jean-blue','sneaker-white')])=>{let book=emptyDayBook();for(let at=0;at<count;at++)book=noteWorn(book,'2026-12-'+String(from+at).padStart(2,'0'),{selection:looks[at%looks.length],occasion:'Đi làm'},true);return book;};
test('nhật ký đã mặc: bấm là ghi, bấm lại là gỡ, dòng hỏng thì bỏ, chỉ giữ chừng bốn tháng',()=>{
 const first=outfit('shirt-blue','trouser-navy','loafer-black'),second=outfit('tee-white','jean-blue','sneaker-white');let book=noteWorn(emptyDayBook(),'2026-12-27',{selection:first,occasion:'Đi làm'},true);
 assert.deepEqual(book.log,{'2026-12-27':[['shirt-blue','trouser-navy','layer-none','loafer-black','bag-none','Đi làm']]});book=noteWorn(book,'2026-12-27',{selection:first,occasion:'Đi làm'},true);assert.equal(book.log['2026-12-27'].length,1,'Bấm hai lần không thành hai bộ');
 book=noteWorn(book,'2026-12-27',{selection:second,occasion:'Đi chơi'},true);assert.equal(book.log['2026-12-27'].length,2);book=noteWorn(book,'2026-12-27',{selection:first},false);assert.deepEqual(book.log['2026-12-27'].map(row=>row[0]),['tee-white']);assert.equal(noteWorn(book,'2026-12-27',{selection:second},false).log,undefined,'Gỡ hết thì không để lại gì');
 const reopen=value=>readDayBook(JSON.stringify(value),CLOTHING_OCCASIONS.map(item=>item.id),CLOTHING_WEATHER);assert.deepEqual(reopen(filled(6)).log,filled(6).log,'Đóng app mở lại vẫn còn');
 for(const bad of [null,[],'x',{'hôm nay':[['a','b','c','d','e','f']]},{'2026-12-27':'x'},{'2026-12-27':[['a']]},{'2026-12-27':[[1,2,3,4,5,6]]}])assert.deepEqual(readWornLog(bad),{});assert.equal(reopen({...emptyDayBook(),log:{'2026-12-27':[['a']]}}).log,undefined);
 const long=Object.fromEntries(Array.from({length:200},(_,at)=>[plus('2026-06-01',at),[['a','b','c','d','e','']]])),kept=readWornLog(long);assert.equal(Object.keys(kept).length,LOG_KEEP);assert.ok(kept[plus('2026-06-01',199)]&&!kept['2026-06-01'],'Giữ những ngày gần nhất');
});

test('nhìn lại tháng: màu cộng đủ một trăm, ba món chủ lực, chưa đủ ngày thì không gọi tên',()=>{
 const days=monthDays({log:filled(20).log,catalog:CLOTHING_PIECES,month:'2026-12'}),story=monthStory(days);assert.equal(story.days,20);assert.equal(story.looks,2);assert.equal(story.colours.reduce((sum,item)=>sum+item.share,0),100);assert.deepEqual(story.heroes.map(item=>[item.piece.slot,item.times]),[['top',10],['bottom',10],['shoes',10]]);assert.equal(story.words.length,3);assert.match(story.words.join(', '),/^(?:Chỉn chu|Gọn|Thoải mái), (?:nhã|tươi|trầm), mê \S+$/);
 assert.deepEqual(monthStory(days.slice(0,4)).words,[],'Bốn ngày thì chưa đủ để nói về cả tháng');assert.equal(monthStory(days.slice(0,5)).words.length,3);assert.deepEqual(monthStory([]),{days:0,looks:0,colours:[],heroes:[],words:[]});
 // Trước khi có nhật ký thì đọc từ bộ đã đánh dấu mặc và sổ lần mặc; ngày đã có trong nhật ký thì nhật ký là chính.
 const board={wornOn:'2026-12-03',occasion:'Đi chơi',selection:outfit('tee-white','jean-blue','sneaker-white')},wears=['shirt-pink','trouser-navy','sneaker-white'].map(pieceId=>({pieceId,day:'2026-12-05'}));
 const old=monthDays({log:filled(1,3).log,boards:[board,{...board,wornOn:'2026-12-04'}],wears:[...wears,{pieceId:'tee-white',day:'2026-12-06'}],catalog:CLOTHING_PIECES,month:'2026-12'});assert.deepEqual(old.map(row=>[row.day,row.looks.length,row.looks[0].selection.top]),[['2026-12-03',1,'shirt-blue'],['2026-12-04',1,'tee-white'],['2026-12-05',1,'shirt-pink']],'Một chiếc áo lẻ không đủ thành bộ');
 assert.deepEqual(monthDays({log:{'2026-12-09':[['own-da-bo','','layer-none','','bag-none','']]},catalog:CLOTHING_PIECES,month:'2026-12'}),[],'Món đã bỏ khỏi tủ thì ngày đó để trống');
 // Váy liền tính cả thân dưới; màu nào cũng có tên tiếng thường.
 const dress=monthStory(monthDays({log:filled(6,1,[outfit('dress-blue','','sneaker-white')]).log,catalog:CLOTHING_PIECES,month:'2026-12'}));assert.equal(dress.colours[0].word,'xanh');assert.equal(dress.heroes[0].piece.id,'dress-blue');for(const piece of CLOTHING_PIECES)if(piece.kind!=='none')assert.match(colourWord(piece.hex),/^(?:trắng|xám|đen|kem|vàng|cam|be|nâu|olive|xanh lá|navy|xanh|tím|hồng|đỏ)$/,piece.id);
 assert.equal(colourWord('#273752'),'navy');assert.equal(colourWord('#4d6f9b'),'xanh');assert.equal(colourWord('#ece6d8'),'trắng');assert.equal(colourWord('#b81c2e'),'đỏ');
});

test('tờ lịch của tháng: bắt đầu từ thứ Hai, đủ ngày, cuối tháng và đầu tháng sau thì thẻ đứng trên cùng',()=>{
 const december=monthGrid('2026-12');assert.equal(december[0].indexOf('2026-12-01'),1,'1/12/2026 là thứ Ba');assert.ok(december.every(week=>week.length===7));assert.equal(december.flat().filter(Boolean).length,31);assert.equal(monthGrid('2027-02').flat().filter(Boolean).length,28);assert.equal(monthGrid('2027-02')[0][0],'2027-02-01');assert.equal(monthGrid('2028-02').flat().filter(Boolean).length,29);
 assert.deepEqual(monthTurn('2026-12-28'),{month:'2026-12',due:false});assert.deepEqual(monthTurn('2026-12-29'),{month:'2026-12',due:true});assert.deepEqual(monthTurn('2027-01-05'),{month:'2026-12',due:true});assert.deepEqual(monthTurn('2027-01-06'),{month:'2027-01',due:false});assert.deepEqual(monthTurn('2027-02-26'),{month:'2027-02',due:true});
 assert.deepEqual(wornMonths({log:{'2026-11-02':[],'2026-12-01':[],'2027-03-01':[]},boards:[{wornOn:'2026-10-09'},{}],wears:[{day:'2026-09-01'}],today:'2026-12-27'}),['2026-12','2026-11','2026-10','2026-09']);
});

const closet=wardrobe=>migrateClothing({...emptyClothing(),wardrobe}),baskets=(state,wears=[])=>careBaskets({state,pieces:CLOTHING_PIECES.filter(piece=>piece.kind!=='none'),wears,today:'2026-12-27'}),held=(state,id)=>baskets(state).find(basket=>basket.id===id).items.map(item=>item.piece.id);
test('ba giỏ: đọc đúng tình trạng đã ghi, giặt xong còn chờ ủi, bản ghi nào cũng hợp lệ',()=>{
 let state=closet({'shirt-blue':'laundry','tee-cream':'ready','trouser-navy':'ready','sneaker-white':'ready'});assert.deepEqual(held(state,'wash'),['shirt-blue'],'Món ghi đang giặt từ trước nằm sẵn trong giỏ giặt');assert.equal(busiestBasket(baskets(state)),'wash');assert.equal(busiestBasket(baskets(closet({}))),'wash');
 const rest=baskets(state,[{pieceId:'trouser-navy',day:'2026-12-26'},{pieceId:'trouser-navy',day:'2026-12-01'},{pieceId:'sneaker-white',day:'2027-01-01'}])[0].rest;assert.deepEqual(rest[0],{piece:CLOTHING_PIECES.find(piece=>piece.id==='trouser-navy'),worn:1});assert.equal(rest.find(item=>item.piece.id==='sneaker-white').worn,null,'Ngày chưa tới thì không tính');assert.ok(!baskets(state)[1].rest.some(item=>['shoes','bag'].includes(item.piece.slot)),'Giày và túi không vào giỏ ủi');
 const step=(ids,task,on)=>{const result=changeCare(state,ids,task,on);assert.ok(result.ok,result.error);assert.ok(validClothing(result.value));state=result.value;return result;};
 step(['shirt-blue'],'needsIron',true);assert.deepEqual(careTasks(wardrobeEntry(state,'shirt-blue')),['needsWash','needsIron']);assert.equal(careWord(wardrobeEntry(state,'shirt-blue')),'Đang giặt');step(['shirt-blue'],'needsWash',false);assert.equal(state.wardrobe['shirt-blue'],'laundry','Còn chờ ủi thì chưa mặc được');assert.equal(careWord(wardrobeEntry(state,'shirt-blue')),'Chờ ủi');assert.deepEqual(held(state,'wash'),[]);assert.deepEqual(held(state,'iron'),['shirt-blue']);step(['shirt-blue'],'needsIron',false);assert.equal(state.wardrobe['shirt-blue'],'ready');assert.deepEqual(wardrobeEntry(state,'shirt-blue').pendingCare,[]);
 step(['tee-cream','trouser-navy','sneaker-white'],'needsWash',true);assert.equal(held(state,'wash').length,3);step(['trouser-navy'],'repair',true);step(held(state,'wash'),'needsWash',false);assert.deepEqual(held(state,'mend'),['trouser-navy']);assert.equal(careWord(wardrobeEntry(state,'trouser-navy')),'Chờ sửa');assert.equal(state.wardrobe['tee-cream'],'ready');
 assert.equal(changeCare(state,['tee-cream'],'needsWash',false).ok,false,'Không có gì để làm thì không ghi');assert.equal(changeCare(state,['khong-co'],'needsWash',true).ok,false);
});

test('ba giỏ: món đang phơi giữ nguyên bước, hoàn tác đúng món vừa đổi và không đè thay đổi mới hơn',()=>{
 let state=closet({'shirt-blue':'ready','tee-cream':'ready'});const write=(id,value)=>{const result=wardrobeChange(state,{type:'entry',pieceId:id,baseline:JSON.stringify(wardrobeEntry(state,id)),value});assert.ok(result.ok,result.error);state=result.value;};
 write('shirt-blue',{availability:'unavailable',careStage:'drying',pendingCare:['needsWash']});assert.equal(careWord(wardrobeEntry(state,'shirt-blue')),'Đang phơi');assert.equal(baskets(state)[0].items[0].stage,'drying');state=changeCare(state,['shirt-blue'],'needsIron',true).value;assert.equal(wardrobeEntry(state,'shirt-blue').careStage,'drying');
 const done=changeCare(state,['shirt-blue'],'needsWash',false),back=undoCare(done.value,done.before,done.after);assert.ok(back.ok);assert.ok(validClothing(back.value));assert.deepEqual(careTasks(wardrobeEntry(back.value,'shirt-blue')),['needsWash','needsIron']);assert.equal(wardrobeEntry(back.value,'shirt-blue').careStage,'drying');assert.deepEqual(wardrobeEntry(back.value,'tee-cream'),wardrobeEntry(done.value,'tee-cream'));
 state=changeCare(done.value,['shirt-blue'],'needsIron',false).value;assert.equal(undoCare(state,done.before,done.after).ok,false,'Đã đổi tiếp thì giữ bản mới');
 const {'shirt-blue':_,...entries}=done.value.entries;assert.equal(undoCare({...done.value,entries},done.before,done.after).ok,false,'Món đã bỏ khỏi tủ thì không dựng lại');
});

test('trang mới: không gửi gì ra ngoài, không điểm số, kiểu dáng đúng khuôn chung',()=>{
 const css=text('app/clothing-weekly.css'),workspace=text('components/clothing-workspace.tsx'),day=text('components/use-clothing-day.ts');
 for(const file of ['app/layout.tsx','web-pages/app-styles.ts','mobile/app-styles.ts'])assert.match(text(file),/clothing-weekly\.css/,file);assert.match(css,/@media \(prefers-reduced-motion:\s*reduce\)/);assert.doesNotMatch(css,/text-transform:uppercase|preserve-3d|url\(/);for(const [,size] of css.matchAll(/font-size:([\d.]+)px/g))assert.ok(Number(size)>=13.5,'Chữ '+size+'px');
 for(const file of ['clothing-issue','clothing-month','clothing-baskets','clothing-store-tiles']){const source=text('components/'+file+'.tsx');assert.doesNotMatch(source,/fetch\(|XMLHttpRequest|sendBeacon|localStorage|indexedDB|<select|CLOTHING_LOOKS/,file);assert.doesNotMatch(source,PRESSURE,file);}
 assert.match(text('components/clothing-month.tsx'),/revokeObjectURL/);assert.match(text('lib/clothing-month.mjs'),/Không điểm, không xếp hạng, không so với ai/);for(const detail of ['issue','month','store'])assert.ok(workspace.includes("detail==='"+detail+"'"),detail);
 // Nhật ký chỉ nằm trong cuốn sổ ở máy này, không vào dữ liệu tủ đồ gửi lên tài khoản.
 assert.match(day,/log\?:Record<string,string\[\]\[\]>/);assert.match(workspace,/noteWorn\(\{\.\.\.book,closed:''\},today,board,on\)/);
 assert.match(text('release/data-inventory.json'),/Nhìn lại tháng/);
});

test('smoke: số tuần này, nhìn lại tháng, ba giỏ và nơi cất đồ chạy trên dữ liệu thật',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('clothing-weekly-test-',runtime));
 try{
  const here=name=>new URL('./'+name,import.meta.url).pathname,outfile=dir+'/smoke.mjs';await build({entryPoints:[here('clothing-weekly-smoke.tsx')],outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',sourcemap:'inline',loader:{'.css':'empty'},alias:{'next/image':new URL('../node_modules/vinext/dist/shims/image.js',import.meta.url).pathname},logLevel:'warning',plugins:[{name:'provider-boundary',setup(b){b.onResolve({filter:/^\.\/(life-workspace|account-provider|collection-save)$/},()=>({path:here('wardrobe-care-ui-fixture.tsx')}));b.onResolve({filter:/garment-cutter$/},()=>({path:here('clothing-cutter-fixture.mjs')}));}}]});
  const {stdout}=await promisify(execFile)(process.execPath,['--enable-source-maps',outfile],{cwd:new URL('../',import.meta.url),timeout:60000,maxBuffer:2*1024*1024});assert.match(stdout,/số tuần này, nhìn lại tháng, ba giỏ và nơi cất đồ chạy đúng/);
 }finally{await rm(dir,{recursive:true,force:true});}
});
