// Ghép lại một bộ từ tấm ảnh người dùng thích: đoán chỗ từng món trên người, đọc màu ở đó, rồi tìm món giống nhất trong tủ.
// Phần này chỉ tính trên con số (điểm ảnh đã tách nền, danh sách món) nên chạy được ở đâu cũng vậy; ảnh không rời khỏi máy.
import {garmentKind,isAoDai} from './clothing-kinds.mjs';
import {ROLL_COLOURS} from './clothing-roll.mjs';
import {lab,nameColour} from './clothing-snap.mjs';
import {kin,wornGap} from './clothing-hue.mjs';
import {wornSide} from './clothing-fit.mjs';

/** @typedef {import('../content/clothing-catalog').ClothingPiece} Piece */
/** @typedef {{kindId:string,colour:{name:string,hex:string},x:number,y:number}} Pin Vị trí tính theo phần của ảnh, từ 0 tới 1. */

const [CREAM,BLACK,NAVY]=['Kem','Đen','Navy'].map(name=>ROLL_COLOURS.find(item=>item.name===name));
const median=values=>{const row=[...values].sort((a,b)=>a-b);return row[row.length>>1]??0;};
const near=(a,b)=>Math.hypot((a[0]-b[0])*.45,a[1]-b[1],a[2]-b[2]),/** Cùng một tấm vải thì sắc gần như giữ nguyên, chỉ sáng tối thay đổi theo nếp. */like=(a,b)=>Math.hypot((a[0]-b[0])*.3,a[1]-b[1],a[2]-b[2]),hueGap=(a,b)=>Math.hypot(a[1]-b[1],a[2]-b[2]);
const bluish=([,a,b],least)=>{const turn=Math.atan2(b,a)*180/Math.PI;return Math.hypot(a,b)>least&&turn>-140&&turn<-70;};
/** Ảnh chụp cả người thường tối hơn ảnh chụp riêng một món, nên nâng sáng một chút trước khi gọi tên màu; xanh rất đậm thì gọi là navy, không phải đen. */
const wornColour=tone=>tone[0]<32&&bluish(tone,3.4)?NAVY:nameColour([tone[0]+(tone[0]>62?0:tone[0]>34?5.5:Math.max(0,(tone[0]-24)*.55)),tone[1],tone[2]]);
/** Da người ở nhiều ánh sáng: sắc cam ấm, không quá nhạt cũng không quá rực. */
const skinLike=([light,a,b])=>{const chroma=Math.hypot(a,b),hue=Math.atan2(b,a)*180/Math.PI;return light>36&&light<95&&chroma>2.6&&chroma<15&&hue>22&&hue<74;};

/** Một lưới nhỏ của ảnh đã tách nền: độ đặc và màu OKLab ở từng ô. @param {Uint8ClampedArray|Uint8Array} pixels RGBA */
function gridOf(pixels,width,height){
 const solid=new Uint8Array(width*height),tones=new Array(width*height);let x0=width,x1=-1,y0=height,y1=-1;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const i=y*width+x;if(pixels[i*4+3]<160)continue;solid[i]=1;tones[i]=lab(pixels[i*4],pixels[i*4+1],pixels[i*4+2]);if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
 return {solid,tones,width,height,x0,x1:x1+1,y0,y1:y1+1};
}

