// Cách bày quần áo của trang Mặc gì: mỗi món mẫu có ảnh thật đã tách nền, món người dùng tự thêm thì lấy đúng dáng rồi tô màu họ chọn
// (hoặc dùng ảnh họ chụp). Mọi vị trí tính theo cm trên một người đứng thẳng nên bộ nào ghép lại cũng cân. Không phải thử đồ trên cơ thể.
import {effectiveClothing,foldClothing} from './clothing-os.mjs';

// [rộng, cao của ảnh, bề ngang món đồ tính theo cm]
const CUT={
 'tee-cream':[800,730,80], 'shirt-blue':[751,787,76], 'tee-white':[575,573,75], 'jersey-blue':[800,696,86], 'shirt-white':[644,643,78],
 'dress-blue':[610,960,84], 'dress-black':[560,960,75], 'trouser-charcoal':[459,960,51], 'trouser-navy':[467,960,51.5], 'trouser-cream':[537,960,58],
 'skirt-charcoal':[800,857,66], 'cargo-stone':[536,937,59], 'denim-indigo':[800,727,90], 'vest-ivory':[450,549,52], 'overshirt-olive':[714,634,88],
 'sneaker-white':[367,450,24], 'sneaker-black':[343,418,24], 'sneaker-silver':[343,394,25], 'sneaker-grey':[308,333,26], 'loafer-black':[243,343,20.5],
 'heel-black':[321,452,22], 'crossbody-black':[355,435,32], 'tote-black':[410,576,34], 'canvas-cream':[542,583,40], 'bag-burgundy':[337,400,29],
 'bag-silver':[304,376,27], 'backpack-black':[502,512,41],
 // Bản màu khác của đúng những món trên
 'tee-black':[575,573,75], 'tee-sky':[575,573,75], 'tee-butter':[800,730,80], 'shirt-black':[644,643,78], 'shirt-pink':[644,643,78], 'dress-rose':[610,960,84],
 'trouser-khaki':[537,960,58], 'skirt-cream':[560,600,66], 'overshirt-navy':[714,634,88], 'overshirt-cream':[714,634,88], 'vest-burgundy':[450,549,52],
 'loafer-brown':[243,343,20.5], 'heel-cream':[321,452,22], 'bag-black':[337,400,29]
};
// Cùng một dáng đồ nhưng màu khác: phôi trắng của đúng dáng đó, tô bằng màu người dùng chọn ở Điểm danh.
// [tên phôi, rộng, cao, bề ngang món đồ theo cm, tên gọi khi đổi màu, các món mẫu cùng dáng]; phôi có “+” là có thêm bản mở vạt.
const FAMILIES=[
 ['top',560,558,76,'Áo thun',['tee-white','tee-black','tee-sky','tee-cream','tee-butter']],['shirt',534,560,76,'Sơ mi',['shirt-blue']],['short',644,643,78,'Sơ mi tay ngắn',['shirt-white','shirt-black','shirt-pink']],['jersey',560,487,86,'Áo đấu',['jersey-blue']],
 ['dress',458,720,84,'Váy liền',['dress-blue','dress-rose']],['dress2',385,660,75,'Váy liền sát nách',['dress-black']],
 ['trouser',306,640,51,'Quần suông',['trouser-charcoal','trouser-navy']],['bottom',403,720,58,'Quần suông',['trouser-cream','trouser-khaki']],['cargo',355,620,59,'Quần túi hộp',['cargo-stone']],['skirt',560,600,66,'Chân váy xếp ly',['skirt-charcoal','skirt-cream']],
 ['denim+',520,473,90,'Sơ mi khoác tay ngắn',['denim-indigo']],['vest+',450,549,52,'Gile len',['vest-ivory','vest-burgundy']],['overshirt+',560,497,88,'Sơ mi khoác',['overshirt-olive','overshirt-navy','overshirt-cream']],
 ['shoes',367,450,24,'Sneaker',['sneaker-white','sneaker-black']],['runner',343,394,25,'Giày chạy',['sneaker-silver','sneaker-grey']],['loafer',243,343,20.5,'Loafer',['loafer-black','loafer-brown']],['heel',321,452,22,'Giày gót thấp',['heel-black','heel-cream']],
 ['crossbody',355,435,32,'Túi đeo chéo',['crossbody-black']],['tote',342,480,34,'Tote',['tote-black']],['bag',542,583,40,'Túi canvas',['canvas-cream']],['shoulder',337,400,29,'Túi đeo vai',['bag-burgundy','bag-silver','bag-black']],['backpack',502,512,41,'Balo',['backpack-black']]
].map(([name,width,height,cm,word,ids])=>({name:name.replace('+',''),open:name.endsWith('+'),width,height,cm,word,ids}));
/** Nhóm dáng của một món mẫu, hoặc của món tự thêm đã ghi “giống” món mẫu nào. */
export const garmentFamily=piece=>FAMILIES.find(family=>family.ids.includes(piece?.like||piece?.id))||null;
// Món tự thêm từ trước chỉ có tên và màu: đọc tên để chọn đúng dáng (sơ mi, giày lười, balo…), không đoán ra thì dùng dáng chung của nhóm.
const BY_NAME=[['top',/so mi.*(tay ngan|coc tay)/,'short'],['top',/so mi|blouse/,'shirt'],['top',/jersey|ao dau|the thao/,'jersey'],['bottom',/cargo|tui hop/,'cargo'],['bottom',/quan (tay|au)|cong so/,'trouser'],['layer',/gile|gi le/,'vest'],['layer',/denim|jean/,'denim'],['shoes',/loafer|giay (luoi|tay)|oxford|derby/,'loafer'],['shoes',/got/,'heel'],['shoes',/chay|the thao/,'runner'],['bag',/ba ?lo/,'backpack'],['bag',/deo cheo/,'crossbody'],['bag',/tote/,'tote'],['bag',/deo vai|kep nach/,'shoulder']];
const namedFamily=piece=>{if(piece.kind||!piece.id.startsWith('own-'))return null;const name=foldClothing(piece.name),row=BY_NAME.find(([slot,test])=>slot===piece.slot&&test.test(name));return row?FAMILIES.find(family=>family.name===row[2]):null;};
const blankOf=(family,open)=>FOLDER+(family.name==='short'?'shirt-white':family.name==='overshirt'&&open?'shape-layer':'shape-'+family.name+(family.open&&open?'-open':''))+'.webp';
const SHAPE={top:[560,558,76], dress:[458,720,84], bottom:[403,720,58], skirt:[560,600,66], layer:[560,497,88], shoes:[367,450,24], bag:[542,583,40]};
const PHOTO={top:[1,1,60],dress:[1,1.5,66],bottom:[1,1.72,56],skirt:[1,1.1,60],layer:[1,1,46],shoes:[1,1,30],bag:[1,1,34]};
const OPEN=['denim-indigo','overshirt-olive','overshirt-navy','overshirt-cream','vest-ivory','vest-burgundy'];
/** Gile không tay: áo bên trong phải thấy cả tay lẫn cổ. */
export const isVest=piece=>/^vest-/.test(piece?.like||piece?.id||'');
const FOLDER='/clothing-assets/cut/';

