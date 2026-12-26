import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import {CLOTHING_PIECES} from '../content/clothing-catalog.ts';
import {emptyClothing,validClothing} from '../lib/clothing-records.mjs';
import {capsuleCombinations} from '../lib/clothing-os.mjs';
import {wearerPieces} from '../lib/clothing-wearer.mjs';
import {fitLayout,garmentCut,garmentFamily,toneGap} from '../lib/clothing-fit.mjs';
import {nextBestSlot} from '../lib/clothing-match.mjs';
import {ROLL_COLOURS,recolour,rollColour,rollOrder,rollSummary} from '../lib/clothing-roll.mjs';

const file=path=>new URL('../'+path,import.meta.url),piece=id=>CLOTHING_PIECES.find(item=>item.id===id),colour=name=>ROLL_COLOURS.find(item=>item.name===name);
const size=path=>{const b=readFileSync(file(path)),kind=b.toString('latin1',12,16);if(kind==='VP8X')return [1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)];if(kind==='VP8L'){const n=b.readUInt32LE(21);return [1+(n&0x3fff),1+((n>>14)&0x3fff)];}return [b.readUInt16LE(26)&0x3fff,b.readUInt16LE(28)&0x3fff];};

test('món nào cũng có phôi đúng dáng để tô màu khác, ảnh nhẹ và không méo',()=>{
 for(const item of CLOTHING_PIECES.filter(entry=>entry.kind!=='none')){
  const family=garmentFamily(item);assert.ok(family,item.id);const own={id:'own-1',slot:item.slot,name:'Món của mình',color:'Đỏ',hex:'#b52d3f',note:'',like:item.id,...(item.kind?{kind:item.kind}:{})};
  for(const open of [false,true]){const cut=garmentCut(own,open);assert.equal(cut.kind,'shape');assert.equal(cut.tint,'#b52d3f');const [w,h]=size('public'+cut.src);assert.ok(Math.abs(h/w-cut.ratio)<.012,item.id+' '+cut.src);assert.ok(statSync(file('public'+cut.src)).size<42000,cut.src);assert.ok(Math.abs(cut.cm-garmentCut(item,open).cm)<=8,item.id+' giữ đúng cỡ khi ghép vào bộ');}
 }
 // Gile tô màu vẫn thấy tay áo bên trong; món cũ chỉ có tên thì đọc tên để chọn dáng.
 const vest={id:'own-g',slot:'layer',name:'Gile của mình',color:'Xanh rêu',hex:'#66744f',note:'',like:'vest-ivory'};assert.ok(fitLayout([piece('shirt-white'),piece('trouser-navy'),vest,piece('loafer-black')]).items.find(item=>item.piece.slot==='top').clip===false);
 for(const [slot,name,src] of [['top','Sơ mi trắng đi làm','shape-shirt'],['shoes','Giày lười nâu','shape-loafer'],['bag','Balo đi học','shape-backpack'],['bottom','Quần tây đen','shape-trouser'],['bottom','Quần jean rách','shape-jean'],['bottom','Quần đùi đá banh','shape-shorts'],['top','Áo polo xám','shape-polo'],['layer','Áo khoác gió đỏ','shape-wind'],['layer','Hoodie nỉ','shape-hoodie'],['shoes','Dép lê','shape-slide'],['top','Áo của mình','shape-top'],['shoes','Giày mới','shape-shoes']])assert.match(garmentCut({id:'own-x',slot,name,color:'',hex:'#222222',note:''}).src,new RegExp(src+'\\.webp$'),name);
});

