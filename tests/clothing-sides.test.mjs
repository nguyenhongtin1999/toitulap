import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {CLOTHING_LOOKS,CLOTHING_OCCASIONS,CLOTHING_PIECES} from '../content/clothing-catalog.ts';
import {CLOTHING_EXTRAS,EXTRA_SIDES} from '../content/clothing-extras.ts';
import {CLOTHING_FORMULAS,formulaWords} from '../content/clothing-formulas.ts';
import {CLOTHING_HOWTOS,howtoPicture,howtoStep} from '../content/clothing-howto.ts';
import {CLOTHING_RESCUE,RESCUE_NAM,rescuePicture} from '../content/clothing-rescue.ts';
import {HOT_EXTRAS} from '../content/clothing-trends.ts';
import {pieceKind} from '../lib/clothing-copy.mjs';
import {clothingExtra,extraGroups,extraSrc,suggestExtras,wearerExtras} from '../lib/clothing-extras.mjs';
import {WORN,garmentCut,wornCatalog,wornPiece,wornSide} from '../lib/clothing-fit.mjs';
import {GROUP_KINDS,GROUP_PALETTES,dealShades,groupOutfits,groupPeople,groupShades} from '../lib/clothing-group.mjs';
import {suggestOutfits} from '../lib/clothing-match.mjs';
import {clothingTrend,wearerTrends} from '../lib/clothing-trends.mjs';
import {fitsWearer,wearerCatalog,wearerLooks,wearerPiece,wearerPieces} from '../lib/clothing-wearer.mjs';

// Mỗi bên chỉ thấy đồ của bên mình: món chung thì mỗi bên một dáng, món riêng thì không sang bên kia.
const SIDES=['nam','nu'],other=who=>who==='nam'?'nu':'nam',file=path=>new URL('../public'+path,import.meta.url),piece=id=>CLOTHING_PIECES.find(item=>item.id===id),extra=id=>CLOTHING_EXTRAS.find(item=>item.id===id);
/** Cỡ thật ghi trong tệp webp (VP8, VP8L hoặc VP8X). */
function webpSize(path){const b=readFileSync(file(path)),kind=b.toString('latin1',12,16);assert.equal(b.toString('latin1',0,4),'RIFF',path);if(kind==='VP8X')return [1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)];if(kind==='VP8L'){const bits=b.readUInt32LE(21);return [1+(bits&0x3fff),1+(bits>>14&0x3fff)];}return [b.readUInt16LE(26)&0x3fff,b.readUInt16LE(28)&0x3fff];}
const CUTS=readdirSync(file('/clothing-assets/cut/')).map(name=>name.replace(/\.webp$/,'')),source=readFileSync(new URL('../lib/clothing-fit.mjs',import.meta.url),'utf8');

test('món dùng chung: quần jean, quần tây, áo cổ lọ… mỗi bên một dáng, ảnh nào cũng có thật và đúng cỡ',()=>{
 for(const [id,who] of [['jean-blue','nam'],['jean-black','nam'],['jean-wide-blue','nam'],['jean-wide-grey','nam'],['jort-blue','nam'],['wide-black','nam'],['wide-grey','nam'],['wide-beige','nam'],['trouser-charcoal','nam'],['trouser-navy','nam'],['shirt-white','nam'],['turtle-black','nam'],['cardigan-grey','nam'],['trench-beige','nam'],['blazer-check','nam'],['blazer-black','nam'],['guoc-moc','nam'],['polo-white','nu'],['polo-stripe','nu'],['boot-lace','nu']]){
  const base=piece(id),own=garmentCut(wornPiece(base,who)),far=garmentCut(wornPiece(base,other(who)));assert.ok(!base.who,id+' là món hai bên cùng có');assert.ok(own.src.includes('/'+id+'-'+who+'.webp'),id);assert.ok(far.src.includes('/'+id+'.webp'),id);assert.equal(garmentCut(base).src,far.src,'Chưa biết bên thì dùng hình chung');
  for(const open of [false,true]){const cut=garmentCut(wornPiece(base,who),open);assert.ok(existsSync(file(cut.src)),cut.src);const [w,h]=webpSize(cut.src);assert.ok(Math.abs(cut.ratio-h/w)<.004,cut.src+' '+cut.ratio+' '+h/w);}
 }
 // Không có hình nào để không: tệp có đuôi bên thì phải đang được dùng.
 for(const name of CUTS.filter(name=>/-(?:nam|nu)(?:-open)?$/.test(name))){const key=name.replace(/-open$/,'');assert.ok(source.includes("'"+key+"':[")||key.startsWith('shape-')||CLOTHING_PIECES.some(item=>item.id===key),name);}
});

