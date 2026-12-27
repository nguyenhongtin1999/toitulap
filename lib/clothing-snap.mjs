// Từ một món đã tách nền tới một dòng trong tủ đồ: đọc màu chính, chỉnh cho đứng thẳng, đặt tên, dựng món. Phần này chỉ tính trên con số nên chạy được ở đâu cũng vậy.
import {toneGap} from './clothing-fit.mjs';
import {garmentKind} from './clothing-kinds.mjs';
import {ROLL_COLOURS,garmentTitle} from './clothing-roll.mjs';

const linear=value=>{const v=value/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;};
/** OKLab ×100 của một điểm ảnh. */
export function lab(r,g,b){
 const x=linear(r),y=linear(g),z=linear(b),l=Math.cbrt(.4122214708*x+.5363325363*y+.0514459929*z),m=Math.cbrt(.2119034982*x+.6806995451*y+.1073969566*z),s=Math.cbrt(.0883024619*x+.2817188376*y+.6299787005*z);
 return [21.04542553*l*1+79.3617785*m-.40720468*s,197.79984951*l-242.8592205*m+45.05937099*s,2.59040371*l+78.27717662*m-80.8675766*s];
}
const HEX=Object.fromEntries(ROLL_COLOURS.map(({name,hex})=>[name,hex]));
// Mỗi tên màu có vài dáng vẻ ngoài đời: [độ sáng, độ rực, góc sắc]. Vải thật chụp trong nhà ít khi đúng y mã màu trong bảng.
const LOOKS=Object.entries({
 'Trắng':[[98,0,90],[92,1.4,80],[87,1.7,75]],'Kem':[[91,3.4,85],[88,4.6,88],[92,5.5,95]],'Be':[[73,6,77],[81,4.2,75],[65,6,72]],'Xám':[[74,1.1,260],[66,1.3,250],[80,1.2,260]],'Xám đậm':[[47,1,260],[54,1.1,250],[41,1.3,250]],'Đen':[[27,1.3,265],[20,1.4,60],[33,1.2,60]],
 'Navy':[[34,5.2,261],[29,5,265],[35,8,262],[39,3.4,250]],'Xanh jean':[[53,8,255],[45,7.4,250],[63,7.2,253],[41,7.6,240]],'Xanh dương':[[52,20,266],[41,14.5,259],[46,18,262],[62,15,255],[68,12,230],[61,11.5,245]],'Xanh nhạt':[[82,5.2,239],[75,6.4,250],[88,3.4,235],[72,4.6,250],[75,3.2,230]],'Xanh ngọc':[[63,9.7,188],[76,9,190],[50,8.4,195],[82,4.4,190],[68,12,175],[80,3,190],[64,3.6,190]],
 'Xanh lá':[[62,12,147],[74,17,145],[48,10,150],[82,11,145]],'Xanh rêu':[[54,5.8,125],[42,4.6,122],[63,7,115],[50,8,115],[33,3.6,128],[60,4,122],[43,5,100],[53,6,103]],'Nâu':[[42,7,54],[33,3.6,45],[52,8.4,62],[46,4.4,50]],'Vàng':[[84,13,91],[76,15,108],[89,9.5,97],[72,13,88]],'Cam':[[70,14,53],[77,15,66],[65,18,44]],'Đỏ':[[51,17,19],[60,21,29],[44,15,24],[58,14,20]],
 'Đỏ rượu':[[39,9.7,6],[33,7,10],[43,8,8]],'Hồng':[[84,7,2],[77,9.5,5],[89,4,10],[82,7,340],[88,2.8,345],[80,4,0],[70,7,12]],'Hồng đậm':[[63,18,359],[58,21,2],[70,15,357],[52,19,350],[48,15,345]],'Tím':[[62,9,298],[50,12,298],[74,7,308],[40,9,310],[78,3.4,305],[64,4.4,305],[43,18,322],[30,5,310]]
}).flatMap(([name,rows])=>rows.map(([light,chroma,hue])=>({name,light,chroma,hue:hue*Math.PI/180})));

/**
 * Màu chính của món đồ, đọc từ các điểm ảnh đặc của ảnh đã tách nền. Nếp gấp làm vải tối đi nên lấy phần sáng vừa của mảng lớn nhất.
 * @param {Uint8ClampedArray|Uint8Array} pixels RGBA
 * @returns {{name:string,hex:string,share:number}|null} tên và mã màu trong bảng màu chung, kèm phần diện tích của mảng màu đó
 */
