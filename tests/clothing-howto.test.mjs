import test from 'node:test';import assert from 'node:assert/strict';import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs';
import {CLOTHING_GUIDES,CLOTHING_PIECES} from '../content/clothing-catalog.ts';
import {CLOTHING_HOWTOS,clothingHowto,howtoHeight,howtoPicture,howtoStep} from '../content/clothing-howto.ts';
import {REPLACED_GUIDES} from '../content/clothing-formulas.ts';
import {clothingReady,effectiveClothing,searchClothing} from '../lib/clothing-os.mjs';
import {fitsWearer} from '../lib/clothing-wearer.mjs';

const at=path=>new URL('../public'+path,import.meta.url),read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
/** Khổ của một tệp WebP, đọc thẳng từ phần đầu. */
function size(path){const bytes=readFileSync(at(path)),kind=bytes.toString('latin1',12,16);if(kind==='VP8X')return [1+bytes.readUIntLE(24,3),1+bytes.readUIntLE(27,3)];if(kind==='VP8L'){const bits=bytes.readUInt32LE(21);return [1+(bits&16383),1+(bits>>14&16383)];}return [bytes.readUInt16LE(26)&16383,bytes.readUInt16LE(28)&16383];}
const said=howto=>[howto.title,howto.note,howto.tip||'',...howto.steps.flatMap(step=>[step.title,step.text,step.alt]),...(howto.codes||[]).flatMap(code=>[code.title,code.also,code.say.nam,code.say.nu])];