test('món tự thêm: “giống” món chung thì cũng theo dáng của bên đang xem, kể cả khi tô màu khác',()=>{
 const own=(like,slot)=>({id:'own-1',slot,name:'Món của mình',color:'Xanh rêu',hex:'#5c6b46',note:'',like});
 for(const [like,slot,who] of [['jean-blue','bottom','nam'],['trouser-navy','bottom','nam'],['wide-grey','bottom','nam'],['turtle-black','top','nam'],['trench-beige','layer','nam'],['guoc-moc','shoes','nam'],['canvas-cream','bag','nam'],['polo-white','top','nu'],['boot-lace','shoes','nu']]){
  const mine=garmentCut(wornPiece(own(like,slot),who)),far=garmentCut(wornPiece(own(like,slot),other(who)));assert.ok(mine.src.includes('-'+who+'.webp'),like+' '+mine.src);assert.ok(!/-(?:nam|nu)\.webp/.test(far.src),far.src);assert.ok(existsSync(file(mine.src)),mine.src);const [w,h]=webpSize(mine.src);assert.ok(Math.abs(mine.ratio-h/w)<.004,mine.src);
 }
 const bag={id:'own-2',slot:'bag',name:'Túi của tôi',color:'Đen',hex:'#23262d',note:''};assert.ok(garmentCut(wornPiece(bag,'nam')).src.endsWith('shape-bag-nam.webp'),'Túi chưa rõ kiểu của bên nam là túi đeo chéo, không phải túi xách tay');assert.ok(garmentCut(wornPiece(bag,'nu')).src.endsWith('shape-bag.webp'));
 assert.equal(pieceKind(wornPiece(piece('canvas-cream'),'nam')),'crossbody');assert.equal(pieceKind(wornPiece(piece('canvas-cream'),'nu')),'tote');assert.equal(pieceKind(piece('canvas-cream')),'tote');
});

test('dấu của bên chỉ nằm trong lúc bày hình: dữ liệu lưu lại không thêm gì, cùng một món thì nhận đúng một đối tượng',()=>{
 for(const who of SIDES){
  const list=wearerCatalog(who);assert.equal(list.length,CLOTHING_PIECES.length);assert.equal(wornSide(list),who);assert.equal(JSON.stringify(list),JSON.stringify(CLOTHING_PIECES));for(const item of list){assert.equal(item[WORN],who);assert.deepEqual(Object.keys(item),Object.keys(piece(item.id)));}
  assert.equal(wornPiece(piece('jean-blue'),who),wornPiece(piece('jean-blue'),who));assert.equal(wearerPiece('jean-blue',who)[WORN],who);assert.ok(wearerPieces(CLOTHING_PIECES,who).every(item=>fitsWearer(item,who)));
 }
 assert.equal(wornSide(CLOTHING_PIECES),null);assert.equal(wornCatalog(CLOTHING_PIECES,null),CLOTHING_PIECES);
});

test('bộ mẫu: đúng bên từ quần áo tới phụ kiện, bộ nữ luôn có món của đồ nữ và không trùng bộ nam',()=>{
 const key=look=>['top','bottom','layer'].map(slot=>look.selection[slot]).join('+'),men=new Map(wearerLooks('nam').map(look=>[key(look),look.id])),seen=new Map();
 for(const look of CLOTHING_LOOKS){
  for(const id of Object.values(look.selection)){const item=piece(id);assert.ok(item,look.id+' '+id);assert.ok(fitsWearer(item,look.who),look.id+' có món của bên kia: '+item.name);}
  for(const id of look.extras||[])assert.ok(extra(id)&&fitsWearer(extra(id),look.who),look.id+' có phụ kiện của bên kia: '+id);
  const whole=look.who+Object.values(look.selection).join('+');assert.ok(!seen.has(whole),look.id+' trùng '+seen.get(whole));seen.set(whole,look.id);
 }
 // Bộ “office” có ảnh người mẫu nữ mặc thật nên giữ nguyên.
 for(const look of wearerLooks('nu').filter(look=>look.id!=='office')){assert.ok(['top','bottom','layer'].some(slot=>piece(look.selection[slot]).who==='nu'),look.id+' chưa có món nào của đồ nữ');assert.ok(!men.has(key(look)),look.id+' giống bộ nam '+men.get(key(look)));}
});

