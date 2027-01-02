// Người mẫu mặc đồ của bạn. Mỗi dáng đồ là một lớp chưa nhuộm, dựng sẵn trên cùng một người đứng yên;
// máy chồng các lớp theo khoảng cách tới máy ảnh, nhuộm từng món bằng đúng mã màu đã ghi trong Tủ đồ, rồi thêm bóng của món ngoài lên món trong.
// Mọi phép tính chạy trên mảng số ngay trong máy: không gửi gì đi đâu, và kiểm được bằng Node.

/** Khung chung của mọi lớp. */
export const DRESSER_WIDTH=600,DRESSER_HEIGHT=1060;
// Kênh xa: 0 là 4,25 m, 255 là 5,15 m tính từ máy ảnh.
const PER_METRE=255/.9;
// Các lớp được dựng riêng nên vải có thể lẹm vào nhau vài xăng-ti-mét. Món mặc ngoài được cộng thêm chừng này mét để luôn nằm trên món trong.
const LEAD={skin:0,shoes:.035,hand:.04,tucked:.05,bottom:.06,top:.085,layer:.12,strap:.135,hair:.145};
/** Bậc của từng lớp: lớp bậc cao đổ bóng xuống lớp bậc thấp. */
const RANK={skin:0,hand:1,shoes:1,bottom:2,tucked:2,top:3,layer:5,strap:6,bag:6,hair:7};
const SHADE=.42;
/** Khoảng (kênh xa) mà tóc và vai hoà vào nhau: chừng hai xăng-ti-mét mỗi phía. */
const HAIR=6;
/** Quai túi đeo ngoài áo khoác: cộng thêm sáu xăng-ti-mét trên phần thân áo; mép quai chỗ luồn dưới mũ áo hay ống tay cũng chuyển êm. */
const STRAP=17,EDGE=4;
/** Quanh cổ (nửa bề ngang, chiều cao tính từ đỉnh món ngoài) thì cổ áo trong được lộ ra ngoài cổ áo khoác. */
const COLLAR=[74,96];
/** Gấu quần dài trùm lên giày: chừng năm xăng-ti-mét (kênh xa), đủ cho gót giày mà vẫn chừa chiếc giày ở chân gần hơn. */
const HEM=15,ANKLE=880;
/** Những ngón tay khép quanh quai túi nằm gọn trong bán kính này. */
const FIST=27;
/** Từ vai gile xuống hết nách. */
const ARMHOLE=132;
/** Món trong phồng hơn món ngoài tới chừng này điểm ảnh thì món ngoài được nối rộng ra cho ôm trọn. */
const WRAP=34;

const LINEAR=Float32Array.from({length:256},(_,i)=>{const v=i/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});
const linear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4,encode=v=>v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055;
// Đường tông chung với hình 88 bộ: kéo sâu phần tối cho đen, navy, đỏ đậm giống ảnh từng món.
const CURVE=[[0,0],[30,17],[56,40],[80,68],[110,103],[140,140],[180,183],[215,217],[240,241],[255,255]];
const along=(x,points,from,to)=>{for(let i=1;i<points.length;i++)if(x<=points[i][from])return points[i-1][to]+(points[i][to]-points[i-1][to])*(x-points[i-1][from])/(points[i][from]-points[i-1][from]);return points.at(-1)[to];};
const STEPS=4096,TONE=Uint8ClampedArray.from({length:STEPS+1},(_,i)=>along(Math.min(255,encode(i/STEPS)*1.05*255),CURVE,0,1));

/**
 * Độ nhuộm để phần vải sáng trung bình hiện đúng mã màu đã ghi: nếp gấp vẫn tối hơn, chỗ bắt sáng vẫn sáng hơn.
 * @param {string} hex
 * @param {[number,number]} middle độ sáng và độ bóng ở giữa món, đo sẵn khi dựng
 * @returns {[number,number,number]}
 */
export function dyeOf(hex,[light,gloss]){return [1,3,5].map(i=>{const wanted=parseInt(hex.slice(i,i+2),16)*.965,plain=linear(along(wanted,CURVE,1,0)/255/1.05);return Math.min(1.6,Math.max(.0015,(plain-gloss)/light));});}

