import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import {CLOTHING_OCCASIONS,CLOTHING_PALETTES,CLOTHING_PIECES} from '../content/clothing-catalog.ts';
import {CLOTHING_RESCUE,RESCUE_MINUTES,RESCUE_NAM,rescuePicture,rescueProblem,rescueWay} from '../content/clothing-rescue.ts';
import {CLOTHING_EVENTS,CLOTHING_EVENT_IDS,boardWhen,clothingEvent} from '../lib/clothing-events.mjs';
import {TET_CLIMATE,TET_EVENTS,TET_FEELS,tetClimate,tetDay,tetSeason} from '../lib/clothing-tet.mjs';
import {tetTasks,tetTrip,tetWhen} from '../lib/clothing-tet-plan.mjs';
import {SORT_ROUND,fixNote,sortFacts,sortFixes,sortQueue} from '../lib/clothing-sort.mjs';
import {GROUP_KINDS,GROUP_PALETTES,closetShades,dealShades,groupOutfits,groupPanels,groupPeople,groupRows,groupShades,shadeLine} from '../lib/clothing-group.mjs';
import {planWeek,reachOf} from '../lib/clothing-plan.mjs';
import {clothingHistory,garmentTone,garmentTraits,suggestOutfits} from '../lib/clothing-match.mjs';
import {dayAfter,emptyDayBook,readDayBook} from '../lib/clothing-day.mjs';
import {CLOTHING_WEATHER} from '../lib/clothing-records.mjs';
import {effectiveClothing} from '../lib/clothing-os.mjs';
import {isAoDai} from '../lib/clothing-kinds.mjs';
import {toneGap} from '../lib/clothing-fit.mjs';
import {wearerLooks,wearerPieces} from '../lib/clothing-wearer.mjs';
import {WEATHER_CITIES} from '../lib/widget-weather.mjs';

const text=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8'),TODAY='2026-12-27',SEASON=tetSeason(TODAY),OCC=CLOTHING_OCCASIONS.map(item=>item.id);
const CLOSET={nam:['ao-dai-navy','tee-white','tee-black','shirt-blue','shirt-white','polo-navy','jean-blue','trouser-charcoal','trouser-khaki','sneaker-white','loafer-black','overshirt-navy','crossbody-black','backpack-black'],nu:['ao-dai-red','tee-white','tee-butter','shirt-pink','shirt-blue','dress-blue','dress-rose','trouser-navy','skirt-charcoal','jean-blue','sneaker-white','loafer-black','heel-cream','overshirt-cream','bag-burgundy','tote-black']};
const ready=ids=>Object.fromEntries(ids.map(id=>[id,'ready'])),side=(who,wardrobe=ready(CLOSET[who]))=>({catalog:wearerPieces(CLOTHING_PIECES,who),looks:wearerLooks(who),wardrobe,who}),parts=(selection,catalog=CLOTHING_PIECES)=>effectiveClothing(selection,catalog);
const lay=(who,place,wardrobe)=>{const base=side(who,wardrobe),slots=SEASON.days.map(day=>({...tetWhen(day),day:day.day})),{chosen,empty}=planWeek({slots,boards:[],catalog:base.catalog,pick:(slot,taken,spent)=>suggestOutfits({...base,occasion:slot.occasion,event:slot.event,sky:tetClimate(place,!!slot.event?.late),day:slot.day,boards:taken,spent,limit:14})});return {base,empty,chosen,boards:chosen.map(slot=>({day:slot.day,name:slot.title,selection:slot.selection,event:slot.event.id,occasion:slot.occasion}))};};

