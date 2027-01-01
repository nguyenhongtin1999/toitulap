import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import {CLOTHING_LOOKS,CLOTHING_OCCASIONS,CLOTHING_PIECES} from '../content/clothing-catalog.ts';
import {CLOTHING_HAIR,HAIR_FILTERS,HAIR_HEIGHT,HOT_HAIR,clothingHair,hairFigure} from '../content/clothing-hair.ts';
import {CLOTHING_POSES,clothingPose} from '../content/clothing-poses.ts';
import {wornFigure} from '../content/clothing-worn.ts';
import {emptyDayBook,readDayBook} from '../lib/clothing-day.mjs';
import {DRAW_MEMORY,drawCards,drawPool,rememberDraw} from '../lib/clothing-draw.mjs';
import {CLOTHING_EVENT_IDS,clothingEvent} from '../lib/clothing-events.mjs';
import {clothingLookTone} from '../lib/clothing-fit.mjs';
import {HAIR_SAVES,hairFor,looksForHair,readHairs,toggleHair} from '../lib/clothing-hair.mjs';
import {isAoDai} from '../lib/clothing-kinds.mjs';
import {effectiveClothing} from '../lib/clothing-os.mjs';
import {posesFor} from '../lib/clothing-poses.mjs';
import {garmentWords,lookPrompt,outfitWords,promptBackdrops,promptText} from '../lib/clothing-prompt.mjs';

const text=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8'),FOLDER=new URL('../public/clothing-assets/toc/',import.meta.url);
const webpSize=b=>{const kind=b.toString('latin1',12,16);assert.equal(b.toString('latin1',0,4),'RIFF');if(kind==='VP8X')return [1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)];if(kind==='VP8L'){const bits=b.readUInt32LE(21);return [(bits&0x3fff)+1,((bits>>14)&0x3fff)+1];}return [b.readUInt16LE(26)&0x3fff,b.readUInt16LE(28)&0x3fff];};
const look=id=>CLOTHING_LOOKS.find(item=>item.id===id),pieces=item=>effectiveClothing(item.selection,CLOTHING_PIECES),rail=(item,more={})=>hairFor({pieces:pieces(item),who:item.who,extras:item.extras||[],style:item.style,branch:item.branch||'',...more}),names=list=>list.map(({hair})=>hair.id);
const HATS=['cap-black','cap-cream','cap-red','bucket-denim','bucket-black','beanie-grey','beanie-red','beret-black','non-la'],wears=(item,...ids)=>(item.extras||[]).some(id=>ids.includes(id));

test('kiểu tóc: mỗi bên một kệ, câu nào cũng ngắn, có thợ thì có thẻ, tự làm thì nói cách làm',()=>{
 assert.equal(CLOTHING_HAIR.filter(hair=>hair.who==='nu').length,16);assert.equal(CLOTHING_HAIR.filter(hair=>hair.who==='nam').length,11);assert.equal(new Set(CLOTHING_HAIR.map(hair=>hair.id)).size,27);assert.equal(new Set(CLOTHING_HAIR.map(hair=>hair.title)).size,27);
 for(const hair of CLOTHING_HAIR){
  assert.ok(hair.title.length<=20&&hair.wears.length<=30,hair.id);for(const line of [hair.say,hair.morning,hair.keep])assert.match(line,/^[A-ZĐÁÀẢÃẠĂÂÊÔƠƯ][^·–|]{12,56}\.$/u,hair.id+': '+line);
  assert.equal(!hair.cut,['duoi-ngua','hai-bim','nua-dau','bui-thap'].includes(hair.id),hair.id);for(const line of hair.cut||[])assert.match(line,/^[A-ZĐÁÀẢÃẠĂÂÊÔƠƯ][^·–|]{12,38}\.$/u,hair.id+': '+line);if(hair.cut)assert.equal(hair.cut.length,3);
  assert.match(hair.prompt,/^[a-zđ][^.·–]{10,80}$/u,hair.id);assert.doesNotMatch([hair.title,hair.say,hair.morning,hair.keep,hair.prompt,...(hair.cut||[])].join(' '),/aespa|NewJeans|IVE|BTS|BLACKPINK|SSERAFIM|hợp mặt|khuôn mặt/,hair.id+': lời dặn thợ và câu lệnh không gọi tên nhóm nhạc, không chấm khuôn mặt');
  // Gu ghi ở kiểu tóc phải là gu có bộ mẫu thật của đúng bên đó.
  for(const style of hair.styles)assert.ok(CLOTHING_LOOKS.some(item=>item.who===hair.who&&(item.style===style||item.style+'/'+item.branch===style)),hair.id+': '+style);
 }
 assert.equal(clothingHair('khong-co'),null);for(const who of ['nu','nam']){assert.equal(new Set(HOT_HAIR[who]).size,6);assert.ok(HOT_HAIR[who].every(id=>clothingHair(id)?.who===who));}
 // Mỗi bên có ít nhất ba cách lọc dùng được, cách nào cũng thu hẹp thật.
 for(const who of ['nu','nam']){const mine=CLOTHING_HAIR.filter(hair=>hair.who===who);assert.ok(HAIR_FILTERS.filter(item=>{const count=mine.filter(item.test).length;return count>1&&count<mine.length;}).length>=3,who);}
});

