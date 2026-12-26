// Khám phá: phần bên trong từng bài (content/explore-finds.ts), các phép tính, bộ ghép, dấu đã đánh và kiểu dáng của túi chủ đề.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import postcss from 'postcss';
import {EXPLORE_EDITORIAL,EXPLORE_PODCASTS,EXPLORE_VIDEOS} from '../content/explore-catalog.ts';
import {FINDS,TOPIC_ROOMS} from '../content/explore-finds.ts';
import {MEDIA} from '../content/explore-media.ts';
import {MINI_APP_DIRECTORY} from '../content/mini-app-directory.ts';
import {MOOD_HELPLINES} from '../content/mood-catalog.ts';
import {libraryArticle} from '../content/library-articles.ts';
import {GUIDES} from '../content/guides.ts';
import {EXPLORE_TOPICS} from '../lib/explore-topics.ts';
import {DISCOVERY_ENTRY_IDS} from '../lib/explore-feed.mjs';
import {BAG_ITEMS} from '../lib/explore-bags.ts';
import {formOf,tidy} from '../lib/explore-finds.ts';
import {COMBINES} from '../lib/explore-combines.ts';
import {CALCS,clock,fieldText,minimumPay,payOff,renterPower,runCalc,shortBig,shortDong,splitRent,startValues} from '../lib/explore-calcs.ts';
import {EVN_TIERS} from '../lib/home-more.ts';
import {INSURANCE_CAP} from '../lib/money-long.ts';
import {readTicks,writeTicks} from '../lib/explore-ticks.ts';

const at=path=>new URL('../'+path,import.meta.url),read=path=>readFileSync(at(path),'utf8'),css=read('app/explore-finds.css'),TODAY='2026-12-26';
const media=[...EXPLORE_VIDEOS,...EXPLORE_PODCASTS],blocks=Object.entries(FINDS).flatMap(([id,find])=>find.blocks.map(block=>({id,block})));
/** Mọi câu chữ người dùng đọc được trong một bài. */
const words=value=>typeof value==='string'?[value]:Array.isArray(value)?value.flatMap(words):value&&typeof value==='object'?Object.entries(value).filter(([key])=>!['type','kind','look','tool','read','art','image','calc','combine'].includes(key)).flatMap(([,item])=>words(item)):[];

test('bài nào cũng có phần bên trong, ba điều để nhớ, hình thật, công cụ thật và lưu được',()=>{
 assert.deepEqual(Object.keys(FINDS).sort(),EXPLORE_EDITORIAL.map(item=>item.id).sort());
 const apps=new Set(MINI_APP_DIRECTORY.map(app=>app.id)),ids=[...EXPLORE_EDITORIAL,...media].map(item=>item.id);
 assert.equal(new Set(ids).size,ids.length);for(const id of ids)assert.ok(DISCOVERY_ENTRY_IDS.includes(id),id+' phải nằm trong danh sách được lưu');assert.equal(new Set(DISCOVERY_ENTRY_IDS).size,DISCOVERY_ENTRY_IDS.length);
 for(const item of EXPLORE_EDITORIAL){
  const find=FINDS[item.id];assert.ok(find.blocks.length>=1,item.id);assert.equal(item.steps.length,3,item.id);assert.ok(item.title.length<=48,item.title);assert.ok(item.intro.length<=130,item.id+': '+item.intro.length);
  for(const image of [item.image,find.art].filter(Boolean))assert.ok(existsSync(at('public'+image)),image);
  assert.ok(apps.has(item.tool),item.id+' → '+item.tool);assert.ok(item.cta.length<=30,item.cta);
  if(find.read)assert.ok(libraryArticle(find.read),item.id+' → '+find.read);
  for(const [name,href] of find.sources||[]){assert.ok(name.length>8,href);assert.equal(new URL(href).protocol,'https:',href);}
  assert.notEqual(formOf(find).use,'');
 }
 for(const item of media){assert.ok(apps.has(item.tool||'today'),item.id);assert.equal(new URL(item.source).protocol,'https:');assert.ok(existsSync(at('public'+item.image)),item.image);assert.match(item.youtube||item.spotify,/^[\w-]{11}$|^\w{22}$/,item.id);assert.ok(Number.isInteger(item.minutes)&&item.minutes>0&&item.minutes<90,item.id+' phải ghi độ dài');}
 assert.equal(new Set(media.map(item=>item.youtube||item.spotify)).size,media.length);
 for(const item of EXPLORE_PODCASTS)assert.ok(!item.source.includes(item.spotify),item.id+': trang của kênh, không phải trang của tập này');
});