/**
 * Một tệp lớp đồ là ảnh ghép nhiều ô xếp dọc: ô chính (màu hoặc độ sáng, kèm độ phủ), rồi ô nửa cỡ ghi khoảng cách và ánh bóng, phần ống tay, và phần nhìn thấy mặt trong của vải.
 * @typedef {{x:number,y:number,w:number,h:number,span:number,data:Uint8ClampedArray|Uint8Array,coloured:boolean,far:number,sleeve:number,inside:number}} DresserSheet
 * @param {Uint8ClampedArray|Uint8Array} data RGBA của cả ảnh ghép
 * @param {{box:readonly number[],coloured?:boolean,sleeve?:boolean,inside?:boolean}} shape
 * @returns {DresserSheet}
 */
export function readSheet(data,{box:[x,y,w,h],coloured=false,sleeve=false,inside=false}){
 const half=h/2,far=h,sleeveAt=sleeve?far+half:0,insideAt=inside?far+half+(sleeve?half:0):0;
 return {x,y,w,h,span:w,data,coloured,far,sleeve:sleeveAt,inside:insideAt};
}
/** Cao bao nhiêu điểm ảnh thì đủ các ô. */
export const sheetHeight=({box,sleeve=false,inside=false})=>box[3]*(1.5+(sleeve?.5:0)+(inside?1:0));

/**
 * @typedef {{sheet:DresserSheet,role:keyof typeof LEAD|'bag',dye?:number[],bare?:boolean,under?:DresserSheet[],open?:boolean,into?:DresserSheet,reach?:number,lift?:number,over?:DresserSheet,front?:number,grip?:readonly number[]}} DresserLayer
 * `bare`: bỏ phần ống tay vì bên ngoài đã có áo khoác; `under`: những món mặc ngoài, phần nào của lớp này lòi ra hai bên chúng thì giấu đi; `open`: món ngoài hở vai (gile), nên từ nách trở lên áo trong được thấy trọn; `into`: quần hay váy mà gấu áo này nhét vào, hoặc quần dài trùm lên đôi giày và cổ chân này; `reach`: quần ở sau giày tới chừng này (kênh xa) vẫn trùm lên; `lift`: cộng thêm chừng này mét vào phần ưu tiên; `over`: áo khoác mà quai túi này đeo ra ngoài; `front`: kênh xa của quai túi khi túi nằm sau chân; `grip`: chỗ nắm tay [ngang, dọc, kênh xa], ngón tay quanh đó mà nằm trước quai thì hiện trước túi.
 */

/** Phần thân của một món che tới đâu: mép trái, mép phải ở từng hàng, gấu ở từng cột. */
export function coverOf(sheet){
 const {x,y,w,h,span,data,sleeve}=sheet,left=new Int16Array(DRESSER_HEIGHT).fill(DRESSER_WIDTH),right=new Int16Array(DRESSER_HEIGHT).fill(-1),hem=new Int16Array(DRESSER_WIDTH).fill(-1);let top=DRESSER_HEIGHT,from=DRESSER_WIDTH,to=-1;
 for(let row=0;row<h;row++){const line=y+row;for(let col=0;col<w;col++){if(data[(row*span+col)*4+3]<128||sleeve&&data[((sleeve+(row>>1))*span+(col>>1))*4]>127)continue;const at=x+col;if(at<left[line])left[line]=at;if(at>right[line])right[line]=at;if(line>hem[at])hem[at]=line;if(line<top)top=line;if(at<from)from=at;if(at>to)to=at;}}
 if(to<0)return null;
 for(let at=0;at<from;at++)hem[at]=hem[from];for(let at=to+1;at<DRESSER_WIDTH;at++)hem[at]=hem[to];for(let at=from+1;at<to;at++)if(hem[at]<0)hem[at]=hem[at-1];
 // Gấu có thể khuyết một hai cột (khe xẻ, chỗ tay vắt ngang): lấy số giữa của mười lăm cột quanh đó.
 const smooth=new Int16Array(DRESSER_WIDTH),near=new Int16Array(15);for(let at=0;at<DRESSER_WIDTH;at++){for(let i=0;i<15;i++)near[i]=hem[Math.min(DRESSER_WIDTH-1,Math.max(0,at+i-7))];smooth[at]=near.slice().sort()[7];}
 // Mép hông cũng vậy: lấy mép hẹp nhất trong bảy hàng quanh đó, món ngoài vẫn che kín phần chênh.
 const inner=new Int16Array(DRESSER_HEIGHT),outer=new Int16Array(DRESSER_HEIGHT);for(let line=0;line<DRESSER_HEIGHT;line++){let a=-1,b=DRESSER_WIDTH;for(let i=Math.max(0,line-3);i<=Math.min(DRESSER_HEIGHT-1,line+3);i++)if(right[i]>=0){if(left[i]>a)a=left[i];if(right[i]<b)b=right[i];}inner[line]=right[line]<0?DRESSER_WIDTH:a;outer[line]=right[line]<0?-1:b;}
 return {left:inner,right:outer,hem:smooth,top};
}

