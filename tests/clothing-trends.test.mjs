import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,statSync} from 'node:fs';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import {CLOTHING_LOOKS,CLOTHING_OCCASIONS,CLOTHING_PIECES} from '../content/clothing-catalog.ts';
import {CLOTHING_EXTRAS,EXTRA_GROUPS,EXTRA_PIECES} from '../content/clothing-extras.ts';
import {CLOTHING_TRENDS,EXTRA_SOURCE,HOT_EXTRAS,KPOP_NOTE} from '../content/clothing-trends.ts';
import {clothingHowto} from '../content/clothing-howto.ts';
import {NEW_PIECES} from '../content/clothing-new-pieces.ts';
import {TREND_LOOKS} from '../content/clothing-trend-looks.ts';
import {IDOL_LOOKS} from '../content/clothing-idol-looks.ts';
import {clothingEvent,CLOTHING_EVENTS} from '../lib/clothing-events.mjs';
import {EXTRA_LIMIT,clothingExtra,dailyExtra,extraSpot,extrasAdvice,extrasLine,extraWidth,placeExtras,readExtras,sameExtras,suggestExtras,toggleExtra,validExtras,validExtraSpots,wearerExtras} from '../lib/clothing-extras.mjs';
import {clothingLookTone,fitLayout,garmentCut} from '../lib/clothing-fit.mjs';
import {clothingMixText,effectiveClothing} from '../lib/clothing-os.mjs';
import {emptyClothing,validClothing} from '../lib/clothing-records.mjs';
import {outfitFit,suggestOutfits} from '../lib/clothing-match.mjs';
import {styleWord,trendBranches,trendKeys,trendLooks,trendOccasion,trendOfStyle,trendParts,trendSources,trendTone,wearerTrends} from '../lib/clothing-trends.mjs';
import {fitsWearer,wearerLooks,wearerPieces} from '../lib/clothing-wearer.mjs';
import {migrateClothing,prepareClothingWrite} from '../lib/wardrobe-domain.mjs';

const text=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8'),SIDES=['nam','nu'],SKIES=[null,{t:36,rain:false},{t:31,rain:false},{t:26,rain:true},{t:24,rain:false},{t:17,rain:false}];
// Chữ của app: không giục mua, không xếp hạng, không nhắc hãng; bên nam không lẫn chữ của bên nữ.
const PRESSURE=/(?<!\p{L})(?:điểm số|xếp hạng|thứ hạng|mua ngay|giảm giá|đặt hàng|phải có|must|bán chạy)(?!\p{L})|!|\.\.\./iu,BRANDS=/nike|adidas|puma|jordan|new balance|converse|crocs|uniqlo|labubu|chanel|gucci|dior|casio|ray-?ban|apple/i,WOMEN=/(?<!\p{L})(?:váy|đầm|gót nhọn|gót thấp|nữ|son)(?!\p{L})/iu;
/** Cỡ thật ghi trong tệp webp (VP8, VP8L hoặc VP8X). */
function webpSize(path){const b=readFileSync(new URL('../'+path,import.meta.url)),kind=b.toString('latin1',12,16);assert.equal(b.toString('latin1',0,4),'RIFF',path);if(kind==='VP8X')return [1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)];if(kind==='VP8L'){const bits=b.readUInt32LE(21);return [1+(bits&0x3fff),1+(bits>>14&0x3fff)];}return [b.readUInt16LE(26)&0x3fff,b.readUInt16LE(28)&0x3fff];}