test('mỗi túi chủ đề có một món dùng được ngay ở đầu, thẻ xếp kín hàng, bài Thư viện có thật',()=>{
 assert.deepEqual(Object.keys(TOPIC_ROOMS).sort(),EXPLORE_TOPICS.map(topic=>topic.name).sort());
 for(const [topic,room] of Object.entries(TOPIC_ROOMS)){
  const reads=EXPLORE_EDITORIAL.filter(item=>item.topic===topic),hero=reads.find(item=>item.id===room.hero);assert.ok(hero,topic);
  assert.ok(['calc','combine','flip','timer','breath','messages'].includes(FINDS[hero.id].blocks[0].type),topic+': món đầu phải bấm được ngay');
  const half=reads.filter(item=>item!==hero&&!FINDS[item.id].wide).length;assert.equal(half%2,0,topic+': '+half+' thẻ nửa hàng, hàng cuối sẽ hụt một ô');
  assert.ok(room.read.length>=2);assert.equal(new Set(room.read).size,room.read.length);for(const id of room.read)assert.equal(libraryArticle(id)?.id,id);
  for(const id of room.guides||[])assert.ok(GUIDES.some(guide=>guide.id===id),topic+' → '+id);
  for(const id of room.also||[]){const near=BAG_ITEMS.find(item=>item.id===id);assert.ok(near,topic+' → '+id);assert.notEqual(near.topic,topic,id+' đã nằm sẵn trong túi');}
 }
});

