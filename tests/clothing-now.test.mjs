import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import postcss from 'postcss';
import {CLOTHING_LOOKS,CLOTHING_PALETTES,CLOTHING_PIECES,CLOTHING_SLOTS} from '../content/clothing-catalog.ts';
import {emptyClothing,validClothing} from '../lib/clothing-records.mjs';
import {clothingExport,clothingReady,effectiveClothing} from '../lib/clothing-os.mjs';
import {CLOTHING_TONES,CLOTHING_WEAR,clampPlace,clothingLookTone,clothingPlace,clothingToneBands,clothingWeek,fitLayout,garmentCut,goesWithClothing,inkOn,swapClothingPiece,tidyClothingBoards,toneGap,validClothingLayout,wearClothingToday} from '../lib/clothing-fit.mjs';

const file=path=>new URL('../'+path,import.meta.url),text=path=>readFileSync(file(path),'utf8');
const size=path=>{const b=readFileSync(file(path)),kind=b.toString('latin1',12,16);if(kind==='VP8X')return [1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)];if(kind==='VP8L'){const n=b.readUInt32LE(21);return [1+(n&0x3fff),1+((n>>14)&0x3fff)];}return [b.readUInt16LE(26)&0x3fff,b.readUInt16LE(28)&0x3fff];};
const own=(id,slot,hex,them={})=>({id:'own-'+id,slot,name:id,color:'Tự chọn',hex,note:'',...them});
const luminance=hex=>{const c=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2];};
const contrast=(a,b)=>(Math.max(luminance(a),luminance(b))+.05)/(Math.min(luminance(a),luminance(b))+.05);

test('mỗi món mẫu có ảnh thật đã tách nền, đúng tỉ lệ; món tự thêm lấy ảnh của mình hoặc đúng dáng tô màu',()=>{
 for(const piece of CLOTHING_PIECES){
  if(piece.kind==='none'){assert.equal(garmentCut(piece),null);continue;}
  for(const open of [false,true]){const cut=garmentCut(piece,open);assert.equal(cut.kind,'cut',piece.id);const [w,h]=size('public'+cut.src);assert.ok(Math.abs(h/w-cut.ratio)<.01,piece.id+' không bị kéo méo');}
 }
 for(const [slot,kind,shape] of [['top',undefined,'top'],['top','dress','dress'],['bottom',undefined,'bottom'],['bottom','skirt','skirt'],['layer',undefined,'layer'],['shoes',undefined,'shoes'],['bag',undefined,'bag']]){
  const cut=garmentCut(own('mon',slot,'#345bdd',kind?{kind}:{}));assert.equal(cut.kind,'shape');assert.equal(cut.tint,'#345bdd');assert.match(cut.src,new RegExp('shape-'+shape+'\\.webp$'));const [w,h]=size('public'+cut.src);assert.ok(Math.abs(h/w-cut.ratio)<.01,shape);
 }
 const photo=garmentCut(own('anh','top','#345bdd',{image:'data:image/jpeg;base64,/9j/AA=='}));assert.equal(photo.kind,'photo');assert.equal(photo.src,'data:image/jpeg;base64,/9j/AA==');
 for(const [id,wear] of Object.entries(CLOTHING_WEAR)){
  assert.deepEqual(size('public'+wear.src),[wear.width,wear.height],id);const look=CLOTHING_LOOKS.find(item=>item.id===id),worn=effectiveClothing(look.selection,CLOTHING_PIECES).map(piece=>piece.slot).sort();
  assert.deepEqual(Object.keys(wear.spots).sort(),worn,'Mỗi món trên người có đúng một chỗ chạm: '+id);for(const [x,y] of Object.values(wear.spots))assert.ok(x>0&&x<1&&y>0&&y<1);
 }
 assert.equal(existsSync(file('public/clothing-assets/sporty.webp')),false,'Ảnh cũ còn nhãn hiệu giày thật không được quay lại');for(const look of CLOTHING_LOOKS){assert.ok(existsSync(file('public'+look.image)),look.id);assert.match(clothingLookTone(look.id),/^(sky|pink|sun|lime|peach|rose|lilac|mint)$/);}
});

