import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,statSync} from 'node:fs';
import {CLOTHING_LOOKS,CLOTHING_OCCASIONS,CLOTHING_PIECES} from '../content/clothing-catalog.ts';
import {garmentCall} from '../lib/clothing-day.mjs';
import {holdClothingPiece} from '../lib/clothing-discovery.mjs';
import {fitLayout,garmentCut,garmentFamily,goesWithClothing,swapClothingPiece} from '../lib/clothing-fit.mjs';
import {garmentKind,isAoDai,rankKinds} from '../lib/clothing-kinds.mjs';
import {garmentTraits,outfitName,outfitReasons,suggestOutfits} from '../lib/clothing-match.mjs';
import {effectiveClothing} from '../lib/clothing-os.mjs';
import {ROLL_COLOURS,recolour} from '../lib/clothing-roll.mjs';
import {snapPiece,twoPart} from '../lib/clothing-snap.mjs';
import {wearerLooks,wearerPieces} from '../lib/clothing-wearer.mjs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8'),picture=src=>new URL('../public'+src,import.meta.url),piece=id=>CLOTHING_PIECES.find(item=>item.id===id),colour=name=>ROLL_COLOURS.find(item=>item.name===name);
const red=piece('ao-dai-red'),navy=piece('ao-dai-navy'),WOMEN=/(?<!\p{L})(váy|đầm|gót)(?!\p{L})/iu;
const wear=(top,shoes,bag='bag-none')=>({top,bottom:'bottom-none',layer:'layer-none',shoes,bag});

test('áo dài có ở cả hai bên, là món liền bộ kèm quần và luôn được gọi là áo dài',()=>{
 assert.equal(red.who,'nu');assert.equal(navy.who,'nam');
 for(const item of [red,navy]){
  assert.equal(item.kind,'dress');assert.equal(item.slot,'top');assert.ok(isAoDai(item));assert.doesNotMatch(item.name+' '+item.note,WOMEN);assert.match(item.note,/kèm quần/);
  const cut=garmentCut(item);assert.ok(existsSync(picture(cut.src)),cut.src);assert.ok(statSync(picture(cut.src)).size<60_000);
 }
 assert.equal(garmentCall(red),'Áo dài đỏ');assert.equal(garmentCall(navy),'Áo dài navy');
 assert.equal(outfitName(wear('ao-dai-navy','loafer-black'),CLOTHING_PIECES),'Áo dài navy, loafer đen');
 // “Áo dài tay” là áo thường, không phải áo dài.
 assert.equal(isAoDai({id:'own-1',slot:'top',name:'Áo dài tay xám'}),false);assert.notEqual(garmentTraits({id:'own-1',slot:'top',name:'Áo dài tay xám',color:'Xám',hex:'#a3a8af',note:''}).type,'aodai');
 assert.equal(isAoDai({id:'own-2',slot:'top',kind:'dress',name:'Áo dài cưới của chị'}),true);assert.equal(isAoDai(piece('dress-rose')),false);assert.equal(isAoDai(null),false);
 for(const slot of ['bottom'])assert.equal(swapClothingPiece(wear('tee-white','loafer-black'),'top','ao-dai-navy',CLOTHING_PIECES)[slot],'bottom-none');
});

test('đổi màu thì chỉ áo đổi, quần trắng đi kèm giữ nguyên; món tự ghi vẫn đúng dáng của bên mình',()=>{
 for(const [item,who] of [[red,'nu'],[navy,'nam']]){
  const pieces=wearerPieces(CLOTHING_PIECES,who),{add,known,remove}=recolour({piece:item,colour:colour('Vàng'),pieces,personal:[],id:'own-tet'});
  assert.equal(known,false);assert.equal(remove,item.id);assert.equal(add.name,'Áo dài vàng');assert.equal(add.kind,'dress');assert.equal(add.like,item.id);
  const cut=garmentCut(add);assert.equal(cut.kind,'shape');assert.equal(cut.tint,colour('Vàng').hex);assert.ok(cut.over.endsWith('-quan.webp'));for(const src of [cut.src,cut.over])assert.ok(existsSync(picture(src)),src);assert.equal(garmentFamily(add).ids[0],item.id);
  assert.equal(garmentCall(add),'Áo dài vàng');assert.ok(Math.abs(garmentCut(item).ratio-cut.ratio)<.02,'phôi và món mẫu cùng tỉ lệ');
 }
 // Chọn lại đúng màu của món mẫu thì dùng luôn món mẫu.
 assert.equal(recolour({piece:{...red,id:'own-x',like:'ao-dai-red'},colour:colour('Đỏ'),pieces:wearerPieces(CLOTHING_PIECES,'nu'),personal:[],id:'own-y'}).add.id,'ao-dai-red');
 assert.equal(garmentCut({id:'own-3',slot:'top',kind:'dress',name:'Áo dài trắng nữ sinh',color:'Trắng',hex:'#fafafa',note:''}).src,'/clothing-assets/cut/shape-ao-dai.webp');
 assert.equal(garmentCut(piece('dress-rose')).over,undefined);assert.match(read('app/clothing-now.css'),/\.cl-tint>\.cl-tint-over \{[^}]*mix-blend-mode:normal/);assert.match(read('components/clothing-fit.tsx'),/cut\.over&&<img className="cl-tint-over"/);
});

