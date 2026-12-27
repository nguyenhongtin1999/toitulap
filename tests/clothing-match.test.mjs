import test from 'node:test';
import assert from 'node:assert/strict';
import {CLOTHING_LOOKS,CLOTHING_OCCASIONS,CLOTHING_PIECES} from '../content/clothing-catalog.ts';
import {clothingReady,effectiveClothing} from '../lib/clothing-os.mjs';
import {wearerLooks,wearerPieces} from '../lib/clothing-wearer.mjs';
import {CLOTHING_WEAR} from '../lib/clothing-fit.mjs';
import {feltSky,garmentAccent,garmentShort,garmentTone,garmentTraits,mixClothing,nextBestSlot,outfitFit,outfitKey,outfitName,outfitReasons,outfitSource,suggestOutfits,swapForReady} from '../lib/clothing-match.mjs';

const own=(id,slot,name,hex,them={})=>({id:'own-'+id,slot,name,color:'Màu tự chọn',hex,note:'',...them});
const REAL=[own('ao1','top','Áo thun đen của mình','#1f2126'),own('ao2','top','Sơ mi trắng đi làm','#f7f7f5'),own('ao3','top','Polo xanh rêu','#4f6b3a'),own('q1','bottom','Quần jean xanh đậm','#2b3f5e'),own('q2','bottom','Quần tây đen','#202227'),own('g1','shoes','Sneaker trắng đã cũ','#f1f1ee'),own('g2','shoes','Giày tây nâu','#6b4328'),own('k1','layer','Áo khoác gió xám','#7d838c')];
const real=[...CLOTHING_PIECES,...REAL],ready=pieces=>Object.fromEntries(pieces.filter(piece=>piece.kind!=='none').map(piece=>[piece.id,'ready']));
const SKIES={rain:{t:26,rain:true},hot:{t:34},mild:{t:24},cold:{t:17},ac:feltSky('Phòng máy lạnh'),none:feltSky('Chưa chọn')},DAY='2026-12-26',LEAD=Object.keys(CLOTHING_WEAR);
const at=(selection,slot,catalog)=>effectiveClothing(selection,catalog).find(piece=>piece.slot===slot),pale=piece=>!!piece&&garmentTone(piece.hex).light>.74;
const days=count=>Array.from({length:count},(_,index)=>new Date(Date.UTC(2026,11,20+index)).toISOString().slice(0,10));

test('bộ gợi ý chỉ lấy món đang sẵn sàng trong tủ thật, đủ bộ, và mỗi bộ có lý do',()=>{
 const wardrobe={...ready(REAL),'tee-white':'laundry'};
 for(const {id:occasion} of CLOTHING_OCCASIONS)for(const [name,sky] of Object.entries(SKIES)){
  const list=suggestOutfits({catalog:real,wardrobe,occasion,sky,looks:wearerLooks('nam'),day:DAY});assert.ok(list.length>=3,occasion+' '+name);
  for(const item of list){assert.ok(item.mine);assert.ok(clothingReady(item.selection,real));for(const piece of effectiveClothing(item.selection,real))assert.equal(wardrobe[piece.id],'ready',piece.name);assert.ok(item.reasons.length>=1&&item.reasons.length<=3);for(const reason of item.reasons)assert.ok(reason.text.length<=42&&!/\d%|điểm/.test(reason.text),reason.text);assert.match(outfitSource(item.selection,real,wardrobe),/đều có trong tủ của bạn\.$/);}
  assert.equal(new Set(list.map(item=>outfitKey(item.selection))).size,list.length);assert.equal(new Set(list.map(item=>[item.selection.top,item.selection.bottom,item.selection.layer].join())).size,list.length,'Không bày hai bộ chỉ khác đôi giày');
 }
 assert.deepEqual(suggestOutfits({catalog:real,wardrobe:ready(REAL.filter(piece=>piece.slot!=='shoes')),occasion:'Đi làm',sky:SKIES.mild,day:DAY}),[],'Thiếu giày thì chưa ghép');
 assert.deepEqual(suggestOutfits({catalog:real,wardrobe:{},occasion:'Đi làm',sky:SKIES.mild,day:DAY}),[]);
});

