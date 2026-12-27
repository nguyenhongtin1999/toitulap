import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CLOTHING_LOOKS,CLOTHING_OCCASIONS,CLOTHING_PIECES,CLOTHING_SLOTS} from '../content/clothing-catalog.ts';
import {emptyClothing,validClothing} from '../lib/clothing-records.mjs';
import {clothingReady,effectiveClothing,recommendClothing,shuffleClothing} from '../lib/clothing-os.mjs';
import {CLOTHING_WEAR,clothingToneBands} from '../lib/clothing-fit.mjs';
import {CLOTHING_WEARERS,chooseWearer,clothingWearer,fitsWearer,otherWearer,wearerBoards,wearerLooks,wearerPalettes,wearerPieces,wearerSlot} from '../lib/clothing-wearer.mjs';

const WOMEN=/váy|đầm|gót|midi/i,source=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

test('mỗi bên có tủ riêng, đủ bộ cho mọi dịp và không món nào của bên kia lọt vào',()=>{
 assert.deepEqual(CLOTHING_WEARERS.map(item=>item.id),['nam','nu']);
 for(const who of ['nam','nu']){
  const pieces=wearerPieces(CLOTHING_PIECES,who),looks=wearerLooks(who);
  assert.ok(looks.length>=8,who);assert.ok(looks.every(look=>look.who===who));assert.equal(new Set(looks.map(look=>look.title)).size,looks.length);assert.ok(looks[0].id in CLOTHING_WEAR,'Bộ đứng đầu có người mặc mẫu đúng bên');
  for(const look of looks){assert.ok(clothingReady(look.selection,pieces),look.id);for(const slot of CLOTHING_SLOTS)assert.ok(pieces.some(piece=>piece.id===look.selection[slot.id]),look.id+' '+slot.id);}
  for(const occasion of CLOTHING_OCCASIONS)assert.ok(recommendClothing(looks,pieces,{occasion:occasion.id}).length>=3,who+' '+occasion.id);
  // Bộ đứng đầu không được mang tên một dịp khác với dịp đang hỏi; bộ nào nói tên một dịp thì phải ghi `says`.
  for(const look of looks)assert.equal(/(?<!\p{L})(đi làm|đi học|đi tiệc|dự tiệc|hẹn)(?!\p{L})/iu.test(look.title.normalize('NFC')),!!look.says,look.title);
  for(const occasion of CLOTHING_OCCASIONS){const first=recommendClothing(looks,pieces,{occasion:occasion.id})[0].look;assert.ok(!first.says||first.says===occasion.id||first.says==='Hẹn gặp',who+' '+occasion.id+' → '+first.title);}
  for(const slot of ['top','bottom','layer','shoes','bag'])assert.ok(pieces.filter(piece=>piece.slot===slot&&piece.kind!=='none').length>=3,who+' '+slot);
  for(const palette of wearerPalettes(who)){assert.ok(looks.some(look=>palette.looks.includes(look.id)),who+' '+palette.id);const bands=clothingToneBands(palette,pieces,{},who);assert.ok(bands.length>=4&&bands.every(band=>band.piece),who+' '+palette.id);assert.equal(new Set(bands.map(band=>band.piece.id)).size,bands.length);}
  let selection=looks[0].selection;for(let turn=0;turn<60;turn++){selection=shuffleClothing(selection,[],pieces,()=>((turn*37)%100)/100);assert.ok(effectiveClothing(selection,pieces).every(piece=>fitsWearer(piece,who)));assert.ok(clothingReady(selection,pieces));}
 }
 // Người mặc mẫu đi đúng với bên của bộ đó.
 assert.deepEqual(Object.keys(CLOTHING_WEAR).map(id=>id+':'+CLOTHING_LOOKS.find(look=>look.id===id).who).sort(),['clean:nam','denim:nam','office:nu','soft:nu']);
 for(const look of wearerLooks('nam'))assert.doesNotMatch([look.title,look.note,look.alt,...look.tips].join(' '),WOMEN,look.id);
 for(const piece of wearerPieces(CLOTHING_PIECES,'nam').filter(piece=>piece.kind!=='none')){assert.doesNotMatch(piece.name+' '+piece.note,WOMEN,piece.id);assert.ok(!piece.kind||piece.id.startsWith('ao-dai-'),'đồ nam chỉ có áo dài là món liền bộ: '+piece.id);}
 assert.ok(wearerPieces(CLOTHING_PIECES,'nu').some(piece=>piece.kind==='dress'));assert.equal(otherWearer('nam'),'nu');assert.equal(otherWearer('nu'),'nam');
 assert.equal(wearerSlot('top','nam'),'Áo');assert.equal(wearerSlot('bottom','nam'),'Quần');assert.equal(wearerSlot('top','nu'),'Áo, váy');
});