test('bộ đồ xếp như đang mặc: đủ món, không tràn khung, đổi món vẫn ra bộ hoàn chỉnh',()=>{
 const personal=[own('ao','top','#7a2e3a',{image:'data:image/jpeg;base64,/9j/AA=='}),own('vay','top','#f1d680',{kind:'dress'}),own('chan-vay','bottom','#223344',{kind:'skirt'}),own('khoac','layer','#445566')],catalog=[...CLOTHING_PIECES,...personal];
 const selections=[...CLOTHING_LOOKS.map(look=>look.selection)];
 for(const piece of catalog)for(const base of [CLOTHING_LOOKS[2].selection,CLOTHING_LOOKS[5].selection]){const next=swapClothingPiece(base,piece.slot,piece.id,catalog);if(clothingReady(next,catalog))selections.push(next);else assert.ok(['bottom-none'].includes(piece.id)||base.bottom==='bottom-none'&&piece.slot==='bottom'||piece.kind==='none',piece.id);}
 assert.ok(selections.length>60);
 for(const selection of selections)for(const bag of [true,false]){
  const pieces=effectiveClothing(selection,catalog),fit=fitLayout(pieces,{bag}),shown=pieces.filter(piece=>bag||piece.slot!=='bag');
  assert.deepEqual(fit.items.map(item=>item.piece.id).sort(),shown.map(piece=>piece.id).sort());
  for(const item of fit.items){for(const value of [item.x,item.y,item.w,item.h])assert.ok(Number.isFinite(value));assert.ok(item.x>=-1&&item.x+item.w<=fit.width+8,item.piece.id+' nằm trong khung');assert.ok(item.y>=0&&item.y+item.h<=fit.height+1);}
  const at=slot=>fit.items.find(item=>item.piece.slot===slot);if(at('bottom'))assert.ok(at('shoes').y>at('bottom').y&&at('bottom').y>at('top').y);
 }
 const dress=swapClothingPiece(CLOTHING_LOOKS[0].selection,'top','dress-blue',CLOTHING_PIECES);assert.equal(dress.bottom,'bottom-none');const back=swapClothingPiece(dress,'top','tee-white',CLOTHING_PIECES);assert.notEqual(back.bottom,'bottom-none');assert.ok(clothingReady(back,CLOTHING_PIECES));
 for(const piece of catalog.filter(item=>item.kind!=='none')){const pairs=goesWithClothing(piece,CLOTHING_LOOKS,[],catalog,{});assert.ok(pairs.length>=2&&pairs.length<=4,piece.id);assert.equal(new Set(pairs.map(item=>item.slot)).size,pairs.length);assert.ok(pairs.every(item=>item.slot!==piece.slot&&item.kind!=='none'));if(piece.kind==='dress')assert.ok(pairs.every(item=>item.slot!=='bottom'));if(piece.slot==='bottom')assert.ok(pairs.every(item=>item.kind!=='dress'));}
});

test('thang màu đi từ sáng đến tối, mỗi dải một tên, chữ đọc rõ ở cả hai giao diện và ưu tiên đồ thật của người dùng',()=>{
 for(const palette of CLOTHING_PALETTES){
  const bands=clothingToneBands(palette,CLOTHING_PIECES,{});assert.ok(bands.length>=4,palette.id);assert.equal(new Set(bands.map(band=>band.label)).size,bands.length,palette.id+' không lặp tên màu');assert.equal(new Set(bands.map(band=>band.piece?.id)).size,bands.length);
  bands.forEach((band,index)=>{assert.ok(band.piece,palette.id+' '+band.label);assert.ok(contrast(band.hex,band.ink)>=4.5,palette.id+' sáng '+band.label);assert.ok(contrast(band.night,band.nightInk)>=4.5,palette.id+' tối '+band.label);assert.equal(band.ink,inkOn(band.hex));if(index)assert.ok(luminance(bands[index-1].hex)>luminance(band.hex));});
 }
 const navy=own('quan','bottom','#24325c'),catalog=[...CLOTHING_PIECES,navy],blues=CLOTHING_PALETTES.find(palette=>palette.id==='blues'),last=wardrobe=>clothingToneBands(blues,catalog,wardrobe).at(-1).piece.id;
 assert.ok(toneGap(navy.hex,'#23305a')<6.5);assert.ok(toneGap('#f1d680','#ece2cc')>6.5,'Vàng bơ không phải trắng ngà');assert.equal(last({[navy.id]:'ready'}),navy.id);assert.equal(last({[navy.id]:'laundry'}),'trouser-navy','Món đang giặt không thay món mẫu');assert.equal(last({}),'trouser-navy');
});