test('trời nào đồ nấy: mưa né đồ sáng màu, nóng thì ít lớp, lạnh hay máy lạnh thì có khoác',()=>{
 for(const who of ['nam','nu']){
  const pieces=wearerPieces(CLOTHING_PIECES,who),looks=wearerLooks(who),pick=(occasion,sky)=>suggestOutfits({catalog:pieces,wardrobe:ready(pieces),occasion,sky,looks,day:DAY})[0];
  for(const {id:occasion} of CLOTHING_OCCASIONS){
   for(const [name,sky] of Object.entries(SKIES))assert.ok(!pick(occasion,sky).reasons.some(reason=>reason.icon==='warn'),who+' '+occasion+' '+name+': '+pick(occasion,sky).title+' '+pick(occasion,sky).reasons.map(reason=>reason.text));
   const wet=pick(occasion,SKIES.rain);const lower=at(wet.selection,'bottom',pieces),feet=at(wet.selection,'shoes',pieces),short=/^(?:short|jort)-/.test(lower?.id||''),slip=/^(?:slide|sandal)-/.test(feet.id);assert.ok((short||!pale(lower))&&(slip||!pale(feet)),who+' '+occasion+' mưa: '+wet.title);assert.match(wet.reasons[0].text,short?/^Quần ngắn, đi mưa không ướt gấu$/:slip&&garmentTone(feet.hex).light>=.56&&!lower?/ô hoặc áo mưa/:/tối màu, đỡ lo trời mưa|ô hoặc áo mưa/);
   // Nói “quần tối màu” thì quần phải tối thật, không tính quần be.
   for(const item of suggestOutfits({catalog:pieces,wardrobe:ready(pieces),occasion,sky:SKIES.rain,looks,day:DAY}))if(item.reasons[0].icon==='rain')for(const [slot,word] of [['bottom',/quần|chân váy/i],['shoes',/giày|dép/i]]){const piece=at(item.selection,slot,pieces);if(/^(?:short|jort)-/.test(at(item.selection,'bottom',pieces)?.id||'')||/ô hoặc áo mưa/.test(item.reasons[0].text))continue;if(piece)assert.equal(word.test(item.reasons[0].text),garmentTone(piece.hex).light<.56,item.title+': '+item.reasons[0].text+', '+piece.name);}
   assert.equal(pick(occasion,SKIES.hot).selection.layer,'layer-none',who+' '+occasion+' nóng');assert.notEqual(pick(occasion,SKIES.cold).selection.layer,'layer-none',who+' '+occasion+' lạnh');assert.notEqual(pick(occasion,SKIES.ac).selection.layer,'layer-none',who+' '+occasion+' máy lạnh');
  }
 }
 const warned=outfitReasons({selection:{top:'own-ao2',bottom:'own-q2',layer:'layer-none',shoes:'own-g1',bag:'bag-none'},catalog:real,occasion:'Đi làm',sky:SKIES.rain});assert.equal(warned[0].icon,'warn');assert.match(warned[0].text,/^Giày sáng màu, mưa dễ lấm$/,'Bộ chưa hợp thì nói thẳng là chưa hợp');
 assert.match(outfitReasons({selection:{top:'own-ao1',bottom:'own-q1',layer:'layer-none',shoes:'own-g1',bag:'bag-none'},catalog:real,occasion:'Dự tiệc',sky:SKIES.none})[0].text,/Hơi đơn giản cho bữa tiệc/);
});