test('hình kiểu tóc: đủ ba mặt, đúng cỡ, nhẹ, không thừa tệp',()=>{
 let weight=0;for(const hair of CLOTHING_HAIR){const figure=hairFigure(hair);assert.equal(figure.src.length,3);assert.equal(figure.width,hair.who==='nu'?720:900);for(const src of figure.src){const file=readFileSync(new URL('../public'+src,import.meta.url));weight+=file.length;assert.ok(file.length<60_000,src+' '+file.length);assert.deepEqual(webpSize(file),[figure.width,HAIR_HEIGHT],src);}}
 assert.deepEqual(readdirSync(FOLDER).sort(),CLOTHING_HAIR.flatMap(hair=>[0,1,2].map(angle=>hair.id+'-'+angle+'.webp')).sort());assert.ok(weight<3_300_000,'Tất cả hình kiểu tóc: '+weight);
 // Kiểu buộc thì lên bìa bằng mặt nghiêng, vì nhìn thẳng không thấy chỗ buộc; hai bím vắt trước vai nên vẫn nhìn thẳng.
 assert.deepEqual(CLOTHING_HAIR.filter(hair=>hair.cover).map(hair=>hair.id),['duoi-ngua','nua-dau','bui-thap']);
});

test('bộ nào cũng có kiểu tóc của đúng bên mình, kiểu nào cũng nói được vì sao',()=>{
 const used=new Set();for(const item of CLOTHING_LOOKS){
  const list=rail(item);assert.ok(list.length>=3&&list.length<=6,item.id+' '+list.length);assert.ok(list.every(({hair})=>hair.who===item.who),item.id);assert.equal(new Set(names(list)).size,list.length);
  for(const {hair,why} of list){used.add(hair.id);assert.match(why,/^[A-ZĐỐ][^.·–]{5,22}$/u,hair.id+': '+why);}
 }
 assert.deepEqual([...used].sort(),CLOTHING_HAIR.map(hair=>hair.id).sort());
 // Chiều ngược lại: thích một kiểu tóc thì có ngay ít nhất bốn bộ để mặc cùng.
 for(const hair of CLOTHING_HAIR){const looks=looksForHair(hair,CLOTHING_LOOKS,CLOTHING_PIECES);assert.ok(looks.length>=4&&looks.length<=8,hair.id+' '+looks.length);assert.ok(looks.every(item=>item.who===hair.who&&names(rail(item)).includes(hair.id)),hair.id);}
});

