import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import {CLOTHING_LOOKS,CLOTHING_PIECES} from '../content/clothing-catalog.ts';
import {DRESSER_FACE,DRESSER_GRIP,DRESSER_KIT} from '../content/clothing-dresser.generated.ts';
import {DRESSER_HEIGHT,DRESSER_WIDTH,coverOf,dressFigure,dyeOf,readSheet,sheetHeight} from '../lib/clothing-dresser.mjs';
import {DRESSER_ANGLES,canTuck,dresserHint,dresserLabel,dresserPlan,dresserShape,usualTuck} from '../lib/clothing-dresser-kit.mjs';
import {BLINK,GLANCE,faceLife,restFor} from '../lib/clothing-face.mjs';
import {GARMENT_KINDS} from '../lib/clothing-kinds.mjs';
import {effectiveClothing} from '../lib/clothing-os.mjs';

const text=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8'),FOLDER=new URL('../public/clothing-assets/mac-do/',import.meta.url),SIDES=['nam','nu'],piece=id=>CLOTHING_PIECES.find(item=>item.id===id);
/** Cỡ thật ghi trong tệp webp. */
function webpSize(b){const kind=b.toString('latin1',12,16);assert.equal(b.toString('latin1',0,4),'RIFF');if(kind==='VP8X')return [1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)];if(kind==='VP8L'){const bits=b.readUInt32LE(21);return [(bits&0x3fff)+1,((bits>>14)&0x3fff)+1];}return [b.readUInt16LE(26)&0x3fff,b.readUInt16LE(28)&0x3fff];}

test('bảng kê khớp từng tệp: đủ ba góc, đúng cỡ, nằm trong khung chung, hình nhẹ, không thừa tệp',()=>{
 let weight=0;
 for(const who of SIDES){
  const kit=DRESSER_KIT[who],names=Object.keys(kit);assert.ok(names.length>=55,who+' '+names.length);
  for(const name of names){
   assert.equal(kit[name].b.length,DRESSER_ANGLES.length,name);
   kit[name].b.forEach(([x,y,w,h,flags],angle)=>{
    const where=who+'/'+name+'-'+angle,file=readFileSync(new URL(where+'.webp',FOLDER));weight+=file.length;
    assert.ok(w%2===0&&h%2===0&&x>=0&&y>=0&&x+w<=DRESSER_WIDTH&&y+h<=DRESSER_HEIGHT,where);assert.deepEqual(webpSize(file),[w,sheetHeight({box:[x,y,w,h],sleeve:!!(flags&1),inside:!!(flags&2)})],where);assert.ok(file.length<46_000,where+' '+file.length);assert.equal(!!(flags&4),!kit[name].m,where+': lớp nhuộm phải có độ sáng đo sẵn');
   });
   if(kit[name].m)assert.ok(kit[name].m[0]>.25&&kit[name].m[0]<1.4&&kit[name].m[1]>=0&&kit[name].m[1]<.35,name+' '+kit[name].m);
  }
  assert.deepEqual(readdirSync(new URL(who+'/',FOLDER)).sort(),[...names.flatMap(name=>DRESSER_ANGLES.map((_,angle)=>name+'-'+angle+'.webp')),...DRESSER_FACE[who].map((_,angle)=>'mat-'+angle+'.webp')].sort(),who);
  for(const must of ['da','toc','tay-buong','tay-nam'])assert.ok(kit[must],who+' '+must);assert.equal(DRESSER_GRIP[who].length,3);
 }
 assert.ok(weight<8_500_000,'Tất cả lớp đồ: '+weight);
});