/** Màu vải của một mảng ô: chỗ tối là nếp gấp nên chỉ đọc nửa sáng, giống cách đọc màu một món chụp riêng. */
function clothTone(dots){
 const row=[...dots].sort((a,b)=>a.tone[0]-b.tone[0]),lit=row.slice(Math.floor(row.length*.42));
 return [row[Math.min(row.length-1,Math.floor(row.length*.7))].tone[0],median(lit.map(dot=>dot.tone[1])),median(lit.map(dot=>dot.tone[2]))];
}
/** Những ô có vải trong một khung. @param {ReturnType<typeof gridOf>} grid @param {number[]} box x0, y0, x1, y1 @param {(tone:number[],y:number,x:number)=>boolean} skip */
function dotsIn(grid,[x0,y0,x1,y1],skip){
 const dots=[];for(let y=Math.max(grid.y0,Math.round(y0));y<Math.min(grid.y1,Math.round(y1));y++)for(let x=Math.max(grid.x0,Math.round(x0));x<Math.min(grid.x1,Math.round(x1));x++){const i=y*grid.width+x;if(grid.solid[i]&&!skip(grid.tones[i],y,x))dots.push({x,y,tone:grid.tones[i]});}
 return dots;
}
/** Tách các ô thành vài mảng màu, mảng lớn đứng trước. Hoạ tiết nhỏ và dây túi rơi vào mảng rất nhỏ nên tự bị bỏ. */
function groupsOf(dots,least=.05,reach=4.6){
 const groups=[];let left=dots;const all=dots.length;
 while(left.length>Math.max(6,all*least)&&groups.length<5){
  let best=[];const seeds=Array.from({length:9},(_,index)=>left[Math.floor((index+.5)/9*left.length)].tone);
  for(let seed of seeds){let group=[];for(let turn=0;turn<3;turn++){group=left.filter(dot=>like(dot.tone,seed)<reach);if(!group.length)break;seed=[0,1,2].map(axis=>group.reduce((sum,dot)=>sum+dot.tone[axis],0)/group.length);}if(group.length>best.length)best=group;}
  if(best.length<all*least)break;const gone=new Set(best);left=left.filter(dot=>!gone.has(dot));groups.push({dots:best,share:best.length/all,tone:clothTone(best)});
 }
 // Cùng một tấm vải ở chỗ sáng và chỗ tối thì gộp lại.
 for(let merged=true;merged;){merged=false;search:for(const a of groups)for(const b of groups)if(a!==b&&hueGap(a.tone,b.tone)<2.1&&Math.abs(a.tone[0]-b.tone[0])<20){a.dots=a.dots.concat(b.dots);a.share+=b.share;a.tone=clothTone(a.dots);groups.splice(groups.indexOf(b),1);merged=true;break search;}}
 return groups.sort((a,b)=>b.dots.length-a.dots.length);
}
/** Mảng chạy chéo: phần trên và phần dưới lệch hẳn sang hai bên. */
const leans=(dots,most)=>{const middle=median(dots.map(dot=>dot.y)),side=test=>median(dots.filter(test).map(dot=>dot.x));return Math.abs(side(dot=>dot.y<=middle)-side(dot=>dot.y>middle))>most;};
/** Ô nằm giữa nhất của một mảng, để dấu luôn đặt đúng trên vải. */
const heart=dots=>{const mx=median(dots.map(dot=>dot.x)),my=median(dots.map(dot=>dot.y));return dots.reduce((least,dot)=>Math.hypot(dot.x-mx,dot.y-my)<Math.hypot(least.x-mx,least.y-my)?dot:least,dots[0]);};

/** Khuôn mặt: mảng da đầu tiên nhìn từ trên xuống. Không thấy (quay lưng, che mặt) thì trả về null. */
function findFace(grid,part=.45){
 const limit=grid.y0+(grid.y1-grid.y0)*part,seen=new Uint8Array(grid.solid.length),parts=[];
 for(let y=grid.y0;y<limit;y++)for(let x=grid.x0;x<grid.x1;x++){
  const start=y*grid.width+x;if(!grid.solid[start]||seen[start]||!skinLike(grid.tones[start]))continue;
  const line=[start];seen[start]=1;let l=x,r=x,t=y,b=y;
  for(let at=0;at<line.length;at++){const i=line[at],u=i%grid.width,v=(i-u)/grid.width;l=Math.min(l,u);r=Math.max(r,u);t=Math.min(t,v);b=Math.max(b,v);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const p=u+dx,q=v+dy,j=q*grid.width+p;if(p<0||q<0||p>=grid.width||q>=limit||seen[j]||!grid.solid[j]||!skinLike(grid.tones[j]))continue;seen[j]=1;line.push(j);}}
  parts.push({cells:line,size:line.length,x:(l+r)/2,y:(t+b)/2,w:r-l+1,h:b-t+1,top:t,tone:[0,1,2].map(axis=>median(line.map(i=>grid.tones[i][axis])))});
 }
 const most=Math.max(0,...parts.map(part=>part.size)),middle=(grid.x0+grid.x1)/2,wide=grid.x1-grid.x0;
 return parts.filter(part=>part.size>=most*.3&&part.size>12&&Math.abs(part.x-middle)<wide*.42).sort((a,b)=>a.top-b.top)[0]||null;
}

/**
 * Mặt nằm ở đâu trong ảnh chân dung đã tách nền, mọi số là phần của ảnh: trục giữa, chân tóc, cằm, bề ngang mặt; `light` là mặt sáng tới mức nào (0 tới 100).
 * Đi từ trán xuống: mặt rộng dần tới gò má, thu lại ở hàm rồi thành cổ. Chỗ hết thu lại, hoặc hụt hẳn vì chạm cổ áo, là cằm.
 * @param {Uint8ClampedArray|Uint8Array} pixels RGBA @returns {{x:number,top:number,chin:number,w:number,light:number}|null}
 */