test('mỗi sáng một bộ khác: áo hôm qua được nghỉ, bộ ngang tài thay nhau theo ngày, trong ngày thì đứng yên',()=>{
 for(const [catalog,wardrobe,who,least] of [[real,ready(REAL),'nam',4],[CLOTHING_PIECES,ready(wearerPieces(CLOTHING_PIECES,'nam')),'nam',7],[CLOTHING_PIECES,ready(wearerPieces(CLOTHING_PIECES,'nu')),'nu',7]]){
  let boards=[],last='';const seen=new Set();for(const day of days(14)){const input={catalog,wardrobe,occasion:'Đi làm',sky:{t:30},looks:wearerLooks(who),boards,day},first=suggestOutfits(input)[0];assert.deepEqual(suggestOutfits(input)[0],first,'Mở lại trong ngày vẫn là bộ đó');assert.notEqual(first.selection.top,last,'Áo hôm qua để hôm nay nghỉ');last=first.selection.top;seen.add(first.title);boards=[{id:day,name:first.title,note:'',occasion:'Đi làm',selection:first.selection,day,wornOn:day},...boards];}
  assert.ok(seen.size>=least,who+': '+seen.size+' bộ khác nhau trong 14 ngày');
 }
 const long=suggestOutfits({catalog:real,wardrobe:ready(REAL),occasion:'Đi làm',sky:SKIES.mild,wears:[{pieceId:'own-ao3',day:'2026-12-17'},{pieceId:'own-q2',day:'2026-12-15'}],day:DAY}).find(item=>item.selection.top==='own-ao3');assert.ok(long.reasons.some(reason=>reason.text==='9 ngày chưa mặc'));
});

test('tủ chưa đủ thì dùng bộ mẫu: đúng buổi, đúng bên, không lặp vài bộ quen',()=>{
 for(const who of ['nam','nu']){
  const pieces=wearerPieces(CLOTHING_PIECES,who),looks=wearerLooks(who),first=new Set();
  for(const {id:occasion} of CLOTHING_OCCASIONS)for(const sky of Object.values(SKIES)){const list=suggestOutfits({catalog:pieces,wardrobe:{},occasion,sky,looks,day:DAY,sample:true,lead:LEAD});assert.ok(list.length>=6);first.add(list[0].title);for(const item of list){assert.equal(item.mine,false);assert.ok(effectiveClothing(item.selection,CLOTHING_PIECES).every(piece=>!piece.who||piece.who===who));if(item.look){assert.ok(item.look.occasions.includes(occasion));assert.ok(!item.look.says||item.look.says===occasion||item.look.says==='Hẹn gặp',occasion+' → '+item.title);}}}
  assert.ok(first.size>=12,who+' có '+first.size+' bộ đứng đầu khác nhau');
  assert.ok(new Set(days(14).map(day=>suggestOutfits({catalog:pieces,wardrobe:{},occasion:'Đi chơi',sky:{t:30},looks,day,sample:true,lead:LEAD})[0].title)).size>=5);
 }
 const some=suggestOutfits({catalog:wearerPieces(CLOTHING_PIECES,'nam'),wardrobe:{'tee-black':'ready','trouser-khaki':'ready'},occasion:'Đi chơi',sky:SKIES.mild,looks:wearerLooks('nam'),day:DAY,sample:true,lead:LEAD})[0];assert.ok(effectiveClothing(some.selection,CLOTHING_PIECES).some(piece=>['tee-black','trouser-khaki'].includes(piece.id)),'Món đã có được ưu tiên');
 assert.equal(outfitSource(CLOTHING_LOOKS[0].selection,CLOTHING_PIECES,{}),'Bộ mẫu để xem cách ghép.');assert.equal(outfitSource(CLOTHING_LOOKS[0].selection,CLOTHING_PIECES,{'tee-cream':'ready','sneaker-white':'laundry'}),'Bộ mẫu. Bạn có hai trên bốn món.');
});

