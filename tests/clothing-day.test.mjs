import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CLOTHING_LOOKS,CLOTHING_OCCASIONS,CLOTHING_PIECES} from '../content/clothing-catalog.ts';
import {CLOTHING_WEATHER,emptyClothing,validClothing} from '../lib/clothing-records.mjs';
import {effectiveClothing} from '../lib/clothing-os.mjs';
import {ownedDeviceKey} from '../lib/account-device-cleanup.ts';
import {clothingDayKeyFor,dayAfter,daySky,emptyDayBook,garmentCall,isClothingEvening,noteDay,readDayBook,recordWear,tonightList,usualOccasion,wornCount} from '../lib/clothing-day.mjs';

const OCC=CLOTHING_OCCASIONS.map(item=>item.id),vn=(day,time)=>new Date(day+'T'+time+':00+07:00');
const reading=(them={})=>({city:'Cần Thơ',cityId:'can-tho',forecastDay:'2026-12-27',observedAt:+vn('2026-12-27','06:30'),checkedAt:+vn('2026-12-27','06:45'),temperature:24.1,code:3,isDay:true,max:31.2,min:23,forecast:[{day:'2026-12-27',label:'CN',code:80,max:31.2,min:23}],ahead:[{day:'2026-12-27',code:80,max:31.2,min:23,rain:70},{day:'2026-12-28',code:51,max:30.4,min:22,rain:20},{day:'2026-12-29',code:3,max:24,min:17},{day:'2026-12-30',code:61,max:16.6,min:12}],...them});
// Bài thử chạy ở múi giờ nào cũng vậy: giờ trong ngày lấy theo máy đang chạy.
const at=(day,hour)=>{const date=new Date(day+'T00:00:00');date.setHours(hour);return date;};

test('trời của đúng ngày đang xem, chữ ngắn, không mượn số của ngày khác',()=>{
 const read=(day,now,them)=>daySky(reading(them),day,now)?.text;
 assert.equal(read('2026-12-27',vn('2026-12-27','06:50')),'trời mưa 31°');
 assert.equal(read('2026-12-28',vn('2026-12-27','20:00')),'trời râm 30°','Khả năng mưa thấp thì không gọi là trời mưa; tối Chủ nhật vẫn có trời thứ Hai');
 assert.equal(read('2026-12-29',vn('2026-12-27','20:00')),'trời mát 24°');assert.equal(read('2026-12-30',vn('2026-12-27','20:00')),'trời mưa 17°');assert.equal(read('2026-12-31',vn('2026-12-27','20:00')),undefined);
 assert.equal(daySky(null,'2026-12-27',new Date()),null);assert.equal(read('2026-12-28',vn('2026-12-27','20:00'),{ahead:undefined}),undefined,'Máy chủ bản cũ: thiếu ngày thì im lặng');
 for(const [code,max,text] of [[0,33.4,'trời nắng 33°'],[3,32,'trời nóng 32°'],[1,28,'trời nắng 28°'],[45,17,'trời lạnh 17°'],[0,12,'trời rét 12°'],[95,30,'trời mưa 30°']])assert.equal(read('2026-12-28',vn('2026-12-27','20:00'),{ahead:[{day:'2026-12-28',code,max,min:10}]}),text);
 const source=readFileSync(new URL('../components/clothing-front.tsx',import.meta.url),'utf8');assert.match(source,/weather\?'Trời do bạn chọn':'Chưa có dự báo'/,'Trời tự chọn thì nói rõ là tự chọn, chưa có dự báo thì nói là chưa có');assert.match(source,/today\?'cập nhật '\+clockText\(sky\.at\):'theo dự báo'/,'Chỉ trời hôm nay mới có giờ cập nhật');
});

test('sau 18 giờ là chuyện ngày mai; ngày cuối năm nối sang năm mới',()=>{
 assert.equal(isClothingEvening(at('2026-12-26',17)),false);assert.equal(isClothingEvening(at('2026-12-26',18)),true);assert.equal(isClothingEvening(at('2026-12-26',0)),false);
 assert.equal(dayAfter('2026-12-31'),'2027-01-01');assert.equal(dayAfter('2027-02-28',2),'2027-03-02');
});

test('sổ trong ngày nằm ở máy, đi theo tài khoản khi xóa, đọc lại bỏ mọi thứ lạ',()=>{
 assert.equal(ownedDeviceKey(clothingDayKeyFor('acc-1'),'acc-1'),true);assert.equal(ownedDeviceKey(clothingDayKeyFor('acc-1'),'acc-2'),false);
 let book=noteDay(emptyDayBook(),'2026-12-26',{o:'Đi làm'});book=noteDay(book,'2026-12-26',{w:'Nóng'});assert.deepEqual(book.days,{'2026-12-26':{o:'Đi làm',w:'Nóng'}});book=noteDay(book,'2026-12-26',{w:''});assert.deepEqual(book.days,{'2026-12-26':{o:'Đi làm'}});assert.deepEqual(noteDay(book,'2026-12-26',{o:''}).days,{});
 assert.deepEqual(readDayBook(JSON.stringify({...book,checks:'2026-12-26',skip:['tee-white'],tonight:{day:'2026-12-27',items:['Quần be đã ủi phẳng']},closed:'2026-12-26'}),OCC,CLOTHING_WEATHER),{v:1,days:{'2026-12-26':{o:'Đi làm'}},checks:'2026-12-26',skip:['tee-white'],tonight:{day:'2026-12-27',items:['Quần be đã ủi phẳng']},closed:'2026-12-26'});
 for(const bad of [null,'','{','[]','{"v":2}',JSON.stringify({v:1,days:{'hôm nay':{o:'Đi làm'},'2026-12-26':{o:'Đi bụi',w:'Bão'}},checks:5,skip:'x',tonight:{day:'mai',items:[1]},closed:'hôm qua'})])assert.deepEqual(readDayBook(bad,OCC,CLOTHING_WEATHER),emptyDayBook(),String(bad));
 const long={v:1,days:Object.fromEntries(Array.from({length:90},(_,index)=>[dayAfter('2026-09-01',index),{o:'Đi học'}]))};assert.equal(Object.keys(readDayBook(JSON.stringify(long),OCC,CLOTHING_WEATHER).days).length,42);
});