export function mainColour(pixels){
 const dots=[],step=Math.max(1,Math.floor(pixels.length/4/6000));
 for(let at=0;at<pixels.length;at+=4*step)if(pixels[at+3]>=235)dots.push(lab(pixels[at],pixels[at+1],pixels[at+2]));
 if(dots.length<24)return null;
 // Gom thành vài mảng màu; sáng tối được tính nhẹ hơn sắc vì cùng một tấm vải luôn có chỗ sáng chỗ tối.
 const gap=(a,b)=>(.42*(a[0]-b[0]))**2+(a[1]-b[1])**2+(a[2]-b[2])**2,centres=[dots[dots.length>>1]];
 while(centres.length<5){let far=dots[0],most=-1;for(let i=0;i<dots.length;i+=3){const d=Math.min(...centres.map(centre=>gap(dots[i],centre)));if(d>most){most=d;far=dots[i];}}if(most<30)break;centres.push(far);}
 let groups=[];
 for(let turn=0;turn<9;turn++){
  groups=centres.map(()=>[]);for(const dot of dots){let best=0,least=Infinity;centres.forEach((centre,index)=>{const d=gap(dot,centre);if(d<least){least=d;best=index;}});groups[best].push(dot);}
  groups.forEach((group,index)=>{if(group.length)centres[index]=[0,1,2].map(axis=>group.reduce((sum,dot)=>sum+dot[axis],0)/group.length);});
 }
 // Hai mảng gần nhau là một màu ở hai độ sáng.
 let rows=groups.map((group,index)=>({group,centre:centres[index]})).filter(row=>row.group.length);
 for(let merged=true;merged;){merged=false;search:for(const a of rows)for(const b of rows)if(a!==b&&gap(a.centre,b.centre)<40){a.group=a.group.concat(b.group);a.centre=[0,1,2].map(axis=>a.group.reduce((sum,dot)=>sum+dot[axis],0)/a.group.length);rows=rows.filter(row=>row!==b);merged=true;break search;}}
 // Áo hai màu thường được gọi theo màu có sắc hơn, nên mảng rực được tính nặng hơn mảng trắng, xám.
 const weigh=row=>row.group.length*(1+Math.min(12,Math.hypot(row.centre[1],row.centre[2]))/15);
 const main=rows.sort((a,b)=>weigh(b)-weigh(a))[0].group,at=(axis,part)=>{const values=main.map(dot=>dot[axis]).sort((a,b)=>a-b);return values[Math.min(values.length-1,Math.floor(values.length*part))];};
 return {...nameColour([at(0,.62),at(1,.5),at(2,.5)]),share:main.length/dots.length};
}
/** Tên màu hợp nhất với một màu đo được trong ảnh. @param {number[]} lab độ sáng và hai trục màu */
export function nameColour([light,a,b]){
 const chroma=Math.hypot(a,b),hue=Math.atan2(b,a);let name='',least=Infinity;
 // Gần như không có sắc thì chỉ gọi là trắng, xám hay đen.
 for(const look of LOOKS){if(chroma<2.3&&look.chroma>2)continue;const turn=Math.abs(Math.atan2(Math.sin(hue-look.hue),Math.cos(hue-look.hue))),gap=Math.hypot((light-look.light)*.6,(chroma-look.chroma)*.95,turn*Math.min(chroma,look.chroma)*1.15);if(gap<least){least=gap;name=look.name;}}
 return {name,hex:HEX[name]};
}

/** Dưới gấu còn thò ra một phần khác màu hẳn, như hai ống quần trắng của áo dài. @param {Uint8ClampedArray|Uint8Array} pixels */
export function twoPart(pixels,width,height){
 const rows=(from,to)=>pixels.subarray(Math.round(height*from)*width*4,Math.round(height*to)*width*4),body=mainColour(rows(.12,.6)),hem=mainColour(rows(.88,1));
 return !!body&&!!hem&&toneGap(body.hex,hem.hex)>20;
}

/** Jean sẫm chụp trong nhà hay bị đọc thành navy, nhưng ai cũng gọi đó là xanh jean. @param {{name:string,hex:string}|null|undefined} colour @param {string} kindId */
export const clothColour=(colour,kindId)=>colour?.name==='Navy'&&(kindId==='jeans'||kindId==='denim')?{name:'Xanh jean',hex:HEX['Xanh jean']}:colour?{name:colour.name,hex:colour.hex}:null;