test('món nào trong app cũng lên được người mẫu, đúng dáng của nó; món có hoạ tiết giữ nguyên hoạ tiết',()=>{
 for(const who of SIDES){
  const rough=[];
  for(const item of CLOTHING_PIECES.filter(item=>item.kind!=='none'&&(!item.who||item.who===who))){
   const shape=dresserShape(item,who);assert.ok(shape,who+' '+item.id);if(item.slot==='bag')continue;if(!shape.own)rough.push(item.id+'→'+shape.name);
   if(item.print||item.id==='wind-blue'){assert.ok(DRESSER_KIT[who][item.id],who+': thiếu hoạ tiết của '+item.id);assert.ok(dresserPlan({who,pieces:[item]}).layers.some(layer=>layer.src.endsWith('/'+item.id+'-0.webp')&&!layer.hex),who+': '+item.id+' phải lên đúng màu thật');}
  }
  assert.deepEqual(rough,who==='nam'?[]:['blazer-cream→blazer'],who);
  // Món tự chụp: loại nào cũng có dáng, kể cả loại chưa có món mẫu.
  for(const kind of GARMENT_KINDS.filter(kind=>!kind.who||kind.who===who)){const own={id:'own-x',slot:kind.slot,name:kind.word+' đỏ',color:'Đỏ',hex:'#b52d3f',note:'',make:kind.id,...(kind.kind?{kind:kind.kind}:{}),...(kind.like[who]?{like:kind.like[who]}:{})};assert.ok(dresserShape(own,who),who+' '+kind.id);}
  assert.equal(dresserShape({id:'own-p',slot:'layer',name:'Áo phao đen',hex:'#222222',make:'puffer'},who).name,'puffer-tay');assert.equal(dresserShape({id:'own-t',slot:'top',name:'Áo thun tay dài',hex:'#222222',make:'long-tee'},who).name,'tee-dai');
 }
 assert.equal(dresserShape(piece('layer-none'),'nam'),null);assert.equal(dresserShape(null,'nu'),null);
});

test('chọn lớp đúng cách mặc: áo khoác giấu tay áo trong, gile thì không; bốt cao nằm trong ống quần; túi cầm tay dùng hình của chính món',()=>{
 const wear=(who,...ids)=>ids.map(piece),plan=(who,ids,more={})=>dresserPlan({who,pieces:wear(who,...ids),...more}),role=(result,name)=>result.layers.find(layer=>layer.role===name);
 const jacket=plan('nam',['tee-white','jean-blue','bomber-olive','sneaker-white']);assert.equal(role(jacket,'top').bare,true);assert.deepEqual(role(jacket,'top').under,[role(jacket,'layer').key]);assert.ok(role(jacket,'bottom').under.includes(role(jacket,'top').key));
 assert.equal(role(plan('nam',['shirt-blue','trouser-navy','vest-black','loafer-black']),'tucked').bare,false,'Gile không tay: thấy cả tay áo sơ mi');
 assert.match(role(plan('nu',['tee-white','jean-wide-blue','boot-tall']),'shoes').src,/\/boot-0/);assert.match(role(plan('nu',['tee-white','skirt-mini-black','boot-tall']),'shoes').src,/\/boot-tall-0/);
 const long=plan('nam',['tee-white','jean-blue','sneaker-white']),knee=plan('nam',['tee-white','short-grey','sneaker-white']),silk=plan('nu',['ao-dai-red','heel-cream']);for(const name of ['shoes','skin']){assert.equal(role(long,name).into,role(long,'bottom').key,'Gấu quần dài trùm lên giày và cổ chân');assert.equal(role(knee,name).into,undefined,'Quần ngắn thì để hở chân');assert.equal(role(silk,name).into,role(silk,'top').key,'Áo dài có quần đi kèm');}
 assert.equal(role(long,'shoes').reach,undefined);assert.equal(role(plan('nam',['tee-white','jean-blue','sneaker-white'],{angle:2}),'shoes').reach,255,'Nhìn từ sau thì gót giày nằm trong ống quần');
 const held=plan('nu',['tee-white','jean-blue','sneaker-white','canvas-cream']);assert.match(held.carried.src,/cut\/canvas-cream\.webp$/);assert.match(role(held,'hand').src,/tay-nam/);assert.equal(role(held,'hand').grip.length,3);assert.equal(plan('nu',['tee-white','jean-blue','sneaker-white','canvas-cream'],{angle:2}).carried.free,false,'Nhìn từ sau thì chân che bớt túi');
 const sling=plan('nam',['tee-white','jean-blue','sneaker-white','canvas-cream']);assert.equal(sling.carried,null,'Bên nam túi vải đeo chéo');assert.match(role(sling,'strap').src,/crossbody-0/);assert.equal(role(sling,'strap').hex,piece('canvas-cream').hex);assert.match(role(sling,'hand').src,/tay-buong/);assert.equal(dresserPlan({who:'nam',pieces:[piece('tee-white'),{id:'own-d',slot:'bag',name:'Túi vải',color:'Kem',hex:'#ece6d8',note:'',like:'canvas-cream',photo:'g-2',ratio:1}]}).carried.photo,'g-2','Ảnh túi tự chụp thì vẫn hiện đúng ảnh');
 const own=plan('nu',['tee-white','jean-blue']).carried;assert.equal(own,null);const red=dresserPlan({who:'nu',pieces:[piece('tee-white'),{id:'own-b',slot:'bag',name:'Túi đỏ',color:'Đỏ',hex:'#b52d3f',note:'',like:'bag-black'}]}).carried;assert.equal(red.tint,'#b52d3f');assert.equal(dresserPlan({who:'nu',pieces:[{id:'own-c',slot:'bag',name:'Túi',color:'Đỏ',hex:'#b52d3f',note:'',make:'shoulder',like:'bag-black',photo:'g-1',ratio:1}]}).carried.photo,'g-1');
 const strap=plan('nam',['tee-white','jean-blue','crossbody-black']);assert.match(role(strap,'strap').src,/crossbody-0/);assert.match(role(plan('nam',['tee-white','jean-blue','bomber-black','crossbody-black']),'strap').src,/crossbody-khoac-0/);assert.match(role(strap,'hand').src,/tay-buong/);
 const slung=plan('nam',['tee-white','jean-blue','bomber-black','crossbody-black']);assert.equal(role(slung,'strap').over,role(slung,'layer').key,'Quai túi đeo ra ngoài áo khoác');assert.equal(role(strap,'strap').over,undefined);
 // Tóc xoã ngoài cổ áo; áo có mũ thì tóc nằm trong mũ.
 for(const angle of [0,1,2]){assert.ok(role(plan('nu',['tee-white','jean-blue','blazer-cream'],{angle}),'hair').lift>0);assert.equal(role(plan('nu',['tee-white','jean-blue','hoodie-grey'],{angle}),'hair').lift,undefined);}
 // Màu đi theo món của bạn, hoạ tiết thì giữ của món mẫu.
 const mine={id:'own-a',slot:'top',name:'Polo xanh lá',color:'Xanh lá',hex:'#4f9a5b',note:'',like:'polo-navy'};assert.equal(role(dresserPlan({who:'nam',pieces:[mine,piece('jean-blue')]}),'top').hex,'#4f9a5b');assert.equal(role(plan('nam',['polo-stripe','jean-blue']),'top').hex,'');
 for(const look of CLOTHING_LOOKS)for(const angle of [0,1,2]){const parts=effectiveClothing(look.selection,CLOTHING_PIECES),result=dresserPlan({who:look.who,pieces:parts,angle}),worn=new Set(result.layers.map(layer=>layer.piece).filter(Boolean));if(result.carried)worn.add(result.carried.piece);assert.deepEqual([...worn].sort(),parts.map(part=>part.id).sort(),look.id);}
});