test('mùa Tết: đúng ngày mùng 1 từng năm, bảy ngày có tên âm lịch, hết mùng 5 thì chờ năm sau',()=>{
 for(const [today,first] of [['2024-12-20','2025-01-29'],['2026-01-10','2026-02-17'],[TODAY,'2027-02-06'],['2027-12-30','2028-01-26'],['2029-01-15','2029-02-13'],['2030-01-01','2030-02-02']])assert.equal(tetSeason(today).first,first,today);
 assert.equal(SEASON.left,41);assert.equal(SEASON.open,true);assert.equal(tetSeason('2026-10-01').open,false,'Còn xa thì chưa nhắc');assert.equal(tetSeason('2026-12-22').open,false);assert.equal(tetSeason('2026-12-23').open,true);
 assert.deepEqual(SEASON.days.map(day=>[day.day,day.label,day.event]),[['2027-02-04','28 Chạp','tet-don'],['2027-02-05','29 Chạp','tet-giao-thua'],['2027-02-06','Mùng 1','tet-chuc'],['2027-02-07','Mùng 2','tet-ngoai'],['2027-02-08','Mùng 3','tet-thay'],['2027-02-09','Mùng 4','tet-xuan'],['2027-02-10','Mùng 5','tet-ban']]);
 assert.equal(tetSeason('2027-02-10').left,-4);assert.equal(tetSeason('2027-02-10').open,true);assert.equal(tetSeason('2027-02-11').year,2028);const long=tetSeason('2026-01-10').days;assert.equal(long.at(-6).event,'tet-giao-thua','Giao thừa luôn là ngày cuối tháng Chạp');
 assert.equal(tetDay('2027-02-06').label,'Mùng 1');assert.equal(tetDay('2027-02-03'),null);assert.equal(tetDay('2027-02-11'),null);
});