/** Người mặc mẫu cho bốn bộ có ảnh, kèm chỗ chạm (tính theo phần của ảnh) cho từng món. */
export const CLOTHING_WEAR={
 clean:{src:FOLDER+'wear-clean.webp',width:399,height:1240,spots:{top:[.6,.32],bottom:[.62,.66],shoes:[.6,.955],bag:[.27,.415]}},
 denim:{src:FOLDER+'wear-denim.webp',width:430,height:1240,spots:{layer:[.8,.25],top:[.52,.37],bottom:[.64,.67],shoes:[.52,.958],bag:[.14,.455]}},
 office:{src:FOLDER+'wear-office.webp',width:359,height:1240,spots:{top:[.62,.27],bottom:[.62,.6],shoes:[.3,.965],bag:[.17,.395]}},
 soft:{src:FOLDER+'wear-soft.webp',width:408,height:1240,spots:{top:[.52,.5],shoes:[.5,.958],bag:[.86,.42]}}
};

const LOOK_TONES={clean:'sky',denim:'sun',sporty:'lime',utility:'mint','nam-office':'peach','nam-preppy':'sky','nam-date':'rose','nam-basic':'lilac','nam-evening':'pink','nam-party':'lime',
 office:'pink',soft:'rose',preppy:'peach',evening:'lilac','nu-denim':'sun','nu-sporty':'mint','nu-pink':'lime','nu-clean':'sky','nu-rose':'mint','nu-utility':'peach'};