test('bảy ngày tới đi qua năm mới, mặc hôm nay không tạo bản trùng, album đầy thì báo',()=>{
 const board=(id,selection,day='')=>({id,name:id,note:'',occasion:'Đi chơi',selection:{...selection},day}),boards=[board('a',CLOTHING_LOOKS[2].selection,'2027-01-01'),board('b',CLOTHING_LOOKS[1].selection)];
 const week=clothingWeek('2026-12-26',boards);assert.deepEqual(week.map(day=>day.weekday+' '+day.day),['Thứ 7 26','CN 27','Thứ 2 28','Thứ 3 29','Thứ 4 30','Thứ 5 31','Thứ 6 1/1']);assert.equal(week[6].key,'2027-01-01');assert.equal(week[6].full,'1 tháng 1');assert.deepEqual(week[6].boards.map(item=>item.id),['a']);
 const again=wearClothingToday(boards,CLOTHING_LOOKS[1].selection,{today:'2026-12-26',name:'Mới',occasion:'Đi làm',id:'new',limit:40});assert.ok(again.ok);assert.equal(again.boards.length,2);assert.equal(again.boards[0].id,'b');assert.equal(again.boards[0].day,'2026-12-26');assert.equal(boards[1].day,'','Bản gốc không bị sửa');
 const fresh=wearClothingToday(boards,CLOTHING_LOOKS[3].selection,{today:'2026-12-26',name:'Mới',occasion:'Đi làm',id:'new',limit:40});assert.equal(fresh.boards.length,3);assert.equal(fresh.boards[0].id,'new');assert.equal(wearClothingToday(boards,CLOTHING_LOOKS[3].selection,{today:'2026-12-26',name:'Mới',occasion:'Đi làm',id:'new',limit:2}).ok,false);
});

test('mặc mỗi ngày mà album không đầy: chỉ dọn bộ trang tự ghi đã cũ, bộ người dùng lưu còn nguyên',()=>{
 const tops=CLOTHING_PIECES.filter(piece=>piece.slot==='top'&&piece.kind!=='dress'),bottoms=CLOTHING_PIECES.filter(piece=>piece.slot==='bottom'&&piece.kind!=='none'),wear=index=>({top:tops[index%tops.length].id,bottom:bottoms[Math.floor(index/tops.length)%bottoms.length].id,layer:'layer-none',shoes:'sneaker-white',bag:'bag-none'});
 for(const saved of [3,30,39]){
  const mine=Array.from({length:saved},(_,index)=>({id:'luu-'+index,name:'Bộ '+index,note:'',occasion:'Đi chơi',selection:{...CLOTHING_LOOKS[index%CLOTHING_LOOKS.length].selection},day:index?'':'2026-01-01'}));let boards=[...mine];
  for(let index=0;index<60;index++){
   const today=new Date(Date.UTC(2026,11,26+index)).toISOString().slice(0,10),result=wearClothingToday(tidyClothingBoards(boards,today,{limit:40}),wear(index),{today,name:'Tự ghi',occasion:'Đi làm',id:'ngay-'+index,limit:40});
   assert.ok(result.ok,saved+' bộ đã lưu, ngày thứ '+index);boards=result.boards.map((board,at)=>at?board:{...board,auto:true});assert.ok(boards.length<=40);assert.equal(boards.filter(board=>board.id.startsWith('luu-')).length,saved);assert.ok(boards.filter(board=>board.auto).length<=15);
   if(saved<=3&&index>14)assert.ok(boards.some(board=>board.id==='ngay-'+(index-13)),'Hai tuần gần nhất vẫn xem lại được');
  }
 }
 const full=Array.from({length:40},(_,index)=>({id:'x'+index,name:'Bộ',note:'',occasion:'Đi chơi',selection:{...CLOTHING_LOOKS[0].selection},day:''}));assert.equal(tidyClothingBoards(full,'2026-12-26',{limit:40}),full,'Toàn bộ là của người dùng thì không đụng tới');
 const later={...full[0],id:'mai',auto:true,day:'2026-12-27'},noted={...full[0],id:'chu',auto:true,day:'2026-01-02',note:'Mặc hôm phỏng vấn'};assert.deepEqual(tidyClothingBoards([later,noted],'2026-12-26',{keep:0,limit:1}).map(board=>board.id),['mai','chu'],'Bộ đang hẹn và bộ có ghi chú ở lại');
 const state=emptyClothing();assert.ok(validClothing({...state,boards:[{...full[0],auto:true}]}));assert.equal(validClothing({...state,boards:[{...full[0],auto:'có'}]}),false);
});