export function faceSpot(pixels,width,height){
 const grid=gridOf(pixels,width,height);if(grid.y1-grid.y0<24)return null;const face=findFace(grid,.95);if(!face)return null;
 const rows=Array.from({length:face.h},()=>({l:Infinity,r:-1}));for(const cell of face.cells){const row=rows[(cell-cell%width)/width-face.top],x=cell%width;row.l=Math.min(row.l,x);row.r=Math.max(row.r,x);}
 const wide=rows.map(({l,r})=>r<0?0:r-l+1),soft=wide.map((_,at)=>median(wide.slice(Math.max(0,at-2),at+3)));
 // Gò má: chỗ rộng nhất trước khi thu lại. Vai trần bên dưới rộng hơn mặt nên không tìm tới đó.
 let cheek=0;for(let at=1;at<soft.length;at++){if(soft[at]>soft[cheek])cheek=at;else if(soft[at]<soft[cheek]*.72&&at>soft[cheek]*.5)break;}
 const w=soft[cheek],reach=Math.max(2,Math.round(w*.16));if(w<8)return null;let chin=Math.min(face.h,Math.round(w*1.34));
 for(let at=cheek+Math.round(w*.2);at<Math.min(soft.length,cheek+Math.round(w*1.25));at++)if(soft[at]<w*.5||soft[at]<w*.8&&(soft[at+reach]??0)>=soft[at]*.98){chin=at;break;}
 const middle=rows.slice(Math.round(chin*.15),chin).filter(row=>row.r>=0).map(row=>(row.l+row.r)/2);
 return {x:(median(middle)+.5)/width,top:face.top/height,chin:Math.min(1,(face.top+chin+w*.04)/height),w:w/width,light:face.tone[0]};
}

/**
 * Bộ tách nền có giữ được tóc không: tóc sẫm trên nền sẫm hay bị cắt mất. Nhìn vào khoảng ngay trên trán, chỗ nào cũng phải là tóc.
 * @param {Uint8ClampedArray|Uint8Array} pixels @param {{x:number,top:number,w:number}} spot @returns {number} phần còn giữ được, 0 tới 1
 */
export function headKept(pixels,width,height,{x,top,w}){
 const wide=w*width;let all=0,kept=0;for(let v=Math.round(top*height-wide*.2);v<top*height-wide*.02;v++)for(let u=Math.round(x*width-wide*.3);u<x*width+wide*.3;u++){if(u<0||v<0||u>=width)continue;all++;if(pixels[(v*width+u)*4+3]>127)kept++;}
 return all?kept/all:1;
}

/**
 * Từ một người đã tách khỏi nền: đoán áo, lớp khoác, phần dưới và giày nằm ở đâu, màu gì. Đoán để người dùng khỏi phải chạm từng chỗ;
 * dấu nào lệch thì họ kéo lại. `person` là có thấy người trong ảnh không (ảnh chụp riêng một món thì không).
 * @param {Uint8ClampedArray|Uint8Array} pixels RGBA đã tách nền, cạnh dài chừng 240 điểm @param {number} width @param {number} height @param {{who:'nam'|'nu'}} hint
 * @returns {{pins:Pin[],person:boolean}}
 */