/** Mỗi bộ mẫu một màu nền cố định, để mở lại lần sau vẫn nhận ra. */
export const clothingLookTone=id=>LOOK_TONES[id]||'sky';

const shapeOf=piece=>piece.kind==='dress'?'dress':piece.kind==='skirt'||/^skirt/.test(piece.like||piece.id)?'skirt':piece.slot;

/**
 * @param {import('../content/clothing-catalog').ClothingPiece} piece
 * @returns {{kind:'cut'|'shape'|'photo',src:string,ratio:number,cm:number,tint?:string}|null}
 */
export function garmentCut(piece,open=false){
 if(!piece||piece.kind==='none')return null;
 const shape=shapeOf(piece);
 if(piece.image){const [w,h,cm]=PHOTO[shape];return {kind:'photo',src:piece.image,ratio:h/w,cm};}
 const known=CUT[piece.id];
 if(known){const id=open&&OPEN.includes(piece.id)?piece.id+'-open':piece.id;return {kind:'cut',src:FOLDER+id+'.webp',ratio:known[1]/known[0],cm:known[2]};}
 const family=piece.like?garmentFamily(piece):namedFamily(piece);if(family)return {kind:'shape',src:blankOf(family,open),ratio:family.height/family.width,cm:family.cm,tint:piece.hex};
 const [w,h,cm]=SHAPE[shape];return {kind:'shape',src:FOLDER+'shape-'+shape+'.webp',ratio:h/w,cm,tint:piece.hex};
}

/**
 * Xếp một bộ như đang mặc: áo trên, phần dưới chui dưới gấu áo, giày dưới ống quần, túi ở bên hông.
 * @param {import('../content/clothing-catalog').ClothingPiece[]} pieces
 */
export function fitLayout(pieces,{bag=true}={}){
 const at=slot=>pieces.find(piece=>piece.slot===slot&&piece.kind!=='none'),top=at('top'),dress=top?.kind==='dress',bottom=dress?undefined:at('bottom'),layer=at('layer'),shoes=at('shoes'),carry=bag?at('bag'):undefined;
 const X=46,items=[],put=(piece,cx,y,z,extra={})=>{const cut=garmentCut(piece,extra.open);if(!cut)return 0;const w=cut.cm*(extra.scale||1),h=w*cut.ratio;items.push({piece,cut,x:cx-w/2,y,w,h,z,clip:!!extra.clip});return y+h;};
 const vest=isVest(layer),photoLayer=!!layer?.image;
 let end=0;
 if(top)end=layer&&!vest&&!photoLayer&&!dress&&!top.image?put(top,X,3.5,3,{clip:true,scale:.92}):put(top,X,0,3);
 if(bottom){const skirt=shapeOf(bottom)==='skirt';end=put(bottom,X,top?(skirt?60:63):0,2)+(skirt?8:-7);}else if(top)end+=5;
 if(layer)put(layer,photoLayer?X-22:X,vest?5.5:photoLayer?26:0,4,{open:!!top&&!photoLayer});
 let bottomEdge=end;
 if(shoes)bottomEdge=put(shoes,X,end,1);
 if(carry)put(carry,X+49,dress?42:66,5);
 const width=carry?120:92,height=Math.max(bottomEdge,...items.map(item=>item.y+item.h),40)+1;
 return {width,height,items};
}

/** Đổi đúng một phần; váy liền thay cho cả áo và phần dưới. */
export function swapClothingPiece(selection,slot,id,catalog){
 const next={...selection,[slot]:id};
 if(slot==='top'){
  if(catalog.find(piece=>piece.id===id)?.kind==='dress')next.bottom='bottom-none';
  else if(next.bottom==='bottom-none')next.bottom='trouser-charcoal';
 }
 return next;
}