test('đổi màu: có sẵn màu đó thì dùng món có sẵn, chưa có thì tạo một món cùng dáng, dữ liệu luôn hợp lệ',()=>{
 const pieces=wearerPieces(CLOTHING_PIECES,'nam'),turn=(item,name,personal=[])=>recolour({piece:item,colour:colour(name),pieces,personal,id:'own-moi'});
 assert.deepEqual({...turn(piece('tee-white'),'Đen'),add:turn(piece('tee-white'),'Đen').add.id},{add:'tee-black',known:true,remove:'tee-white'});
 const red=turn(piece('tee-white'),'Đỏ');assert.deepEqual(red,{add:{id:'own-moi',slot:'top',name:'Áo thun đỏ',color:'Đỏ',hex:'#b52d3f',note:'Ghi ở Điểm danh',like:'tee-white'},known:false,remove:'tee-white'});
 const blue=turn(red.add,'Xanh lá',[red.add]);assert.equal(blue.add.id,'own-moi','Đổi tiếp thì vẫn là món đó');assert.equal(blue.add.name,'Áo thun xanh lá');assert.equal(blue.add.like,'tee-white');assert.equal(blue.remove,'');assert.equal(turn(red.add,'Trắng',[red.add]).add.id,'tee-white');
 assert.equal(turn(piece('tee-black'),'Đỏ',[red.add]).add.id,'own-moi','Đã có áo thun đỏ thì không tạo thêm chiếc nữa');
 const dress=recolour({piece:piece('dress-blue'),colour:colour('Vàng'),pieces:wearerPieces(CLOTHING_PIECES,'nu'),personal:[],id:'own-vay'}).add;assert.equal(dress.kind,'dress');for(const item of [red.add,blue.add,dress])assert.ok(validClothing({...emptyClothing(),personal:[item],wardrobe:{[item.id]:'ready'}}),item.name);
 assert.equal(new Set(ROLL_COLOURS.map(item=>item.name)).size,21);for(const a of ROLL_COLOURS)for(const b of ROLL_COLOURS)if(a!==b)assert.ok(toneGap(a.hex,b.hex)>5,a.name+' và '+b.name+' nhìn ra được');
 for(const [id,name] of [['tee-white','Trắng'],['trouser-charcoal','Xám đậm'],['trouser-navy','Navy'],['loafer-brown','Nâu'],['tee-black','Đen'],['shirt-pink','Hồng'],['vest-burgundy','Đỏ rượu']])assert.equal(rollColour(piece(id).hex).name,name,id);
});

test('thanh đếm nói đúng số bộ và chỉ ra món đáng thêm nhất; món quen đứng đầu bảng',()=>{
 const say=(ids,who='nam')=>{const combos=capsuleCombinations(ids,CLOTHING_PIECES);return Object.values(rollSummary({count:ids.length,combos,best:nextBestSlot(combos),who}));};
 assert.deepEqual(say([]),['Chạm món đầu tiên','Một áo, một quần, một đôi giày là đủ.']);assert.deepEqual(say(['tee-white']),['1 món','Thêm quần và giày là ghép được bộ.']);assert.deepEqual(say(['tee-white','trouser-navy']),['2 món','Thêm giày là ghép được bộ.']);
 assert.deepEqual(say(['tee-white','tee-black','shirt-blue','shirt-black','trouser-charcoal','trouser-khaki','overshirt-navy','sneaker-white','loafer-black']),['9 món, ghép được 16 bộ','Thêm một chiếc quần nữa là được 24 bộ.']);assert.deepEqual(say(['dress-blue','sneaker-white'],'nu'),['2 món, ghép được 1 bộ','Thêm một đôi giày nữa là được 2 bộ.']);
 for(const who of ['nam','nu']){const list=rollOrder(wearerPieces(CLOTHING_PIECES,who));assert.equal(list.length,wearerPieces(CLOTHING_PIECES,who).length);assert.deepEqual(list.filter(item=>item.slot==='top').slice(0,2).map(item=>item.id),['tee-white','tee-black']);assert.equal(list.filter(item=>item.slot==='shoes')[0].id,'sneaker-white');}
 const own={id:'own-1',slot:'top',name:'Áo mới',color:'',hex:'#222222',note:''};assert.equal(rollOrder([...CLOTHING_PIECES,own])[0].id==='own-1'||rollOrder([...CLOTHING_PIECES,own]).findIndex(item=>item.id==='own-1')<rollOrder([...CLOTHING_PIECES,own]).findIndex(item=>item.id==='tee-white'),true);
});

test('mặc một bộ mẫu: trang hỏi món nào giống đồ của bạn, nhớ câu trả lời và không hỏi lại',async()=>{
 const runtime=file('.sites-runtime/');await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('clothing-roll-test-',runtime));
 try{
  const outfile=dir+'/smoke.mjs';await build({entryPoints:[file('tests/clothing-roll-smoke.tsx').pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',sourcemap:'inline',loader:{'.css':'empty'},alias:{'next/image':file('node_modules/vinext/dist/shims/image.js').pathname},logLevel:'warning',plugins:[{name:'provider-boundary',setup(b){b.onResolve({filter:/^\.\/(life-workspace|account-provider|collection-save)$/},()=>({path:file('tests/wardrobe-care-ui-fixture.tsx').pathname}));}}]});
  const result=await promisify(execFile)(process.execPath,['--enable-source-maps',outfile],{cwd:file(''),timeout:30000,maxBuffer:2*1024*1024});console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});