test('sơ vin: chân váy và sơ mi với quần đứng thì nhét gấu, quần jean thì thả ngoài; áo không có bản sơ vin thì không hỏi',()=>{
 const usual=(who,...ids)=>usualTuck(ids.map(piece),who),can=(who,...ids)=>canTuck(ids.map(piece),who);
 assert.equal(usual('nu','tee-white','skirt-mini-black'),true);assert.equal(usual('nam','shirt-blue','trouser-navy'),true);assert.equal(usual('nam','shirt-blue','jean-blue'),false);assert.equal(usual('nam','tee-white','wide-beige'),false);assert.equal(usual('nu','cami-black','jean-wide-blue'),true);
 assert.equal(can('nam','sweat-grey','jean-blue'),false);assert.equal(can('nu','dress-blue'),false);
 const parts=[piece('tee-white'),piece('jean-blue')];assert.equal(dresserPlan({who:'nam',pieces:parts}).tucked,false);const inside=dresserPlan({who:'nam',pieces:parts,tuck:true});assert.equal(inside.tucked,true);assert.match(inside.layers.find(layer=>layer.role==='tucked').src,/top-vin-0/);assert.equal(inside.layers.find(layer=>layer.role==='tucked').into,inside.layers.find(layer=>layer.role==='bottom').key,'Gấu áo nằm trong đúng chiếc quần đang mặc');assert.match(dresserPlan({who:'nam',pieces:[piece('tee-print-white'),piece('jean-blue')],tuck:true}).layers.find(layer=>layer.role==='tucked').src,/tee-print-white-vin-0/);
});