test('bố cục bảng dán đi kèm bộ đã lưu, chỉ nhận số hợp lệ và không làm hỏng bản ghi cũ',()=>{
 for(const slot of [...CLOTHING_SLOTS.map(item=>item.id),'sticker'])for(const dress of [false,true])for(const layered of [false,true])assert.ok(validClothingLayout({tone:'sun',items:{[slot]:clothingPlace(slot,dress,layered)}}),slot);
 for(const value of [[-900,2000,4,720],[1e9,-3,999,-541],[500.4,499.6,100.2,-179.6]])assert.ok(validClothingLayout({tone:'grass',items:{top:clampPlace(value)}}));
 for(const bad of [null,[],{tone:'neon',items:{}},{tone:'sun'},{tone:'sun',items:{hat:[1,2,50,0]}},{tone:'sun',items:{top:[1,2,3]}},{tone:'sun',items:{top:[1.5,2,50,0]}},{tone:'sun',items:{},sticker:'<b>'},{tone:'sun',items:{},extra:1}])assert.equal(validClothingLayout(bad),false,JSON.stringify(bad));
 const state=emptyClothing(),board={id:'a',name:'Bộ',note:'',occasion:'Đi chơi',selection:{...CLOTHING_LOOKS[0].selection},day:''};assert.ok(validClothing({...state,boards:[board]}));
 const kept={...board,layout:{tone:'pink',items:{top:[500,400,100,-6]},sticker:'remix'},wornOn:'2026-12-26'};assert.ok(validClothing({...state,boards:[kept]}));assert.equal(validClothing({...state,boards:[{...kept,wornOn:'hôm nay'}]}),false);assert.equal(validClothing({...state,boards:[{...kept,layout:{tone:'pink',items:{top:'giữa'}}}]}),false);
 assert.match(clothingExport({...state,boards:[kept]},CLOTHING_LOOKS,CLOTHING_PIECES),/Đã mặc: 2026-12-26/);assert.doesNotMatch(clothingExport({...state,boards:[board]},CLOTHING_LOOKS,CLOTHING_PIECES),/Đã mặc/);
 assert.deepEqual(CLOTHING_TONES,['grass','sun','pink','sky','white']);
});