const QUARTER=4,QW=DRESSER_WIDTH/QUARTER,QH=DRESSER_HEIGHT/QUARTER;
/** Làm nhoè một mảng nhỏ: ba lượt trung bình ba điểm theo mỗi chiều. */
function soften(source){
 let a=source,b=new Float32Array(QW*QH);
 for(let pass=0;pass<3;pass++){
  for(let y=0;y<QH;y++)for(let x=0;x<QW;x++){const i=y*QW+x;b[i]=(a[i-(x>0?1:0)]+a[i]+a[i+(x<QW-1?1:0)])/3;}
  const c=pass?a:new Float32Array(QW*QH);for(let y=0;y<QH;y++)for(let x=0;x<QW;x++){const i=y*QW+x;c[i]=(b[i-(y>0?QW:0)]+b[i]+b[i+(y<QH-1?QW:0)])/3;}
  a=c;
 }
 return a;
}

/** Lớp nào đổ bóng xuống lớp nào. Bàn tay chỉ in bóng lên vải, không in lên cánh tay của chính nó. */
const casts=(over,below)=>over==='hand'?below!=='skin'&&below!=='hand'&&below!=='hair'&&below!=='shoes':RANK[over]>RANK[below];
const alphaAt=({x,y,w,h,span,data},px,line)=>{const col=px-x,row=line-y;return col<0||row<0||col>=w||row>=h?0:data[(row*span+col)*4+3];};
const farAt=({x,y,span,data,far},px,line)=>data[((far+((line-y)>>1))*span+((px-x)>>1))*4];
/** Tính sẵn độ phủ của một lớp sau khi bỏ ống tay, mặt trong của vải và phần lòi ra ngoài món mặc ngoài. */
function prepare({sheet,role,dye,bare,under=[],open=false,into,reach=HEM,front,grip,lift=0,over}){
 const foot=role==='shoes'||role==='skin';
 const {x,y,w,h,span,data,sleeve,inside,far,coloured}=sheet,cover=new Uint8Array(w*h),raised=over?new Uint8Array(w*h):null,within=inside?new Uint8Array(w*h):null,covers=under.flatMap(item=>{const found=coverOf(item);return found?{...found,sheet:item}:[];}),lent=covers.length?new Int16Array(w*h):null,lead=role==='bag'?0:(LEAD[role]+lift)*PER_METRE;
 for(let row=0;row<h;row++){const line=y+row;for(let col=0;col<w;col++){
  const at=row*w+col;let a=data[(row*span+col)*4+3];if(!a)continue;
  const arm=sleeve?data[((sleeve+(row>>1))*span+(col>>1))*4]:0;if(bare)a*=1-arm/255;if(into&&arm<128&&(!foot||line>ANKLE)&&alphaAt(into,x+col,line)>200&&(!foot||farAt(into,x+col,line)<data[((far+(row>>1))*span+(col>>1))*4]+reach))a=0;
  if(within){const part=data[((inside+row)*span+col)*4];if(part>3){within[at]=a*part/255;a-=within[at];}}
  if(a&&lent&&(bare||arm<152)){const px=x+col;for(let i=0;i<covers.length;i++){const c=covers[i],short=c.left[line]-px,over=px-c.right[line];if(line<c.top||line>c.hem[px]-3||short<=0&&over<=0||line<c.top+(open?ARMHOLE:COLLAR[1])&&(open||Math.abs(px-DRESSER_WIDTH/2)<COLLAR[0]))continue;
   if(!bare&&arm>=104)a*=(arm-104)/48;
   else{const edge=short>0?c.left[line]+5:c.right[line]-5;if(arm<20&&Math.max(short,over)<=WRAP&&edge>=0&&alphaAt(c.sheet,edge,line)>240)lent[at]=(i+1)*1000+edge;else if(bare)a=0;}
   break;}}
  cover[at]=a;if(raised&&a&&alphaAt(over,x+col,line)>128&&!(over.sleeve&&over.data[((over.sleeve+((line-over.y)>>1))*over.span+((x+col-over.x)>>1))*4]>100))raised[at]=STRAP;
 }}
 // Mỗi kênh màu có sẵn một bảng 256 mức, nên nhuộm chỉ còn là tra bảng.
 const table=coloured?[LINEAR,LINEAR,LINEAR]:[0,1,2].map(i=>LINEAR.map(v=>v*1.2*(dye||[1,1,1])[i]));
 // Khoảng cách đã trừ phần ưu tiên: nhỏ hơn là nằm trước. Ngón tay nắm trước quai túi thì nằm trên cùng, túi ngay dưới nó.
 const near=new Int16Array(256);for(let z=0;z<256;z++)near[z]=role==='bag'?(front===undefined?-300:front-6):Math.round(z-lead);
 return {sheet,x,y,w,h,span,data,far,role,cover,raised,within,lent,lenders:covers.map(c=>c.sheet),coloured,near,grip,red:table[0],green:table[1],blue:table[2],rank:RANK[role],shade:/** @type {Float32Array|null} */(null),owners:/** @type {any[]} */([])};
}
/** Ô xa nửa cỡ thuộc hẳn về lòng áo khi cả bốn điểm ảnh đều không dính mặt ngoài. */
const bareCell=(q,col,row)=>{const c=col&~1,r=row&~1;for(let i=0;i<4;i++){const cc=Math.min(q.w-1,c+(i&1)),rr=Math.min(q.h-1,r+(i>>1));if(q.cover[rr*q.w+cc]>70)return false;}return true;};
const BESIDE=[[0,0],[2,0],[-2,0],[0,2],[0,-2]];
/** Khoảng cách của lòng áo ở điểm này; sát mép thì lấy ô bên cạnh. */
const liningFar=(q,col,row)=>{for(const [dc,dr] of BESIDE){const c=col+dc,r=row+dr;if(c>=0&&r>=0&&c<q.w&&r<q.h&&q.within[r*q.w+c]>2&&bareCell(q,c,r))return q.data[((q.far+(r>>1))*q.span+(c>>1))*4];}return 255;};
/** Bóng của món ngoài lên món trong, tính ở cỡ một phần tư rồi làm nhoè, lệch xuống dưới bên phải theo hướng đèn. */
function shadeAll(parts){
 const cells=QW*QH,maps=parts.map(p=>{const cover=new Uint8Array(cells),near=new Int16Array(cells);for(let qy=0;qy<QH;qy++){const row=qy*QUARTER+2-p.y,inRow=row>=0&&row<p.h,half=(p.far+(Math.min(p.h-1,Math.max(0,row))>>1))*p.span;for(let qx=0;qx<QW;qx++){const col=qx*QUARTER+2-p.x,at=qy*QW+qx;if(inRow&&col>=0&&col<p.w)cover[at]=p.cover[row*p.w+col];near[at]=p.near[p.role==='bag'?0:p.data[(half+(Math.min(p.w-1,Math.max(0,col))>>1))*4]];}}return {cover,near};});
 parts.forEach((part,i)=>{
  const sum=new Float32Array(cells);let any=false;
  parts.forEach((over,j)=>{if(!casts(over.role,part.role))return;const {cover,near}=maps[j],mine=maps[i].near;for(let at=0;at<cells;at++)if(cover[at]>sum[at]&&near[at]<mine[at]+6){sum[at]=cover[at];any=true;}});
  if(!any)return;
  const soft=soften(sum),map=new Float32Array(cells);for(let qy=0;qy<QH;qy++)for(let qx=0;qx<QW;qx++)map[qy*QW+qx]=1-SHADE/255*soft[Math.max(0,qy-2)*QW+Math.max(0,qx-1)];part.shade=map;
 });
}