test('xếp hình: giày nằm dưới ống quần, không có phần dưới nào chồng vào',()=>{
 for(const [top,shoes] of [['ao-dai-red','heel-cream'],['ao-dai-navy','loafer-black']]){
  const fit=fitLayout(effectiveClothing(wear(top,shoes),CLOTHING_PIECES)),body=fit.items.find(item=>item.piece.id===top),shoe=fit.items.find(item=>item.piece.id===shoes);
  assert.equal(fit.items.length,2);assert.ok(shoe.y<body.y+body.h&&shoe.y>body.y+body.h-12);assert.ok(shoe.z<body.z);assert.ok(body.h>138&&body.h<156,'cao bằng từ cổ tới mắt cá');
 }
});

test('chỉ được gợi ý cho buổi cần trang trọng, đi với giày kín hoặc guốc mộc, không khoác thêm; trời mưa thì nhắc',()=>{
 for(const [who,top] of [['nam','ao-dai-navy'],['nu','ao-dai-red']]){
  const catalog=wearerPieces(CLOTHING_PIECES,who),wardrobe=Object.fromEntries(catalog.filter(item=>item.kind!=='none').map(item=>[item.id,'ready'])),looks=wearerLooks(who,CLOTHING_LOOKS);let party=0;
  for(const {id:occasion} of CLOTHING_OCCASIONS)for(const sky of [{t:33},{t:24},{t:18}])for(const day of ['2027-02-04','2027-02-05','2027-02-06','2027-02-07']){
   const list=suggestOutfits({catalog,wardrobe,occasion,sky,looks,day,limit:8});
   for(const [index,outfit] of list.entries())if(outfit.selection.top===top){
    assert.equal(outfit.selection.bottom,'bottom-none');assert.equal(outfit.selection.layer,'layer-none');assert.equal(['leather','heel','moc'].includes(garmentTraits(piece(outfit.selection.shoes)).type),true,outfit.selection.shoes);
    if(occasion==='Dự tiệc')party++;else assert.ok(index>0,occasion+': áo dài không đứng đầu ngày thường');
   }
  }
  assert.ok(party>=6,who+' '+party);
  const rain=outfitReasons({selection:wear(top,'loafer-black'),catalog:CLOTHING_PIECES,occasion:'Dự tiệc',sky:{t:27,rain:true}});assert.deepEqual(rain[0],{icon:'warn',text:'Tà áo và ống quần dài, mưa dễ lấm'});
  const mates=goesWithClothing(piece(top),looks,[],CLOTHING_PIECES,{});assert.ok(mates.length>=2);assert.ok(mates.every(item=>!item.who||item.who===who),who+': '+mates.map(item=>item.id));assert.ok(!mates.some(item=>item.slot==='bottom'||/sneaker/.test(item.id)));
 }
 assert.ok(outfitReasons({selection:wear('ao-dai-navy','loafer-black'),catalog:CLOTHING_PIECES,occasion:'Dự tiệc',sky:{t:30}}).every(reason=>!WOMEN.test(reason.text.normalize('NFC'))));
 // Người dùng ghi “hay mặc khi đi học” thì trang tin lời họ.
 const school={...red,id:'own-hoc',like:'ao-dai-red',name:'Áo dài trắng',hex:'#fafafa',color:'Trắng',for:['Đi học']},own=[school,...wearerPieces(CLOTHING_PIECES,'nu')],ready={'own-hoc':'ready','loafer-black':'ready','sneaker-white':'ready','tee-white':'ready','jean-blue':'ready'};
 assert.ok(suggestOutfits({catalog:own,wardrobe:ready,occasion:'Đi học',sky:{t:30},looks:[],day:'2027-02-22',limit:4}).some(outfit=>outfit.selection.top==='own-hoc'));
});