/**
 * Món nằm lệch bao nhiêu độ so với trục đứng, tìm bằng cách xoay thử tới khi hai nửa trái phải cân nhau nhất. Chỉ sửa khi lệch thấy rõ.
 * @param {Uint8Array} solid mặt nạ 0/1 cỡ nhỏ @returns {number} số độ cần xoay (dương là theo chiều kim đồng hồ), 0 là để nguyên
 */
export function straighten(solid,width,height){
 const dots=[];let sx=0,sy=0;for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(solid[y*width+x]){dots.push([x,y]);sx+=x;sy+=y;}
 if(dots.length<80)return 0;sx/=dots.length;sy/=dots.length;
 const side=Math.ceil(Math.hypot(width,height))+4,half=side/2,grid=new Uint8Array(side*side);
 const balance=degrees=>{const t=degrees*Math.PI/180,c=Math.cos(t),s=Math.sin(t);grid.fill(0);let best=0;
  for(const [x,y] of dots){const u=Math.round((x-sx)*c-(y-sy)*s+half),v=Math.round((x-sx)*s+(y-sy)*c+half);grid[v*side+u]=1;}
  for(let shift=-3;shift<=3;shift++){let same=0,all=0;for(let v=0;v<side;v++)for(let u=0;u<side;u++)if(grid[v*side+u]){all++;const w=2*half-u+shift;if(w>=0&&w<side&&grid[v*side+w])same++;}best=Math.max(best,same/all);}
  return best;};
 const now=balance(0);let turn=0,most=now;
 for(let degrees=-21;degrees<=21;degrees+=3){if(!degrees)continue;const value=balance(degrees);if(value>most){most=value;turn=degrees;}}
 for(const degrees of [turn-2,turn-1,turn+1,turn+2]){const value=balance(degrees);if(value>most){most=value;turn=degrees;}}
 return Math.abs(turn)>=2&&most-now>.012&&most>.82?turn:0;
}

/** Khoảng cách tới ô gần nhất có giá trị `value`, đo gần đúng theo tám hướng. */
function away(cells,value,width,height){
 const far=new Float32Array(cells.length),slant=Math.SQRT2;for(let i=0;i<cells.length;i++)far[i]=cells[i]===value?0:1e6;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const i=y*width+x;if(x)far[i]=Math.min(far[i],far[i-1]+1);if(y){far[i]=Math.min(far[i],far[i-width]+1);if(x)far[i]=Math.min(far[i],far[i-width-1]+slant);if(x<width-1)far[i]=Math.min(far[i],far[i-width+1]+slant);}}
 for(let y=height-1;y>=0;y--)for(let x=width-1;x>=0;x--){const i=y*width+x;if(x<width-1)far[i]=Math.min(far[i],far[i+1]+1);if(y<height-1){far[i]=Math.min(far[i],far[i+width]+1);if(x<width-1)far[i]=Math.min(far[i],far[i+width+1]+slant);if(x)far[i]=Math.min(far[i],far[i+width-1]+slant);}}
 return far;
}
/**
 * Tìm cái móc áo còn dính trên cổ áo: một nhánh mảnh nằm giữa và nhô lên khỏi thân. Hai dây áo nằm lệch hai bên nên không bị nhầm.
 * @param {Uint8Array} solid mặt nạ 0/1 @returns {Uint8Array|null} các ô cần xoá đánh số 2, hoặc null khi không có móc
 */
