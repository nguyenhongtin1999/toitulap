import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import {CLOTHING_GUIDES,CLOTHING_OCCASIONS,CLOTHING_PIECES} from '../content/clothing-catalog.ts';
import {CLOTHING_FORMULAS,REPLACED_GUIDES,clothingFormula} from '../content/clothing-formulas.ts';
import {FORMULA_IDS,countColours,followsFormula,formulaLayout,formulaOutfits,formulasOf} from '../lib/clothing-formulas.mjs';
import {colourAt,copyNote,copySelection,copyTitle,faceSpot,headKept,kindFor,matchOutfit,photoView,pieceKind,readOutfit} from '../lib/clothing-copy.mjs';
import {HUE_ROUNDS,hueFit,hueOf,huePieces,hueSay,hueScore,nearFace,readHue,wornGap} from '../lib/clothing-hue.mjs';
import {SIZE_TYPES,gridSizes,pickSize,readSizeCard,readSizeTable,sizeAsk,sizeFlat,sizeNumber,sizeParts,sizeSay,sizeText,sizeTwin} from '../lib/clothing-size.mjs';
import {outfitReasons,suggestOutfits} from '../lib/clothing-match.mjs';
import {emptyDayBook,readDayBook} from '../lib/clothing-day.mjs';
import {CLOTHING_WEATHER} from '../lib/clothing-records.mjs';
import {effectiveClothing} from '../lib/clothing-os.mjs';
import {garmentKind} from '../lib/clothing-kinds.mjs';
import {ROLL_COLOURS} from '../lib/clothing-roll.mjs';
import {wearerLooks,wearerPieces} from '../lib/clothing-wearer.mjs';
import {figure} from './clothing-figure.mjs';

const text=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8'),TODAY='2026-12-27',OCC=CLOTHING_OCCASIONS.map(item=>item.id),hex=name=>ROLL_COLOURS.find(item=>item.name===name).hex,colour=name=>({name,hex:hex(name)});
const CLOSET={nam:['tee-white','tee-black','shirt-blue','shirt-white','polo-navy','jean-blue','trouser-charcoal','trouser-khaki','sneaker-white','loafer-black','overshirt-navy','crossbody-black'],nu:['tee-white','tee-butter','shirt-pink','shirt-blue','dress-blue','dress-rose','trouser-navy','skirt-charcoal','jean-blue','sneaker-white','loafer-black','heel-cream','overshirt-cream','tote-black']};
const ready=ids=>Object.fromEntries(ids.map(id=>[id,'ready'])),parts=selection=>effectiveClothing(selection,CLOTHING_PIECES),mine=who=>wearerPieces(CLOTHING_PIECES,who);