/**
 * Dải khung mắt: mỗi khung một ô cùng cỡ, xếp dọc theo đúng thứ tự tên; kênh mờ chỉ phủ chỗ nét vẽ đổi, nên da quanh mắt giữ nguyên từng điểm ảnh.
 * @typedef {{x:number,y:number,w:number,h:number,names:readonly string[],data:Uint8ClampedArray|Uint8Array}} DresserFaces
 */

/**
 * Chồng các lớp thành một người mẫu.
 * @param {DresserLayer[]} layers
 * @param {{step?:number,ghost?:boolean,faces?:DresserFaces|null}} options `step` 2 hoặc 4 cho hình nhỏ; `ghost`: bóng nhạt dùng khi tủ còn trống; `faces`: các khung mắt để chớp và liếc
 * @returns {{width:number,height:number,data:Uint8ClampedArray,faces:{name:string,x:number,y:number,width:number,height:number,data:Uint8ClampedArray}[]}} `faces`: riêng ô mặt của từng khung, tên rỗng là nét mặt thường
 */
export function dressFigure(layers,{step=1,ghost=false,faces=null}={}){
 const width=Math.floor(DRESSER_WIDTH/step),height=Math.floor(DRESSER_HEIGHT/step),out=new Uint8ClampedArray(width*height*4),parts=layers.map(prepare),lining=parts.filter(p=>p.within).sort((a,b)=>a.rank-b.rank),stack=new Array(parts.length+1),depth=new Int16Array(parts.length+1);
 shadeAll(parts);
 const owners=parts.map(p=>p.lenders.map(sheet=>parts.find(q=>q.sheet===sheet)||null));parts.forEach((p,i)=>{p.owners=owners[i];});
 let rest=1,r=0,g=0,b=0;
 const lay=(p,x,y,cover)=>{
  const col=x-p.x,row=y-p.y,at=(row*p.span+col)*4,data=p.data;let light=1,gloss=0;
  if(p.shade){const map=p.shade,fx=Math.min(QW-1.001,Math.max(0,(x-1.5)/QUARTER)),fy=Math.min(QH-1.001,Math.max(0,(y-1.5)/QUARTER)),ix=fx|0,iy=fy|0,tx=fx-ix,ty=fy-iy,i=iy*QW+ix;light=(map[i]*(1-tx)+map[i+1]*tx)*(1-ty)+(map[i+QW]*(1-tx)+map[i+QW+1]*tx)*ty;}
  if(!p.coloured)gloss=LINEAR[data[((p.far+(row>>1))*p.span+(p.w>>1)+(col>>1))*4]];
  const a=cover/255,part=a*rest,lit=part*light;r+=(p.red[data[at]]+gloss)*lit;g+=(p.green[data[at+1]]+gloss)*lit;b+=(p.blue[data[at+2]]+gloss)*lit;rest*=1-a;
 };
 const from=Math.min(...parts.map(p=>p.x)),to=Math.max(...parts.map(p=>p.x+p.w));
 /** Vẽ một ô chữ nhật của hình vào `target`. */
 const paint=(target,left,top,right,bottom)=>{
  for(let oy=top;oy<bottom;oy++){
   const y=oy*step+(step>>1),rows=parts.filter(p=>y>=p.y&&y<p.y+p.h);if(!rows.length)continue;
   for(let ox=Math.max(left,Math.ceil(Math.max(0,from-(step>>1))/step));ox<right;ox++){
    const x=ox*step+(step>>1);if(x>=to)break;let found=0;
    for(let k=0;k<rows.length;k++){const p=rows[k],col=x-p.x;if(col<0||col>=p.w)continue;const row=y-p.y;if(p.cover[row*p.w+col]<2)continue;const far=p.role==='bag'?0:p.data[((p.far+(row>>1))*p.span+(col>>1))*4],z=p.grip&&far<p.grip[2]-1&&(x-p.grip[0])**2+(y-p.grip[1])**2<FIST**2?far-600:p.near[far]-(p.raised?p.raised[row*p.w+col]:0);let at=found++;while(at>0&&depth[at-1]>z){depth[at]=depth[at-1];stack[at]=stack[at-1];at--;}depth[at]=z;stack[at]=p;}
    rest=1;r=0;g=0;b=0;
    // Ngọn tóc chạm vai: chuyển dần từ nằm trước sang nằm sau, mép tóc không vỡ thành ô vuông.
    let strand=null,part=0;if(found>1)for(let k=0;k<found;k++)if(stack[k].role==='hair'||stack[k].role==='strap'){const gap=depth[k?0:1]-depth[k],soft=stack[k].role==='hair'?HAIR:EDGE;if(gap>-soft&&gap<soft){const t=(gap+soft)/(2*soft);strand=stack[k];part=t*t*(3-2*t);}break;}
    if(strand)lay(strand,x,y,strand.cover[(y-strand.y)*strand.w+x-strand.x]*part);
    let laid=0;
    for(let k=0;k<found&&rest>.004;k++){const p=stack[k];if(p===strand)continue;
     // Lòng áo khoác nằm trước cánh tay (nhìn qua vạt mở) thì che cánh tay.
     if(lining.length&&(p.role==='skin'||p.role==='hand')){const far=p.data[((p.far+((y-p.y)>>1))*p.span+((x-p.x)>>1))*4]-4;for(let j=0;j<lining.length;j++){const q=lining[j],col=x-q.x,row=y-q.y;if(q.role==='shoes'||laid>>j&1||col<0||row<0||col>=q.w||row>=q.h)continue;const a=q.within[row*q.w+col];if(a>2&&liningFar(q,col,row)<far){lay(q,x,y,a);laid|=1<<j;}}}
     const at=(y-p.y)*p.w+x-p.x,loan=p.lent?p.lent[at]:0,owner=loan?p.owners[(loan/1000|0)-1]:null;if(owner)lay(owner,loan%1000,y,p.cover[at]);else lay(p,x,y,p.cover[at]);}
    if(strand&&rest>.004)lay(strand,x,y,strand.cover[(y-strand.y)*strand.w+x-strand.x]);
    // Mặt trong của vải (lưng áo sau gáy, lòng ống tay) thì nằm sau mọi thứ khác.
    for(let k=0;k<lining.length&&rest>.004;k++){if(laid>>k&1)continue;const p=lining[k],col=x-p.x,row=y-p.y;if(col<0||row<0||col>=p.w||row>=p.h)continue;const a=p.within[row*p.w+col];if(a>2)lay(p,x,y,a);}
    const whole=1-rest;if(whole<.004)continue;
    const p=((oy-top)*(right-left)+ox-left)*4,scale=STEPS/whole;target[p]=TONE[Math.min(STEPS,r*scale+.5)|0];target[p+1]=TONE[Math.min(STEPS,g*scale+.5)|0];target[p+2]=TONE[Math.min(STEPS,b*scale+.5)|0];target[p+3]=whole*255+.5;
    if(ghost){const pale=196+(.2126*target[p]+.7152*target[p+1]+.0722*target[p+2])*.23;target[p]=target[p+1]=target[p+2]=pale;target[p+3]=whole*158;}
   }
  }
 };
 paint(out,0,0,width,height);
 return {width,height,data:out,faces:faces&&step===1&&!ghost?framesOf(parts.find(p=>p.role==='skin'),faces,paint):[]};
}
/** Từng khung mắt đi qua đúng phép chồng lớp của cả người, nên mái tóc vẫn rủ trước mắt và bóng tóc vẫn đổ lên mặt. Lớp da được trả lại nguyên vẹn khi xong. */
function framesOf(skin,{x,y,w,h,names,data},paint){
 if(!skin||x<skin.x||y<skin.y||x+w>skin.x+skin.w||y+h>skin.y+skin.h)return [];
 const wide=w*4,place=row=>((y-skin.y+row)*skin.span+x-skin.x)*4,plain=new Uint8ClampedArray(wide*h);for(let row=0;row<h;row++)plain.set(skin.data.subarray(place(row),place(row)+wide),row*wide);
 const shot=name=>{const face=new Uint8ClampedArray(wide*h);paint(face,x,y,x+w,y+h);return {name,x,y,width:w,height:h,data:face};},shots=[shot('')];
 names.forEach((name,index)=>{
  for(let row=0;row<h;row++)for(let at=0;at<wide;at+=4){const from=(index*h+row)*wide+at,over=data[from+3]/255,to=place(row)+at;for(let i=0;i<3;i++)skin.data[to+i]=plain[row*wide+at+i]*(1-over)+data[from+i]*over+.5;}
  shots.push(shot(name));
 });
 for(let row=0;row<h;row++)skin.data.set(plain.subarray(row*wide,(row+1)*wide),place(row));
 return shots;
}