export function readOutfit(pixels,width,height,{who}){
 const grid=gridOf(pixels,width,height),tall=grid.y1-grid.y0,wide=grid.x1-grid.x0;if(tall<24||wide<8)return {pins:[],person:false};
 const spotted=findFace(grid),slim=tall/wide,byBody=tall/7.4,face=spotted&&spotted.w<wide*.8&&spotted.h<spotted.w*2.1&&(slim<=1.75||spotted.w*1.4<byBody*1.75)?spotted:null,byFace=face?Math.max(face.w*1.4,Math.min(face.h*1.05,face.w*1.8)):0;
 // Đứng trọn người cao chừng bảy cái đầu rưỡi; ảnh cắt ngang (mặt to so với cả dáng, chân chạm mép dưới) thì suy ra từ khuôn mặt.
 const cutOff=grid.y1>=height-Math.max(2,height*.012),full=slim>1.75&&(face?face.w*1.4/byBody<(cutOff?1.12:1.3):slim>2.1&&!cutOff),head=full?byFace?byBody*.7+Math.min(byFace,byBody*1.3)*.3:byBody:byFace||tall/(slim>1.6?4.6:3),chin=full?grid.y0+head*1.06:face?Math.max(face.top+head*.7,grid.y0+head*.9):grid.y0+head;
 // Màu da đọc ngay trên mặt, nhờ vậy áo khoác màu be không bị tưởng là da.
 const cheek=dotsIn(grid,face?[face.x-face.w*.4,face.top,face.x+face.w*.4,face.top+face.h*.75]:[grid.x0,grid.y0+head*.35,grid.x1,grid.y0+head*.92],()=>false).filter(dot=>skinLike(dot.tone)),seen=cheek.length>5?[0,1,2].map(axis=>median(cheek.map(dot=>dot.tone[axis]))):null,skin=tone=>skinLike(tone)&&(seen?hueGap(tone,seen)<3.6&&Math.abs(tone[0]-seen[0])<24:Math.hypot(tone[1],tone[2])>5);
 // Màu tóc đọc ở đỉnh đầu, để tóc dài xoã xuống vai không bị tưởng là áo khoác.
 const crown=dotsIn(grid,[grid.x0,grid.y0,grid.x1,grid.y0+head*.28],skin),hair=who==='nu'&&crown.length>5?clothTone(crown):null,at=n=>chin+head*n;
 const middles=[];for(let y=Math.round(at(.6));y<at(1.9);y++){let l=-1,r=-1;if(y<grid.y0||y>=grid.y1)continue;for(let x=grid.x0;x<grid.x1;x++)if(grid.solid[y*grid.width+x]){if(l<0)l=x;r=x;}if(l>=0)middles.push((l+r)/2);}
 const axis=face?face.x*(full?.45:.6)+(median(middles)||face.x)*(full?.55:.4):median(middles)||(grid.x0+grid.x1)/2,skip=(tone,y,x)=>skin(tone)||!!hair&&y<at(1.3)&&Math.abs(x-axis)<head*.85&&hueGap(tone,hair)<1.9&&Math.abs(tone[0]-hair[0])<14;
 const pins=[],place=(kindId,group,dots=group.dots,colour=wornColour(group.tone))=>{const spot=heart(dots);pins.push({kindId,colour,x:(spot.x+.5)/width,y:(spot.y+.5)/height});},named=group=>wornColour(group.tone).name;
 // Thân trên: mảng nằm giữa ngực là áo; mảng khác màu phủ cả hai vai là lớp khoác.
 const trunk=groupsOf(dotsIn(grid,[axis-head*1.3,at(.3),axis+head*1.3,at(2.1)],skip)),count=(group,test)=>group.dots.filter(test).length,inside=group=>count(group,dot=>Math.abs(dot.x-axis)<head*.3&&dot.y<at(1.75)),shoulder=(group,way)=>count(group,dot=>(dot.x-axis)*way>head*.42&&dot.y<at(1.15)),shoulders=group=>Math.min(shoulder(group,-1),shoulder(group,1));
 if(!trunk.length)return {pins:[],person:!!face};
 const strip=trunk.reduce((sum,group)=>sum+inside(group),0),top=[...trunk].sort((a,b)=>inside(b)-inside(a))[0],over=[...trunk].sort((a,b)=>shoulders(b)-shoulders(a))[0],cover=shoulders(over)>head*head*.05?over:null,coat=cover&&cover!==top&&near(cover.tone,top.tone)>8&&shoulders(top)<shoulders(cover)?cover:null;
 // Khoác khép vạt thì mảng giữa ngực cũng là khoác: áo bên trong chỉ ló ra một khoảng nhỏ.
 // Quai túi và tóc cũng nằm trên ngực, nên chỉ nhận khi mảng đó gọn ở giữa, bắt đầu ngay dưới cổ và đi thẳng xuống (quai túi thì chạy chéo).
 const slot=group=>count(group,dot=>Math.abs(dot.x-axis)<head*.42)/group.dots.length,neck=group=>Math.min(...group.dots.map(dot=>dot.y)),peek=!coat&&cover===top&&top.share>.42?trunk.find(group=>group!==top&&inside(group)>strip*.12&&near(group.tone,top.tone)>14&&slot(group)>.74&&neck(group)<at(.62)&&count(group,dot=>dot.y<at(1.05))>group.dots.length*.34&&!leans(group.dots,head*.18)):null,layer=coat||(peek?top:null),shirt=peek||top;
 // Còn thấy da ở quãng cẳng tay là tay ngắn.
 let bare=0,cloth=0;for(let y=Math.round(at(1.7));y<at(2.6);y++){if(y<grid.y0||y>=grid.y1)continue;const row=[];for(let x=grid.x0;x<grid.x1;x++)if(grid.solid[y*grid.width+x])row.push(x);for(const x of [...row.slice(1,4),...row.slice(-4,-1)])if(skin(grid.tones[y*grid.width+x]))bare++;else cloth++;}
 const short=bare>cloth*.42;
 // Thân dưới, và phần da từ gối trở xuống.
 const legs=dotsIn(grid,[grid.x0,at(4.5),grid.x1,at(5.6)],()=>false),bareLeg=legs.length>head*head*.12&&legs.filter(dot=>skin(dot.tone)).length>legs.length*.34,lower=groupsOf(dotsIn(grid,[axis-head*.85,at(2.75),axis+head*.85,at(bareLeg?3.7:5)],skin),.12).filter(group=>count(group,dot=>Math.abs(dot.x-axis)<head*.6)>group.dots.length*.3),low=lower[0]||null;
 const span=(y,tone)=>{const row=Math.round(y);let n=0;if(row<grid.y0||row>=grid.y1)return 0;for(let x=grid.x0;x<grid.x1;x++){const i=row*grid.width+x;if(grid.solid[i]&&near(grid.tones[i],tone)<9)n++;}return n;},flare=low?span(at(3.5),low.tone)/Math.max(1,span(at(2.25),low.tone)):0;
 if(low&&!layer&&who==='nu'&&bareLeg&&near(low.tone,shirt.tone)<7.5&&flare>.95)place('dress',shirt);
 else{
  // Lớp khoác nằm hai bên thân: đặt dấu ở bên nhiều vải hơn, cho khỏi trùng dấu của áo bên trong.
  if(layer){const wing=[-1,1].map(way=>layer.dots.filter(dot=>(dot.x-axis)*way>head*.34)).sort((a,b)=>b.length-a.length)[0];place(named(layer)==='Xanh jean'||named(layer)==='Navy'&&short?'denim':'overshirt',layer,wing.length>5?wing:layer.dots);}
  place(short||layer?'tee':['Xanh nhạt','Trắng','Hồng','Xanh dương'].includes(named(shirt))?'shirt':'long-tee',shirt);
  if(low&&at(2.9)<grid.y1){/* Quần trắng ngả ấm ngoài nắng gần như luôn là quần kem. */const seen=wornColour(low.tone),colour=seen.name==='Trắng'&&low.tone[2]>.9?CREAM:seen;place(bareLeg?who==='nu'&&flare>1.1?'skirt':'short':bluish(low.tone,5.6)||['Xanh jean','Xanh nhạt','Xanh dương'].includes(colour.name)?'jeans':['Be','Kem','Nâu','Xanh rêu'].includes(colour.name)?'chino':'trouser',low,low.dots,colour);}
 }
 if(full){/* Gấu quần dài hay phủ xuống giày: ưu tiên mảng khác màu quần, rồi tới mảng nằm thấp nhất. */const feet=groupsOf(dotsIn(grid,[grid.x0,grid.y1-tall*.072,grid.x1,grid.y1-tall*.008],skin),.1,3.2),fall=group=>median(group.dots.map(dot=>dot.y)),trousers=group=>!!low&&!bareLeg&&near(group.tone,low.tone)<6&&hueGap(group.tone,low.tone)<3,foot=(feet.some(group=>!trousers(group)&&group.share>.13)?feet.filter(group=>!trousers(group)&&group.share>.13):feet).filter((group,index)=>!index||group.share>.24).sort((a,b)=>fall(b)-fall(a))[0],neat=pins.some(pin=>pin.kindId==='shirt')&&pins.some(pin=>pin.kindId==='trouser');if(foot){/* Giày đen ngoài nắng hay lên màu xám đậm; giày xám đậm thật thì hiếm. */const seen=wornColour(foot.tone),colour=seen.name==='Xám đậm'?BLACK:seen;place(colour.name==='Nâu'||neat&&colour.name==='Đen'?'loafer':'sneaker',foot,foot.dots,colour);}}
 return {pins,person:!!face||full};
}