test('phụ kiện: cà vạt của đồ nam, nơ cổ của đồ nữ, món chung thì mỗi bên một mẫu có ảnh đúng cỡ',()=>{
 const ids=who=>new Set(wearerExtras(who).map(item=>item.id));
 for(const id of ['tie-black','tie-stripe']){assert.ok(ids('nam').has(id));assert.ok(!ids('nu').has(id),id);}for(const id of ['ribbon-black','ribbon-stripe','beret-black','pearl-necklace','choker-black','bow-black','earring-hoop','charm-bear']){assert.ok(ids('nu').has(id),id);assert.ok(!ids('nam').has(id),id);}
 for(const [id,sides] of Object.entries(EXTRA_SIDES))for(const [who,change] of Object.entries(sides)){
  const shown=clothingExtra(id,who),plain=clothingExtra(id);assert.ok(!extra(id).who,id+' là món hai bên cùng có');assert.equal(shown.id,id);assert.equal(shown.name,plain.name,'Tên giữ nguyên để tủ đồ không đổi chữ');assert.equal(shown.place,plain.place);assert.ok(extraSrc(shown).endsWith('/'+change.art+'.webp'));assert.ok(existsSync(file(extraSrc(shown))),change.art);assert.deepEqual(webpSize(extraSrc(shown)),[shown.width,shown.height],change.art);assert.notEqual(extraSrc(shown),extraSrc(clothingExtra(id,other(who))),id);
  for(const line of [shown.note,shown.tip])assert.ok(line.endsWith('.')&&line.length<=96,line);if(who==='nam')assert.doesNotMatch(shown.note+shown.tip+shown.color,/(?<!\p{L})(?:váy|nữ|tim|hồng|ngọc trai|nơ)(?!\p{L})/iu,id);
 }
 assert.ok(existsSync(file('/clothing-assets/extra/ribbon-black.webp'))&&existsSync(file('/clothing-assets/extra/ribbon-stripe.webp')));
 for(const who of SIDES){for(const id of HOT_EXTRAS[who])assert.ok(ids(who).has(id),who+' '+id);assert.equal(new Set(wearerExtras(who).map(item=>extraSrc(item))).size,wearerExtras(who).length);}
});

test('gợi ý mỗi ngày: bên nào cũng chỉ ra đồ và phụ kiện của bên đó, trời nào và buổi nào cũng vậy',()=>{
 for(const who of SIDES){const catalog=wearerPieces(CLOTHING_PIECES,who),looks=wearerLooks(who);
  for(const {id:occasion} of CLOTHING_OCCASIONS)for(const sky of [{t:35},{t:27,rain:true},{t:16}]){const list=suggestOutfits({catalog,wardrobe:{},looks,occasion,sky,style:'',day:'2027-01-02',who,sample:true});assert.ok(list.length>2,who+' '+occasion);
   for(const item of list){for(const id of Object.values(item.selection))assert.ok(fitsWearer(piece(id),who),who+' '+occasion+': '+id);for(const row of suggestExtras({selection:item.selection,catalog,occasion,sky,who}))assert.ok(fitsWearer(row.extra,who),who+' '+row.extra.id);}}
 }
});

test('công thức, gu, ảnh nhóm: mỗi người một bên thì đồ cũng đúng bên của người đó',()=>{
 for(const formula of CLOTHING_FORMULAS)for(const who of SIDES)for(const row of formula.pair[who])for(const id of Object.values(row)){const item=piece(id);if(item)assert.ok(fitsWearer(item,who),formula.id+' '+who+' '+id);}
 for(const who of SIDES)for(const trend of wearerTrends(who)){for(const id of [trend.mark[who],...trend.keys[who]]){const item=piece(id)||extra(id);assert.ok(item&&fitsWearer(item,who),who+' '+trend.id+' '+id);}if(who==='nu')assert.doesNotMatch([trend.say,trend.why,trend.start.nu,trend.avoid].join(' '),/cà vạt/i,trend.id);if(trend.guide){const howto=CLOTHING_HOWTOS.find(item=>item.id===trend.guide);assert.ok(!howto||fitsWearer(howto,who),who+' '+trend.id+' → '+trend.guide);}}
 assert.equal(clothingTrend('bts','nam').guide,'ca-vat');assert.notEqual(clothingTrend('bts','nu').guide,'ca-vat');assert.equal(clothingTrend('khong-co','nu'),null);
 for(const palette of GROUP_PALETTES){const shades=groupShades(palette);for(const kind of GROUP_KINDS)for(const me of SIDES){const people=dealShades({people:groupPeople(kind.id,kind.max,me),shades});for(const [index,{main,selection}] of groupOutfits({people,shades,tet:false}).entries()){const who=people[index].w;for(const id of Object.values(selection)){const item=id===main.id?null:piece(id);if(item)assert.ok(fitsWearer(item,who),palette.title+' '+who+' '+id);}}}}
});

