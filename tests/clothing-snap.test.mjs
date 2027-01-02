import test from 'node:test';import assert from 'node:assert/strict';import {existsSync,readFileSync} from 'node:fs';
import {CLOTHING_OCCASIONS,CLOTHING_PIECES} from '../content/clothing-catalog.ts';
import {GARMENT_GROUPS,GARMENT_KINDS,garmentKind,garmentKinds,kindWidth,opensUp,rankKinds,turnNeeded} from '../lib/clothing-kinds.mjs';
import {clothColour,hangerHook,lab,mainColour,nameColour,overGone,snapName,snapPiece,straighten,turnCells} from '../lib/clothing-snap.mjs';
import {ROLL_COLOURS} from '../lib/clothing-roll.mjs';
import {PERSONAL_LIMIT,emptyClothing,validClothing,validPersonalClothing} from '../lib/clothing-records.mjs';
import {prepareClothingWrite} from '../lib/wardrobe-domain.mjs';
import {fitLayout,garmentCut,garmentFamily} from '../lib/clothing-fit.mjs';
import {garmentTraits,outfitFit,suggestOutfits} from '../lib/clothing-match.mjs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8'),colour=name=>ROLL_COLOURS.find(item=>item.name===name),photo=()=>crypto.randomUUID();
const LABELS=['tee','longtee','polo','shirt','tank','blouse','hoodie','jacket','blazer','dress','skirt','shorts','pants','shoes','hat','bag'];
/** Kết quả giả của bộ đoán: chắc một loại, kèm tay dài, jean, kiểu giày, hướng. */
const guess=(label,{long=-4,denim=-4,shoe=0,turn=0,sure=6}={})=>[...LABELS.map(item=>item===label?sure:0),long,denim,...[0,1,2,3,4].map(i=>i===shoe?4:0),...[0,1,2,3].map(i=>i===turn?6:0)];
const first=(row,who='nam',more={})=>rankKinds(row,{labels:LABELS,who,...more})[0].id;

test('loại đồ: tên gọi quen, món mẫu cùng kiểu có thật, đồ nam không lẫn váy',()=>{
 assert.equal(new Set(GARMENT_KINDS.map(kind=>kind.id)).size,GARMENT_KINDS.length);
 for(const kind of GARMENT_KINDS){
  assert.ok(GARMENT_GROUPS.some(group=>group.id===kind.group),kind.id);assert.ok(kind.for.length&&kind.for.every(id=>CLOTHING_OCCASIONS.some(item=>item.id===id)),kind.id);
  for(const who of ['nam','nu']){const like=kind.like[who];if(!like)continue;const piece=CLOTHING_PIECES.find(item=>item.id===like);assert.ok(piece&&garmentFamily(piece),kind.id+' '+like);assert.equal(piece.slot,kind.slot,kind.id);}
 }
 const men=garmentKinds('nam');assert.ok(!men.some(kind=>/váy|gót|búp bê/i.test(kind.word)));assert.deepEqual(men.filter(kind=>kind.kind).map(kind=>kind.word),['Áo dài'],'bên nam chỉ có áo dài là món liền bộ');assert.ok(garmentKinds('nu').some(kind=>kind.word==='Áo dài'));
 for(const word of ['Quần jean','Quần short','Áo polo','Hoodie','Áo khoác gió','Sandal','Blazer'])assert.ok(men.some(kind=>kind.word===word),word);
 // Cùng một loại nhưng dáng của hai bên khác nhau.
 assert.deepEqual([garmentKind('short').like.nam,garmentKind('short').like.nu],['short-khaki','short-cream']);
});

test('đoán loại đồ: đọc đúng nhóm, tay dài hay ngắn, jean hay vải thường, và theo ô đang mở',()=>{
 assert.equal(first(guess('tee')),'tee');assert.equal(first(guess('longtee',{long:4})),'long-tee');assert.equal(first(guess('shirt',{long:4})),'shirt');assert.equal(first(guess('shirt')),'short-shirt');
 assert.equal(first(guess('pants',{denim:-.7}),'nam',{colour:'Xanh jean'}),'jeans','quần màu xanh jean thì gọi là jean');assert.equal(first(guess('pants',{denim:-.7}),'nam',{colour:'Đen'}),'trouser');assert.equal(first(guess('pants'),'nam',{colour:'Be'}),'chino');assert.equal(first(guess('shorts')),'short');assert.equal(first(guess('hoodie')),'hoodie');assert.equal(first(guess('jacket')),'wind');assert.equal(first(guess('blazer')),'blazer');
 assert.equal(first(guess('shoes',{shoe:1})),'sandal');assert.equal(first(guess('shoes',{shoe:2}),'nu'),'heel');assert.notEqual(first(guess('shoes',{shoe:2}),'nam'),'heel','đồ nam không có giày cao gót');
 assert.equal(first(guess('dress'),'nu'),'dress');assert.ok(!['vay'].includes(rankKinds(guess('dress'),{labels:LABELS,who:'nam'})[0].group));
 // Mở từ nhóm Quần mà ảnh chưa rõ thì nghiêng về quần.
 assert.equal(rankKinds(guess('tee',{sure:.2}),{labels:LABELS,who:'nam',group:'quan'})[0].group,'quan');
 assert.equal(turnNeeded(guess('tee',{turn:1}),LABELS),1);assert.equal(turnNeeded(guess('tee'),LABELS),0);assert.equal(turnNeeded(guess('shoes',{turn:2}),LABELS),0,'giày và túi nằm hướng nào cũng được');
});