test('nói thật khi người mẫu chỉ mặc gần đúng; câu đọc gọi tên từng món',()=>{
 const shot={id:'own-s',slot:'top',name:'Áo thun in hình',color:'Trắng',hex:'#fafafa',note:'',make:'tee',like:'tee-white',photo:'g-2'};assert.match(dresserHint([shot,piece('jean-blue')],'nam'),/^Áo thun in hình lên người mẫu theo dáng và màu bạn ghi; hình in trên vải chưa hiện\.$/);assert.equal(dresserHint([piece('tee-white'),piece('jean-blue')],'nam'),'');
 assert.equal(dresserLabel([piece('tee-white'),piece('jean-blue')],1),'Người mẫu mặc áo thun trắng, '+piece('jean-blue').name.toLowerCase()+', nhìn từ chéo');
});

/** Một tấm vải phẳng để thử phép ghép: ô chính, ô xa và bóng, rồi ô tay áo và mặt trong nếu cần. */
function cloth({box:[x,y,w,h],light=200,gloss=0,far=120,alpha=255,sleeve=null,inside=null,colour=null}){
 const shape={box:[x,y,w,h],sleeve:!!sleeve,inside:!!inside,coloured:!!colour},tall=sheetHeight(shape),data=new Uint8ClampedArray(w*tall*4).fill(255),put=(col,row,value)=>{const at=(row*w+col)*4;data[at]=data[at+1]=data[at+2]=value;};
 for(let row=0;row<h;row++)for(let col=0;col<w;col++){if(colour)data.set(colour,(row*w+col)*4);else put(col,row,light);data[(row*w+col)*4+3]=alpha;}
 for(let row=0;row<h/2;row++)for(let col=0;col<w/2;col++){put(col,h+row,typeof far==='function'?far(col*2,row*2):far);put(w/2+col,h+row,gloss);if(sleeve){put(col,h*1.5+row,sleeve(col*2,row*2)?255:0);put(w/2+col,h*1.5+row,0);}}
 if(inside)for(let row=0;row<h;row++)for(let col=0;col<w;col++)put(col,h*(sleeve?2:1.5)+row,inside(col,row)?255:0);
 return readSheet(data,shape);
}
const at=(figure,x,y)=>[...figure.data.slice((y*figure.width+x)*4,(y*figure.width+x)*4+4)],close=(a,b,gap,say)=>a.forEach((value,index)=>assert.ok(Math.abs(value-b[index])<=gap,say+': '+a+' ≠ '+b));

test('nhuộm đúng màu: phần vải sáng trung bình hiện đúng mã đã ghi, từ trắng tới đen',()=>{
 for(const hex of ['#fafafa','#eadfc8','#a7cbe4','#f2b9c7','#4f9a5b','#345bdd','#b52d3f','#6b4328','#273752','#23262d']){
  const light=170,gloss=40,lin=v=>{const s=v/255;return s<=.04045?s/12.92:((s+.055)/1.055)**2.4;},sheet=cloth({box:[200,300,120,120],light,gloss}),figure=dressFigure([{sheet,role:'top',dye:dyeOf(hex,[lin(light)*1.2,lin(gloss)])}]),want=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)*.965);
  close(at(figure,260,360).slice(0,3),want,3,hex);assert.equal(at(figure,260,360)[3],255);assert.equal(at(figure,10,10)[3],0);
 }
});