test('cẩm nang và cứu nguy: bước nào vẽ trên đồ của riêng một bên thì bên kia có hình riêng',()=>{
 for(const howto of CLOTHING_HOWTOS)for(const who of SIDES)if(fitsWearer(howto,who))howto.steps.forEach((_,at)=>{const src=howtoPicture(howto.id,at,who);assert.ok(existsSync(file(src)),src);const words=howtoStep(howto,at,who);if(who==='nam')assert.doesNotMatch(words.title+words.text+words.alt,/(?<!\p{L})(?:váy|đầm|trâm|nữ)(?!\p{L})/iu,howto.id+' '+(at+1));});
 for(const [id,step] of [['do-do',2],['do-cu',5],['so-vin',0],['so-vin',1],['so-vin',2],['cuc-ao',1],['cung-mau',0],['cung-mau',1],['phu-kien',1],['kinh-ram',1],['quang-khan',0],['quang-khan',1],['quang-khan',2]])assert.notEqual(howtoPicture(id,step,'nam'),howtoPicture(id,step,'nu'),id+' '+(step+1));
 const names=new Set(CLOTHING_RESCUE.flatMap(problem=>[problem.id,...problem.ways.flatMap(way=>way.steps.map(step=>step.picture))]));
 for(const name of names)for(const who of SIDES)assert.ok(existsSync(file(rescuePicture(name,who))),name+' '+who);for(const name of RESCUE_NAM){assert.ok(names.has(name),name);assert.ok(rescuePicture(name,'nam').endsWith('-nam.webp'));assert.equal(rescuePicture(name),rescuePicture(name,'nu'));}
});

test('lời ở từng bên: bên đồ nam không nhắc váy, nơ, kẹp tóc; bên đồ nữ không nhắc cà vạt',()=>{
 const X={nam:/(?<!\p{L})(?:váy|đầm|nơ cổ|nơ tóc|chiếc nơ|kẹp tóc|kẹp càng|kẹp màu|ngọc trai|mũ nồi|cao gót|giày gót|gót thấp|son|bờm|băng đô|tất bèo|hai dây|baby tee|croptop|mary jane|búp bê|khăn lụa|khuyên tai|tiểu thư|nữ|áo ngắn ôm)(?!\p{L})/iu,nu:/(?<!\p{L})(?:cà vạt|bạn nam|râu)(?!\p{L})/iu};
 for(const who of SIDES){const say=(where,...lines)=>{for(const line of lines.flat(4))assert.doesNotMatch(line||'',X[who],who+' '+where+': '+line);};
  for(const look of wearerLooks(who))say(look.id,look.title,look.note,look.alt,look.tips||[]);
  for(const item of wearerPieces(CLOTHING_PIECES,who))say(item.id,item.name,item.note);
  for(const item of wearerExtras(who))say(item.id,item.name,item.short,item.note,item.tip,item.color);
  for(const trend of wearerTrends(who))say(trend.id,trend.say,trend.why,trend.start[who],trend.avoid,(trend.branches?.[who]||[]).map(branch=>branch.title+' '+branch.say));
  for(const formula of CLOTHING_FORMULAS){const words=formulaWords(formula,who);say(formula.id,words.say,words.why,words.how,words.stop,words.need);}
  for(const howto of CLOTHING_HOWTOS.filter(item=>fitsWearer(item,who)))say(howto.id,howto.title,howto.note,howto.tip,howto.steps.map((_,at)=>{const step=howtoStep(howto,at,who);return [step.title,step.text,step.alt];}),(howto.codes||[]).map(code=>[code.title,code.also]));
 }
 assert.deepEqual(extraGroups('nam').map(group=>group.title).slice(0,2),['Mũ','Kính']);assert.deepEqual(extraGroups('nu').map(group=>group.title).slice(0,2),['Mũ, tóc','Kính']);for(const who of SIDES)for(const group of extraGroups(who))assert.ok(wearerExtras(who).some(item=>group.places.includes(item.place)),who+' '+group.title);
});

test('chỗ trống vẽ mờ cũng theo đúng bên: bên đồ nữ là chân váy, bên đồ nam là quần',()=>{
 const text=name=>readFileSync(new URL('../components/'+name,import.meta.url),'utf8');
 for(const [name,nu,nam] of [['clothing-now.tsx','skirt-charcoal','trouser-navy'],['clothing-week.tsx','skirt-cream','trouser-cream']]){assert.ok(text(name).includes("==='nu'?'"+nu+"':'"+nam+"'"),name);assert.ok(fitsWearer(piece(nu),'nu')&&!fitsWearer(piece(nu),'nam'),nu);assert.ok(fitsWearer(piece(nam),'nam'),nam);}
});