const clash=(selection,catalog)=>{const pieces=effectiveClothing(selection,catalog),type=slot=>{const piece=pieces.find(item=>item.slot===slot);return piece?garmentTraits(piece).type:'';};return ['top','shoes'].some(slot=>type(slot)==='sport')&&(['leather','heel'].includes(type('shoes'))||type('layer')==='vest')||type('layer')==='vest'&&type('top')!=='shirt'||type('bottom')==='cargo'&&['leather','heel'].includes(type('shoes'));};
test('Trộn bất ngờ mà vẫn ăn nhập, giữ đúng món đang khóa và chỉ lấy đồ trong tủ khi được bảo vậy',()=>{
 let seed=7;const random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
 for(const who of ['nam','nu']){
  const catalog=wearerPieces(CLOTHING_PIECES,who),looks=wearerLooks(who);let selection=looks[0].selection,bad=0;const seen=new Set();
  for(let turn=0;turn<200;turn++){const result=mixClothing({selection,catalog,looks,random});assert.ok(result.ok);assert.ok(clothingReady(result.selection,catalog));assert.notEqual(outfitKey(result.selection),outfitKey(selection));if(clash(result.selection,catalog))bad++;selection=result.selection;seen.add(outfitKey(selection));}
  assert.equal(bad,0,who+' không còn bộ lệch kiểu');assert.ok(seen.size>40,who+' vẫn đủ bất ngờ: '+seen.size);
  const held=mixClothing({selection:looks[1].selection,locked:['top','shoes'],catalog,looks,random});assert.equal(held.selection.top,looks[1].selection.top);assert.equal(held.selection.shoes,looks[1].selection.shoes);
 }
 const kept=CLOTHING_LOOKS.find(look=>look.id==='nam-office').selection,only=mixClothing({selection:kept,locked:['top','bottom','layer','shoes'],catalog:CLOTHING_PIECES,random});assert.ok(only.ok);assert.notEqual(only.selection.bag,kept.bag,'Khóa hết thì chỉ còn túi để đổi');assert.equal(only.selection.top,kept.top);
 const wardrobe=ready(REAL),mine=mixClothing({selection:CLOTHING_LOOKS[0].selection,catalog:real,wardrobe,onlyOwned:true,random});assert.ok(mine.ok);assert.ok(effectiveClothing(mine.selection,real).every(piece=>wardrobe[piece.id]==='ready'));
 assert.deepEqual(mixClothing({selection:CLOTHING_LOOKS[0].selection,locked:['top'],catalog:real,wardrobe,onlyOwned:true,random}).missing,['top']);assert.deepEqual(mixClothing({selection:CLOTHING_LOOKS[0].selection,catalog:real,wardrobe:{'own-ao1':'ready'},onlyOwned:true,random}).missing,['bottom','shoes']);
});

test('mở trang lần đầu là thấy đúng đồ của bên mình, giày hợp buổi, và món thay hợp hơn đứng trước',()=>{
 for(const who of ['nam','nu']){
  const pieces=wearerPieces(CLOTHING_PIECES,who),looks=wearerLooks(who);
  for(const day of days(6))for(const {id:occasion} of CLOTHING_OCCASIONS)for(const [name,sky] of Object.entries(SKIES)){
   const first=suggestOutfits({catalog:pieces,wardrobe:{},occasion,sky,looks,day,sample:true,lead:LEAD})[0],where=who+' '+day+' '+occasion+' '+name+': '+first.title;
   assert.ok(first.look||['top','bottom','layer'].some(slot=>at(first.selection,slot,pieces)?.who===who),where);assert.ok(first.exact,where);
   if(['Đi học','Di chuyển'].includes(occasion))assert.notEqual(garmentTraits(at(first.selection,'shoes',pieces)).type,'heel',where);
  }
 }
 const base={top:'shirt-blue',bottom:'trouser-charcoal',layer:'layer-none',shoes:'loafer-black',bag:'bag-none'},fit=(top,occasion)=>outfitFit({selection:{...base,top},catalog:CLOTHING_PIECES,occasion,sky:SKIES.mild,looks:CLOTHING_LOOKS});
 assert.ok(fit('shirt-white','Đi làm')>fit('tee-white','Đi làm'));assert.ok(fit('tee-white','Đi làm')>fit('jersey-blue','Đi làm'));assert.equal(outfitFit({selection:{...base,shoes:'khong-co'},catalog:CLOTHING_PIECES,occasion:'Đi làm',sky:SKIES.mild}),-99);
});