test('chồng lớp: món ngoài che món trong dù vải lẹm vào nhau, tay trước thân nằm trên, mặt trong của vải luôn ở sau cùng',()=>{
 const red=[180,40,40,255],blue=[40,60,180,255],skin=[230,190,170,255],full=[200,300,120,160];
 // Áo khoác lùi sau áo thun hai xăng-ti-mét vẫn phải nằm ngoài; cánh tay nằm trước tám xăng-ti-mét thì hiện.
 const top=cloth({box:full,colour:red,far:120}),layer=cloth({box:[200,300,60,160],colour:blue,far:126}),hand=cloth({box:[300,300,20,160],colour:skin,far:98}),buried=cloth({box:[204,340,20,20],colour:skin,far:112}),figure=dressFigure([{sheet:top,role:'top'},{sheet:layer,role:'layer'},{sheet:hand,role:'hand'},{sheet:buried,role:'skin'}]);
 assert.ok(at(figure,215,440)[2]>at(figure,215,440)[0],'Áo khoác nằm ngoài');assert.ok(at(figure,290,440)[0]>150,'Áo thun ở giữa');assert.ok(at(figure,310,440)[1]>150,'Bàn tay nằm trước');assert.ok(at(figure,214,350)[2]>at(figure,214,350)[0],'Da lẹm vào vải không trồi lên');
 // Lưng áo phía sau gáy là mặt trong của vải: da cổ luôn nằm trước.
 const collar=cloth({box:full,colour:red,far:(col,row)=>row<60?160:90,inside:(col,row)=>row<60}),neck=cloth({box:[240,300,40,120],colour:skin,far:130}),shown=dressFigure([{sheet:neck,role:'skin'},{sheet:collar,role:'top'}]);assert.ok(at(shown,260,320)[1]>140,'Cổ nằm trước lòng áo');assert.ok(at(shown,215,320)[0]>at(shown,215,320)[1],'Chỗ không có da thì thấy lòng áo');assert.ok(at(shown,260,400)[1]<110,'Xuống dưới thì áo che da');
 // Lòng áo khoác nhìn qua vạt mở mà ở gần hơn cánh tay thì che cánh tay, kể cả ngay sát mép.
 const lining=cloth({box:full,colour:blue,far:(col)=>col<60?100:150,inside:col=>col>=60}),arm=cloth({box:[250,320,70,80],colour:skin,far:170}),open=dressFigure([{sheet:arm,role:'skin'},{sheet:lining,role:'layer'}]);assert.ok(at(open,300,360)[2]>at(open,300,360)[0],'Cánh tay nằm sau lòng áo');assert.ok(at(open,261,360)[2]>at(open,261,360)[0],'Sát mép vẫn che');
 // Áo khoác có tay: bỏ ống tay áo trong; phần áo trong lòi ra hai bên áo khoác thì giấu, nhưng gấu dài hơn vẫn thấy.
 const shirt=cloth({box:[180,300,180,200],colour:red,sleeve:col=>col>150}),coat=cloth({box:[200,300,120,140],colour:blue,far:118}),both=dressFigure([{sheet:shirt,role:'top',bare:true,under:[coat]},{sheet:coat,role:'layer'}]);assert.equal(at(both,350,350)[3],0,'Ống tay áo trong không hiện');assert.ok(at(both,186,350)[2]>at(both,186,350)[0]&&at(both,186,350)[3]>250,'Áo trong phồng ra hông thì áo khoác nối rộng ra ôm trọn');assert.ok(at(both,186,470)[3]>250,'Gấu áo trong dài hơn vẫn thấy');
 // Cổ áo sơ mi rộng hơn cổ áo khoác vẫn thấy trọn, không bị cắt ngang; xuống tới nách thì phần lòi ra mới giấu.
 const wide=cloth({box:[240,280,120,200],colour:red}),narrow=cloth({box:[270,300,60,180],colour:blue}),neckline=dressFigure([{sheet:wide,role:'top',under:[narrow]},{sheet:narrow,role:'layer'}]);assert.ok(at(neckline,250,320)[3]>250,'Cổ áo trong lộ ra quanh cổ');assert.ok(at(neckline,250,430)[2]>at(neckline,250,430)[0],'Dưới nách thì áo khoác ôm trọn');
 // Sơ vin: gấu áo phồng ra trước cạp vẫn nằm trong quần. Gile hở vai: phần vai áo trong thấy trọn.
 const blouse=cloth({box:[200,300,120,120],colour:red,far:90}),trousers=cloth({box:[200,380,120,160],colour:blue,far:120}),tucked=dressFigure([{sheet:blouse,role:'tucked',into:trousers},{sheet:trousers,role:'bottom'}]);assert.ok(at(tucked,260,400)[2]>at(tucked,260,400)[0],'Cạp quần che gấu áo');assert.ok(at(tucked,260,360)[0]>at(tucked,260,360)[2]);
 const vest=cloth({box:[240,300,120,200],colour:blue}),puffed=cloth({box:[220,300,160,200],colour:red}),open2=dressFigure([{sheet:puffed,role:'top',under:[vest],open:true},{sheet:vest,role:'layer'}]);assert.ok(at(open2,228,360)[0]>at(open2,228,360)[2],'Vai áo trong thấy trọn');assert.ok(at(open2,228,470)[2]>at(open2,228,470)[0],'Dưới nách thì gile ôm trọn');
 // Quai túi lẹm vào thân áo khoác sáu xăng-ti-mét vẫn nằm ngoài; chỗ ống tay thì tay áo che quai.
 const belt=cloth({box:[200,340,120,20],colour:red,far:132}),jacket=cloth({box:full,colour:blue,far:118,sleeve:col=>col>80}),worn=dressFigure([{sheet:jacket,role:'layer'},{sheet:belt,role:'strap',over:jacket}]);assert.ok(at(worn,230,350)[0]>at(worn,230,350)[2],'Quai nằm ngoài thân áo');assert.ok(at(worn,310,350)[2]>at(worn,310,350)[0],'Tay áo che quai');
 const lock=cloth({box:full,colour:red,far:140}),nape=cloth({box:full,colour:blue,far:120});assert.ok(at(dressFigure([{sheet:nape,role:'layer'},{sheet:lock,role:'hair'}]),260,360)[2]>150);assert.ok(at(dressFigure([{sheet:nape,role:'layer'},{sheet:lock,role:'hair',lift:.07}]),260,360)[0]>150,'Tóc xoã ra ngoài cổ áo');
 // Quần dài trùm lên giày khi gấu chỉ ở sau mũi giày một chút; chân gần hơn hẳn thì giày vẫn thấy trọn.
 const hem=cloth({box:[200,900,120,80],colour:blue,far:130}),shoe=cloth({box:[200,940,120,40],colour:red,far:col=>col<60?122:100}),walk=dressFigure([{sheet:hem,role:'bottom'},{sheet:shoe,role:'shoes',into:hem}]);assert.ok(at(walk,230,960)[2]>at(walk,230,960)[0],'Gấu quần trùm lên giày');assert.ok(at(walk,300,960)[0]>at(walk,300,960)[2],'Giày ở chân gần hơn vẫn thấy');
 const cover=coverOf(coat);assert.deepEqual([cover.left[350],cover.right[350],cover.top],[200,319,300]);assert.equal(cover.hem[260],439);assert.equal(coverOf(cloth({box:full,alpha:0})),null);
});