test('tên màu: vải thật ngoài đời gọi đúng tên, áo hai màu lấy màu có sắc hơn',()=>{
 for(const {name,hex} of ROLL_COLOURS){const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));assert.equal(nameColour(lab(...rgb)).name,name,'mã trong bảng màu phải đọc ra đúng tên '+name);}
 for(const [hex,name] of [['#e9e7e4','Trắng'],['#1d1e20','Đen'],['#8f1d2c','Đỏ'],['#22304d','Navy'],['#c9b79a','Be'],['#5d7da6','Xanh jean'],['#f3cfd6','Hồng'],['#4b5a3c','Xanh rêu']]){const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));assert.equal(nameColour(lab(...rgb)).name,name,hex);}
 const cloth=(rows)=>{const out=new Uint8Array(rows.reduce((sum,row)=>sum+row[1],0)*4);let at=0;for(const [rgb,count] of rows)for(let i=0;i<count;i++,at+=4)out.set([...rgb.map(v=>Math.max(0,Math.min(255,v+(i%17)-8))),255],at);return out;};
 assert.equal(mainColour(cloth([[[190,45,60],3000]])).name,'Đỏ');assert.equal(mainColour(cloth([[[238,238,236],2300],[[40,80,190],2000]])).name,'Xanh dương');assert.equal(mainColour(new Uint8Array(400)),null);
 assert.deepEqual(clothColour({name:'Navy',hex:'#26324f',share:1},'jeans'),colour('Xanh jean'));assert.equal(clothColour({name:'Navy',hex:'#26324f'},'trouser').name,'Navy','quần tây navy vẫn là navy');assert.equal(clothColour({name:'Đen',hex:'#23262d'},'jeans').name,'Đen');assert.equal(clothColour(null,'jeans'),null);
});

test('món treo lệch được dựng thẳng, móc áo được bỏ mà dây áo thì giữ',()=>{
 const W=120,H=140,draw=test=>{const out=new Uint8Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(test(x,y))out[y*W+x]=1;return out;},shirt=(x,y)=>(Math.abs(x-60)<26&&y>36&&y<120)||(Math.abs(x-60)<44&&y>36&&y<62);
 assert.equal(straighten(draw(shirt),W,H),0);
 const t=12*Math.PI/180,leaning=draw((x,y)=>shirt((x-60)*Math.cos(t)-(y-75)*Math.sin(t)+60,(x-60)*Math.sin(t)+(y-75)*Math.cos(t)+75)),turn=straighten(leaning,W,H);assert.ok(Math.abs(Math.abs(turn)-12)<=2,'góc tìm được '+turn);
 const hook=draw((x,y)=>shirt(x,y)||Math.abs(x-60)<2&&y>14&&y<=36||y>10&&y<=14&&x>=58&&x<70),gone=hangerHook(hook,W,H);assert.ok(gone);assert.equal(gone[20*W+60],2);assert.equal(gone[80*W+60],0,'thân áo còn nguyên');
 assert.equal(hangerHook(draw((x,y)=>shirt(x,y)||(Math.abs(x-40)<2||Math.abs(x-80)<2)&&y>12&&y<=36),W,H),null,'hai dây áo không phải là móc');
 // Cổ rộng lộ cả vai mắc: móc đi, vai mắc ở lại để móc vẽ sẵn của trang nối vào.
 const open=draw((x,y)=>Math.abs(x-60)<28&&y>54&&y<128||Math.abs(x-60)<30&&Math.abs(y-40-Math.abs(x-60)*.55)<2||Math.abs(x-60)<2&&y>14&&y<=40||y>10&&y<=14&&x>=58&&x<70),only=hangerHook(open,W,H);assert.ok(only,'có móc');assert.equal(only[20*W+60],2);assert.equal(only[47*W+72],0,'vai mắc còn nguyên');assert.equal(open[47*W+72],1);assert.equal(only[90*W+60],0);
 // Sửa tay thêm một nét thì móc vẫn được bỏ; chỉ tô “Giữ lại” ngay trên móc mới lấy móc về. Xoay ảnh thì phần đã bỏ xoay theo.
 const mine=new Uint8Array(W*H);mine[100*W+30]=2;mine[20*W+60]=1;const both=overGone(mine,only);assert.deepEqual([both[100*W+30],both[20*W+60],both[22*W+60],both[90*W+60]],[2,1,2,0]);assert.equal(mine[22*W+60],0,'nét của người dùng không bị đổi');assert.deepEqual(overGone(mine,only.slice(1)),mine,'lưới khác cỡ thì bỏ qua');assert.deepEqual(overGone(mine),mine);
 const side=turnCells(only,W,H);assert.equal(side[60*H+H-1-20],2,'góc trên quay sang phải');assert.deepEqual(turnCells(turnCells(turnCells(side,H,W),W,H),H,W),only,'bốn lần xoay về như cũ');
});