const lum=hex=>{const c=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2];};
const onLight=hex=>(lum(hex)+.05)/(lum('#1b1812')+.05),onDark=hex=>1.05/(lum(hex)+.05),readable=hex=>Math.max(onLight(hex),onDark(hex));
/** Chữ đậm hay chữ trắng trên một nền màu bất kỳ, chọn bên đọc rõ hơn. */
export const inkOn=hex=>onDark(hex)>onLight(hex)?'#ffffff':'#1b1812';
const mix=(hex,other,part)=>'#'+[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*(1-part)+parseInt(other.slice(i,i+2),16)*part).toString(16).padStart(2,'0')).join('');

// Dải màu của từng bảng, chọn tay để mỗi dải một sắc khác nhau và món nằm trên dải mang đúng sắc đó: [tên màu, mã màu, món mẫu, món mẫu bên đồ nữ nếu khác]
const BANDS={
 ink:[['Trắng','#fbfbfa','tee-white'],['Bạc','#c3cad2','sneaker-silver','bag-silver'],['Xám','#8c929b','sneaker-grey'],['Xám đậm','#52545a','trouser-charcoal'],['Đen','#23262d','shirt-black','crossbody-black']],
 blues:[['Xanh nhạt','#d5e4fa','tee-sky','dress-blue'],['Xanh trời','#a6c6f4','shirt-blue'],['Cobalt','#2f62da','jersey-blue'],['Denim','#2e4b70','denim-indigo'],['Navy','#23305a','trouser-navy']],
 sport:[['Trắng','#fbfbfa','tee-white'],['Bạc','#c3cad2','sneaker-silver'],['Cobalt','#2f62da','jersey-blue'],['Đen','#23262d','crossbody-black']],
 burgundy:[['Trắng ngà','#f1ebdd','vest-ivory'],['Màu đá','#c1beb2','cargo-stone'],['Xám đậm','#52545a','trouser-charcoal','skirt-charcoal'],['Đỏ rượu','#6b2536','vest-burgundy','bag-burgundy']],
 olive:[['Trắng','#fbfbfa','tee-white'],['Màu đá','#c1beb2','cargo-stone'],['Olive','#65704f','overshirt-olive'],['Đen','#23262d','backpack-black']],
 softblue:[['Trắng','#fbfbfa','sneaker-white'],['Trắng ngà','#f1ebdd','canvas-cream'],['Xanh nhạt','#d5e4fa','tee-sky','dress-blue'],['Xanh trời','#a6c6f4','shirt-blue']],
 'cobalt-cream':[['Trắng ngà','#f1ebdd','trouser-cream'],['Bạc','#c3cad2','sneaker-silver'],['Cobalt','#2f62da','jersey-blue'],['Xám đậm','#52545a','trouser-charcoal']],
 'denim-burgundy':[['Trắng','#fbfbfa','tee-white'],['Trắng ngà','#ece2cc','trouser-cream'],['Denim','#2e4b70','denim-indigo'],['Đỏ rượu','#6b2536','vest-burgundy','bag-burgundy']],
 'olive-navy':[['Trắng ngà','#f1ebdd','tee-cream'],['Màu đá','#c1beb2','cargo-stone'],['Olive','#65704f','overshirt-olive'],['Navy','#23305a','trouser-navy']],
 'blue-silver':[['Xanh nhạt','#d5e4fa','tee-sky','dress-blue'],['Bạc','#c3cad2','sneaker-silver','bag-silver'],['Xanh trời','#a6c6f4','shirt-blue'],['Đen','#23262d','loafer-black','heel-black']],
 earth:[['Trắng ngà','#f1ebdd','tee-cream'],['Be','#cdb68f','trouser-khaki'],['Nâu','#7a5334','loafer-brown'],['Navy','#23305a','overshirt-navy']],
 blossom:[['Trắng ngà','#f1ebdd','skirt-cream'],['Vàng bơ','#f3dd92','tee-butter'],['Hồng nhạt','#fbd3dc','shirt-pink'],['Hồng phấn','#eaa4b1','dress-rose'],['Đỏ rượu','#6b2536','bag-burgundy']]
};
const lab=hex=>{const [r,g,b]=[1,3,5].map(i=>{const v=parseInt(hex.slice(i,i+2),16)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}),l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s];};
/** Độ lệch giữa hai màu theo mắt nhìn (OKLab ×100); dưới khoảng 6,5 là cùng một sắc. */
export const toneGap=(a,b)=>{const x=lab(a),y=lab(b);return Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2])*100;};