test('ảnh tự chụp: bên nam dáng liền thân là áo dài, bên nữ nhìn hai ống quần thò ra dưới tà',()=>{
 const labels=['tee','longtee','shirt','dress','jacket'],guess=(long,...scores)=>[...scores,long,0,0,0,0,0,0,0,0,0,0],sure=guess(1,-3,-3,-3,6,-2);
 const first=hint=>rankKinds(sure,{labels,...hint})[0].id;
 assert.equal(first({who:'nam',ratio:1.8}),'ao-dai');assert.equal(first({who:'nu',ratio:1.9,twoPart:true}),'ao-dai');assert.equal(first({who:'nu',ratio:1.9}),'dress');assert.equal(first({who:'nu',ratio:1.1,twoPart:true}),'dress');
 // Ảnh giả: thân đỏ, dưới gấu là quần trắng; rồi cả món một màu.
 const W=40,H=80,paint=rgb=>{const pixels=new Uint8ClampedArray(W*H*4);for(let y=0;y<H;y++)for(let x=8;x<32;x++){const [r,g,b]=rgb(y);pixels.set([r,g,b,255],(y*W+x)*4);}return pixels;};
 assert.equal(twoPart(paint(y=>y<64?[184,28,46]:[245,244,248]),W,H),true);assert.equal(twoPart(paint(()=>[184,28,46]),W,H),false);assert.equal(twoPart(new Uint8ClampedArray(W*H*4),W,H),false);
 for(const who of ['nam','nu']){const made=snapPiece({id:'own-anh',kindId:'ao-dai',who,colour:colour('Đỏ'),occasions:['Dự tiệc'],photo:'abc',ratio:1.9});assert.equal(made.kind,'dress');assert.equal(made.name,'Áo dài đỏ');assert.equal(made.like,garmentKind('ao-dai').like[who]);assert.ok(isAoDai(made));}
});

test('chọn áo dài để phối thì giày và túi hợp được chọn sẵn, món đang giữ thì không đụng tới',()=>{
 for(const [who,top] of [['nam','ao-dai-navy'],['nu','ao-dai-red']]){
  const catalog=wearerPieces(CLOTHING_PIECES,who),start={top:'tee-white',bottom:'trouser-charcoal',layer:'hoodie-grey',shoes:'sneaker-white',bag:'backpack-black'},result=holdClothingPiece(start,[],top,catalog);
  assert.ok(result.ok);assert.equal(result.selection.top,top);assert.equal(result.selection.bottom,'bottom-none');assert.equal(result.selection.layer,'layer-none');assert.ok(['leather','heel'].includes(garmentTraits(piece(result.selection.shoes)).type));assert.deepEqual(result.locked,['top']);
  assert.ok(who==='nam'?result.selection.bag==='bag-none':/^bag-/.test(result.selection.bag),result.selection.bag);assert.ok(effectiveClothing(result.selection,catalog).every(item=>!item.who||item.who===who));
  const kept=holdClothingPiece(start,['shoes','bag'],top,catalog);assert.equal(kept.selection.shoes,'sneaker-white');assert.equal(kept.selection.bag,'backpack-black');
  // Tủ có sẵn một đôi da thì lấy đúng đôi đó; chỉ dùng đồ có trong tủ mà không có đôi nào hợp thì vẫn ra bộ.
  assert.equal(holdClothingPiece(start,[],top,catalog,{wardrobe:{[top]:'ready','loafer-black':'ready'}}).selection.shoes,'loafer-black');
  const small=holdClothingPiece({...start,layer:'layer-none',bag:'bag-none'},[],top,catalog,{wardrobe:{[top]:'ready','sneaker-white':'ready'},onlyOwned:true});assert.ok(small.ok);assert.equal(small.selection.shoes,'sneaker-white');
 }
});

test('lời trên trang đúng với bên đang xem khi bộ có áo dài',()=>{
 const studio=read('components/clothing-studio.tsx'),page=read('components/clothing-workspace.tsx'),why=read('components/clothing-why.tsx'),form=read('components/clothing-item-editor.tsx');
 assert.match(studio,/isAoDai\(top\)\?'Áo dài đã kèm quần nên không cần chọn thêm\.'/);assert.match(studio,/isAoDai\(worn\)\?'Áo dài':'Váy liền'/);assert.match(studio,/who==='nam'\?'quần':'quần hoặc chân váy'/);
 assert.match(page,/isAoDai\([^)]*[^;]*'áo dài':'váy liền'/);assert.match(why,/isAoDai\(piece\)\?'áo dài':/);assert.match(form,/'Áo dài':label/);
});