test('tóc đi theo đồ: áo dài thì gọn, đội mũ thì không buộc cao, khoe khuyên tai thì vén gọn',()=>{
 for(const item of CLOTHING_LOOKS){const ids=names(rail(item)),aodai=pieces(item).some(isAoDai),hat=wears(item,...HATS);
  if(aodai){assert.equal(ids[0],item.who==='nu'?'bui-thap':'side-part',item.id);for(const no of ['hime','hush-vai','bob-tassel','lob-hat','bob-roi','wolf-cut','duoi-ngua','hai-bim','elizabeth','boho','mullet','xoan-shadow','guile','dung-mai'])assert.ok(!ids.includes(no),item.id+' '+no);}
  if(hat)for(const no of ['hime','nua-dau','uon-build','elizabeth','leaf','side-part','dau-phay','phong-64','guile','xoan-shadow'])assert.ok(!ids.includes(no),item.id+' '+no);
  if(!aodai&&item.who==='nu'&&wears(item,'earring-hoop'))assert.ok(ids.some(id=>['duoi-ngua','bob-tassel','bui-thap','nua-dau'].includes(id)),item.id);
  if(item.who==='nu'&&!hat&&wears(item,'bow-black','bow-red'))assert.ok(ids.includes('nua-dau'),item.id+': có nơ thì phải có chỗ cài');
 }
 assert.equal(rail(look('nu-dy-mang-to'))[0].why,'Thả ngoài măng tô');assert.deepEqual([rail(look('nam-dy-da'))[0].hair.id,rail(look('nam-dy-da'))[0].why],['guile','Ngầu cùng áo da']);
 // Thêm một chiếc mũ ngay trên trang thì dải tóc đổi theo.
 assert.ok(names(rail(look('nu-cq-hoa'))).includes('hime')&&!names(rail(look('nu-cq-hoa'),{extras:['cap-black']})).includes('hime'));
});

test('nơi trang nghiêm: đi viếng thì không bày kiểu tóc, đi lễ chùa và phỏng vấn chỉ có kiểu gọn',()=>{
 for(const id of ['vieng-tang','le-chua','phong-van','dam-cuoi'])assert.ok(CLOTHING_EVENT_IDS.includes(id));
 for(const item of [look('nu-dy-gile'),look('nam-iv-ca-vat'),look('nu-tet-aodai'),look('nam-tet-aodai')]){assert.deepEqual(rail(item,{event:clothingEvent('vieng-tang')}),[]);
  for(const event of ['le-chua','phong-van']){const ids=names(rail(item,{event:clothingEvent(event)}));assert.ok(ids.length>=2,item.id+' '+event+' '+ids);assert.ok(!ids.some(id=>['hime','wolf-cut','hai-bim','mullet','xoan-shadow','guile','dung-mai','leaf','boho','elizabeth','bob-roi'].includes(id)),item.id+' '+event+' '+ids);}}
});

test('kiểu tóc đã lưu: ở lại trên máy, bỏ mã lạ, mới nhất đứng trước',()=>{
 const occasions=CLOTHING_OCCASIONS.map(item=>item.id),reopen=value=>readDayBook(JSON.stringify({...emptyDayBook(),...value}),occasions,['Chưa chọn']);
 assert.deepEqual(toggleHair([],'hime'),['hime']);assert.deepEqual(toggleHair(['hime'],'bob-roi'),['bob-roi','hime']);assert.deepEqual(toggleHair(['bob-roi','hime'],'bob-roi'),['hime']);
 assert.deepEqual(readHairs(['hime','la','hime',7,'mullet']),['hime','mullet']);assert.deepEqual(readHairs('hime'),[]);for(const who of ['nu','nam'])assert.ok(CLOTHING_HAIR.filter(hair=>hair.who===who).length<=HAIR_SAVES);
 assert.deepEqual(reopen({hairs:['wolf-cut','khong-co'],poses:['nu-cheo']}).hairs,['wolf-cut']);assert.equal('hairs' in reopen({hairs:['khong-co']}),false);assert.equal('hairs' in emptyDayBook(),false);assert.match(text('release/data-inventory.json'),/saved hair styles/);
});