export function hangerHook(solid,width,height){
 let x0=width,x1=0,y0=height,y1=0,area=0;for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(solid[y*width+x]){area++;x0=Math.min(x0,x);x1=Math.max(x1,x+1);y0=Math.min(y0,y);y1=Math.max(y1,y+1);}
 if(area<200)return null;const thin=Math.max(2,.017*Math.max(x1-x0,y1-y0)),core=new Uint8Array(solid.length),inner=away(solid,0,width,height);
 for(let i=0;i<core.length;i++)core[i]=inner[i]>thin?1:0;
 // Thân áo là mảng dày lớn nhất; mảng dày nhỏ hơn hẳn (đinh treo, núm tủ) không tính là thân.
 const mark=new Int32Array(core.length),sizes=[0];for(let i=0;i<core.length;i++)if(core[i]&&!mark[i]){const id=sizes.length,line=[i];mark[i]=id;for(let at=0;at<line.length;at++){const j=line[at],x=j%width;for(const k of [x?j-1:j,x<width-1?j+1:j,j-width,j+width])if(k>=0&&k<core.length&&core[k]&&!mark[k]){mark[k]=id;line.push(k);}}sizes.push(line.length);}
 const least=.15*Math.max(...sizes);for(let i=0;i<core.length;i++)if(core[i]&&sizes[mark[i]]<least)core[i]=0;
 const near=away(core,1,width,height);let top=height,bodyLeft=width,bodyRight=0;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(near[y*width+x]<=thin){top=Math.min(top,y);bodyLeft=Math.min(bodyLeft,x);bodyRight=Math.max(bodyRight,x+1);}
 const middle=(bodyLeft+bodyRight)/2,wide=bodyRight-bodyLeft,tall=y1-top,seen=new Uint8Array(solid.length),out=new Uint8Array(solid.length);let found=false;
 for(let start=0;start<solid.length;start++){
  if(!solid[start]||seen[start]||near[start]<=thin+1)continue;
  let part=[start],high=height;seen[start]=1;const from=new Int32Array(height).fill(width),to=new Int32Array(height),span=y=>Math.max(0,to[y]-from[y]);
  for(let at=0;at<part.length;at++){const i=part[at],x=i%width,y=(i-x)/width;from[y]=Math.min(from[y],x);to[y]=Math.max(to[y],x+1);high=Math.min(high,y);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){const u=x+dx,v=y+dy,j=v*width+u;if(u>=0&&v>=0&&u<width&&v<height&&solid[j]&&!seen[j]&&near[j]>thin+1){seen[j]=1;part.push(j);}}}
  const hook=cells=>{const left=cells.reduce((least,i)=>Math.min(least,i%width),width),right=cells.reduce((most,i)=>Math.max(most,i%width+1),0);return high<top-.02*tall&&right-left<.34*wide&&Math.abs((left+right)/2-middle)<.15*wide&&cells.length<.035*area;};
  if(!hook(part)){
   // Cổ áo rộng làm lộ cả hai vai mắc: chỉ bỏ cái móc tới chỗ cổ mắc, phần vai mắc nằm trong cổ áo thì để nguyên.
   let low=high;while(low<height&&span(low)<=.24*wide)low++;while(low>high&&span(low-1)>.08*wide)low--;
   part=low-high>=.06*tall?part.filter(i=>i<low*width):[];
  }
  if(part.length&&hook(part)){found=true;for(const i of part)for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const u=i%width+dx,v=Math.floor(i/width)+dy;if(u>=0&&v>=0&&u<width&&v<height)out[v*width+u]=2;}}
 }
 return found?out:null;
}

/** Nét tô của người dùng đè lên phần máy đã tự bỏ, nên sửa tay xong móc áo không hiện lại. @param {Uint8Array} strokes @param {Uint8Array} [gone] */
export function overGone(strokes,gone){const cells=strokes.slice();if(gone?.length===cells.length)for(let i=0;i<cells.length;i++)if(!cells[i])cells[i]=gone[i];return cells;}
/** Xoay lưới ô một góc vuông theo chiều kim đồng hồ. @param {Uint8Array} cells */
export function turnCells(cells,columns,rows){const next=new Uint8Array(cells.length);for(let y=0;y<rows;y++)for(let x=0;x<columns;x++)next[x*rows+rows-1-y]=cells[y*columns+x];return next;}

export const snapName=(kind,colour)=>garmentTitle(kind.word,colour).slice(0,80);
/**
 * Dựng một món để cất vào tủ từ những gì đã chọn trên trang chụp.
 * @param {{id:string,kindId:string,who:'nam'|'nu',colour:{name:string,hex:string},occasions:string[],photo:string,ratio:number,name?:string}} input
 */
export function snapPiece({id,kindId,who,colour,occasions,photo,ratio,name=''}){
 const kind=garmentKind(kindId);if(!kind)throw new Error('kind');
 const like=kind.like[who];
 return {id,slot:kind.slot,name:name.trim()||snapName(kind,colour.name),color:colour.name,hex:colour.hex,note:'Ảnh bạn tự chụp',...(kind.kind?{kind:kind.kind}:{}),...(like?{like}:{}),make:kind.id,for:occasions,photo,ratio:Math.round(ratio*1000)/1000};
}