test('khối nào cũng đủ dữ liệu: đáp án nằm trong các lựa chọn, tin nhắn đủ mọi giọng, giờ cộng đúng với mặt thẻ',()=>{
 for(const {id,block} of blocks)switch(block.type){
  case 'calc':assert.ok(CALCS[block.calc],id);break;
  case 'combine':assert.ok(COMBINES[block.combine],id);break;
  case 'flip':assert.ok(block.cards.length>=4&&block.answers.length>=2,id);for(const card of block.cards){assert.ok(card.right in block.answers,id+': '+card.say);assert.ok(card.say.length<=130&&card.why.length<=160,id+': '+card.why.length);}for(const [index] of block.answers.entries())assert.ok(block.cards.some(card=>card.right===index),id+': có thẻ cho mỗi đáp án');break;
  case 'tick':{const all=block.groups.flatMap(group=>group.items);assert.equal(new Set(all).size,all.length,id);assert.ok(all.length>=5,id);break;}
  case 'timer':for(const step of block.steps)assert.ok(step.seconds>0&&step.text,id);break;
  case 'messages':for(const group of block.cases)assert.equal(group.texts.length,block.tones.length,id+': '+group.name);break;
  case 'choose':for(const option of block.options)assert.ok(option.head&&(option.text||option.steps?.length),id+': '+option.name);break;
  case 'tally':assert.equal(block.asks.length%2,1,'số câu lẻ thì luôn nghiêng về một bên');break;
  case 'bars':for(const row of block.rows)assert.ok(row.part>0&&row.part<=1,id);break;
  default:
 }
 const total=id=>{const seconds=FINDS[id].blocks[0].steps.reduce((sum,step)=>sum+step.seconds,0);return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');};
 for(const id of ['editorial:ten-minute-rescue','editorial:one-corner','editorial:sunday-twenty','editorial:desk-stretch'])assert.equal(FINDS[id].cover.big,total(id),id);
 for(const [id,count] of [['editorial:room-viewing',15],['editorial:first-week-rules',10],['editorial:before-deposit',8],['editorial:move-in-photos',12],['editorial:pantry-12',12],['editorial:lock-up-home',12],['editorial:contract-lines',9]])assert.equal(FINDS[id].blocks[0].groups.flatMap(group=>group.items).length,count,id+' đúng với con số trên tên bài');
 assert.equal(FINDS['editorial:seven-questions'].blocks[0].rows.length,7);assert.equal(FINDS['editorial:first-messages'].blocks[0].cases.length,6);assert.equal(FINDS['editorial:interview-answers'].blocks[0].cases.length,6,'Phỏng vấn: sáu câu');assert.equal(FINDS['editorial:medicine-mix'].blocks[0].rows.length,3,'Ba kiểu uống thuốc');
});

test('số điện thoại khẩn cấp và hỗ trợ khớp với nơi app đang dùng chung',()=>{
 const known=new Map([...MOOD_HELPLINES.map(item=>[item.display,item.tel]),['113','113'],['114','114'],['115','115'],['112','112'],['156','156']]);let calls=0;
 for(const {id,block} of blocks)if(block.type==='facts')for(const row of block.rows)if(row.tel){calls++;assert.equal(known.get(row.big),row.tel,id+': '+row.big);}
 assert.ok(calls>=8);assert.deepEqual(FINDS['editorial:two-weeks'].blocks.find(block=>block.type==='facts').rows.map(row=>row.tel),['115','0963061414','111']);
 assert.ok(FINDS['editorial:what-to-say'].blocks.some(block=>block.type==='text'&&/hỏi thẳng/.test(block.text)&&/115/.test(block.text)&&/096 306 1414/.test(block.text)));
});

test('chữ gọn, đúng giọng app: không trò chơi, không gạch dài, không hứa hẹn, không chê người đọc',()=>{
 const all=[...EXPLORE_EDITORIAL,...media,...Object.values(FINDS),...Object.values(MEDIA)].flatMap(words);assert.ok(all.length>900);
 for(const text of all){
  if(/^https?:|^\/|^[\w-]+:[\w-]+$/.test(text))continue;
  assert.doesNotMatch(text,/[Tt]rò chơi|[Mm]ini ?game|Ghép đôi|trúng thưởng|cá cược|điểm thưởng/,text);assert.doesNotMatch(text,/—|\s-\s/,text);assert.doesNotMatch(text,/\s{2,}|\s[,.;:!?](?!\S*…)/,text);
  assert.doesNotMatch(text,/chữa khỏi|cam kết|đảm bảo 100|lười biếng|vô kỷ luật/i,text);
 }
 assert.equal(tidy('Tủ còn gì, ghép thành một chảo'),'Tủ còn gì, ghép thành một\u00a0chảo');assert.equal(tidy('Thở cùng'),'Thở cùng');
});

test('các phép tính ra đúng số, ở mức cho sẵn và ở những mức khó',()=>{
 const start=id=>runCalc(id,startValues(CALCS[id]),TODAY),run=(id,values)=>runCalc(id,{...startValues(CALCS[id]),...values},TODAY);
 assert.deepEqual(Object.fromEntries(Object.keys(CALCS).map(id=>[id,start(id).big])),{cook:'433.000đ',leftover:'Cất được',power:'217.464đ',hours:'21 giờ',runway:'2 tháng 25 ngày',card:'7 năm 5 tháng',salary:'17.780.000đ',split:'3.346.000đ',bedtime:'22:45',screen:'76 ngày',moveout:'18.000.000đ',lixi:'1.900.000đ',tetbonus:'130.000đ',tetfood:'3 ngày',shift:'2.500đ',trial:'8.500.000đ',overtime:'216.000đ',quit:'25/1/2027',caffeine:'230 mg'});
 // Kéo hay gõ kiểu gì cũng không vỡ: thử mọi mốc của từng ô, kể cả 0.
 for(const [id,calc] of Object.entries(CALCS))for(const field of calc.fields){
  const tries=field.kind==='pick'?field.options.map(([value])=>value):field.kind==='count'?[field.min,field.max]:field.kind==='time'?field.stops:[0,1,...field.stops];
  for(const value of tries){const answer=run(id,{[field.key]:value}),text=JSON.stringify(answer);assert.doesNotMatch(text,/NaN|Infinity|undefined|null/,`${id} ${field.key}=${value}`);assert.ok(answer.big&&answer.lead&&answer.say,id);for(const row of answer.rows||[])assert.ok(row.part===undefined||row.part>=0&&row.part<=1.0001,`${id} ${row.name} ${row.part}`);assert.ok(fieldText(field,value),id);}
  assert.ok(field.kind==='pick'?field.options.some(([value])=>value===field.start):field.kind==='count'?field.start>=field.min&&field.start<=field.max:field.stops.includes(field.start),id+' '+field.key);
 }
 // Đồ ăn: quá 2 giờ, qua đêm, hoặc quá 1 giờ khi trời nóng thì bỏ.
 assert.deepEqual([0,1,2,3].map(time=>[run('leftover',{time,hot:0}).big,run('leftover',{time,hot:1}).big]),[['Cất được','Cất được'],['Cất được','Nên bỏ'],['Nên bỏ','Nên bỏ'],['Nên bỏ','Nên bỏ']]);
 // Điện: 4 người tính đúng như một hộ; 2 người thì mỗi bậc rộng một nửa; chưa khai thì theo giá bậc 3.
 const home=kwh=>{let from=0,sum=0;for(const tier of EVN_TIERS){sum+=Math.max(0,Math.min(kwh,tier.upTo)-from)*tier.price;from=tier.upTo;}return sum;};
 for(const kwh of [50,150,320,900])assert.ok(Math.abs(renterPower(kwh,4,true)-home(kwh))<1e-6,kwh);assert.ok(Math.abs(renterPower(150,2,true)-home(300)/2)<1e-6);assert.equal(renterPower(80,1,false),80*EVN_TIERS[2].price);
 assert.equal(run('power',{price:2000}).lead,'Đúng giá khoảng');
 // Nợ thẻ: trả tối thiểu lâu hơn và tốn lãi hơn trả đều; trả không đủ lãi thì nói thẳng.
 const least=payOff(10_000_000,30,minimumPay),even=payOff(10_000_000,30,()=>1_000_000);assert.deepEqual([least.months,even.months],[89,12]);assert.ok(least.interest>even.interest*4);assert.equal(payOff(10_000_000,30,()=>200_000),null);assert.match(run('card',{pay:200_000}).say,/chưa đủ tiền lãi/);
 // Tiền nhà: cộng lại luôn đúng bằng số phải trả.
 for(const areas of [[16,10],[16,10,9],[20,20,20],[7,31,4]])for(const rent of [5_000_000,6_000_000,7_350_000])assert.equal(splitRent(rent,areas).reduce((sum,share)=>sum+share,0),rent);assert.deepEqual(splitRent(6_000_000,[16,10]),[3_346_000,2_654_000]);assert.equal(run('split',{rooms:3}).rows.length,3);
 assert.deepEqual([clock(390),clock(-75),clock(1440)],['06:30','22:45','00:00']);assert.deepEqual([shortDong(45_000),shortDong(850_000),shortDong(1_250_000)],['45K','850K','1,25 triệu']);
 assert.deepEqual(['433.000đ','17.780.000đ','7 năm 5 tháng','21 giờ'].map(shortBig),['433K','17,8 triệu','Hơn 7 năm','21 giờ']);
});

test('đi làm: lương ca đổi đúng ngày 1/1/2027, làm đêm, làm lễ, làm thêm giờ, thử việc và báo nghỉ theo luật',()=>{
 const run=(id,values,day=TODAY)=>runCalc(id,{...startValues(CALCS[id]),...values},day),rows=answer=>Object.fromEntries(answer.rows.map(row=>[row.name,row.value]));
 // Vùng I: 25.500đ tới hết 31/12/2026, 27.400đ từ 1/1/2027.
 assert.equal(run('shift',{},'2026-12-31').big,'2.500đ');assert.equal(run('shift',{},'2027-01-01').big,'12.000đ');assert.equal(run('shift',{rate:27_400},'2027-01-01').lead,'Ca này bạn được');assert.match(run('shift',{rate:27_400},'2027-01-01').say,/đúng mức thấp nhất/);
 assert.match(CALCS.shift.note('2026-12-31',startValues(CALCS.shift)),/25\.500đ một giờ\. Từ 1\/1\/2027 là 27\.400đ/);assert.match(CALCS.shift.note('2027-01-01',startValues(CALCS.shift)),/Vùng I từ 1\/1\/2027: 27\.400đ một giờ\. Dành/);
 for(const [zone,least] of [[0,'27.400đ'],[1,'24.400đ'],[2,'21.400đ'],[3,'19.400đ']])assert.match(CALCS.shift.note('2027-01-01',{zone}),new RegExp(least.replace('.','\\.')),'vùng '+zone);
 // Ngày lễ trả ba lần, giờ sau 22 giờ thêm 30% (ngày lễ thêm 90%).
 assert.equal(run('shift',{rate:30_000,hours:4,day:1}).big,'360.000đ');assert.equal(run('shift',{rate:30_000,hours:4,late:2}).big,'138.000đ');assert.equal(run('shift',{rate:30_000,hours:4,late:9}).big,run('shift',{rate:30_000,hours:4,late:4}).big,'giờ đêm không vượt quá cả ca');
 // Làm thêm: 150%, 200%, 300% của giờ thường; chia cho 208 giờ một tháng.
 for(const [day,times] of [[0,1.5],[1,2],[2,3]])assert.equal(rows(run('overtime',{pay:20_800_000,hours:2,day}))['Đúng luật'],(200_000*times).toLocaleString('vi-VN')+'đ');
 assert.equal(run('overtime',{pay:20_800_000,hours:2,late:2}).big,'400.000đ','cả hai giờ sau 22 giờ, không làm thêm ban ngày: 200%');assert.equal(run('overtime',{pay:20_800_000,hours:4,late:2}).big,'720.000đ','có làm thêm ban ngày trước đó: 210%');
 assert.deepEqual([60,30,6,180].map(job=>/(\d+) ngày/.exec(run('trial',{job}).say)[1]),['60','30','6','180']);assert.equal(run('trial',{pay:12_000_000}).big,'10.200.000đ');
 // Báo nghỉ: 45, 30 ngày theo lịch; hợp đồng dưới một năm thì 3 ngày làm việc, nhảy qua cuối tuần; đang thử việc thì nghỉ được ngay.
 assert.deepEqual([45,30,3,0].map(kind=>run('quit',{kind}).big),['9/2/2027','25/1/2027','30/12/2026','26/12/2026']);assert.equal(run('quit',{kind:3},'2027-01-07').big,'12/1/2027');
 // Lương gross trên mức trần: bảo hiểm xã hội và y tế không tăng nữa, thất nghiệp vẫn 1%.
 assert.equal(rows(run('salary',{gross:100_000_000}))['Bảo hiểm'],Math.round(INSURANCE_CAP*.095+1_000_000).toLocaleString('vi-VN')+'đ');assert.equal(rows(run('salary',{gross:20_000_000}))['Bảo hiểm'],'2.100.000đ');
});

test('Tết và sức khoẻ: con số dè dặt, vượt mốc thì nói rõ',()=>{
 const run=(id,values)=>runCalc(id,{...startValues(CALCS[id]),...values},TODAY);
 assert.equal(run('lixi',{kids:0,elders:0}).big,'0đ');assert.equal(run('lixi',{income:0}).say,'Nhập số tiền về tay để so với lương.');assert.equal(run('lixi',{kids:20,each:200_000}).care,true);
 assert.equal(run('tetbonus',{go:30_000_000}).lead,'Đang thiếu');assert.equal(run('tetbonus',{have:20_000_000,go:0,bills:0,days:10,keep:0}).big,'2.000.000đ');
 assert.deepEqual([0,1,2,3].map(dish=>[0,1,2].map(place=>run('tetfood',{dish,place}).big)),[['3 ngày','10 ngày','20 ngày'],['2 ngày','4 đến 6 ngày','10 ngày'],['2 giờ','3 đến 4 ngày','2 tháng'],['2 giờ','3 đến 4 ngày','Không hợp']]);
 for(const top of [400,200,150]){assert.equal(run('caffeine',{coffee:0,tea:0,top}).care,false);assert.equal(run('caffeine',{coffee:8,top}).care,true);assert.match(run('caffeine',{coffee:8,top}).say,new RegExp('Vượt mốc '+top+' mg'));}
});

test('ghép kiểu nào cũng ra một món nấu được và một câu hẹn đọc được',()=>{
 const titles=new Set(),pan=COMBINES.pan;
 for(const [a] of pan.groups[0].options.entries())for(const [b] of pan.groups[1].options.entries())for(const [c] of pan.groups[2].options.entries()){const dish=pan.run([a,b,c]);titles.add(dish.title);assert.equal(dish.steps.length,3);assert.match(dish.meta,/^\d+ phút, một cái chảo$/);assert.ok(Number.parseInt(dish.meta)<=20,dish.title);assert.doesNotMatch(JSON.stringify(dish),/undefined/);}
 assert.equal(titles.size,100);assert.match(pan.run([1,3,4]).steps[2],/^Thái lát dưa leo/,'rau ăn sống xếp sau cùng');
 const promise=COMBINES.promise,lines=promise.groups[0].options.flatMap((_,when)=>promise.groups[1].options.map((_,act)=>promise.run([when,act]).copy));assert.equal(new Set(lines).size,lines.length);for(const line of lines)assert.match(line,/^\p{Lu}.*, mình sẽ .+\.$/u);
});

test('dấu đã đánh nằm trên máy: nhớ đúng bài, danh sách theo ngày tự trống khi sang ngày mới, dữ liệu hỏng không làm vỡ',()=>{
 const kept=new Map();globalThis.localStorage={getItem:key=>kept.get(key)??null,setItem:(key,value)=>{kept.set(key,String(value));},removeItem:key=>{kept.delete(key);}};
 try{
  writeTicks('a',['Gạo','Trứng']);writeTicks('b',['Sáng'],'2026-12-26');assert.deepEqual(readTicks('a'),['Gạo','Trứng']);assert.deepEqual(readTicks('b','2026-12-26'),['Sáng']);assert.deepEqual(readTicks('b','2026-12-27'),[]);assert.deepEqual(readTicks('c'),[]);
  writeTicks('n',['Khám răng'],'2026');assert.deepEqual(readTicks('n','2026'),['Khám răng']);assert.deepEqual(readTicks('n','2027'),[],'sang năm mới thì danh sách theo năm tự trống');writeTicks('n',[],'2027');
  for(const id of ['editorial:yearly-checks','editorial:lock-up-home'])assert.ok(FINDS[id].blocks.find(block=>block.type==='tick').yearly,id+': mỗi năm đánh dấu lại từ đầu');
  writeTicks('a',[]);assert.deepEqual(readTicks('a'),[]);assert.deepEqual(Object.keys(JSON.parse(kept.get('ttl-explore-ticks'))),['b'],'bỏ hết dấu thì không giữ lại gì');
  for(const broken of ['{','[]','null','{"a":{"items":"x"}}','{"a":{"items":[1,"Gạo"]}}']){kept.set('ttl-explore-ticks',broken);assert.deepEqual(readTicks('a'),broken.includes('[1')?['Gạo']:[]);}
  localStorage.setItem=()=>{throw Error('hết chỗ');};assert.doesNotThrow(()=>writeTicks('a',['Gạo']));
 }finally{delete globalThis.localStorage;}
});

test('nhân vật nhẹ, cùng cỡ, hình nào cũng có bài, video hay podcast dùng',()=>{
 const dir=at('public/explore-finds/'),files=readdirSync(dir),used=new Set([...[...EXPLORE_EDITORIAL,...media].map(item=>item.image),...Object.values(FINDS).map(find=>find.art)].filter(image=>image?.startsWith('/explore-finds/')).map(image=>image.split('/').at(-1)));
 assert.deepEqual(files.sort(),[...used].sort());let total=0;
 for(const name of files){const size=statSync(new URL(name,dir)).size,head=readFileSync(new URL(name,dir));total+=size;assert.ok(size<24_000,name+' '+size);assert.equal(head.toString('latin1',12,16),'VP8X',name+' phải có nền trong');assert.deepEqual([head.readUIntLE(24,3)+1,head.readUIntLE(27,3)+1],[400,400],name);}
 assert.ok(total<1_500_000,'cả thư mục '+total);assert.equal(new Set(BAG_ITEMS.map(item=>item.art)).size,BAG_ITEMS.length,'mỗi món một nhân vật riêng');
});

const rules=[];postcss.parse(css).walkRules(rule=>{if(rule.parent.type!=='atrule'||!/keyframes/.test(rule.parent.name))rules.push(rule);});
test('kiểu dáng: chỉ đụng phần của mình, nạp ngay sau túi mù ở cả ba nơi, nút đủ to, chữ đủ đọc',()=>{
 for(const rule of rules)for(const part of rule.selectors)assert.match(part,/\.ef(?![a-z])|\.ef-|\/explore-finds\//,part);
 for(const [file,line] of [['app/layout.tsx','import "./explore-bags.css";\nimport "./explore-finds.css";'],['web-pages/app-styles.ts','import "../app/explore-bags.css";\nimport "../app/explore-finds.css";'],['mobile/app-styles.ts',"import '../app/explore-bags.css';\nimport '../app/explore-finds.css';"]])assert.ok(read(file).includes(line),file);
 for(const [,size] of css.matchAll(/font-size:([\d.]+)rem/g))assert.ok(Number(size)*16>=12.5,'chữ '+size+'rem');
 const rule=name=>rules.filter(item=>item.selectors.includes(name)).map(String).join('\n');
 for(const name of ['.ef-chips button','.ef-btn','.ef-tones button','.ef-more','.ef-deep','.ef-lane>header>button','.ef-shelf button'])assert.ok(Number(/min-height:(\d+)px/.exec(rule(name))?.[1])>=44,name);
 // iPhone: ô gõ số từ 17px để máy không tự phóng to; xuống dòng cân chữ (text-wrap:balance) cắt sai tiếng Việt ở Safari 17–18; lật thẻ không dựa vào lớp 3D.
 assert.ok(Number(/font-size:([\d.]+)rem/.exec(rule('.iphone-shell .ef .ef-type>input[type="text"]'))[1])*16>=17);assert.doesNotMatch(css+read('app/explore-bags.css').replace(/\/\*[\s\S]*?\*\//g,''),/text-wrap:\s*balance/);assert.doesNotMatch(css.replace(/\/\*[\s\S]*?\*\//g,''),/preserve-3d|backface-visibility/);
 // Trên thẻ, hình đi sau chữ trong cùng một dòng chảy nên không bao giờ nằm dưới chữ; chỉ thẻ hết bề ngang mới đặt hình sang cột riêng.
 assert.match(rule('.ef-cover'),/flex-direction:column/);assert.doesNotMatch(rule('.ef-cover>img'),/position:absolute/);assert.match(rule('.ef-card[data-wide] .ef-cover'),/padding-right:calc\(var\(--wide-art\)/);
});

test('màu của bảng và thẻ theo đúng màu của túi chủ đề, sáng lẫn tối; hình đứng cột riêng cạnh tên bài',()=>{
 const bags=postcss.parse(read('app/explore-bags.css')),list=[];bags.walkRules(rule=>{list.push(rule);});
 for(const {tone} of EXPLORE_TOPICS)for(const dark of [false,true]){const own=list.filter(rule=>rule.selector.includes(`.eb[data-room="${tone}"]`)&&rule.selector.includes('[data-theme="dark"]')===dark&&rule.nodes.some(node=>node.prop==='--eb-strong'));assert.equal(own.length,1,tone);for(const place of [`.eb-panel[data-tone="${tone}"]`,`.eb-tint[data-tone="${tone}"]`])assert.ok(own[0].selector.includes(place),place+(dark?' (tối)':''));}
 const header=list.filter(rule=>/\.eb-panel>header:has\(>\.ex-panel-art\)$/.test(rule.selector)&&rule.parent.type==='root').map(String).join('\n'),art=list.filter(rule=>rule.selector==='.eb-panel>header>.ex-panel-art').map(String).join('\n');
 assert.match(header,/grid-template-columns:minmax\(0,1fr\) var\(--art\)/);assert.match(header,/align-items:center/);assert.match(art,/position:relative/);assert.match(art,/width:var\(--art\)/);
});

test('mở thật từng túi chủ đề và cả bảng của mọi bài, bấm thử các khối',async()=>{
 const runtime=at('.sites-runtime/');await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('explore-finds-test-',runtime));
 const stubs={'firebase-client':'export const browserAuth=async()=>null, observeIdentity=async()=>()=>{}, logoutIdentity=async()=>{}, authErrorMessage=e=>String(e);','music-provider':'export const useMusic=()=>({playing:false,togglePlay(){}});'};
 try{
  const file=dir+'/smoke.mjs';
  await build({entryPoints:[at('tests/explore-finds-ui-smoke.tsx').pathname],outfile:file,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning',plugins:[{name:'stubs',setup(b){b.onResolve({filter:/(firebase-client|music-provider)$/},args=>({path:args.path.split('/').at(-1),namespace:'stubs'}));b.onLoad({filter:/.*/,namespace:'stubs'},args=>({contents:stubs[args.path],loader:'js'}));}}]});
  const result=await promisify(execFile)(process.execPath,[file],{maxBuffer:4e6});console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});