test('câu lệnh cho AI: người mẫu trưởng thành, đủ đồ của bộ, không gọi tên ai, không logo',()=>{
 for(const item of CLOTHING_LOOKS){
  const worn=pieces(item),extras=item.extras||[],poses=posesFor({pieces:worn,who:item.who,extras}),hairs=rail(item),tone=clothingLookTone(item.id),aodai=worn.some(isAoDai);
  for(const {pose} of poses)for(const backdrop of promptBackdrops({tone,aodai,mirror:!pose.shot}).slice(0,2)){
   const bits=lookPrompt({pieces:worn,extras,who:item.who,pose,hair:hairs[0].hair,backdrop}),line=promptText(bits);
   assert.ok(line.includes('một người mẫu '+(item.who==='nu'?'nữ':'nam')+' trưởng thành '),line);assert.match(line,/ Ảnh dọc 4:5, không chữ, không logo\.$/);assert.ok(line.length<=460,item.id+' '+line.length);assert.doesNotMatch(line,/ {2}|undefined|null|, ,|,,|\.\./,line);
   assert.doesNotMatch(line,/aespa|NewJeans|\bIVE\b|BTS|BLACKPINK|SSERAFIM|Douyin|[Ii]dol|thẻ ảnh|gợi cảm|cô gái|em bé|học sinh/,line);assert.deepEqual(bits.filter(bit=>bit.part).map(bit=>bit.part),['dang','do','toc','may']);
   assert.equal(/^Ảnh chụp từ giữa đùi lên/.test(line),pose.shot?.frame==='half',pose.id);assert.equal(/Chụp qua gương/.test(line),!pose.shot,pose.id);
  }
  // Món nào cũng có mặt trong câu, theo đúng thứ tự nhìn thấy.
  for(const piece of worn)assert.ok(outfitWords(worn,extras).includes(garmentWords(piece)),item.id+' '+piece.id);
 }
 assert.equal(outfitWords(pieces(look('nu-dy-da'))),'áo da biker đen mở vạt, áo hai dây trắng, chân váy caro đỏ ngắn, bốt cao cổ đen, túi đeo vai đen');
 assert.match(outfitWords(pieces(look('nu-dy-gile'))),/^gile len đen bên ngoài sơ mi trắng tay dài, /);assert.match(outfitWords(pieces(look('nu-dy-da')),['choker-black','ring-stack']),/, kèm choker đen mặt tim và nhẫn chồng$/);assert.doesNotMatch(outfitWords(pieces(look('nu-dy-da')),['photocard']),/kèm|thẻ ảnh/);
 assert.equal(garmentWords({name:'Váy liền hoa nhí',color:'Kem',slot:'top'}),'váy liền hoa nhí màu kem');assert.equal(garmentWords({name:'Sneaker bạc / trắng',color:'Bạc',slot:'shoes'}),'sneaker bạc và trắng');
 assert.deepEqual(promptBackdrops({tone:'rose',aodai:true}).slice(0,2).map(item=>item.text),['nền hồng trơn, ánh sáng phòng chụp dịu','dưới hiên nhà cổ có chậu mai vàng, nắng sớm']);assert.equal(promptBackdrops({tone:'sky',mirror:true})[0].id,'phong');
 for(const pose of CLOTHING_POSES)assert.match(pose.prompt,/^(?:đứng|đang bước|ngồi|tựa)[^.]{8,62}$/u,pose.id);
});

test('rút thẻ: ba thẻ luôn khớp nhau, đúng mùa, không ra lại ngay, không đếm lượt',()=>{
 const seeded=seed=>()=>{seed=(seed*16807)%2147483647;return seed/2147483647;},all={looks:CLOTHING_LOOKS,catalog:CLOTHING_PIECES};
 for(const who of ['nu','nam']){
  for(const t of [null,34,29,24,18,13]){const pool=drawPool({...all,who,t});assert.ok(pool.length>=12,who+' '+t+' '+pool.length);assert.ok(pool.every(item=>item.who===who&&wornFigure(item.id)&&item.style!=='Nét Việt'));}
  assert.ok(drawPool({...all,who,tet:true}).some(item=>item.style==='Nét Việt'),'Mùa Tết thì có áo dài');
  // Trời nóng không ra măng tô, áo lông, áo len; trời rét không ra áo hai dây hay quần ngắn.
  assert.ok(!drawPool({...all,who,t:34}).some(item=>pieces(item).some(piece=>/^(?:trench|fur|knit|turtle|vest-puffer)/.test(piece.id))));assert.ok(!drawPool({...all,who,t:13}).some(item=>pieces(item).some(piece=>/^(?:short|jort)-/.test(piece.id))));
  const random=seeded(who==='nu'?7:11);let recent=[];for(let turn=0;turn<60;turn++){
   const cards=drawCards({...all,who,t:29,recent,random});assert.ok(cards);assert.ok(!recent.slice(0,DRAW_MEMORY).includes(cards.look.id),'Vừa ra thì tạm chưa ra lại');const worn=pieces(cards.look),extras=cards.look.extras||[];
   assert.ok(cards.pose.pose.shot&&posesFor({pieces:worn,who,extras}).some(({pose,why})=>pose.id===cards.pose.pose.id&&why===cards.pose.why));assert.ok(rail(cards.look).some(({hair,why})=>hair.id===cards.hair.hair.id&&why===cards.hair.why));recent=rememberDraw(recent,cards.look.id);
  }
  assert.equal(recent.length,DRAW_MEMORY);
 }
 assert.equal(drawCards({looks:[],catalog:CLOTHING_PIECES,who:'nu'}),null);assert.ok(clothingPose('nu-cheo').prompt);
 assert.doesNotMatch(text('components/clothing-draw.tsx')+text('lib/clothing-draw.mjs'),/điểm thưởng|chuỗi ngày|lượt miễn phí|còn \d+ lượt/);
});