test('lựa chọn đi cùng dữ liệu Mặc gì, bản app cũ vẫn đọc được và đổi bên không mất gì',()=>{
 const blank=emptyClothing();assert.equal(clothingWearer(blank),null);assert.equal(clothingWearer({...blank,shape:'all'}),null);assert.equal(clothingWearer(undefined),null);
 const own={id:'own-vay',slot:'top',name:'Váy của mình',color:'Tự chọn',hex:'#345bdd',note:'',kind:'dress'},catalog=[...CLOTHING_PIECES,own];
 const evening=CLOTHING_LOOKS.find(look=>look.id==='evening').selection,denim=CLOTHING_LOOKS.find(look=>look.id==='denim').selection,board=(id,selection)=>({id,name:id,note:'Giữ nguyên',occasion:'Hẹn gặp',selection:{...selection},day:''});
 const state={...blank,selection:{...evening},locked:['top','shoes','bag'],name:'Tối nay',note:'Mang áo mỏng',mixEntered:true,pins:['soft','denim'],wardrobe:{'dress-black':'ready','tee-white':'laundry'},personal:[own],boards:[board('vay',evening),board('denim',denim),board('rieng',{...evening,top:own.id,shoes:'sneaker-white',bag:'canvas-cream'})]},before=structuredClone(state);
 const next={...state,...chooseWearer(state,'nam',catalog)};assert.equal(clothingWearer(next),'nam');assert.ok(['all','separates','dress'].includes(next.shape),'Giá trị nằm trong bộ cũ nên bản app cũ không từ chối');assert.ok(validClothing(next));
 assert.ok(clothingReady(next.selection,catalog));assert.ok(Object.values(next.selection).every(id=>fitsWearer(catalog.find(piece=>piece.id===id),'nam')));assert.deepEqual(next.locked,[],'Món bị thay thì không còn giữ khóa của món cũ');
 for(const key of ['name','note','pins','wardrobe','personal','boards','mixEntered'])assert.deepEqual(next[key],before[key],key);assert.deepEqual(state,before);
 const same={...state,selection:{...denim},locked:['layer']};assert.deepEqual(chooseWearer(same,'nam',catalog).selection,denim);assert.deepEqual(chooseWearer(same,'nam',catalog).locked,['layer']);
 for(const who of ['nam','nu']){const first={...blank,...chooseWearer(blank,who,catalog)};assert.ok(validClothing(first));assert.equal(first.mixEntered,false);assert.deepEqual(first.selection,CLOTHING_LOOKS.find(look=>look.id===(who==='nam'?'denim':'nu-denim')).selection,'Bảng phối mở sẵn một bộ đúng bên');}
 // Bộ của bên kia chỉ tạm cất, món tự thêm luôn là của người dùng.
 assert.deepEqual(wearerBoards(state.boards,'nam',catalog).map(item=>item.id),['denim','rieng']);assert.deepEqual(wearerBoards(state.boards,'nu',catalog).map(item=>item.id),['vay','denim','rieng']);assert.equal(state.boards.length,3);
 assert.ok(wearerPieces(catalog,'nam').some(piece=>piece.id===own.id));assert.ok(wearerPieces(catalog,'nam',['dress-black']).some(piece=>piece.id==='dress-black'),'Món đang nằm trong bộ đang mở không biến mất');
});

test('trang hỏi trước khi bày đồ và không còn đổi màu thanh trên cùng',()=>{
 const page=source('components/clothing-workspace.tsx'),css=source('app/clothing-now.css');
 assert.match(page,/\{!who\?<ClothingWho onPick=\{next=>pickWearer\(next\)\}\/>/);assert.match(page,/\{host&&who&&createPortal\(detail==='roll'\?<ClothingRollBar [^]*?:footer,host\)\}/);
 assert.doesNotMatch(page,/clTone|clView|--cl-band'/);assert.doesNotMatch(css,/data-cl-tone|data-cl-view|--cl-head|app-utility-wordmark|mini-app-heading|mini-app-header/);assert.doesNotMatch(css,/mini-app-screen[^{]*::before/);
 // Lúc cuộn, mảng màu của trang phải mờ dần dưới thanh như các trang khác, không được lọt lên làm đổi màu thanh.
 assert.doesNotMatch(css+source('app/clothing-os.css'),/--scroll-fade-end|\.mini-app-scroll[^{]*\{[^}]*mask/);
 for(const file of ['clothing-now','clothing-ask','clothing-studio','clothing-rail','clothing-detail','clothing-week','clothing-find'])assert.doesNotMatch(source('components/'+file+'.tsx'),/CLOTHING_LOOKS|CLOTHING_PIECES/,file+' chỉ bày những gì được đưa vào, đã lọc theo bên');
});