test('kiểu dáng mới chỉ nằm trong Mặc gì, chuyển động ngắn và dừng được, chữ tiêu đề có giấy phép đi kèm',()=>{
 const css=text('app/clothing-now.css'),sheet=postcss.parse(css);let rules=0;
 sheet.walkRules(rule=>{if(rule.parent.type==='atrule'&&/keyframes/.test(rule.parent.name))return;for(const selector of rule.selectors){rules++;assert.match(selector,/\.(cl|app-clothing|clothing-[a-z-]+|cl-[a-z-]+)(?![a-z])/,selector);}});assert.ok(rules>250);
 sheet.walkDecls(/^(animation|transition)$/,decl=>{assert.doesNotMatch(decl.value,/infinite/);for(const [,seconds] of decl.value.matchAll(/(?:^|\s)(\d*\.?\d+)s/g))assert.ok(Number(seconds)<=.5,decl.value);});
 assert.match(css,/prefers-reduced-motion:reduce\)[^}]*animation:none!important;transition:none!important/);assert.match(text('app/clothing-os.css'),/\.clothing-still \*,\.clothing-still \*::before/);
 // Safari trên iPhone canh nội dung của nút lên đầu, nên nút nào xếp bằng flex hay grid cũng phải tự ghi cách canh.
 sheet.walkRules(rule=>{let display='',aligned=false;rule.walkDecls(decl=>{if(decl.prop==='display')display=decl.value;if(/^(align-items|place-items|place-content)$/.test(decl.prop))aligned=true;});if(/^(inline-)?(flex|grid)$/.test(display)&&/>button\b|button$|cl-(button|pill|mode|go|round|quiet|more|resume|spot|day-add|day-outfit|card-open|card-pin|deck-open|hold-button)\b[^>]*$/.test(rule.selector))assert.ok(aligned,rule.selector+' phải tự ghi align-items');});
 assert.match(css,/\.cl-pairs:not\(\.is-pick\)>button:nth-child\(4\) \{display:none\}/,'Máy hẹp vẫn thấy đủ món của một bộ');
 assert.doesNotMatch(css,/text-transform:uppercase|url\(|repeating-linear-gradient|rotate[XYZ]\(|preserve-3d/);
 for(const path of ['app/layout.tsx','web-pages/app-styles.ts']){const list=text(path);assert.ok(list.indexOf('clothing-now.css')>list.indexOf('clothing-find.css')&&list.indexOf('clothing-find.css')>0,path);}
 const font=text('app/fonts.css').match(/font-family: 'Bricolage';[^}]*url\((\/fonts\/bricolage-[0-9a-f]{8}\.woff2)\)/);assert.ok(font);assert.ok(existsSync(file('public'+font[1])));assert.match(text('public/fonts/bricolage-OFL.txt'),/SIL OPEN FONT LICENSE Version 1\.1/i);
 for(const [ink,ground] of [['#1b1812','#ffd43a'],['#1b1812','#ff9fbf'],['#1b1812','#cc8199'],['#1b1812','#93b04a'],['#1b1812','#cb966a'],['#1b1812','#aa9cd2'],['#5d5749','#f1f4f9'],['#5d5749','#e9edf5'],['#5d5749','#e8e4fa'],['#5d5749','#ece5ff'],['#bfb8ab','#282341'],['#1b1812','#9aa4b7'],['#bfb8ab','#1f2533'],['#bfb8ab','#10141d'],['#f7f3ea','#2b3344']])assert.ok(contrast(ink,ground)>=4.5,ink+' trên '+ground);
});