test('khung mắt: nhẹ, đủ tên, nằm gọn trong lớp da; đi qua đúng phép chồng lớp nên tóc vẫn rủ trước mắt, da quanh mắt giữ nguyên',()=>{
 const moves=[...new Set([...BLINK,...GLANCE].map(([name])=>name))];
 for(const who of SIDES){
  assert.equal(DRESSER_FACE[who].length,2,'Góc trước và góc chéo; nhìn từ sau thì không có mặt');
  DRESSER_FACE[who].forEach(({b:[x,y,w,h],f},angle)=>{
   const where=who+' mat-'+angle,file=readFileSync(new URL(who+'/mat-'+angle+'.webp',FOLDER)),[sx,sy,sw,sh]=DRESSER_KIT[who].da.b[angle];assert.deepEqual(webpSize(file),[w,h*f.length],where);assert.ok(file.length<14_000,where+' '+file.length);assert.ok(x>=sx&&y>=sy&&x+w<=sx+sw&&y+h<=sy+sh&&w<110&&h<110,where);assert.deepEqual(f,angle?['half','shut']:moves,where);
   const plan=dresserPlan({who,angle,pieces:[piece('tee-white'),piece('jean-blue')]});assert.deepEqual(plan.face,{src:'/clothing-assets/mac-do/'+who+'/mat-'+angle+'.webp',box:[x,y,w,h],names:f});
  });
  assert.equal(dresserPlan({who,angle:2,pieces:[piece('tee-white')]}).face,null);
 }
 // Mặt 20×20, mái tóc che nửa trái; khung khép đổi ô giữa 8×8 sang màu tối.
 const skin=cloth({box:[200,100,60,80],colour:[230,190,170,255],far:120}),before=skin.data.slice(),fringe=cloth({box:[210,110,10,20],colour:[60,40,30,255],far:100}),data=new Uint8ClampedArray(20*40*4);
 for(const [frame,tone] of [[0,90],[1,20]])for(let row=6;row<14;row++)for(let col=6;col<14;col++)data.set([tone,tone,tone,255],((frame*20+row)*20+col)*4);
 const layers=[{sheet:skin,role:'skin'},{sheet:fringe,role:'hair'}],plain=dressFigure(layers),figure=dressFigure(layers,{faces:{x:210,y:110,w:20,h:20,names:['half','shut'],data}}),[still,half,shut]=figure.faces,spot=(face,col,row)=>[...face.data.slice((row*20+col)*4,(row*20+col)*4+4)];
 assert.deepEqual(plain.faces,[]);assert.deepEqual(figure.data,plain.data,'Hình đứng yên không đổi');assert.deepEqual(skin.data,before,'Lớp da được trả lại nguyên vẹn');assert.deepEqual(figure.faces.map(face=>[face.name,face.x,face.y,face.width,face.height]),['','half','shut'].map(name=>[name,210,110,20,20]));
 for(let row=0;row<20;row++)for(let col=0;col<20;col++)assert.deepEqual(spot(still,col,row),at(plain,210+col,110+row));
 assert.ok(spot(half,12,10)[0]<110&&spot(shut,12,10)[0]<40,'Khung nào ra khung nấy');assert.deepEqual(spot(shut,17,3),spot(still,17,3),'Da quanh mắt giữ nguyên');assert.deepEqual(spot(shut,8,10),spot(still,8,10),'Tóc vẫn rủ trước mắt');
 for(const options of [{step:4},{ghost:true}])assert.deepEqual(dressFigure(layers,{...options,faces:{x:210,y:110,w:20,h:20,names:['half','shut'],data}}).faces,[],'Hình nhỏ và bóng nhạt thì đứng yên');assert.deepEqual(dressFigure(layers,{faces:{x:190,y:110,w:20,h:20,names:['half'],data}}).faces,[],'Ô mặt lệch khỏi lớp da thì bỏ qua');
});