/** Dải màu của một bảng, xếp từ sáng đến tối. Món người dùng tự thêm và đang sẵn sàng, nếu cùng sắc, được đứng thay món mẫu.
 * @param {{id:string;colors:string[][]}} palette
 * @param {import('../content/clothing-catalog').ClothingPiece[]} catalog
 * @param {Record<string,string>} wardrobe
 * @param {'nam'|'nu'|null} who */
export function clothingToneBands(palette,catalog,wardrobe={},who=null){
 const base=BANDS[palette.id]?.map(([label,hex,id,nu])=>[label,hex,nu&&who!=='nam'?nu:id])||palette.colors.map(([label,hex])=>[label,hex,catalog.find(piece=>piece.kind!=='none'&&(piece.hex.toLowerCase()===hex.toLowerCase()||piece.color===label))?.id||'']),mine=catalog.filter(piece=>piece.id.startsWith('own-')&&wardrobe[piece.id]==='ready').map(piece=>{const gaps=base.map(([,hex])=>toneGap(piece.hex,hex)),gap=Math.min(...gaps);return {piece,gap,at:gaps.indexOf(gap)};}).filter(item=>item.gap<6.5).sort((a,b)=>a.gap-b.gap);
 return base.map(([label,hex,id],index)=>{
  const piece=mine.find(item=>item.at===index)?.piece||catalog.find(item=>item.id===id)||null;
  // Giao diện tối dùng sắc trầm hơn một nấc; sắc xám giữa chừng thì hạ ít lại để chữ vẫn đọc rõ.
  const night=[.16,.1,.05,0].map(part=>mix(hex,'#15131a',part)).find(tone=>readable(tone)>=4.5)||hex;
  return {label,hex,ink:inkOn(hex),night,nightInk:inkOn(night),piece};
 }).sort((a,b)=>lum(b.hex)-lum(a.hex));
}

/** Những món hay đi cùng một món: lấy từ bộ mẫu và bộ đã lưu có món đó, mỗi nhóm một món. */
export function goesWithClothing(piece,looks,boards,catalog,wardrobe={}){
 const uses=item=>effectiveClothing(item.selection,catalog),near=[...boards,...looks].filter(item=>uses(item).some(part=>part.id===piece.id)),pool=near.flatMap(uses);
 const basics=['tee-white','trouser-charcoal','trouser-cream','sneaker-white','canvas-cream','crossbody-black'].flatMap(id=>catalog.find(item=>item.id===id)||[]);
 const blocked=slot=>slot===piece.slot||piece.kind==='dress'&&slot==='bottom'||piece.slot==='bottom'&&false,seen=new Set(),out=[];
 for(const item of [...pool,...basics].filter(item=>item.id!==piece.id&&!(piece.slot==='bottom'&&item.kind==='dress')).sort((a,b)=>(wardrobe[b.id]==='ready'?1:0)-(wardrobe[a.id]==='ready'?1:0))){
  if(blocked(item.slot)||seen.has(item.slot))continue;
  seen.add(item.slot);out.push(item);if(out.length===4)break;
 }
 return out;
}

const two=n=>String(n).padStart(2,'0');
export const clothingDayKey=(date=new Date())=>date.getFullYear()+'-'+two(date.getMonth()+1)+'-'+two(date.getDate());
const WEEKDAY=['CN','Thứ 2','Thứ 3','Thứ 4','Thứ 5','Thứ 6','Thứ 7'];
/** Bảy ngày kể từ hôm nay, mỗi ngày kèm những bộ đã chọn ngày đó. */
export function clothingWeek(today,boards,count=7){
 const [y,m,d]=today.split('-').map(Number);
 return Array.from({length:count},(_,index)=>{const date=new Date(y,m-1,d+index),key=clothingDayKey(date),day=date.getDate();return {key,index,weekday:WEEKDAY[date.getDay()],day:day===1?day+'/'+(date.getMonth()+1):String(day),full:day+' tháng '+(date.getMonth()+1),boards:boards.filter(board=>board.day===key)};});
}
/** Chọn một bộ cho hôm nay: dùng lại bộ đã lưu trùng món, chỉ thêm bản mới khi chưa có. */
export function wearClothingToday(boards,selection,{today,name,occasion,note='',id,limit}){
 const same=boards.find(board=>['top','bottom','layer','shoes','bag'].every(slot=>board.selection[slot]===selection[slot]));
 if(same)return {ok:true,already:same.day===today,boards:[{...same,day:today},...boards.filter(board=>board.id!==same.id)]};
 if(boards.length>=limit)return {ok:false,reason:'full',boards};
 return {ok:true,already:false,boards:[{id,name,note,occasion,selection:{...selection},day:today},...boards]};
}