test('thao tác thật trên trang: đổi món, mặc hôm nay, dán bảng, hẹn ngày, quẹt gu, xem kỹ một bộ',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('clothing-now-test-',runtime));
 try{
  const outfile=dir+'/smoke.mjs';await build({entryPoints:[new URL('./clothing-now-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',sourcemap:'inline',loader:{'.css':'empty'},alias:{'next/image':new URL('../node_modules/vinext/dist/shims/image.js',import.meta.url).pathname},logLevel:'warning',plugins:[{name:'provider-boundary',setup(b){b.onResolve({filter:/^\.\/(life-workspace|account-provider|collection-save)$/},()=>({path:new URL('./wardrobe-care-ui-fixture.tsx',import.meta.url).pathname}));}}]});
  const result=await promisify(execFile)(process.execPath,['--enable-source-maps',outfile],{cwd:new URL('../',import.meta.url),timeout:30000,maxBuffer:2*1024*1024});console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('bìa “Lựa chọn”: tên to, người mẫu đứng giữa, viên chọn đủ 44px và mở bảng nhỏ của app thay bảng chọn của máy',()=>{
 const css=text('app/clothing-now.css'),pick=text('components/clothing-pick.tsx'),front=text('components/clothing-front.tsx');
 // Tên và người mẫu cùng đo theo bề ngang trang nên máy nào cũng đúng tỉ lệ; chữ trong viên giữ nguyên 19px. Viên thấp hơn nhưng vùng chạm vẫn đủ 44px.
 assert.match(css,/\.cl-stage\.cl-front \{--k:calc\(min\(100cqw,480px\)\/414\)/);assert.match(css,/\.cl \.cl-front h2 \{[^}]*font-size:calc\(84\*var\(--k\)\)/);assert.match(css,/\.cl-front-figure>canvas \{[^}]*height:calc\(474\*var\(--k\)\)/);assert.match(css,/\.cl \.cl-front-picks \.cl-blank:not\(\.is-text\) \{[^}]*font-size:19px/);
 // Người mẫu chỉ để nhìn: không nhận chạm, nằm dưới các viên; máy không vẽ được thì có hình phẳng; đổi đồ không chớp.
 assert.match(css,/\.cl-front-figure \{[^}]*z-index:1;[^}]*pointer-events:none/);assert.match(css,/\.cl-front-picks \{[^}]*z-index:2/);assert.match(front,/<h2><span>Lựa<\/span> <span>chọn<\/span><\/h2>/);assert.equal((front.match(/<button/g)||[]).length,0,'Bìa không thêm nút nào ngoài các viên chọn');
 // Bảng mở ra thì viên nằm dưới bảng lui đi, không vẽ dải màu đè lên người mẫu.
 assert.match(pick,/\|\|!!from\.closest\('\.cl-front'\)/);assert.match(css,/\.cl-front-picks \[data-at=sky\]:has\(\[aria-expanded=true\]\)~\[data-at\]/);
 assert.match(css,/\.cl \.cl-blank \{[^}]*min-height:44px/);assert.match(css,/\.cl \.cl-pick \[role=option\] \{[^}]*min-height:44px/);
 for(const file of ['clothing-front','clothing-ask','clothing-now','clothing-week','clothing-rail','clothing-workspace','clothing-pick'])assert.doesNotMatch(text('components/'+file+'.tsx'),/<select/,file+' không mở bảng chọn của máy');
 // Mũi tên và bảng nhìn như một khối: nền mũi tên phủ kín đoạn viền ở chân, viền chạy tiếp theo hai cạnh; tâm mũi tên trùng tâm viên. Không đặt filter lên bảng để chữ luôn nét.
 assert.match(css,/\.cl-pick>div \{[^}]*box-shadow:0 0 0 \.5px var\(--cl-pop-edge\)/);assert.match(css,/\.cl-pick-tip>path\+path \{fill:none;stroke:var\(--cl-pop-edge\);stroke-width:\.5px\}/);assert.match(css,/\.cl-pick-tip \{[^}]*bottom:calc\(100% - 1px\)[^}]*fill:var\(--cl-pop\)/);assert.doesNotMatch(css,/\.cl-pick(?:>div)? \{[^}]*filter:/);const tip=Number(pick.match(/className="cl-pick-tip" viewBox="0 0 (\d+) 13" width="\1"/)[1]);assert.ok(tip>=30);assert.ok(css.includes('left:calc(var(--notch) - '+tip/2+'px)'));assert.match(pick,/x=\(pill\.left\+pill\.width\/2-page\.left\)\/scale/);
 assert.match(pick,/role="dialog" aria-modal="true"/);assert.match(pick,/useSystemBack\(panel,onClose\)/);assert.match(pick,/aria-label="Đóng bảng chọn"/);
});

test('tên bộ dài vẫn đứng gọn: cỡ chữ nào trong mã cũng có trong kiểu chữ',()=>{
 const code=text('components/clothing-now.tsx'),css=text('app/clothing-now.css'),sizes=[...code.match(/titleSize=.*/)[0].matchAll(/\?'(\d)'/g)].map(found=>found[1]);
 assert.deepEqual([...sizes].sort(),['1','2','3','4']);for(const size of sizes)assert.ok(css.includes('.cl-now-copy h2[data-long="'+size+'"] {font-size:'),'thiếu cỡ '+size);
});