/**
 * Màu của món ở đúng chỗ người dùng chạm: loang từ điểm đó ra những ô gần giống, nên chạm vào nếp gấp vẫn ra màu vải.
 * @param {Uint8ClampedArray|Uint8Array} pixels RGBA của ảnh thu nhỏ @returns {{name:string,hex:string}|null}
 */
export function colourAt(pixels,width,height,x,y){
 const cx=Math.max(0,Math.min(width-1,Math.floor(x*width))),cy=Math.max(0,Math.min(height-1,Math.floor(y*height))),reach=Math.max(3,Math.round(Math.max(width,height)*.03)),dots=[];
 for(let v=cy-reach;v<=cy+reach;v++)for(let u=cx-reach;u<=cx+reach;u++){if(u<0||v<0||u>=width||v>=height||Math.hypot(u-cx,v-cy)>reach)continue;const i=(v*width+u)*4;if(pixels[i+3]<160)continue;dots.push({gap:Math.hypot(u-cx,v-cy),tone:lab(pixels[i],pixels[i+1],pixels[i+2])});}
 if(dots.length<4)return null;
 const seed=[0,1,2].map(axis=>median(dots.filter(dot=>dot.gap<=reach*.45).map(dot=>dot.tone[axis]))),cloth=dots.filter(dot=>near(dot.tone,seed)<8);
 return wornColour(clothTone(cloth.length>=4?cloth:dots));
}
/** Chạm thêm một chỗ: đoán đó là món gì theo độ cao so với những dấu đã có. @param {Pin[]} pins @param {number} y @param {'nam'|'nu'} who */
export function kindFor(pins,y,who){
 const slots=pins.map(pin=>({slot:garmentKind(pin.kindId)?.slot,y:pin.y})),has=slot=>slots.some(item=>item.slot===slot),low=slots.filter(item=>item.slot==='bottom')[0]?.y??.6,foot=slots.filter(item=>item.slot==='shoes')[0]?.y??.9;
 if(!has('shoes')&&y>Math.min(.86,(low+foot)/2+.08))return 'sneaker';if(!has('top')&&y<low)return who==='nam'?'tee':'shirt';if(!has('bottom')&&y>=.45)return 'trouser';if(!has('layer')&&y<low)return 'overshirt';return 'crossbody';
}