const made=(over={})=>snapPiece({id:'own-'+crypto.randomUUID(),kindId:'polo',who:'nam',colour:colour('Hồng'),occasions:['Đi làm','Đi chơi'],photo:photo(),ratio:1.12345,...over});
test('món vừa chụp: đủ thông tin để cất, ghép bộ và lên hình đúng cỡ',()=>{
 const piece=made();assert.deepEqual([piece.name,piece.slot,piece.like,piece.make,piece.ratio],['Áo polo hồng','top','polo-white','polo',1.123]);assert.equal(snapName(garmentKind('jeans'),'Xanh jean'),'Quần jean xanh');
 assert.equal(made({name:'Áo của mẹ'}).name,'Áo của mẹ');assert.equal(made({kindId:'short',who:'nu'}).like,'short-cream');assert.equal(made({kindId:'dress',who:'nu'}).kind,'dress');
 assert.ok(validPersonalClothing([piece]));const cut=garmentCut(piece);assert.equal(cut.photo,piece.photo);assert.equal(cut.kind,'shape','chưa có ảnh thì hiện đúng dáng đã tô màu');assert.ok(Math.abs(cut.cm-kindWidth(garmentKind('polo'),1.123))<.01);
 // Đặt tên riêng kiểu gì thì cách ghép vẫn theo loại đồ đã ghi.
 assert.deepEqual(garmentTraits(made({kindId:'knit',name:'Áo bà cho'})),garmentTraits(made({kindId:'knit'})));assert.ok(garmentTraits(made({kindId:'puffer',name:'Áo đỏ'})).warm>=3);
 assert.equal(opensUp(made({kindId:'wind'})),true);assert.equal(opensUp(made({kindId:'hoodie'})),false);
 // Hoodie tự chụp có mũ dựng cao: áo bên trong nằm gọn sau thân áo, không lộ hai góc bên mũ; áo mở vạt thì vẫn thấy áo trong ở giữa.
 const basic=id=>CLOTHING_PIECES.find(item=>item.id===id),worn=layer=>fitLayout([basic('tee-white'),basic('trouser-khaki'),layer,basic('sneaker-white')]).items,at=(items,slot)=>items.find(item=>item.piece.slot===slot);
 const hoodie=worn(made({kindId:'hoodie',ratio:1.05})),inner=at(hoodie,'top'),outer=at(hoodie,'layer');assert.ok(inner.y>=outer.y+outer.h*.2&&inner.y+inner.h<=outer.y+outer.h,'áo trong nằm gọn trong thân hoodie');assert.ok(at(worn(made({kindId:'wind',ratio:1.05})),'top').y<10);
});

test('tủ nhận 60 món tự thêm mà dữ liệu vẫn nhẹ, ảnh sai mã thì từ chối',()=>{
 assert.equal(PERSONAL_LIMIT,60);const many=Array.from({length:60},(_,index)=>made({kindId:GARMENT_KINDS[index%GARMENT_KINDS.length].id,who:'nu'}));assert.ok(validPersonalClothing(many));assert.equal(validPersonalClothing([...many,made()]),false);
 const base=emptyClothing(),state={...base,shape:'dress',personal:many,wardrobe:Object.fromEntries(many.map(piece=>[piece.id,'ready']))},written=prepareClothingWrite(base,state,[...CLOTHING_PIECES,...many]);assert.ok(validClothing(written));assert.ok(JSON.stringify(written).length<60000,'60 món có ảnh chỉ nặng '+JSON.stringify(written).length);
 for(const over of [{photo:'x'},{photo:'data:image/png;base64,AAAA'},{ratio:0},{ratio:40},{ratio:'1'},{for:['Đi ngủ']},{make:'x'.repeat(30)},{like:5}])assert.equal(validPersonalClothing([{...made(),...over}]),false,JSON.stringify(over));
});