/** Đồng hồ giả: chạy tới đúng việc kế tiếp, ghi lại đã trôi bao lâu. */
function clock(){let now=0,next=null;return {later:(run,ms)=>{next={run,at:now+ms};return next;},drop:timer=>{if(timer&&timer===next)next=null;},step(){const job=next;assert.ok(job,'Còn việc đang chờ');next=null;now=job.at;job.run();return now;},get now(){return now;},get idle(){return !next;}};}
test('nhịp gương mặt: chớp thật nhanh, cách nhau bốn tới bảy giây; đổi lựa chọn thì liếc rồi nhìn thẳng lại; cần yên thì đứng yên',()=>{
 assert.ok(BLINK.reduce((sum,[,ms])=>sum+ms,0)<250);assert.deepEqual([restFor(0),restFor(.5),restFor(1)],[4000,5500,7000]);assert.equal(GLANCE[2][0],'aside');assert.ok(GLANCE[2][1]>=1000&&GLANCE[2][1]<=1500);
 const time=clock(),seen=[];let calm=false,pick=0;const life=faceLife(name=>seen.push([name,time.now]),{later:time.later,drop:time.drop,calm:()=>calm,random:()=>[.2,.9,.4,.6][pick++%4]});
 for(let i=0;i<4;i++)time.step();assert.deepEqual(seen.map(([name])=>name),['half','shut','half','']);const first=seen[0][1],done=seen[3][1];assert.ok(first>=1600&&first<=3000);assert.ok(done-first<250);
 time.step();const wait=time.now-done;assert.ok(wait>=4000&&wait<=7000,String(wait));
 // Đang chớp dở mà người dùng đổi lựa chọn: liếc ngay, xong nhìn thẳng lại.
 seen.length=0;life.glance();for(let i=0;i<5;i++)time.step();assert.deepEqual(seen.map(([name])=>name),['aside-1','aside-2','aside','aside-2','aside-1','']);assert.ok(seen[5][1]-seen[0][1]<1600);
 // Giảm chuyển động hay trang bị ẩn: không vẽ gì, vẫn hẹn lại để bật lên là sống tiếp.
 seen.length=0;calm=true;life.glance();for(let i=0;i<5;i++)time.step();assert.deepEqual(seen,[]);calm=false;time.step();assert.equal(seen[0][0],'half');
 life.end();assert.deepEqual(seen.at(-1)[0],'');assert.ok(time.idle);life.glance();assert.ok(time.idle);assert.equal(seen.at(-1)[0],'');
});