// Những loại đồ gần nhau: thay cho nhau thì bộ vẫn ra cùng một kiểu.
const NEAR=[['tee','long-tee','jersey','tank','cami','knit'],['polo','tee'],['shirt','short-shirt','blouse','polo'],['jeans'],['trouser','chino','jogger','cargo'],['short'],['skirt'],['dress'],['ao-dai'],['overshirt','denim','wind','cardigan'],['blazer','cardigan'],['hoodie','wind','puffer'],['vest'],['sneaker','runner'],['loafer','oxford','flat'],['heel','flat'],['sandal'],['boot','oxford'],['tote','shoulder'],['crossbody','shoulder'],['backpack']];
const SAMPLE={'tee-cream':'tee','tee-white':'tee','tee-black':'tee','tee-sky':'tee','tee-butter':'tee','shirt-blue':'shirt','shirt-white':'short-shirt','shirt-black':'short-shirt','shirt-pink':'short-shirt','jersey-blue':'jersey','polo-navy':'polo','polo-white':'polo','ao-dai-red':'ao-dai','ao-dai-navy':'ao-dai','dress-blue':'dress','dress-black':'dress','dress-rose':'dress',
 'trouser-charcoal':'trouser','trouser-navy':'trouser','trouser-cream':'chino','trouser-khaki':'chino','cargo-stone':'cargo','jean-blue':'jeans','jean-black':'jeans','short-khaki':'short','short-black':'short','short-cream':'short','short-grey':'short','skirt-charcoal':'skirt','skirt-cream':'skirt',
 'denim-indigo':'denim','vest-ivory':'vest','vest-burgundy':'vest','overshirt-olive':'overshirt','overshirt-navy':'overshirt','overshirt-cream':'overshirt','blazer-navy':'blazer','blazer-cream':'blazer','hoodie-grey':'hoodie','hoodie-black':'hoodie','wind-navy':'wind','wind-blue':'wind',
 'sneaker-white':'sneaker','sneaker-black':'sneaker','sneaker-silver':'runner','sneaker-grey':'runner','loafer-black':'loafer','loafer-brown':'loafer','heel-black':'heel','heel-cream':'heel','sandal-brown':'sandal','slide-black':'sandal','slide-cream':'sandal','crossbody-black':'crossbody','tote-black':'tote','canvas-cream':'tote','bag-burgundy':'shoulder','bag-silver':'shoulder','bag-black':'shoulder','backpack-black':'backpack',
 'shirt-stripe':'shirt','polo-stripe':'polo','tee-print-black':'tee','baby-tee-white':'tee','jersey-red':'jersey','jersey-green':'jersey','dress-floral':'dress','dress-dot':'dress','jean-wide-blue':'jeans','jean-wide-grey':'jeans','jort-blue':'short','skirt-plaid':'skirt','skirt-long-brown':'skirt','skirt-long-silver':'skirt','flannel-red':'overshirt','sneaker-brown':'sneaker','mary-jane-black':'flat','guoc-moc':'sandal','bag-straw':'shoulder',
 'shirt-long-white':'shirt','tee-print-white':'tee','polo-brown':'polo','tank-white':'tank','tank-black':'tank','cami-black':'cami','cami-white':'cami','rib-black':'long-tee','rib-white':'long-tee','sweat-grey':'long-tee','knit-cream':'knit','knit-navy':'knit','knit-pink':'knit','turtle-black':'knit','dress-pinafore':'dress','dress-bow':'dress','wide-black':'trouser','wide-grey':'trouser','wide-beige':'chino','flow-black':'trouser','jogger-grey':'jogger','cargo-black':'cargo','cargo-camo':'cargo','skirt-leather':'skirt','skirt-denim':'skirt','skirt-mini-black':'skirt','skirt-mini-white':'skirt','skirt-tartan':'skirt',
 'biker-black':'wind','leather-black':'wind','cardigan-cream':'cardigan','cardigan-pink':'cardigan','cardigan-grey':'cardigan','cardigan-brown':'cardigan','tweed-cream':'blazer','fur-brown':'puffer','trench-beige':'overshirt','varsity-navy':'wind','bomber-black':'wind','bomber-olive':'wind','vest-puffer-black':'puffer','vest-black':'vest','blazer-check':'blazer','blazer-black':'blazer','boot-black':'boot','boot-lace':'boot','boot-tall':'boot','flat-cream':'flat'};