test('buổi quen của từng thứ trong tuần: năm lần gần nhất, chưa có thì không đoán',()=>{
 const days={'2026-12-05':{o:'Đi chơi'},'2026-12-12':{o:'Đi làm'},'2026-12-19':{o:'Đi chơi'},'2026-12-21':{o:'Đi học'}};
 assert.equal(usualOccasion({days},[],'2026-12-26'),'Đi chơi');assert.equal(usualOccasion({days},[],'2026-12-28'),'Đi học');assert.equal(usualOccasion({days},[],'2026-12-29'),'');
 assert.equal(usualOccasion({days:{}},[{day:'2026-12-22',wornOn:'2026-12-22',occasion:'Hẹn gặp'}],'2026-12-29'),'Hẹn gặp','Bộ đã mặc trên máy khác cũng là thói quen');assert.equal(usualOccasion({days:{'2026-12-29':{o:'Dự tiệc'}}},[],'2026-12-29'),'','Hôm nay không tính vào thói quen');
});

test('việc để sẵn từ tối đúng với bộ và trời, tối đa ba việc',()=>{
 const look=id=>CLOTHING_LOOKS.find(item=>item.id===id).selection,list=(id,sky)=>tonightList({selection:look(id),catalog:CLOTHING_PIECES,sky});
 assert.deepEqual(list('nam-office',{t:26,rain:true}),['Sơ mi xanh đã ủi phẳng','Áo mưa bỏ sẵn trong cốp xe','Balo đã xếp đồ cho ngày mai']);assert.ok(list('soft',{t:33}).includes('Váy xanh đã ủi phẳng'));assert.ok(list('denim',{t:33}).includes('Áo chống nắng bỏ sẵn trong cốp xe'));assert.ok(list('clean',{t:16}).includes('Áo ấm treo sẵn ở cửa'));
 for(const item of CLOTHING_LOOKS)for(const sky of [null,{t:null},{t:26,rain:true},{t:35}]){const rows=list(item.id,sky);assert.ok(rows.length>=1&&rows.length<=3);assert.ok(rows.every(row=>/^\p{Lu}/u.test(row)&&!/undefined|null/.test(row)),item.id);}
 for(const piece of CLOTHING_PIECES.filter(item=>item.kind!=='none'))assert.match(garmentCall(piece),/^\p{Lu}[^]{2,18}$/u,piece.id);assert.equal(garmentCall(CLOTHING_PIECES.find(piece=>piece.id==='tee-black')),'Áo đen');assert.equal(garmentCall(CLOTHING_PIECES.find(piece=>piece.id==='skirt-charcoal')),'Chân váy xám');
});

test('đã mặc: mỗi món trong tủ một dòng, bấm lại thì gỡ, sổ gần đầy vẫn giữ dòng người dùng tự ghi',()=>{
 const start={...emptyClothing(),wardrobe:{'tee-white':'ready','trouser-navy':'ready','loafer-black':'laundry'}},pieces=effectiveClothing({top:'tee-white',bottom:'trouser-navy',layer:'layer-none',shoes:'loafer-black',bag:'tote-black'},CLOTHING_PIECES);
 const once=recordWear(start,pieces,'2026-12-26',{at:1});assert.ok(validClothing({...once,updatedAt:1}));assert.equal(wornCount(once,pieces,'2026-12-26'),3,'Tote chưa ghi trong tủ thì bỏ qua');assert.deepEqual(recordWear(once,pieces,'2026-12-26',{at:2}).care.wears.map(wear=>wear.id).sort(),once.care.wears.map(wear=>wear.id).sort());assert.equal(recordWear(once,pieces,'2026-12-26',{on:false}).care.wears.length,0);
 let full=recordWear(start,[],'2026-11-01');full={...full,care:{...full.care,wears:Array.from({length:20},(_,index)=>({id:'tay-'+index,pieceId:'tee-white',day:'2026-10-'+String(index+1).padStart(2,'0'),note:'Tự ghi',at:index}))}};
 for(let index=0;index<40;index++)full=recordWear(full,pieces,dayAfter('2026-11-02',index),{at:100+index});assert.ok(validClothing({...full,updatedAt:1}));assert.ok(full.care.wears.length<=56);assert.equal(full.care.wears.filter(wear=>wear.note==='Tự ghi').length,20);assert.equal(wornCount(full,pieces,dayAfter('2026-11-02',39)),3);
});