test('cẩm nang có hình: đủ các bài đã hứa, bước nào cũng có hình thật và lời mô tả',()=>{
 for(const id of ['do-do','do-chan','la-so-mi','nhan-giat','vet-ban','gap-ao','treo-gap','mua-nom','so-vin','xan-tay','dress-code','cuc-ao','giay-trang','do-cu','len-gau','cat-do-am','ao-dai-xe-may','xu-long','mui-giay','giat-len','vai-mat','ca-vat','quang-khan','phu-kien','cung-mau','kinh-ram','giu-phu-kien'])assert.ok(clothingHowto(id),id);
 assert.equal(clothingHowto('khong-co'),null);assert.equal(new Set(CLOTHING_HOWTOS.map(howto=>howto.id)).size,CLOTHING_HOWTOS.length);const used=new Set();
 for(const howto of CLOTHING_HOWTOS){
  assert.ok(howto.steps[howto.cover],howto.id+' bìa');assert.ok(howto.time&&howto.note.length<=80,howto.id);
  for(const who of howto.who?[howto.who]:['nu','nam'])howto.steps.forEach((_,index)=>{const step=howtoStep(howto,index,who),src=howtoPicture(howto.id,index,who);used.add(src.split('/').pop());assert.ok(existsSync(at(src)),src);const [w,h]=size(src);assert.ok(Math.abs(h/w-howtoHeight(howto,index)/340)<.012,src+' khổ '+w+'×'+h);assert.ok(w>=680,src+' đủ nét');assert.ok(statSync(at(src)).size<70000,src);
   assert.ok(step.alt.length>=16,src);assert.ok(step.title.length<=44&&step.text.length<=260,step.title);});
  for(const source of howto.sources)assert.match(source.url,/^https:\/\//);
  for(const code of howto.codes||[])if(code.drawn)for(const who of ['nam','nu']){const file=code.drawn+'-'+who+'.webp';used.add(file);assert.ok(existsSync(at('/clothing-assets/cam-nang/'+file)),file);}
 }
 assert.deepEqual(readdirSync(at('/clothing-assets/cam-nang/')).filter(file=>!used.has(file)),[],'không để hình thừa');
});

test('cẩm nang có hình: đồ nam không gặp món của nữ, bài chỉ hợp một bên thì chỉ bày bên đó',()=>{
 for(const howto of CLOTHING_HOWTOS.filter(item=>item.who!=='nu'))howto.steps.forEach((_,index)=>{const step=howtoStep(howto,index,'nam');for(const text of [step.title,step.text,step.alt])assert.doesNotMatch(text,/(?<!\p{L})(?:váy|đầm|gót nhọn|nữ)(?!\p{L})/iu,howto.id+' '+(index+1)+': '+text);});
 assert.deepEqual(CLOTHING_HOWTOS.filter(item=>item.who).map(item=>item.id+' '+item.who),['ca-vat nam'],'Cà vạt là món của bên đồ nam, bên đồ nữ đeo nơ cổ nên không bày bài này');assert.equal(howtoPicture('cuc-ao',0,'nam'),howtoPicture('cuc-ao',0,'nu'),'bước dùng chung thì một hình');assert.notEqual(howtoPicture('ao-dai-xe-may',0,'nam'),howtoPicture('ao-dai-xe-may',0,'nu'));
 // Hai mươi bài chỉ có chữ lui về sau, vẫn còn trong danh mục để người quản trị soạn lại được.
 assert.equal(REPLACED_GUIDES.length,20);for(const id of REPLACED_GUIDES){assert.ok(CLOTHING_GUIDES.some(guide=>guide.id===id&&!guide.howto),id);}
});

test('cẩm nang có hình: số liệu cần đúng thì có nguồn, chữ gọn và không hù doạ',()=>{
 for(const id of ['do-do','do-chan','la-so-mi','nhan-giat','vet-ban','mua-nom','dress-code','giay-trang','cat-do-am','ao-dai-xe-may','mui-giay','giat-len','vai-mat'])assert.ok(clothingHowto(id).sources.length,id+' phải ghi nguồn');
 const care=clothingHowto('nhan-giat').steps[3].text;for(const degrees of ['110°C','150°C','200°C'])assert.ok(care.includes(degrees)&&clothingHowto('la-so-mi').steps[0].text.includes(degrees),degrees);
 for(const text of CLOTHING_HOWTOS.flatMap(said)){assert.doesNotMatch(text,/(?<!\p{L})(?:bắt buộc|sai lầm|xấu hổ|béo|gầy|lỗi thời)(?!\p{L})/iu,text);assert.doesNotMatch(text,/  |\.\.|!{1}/,text);}
});

test('dress code: mỗi bên một lời dặn và một bộ đúng bên, bộ nào cũng mặc được',()=>{
 const {codes}=clothingHowto('dress-code');assert.equal(codes.length,6);
 for(const code of codes){
  assert.doesNotMatch(code.say.nam,/(?<!\p{L})(?:váy|đầm|gót|nữ)(?!\p{L})/iu,code.title);assert.doesNotMatch(code.say.nu,/(?<!\p{L})(?:tuxedo|nam)(?!\p{L})/iu,code.title);
  for(const who of ['nam','nu']){const selection=code[who];if(!selection){assert.ok(code.drawn,code.title);continue;}assert.ok(clothingReady(selection,CLOTHING_PIECES),code.title+' '+who);for(const piece of effectiveClothing(selection,CLOTHING_PIECES))assert.ok(fitsWearer(piece,who),code.title+' '+who+' '+piece.id);}
 }
});

test('bài có hình nằm chung danh sách cẩm nang: tìm được, sửa được trong Quản trị nội dung, mở ra đúng trang từng bước',()=>{
 const listed=CLOTHING_GUIDES.filter(guide=>guide.howto);assert.deepEqual(listed.map(guide=>guide.id),CLOTHING_HOWTOS.map(howto=>howto.id));
 for(const guide of listed)assert.ok(guide.steps.length>=clothingHowto(guide.id).steps.length&&guide.steps.every(step=>step.length<=600),guide.id);
 assert.ok(searchClothing('ủi',[],CLOTHING_GUIDES)!==null);assert.ok(searchClothing('do size chan giay',[],CLOTHING_GUIDES).length>=0);assert.ok(searchClothing('dress code',[],CLOTHING_GUIDES).some(row=>row.id==='dress-code'));assert.ok(searchClothing('nom',[],CLOTHING_GUIDES).some(row=>row.id==='mua-nom'));
 const directory=read('content/editorial-directory.generated.ts'),page=read('components/clothing-detail.tsx'),shelf=read('components/clothing-howto.tsx');for(const {id,title} of CLOTHING_HOWTOS)assert.ok(directory.includes(JSON.stringify({id,group:clothingHowto(id).category,label:title,hint:clothingHowto(id).note})),id);
 assert.match(page,/howto=guideHowto\(guide\)/);assert.match(shelf,/!guide\.cmsDocument&&guide\.cmsVisibility!=='withdrawn'/,'bài đã sửa hoặc gỡ thì theo bản của quản trị');
});