test('bóng đổ: món ngoài in bóng nhẹ lên món trong, không tự in lên mình; hình nhỏ và bóng nhạt vẽ được',()=>{
 const lower=cloth({box:[200,300,200,300],colour:[200,200,200,255],far:150}),upper=cloth({box:[200,300,200,100],colour:[90,90,90,255],far:120}),figure=dressFigure([{sheet:lower,role:'bottom'},{sheet:upper,role:'top'}]),alone=dressFigure([{sheet:lower,role:'bottom'}]);
 assert.ok(at(figure,300,404)[0]<at(alone,300,404)[0]-15,'Ngay dưới gấu áo thì tối hơn');assert.deepEqual(at(figure,300,560),at(alone,300,560),'Xa gấu áo thì như cũ');assert.ok(at(figure,300,404)[0]>90,'Bóng nhẹ, không thành vệt đen');
 const small=dressFigure([{sheet:lower,role:'bottom'}],{step:4});assert.deepEqual([small.width,small.height],[150,265]);assert.equal(at(small,75,110)[3],255);
 const ghost=dressFigure([{sheet:lower,role:'bottom'}],{ghost:true});const pale=at(ghost,300,500);assert.ok(pale[3]>120&&pale[3]<190&&pale[0]>200&&pale[0]===pale[2]);
 // Ngón tay trước quai thì che quai, lòng bàn tay thì nằm sau.
 const bag=readSheet(new Uint8ClampedArray(20*40*4).fill(255).map((value,index)=>index%4===3?255:20),{box:[300,500,20,40],coloured:true}),finger=cloth({box:[300,500,10,10],colour:[230,190,170,255],far:80}),palm=cloth({box:[310,500,10,10],colour:[230,190,170,255],far:120}),held=[312,505,100],grip=dressFigure([{sheet:finger,role:'hand',grip:held},{sheet:palm,role:'hand',grip:held},{sheet:bag,role:'bag'}]);assert.ok(at(grip,304,504)[0]>150);assert.ok(at(grip,315,504)[0]<60);
});

test('giữ lời: tính hết trên máy, không lưu không gửi; chữ đủ lớn, tôn trọng giảm chuyển động, có ở cả ba bản dựng; trang chính không thêm nút',()=>{
 const view=text('components/clothing-dresser.tsx'),css=text('app/clothing-dresser.css');assert.doesNotMatch(view,/localStorage|sessionStorage|indexedDB|fetch\(|toDataURL|toBlob/);for(const file of ['lib/clothing-dresser.mjs','lib/clothing-dresser-kit.mjs','lib/clothing-face.mjs'])assert.doesNotMatch(text(file),/fetch\(|https?:|localStorage/,file);for(const word of [/document\.hidden/,/dataset\.reduceMotion==='true'/,/prefers-reduced-motion: reduce/,/\.clothing-still/,/IntersectionObserver/])assert.match(view,word,'Lúc phải đứng yên');
 assert.doesNotMatch(css,/text-transform:uppercase|repeating-linear-gradient|preserve-3d|url\(/);for(const size of css.matchAll(/font-size:(\d+(?:\.\d+)?)px/g))assert.ok(Number(size[1])>=13.5,size[0]);assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/\.clothing-still :is\(\.cl-dress/);assert.match(css,/touch-action:pan-y/);
 for(const [path,line] of [['app/layout.tsx','import "./clothing-dresser.css";'],['web-pages/app-styles.ts','import "../app/clothing-dresser.css";'],['mobile/app-styles.ts',"import '../app/clothing-dresser.css';"]])assert.ok(text(path).includes(line),path);
 for(const file of ['clothing-now','clothing-trend','clothing-find'])assert.doesNotMatch(text('components/'+file+'.tsx'),/clothing-dresser/,file);
});

test('smoke: Phối đồ mở ra người mẫu, tủ trống thì mời điểm danh, đổi món, sơ vin, sang bảng dán rồi quay lại',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('clothing-dresser-test-',runtime));
 try{
  const here=name=>new URL('./'+name,import.meta.url).pathname,outfile=dir+'/smoke.mjs';await build({entryPoints:[here('clothing-dresser-smoke.tsx')],outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',sourcemap:'inline',loader:{'.css':'empty'},alias:{'next/image':new URL('../node_modules/vinext/dist/shims/image.js',import.meta.url).pathname},logLevel:'warning',plugins:[{name:'provider-boundary',setup(b){b.onResolve({filter:/^\.\/(life-workspace|account-provider|collection-save)$/},()=>({path:here('wardrobe-care-ui-fixture.tsx')}));b.onResolve({filter:/garment-cutter$/},()=>({path:here('clothing-cutter-fixture.mjs')}));}}]});
  const {stdout}=await promisify(execFile)(process.execPath,['--enable-source-maps',outfile],{cwd:new URL('../',import.meta.url),timeout:60000,maxBuffer:2*1024*1024});assert.match(stdout,/người mẫu mặc đồ của bạn chạy đúng/);
 }finally{await rm(dir,{recursive:true,force:true});}
});