// Túi canvas của bên nam là túi đeo chéo, của bên nữ là túi xách tay.
const sampleKind=piece=>{const id=piece.like||piece.id;return id==='canvas-cream'&&wornSide([piece])==='nam'?'crossbody':SAMPLE[id];};
/** Loại đồ của một món trong tủ. @param {Piece} piece */
export const pieceKind=piece=>piece.make&&garmentKind(piece.make)?piece.make:isAoDai(piece)?'ao-dai':sampleKind(piece)||(piece.kind==='dress'?'dress':piece.kind==='skirt'?'skirt':{top:'tee',bottom:'trouser',layer:'overshirt',shoes:'sneaker',bag:'crossbody'}[piece.slot]);
// Giày thì kiểu nói lên cả bộ hơn là màu: thiếu sneaker đen thì sneaker trắng vẫn gần hơn một đôi giày lười đen.
const costOf=(slot,type,gap)=>slot==='shoes'?Math.min(gap,30)+type*20:gap+type*9;
const alike=(a,b)=>a===b?0:NEAR.some(group=>group.includes(a)&&group.includes(b))?1:2;

/**
 * Món giống nhất trong tủ cho từng dấu: `same` là đúng món này, `near` là gần giống, `swap` là chưa có nên tạm thay, `none` là không có gì thay.
 * @param {{pins:Pin[],closet:Piece[],wardrobe:Record<string,string>}} input
 * @returns {{pin:Pin,slot:string,piece:Piece|null,grade:'same'|'near'|'swap'|'none',wash:boolean}[]}
 */
