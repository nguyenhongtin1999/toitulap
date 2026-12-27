import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import {CLOTHING_GUIDES,CLOTHING_OCCASIONS,CLOTHING_PIECES} from '../content/clothing-catalog.ts';
import {CLOTHING_EVENTS,boardWhen,calendarCall,clothingEvent} from '../lib/clothing-events.mjs';
import {forgottenPieces,guessWeek,kinderColours,packTrip,planWeek,tripCounts,tryPurchase,weekSpent,weekWash,weekdayOf} from '../lib/clothing-plan.mjs';
import {garmentTone,garmentAccent,garmentTraits,suggestOutfits} from '../lib/clothing-match.mjs';
import {dayAfter,dayNames,emptyDayBook,noteDay,readDayBook,recordWear} from '../lib/clothing-day.mjs';
import {CLOTHING_WEATHER,emptyClothing,validClothing,validPersonalClothing} from '../lib/clothing-records.mjs';
import {effectiveClothing} from '../lib/clothing-os.mjs';
import {garmentKind,garmentKinds} from '../lib/clothing-kinds.mjs';
import {ROLL_COLOURS,trialPiece} from '../lib/clothing-roll.mjs';
import {chooseWearer,wearerLooks,wearerPieces} from '../lib/clothing-wearer.mjs';

const text=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8'),DAY='2026-12-27',OCC=CLOTHING_OCCASIONS.map(item=>item.id);
const CLOSET={nam:['tee-white','tee-black','shirt-blue','shirt-white','polo-navy','jean-blue','trouser-charcoal','trouser-khaki','sneaker-white','loafer-black','hoodie-grey','crossbody-black','backpack-black'],nu:['tee-white','tee-butter','shirt-pink','shirt-blue','dress-blue','trouser-navy','skirt-charcoal','jean-blue','sneaker-white','loafer-black','bag-burgundy','tote-black']};
const ready=ids=>Object.fromEntries(ids.map(id=>[id,'ready'])),side=(who,wardrobe=ready(CLOSET[who]))=>({catalog:wearerPieces(CLOTHING_PIECES,who),looks:wearerLooks(who),wardrobe,who});
const parts=(selection,catalog=CLOTHING_PIECES)=>effectiveClothing(selection,catalog);