test('việc ngày Tết là dịp đủ phần như năm dịp đã có, mà không chen vào danh sách dịp thường ngày',()=>{
 assert.equal(CLOTHING_EVENTS.length,5);assert.equal(new Set(TET_EVENTS.map(event=>event.id)).size,9);
 for(const event of TET_EVENTS){assert.equal(clothingEvent(event.id),event);assert.ok(CLOTHING_EVENT_IDS.includes(event.id));assert.ok(OCC.includes(event.base),event.id);assert.equal(event.checks.length,3);for(const who of ['nam','nu']){assert.equal(event.should[who].length,3);assert.ok(event.avoid[who].length>=2);}for(const source of event.sources)assert.match(source.url,/^https:\/\//);assert.ok(event.title.length<=14,event.title);assert.equal(boardWhen({occasion:event.base,event:event.id}),event.title);}
 assert.equal(reachOf(clothingEvent('tet-chuc')),6,'Các ngày Tết liền nhau nên né lặp cả tuần');assert.equal(reachOf(clothingEvent('dam-cuoi')),1);assert.equal(reachOf(null),6);
 for(const [id] of Object.entries(WEATHER_CITIES))assert.ok(TET_CLIMATE[id],id+' có mức nhiệt tháng Hai');assert.deepEqual(tetClimate('ha-noi'),{t:21,rain:false});assert.equal(tetClimate('ha-noi',true).t,17,'Nửa đêm thì lạnh hơn');for(const {id,t} of TET_FEELS)assert.equal(tetClimate(id).t,t);
});

test('lịch Tết: ngày nào cũng có bộ, mùng 1 mặc áo dài nếu có, dọn nhà thì không, thăm hỏi thì không mặc đồ ngắn',()=>{
 for(const who of ['nam','nu'])for(const place of ['ha-noi','ho-chi-minh'])for(const wardrobe of [undefined,ready(wearerPieces(CLOTHING_PIECES,who).filter(piece=>piece.kind!=='none').map(piece=>piece.id))]){
  const {chosen,empty}=lay(who,place,wardrobe),note=who+' '+place+(wardrobe?' đủ món':'');assert.equal(chosen.length,7,note);assert.equal(empty.length,0);
  for(const [index,slot] of chosen.entries()){const worn=parts(slot.selection),types=worn.map(piece=>garmentTraits(piece).type);assert.ok(worn.length>=2,note);if(index)assert.notEqual(slot.selection.top,chosen[index-1].selection.top,note+' '+slot.day);if(['tet-chuc','tet-ngoai','tet-thay','tet-giao-thua'].includes(slot.event.id))assert.ok(!types.includes('shorts'),note+' '+slot.title);if(['tet-don','tet-ban'].includes(slot.event.id))assert.ok(!worn.some(isAoDai),note+' '+slot.title);}
  if(!wardrobe)assert.ok(parts(chosen[2].selection).some(isAoDai),note+': '+chosen[2].title);
 }
});

test('đổi việc của một ngày Tết: ghi chú của người dùng đứng trước, rồi tới bộ đã hẹn, rồi việc hay làm',()=>{
 const third=SEASON.days[4];assert.equal(tetWhen(third).event.id,'tet-thay');assert.equal(tetWhen(third,{o:'Hẹn gặp',e:'le-chua'}).event.id,'le-chua');assert.deepEqual(tetWhen(third,{r:1}).rest,true);
 assert.equal(tetWhen(third,{},{event:'tet-ban',occasion:'Đi chơi'}).event.id,'tet-ban');assert.equal(tetWhen(third,{},{occasion:'Hẹn gặp'}).event.id,'tet-thay','Bộ tự phối cho đúng buổi thì vẫn là việc của ngày đó');assert.equal(tetWhen(third,{},{occasion:'Đi làm'}).event,null);
});

test('việc nên xong trước Tết: tối đa năm việc, đọc từ chính lịch đã xếp',()=>{
 for(const who of ['nam','nu']){
  const {base,boards}=lay(who,'ha-noi'),history=clothingHistory({boards:[],wears:[{pieceId:'shirt-blue',day:'2026-08-20'}],day:TODAY}),tasks=tetTasks({boards,days:SEASON.days,catalog:base.catalog,wardrobe:base.wardrobe,history,sky:(_,late)=>tetClimate('ha-noi',late)});
  assert.ok(tasks.length>=3&&tasks.length<=5,who);assert.equal(new Set(tasks.map(task=>task.id)).size,tasks.length);assert.equal(tasks[0].id,'ao-dai','Áo dài phải thử lại sớm nhất');for(const task of tasks){assert.ok(task.title.length<=48,task.title);assert.ok(task.note.length>8);}
  assert.match(tetTasks({boards,days:SEASON.days,catalog:base.catalog,wardrobe:base.wardrobe,history,left:3})[0].note,/chọn sẵn một bộ khác/,'Sát ngày thì không nói là còn kịp đem sửa');
  const top=boards[0].selection.top,wet=tetTasks({boards,days:SEASON.days,catalog:base.catalog,wardrobe:{...base.wardrobe,[top]:'laundry'},history});assert.equal(wet[0].id,'giat-'+top);assert.equal(tetTasks({boards,days:SEASON.days,catalog:base.catalog,wardrobe:{...base.wardrobe,[top]:'laundry'},entries:{[top]:{careStage:'repair'}},history})[0].id,'sua-'+top);
  const trip=tetTrip({boards,days:SEASON.days,catalog:base.catalog});assert.equal(trip.outfits.length,7);assert.equal(new Set(trip.pieces.map(piece=>piece.id)).size,trip.pieces.length);assert.deepEqual(new Set(trip.pieces.map(piece=>piece.id)),new Set(boards.flatMap(board=>parts(board.selection).map(piece=>piece.id))));assert.equal(tetTrip({boards,days:SEASON.days,catalog:base.catalog,from:SEASON.days[2].day}).outfits.length,5);
 }
});

test('dọn tủ: món bị quên lâu nhất trước, bỏ qua áo dài, món mới mặc, món đang giặt; món đã hẹn xếp cuối',()=>{
 const base=side('nam',{...ready(CLOSET.nam),'tee-black':'laundry'}),wears=[['polo-navy',200],['shirt-white',90],['shirt-blue',30],['tee-white',3]].map(([pieceId,gap])=>({pieceId,day:dayAfter(TODAY,-gap)})),selection={top:'shirt-white',bottom:'trouser-khaki',layer:'layer-none',shoes:'loafer-black',bag:'bag-none'};
 const ids=rows=>rows.map(row=>row.piece.id),all=sortQueue({...base,wears,day:TODAY});assert.deepEqual(ids(all).slice(0,2),['polo-navy','shirt-white']);assert.ok(!ids(all).some(id=>['ao-dai-navy','tee-white','tee-black'].includes(id)));assert.equal(all.at(-1).never||all.at(-1).days<=30,true);
 const planned=sortQueue({...base,wears,day:TODAY,boards:[{day:dayAfter(TODAY,3),selection}]});assert.deepEqual(new Set(ids(planned).slice(-3)),new Set(['shirt-white','trouser-khaki','loafer-black']));assert.ok(!ids(sortQueue({...base,wears,day:TODAY,done:['polo-navy']})).includes('polo-navy'));
 const facts=row=>sortFacts({row,...base,wears,day:TODAY,label:day=>'ngày '+day.slice(8)});assert.deepEqual([facts(all[0]).lean,facts(all[0]).say],['give','Hơn nửa năm chưa mặc, cho đi cũng nhẹ tủ.']);assert.equal(facts(planned.at(-1)).lean,'keep');assert.match(facts(planned.at(-1)).say,/^Đã hẹn mặc ngày 30\.$/);assert.match(facts(all[1]).say,/^(?:Đi|Chỉ đi) được với /);
 const twin=sortFacts({row:{piece:base.catalog.find(piece=>piece.id==='tee-white'),days:120,never:false,planned:''},...base,wardrobe:{...base.wardrobe,'tee-cream':'ready'},catalog:[...base.catalog,...CLOTHING_PIECES.filter(piece=>piece.id==='tee-cream'&&!base.catalog.includes(piece))],wears:[{pieceId:'tee-cream',day:dayAfter(TODAY,-4)}],day:TODAY});assert.ok(['give','keep',''].includes(twin.lean));
 assert.equal(SORT_ROUND,12);assert.deepEqual(fixNote('shirt-blue|Đứt cúc'),{id:'shirt-blue',fix:'Đứt cúc'});assert.deepEqual(fixNote('shirt-blue'),{id:'shirt-blue',fix:''});for(const slot of ['top','bottom','layer','shoes','bag'])assert.ok(sortFixes({slot}).length>=3);
});

test('hẹn màu: cứ ba người một người mặc màu nổi, đứng cạnh nhau không trùng màu, ô nào cũng khác màu áo',()=>{
 for(const palette of [...GROUP_PALETTES,...CLOTHING_PALETTES]){const shades=groupShades(palette);assert.equal(shades.length,palette.colors.length);
  for(let count=2;count<=8;count++)for(const turn of [0,1,2]){
   const people=dealShades({people:groupPeople('nha',count,'nu'),shades,turn}),rows=groupRows(count);assert.equal(rows.reduce((sum,size)=>sum+size,0),count);assert.equal(people.filter(person=>person.s===0).length,Math.max(1,Math.round(count/3)),palette.title+' '+count);
   let start=0;for(const size of rows){for(let at=1;at<size;at++)assert.notEqual(people[start+at].s,people[start+at-1].s,palette.title+' '+count+' lần '+turn);start+=size;}
   const outfits=groupOutfits({people,shades,tet:true}),panels=groupPanels(people.map(person=>shades[person.s].hex));assert.equal(panels.length,count);
   for(const [index,{main,selection}] of outfits.entries()){const all=[...CLOTHING_PIECES,main],worn=parts(selection,all);assert.ok(worn.some(piece=>piece.id===main.id),'Có đúng món màu đã hẹn');assert.ok(toneGap(main.hex,shades[people[index].s].hex)<9,main.name);assert.ok(worn.some(piece=>piece.slot==='shoes'));if(people[index].w==='nam')assert.ok(!worn.some(piece=>/váy/i.test(piece.name)||/^(?:dress|skirt|heel)/.test(piece.id)),main.name);assert.ok(toneGap(panels[index],main.hex)>6,palette.title+' '+main.name);}
  }}
 const red=groupShades(GROUP_PALETTES[0]);assert.deepEqual(dealShades({people:groupPeople('nha',4,'nam'),shades:red}).map(person=>person.n+' '+red[person.s].name),['Ba Navy','Mẹ Đỏ tươi','Mình Kem','Em Đỏ trầm']);assert.equal(shadeLine(dealShades({people:groupPeople('nha',4,'nam'),shades:red}),red),'Đỏ tươi, navy, kem và đỏ trầm');
 const mine=closetShades({shades:red,closet:side('nam').catalog,wardrobe:ready(CLOSET.nam)});assert.equal(garmentTone(mine[1].hex).light<.45,true);assert.equal(mine[0],null,'Tủ không có món đỏ');for(const turn of [0,1,2,3]){const me=dealShades({people:groupPeople('nha',4,'nam'),shades:red,mine:[1],turn}).find(person=>person.m);assert.equal(me.s,1,'Phần của mình ưu tiên màu tủ đang có');}
 for(const kind of GROUP_KINDS){assert.ok(kind.names.length>=kind.max);assert.equal(groupPeople(kind.id,99,'nu').length,kind.max);}assert.equal(groupPeople('nha',4,'nu',[{n:'Bố',w:'nam',s:2}])[0].n,'Bố','Đổi số người thì tên đã sửa vẫn còn');
});

test('cứu nguy: tám sự cố, sự cố nào cũng có cách kịp trong hai phút, mỗi bước một hình có thật và nguồn đọc được',()=>{
 assert.equal(CLOTHING_RESCUE.length,8);assert.deepEqual(RESCUE_MINUTES,[2,5,15]);const used=new Set();
 for(const problem of CLOTHING_RESCUE){
  used.add(problem.id+'.webp');assert.ok(existsSync(new URL('../public'+rescuePicture(problem.id),import.meta.url)),problem.id);assert.equal(problem.ways[0].minutes,2,problem.title);assert.ok(problem.sources.length>=1);for(const source of problem.sources)assert.match(source.url,/^https:\/\//);if(problem.guide)assert.match(text('content/clothing-howto.ts'),new RegExp("id:'"+problem.guide+"'"));
  for(const way of problem.ways){assert.ok(RESCUE_MINUTES.includes(way.minutes));assert.equal(way.steps.length,3,problem.title+' '+way.title);assert.ok(way.need.length>3);for(const step of way.steps){if(!step.picture.includes('/'))used.add(step.picture+'.webp');assert.ok(existsSync(new URL('../public'+rescuePicture(step.picture),import.meta.url)),step.picture);assert.ok(step.alt.length>12);assert.ok(step.title.length<=36,step.title);assert.ok(step.text.length<=125,step.title);assert.doesNotMatch(step.title+step.text+step.alt,/[—·]/);}}
  for(const minutes of RESCUE_MINUTES){const way=rescueWay(problem,minutes);assert.ok(way.minutes<=minutes);assert.equal(way,problem.ways.filter(item=>item.minutes<=minutes).at(-1));}
 }
 for(const name of RESCUE_NAM)used.add(name+'-nam.webp');
 assert.deepEqual(readdirSync(new URL('../public/clothing-assets/cuu-nguy/',import.meta.url)).filter(file=>!used.has(file)),[],'không để hình thừa');
 const say=id=>JSON.stringify(rescueProblem(id));assert.match(say('ban'),/chỉ dùng nước lạnh/);assert.match(say('ban'),/Đừng sấy nóng khi còn vết/);assert.match(say('mui'),/tránh lụa và da\. Đứng xa bếp và lửa/);assert.match(say('giay'),/Đừng sấy nóng/);assert.equal(rescueProblem('khong-co'),null);
});

test('sổ trong máy nhớ nơi ăn Tết, việc đã xong, chỗ đang dọn dở và ai mặc màu gì; dữ liệu lạ thì bỏ',()=>{
 const book={...emptyDayBook(),tet:{y:2027,p:'ha-noi',d:['ao-dai','ui']},sort:{day:TODAY,n:4,k:['tee-white'],f:['shirt-blue|Đứt cúc'],g:['polo-navy']},group:{t:'nha',c:'do-kem',p:[{n:'Ba',w:'nam',s:1},{n:'Mình',w:'nu',s:2,m:1}]}},back=readDayBook(JSON.stringify(book),OCC,CLOTHING_WEATHER);
 assert.deepEqual(back.tet,book.tet);assert.deepEqual(back.sort,book.sort);assert.deepEqual(back.group,book.group);
 const odd=readDayBook(JSON.stringify({v:1,tet:{y:'2027'},sort:{day:'mai',k:[]},group:{t:'nha',c:'x',p:[{n:'Một',w:'nam',s:0}]}}),OCC,CLOTHING_WEATHER);assert.equal(odd.tet,undefined);assert.equal(odd.sort,undefined);assert.equal(odd.group,undefined,'Một người thì chưa phải ảnh nhóm');
 const long=readDayBook(JSON.stringify({v:1,group:{t:'nha',c:'do-kem',p:[{n:'Nguyễn Thị Minh Khai Anh',w:'nu',s:0},{n:'Ba',w:'nam',s:1}]},sort:{day:TODAY,n:99,k:[]}}),OCC,CLOTHING_WEATHER);assert.equal(long.group.p[0].n.length,14);assert.equal(long.sort.n,12);
 const inventory=text('release/data-inventory.json');assert.match(inventory,/ttl-clothing-day-v1/);assert.match(inventory,/group photo colour plan \(never sent/);
});

test('giao diện Đợt 4: đủ chỗ mở, giao diện tối, tắt chuyển động, chữ đủ lớn',()=>{
 const css=text('app/clothing-tet.css'),workspace=text('components/clothing-workspace.tsx');
 for(const [path,line] of [['app/layout.tsx','import "./clothing-tet.css";'],['web-pages/app-styles.ts','import "../app/clothing-tet.css";'],['mobile/app-styles.ts',"import '../app/clothing-tet.css';"]])assert.ok(text(path).includes(line),path);
 for(const [,size] of css.matchAll(/font-size:([\d.]+)px/g))assert.ok(Number(size)>=13.5,'Chữ nhỏ '+size);assert.doesNotMatch(css,/uppercase|preserve-3d|url\(/);assert.match(css,/prefers-reduced-motion/);assert.match(css,/data-theme=dark/);for(const name of css.matchAll(/animation:([a-z-]+)/g))if(name[1]!=='none')assert.match(css,new RegExp('@keyframes '+name[1]+'\\b'),name[1]);
 for(const detail of ['tet','sort','group','rescue'])assert.ok(workspace.includes("detail==='"+detail+"'"),detail);assert.match(workspace,/tet\.season\.open&&<ClothingTetCard/,'Thẻ đỏ chỉ hiện trong mùa Tết');
 for(const file of ['clothing-tet','clothing-sort','clothing-group','clothing-rescue'])assert.doesNotMatch(text('components/'+file+'.tsx'),/<select|Notification|setInterval\([^)]*play|new Audio/,file);
 assert.doesNotMatch(text('components/clothing-group.tsx'),/fetch\(/,'Tên từng người không rời máy');
});

test('smoke: Tết này mặc gì, dọn tủ, hẹn màu và cứu nguy chạy trên dữ liệu thật',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('clothing-tet-test-',runtime));
 try{
  const outfile=dir+'/smoke.mjs';await build({entryPoints:[new URL('./clothing-tet-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',sourcemap:'inline',loader:{'.css':'empty'},alias:{'next/image':new URL('../node_modules/vinext/dist/shims/image.js',import.meta.url).pathname},logLevel:'warning',plugins:[{name:'provider-boundary',setup(b){b.onResolve({filter:/^\.\/(life-workspace|account-provider|collection-save)$/},()=>({path:new URL('./wardrobe-care-ui-fixture.tsx',import.meta.url).pathname}));}}]});
  const {stdout}=await promisify(execFile)(process.execPath,['--enable-source-maps',outfile],{cwd:new URL('../',import.meta.url),timeout:60000,maxBuffer:2*1024*1024});assert.match(stdout,/lịch Tết, dọn tủ, hẹn màu và cứu nguy chạy đúng/);
 }finally{await rm(dir,{recursive:true,force:true});}
});