export function matchOutfit({pins,closet,wardrobe}){
 const used=new Set();
 return pins.map(pin=>{
  const kind=garmentKind(pin.kindId),slot=kind?.slot||'top',dress=kind?.kind==='dress';
  const found=closet.filter(piece=>piece.slot===slot&&piece.kind!=='none'&&wardrobe[piece.id]&&!used.has(piece.id)&&(slot!=='top'||(piece.kind==='dress')===dress)).map(piece=>{const type=alike(pin.kindId,pieceKind(piece)),gap=wornGap(pin.colour.hex,piece.hex);return {piece,type,gap,cost:costOf(slot,type,gap)+(wardrobe[piece.id]==='laundry'?4:0)};}).sort((a,b)=>a.cost-b.cost)[0];
  if(!found)return {pin,slot,piece:null,grade:/** @type {const} */('none'),wash:false};
  used.add(found.piece.id);
  const grade=found.type===0&&found.gap<8.5?'same':found.type<2&&found.gap<17&&kin(pin.colour.hex,found.piece.hex)?'near':'swap';
  return {pin,slot,piece:found.piece,grade:/** @type {'same'|'near'|'swap'} */(grade),wash:wardrobe[found.piece.id]==='laundry'};
 });
}
const NONE={top:'',bottom:'bottom-none',layer:'layer-none',shoes:'',bag:'bag-none'};
/**
 * Bộ ghép từ tủ. Phần nào ảnh có mà tủ không có gì thay thì lấy món mẫu gần nhất, để vẫn nhìn ra cả bộ; phần nào ảnh không chụp tới
 * (ảnh nửa người) thì lấy theo `fill`, là bộ trang tự ghép quanh chiếc áo vừa tìm được.
 * @param {{rows:ReturnType<typeof matchOutfit>,samples:Piece[],fill?:Record<string,string>|null}} input
 */
export function copySelection({rows,samples,fill=null}){
 const selection={...NONE},added=[],known=[...samples,...rows.flatMap(row=>row.piece||[])];let dress=false;
 for(const row of rows){
  if(selection[row.slot]!==NONE[row.slot])continue;const full=garmentKind(row.pin.kindId)?.kind==='dress';
  const piece=row.piece||samples.filter(item=>item.slot===row.slot&&item.kind!=='none'&&(row.slot!=='top'||(item.kind==='dress')===full)).map(item=>({item,cost:costOf(row.slot,alike(row.pin.kindId,pieceKind(item)),wornGap(row.pin.colour.hex,item.hex))})).sort((a,b)=>a.cost-b.cost)[0]?.item;
  if(!piece)continue;selection[row.slot]=piece.id;if(row.slot==='top')dress=piece.kind==='dress';
 }
 if(dress)selection.bottom=NONE.bottom;
 for(const slot of ['top','bottom','shoes'])if(selection[slot]===NONE[slot]&&!(slot==='bottom'&&dress)&&fill?.[slot]&&fill[slot]!==NONE[slot]){selection[slot]=fill[slot];added.push(slot);if(slot==='top')dress=known.find(piece=>piece.id===fill[slot])?.kind==='dress';}
 return {selection,added,ready:!!selection.top&&!!selection.shoes&&(dress||selection.bottom!==NONE.bottom)};
}
/** Câu đầu của kết quả: giống mấy món. @param {{grade:string}[]} rows */
export function copyTitle(rows){
 const hit=rows.filter(row=>row.grade==='same'||row.grade==='near').length,all=rows.length;
 return all===1?hit?rows[0].grade==='same'?'Bạn có đúng món này':'Bạn có một món gần giống':'Món này bạn chưa có':hit===all?'Có đủ cả '+all+' món':hit?'Giống '+hit+' trên '+all+' món':'Chưa có món nào giống';
}
/** Câu nhỏ dưới từng món. @param {{grade:string,wash:boolean}} row @param {string} short tên gọn của món trong tủ */
export const copyNote=(row,short)=>(row.grade==='same'?'Bạn có đúng món này':row.grade==='near'?'Bạn có '+short+', gần giống':row.grade==='swap'?'Chưa có, tạm dùng '+short:'Chưa có món nào thay được')+(row.wash?', đang giặt':'');

/**
 * Phần ảnh cho vào khung hẹp: đủ người, đủ dấu, không méo. Mọi số đều là phần của ảnh, từ 0 tới 1.
 * @param {{width:number,height:number,area:number[],pins:{x:number,y:number}[],aspect:number}} input `aspect` là ngang chia cao của khung
 */
export function photoView({width,height,area,pins,aspect}){
 const xs=pins.map(pin=>pin.x),wide=xs.length?Math.max(...xs)-Math.min(...xs):0,middle=xs.length?(Math.max(...xs)+Math.min(...xs))/2:(area[0]+area[2])/2;
 let h=Math.max((area[3]-area[1])*1.1*height,(wide*1.5+.06)*width/aspect),w=h*aspect;const shrink=Math.min(1,width/w,height/h);w*=shrink;h*=shrink;
 const u=w/width,v=h/height,keep=(value,size)=>Math.max(0,Math.min(1-size,value-size/2));
 return {x:keep(middle*.7+(area[0]+area[2])*.15,u),y:keep((area[1]+area[3])/2,v),w:u,h:v};
}