test('tám công thức: đủ hình trước và sau cho từng bên, bộ sau đúng công thức còn bộ trước thì chưa',()=>{
 assert.equal(CLOTHING_FORMULAS.length,8);assert.deepEqual(CLOTHING_FORMULAS.map(item=>item.id),FORMULA_IDS);assert.equal(clothingFormula('kep-mau').title,'Kẹp màu');assert.ok(!clothingFormula('khong-co'));
 for(const formula of CLOTHING_FORMULAS){
  assert.ok(formula.title.length<=24,formula.title);assert.ok(formula.say.length<=96,formula.say);assert.ok(formula.short.length<=48,formula.short);assert.equal(formula.how.length,3);assert.ok(formula.sources.length);for(const source of formula.sources)assert.match(source.url,/^https:\/\//);
  for(const who of ['nam','nu']){const known=new Set(mine(who).map(piece=>piece.id)),[before,after]=formula.pair[who],note=formula.id+' '+who;for(const selection of [before,after]){for(const id of Object.values(selection))assert.ok(known.has(id),note+': '+id);assert.ok(parts(selection).length>=2,note);}
   if(formula.id!=='mot-phan-ba')assert.notDeepEqual(before,after,note);assert.ok(followsFormula(formula.id,after,CLOTHING_PIECES),note+': bộ sau đúng công thức');if(formula.id!=='mot-phan-ba')assert.ok(!followsFormula(formula.id,before,CLOTHING_PIECES),note+': bộ trước chưa đúng');else assert.equal(before.top,after.top,'Một phần ba là cách sơ vin, vẫn những món đó');
   const [a,b]=[before,after].map(selection=>formulaLayout(selection,CLOTHING_PIECES,{}));assert.equal(a.width,b.width,note+': hai bộ cùng khung');for(const item of [...a.items,...b.items])assert.ok(item.w>0&&item.h>0&&item.x+item.w<=a.width+1,note);}
  assert.doesNotMatch([formula.title,formula.say,formula.why,formula.stop,...formula.how].join(' '),/điểm gu|chấm điểm|sai lầm|phải có/i,formula.id);
 }
 assert.equal(countColours(['#fafafa','#f3f3f0','#273752']).length,2,'Hai món trắng tính một màu');
});

test('công thức thử bằng tủ của mình: bộ nào đưa ra cũng đúng công thức, tủ chưa đủ thì nói là bộ mẫu',()=>{
 for(const who of ['nam','nu']){const catalog=mine(who),wardrobe=ready(CLOSET[who]),base={catalog,wardrobe,looks:wearerLooks(who),occasion:'Đi chơi',sky:{t:27},day:TODAY,who,count:3};
  for(const id of FORMULA_IDS){const own=formulaOutfits({...base,id}),sample=formulaOutfits({...base,id,sample:true});assert.ok(own.length<=3,id);for(const outfit of own){assert.ok(followsFormula(id,outfit.selection,CLOTHING_PIECES),who+' '+id);assert.ok(parts(outfit.selection).filter(piece=>piece.slot!=='bag').every(piece=>wardrobe[piece.id]),'Chỉ dùng đồ có trong tủ');}assert.ok(sample.length>=1,who+' '+id+' luôn có bộ mẫu');}
  assert.ok(FORMULA_IDS.filter(id=>formulaOutfits({...base,id}).length).length>=6,who+': tủ hơn chục món thử được phần lớn công thức');}
 for(const id of REPLACED_GUIDES)assert.ok(CLOTHING_GUIDES.some(guide=>guide.id===id),'Bài được thay vẫn còn trong kho để người quản trị dùng lại: '+id);
});

const read=(look,who='nam',size=[180,240])=>{const shot=figure(...size,look);return readOutfit(shot.data,shot.width,shot.height,{who});},kinds=found=>found.pins.map(pin=>pin.kindId+' '+pin.colour.name);
test('đọc ảnh: nhận ra áo, lớp khoác, quần, giày và đặt dấu đúng trên vải',()=>{
 const plain=read({});assert.equal(plain.person,true);assert.deepEqual(kinds(plain),['tee Trắng','jeans Xanh jean','sneaker Đen']);
 const [top,bottom,shoes]=plain.pins;assert.ok(top.y>.2&&top.y<.45&&Math.abs(top.x-.5)<.12);assert.ok(bottom.y>.45&&bottom.y<.75);assert.ok(shoes.y>.86);
 assert.deepEqual(kinds(read({layer:'#273752',bottom:'#eadfc8',shoes:'#fafafa'})).slice(1),['tee Trắng','chino Kem','sneaker Trắng']);assert.match(kinds(read({layer:'#273752'}))[0],/^(?:denim|overshirt) Navy$/);
 const layered=read({layer:'#273752'});assert.ok(Math.abs(layered.pins[0].x-layered.pins[1].x)>.06,'Dấu của lớp khoác không trùng dấu áo trong');
 assert.deepEqual(kinds(read({strap:true})),['tee Trắng','jeans Xanh jean','sneaker Đen'],'Quai túi không bị nhận thành một lớp áo');
 assert.deepEqual(kinds(read({short:false,top:'#a7cbe4',bottom:'#273752'})),['shirt Xanh nhạt','trouser Navy','loafer Đen']);
 assert.deepEqual(kinds(read({dress:true,top:'#a7cbe4',shoes:'#fafafa'},'nu')),['dress Xanh nhạt','sneaker Trắng']);assert.match(kinds(read({bare:true,bottom:'#23262d'})).join(),/short Đen/);
 const half=read({crop:.55,short:false,top:'#23262d'});assert.ok(half.pins.length<=2&&!half.pins.some(pin=>garmentKind(pin.kindId).slot==='shoes'),'Ảnh nửa người thì không bịa ra giày');
 assert.deepEqual(readOutfit(new Uint8ClampedArray(60*60*4),60,60,{who:'nam'}),{pins:[],person:false});
 // Chạm vào đâu đọc màu ở đó, kể cả đúng chỗ nếp gấp.
 const shot=figure(180,240,{ground:'#9aa59a'});assert.equal(colourAt(shot.data,180,240,.5,.3).name,'Trắng');assert.equal(colourAt(shot.data,180,240,.46,.6).name,'Xanh jean');assert.equal(colourAt(shot.data,180,240,.46,.6).hex,hex('Xanh jean'));
 assert.equal(kindFor([],.3,'nam'),'tee');assert.equal(kindFor([],.3,'nu'),'shirt');assert.equal(kindFor(plain.pins.slice(0,1),.62,'nam'),'trouser');assert.equal(kindFor(plain.pins.slice(0,2),.93,'nam'),'sneaker');assert.equal(kindFor(plain.pins,.3,'nam'),'overshirt');
});

test('tìm món giống trong tủ: nói đúng là có, gần giống hay còn thiếu, không dùng một món hai lần',()=>{
 const closet=mine('nam'),wardrobe=ready(CLOSET.nam),pin=(kindId,name,y=.5)=>({kindId,colour:colour(name),x:.5,y}),grades=(pins,own=wardrobe)=>matchOutfit({pins,closet,wardrobe:own}).map(row=>row.grade+' '+(row.piece?.id||'—'));
 assert.deepEqual(grades([pin('denim','Xanh jean'),pin('tee','Trắng'),pin('chino','Be'),pin('sneaker','Đen')]),['near overshirt-navy','same tee-white','same trouser-khaki','swap sneaker-white'],'Thiếu sneaker đen thì sneaker trắng gần hơn giày lười đen');
 assert.deepEqual(grades([pin('polo','Hồng')]).map(row=>row.split(' ')[0]),['swap'],'Áo xanh nhạt không phải món gần giống của áo hồng');assert.deepEqual(grades([pin('tee','Trắng'),pin('long-tee','Trắng')]).map(row=>row.split(' ')[1]).filter((id,index,all)=>all.indexOf(id)===index).length,2);
 assert.deepEqual(grades([pin('dress','Đen')],wardrobe),['none —']);assert.equal(matchOutfit({pins:[pin('tee','Trắng')],closet,wardrobe:{...wardrobe,'tee-white':'laundry'}})[0].wash,true);
 for(const piece of CLOTHING_PIECES.filter(piece=>piece.kind!=='none'))assert.equal(garmentKind(pieceKind(piece)).slot,piece.slot,piece.id);
 const rows=matchOutfit({pins:[pin('tee','Trắng'),pin('jeans','Xanh jean'),pin('sneaker','Trắng')],closet,wardrobe}),whole=copySelection({rows,samples:closet});assert.deepEqual([whole.selection.top,whole.selection.bottom,whole.selection.shoes,whole.selection.layer,whole.ready],['tee-white','jean-blue','sneaker-white','layer-none',true]);
 const part=copySelection({rows:rows.slice(0,1),samples:closet});assert.equal(part.ready,false);const filled=copySelection({rows:rows.slice(0,1),samples:closet,fill:{top:'shirt-blue',bottom:'jean-blue',layer:'layer-none',shoes:'loafer-black',bag:'bag-none'}});assert.deepEqual(filled.added,['bottom','shoes']);assert.equal(filled.selection.top,'tee-white','Món tìm từ ảnh giữ nguyên');assert.equal(filled.ready,true);
 const girl=mine('nu'),dressed=copySelection({rows:matchOutfit({pins:[pin('dress','Xanh nhạt'),pin('sneaker','Trắng')],closet:girl,wardrobe:ready(CLOSET.nu)}),samples:girl});assert.deepEqual([dressed.selection.top,dressed.selection.bottom,dressed.ready],['dress-blue','bottom-none',true]);
 const say=(...grades)=>copyTitle(grades.map(grade=>({grade})));assert.equal(say('same','near','swap','same'),'Giống 3 trên 4 món');assert.equal(say('same','near'),'Có đủ cả 2 món');assert.equal(say('swap','none'),'Chưa có món nào giống');assert.equal(say('same'),'Bạn có đúng món này');assert.equal(say('none'),'Món này bạn chưa có');
 assert.equal(copyNote({grade:'near',wash:false},'khoác navy'),'Bạn có khoác navy, gần giống');assert.equal(copyNote({grade:'swap',wash:true},'sneaker trắng'),'Chưa có, tạm dùng sneaker trắng, đang giặt');assert.equal(copyNote({grade:'none',wash:false},''),'Chưa có món nào thay được');
});

test('khung ảnh hẹp: lúc nào cũng nằm trong ảnh, đúng tỉ lệ, thấy đủ dấu',()=>{
 for(const [width,height] of [[720,900],[900,1600],[1600,900],[1000,1000]])for(const aspect of [.43,.6,1])for(const area of [[.3,.03,.68,.92],[0,0,1,1],[.05,.2,.4,.9]]){
  const pins=[{x:area[0]+.1,y:.3},{x:area[2]-.1,y:.6}],view=photoView({width,height,area,pins,aspect}),note=[width,height,aspect,area].join();assert.ok(view.x>=0&&view.y>=0&&view.x+view.w<=1.0001&&view.y+view.h<=1.0001,note);assert.ok(Math.abs(view.w*width/(view.h*height)-aspect)<.001,note);}
 const view=photoView({width:720,height:900,area:[.3,.03,.68,.92],pins:[{x:.4,y:.3},{x:.58,y:.85}],aspect:.5});assert.ok(view.x<.4&&view.x+view.w>.58);
});

test('màu hợp với bạn: tám lượt ấm và mát, không xếp loại da, chỉ giữ màu đã chọn',()=>{
 assert.equal(HUE_ROUNDS.length,8);for(const [warm,cool] of HUE_ROUNDS){assert.ok(warm.name.length<=12&&cool.name.length<=12);assert.ok(wornGap(warm.hex,cool.hex)>7,warm.name+' và '+cool.name+' phải khác nhau rõ');}
 const WARM={d:TODAY,c:[0,0,0,0,0,0,0,0]},COOL={d:TODAY,c:[1,1,1,1,1,1,1,1]},EVEN={d:TODAY,c:[2,2,2,2,2,2,2,2]};
 assert.deepEqual(readHue(WARM),WARM);assert.deepEqual(readHue({...COOL,off:1,them:'x'}),{...COOL,off:1});for(const odd of [null,{},{d:'mai',c:WARM.c},{d:TODAY,c:[0,1]},{d:TODAY,c:[0,0,0,0,0,0,0,3]}])assert.equal(readHue(odd),null);
 assert.equal(hueSay(WARM.c),'Bạn nghiêng về màu ấm.');assert.equal(hueSay(COOL.c),'Bạn nghiêng về màu mát.');assert.equal(hueSay([0,1,0,1,0,1,2,2]),'Bạn hợp cả màu ấm lẫn màu mát.');assert.equal(hueOf(0,2).length,2);
 const fit=(name,hue)=>hueFit(hex(name),hue);assert.equal(fit('Trắng',COOL).ok,true);assert.equal(fit('Kem',COOL).ok,false);assert.equal(fit('Kem',WARM).ok,true);assert.equal(fit('Xanh ngọc',WARM).ok,false);assert.equal(fit('Xanh ngọc',WARM).pick.name,'Xanh ô liu');assert.equal(fit('Xanh rêu',WARM).ok,true);assert.equal(fit('Đen',COOL).ok,true);assert.equal(fit('Nâu',COOL).ok,false);
 for(const name of ['Navy','Xanh jean','Xanh nhạt','Xanh dương'])assert.equal(fit(name,COOL).pick.name,'Xanh dương',name+' cùng họ xanh dương');for(const name of ROLL_COLOURS.map(item=>item.name)){const seen=fit(name,EVEN);if(seen)assert.equal(seen.ok,true,name);}
 assert.equal(fit('Tím',COOL),null,'Màu không có trong tám lượt thì không đoán');assert.equal(hueFit('#ffffff',null),null);
 const girl=mine('nu'),wardrobe=ready(CLOSET.nu),liked=huePieces(girl,wardrobe,COOL);assert.ok(liked.some(piece=>piece.id==='shirt-pink')&&liked.every(piece=>nearFace(piece)&&wardrobe[piece.id]));assert.ok(!liked.some(piece=>piece.id==='overshirt-cream'));
 // Gợi ý: đủ để bộ đúng màu đứng trước, không đổi luật; tắt thì như chưa có.
 const base={catalog:girl,wardrobe,looks:wearerLooks('nu'),occasion:'Đi chơi',sky:{t:27},day:TODAY,who:'nu'},tops=hue=>suggestOutfits({...base,hue}).map(outfit=>outfit.selection.top);
 assert.deepEqual(tops({...COOL,off:1}),tops(null));assert.equal(hueScore([girl.find(piece=>piece.id==='jean-blue')],COOL),0,'Quần không xét');assert.ok(hueScore([girl.find(piece=>piece.id==='shirt-pink')],COOL)>0);assert.ok(Math.abs(hueScore([girl.find(piece=>piece.id==='shirt-pink')],COOL))<1);
 for(const outfit of suggestOutfits({...base,hue:COOL}))assert.equal(outfit.exact,suggestOutfits({...base}).find(item=>item.id===outfit.id)?.exact??outfit.exact,'Bảng màu không biến bộ chưa hợp thành hợp');
 const selection={top:'shirt-pink',bottom:'jean-blue',layer:'layer-none',shoes:'sneaker-white',bag:'bag-none'},why=hue=>outfitReasons({selection,catalog:girl,occasion:'Đi chơi',sky:{t:27},who:'nu',hue}).map(reason=>reason.text).join('|');assert.match(why(COOL),/Áo đúng tông trong bảng màu của bạn/);assert.doesNotMatch(why(WARM),/bảng màu của bạn/);assert.doesNotMatch(why({...COOL,off:1}),/bảng màu của bạn/);
 const face=figure(200,240,{crop:.32,ground:''}),spot=faceSpot(face.data,200,240);assert.ok(spot&&Math.abs(spot.x-.5)<.02&&Math.abs(spot.chin-.421)<.02&&Math.abs(spot.w-.35)<.03&&spot.top>.08&&spot.top<.2,JSON.stringify(spot));assert.equal(faceSpot(new Uint8ClampedArray(40*40*4),40,40),null);
 // Tóc bị bộ tách nền cắt mất thì phải biết, để bày ảnh gốc thay cho một mái tóc bị xén.
 const cropped=face.data.slice();for(let at=0;at<cropped.length;at+=4)if(cropped[at]<60)cropped[at+3]=0;assert.ok(headKept(face.data,200,240,spot)>.95);assert.ok(headKept(cropped,200,240,faceSpot(cropped,200,240))<.2);
});

const TABLES=[
 ['ao','M: dài 68 rộng 50 vai 44\nL: dài 70 rộng 52 vai 46','M b68 a50 c44 L b70 a52 c46'],
 ['ao','Size M: Dài 68cm, Ngực 100cm, Vai 44cm, Tay 22cm\nSize L: Dài 70cm, Ngực 104cm, Vai 46cm, Tay 23cm','M b68 a50 c44 d22 L b70 a52 c46 d23'],
 ['ao','- Size S : dài 66 x ngang 49\n- Size M : dài 68 x ngang 51,5','S b66 a49 M b68 a51.5'],
 ['ao','Size\tDài áo\tNgang ngực\tVai\tTay\nM\t68\t49\t44\t22\nL\t70\t53\t46\t23','M b68 a49 c44 d22 L b70 a53 c46 d23'],
 ['ao','Size Dài Rộng Vai\nM 68 50 44\nL 70 52 46','M b68 a50 c44 L b70 a52 c46'],
 ['ao','Size Dài áo - Rộng vai\nM 68 44\nL 70 46','M b68 c44 L b70 c46'],
 ['ao','Size | M | L\nNgang ngực | 49 | 53\nDài áo | 68 | 70','M a49 b68 L a53 b70'],
 ['ao','Size\nDài áo\nRộng ngực\nM\n68\n50\nL\n70\n52\nXL\n72\n54','M b68 a50 L b70 a52 XL b72 a54'],
 ['ao','M(45-55kg): D68 R50\nL(55-65kg): D70 R52','M b68 a50 L b70 a52'],
 ['ao','S dài 66cm rộng 48cm (45-52kg)\nM dài 68cm rộng 50cm (52-60kg)','S b66 a48 M b68 a50'],
 ['ao','Freesize dài 65 ngực 98 dưới 60kg','Free size b65 a49'],
 ['quan','Size\t28\t29\t30\nVòng eo\t72\t74.5\t77\nVòng mông\t90\t92.5\t95\nDài quần\t100\t101\t102','28 a36 b45 e100 29 a37.3 b46.3 e101 30 a38.5 b47.5 e102'],
 ['quan','Size 28 --> Lưng: 73cm (Chiều cao 1m70 - Cân nặng 45 - 50 kg).\nSize 29 --> Lưng: 75cm (Chiều cao 1m70 - Cân nặng 51 - 55 kg).','28 a36.5 29 a37.5'],
 ['quan','| Size | 28 | 29 |\n| Inseam | 74 | 74 |\n| Half Waist | 38.45 | 39.7 |','28 d74 a38.5 29 d74 a39.7'],
 ['giay','36: 22,5cm\n37: 23cm\n38: 24cm','36 a22.5 37 a23 38 a24'],
 ['giay','size 39 (245mm)\nsize 40 (250mm)','39 a24.5 40 a25'],
 ['giay','Size VN\tCM\n38\t23.5\n39\t24','38 a23.5 39 a24'],
 ['giay','Size 36 37 38\nDài chân 22.5 23 23.5','36 a22.5 37 a23 38 a23.5']
];
test('bảng size của shop: đọc được các kiểu viết hay gặp, tự chia đôi số vòng, biết đâu là số đo người',()=>{
 for(const [type,table,want] of TABLES){const found=readSizeTable(table,type);assert.equal(found.sizes.map(size=>size.name+' '+Object.entries(size.parts).map(([id,value])=>id+value).join(' ')).join(' '),want,table);assert.equal(found.body,false,table);}
 for(const [type,table] of [['ao','Size Vòng ngực (cm) Chiều cao (cm) Cân nặng (kg)\nS 88 – 92 155 – 165 50 – 60\nM 92 – 96 165 – 170 60 – 70'],['ao','M: 50-60kg, cao 1m60-1m70\nL: 60-70kg, cao 1m65-1m75'],['quan','SIZE 28: Dành cho người cao dưới 1m70, nặng 45 - 50Kg, vòng bụng 79cm SIZE 29: Dành cho người cao dưới 1m71, nặng 50 - 55Kg, vòng bụng 81cm']])assert.equal(readSizeTable(table,type).body,true,table);
 assert.equal(readSizeTable('Size 39 - 24.5cm (lót trong)\nSize 40 - 25cm','giay').lot,true);assert.deepEqual(readSizeTable('chào shop, còn hàng không ạ','ao'),{sizes:[],body:false,lot:false});assert.ok(readSizeTable(Array.from({length:40},(_,index)=>'size '+(20+index)+': dài '+index).join('\n'),'quan').sizes.length<=10);
 assert.deepEqual(gridSizes('ao',['M','','XL'],{a:['104','50','57'],b:['','70','']}),[{name:'M',parts:{a:52}},{name:'XL',parts:{a:57}}]);
});

test('chọn size: gần món đang thích nhất, chật tính nặng hơn rộng, không size nào gần thì nói thẳng',()=>{
 const AO={a:52,b:70,c:46,d:23},shop=(...rows)=>rows.map(([name,a,b,c])=>({name,parts:{...(a?{a}:{}),...(b?{b}:{}),...(c?{c}:{})}})),pick=(sizes,mine=AO,type='ao',lot=false)=>{const found=pickSize({type,mine,sizes,lot});return {...found,say:found.best?sizeSay(type,found.best,lot):null};};
 const plain=pick(shop(['M',49,68,44],['L',53,70,46.5],['XL',57,72,49]));assert.equal(plain.best.name,'L');assert.deepEqual(plain.say,{head:'Chọn L.',text:'Ngực rộng hơn chiếc áo bạn đang thích 1 cm.'});assert.equal(plain.next,null);
 assert.equal(pick(shop(['M',50.5],['L',53.5])).best.name,'L','Cùng lệch 1,5 cm thì lấy size rộng hơn');assert.match(pick(shop(['M',52,70,46])).say.text,/^Gần như y hệt/);
 const far=pick(shop(['S',42,60,38],['M',44,62,40]));assert.equal(far.say.head,'Không size nào thật gần.');assert.match(far.say.text,/^Gần nhất là M, mà ngực chật hơn .* 8 cm\.$/);assert.equal(pick(shop(['M',56])).say.head,'Gần nhất là M.');
 const even=pick(shop(['M',51.6],['L',52.8]));assert.equal(sizeTwin('ao',even.best,even.next),'Size L cũng gần như vậy: thích ôm thì M, thích rộng thì L.');assert.equal(pick([{name:'M',parts:{d:20}}],{a:52}).best,null,'Không có số nào chung thì không đoán');
 const jean=pick([{name:'29',parts:{a:37.3,e:101}},{name:'30',parts:{a:38.5,e:102}}],{a:38,b:48,c:27,d:74},'quan');assert.equal(jean.best.name,'30');assert.ok(jean.best.diffs.some(item=>item.part.id==='e'&&item.gap===1),'Dài quần bằng đáy cộng dài trong');
 const feet=(values,mine,lot)=>pick(values.map(([name,a])=>({name,parts:{a}})),{a:mine},'giay',lot);assert.equal(feet([['38',24],['39',24.5],['40',25]],24.5).best.name,'39');assert.equal(feet([['38',24],['39',24.5],['40',25]],24.6).best.name,'39','Lệch một li thì coi như bằng');assert.equal(feet([['38',24],['39',24.5],['40',25]],24.8).best.name,'40');assert.match(feet([['38',24]],26).say.head,/Chưa có size đủ dài/);
 const inside=feet([['39',24.5],['40',25.5],['41',26.2]],24.5,true);assert.equal(inside.best.name,'40');assert.deepEqual(inside.say,{head:'Chọn 40.',text:'Mũi giày còn hở 1 cm.'});assert.match(feet([['39',24.8]],24.5,true).say.head,/vẫn chật/);
 assert.equal(sizeText(23.5),'23,5');assert.equal(sizeNumber('52,5',SIZE_TYPES.ao.parts[0]),52.5);assert.equal(sizeNumber('520',SIZE_TYPES.ao.parts[0]),null);assert.equal(sizeNumber('',SIZE_TYPES.ao.parts[0]),null);assert.equal(sizeFlat('104',SIZE_TYPES.ao.parts[0]),52);assert.equal(sizeFlat('52',SIZE_TYPES.ao.parts[0]),null);assert.equal(sizeParts('quan').length,5);
 assert.match(sizeAsk('ao',AO,'L'),/^Shop ơi, áo này size L có ngang ngực, dài áo, ngang vai và dài tay bao nhiêu cm ạ\?.*trải phẳng, không phải số đo người\. Chiếc mình đang mặc vừa có ngang ngực 52, dài áo 70, ngang vai 46 và dài tay 23 cm\.$/);assert.equal(sizeAsk('giay',{a:24.5},'39'),'Shop ơi, đôi này size 39 lót trong dài bao nhiêu cm ạ? Chân mình dài 24,5 cm.');assert.doesNotMatch(sizeAsk('quan',{}),/đang mặc vừa/);
});

test('sổ trong máy giữ bảng màu và thẻ số đo, bỏ dữ liệu lạ, và nằm trong bản kê dữ liệu',()=>{
 const back=value=>readDayBook(JSON.stringify({...emptyDayBook(),...value}),OCC,CLOTHING_WEATHER),hue={d:TODAY,c:[0,1,2,0,1,2,0,1]},fit={ao:{a:52,b:70},giay:{a:24.5}};
 assert.deepEqual(back({hue,fit}).hue,hue);assert.deepEqual(back({hue,fit}).fit,fit);const odd=back({hue:{d:TODAY,c:'x'},fit:{ao:{a:520,z:3},mu:{a:58}}});assert.equal(odd.hue,undefined);assert.equal(odd.fit,undefined);assert.deepEqual(readSizeCard({ao:{a:52.04,b:'70'}}),{ao:{a:52}});
 const inventory=text('release/data-inventory.json');assert.match(inventory,/colours the user picked/);assert.match(inventory,/garment and foot measurements/);
});

test('giao diện Đợt 5: đủ chỗ mở, chữ đủ lớn, tắt chuyển động được, ảnh không rời trang',()=>{
 const css=text('app/clothing-learn.css'),workspace=text('components/clothing-workspace.tsx');
 for(const [path,line] of [['app/layout.tsx','import "./clothing-learn.css";'],['web-pages/app-styles.ts','import "../app/clothing-learn.css";'],['mobile/app-styles.ts',"import '../app/clothing-learn.css';"]])assert.ok(text(path).includes(line),path);
 for(const [,size] of css.matchAll(/font-size:([\d.]+)px/g))assert.ok(Number(size)>=13.5,'Chữ nhỏ '+size);assert.doesNotMatch(css,/uppercase|preserve-3d|url\(/);assert.match(css,/prefers-reduced-motion/);assert.match(css,/\[data-still\]/);
 for(const detail of ['formula','copy','hue','size'])assert.ok(workspace.includes("detail==='"+detail+"'"),detail);
 for(const file of ['clothing-formula','clothing-copy','clothing-hue','clothing-size'])assert.doesNotMatch(text('components/'+file+'.tsx'),/<select|fetch\(|XMLHttpRequest|sendBeacon|localStorage|indexedDB/,file);
 for(const file of ['clothing-copy','clothing-hue'])assert.match(text('components/'+file+'.tsx'),/revokeObjectURL/,file+' bỏ ảnh khi rời trang');assert.doesNotMatch(text('components/clothing-hue.tsx')+text('lib/clothing-hue.mjs'),/mùa xuân|mùa hè|mùa thu|mùa đông|tông da ấm|da ngăm|da trắng/i,'Không xếp loại da');
 for(const name of ['guong-mat-nu','guong-mat-nam','cam-nang/do-do-2','cam-nang/do-do-3'])assert.ok(existsSync(new URL('../public/clothing-assets/'+name+'.webp',import.meta.url)),name);
 assert.match(workspace,/if\(copyShot&&!after\.some\(page=>page\.detail==='copy'\)\)setCopyShot\(null\)/,'Rời trang ghép là bỏ ảnh');
});

test('smoke: công thức, ghép từ ảnh, màu hợp và thẻ số đo chạy trên dữ liệu thật',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('clothing-learn-test-',runtime));
 try{
  const here=name=>new URL('./'+name,import.meta.url).pathname,outfile=dir+'/smoke.mjs';await build({entryPoints:[here('clothing-learn-smoke.tsx')],outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',sourcemap:'inline',loader:{'.css':'empty'},alias:{'next/image':new URL('../node_modules/vinext/dist/shims/image.js',import.meta.url).pathname},logLevel:'warning',plugins:[{name:'provider-boundary',setup(b){b.onResolve({filter:/^\.\/(life-workspace|account-provider|collection-save)$/},()=>({path:here('wardrobe-care-ui-fixture.tsx')}));b.onResolve({filter:/garment-cutter$/},()=>({path:here('clothing-cutter-fixture.mjs')}));}}]});
  const {stdout}=await promisify(execFile)(process.execPath,['--enable-source-maps',outfile],{cwd:new URL('../',import.meta.url),timeout:60000,maxBuffer:2*1024*1024});assert.match(stdout,/công thức, ghép từ ảnh, màu hợp và thẻ số đo chạy đúng/);
 }finally{await rm(dir,{recursive:true,force:true});}
});