test('gợi ý tin lời người dùng: món ghi “hay mặc khi đi làm” được chọn cho ngày đi làm và có lý do',()=>{
 const one=(id,kindId,name,occasions)=>made({id:'own-'+id,kindId,colour:colour(name),occasions}),polo=one('polo','polo','Navy',['Đi làm']),jeans=one('jean','jeans','Xanh jean',['Đi làm','Đi chơi']),tee=one('thun','tee','Trắng',['Đi chơi']),shoe=one('giay','loafer','Đen',['Đi làm','Đi chơi']),mine=[polo,jeans,tee,shoe];
 const catalog=[...CLOTHING_PIECES,...mine],wardrobe=Object.fromEntries(mine.map(piece=>[piece.id,'ready'])),ask=(occasion,day)=>suggestOutfits({catalog,wardrobe,occasion,sky:{t:28},day})[0];
 for(let day=20;day<28;day++){const key='2026-12-'+day,work=ask('Đi làm',key);assert.equal(work.selection.top,polo.id,key);assert.ok(work.reasons.some(reason=>reason.text==='Có món bạn hay mặc khi đi làm'),JSON.stringify(work.reasons));}
 // Buổi nào cũng còn đủ cách ghép: món không ghi cho buổi đó chỉ lùi xuống chứ không biến mất.
 const play=suggestOutfits({catalog,wardrobe,occasion:'Đi chơi',sky:{t:28},day:'2026-12-28'});assert.deepEqual(new Set(play.map(row=>row.selection.top)),new Set([polo.id,tee.id]));
 const score=top=>outfitFit({selection:{top,bottom:jeans.id,layer:'layer-none',shoes:shoe.id,bag:'bag-none'},catalog,occasion:'Đi chơi',sky:{t:28}});assert.ok(score(tee.id)>score(polo.id));
});

test('trang chụp: nằm trong app, nói rõ ảnh đi đâu, không gọi dịch vụ ngoài',()=>{
 const page=read('components/clothing-snap.tsx'),cutter=read('lib/garment-cutter.ts'),worker=read('public/cutout/cutter-1.js');
 assert.match(page,/Tách nền ngay trên máy của bạn, ảnh không gửi đi đâu\./);assert.match(page,/capture="environment"/);assert.match(page,/Thêm món không cần ảnh/);
 for(const [name,text] of [['trang',page],['bộ cắt',cutter],['luồng riêng',worker]])assert.doesNotMatch(text,/https?:\/\//,name+' không được gọi ra ngoài');
 // Món tự chụp cao hay thấp đều phải lọt trong thanh treo và hàng vuốt, không bị khung cắt ngang.
 const rail=read('components/clothing-rail.tsx'),size=read('app/clothing-now.css');assert.match(rail,/item\.photo\|\|item\.kind==='dress'\?\{'--tall':garmentCut\(item\)\?\.ratio/);assert.match(size,/\.cl \.cl-hang \.cl-hang-rail>button\[data-photo=cut\]>span \{--wide:min\(196px,268px\/var\(--tall,1\)\)/);assert.doesNotMatch(size.match(/\.cl-row\[data-dress\] \.cl-row-scroll>button>:is\(img,\.cl-tint\) \{[^}]*\}/)[0],/max-height:none/);
 for(const file of ['clothing-assets/chup-truoc.webp','clothing-assets/chup-sau.webp','clothing-assets/chup-truoc-nam.webp','clothing-assets/chup-sau-nam.webp','cutout/cutter-1.js'])assert.ok(existsSync(new URL('../public/'+file,import.meta.url)),file);
 for(const file of ['app/layout.tsx','web-pages/app-styles.ts','mobile/app-styles.ts'])for(const sheet of ['clothing-find.css','clothing-now.css','clothing-snap.css','clothing-howto.css'])assert.ok(read(file).includes(sheet),file+' '+sheet);
 for(const sheet of ['bento.css','bento-dock.css'])assert.ok(read('mobile/app-styles.ts').includes(sheet),'thanh dưới của trang trong bản cài máy cần '+sheet);
 assert.match(read('lib/account-device-cleanup.ts'),/clearGarmentPhotos\(owner\)/);
});