/**
 * Mặc mỗi ngày thì mỗi ngày thêm một bộ. Những bộ trang tự ghi chỉ giữ hai tuần gần nhất và luôn chừa một chỗ trống,
 * để album không đầy; bộ người dùng tự lưu, đặt ghi chú hay dán bảng thì không bao giờ bị dọn.
 */
export function tidyClothingBoards(boards,today,{keep=14,limit=Infinity}={}){
 const at=board=>board.day||board.wornOn||'',past=boards.filter(board=>board.auto&&!board.note&&!board.layout&&at(board)<today).sort((a,b)=>at(b).localeCompare(at(a))),drop=new Set(past.slice(keep).map(board=>board.id));
 let over=boards.length-drop.size-limit+1;
 for(const board of past.slice(0,keep).reverse()){if(over<=0)break;drop.add(board.id);over--;}
 return drop.size?boards.filter(board=>!drop.has(board.id)):boards;
}

export const CLOTHING_TONES=['grass','sun','pink','sky','white'];
// Chỗ đứng ban đầu của từng món trên bảng dán: tâm ngang, tâm dọc (phần nghìn), cỡ (phần trăm), góc xoay (độ)
const PLACES={bottom:[708,520,100,6],shoes:[205,775,100,-13],top:[322,392,100,-7],layer:[352,404,100,-7],bag:[455,800,100,9],sticker:[800,176,100,8]};
const DRESSED={top:[372,452,100,-4],shoes:[770,762,100,12],bag:[752,470,100,9],layer:[700,250,86,8],sticker:[800,150,100,8]};
const LAYERED={top:[296,258,80,-9],layer:[356,500,88,5],bottom:[728,506,98,6],shoes:[182,862,94,-12],bag:[470,846,94,8]};
export function clothingPlace(slot,dress=false,layered=false){
 return [...((dress?DRESSED[slot]:layered?LAYERED[slot]:null)||PLACES[slot])];
}
const place=value=>Array.isArray(value)&&value.length===4&&value.every(Number.isInteger)&&value[0]>=0&&value[0]<=1000&&value[1]>=0&&value[1]<=1000&&value[2]>=40&&value[2]<=220&&value[3]>=-180&&value[3]<=180;
/** Vị trí dán đi kèm một bộ đã lưu; thiếu món nào thì món đó về chỗ ban đầu. */
export function validClothingLayout(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(key=>!['tone','items','sticker'].includes(key)))return false;
 if(!CLOTHING_TONES.includes(value.tone)||!value.items||typeof value.items!=='object'||Array.isArray(value.items))return false;
 if(value.sticker!==undefined&&!(typeof value.sticker==='string'&&/^[a-z-]{2,20}$/.test(value.sticker)))return false;
 return Object.entries(value.items).every(([slot,item])=>['top','bottom','layer','shoes','bag','sticker'].includes(slot)&&place(item));
}
export const clampPlace=([x,y,s,r])=>[Math.max(40,Math.min(960,Math.round(x))),Math.max(40,Math.min(960,Math.round(y))),Math.max(40,Math.min(220,Math.round(s))),((Math.round(r)+180)%360+360)%360-180];

/** Gu đang nghiêng về đâu, đọc từ những bộ đã ghim; chưa ghim thì im lặng. */
export function pinnedClothingStyles(looks,pins){
 const count={};for(const look of looks)if(pins.includes(look.id))count[look.style]=(count[look.style]||0)+1;
 return Object.entries(count).sort((a,b)=>b[1]-a[1]).map(([style])=>style);
}