test('danh mục phụ kiện: năm mươi lăm món, ảnh có thật và nhẹ, chữ gọn, đúng bên',()=>{
 assert.equal(CLOTHING_EXTRAS.length,55);assert.equal(new Set(CLOTHING_EXTRAS.map(item=>item.id)).size,55);assert.equal(new Set(CLOTHING_EXTRAS.map(item=>item.name)).size,55);assert.equal(wearerExtras('nam').length,31);assert.equal(wearerExtras('nu').length,53);
 const places=EXTRA_GROUPS.flatMap(group=>group.places);let weight=0;assert.equal(new Set(places).size,places.length,'Mỗi chỗ đeo nằm trong đúng một nhóm');
 for(const extra of CLOTHING_EXTRAS){
  const path='public/clothing-assets/extra/'+extra.id+'.webp',size=statSync(new URL('../'+path,import.meta.url)).size;weight+=size;assert.ok(size<70_000,extra.id+' '+size);assert.deepEqual(webpSize(path),[extra.width,extra.height],extra.id);
  assert.ok(places.includes(extra.place),extra.id);assert.match(extra.hex,/^#[0-9a-f]{6}$/);assert.ok(extra.level[0]<extra.level[1]&&extra.level[0]>=0&&extra.level[1]<=3,extra.id);assert.ok(extra.name.length<=28&&extra.short.length<=20&&extra.short[0]===extra.short[0].toLowerCase(),extra.name);
  assert.ok(extra.styles.length&&extra.styles.every(style=>CLOTHING_LOOKS.some(look=>look.style===style)),extra.id+': gu nào cũng có bộ mẫu');for(const line of [extra.note,extra.tip]){assert.ok(line.endsWith('.')&&line.length<=96,line);assert.doesNotMatch(line,PRESSURE,line);assert.doesNotMatch(line,BRANDS,line);if(!extra.who)assert.doesNotMatch(line+' '+extra.name,WOMEN,extra.id+': món dùng chung thì lời cũng dùng chung');}
  const spot=extraSpot(extra);assert.equal(spot.length,4);assert.ok(validExtraSpots({[extra.id]:spot},[extra.id]),extra.id);assert.ok(extraWidth(extra)>=9&&extraWidth(extra)<=34);
 }
 assert.ok(weight<1_500_000,'Cả bộ ảnh phụ kiện nhẹ hơn một tệp 1,5 MB: '+weight);assert.ok(!CLOTHING_PIECES.some(piece=>clothingExtra(piece.id)),'Phụ kiện không trùng mã với quần áo');
 assert.deepEqual(EXTRA_PIECES.map(piece=>piece.id),CLOTHING_EXTRAS.map(item=>item.id));for(const who of SIDES)for(const id of HOT_EXTRAS[who])assert.ok(clothingExtra(id)&&fitsWearer(clothingExtra(id),who),who+' '+id);
});

test('gợi ý phụ kiện: mỗi chỗ một món, một món nổi là đủ, món nào cũng có lý do và hợp dịp',()=>{
 let shown=0;
 for(const who of SIDES)for(const look of wearerLooks(who))for(const {id:occasion} of CLOTHING_OCCASIONS)for(const sky of SKIES){
  const input={selection:look.selection,catalog:CLOTHING_PIECES,occasion,sky,who,style:look.style},rows=suggestExtras(input),label=look.id+' '+occasion+' '+JSON.stringify(sky)+': '+rows.map(row=>row.extra.id);shown+=rows.length;
  assert.ok(rows.length<=EXTRA_LIMIT,label);assert.equal(new Set(rows.map(row=>row.extra.place)).size,rows.length,'Mỗi chỗ một món. '+label);assert.ok(rows.filter(row=>row.extra.loud).length<=1,'Một món nổi. '+label);
  for(const {extra,text:reason,owned,picked} of rows){assert.ok(fitsWearer(extra,who),label);assert.ok(reason.length>=8&&reason.length<=56&&!reason.endsWith('.'),reason);assert.doesNotMatch(reason,PRESSURE,reason);assert.doesNotMatch(reason,BRANDS,reason);if(who==='nam')assert.doesNotMatch(reason,WOMEN,reason);assert.equal(owned,false);assert.equal(picked,false);if(sky?.rain)assert.ok(!['kinh-ram','mu','mu-len','non','may-anh'].includes(extra.kind),label);}
  const pieces=effectiveClothing(look.selection,CLOTHING_PIECES),dress=pieces.some(piece=>piece.kind==='dress'||piece.kind==='skirt'&&piece.id!=='skirt-denim');if(dress)assert.ok(!rows.some(row=>row.extra.kind==='that-lung'),label);
 }
 assert.ok(shown>8000,String(shown));
 // Đi viếng, đi chùa, phỏng vấn thì chỉ còn món kín đáo.
 for(const who of SIDES)for(const event of CLOTHING_EVENTS)for(const look of wearerLooks(who)){const rows=suggestExtras({selection:look.selection,catalog:CLOTHING_PIECES,occasion:'Hẹn gặp',event,sky:{t:26},who});if(['vieng-tang','phong-van','le-chua'].includes(event.id))assert.ok(rows.every(row=>!row.extra.loud),event.id+' '+look.id+': '+rows.map(row=>row.extra.id));if(event.id==='vieng-tang')assert.ok(rows.every(row=>['belt-black','belt-brown','claw-tortoise','glasses-metal'].includes(row.extra.id)),look.id);}
 // Món đang có đứng trước, món đang đeo luôn còn trong danh sách.
 const clean=CLOTHING_LOOKS.find(look=>look.id==='nam-cf-shirt')||TREND_LOOKS.find(look=>look.id.startsWith('nam-cf-')),input={selection:clean.selection,catalog:CLOTHING_PIECES,occasion:'Đi chơi',sky:{t:30},who:'nam',style:clean.style},plain=suggestExtras(input),last=plain.at(-1).extra.id;
 assert.equal(suggestExtras({...input,wardrobe:{[last]:'ready'}})[0].owned,true);const kept=suggestExtras({...input,picked:[last]});assert.equal(kept[0].extra.id,last);assert.equal(kept[0].picked,true);assert.ok(kept[0].text.length>5);assert.equal(suggestExtras({...input,limit:1}).length,1);
 // Trang chính: trong ngày đứng yên, qua ngày thì đổi; có món trong tủ thì chỉ nhắc món đó.
 const days=Array.from({length:14},(_,at)=>'2026-12-'+String(at+10)),daily=day=>dailyExtra(plain,day+'x').map(item=>item.id).join();assert.equal(daily(days[0]),daily(days[0]));assert.ok(new Set(days.map(daily)).size>=2);assert.ok(days.every(day=>plain.slice(0,3).some(row=>row.extra.id===daily(day))));assert.equal(dailyExtra(suggestExtras({...input,wardrobe:{[last]:'ready'}}),'a')[0].id,last);assert.deepEqual(dailyExtra([],'a'),[]);
 // Áo váy có hoạ tiết thì món nổi phải gọi đúng màu trong hoạ tiết mới được gợi.
 const floral=suggestExtras({selection:{top:'dress-floral',bottom:'bottom-none',layer:'layer-none',shoes:'mary-jane-black',bag:'bag-burgundy'},catalog:CLOTHING_PIECES,occasion:'Hẹn gặp',sky:{t:26},who:'nu',style:'Coquette'}),bow=floral.find(row=>row.extra.id==='bow-red');assert.equal(bow?.text,'Đỏ của nơ gọi màu hoa trên váy');assert.ok(floral.every(row=>!row.extra.loud||row===bow));
 assert.deepEqual(suggestExtras({selection:{top:'layer-none',bottom:'bottom-none',layer:'layer-none',shoes:'bag-none',bag:'bag-none'},catalog:CLOTHING_PIECES,occasion:'Đi chơi'}),[],'Chưa đủ bộ thì không gợi ý');
});

test('bộ mẫu theo gu: phụ kiện đi kèm đều hợp, đeo đúng chỗ và không bị nhắc là chưa ổn',()=>{
 assert.equal(TREND_LOOKS.length,57);assert.equal(IDOL_LOOKS.length,80);assert.equal(NEW_PIECES.length,70);
 for(const look of CLOTHING_LOOKS){if(!look.extras)continue;
  assert.ok(look.extras.length>=1&&look.extras.length<=2,look.id);assert.ok(validExtras(look.extras),look.id);assert.equal(new Set(look.extras.map(id=>clothingExtra(id).place)).size,look.extras.length,look.id);for(const id of look.extras)assert.ok(fitsWearer(clothingExtra(id),look.who),look.id+' '+id);
  assert.equal(extrasAdvice(look.extras,{selection:look.selection,catalog:CLOTHING_PIECES,occasion:look.occasions[0]}),'',look.id);
  const pieces=effectiveClothing(look.selection,CLOTHING_PIECES),fit=fitLayout(pieces,{bag:true}),{worn,side}=placeExtras(look.extras,pieces,fit);assert.equal(worn.length+side.length,look.extras.length);for(const item of worn){const from=item.y+item.w*item.extra.height/item.extra.width*item.crop/100;assert.ok(item.x>=0&&item.x+item.w<=fit.width&&from>=0&&from<fit.height/2,look.id+' '+item.extra.id+' '+[item.x,from,item.w]);}
 }
 for(const piece of NEW_PIECES){assert.ok(existsSync(new URL('../public/clothing-assets/cut/'+piece.id+'.webp',import.meta.url)),piece.id);assert.doesNotMatch(piece.name+' '+piece.note,BRANDS);assert.doesNotMatch(piece.name+' '+piece.note,PRESSURE);}
});

test('trang gu: mỗi bên mười lăm gu, gu nào cũng có bộ mẫu, món làm nên gu và nguồn mở được',()=>{
 for(const who of SIDES){
  const trends=wearerTrends(who),looks=wearerLooks(who);assert.equal(trends.length,15,who);
  for(const trend of trends){
   const set=trendLooks(trend,looks);assert.ok(set.length>=4,who+' '+trend.id+' '+set.length);assert.ok(set[0].extras?.length,who+' '+trend.id+': bộ đứng đầu có phụ kiện');assert.equal(trendOfStyle(trend.style,who).id,trend.id);
   const keys=trendKeys(trend,who,{pieces:wearerPieces(CLOTHING_PIECES,who),extras:wearerExtras(who),wardrobe:{[trend.keys[who][0]]:'ready'}});assert.equal(keys.length,trend.keys[who].length,who+' '+trend.id+': món nào cũng có thật và đúng bên');assert.ok(keys.length>=4&&keys.length<=5);assert.equal(keys[0].owned,true);assert.equal(keys.filter(key=>key.owned).length,1);
   assert.ok(wearerPieces(CLOTHING_PIECES,who).some(piece=>piece.id===trend.mark[who]),who+' '+trend.id);
   const words=[trend.title,trend.say,trend.start[who],trend.avoid].join(' ');assert.doesNotMatch(words+trend.why,PRESSURE,trend.id);assert.doesNotMatch(words+trend.why,BRANDS,trend.id);if(who==='nam')assert.doesNotMatch([trend.title,trend.say,trend.start.nam,trend.avoid].join(' '),WOMEN,trend.id);assert.ok(trend.say.length<=48&&trend.why.length<=170&&trend.avoid.length<=110&&trend.start[who].length<=96,trend.id);
  }
 }
 assert.equal(trendOfStyle('Coquette','nam'),null);assert.equal(trendOfStyle('Đường phố','nu'),null);assert.ok(CLOTHING_TRENDS.every(trend=>trend.sources.every(source=>/^https:\/\//.test(source.url)&&/(?:\/| )20\d\d$/.test(source.label))),'Nguồn nào cũng ghi năm');assert.match(EXTRA_SOURCE.url,/^https:\/\//);
 assert.equal(styleWord('Thanh lịch'),'thanh lịch');assert.equal(styleWord('Y2K'),'Y2K');assert.equal(styleWord('Nét Việt'),'nét Việt');for(const name of ['Douyin','aespa','NewJeans','LE SSERAFIM','IVE','BLACKPINK','BTS'])assert.equal(styleWord(name),name,'Tên riêng giữ nguyên cách viết');assert.ok(!CLOTHING_LOOKS.some(look=>look.style==='Tối giản'));
 for(const id of ['phu-kien','cung-mau','kinh-ram','giu-phu-kien','phoi-douyin','di-concert','da-bot']){const guide=clothingHowto(id);assert.ok(guide,id);assert.equal(guide.steps.length,3);assert.doesNotMatch([guide.title,guide.note,...guide.steps.map(step=>step.text)].join(' '),PRESSURE,id);assert.doesNotMatch([guide.title,guide.note,...guide.steps.map(step=>step.text)].join(' '),BRANDS,id);}
 assert.match(clothingHowto('kinh-ram').steps[0].text,/UV400/);
});

test('Douyin đứng đầu và chia ba nhánh, rồi tới sáu nhóm nhạc; chỉ gọi tên phong cách, không mượn hình ảnh của nhóm',()=>{
 for(const who of SIDES){
  const {douyin,kpop,other}=trendParts(who),looks=wearerLooks(who);assert.equal(douyin.id,'douyin');assert.deepEqual(kpop.map(trend=>trend.id).sort(),['aespa','blackpink','bts','ive','le-sserafim','newjeans']);assert.equal(kpop[0].id,who==='nam'?'bts':'aespa');assert.equal(other.length,8);assert.equal(1+kpop.length+other.length,wearerTrends(who).length);
  const branches=trendBranches(douyin,looks,who);assert.equal(branches.length,3);assert.ok(branches.every(branch=>branch.looks.length===4&&branch.title&&branch.say.endsWith('.')),who);assert.equal(branches.flatMap(branch=>branch.looks).length,trendLooks(douyin,looks).length,'Bộ Douyin nào cũng thuộc đúng một nhánh');
  for(const trend of [douyin,...kpop]){const sources=trendSources(trend,who);assert.ok(sources.length>=1&&sources.length<=2,who+' '+trend.id);assert.ok(sources.every(source=>!source.who||source.who===who));assert.ok(clothingHowto(trend.guide),trend.id+' có bài đọc kèm');assert.equal(trendBranches(trend,looks,who).length,trend.id==='douyin'?3:1);assert.equal(clothingLookTone(trendLooks(trend,looks)[0].id),trendTone(trend,who),trend.id+': bộ mẫu cùng màu nền với trang của gu');}
  for(const trend of kpop)assert.match(trend.words,/^kpop k-pop idol hàn quốc nhóm nhạc /,trend.id+': gõ kpop, k-pop hay hàn quốc đều tìm ra');assert.match(douyin.words,/tiktok/);
 }
 assert.match(KPOP_NOTE,/không liên kết/);assert.equal(KPOP_NOTE.length<=110,true);
 // Không tệp ảnh nào mang tên nhóm, không câu nào nói như đồ chính thức.
 const words=JSON.stringify([CLOTHING_TRENDS,IDOL_LOOKS,NEW_PIECES,CLOTHING_EXTRAS]);assert.doesNotMatch(words,/chính hãng|chính thức của|merch|lightstick|độc quyền/iu);for(const piece of [...NEW_PIECES,...CLOTHING_EXTRAS])assert.doesNotMatch(piece.id+' '+piece.name,/bts|aespa|newjeans|sserafim|\bive\b|blackpink|douyin/i,piece.id);
});

test('xếp hình: áo khoác ngắn thì áo trong sơ vin, áo tay dài quá thân vẫn liền cạp, bốt cao sát chân váy, khung nới cho áo dang tay',()=>{
 const lay=(...ids)=>fitLayout(ids.map(id=>CLOTHING_PIECES.find(piece=>piece.id===id))),at=(fit,slot)=>fit.items.find(item=>item.piece.slot===slot);
 for(const [layer,hem] of [['cardigan-pink',.72],['biker-black',.87],['tweed-cream',.94],['fur-brown',.78]]){const fit=lay('tee-white','skirt-mini-black',layer,'mary-jane-black'),coat=at(fit,'layer'),skirt=at(fit,'bottom'),tee=at(fit,'top');assert.ok(tee.z<skirt.z,'Áo thun nằm dưới cạp váy: '+layer);assert.ok(skirt.y<=coat.y+coat.h*hem,'Cạp váy chạm gấu áo khoác: '+layer);}
 const plain=lay('tee-white','skirt-mini-black','overshirt-navy','sneaker-white');assert.ok(at(plain,'top').z>at(plain,'bottom').z,'Khoác dài thì áo trong vẫn thả ngoài');
 const rib=lay('rib-black','cargo-black','boot-black'),top=at(rib,'top');assert.ok(garmentCut(top.piece).hem<1&&at(rib,'bottom').y<=top.y+top.h*garmentCut(top.piece).hem,'Cạp quần dâng theo gấu thân áo, không theo cổ tay');
 const gap=shoe=>{const fit=lay('rib-black','skirt-leather',shoe);return at(fit,'shoes').y-at(fit,'bottom').y-at(fit,'bottom').h;};assert.ok(gap('boot-tall')<gap('boot-black'),'Bốt cao thì khoảng chân trần ngắn lại');
 for(const ids of [['knit-navy','wide-grey','trench-beige','loafer-black'],['tee-white','jean-wide-blue','leather-black','boot-black','crossbody-black']]){const fit=lay(...ids);for(const item of fit.items)assert.ok(item.x>=-.01&&item.x+item.w<=fit.width+8,ids.join()+' '+item.piece.id);}
 // Váy yếm và áo bóng chày đổi màu thì phần trắng, phần tay vẫn giữ nguyên, cả khi mở vạt.
 for(const [like,open] of [['dress-pinafore',false],['varsity-navy',false],['varsity-navy',true]]){const cut=garmentCut({id:'own-1',slot:like.startsWith('dress')?'top':'layer',name:'Món của mình',color:'Đỏ',hex:'#b52d3f',note:'',like,...(like.startsWith('dress')?{kind:'dress'}:{})},open);assert.ok(cut.over&&existsSync(new URL('../public'+cut.over,import.meta.url)),like);assert.deepEqual(webpSize('public'+cut.over),webpSize('public'+cut.src),like);}
});

test('ghép thử một gu: buổi không hợp thì đổi buổi, bộ hiện ra nhìn là biết gu, bộ mẫu nào cũng có lúc được gợi',()=>{
 const day='2026-12-27',ready=ids=>Object.fromEntries(ids.map(id=>[id,'ready'])),OWN={nam:['tee-white','shirt-blue','jean-blue','trouser-charcoal','sneaker-white','loafer-black','backpack-black'],nu:['tee-white','shirt-pink','dress-blue','skirt-charcoal','jean-blue','sneaker-white','loafer-black','tote-black']};
 for(const who of SIDES){
  const looks=wearerLooks(who),catalog=wearerPieces(CLOTHING_PIECES,who);
  for(const trend of wearerTrends(who)){
   const best=trendOccasion(trend,looks,'Đi làm'),set=trendLooks(trend,looks);assert.ok(set.some(look=>look.occasions.includes(best)),trend.id);if(set.some(look=>look.occasions.includes('Đi làm')))assert.equal(best,'Đi làm');if(['bong-da','y2k','acubi'].includes(trend.id))assert.equal(best,'Đi chơi',who+' '+trend.id);
   for(const wardrobe of [{},ready(OWN[who])]){const list=suggestOutfits({catalog,wardrobe,looks,occasion:best,sky:{t:30},style:trend.style,day,who,sample:true});assert.ok(list.filter(item=>item.exact).length>=2,who+' '+trend.id+': '+list.map(item=>item.title));assert.ok(list.some(item=>item.exact&&item.look?.style===trend.style),who+' '+trend.id+' có bộ mẫu đúng gu');}
   // Bộ mẫu của chính trang này thì không được phạm luật ghép của trang.
   for(const look of set)assert.ok(outfitFit({selection:look.selection,catalog,occasion:look.occasions[0],sky:{t:26},looks,who})>-6,look.id);
  }
 }
});

test('chọn và ghi phụ kiện: món cùng chỗ thay nhau, tối đa bốn, nói thẳng khi chưa ổn',()=>{
 assert.deepEqual(toggleExtra([],'cap-black').list,['cap-black']);assert.deepEqual(toggleExtra(['cap-black'],'cap-black').list,[]);const swap=toggleExtra(['cap-black','watch-gold'],'beanie-grey');assert.deepEqual(swap.list,['watch-gold','beanie-grey']);assert.equal(swap.out,'cap-black');
 const full=['cap-black','glasses-oval','chain-silver','ring-stack'];assert.equal(toggleExtra(full,'belt-black').ok,false);assert.deepEqual(toggleExtra(full,'belt-black').list,full);assert.equal(toggleExtra(full,'watch-gold').ok,true,'Cùng chỗ thì thay được dù đã đủ bốn');assert.equal(toggleExtra([],'khong-co').ok,false);
 assert.deepEqual(readExtras(['cap-black','la','cap-black',3,...full]),full);assert.deepEqual(readExtras('x'),[]);assert.ok(sameExtras(['a','b'],['b','a'])&&!sameExtras(['a'],['b']));assert.equal(extrasLine(['claw-tortoise','watch-gold']),'kẹp càng cua và đồng hồ vàng');assert.equal(extrasLine(['belt-black']),'thắt lưng đen');assert.equal(extrasLine([]),'');
 const say=(ids,selection,rest={})=>extrasAdvice(ids,{selection:{top:'tee-white',bottom:'jean-blue',layer:'layer-none',shoes:'loafer-brown',bag:'bag-none',...selection},catalog:CLOTHING_PIECES,...rest});
 assert.match(say(['belt-black'],{}),/Giày nâu/);assert.equal(say(['belt-brown'],{}),'');assert.match(say(['tie-black'],{}),/sơ mi dài tay/);assert.match(say(['belt-black'],{top:'dress-black',bottom:'bottom-none'}),/váy liền/);assert.match(say(['cap-red','glasses-sport'],{}),/hai món nổi/);assert.match(say(['glasses-oval'],{},{sky:{t:26,rain:true}}),/mưa/);assert.match(say(['bow-red'],{},{event:clothingEvent('vieng-tang')}),/Đi viếng/);
});

test('lưu phụ kiện: đi cùng bản phối và tủ đồ, mã lạ bị từ chối, nơi ghi khác không làm rơi',()=>{
 const base=emptyClothing(),board={id:'b1',name:'Đi chơi',note:'',occasion:'Đi chơi',selection:{top:'tee-white',bottom:'jean-blue',layer:'layer-none',shoes:'sneaker-white',bag:'bag-none'},day:''},state=extra=>({...base,boards:[{...board,...extra}]});
 assert.ok(validClothing(state({})));assert.ok(validClothing(state({extras:['cap-black','chain-silver'],extraAt:{'cap-black':[180,150,100,-10]}})));for(const bad of [{extras:['khong-co']},{extras:['cap-black','cap-black']},{extras:['cap-black','glasses-oval','chain-silver','ring-stack','belt-black']},{extras:'cap-black'},{extras:['cap-black'],extraAt:{'chain-silver':[1,1,100,0]}},{extras:['cap-black'],extraAt:{'cap-black':[1,1,900,0]}},{extras:['cap-black'],extraAt:[1]}])assert.equal(validClothing(state(bad)),false,JSON.stringify(bad));
 const owned=migrateClothing({...base,wardrobe:{'tee-white':'ready','watch-gold':'ready'}});assert.ok(validClothing(owned));assert.equal(owned.wardrobe['watch-gold'],'ready');assert.equal(validClothing({...owned,wardrobe:{...owned.wardrobe,'khong-co':'ready'}}),false);
 // Trang chăm đồ và những nơi chỉ biết danh mục quần áo ghi lại sổ: phụ kiện phải còn nguyên.
 const saved=prepareClothingWrite(owned,{...owned,note:'đổi ghi chú'},CLOTHING_PIECES);assert.equal(saved.wardrobe['watch-gold'],'ready');assert.ok(validClothing(saved));const gone={...saved.wardrobe};delete gone['watch-gold'];const less=prepareClothingWrite(saved,{...saved,wardrobe:gone},CLOTHING_PIECES);assert.equal(less.wardrobe['watch-gold'],undefined);assert.equal(less.wardrobe['tee-white'],'ready');
 assert.equal(validClothing({...base,selection:{...base.selection,bag:'watch-gold'}}),false,'Phụ kiện không đứng vào chỗ của túi');
 const out=clothingMixText(board.selection,CLOTHING_PIECES,'Đi chơi','','Đi chơi',['cap-black']);assert.match(out,/- Mũ lưỡi trai đen · Phụ kiện/);
});

test('kiểu dáng: chữ đọc rõ, không hoạ tiết cấm, có mặt ở cả ba bản dựng',()=>{
 const css=text('app/clothing-trend.css');assert.doesNotMatch(css,/text-transform:uppercase|repeating-linear-gradient|preserve-3d|url\(/);for(const size of css.matchAll(/font-size:(\d+(?:\.\d+)?)px/g))assert.ok(Number(size[1])>=13.5,size[0]);assert.match(css,/prefers-reduced-motion:reduce/);
 for(const [path,line] of [['app/layout.tsx','import "./clothing-trend.css";'],['web-pages/app-styles.ts','import "../app/clothing-trend.css";'],['mobile/app-styles.ts',"import '../app/clothing-trend.css';"]])assert.ok(text(path).includes(line),path);
 for(const file of ['clothing-trend','clothing-extras'])assert.doesNotMatch(text('components/'+file+'.tsx'),/<select|fetch\(|localStorage|indexedDB/,file);
});

test('smoke: đọc một gu, đeo phụ kiện, mặc, ghi vào tủ và tìm lại',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('clothing-trends-test-',runtime));
 try{
  const here=name=>new URL('./'+name,import.meta.url).pathname,outfile=dir+'/smoke.mjs';await build({entryPoints:[here('clothing-trends-smoke.tsx')],outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',sourcemap:'inline',loader:{'.css':'empty'},alias:{'next/image':new URL('../node_modules/vinext/dist/shims/image.js',import.meta.url).pathname},logLevel:'warning',plugins:[{name:'provider-boundary',setup(b){b.onResolve({filter:/^\.\/(life-workspace|account-provider|collection-save)$/},()=>({path:here('wardrobe-care-ui-fixture.tsx')}));b.onResolve({filter:/garment-cutter$/},()=>({path:here('clothing-cutter-fixture.mjs')}));}}]});
  const {stdout}=await promisify(execFile)(process.execPath,['--enable-source-maps',outfile],{cwd:new URL('../',import.meta.url),timeout:60000,maxBuffer:2*1024*1024});assert.match(stdout,/gu đang hot và phụ kiện chạy đúng/);
 }finally{await rm(dir,{recursive:true,force:true});}
});