test('trang chính không thêm nút, mọi thứ làm trên máy, thứ tự trang của một bộ giữ đúng mẫu',()=>{
 const page=text('components/clothing-detail.tsx'),css=text('app/clothing-trend.css'),fresh=['components/clothing-hair.tsx','components/clothing-hair-rail.tsx','components/clothing-share.tsx','components/clothing-draw.tsx','components/clothing-card-page.tsx','lib/clothing-hair.mjs','lib/clothing-prompt.mjs','lib/clothing-draw.mjs'];
 assert.doesNotMatch(text('components/clothing-now.tsx'),/clothing-hair|clothing-draw|clothing-share/);assert.match(page,/<PoseRail title="Chụp bộ này"[^\n]*\n  <HairRail title="Tóc hợp bộ này"/,'Tóc đứng ngay dưới dáng chụp');
 for(const file of fresh)assert.doesNotMatch(text(file),/localStorage|sessionStorage|indexedDB|fetch\(|https?:\/\//,file);
 assert.match(text('components/clothing-share.tsx'),/App chỉ ghép chữ, không gửi ảnh hay dữ liệu của bạn đi đâu\./);assert.match(css,/\.cl-hair-tile,\.cl-pose-tile \{[^}]*aspect-ratio:3\/4/);
 // Lật thẻ bằng co ngang, không dựng khối; người chọn bớt chuyển động thì thẻ nằm yên.
 assert.match(css,/@keyframes cl-draw-turn \{45% \{transform:scaleX\(\.03\)\}\}/);assert.match(css,/@media \(prefers-reduced-motion:reduce\) \{[^\n]*\.cl-draw-cards>button>i \{animation:none!important\}/);assert.match(css,/\.clothing-still \.cl-draw-cards>button/);
});

test('smoke: tóc hợp bộ, đưa thợ xem, thẻ outfit, câu lệnh AI, rút thẻ, kệ kiểu tóc, tìm và xem lại',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('clothing-hair-test-',runtime));
 try{
  const here=name=>new URL('./'+name,import.meta.url).pathname,outfile=dir+'/smoke.mjs';await build({entryPoints:[here('clothing-hair-smoke.tsx')],outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',sourcemap:'inline',loader:{'.css':'empty'},alias:{'next/image':new URL('../node_modules/vinext/dist/shims/image.js',import.meta.url).pathname},logLevel:'warning',plugins:[{name:'provider-boundary',setup(b){b.onResolve({filter:/^\.\/(life-workspace|account-provider|collection-save)$/},()=>({path:here('wardrobe-care-ui-fixture.tsx')}));b.onResolve({filter:/garment-cutter$/},()=>({path:here('clothing-cutter-fixture.mjs')}));}}]});
  const {stdout}=await promisify(execFile)(process.execPath,['--enable-source-maps',outfile],{cwd:new URL('../',import.meta.url),timeout:60000,maxBuffer:2*1024*1024});assert.match(stdout,/kiểu tóc và thẻ chạy đúng/);
 }finally{await rm(dir,{recursive:true,force:true});}
});