test('dịp cần để ý: mỗi dịp có điều nên, điều tránh, việc chuẩn bị và nguồn đọc được cho cả hai bên',()=>{
 assert.deepEqual(CLOTHING_EVENTS.map(event=>event.title),['Phỏng vấn','Đám cưới','Đi lễ chùa','Viếng tang','Về quê ăn Tết']);
 for(const event of CLOTHING_EVENTS){assert.ok(OCC.includes(event.base),event.id+' dựa trên một buổi quen');for(const who of ['nam','nu']){assert.ok(event.should[who].length>=3);assert.ok(event.avoid[who].length>=2);}assert.equal(event.checks.length,3);assert.ok(event.sources.length>=1);for(const source of event.sources)assert.match(source.url,/^https:\/\//);if(event.guide)assert.ok(CLOTHING_GUIDES.some(guide=>guide.id===event.guide),event.guide);assert.doesNotMatch(event.should.nam.concat(event.avoid.nam).join(' '),/(?<!\p{L})(?:váy|áo kiểu)(?!\p{L})/iu,'Bên nam không nói chuyện váy');}
 assert.equal(clothingEvent('khong-co'),null);assert.equal(boardWhen({occasion:'Đi làm',event:'bo-di'}),'Đi làm','Dịp lạ thì vẫn gọi được tên buổi');assert.equal(boardWhen({occasion:'Dự tiệc',event:'dam-cuoi'}),'Đám cưới');
});

test('bộ gợi ý cho từng dịp tránh đúng điều cần tránh, kể cả khi có đủ mọi món mẫu',()=>{
 for(const who of ['nam','nu']){const base=side(who),all=ready(base.catalog.filter(piece=>piece.kind!=='none').map(piece=>piece.id));
  for(const event of CLOTHING_EVENTS)for(const wardrobe of [base.wardrobe,all]){
   const list=suggestOutfits({...base,wardrobe,occasion:event.base,event,sky:{t:29},day:DAY,limit:4}).filter(item=>item.exact);assert.ok(list.length>=2,who+' '+event.id);
   for(const item of list){const worn=parts(item.selection),types=worn.map(piece=>garmentTraits(piece).type);assert.ok(item.reasons.length>=1&&item.reasons.length<=3);
    if(['phong-van','le-chua','vieng-tang','dam-cuoi'].includes(event.id))assert.ok(!types.includes('shorts'),who+' '+event.id+' '+item.title);if(event.id==='phong-van')assert.ok(!types.includes('sandal')&&!types.includes('sport'));
    if(event.id==='vieng-tang')for(const piece of worn){const tone=garmentTone(piece.hex);assert.ok(garmentAccent(tone)<.3,who+' đi viếng không mặc '+piece.name);}
    if(event.id==='dam-cuoi'&&who==='nu')assert.ok(!worn.filter(piece=>['top','bottom','layer'].includes(piece.slot)).every(piece=>garmentTone(piece.hex).light>.86),'Không trắng cả bộ');}
   assert.equal(list[0].reasons[0].icon,'do','Dòng đầu nói về chính bộ đang xem');}}
});

test('lịch trong app gợi ra buổi nào: đọc đúng chữ, bỏ việc vặt và lời nhắc của Ví, nhà cửa',()=>{
 const call=(...rows)=>calendarCall(rows.map(row=>typeof row==='string'?{title:row,time:''}:row));
 assert.deepEqual(call({title:'Đám cưới chị Hà',time:'11:00'}),{event:'dam-cuoi',occasion:'Dự tiệc',title:'Đám cưới chị Hà',time:'11:00',word:'Đám cưới'});assert.deepEqual(call({title:'Họp nhóm thiết kế',time:'09:00'}),{event:'',occasion:'Đi làm',title:'Họp nhóm thiết kế',time:'09:00',word:'Họp'});
 assert.equal(call('Phỏng vấn vòng hai').event,'phong-van');assert.equal(call('Viếng bác Năm').event,'vieng-tang');assert.equal(call('Viếng lăng Bác'),null);assert.equal(call('Đi lễ chùa đầu năm').event,'le-chua');assert.equal(call('Tất niên công ty').word,'Tất niên');assert.equal(call('Họp lớp','Đám cưới Lan').event,'dam-cuoi','Dịp cần để ý được nói trước');
 for(const errand of ['Đóng tiền đám cưới','Mua quà sinh nhật','Gọi khách hàng','Uống thuốc'])assert.equal(call(errand),null,errand);assert.equal(calendarCall([{title:'Họp',wallet:{}},{title:'Hẹn thợ',house:{}}]),null);
});

test('tên của từng ngày trong tuần tới, và sổ trong ngày giữ thêm dịp, ngày ở nhà, ngày đồng phục, tuần thường',()=>{
 assert.deepEqual(dayNames(DAY,DAY),{title:'Hôm nay',low:'hôm nay',date:'27/12',choice:'Hôm nay',wear:'Mặc bộ này'});assert.equal(dayNames('2026-12-28',DAY).wear,'Mai mặc bộ này');assert.deepEqual(dayNames('2027-01-02',DAY),{title:'Thứ Bảy',low:'thứ Bảy',date:'2/1',choice:'Thứ Bảy, 2/1',wear:'Thứ Bảy mặc bộ này'});
 let book=noteDay(emptyDayBook(),'2027-01-02',{o:'Dự tiệc',e:'dam-cuoi'});book=noteDay(book,'2026-12-30',{r:1,u:0});book=noteDay(book,'2026-12-31',{u:1});book={...book,week:{o:['nghi','Đi làm','Đi làm','dong-phuc','Đi làm','Đi làm','Đi chơi'],ride:true},event:{day:'2027-01-02',id:'dam-cuoi',items:['Chuẩn bị phong bì mừng']}};
 const back=readDayBook(JSON.stringify(book),OCC,CLOTHING_WEATHER);assert.deepEqual(back,{...book,days:{'2027-01-02':{o:'Dự tiệc',e:'dam-cuoi'},'2026-12-31':{u:1},'2026-12-30':{r:1}}});
 const odd=readDayBook(JSON.stringify({v:1,days:{'2026-12-30':{e:'dam-cuoi',r:'có'}},week:{o:['Đi bụi'],ride:1},event:{day:'mai',id:'dam-cuoi',items:[]}}),OCC,CLOTHING_WEATHER);assert.deepEqual(odd,emptyDayBook(),'Dữ liệu lạ thì bỏ');
});

const weekOf=(who,wardrobe,change=()=>({}),boards=[])=>{const base=side(who,wardrobe),usual=guessWeek(()=>'','Đi làm'),slots=Array.from({length:7},(_,index)=>{const day=dayAfter(DAY,index);return {day,occasion:usual[weekdayOf(day)],event:null,...change(day)};});return {base,...planWeek({slots,boards,catalog:base.catalog,pick:(slot,taken,spent)=>suggestOutfits({...base,occasion:slot.occasion,event:slot.event,sky:{t:30},boards:taken,day:slot.day,spent,limit:8})})};};
test('xếp cả tuần: ngày nào cũng có bộ, áo không lặp hai ngày liền, dịp riêng được chọn trước',()=>{
 for(const who of ['nam','nu']){
  const {chosen,empty}=weekOf(who,undefined,day=>day==='2027-01-02'?{occasion:'Dự tiệc',event:clothingEvent('dam-cuoi')}:{});assert.equal(chosen.length,7);assert.equal(empty.length,0);assert.deepEqual(chosen.map(slot=>slot.day),Array.from({length:7},(_,index)=>dayAfter(DAY,index)),'Trả về theo thứ tự ngày');
  for(let index=1;index<7;index++)assert.notEqual(chosen[index].selection.top,chosen[index-1].selection.top,who+' '+chosen[index].day);assert.ok(new Set(chosen.map(slot=>slot.selection.top)).size>=4);
  const uniform={top:'shirt-white',bottom:'trouser-navy',layer:'layer-none',shoes:'sneaker-white',bag:'bag-none'},dressed=weekOf(who,undefined,day=>[1,2,3,4,5].includes(weekdayOf(day))?{uniform}:{}).chosen;for(const slot of dressed.filter(slot=>slot.uniform)){assert.deepEqual(slot.selection,uniform);assert.equal(slot.title,'Đồng phục');}assert.equal(dressed.filter(slot=>slot.uniform).length,5);
  const again=weekOf(who,undefined,day=>({old:chosen.find(slot=>slot.day===day).selection})).chosen;const body=selection=>selection.top+'|'+selection.bottom;for(const slot of again)assert.notEqual(body(slot.selection),body(chosen.find(old=>old.day===slot.day).selection),'Xếp lại thì ra bộ khác, không chỉ đổi giày');}
 // Tủ chỉ có bốn áo cho bảy ngày: áo mặc lại phải cách nhau ít nhất hai ngày để kịp giặt.
 for(const [who,own] of [['nu',['tee-white','shirt-blue','shirt-pink','dress-rose','trouser-navy','skirt-charcoal','sneaker-white','loafer-black','heel-cream']],['nam',['tee-white','tee-black','shirt-blue','shirt-black','trouser-charcoal','trouser-khaki','sneaker-white','loafer-black']]]){
  const four=weekOf(who,ready(own),day=>day==='2026-12-31'?{occasion:'Dự tiệc'}:day==='2027-01-02'?{occasion:'Dự tiệc',event:clothingEvent('dam-cuoi')}:{}).chosen,last={};assert.equal(four.length,7);
  four.forEach((slot,index)=>{const top=slot.selection.top;if(top in last)assert.ok(index-last[top]>=2,who+' mặc lại '+top+' sau '+(index-last[top])+' ngày');last[top]=index;});}
 // Đám cưới thứ Bảy vẫn được chiếc sơ mi hợp nhất dù áo đó là đồng phục thứ Hai, chỉ không lặp lại đúng cặp áo quần ấy; các ngày bên cạnh phải nhường.
 const closet=ready(['tee-white','tee-black','shirt-blue','shirt-black','trouser-charcoal','trouser-khaki','overshirt-navy','sneaker-white','loafer-black']),work={top:'shirt-blue',bottom:'trouser-charcoal',layer:'layer-none',shoes:'loafer-black',bag:'bag-none'},busy=weekOf('nam',closet,day=>weekdayOf(day)===1?{uniform:work}:day==='2027-01-02'?{occasion:'Dự tiệc',event:clothingEvent('dam-cuoi')}:{}).chosen,wedding=suggestOutfits({...side('nam',closet),occasion:'Dự tiệc',event:clothingEvent('dam-cuoi'),sky:{t:30},day:'2027-01-02',limit:1})[0];
 assert.equal(busy[6].selection.top,wedding.selection.top);assert.notEqual(busy[6].selection.bottom,work.bottom);assert.notEqual(busy[5].selection.top,busy[6].selection.top);for(let index=1;index<7;index++)if(busy[index].selection.layer!=='layer-none')assert.notEqual(busy[index].selection.layer,busy[index-1].selection.layer,'Lớp khoác không mặc liền hai ngày');
 const bare=weekOf('nam',ready(['tee-white','short-khaki','slide-black']),day=>day===DAY?{occasion:'Hẹn gặp',event:clothingEvent('vieng-tang')}:{occasion:'Đi chơi'});assert.deepEqual(bare.empty.map(slot=>slot.day),[DAY],'Tủ không có bộ hợp để đi viếng thì để trống');assert.equal(bare.chosen.length,6);
 assert.deepEqual(guessWeek(weekday=>weekday===3?'Hẹn gặp':'','Đi học'),['Đi chơi','Đi học','Đi học','Hẹn gặp','Đi học','Đi học','Đi chơi']);
});
test('áo mặc lại trong tuần thì nhắc giặt, và món vừa dùng ở ngày bên cạnh bị lùi xuống',()=>{
 const board=(day,top)=>({day,selection:{top,bottom:'jean-blue',layer:'layer-none',shoes:'sneaker-white',bag:'bag-none'}});assert.deepEqual((found=>[found.piece.id,found.day])(weekWash([board('2026-12-31','tee-white'),board('2026-12-28','tee-white'),board('2026-12-29','tee-black')],CLOTHING_PIECES)),['tee-white','2026-12-31']);assert.equal(weekWash([board('2026-12-28','tee-white'),board('','tee-white')],CLOTHING_PIECES),null);
 const near=weekSpent([board('2026-12-28','tee-white')],'2026-12-29',CLOTHING_PIECES),far=weekSpent([board('2026-12-28','tee-white')],'2027-01-02',CLOTHING_PIECES);assert.ok(near['tee-white']>far['tee-white']&&far['tee-white']>0);assert.ok(near['tee-white']>near['jean-blue'],'Áo phải giặt, quần mặc lại được');assert.equal(near['bag-none'],undefined);assert.deepEqual(weekSpent([board('2026-12-28','tee-white')],'2026-12-28',CLOTHING_PIECES),{},'Ngày đang xếp không trừ chính nó');assert.deepEqual(weekSpent([board('2026-12-28','tee-white')],'2026-12-31',CLOTHING_PIECES,1),{},'Dịp cần để ý chỉ xét ngày liền kề');
});

test('món bị quên: từ hai tháng, có bộ ghép sẵn đúng món đó, không trách nhầm và không nhắc đồ trái mùa',()=>{
 const base=side('nam',ready([...CLOSET.nam,'ao-dai-navy'])),wear=(pieceId,ago)=>({pieceId,day:dayAfter(DAY,-ago)}),find=(wears,more={})=>forgottenPieces({...base,wears,day:DAY,occasion:'Đi chơi',sky:{t:31},...more});
 const old=find([wear('shirt-blue',87),wear('polo-navy',61),wear('tee-black',59),wear('hoodie-grey',200),wear('ao-dai-navy',300)]);assert.deepEqual(old.map(item=>[item.piece.id,item.days]),[['shirt-blue',87],['polo-navy',61]]);for(const item of old){assert.ok(Object.values(item.selection).includes(item.piece.id));assert.ok(!item.never);}
 assert.ok(find([wear('hoodie-grey',200)],{sky:{t:18}}).some(item=>item.piece.id==='hoodie-grey'),'Trời lạnh thì hoodie lại đáng nhắc');
 const entries=Object.fromEntries(CLOSET.nam.map(id=>[id,{updatedAt:Date.parse('2026-09-01T00:00:00Z')}]));assert.deepEqual(find([wear('tee-white',3)],{entries}),[],'Ít khi ghi lần mặc thì không nói món nào bị quên');
 const steady=find(Array.from({length:9},(_,index)=>wear('tee-white',index*3)),{entries,limit:3});assert.ok(steady.length===3&&steady.every(item=>item.never&&item.piece.id!=='tee-white'));
});

test('có nên mua: chỉ đếm bộ mặc được thật, nói ra món trùng, gợi ý màu dễ mặc hơn hẳn',()=>{
 const base=side('nam'),look=(kind,colour,id='own-thu')=>trialPiece({kind:garmentKind(kind),colour:ROLL_COLOURS.find(item=>item.name===colour),who:'nam',pieces:wearerPieces(CLOTHING_PIECES,'nam'),id}),tee=look('tee','Trắng');
 assert.equal(tee.id,'tee-white','Đúng dáng, đúng màu thì lấy ảnh thật của món mẫu');const same=tryPurchase({...base,piece:tee,wears:[{pieceId:'tee-white'},{pieceId:'tee-white'}]});assert.deepEqual(same.twins.map(twin=>[twin.piece.id,twin.wears]),[['tee-white',2]]);
 const jeans=look('jeans','Đen'),found=tryPurchase({...base,piece:jeans});assert.ok(found.total>0&&found.total<=5*2,'Không vượt quá số áo nhân số giày');assert.equal(found.mates.all,5);assert.equal(found.mates.slot,'top');assert.ok(found.outfits.length>=2&&found.outfits.length<=3);assert.equal(new Set(found.outfits.map(outfit=>outfit.occasion)).size,found.outfits.length);for(const outfit of found.outfits)assert.equal(outfit.selection.bottom,jeans.id);assert.deepEqual(found.twins,[]);
 const red=look('shirt','Cam');assert.equal(red.id,'own-thu');assert.ok(validPersonalClothing([{...red,id:'own-abc'}]),'Mua rồi thì cất được vào tủ');assert.ok(tryPurchase({...base,piece:red}).total>0);
 const tote=look('tote','Đen'),carry=tryPurchase({...base,piece:tote});assert.ok(carry.total>0&&carry.whens.includes('Đi học')&&!carry.whens.includes('Dự tiệc'));for(const outfit of carry.outfits)assert.equal(outfit.selection.bag,tote.id);
 assert.equal(tryPurchase({...base,wardrobe:{},piece:jeans}).total,0);
 for(const [kind,colour,twin] of [['hoodie','Xám',true],['hoodie','Xanh nhạt',false],['shirt','Xanh nhạt',true],['shirt','Xám',false],['shirt','Hồng',false],['polo','Navy',true],['polo','Đen',false],['tee','Be',false]])assert.equal(tryPurchase({...base,piece:look(kind,colour)}).twins.length>0,twin,kind+' '+colour);
 const dark=look('hoodie','Đen'),total=tryPurchase({...base,piece:dark}).total,better=kinderColours({...base,now:'Đen',colours:ROLL_COLOURS,total,build:colour=>trialPiece({kind:garmentKind('hoodie'),colour,who:'nam',pieces:base.catalog,id:'own-thu'})});assert.ok(better.length>0&&better.length<=3);for(const item of better)assert.ok(item.total>=total*1.3+1);assert.equal(better[0].colour.name,'Xám đậm','Ngang nhau thì màu trầm đứng trước');
 for(const who of ['nam','nu'])for(const kind of garmentKinds(who))assert.ok(validPersonalClothing([{...trialPiece({kind,colour:ROLL_COLOURS[17],who,pieces:[],id:'own-thu'})}]),kind.id);
});

test('vali gọn: ít món, ngày nào cũng có bộ từ đúng những món mang theo',()=>{
 for(const who of ['nam','nu'])for(const days of [1,2,3,5,7])for(const t of [31,17]){
  const base=side(who),trip=packTrip({...base,days,occasion:'Đi chơi',sky:{t}}),have=new Set(trip.pieces.map(piece=>piece.id)),count=tripCounts(days);assert.equal(trip.outfits.length,days);assert.deepEqual(trip.missing,[]);
  for(const {selection} of trip.outfits)for(const [slot,id] of Object.entries(selection))if(!id.endsWith('-none'))assert.ok(have.has(id),who+' '+days+' ngày thiếu '+slot+' '+id);
  assert.equal(trip.pieces.filter(piece=>piece.slot==='top').length,Math.min(count.tops,CLOSET[who].filter(id=>/^(tee|shirt|polo|dress)/.test(id)).length));assert.ok(trip.pieces.filter(piece=>piece.slot==='shoes').length<=count.shoes);assert.ok(trip.total>=Math.min(days,2));assert.equal(new Set(trip.pieces).size,trip.pieces.length);if(t===17)assert.equal(trip.cold,who==='nu','Trời lạnh mà tủ không có áo khoác thì nói ra');}
 const base=side('nam'),first=packTrip({...base,days:3,occasion:'Đi chơi',sky:{t:30}}),dropped=first.pieces[0].id,next=packTrip({...base,days:3,occasion:'Đi chơi',sky:{t:30},drop:[dropped]});assert.ok(!next.pieces.some(piece=>piece.id===dropped));assert.equal(next.pieces.filter(piece=>piece.slot==='top').length,3);
 assert.deepEqual(packTrip({...base,wardrobe:ready(['tee-white']),days:2,occasion:'Đi chơi',sky:{t:30}}).missing,['quần','giày']);
});

test('dữ liệu cũ vẫn đọc được; bộ của tuần và của dịp lưu bằng khóa riêng trên từng bộ',()=>{
 const state={...emptyClothing(),...chooseWearer(emptyClothing(),'nam',CLOTHING_PIECES)},board={id:'b1',name:'Sơ mi xanh, quần xám',note:'',occasion:'Dự tiệc',selection:state.selection,day:'2027-01-02'};
 assert.ok(validClothing({...state,boards:[board]}));assert.ok(validClothing({...state,boards:[{...board,auto:true,event:'dam-cuoi',week:1},{...board,id:'b2',uniform:true,day:''}]}));for(const bad of [{event:'x'.repeat(40)},{event:5},{uniform:'có'},{week:3}])assert.equal(validClothing({...state,boards:[{...board,...bad}]}),false,JSON.stringify(bad));
});

test('sổ lần mặc đầy vẫn giữ lần gần nhất của từng món, để còn biết món nào bị quên',()=>{
 let state={...emptyClothing(),wardrobe:ready(['tee-white','tee-black','shirt-blue'])};const piece=id=>CLOTHING_PIECES.find(item=>item.id===id);state=recordWear(state,[piece('shirt-blue')],'2026-09-01',{at:1});
 for(let index=0;index<70;index++)state=recordWear(state,[piece(index%2?'tee-white':'tee-black')],dayAfter('2026-09-10',index),{at:index+2});assert.equal(state.care.wears.length,56);assert.ok(state.care.wears.some(wear=>wear.pieceId==='shirt-blue'&&wear.day==='2026-09-01'));assert.ok(state.care.wears.some(wear=>wear.day===dayAfter('2026-09-10',69)));
});

test('kiểu chữ của phần nghĩ hộ: chữ nhỏ đọc rõ, vùng chạm đủ rộng, không chữ hoa toàn bộ, tôn trọng giảm chuyển động',()=>{
 const css=text('app/clothing-help.css');assert.doesNotMatch(css,/text-transform:uppercase|repeating-linear-gradient|preserve-3d/);for(const size of css.matchAll(/font-size:(\d+(?:\.\d+)?)px/g))assert.ok(Number(size[1])>=13.5,size[0]);assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/\.cl-day\[data-turns\] \.cl-day-outfit \{touch-action:pan-y/);
 for(const path of ['app/layout.tsx','web-pages/app-styles.ts','mobile/app-styles.ts'])assert.ok(text(path).includes('clothing-help.css'),path);
 const card=text('lib/clothing-card.ts');assert.doesNotMatch(card,/fetch\(|XMLHttpRequest|sendBeacon/);assert.match(text('components/clothing-friends.tsx'),/chỉ gửi đi khi bạn bấm gửi/);
});

test('thao tác thật: chọn dịp, xếp tuần, vuốt đổi, hoàn tác, xem có nên mua, xếp vali, hỏi bạn bè',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('clothing-help-test-',runtime));
 try{
  const outfile=dir+'/smoke.mjs';await build({entryPoints:[new URL('./clothing-help-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',sourcemap:'inline',loader:{'.css':'empty'},alias:{'next/image':new URL('../node_modules/vinext/dist/shims/image.js',import.meta.url).pathname},logLevel:'warning',plugins:[{name:'provider-boundary',setup(b){b.onResolve({filter:/^\.\/(life-workspace|account-provider|collection-save)$/},()=>({path:new URL('./wardrobe-care-ui-fixture.tsx',import.meta.url).pathname}));}}]});
  const result=await promisify(execFile)(process.execPath,['--enable-source-maps',outfile],{cwd:new URL('../',import.meta.url),timeout:40000,maxBuffer:2*1024*1024});console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});