test('món đang giặt có món thay hợp với phần còn lại, không lấy món cũng chưa sẵn sàng',()=>{
 const wardrobe={'tee-black':'laundry','tee-white':'ready','shirt-blue':'laundry','jersey-blue':'ready','trouser-khaki':'ready','loafer-black':'ready','sneaker-white':'ready'},selection={top:'tee-black',bottom:'trouser-khaki',layer:'layer-none',shoes:'loafer-black',bag:'crossbody-black'};
 const other=swapForReady({selection,slot:'top',catalog:CLOTHING_PIECES,wardrobe,occasion:'Đi học',sky:SKIES.hot,looks:CLOTHING_LOOKS});assert.equal(other.id,'tee-white','Áo đấu không đi với giày da');
 assert.equal(swapForReady({selection,slot:'top',catalog:CLOTHING_PIECES,wardrobe:{'tee-black':'laundry'},occasion:'Đi học',sky:SKIES.hot}),null);
 assert.equal(swapForReady({selection:{...selection,top:'dress-black',bottom:'bottom-none'},slot:'top',catalog:CLOTHING_PIECES,wardrobe,occasion:'Đi học',sky:SKIES.hot}),null,'Váy liền chỉ thay bằng váy liền');
});

test('tên bộ ngắn, đọc là hình dung ra; đoán tính chất món tự thêm theo tên',()=>{
 for(const [name,short] of [['Sơ mi trắng đi làm','Sơ mi trắng'],['Áo thun đen của mình','Thun đen'],['Áo khoác gió xám','Khoác gió xám'],['Áo dài đỏ','Áo dài đỏ'],['Quần jean xanh đậm','Quần jean xanh đậm'],['Sneaker trắng đã cũ','Sneaker trắng'],['Áo','Áo']])assert.equal(garmentShort(own('x','top',name,'#222222')),short);
 assert.equal(outfitName({top:'own-ao2',bottom:'own-q2',layer:'layer-none',shoes:'own-g2',bag:'bag-none'},real),'Sơ mi trắng, quần tây đen');assert.equal(outfitName({top:'own-ao1',bottom:'own-q1',layer:'own-k1',shoes:'own-g1',bag:'bag-none'},real),'Khoác gió xám, thun đen');
 for(const look of CLOTHING_LOOKS){const name=outfitName(look.selection,CLOTHING_PIECES);assert.ok(name.length<=34&&!/undefined/.test(name),name);}
 assert.equal(garmentTraits(own('x','shoes','Giày lười da','#222222')).type,'leather');assert.equal(garmentTraits(own('x','top','Áo thể thao','#222222')).type,'sport');assert.equal(garmentTraits(own('x','bottom','Chân váy của em','#222222',{kind:'skirt'})).dress,1.9);assert.equal(garmentTraits(own('x','layer','Màu khác','#222222',{like:'vest-ivory'})).type,'vest');
 for(const [hex,loud] of [['#23262d',false],['#fafafa',false],['#273752',false],['#405b80',false],['#6b4328',false],['#b69a70',false],['#345bdd',true],['#b52d3f',true],['#783245',true]])assert.equal(garmentAccent(garmentTone(hex))>=.3,loud,hex);
 assert.deepEqual(nextBestSlot({tops:4,dresses:0,bottoms:2,shoes:2}),{total:16,slot:'bottom',next:24});assert.equal(nextBestSlot({tops:0,dresses:0,bottoms:0,shoes:0}).slot,'');
});
