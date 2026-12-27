// Từ một tấm ảnh chụp tới món đồ đã tách nền. Việc nặng chạy ở một luồng riêng (public/cutout) nên trang vẫn mượt; ảnh không rời khỏi máy.
import {hangerHook,mainColour,overGone,straighten,turnCells,twoPart} from './clothing-snap.mjs';
import {turnNeeded} from './clothing-kinds.mjs';

const CUTTER='/cutout/cutter-1.js',LONG=1280,KEEP=900,REST=45000;
export type CutColour={name:string;hex:string;share:number};
/** Ảnh gốc đã thu gọn, nằm trong bộ nhớ của trang cho tới khi cất xong món. */
export type ShotPhoto={canvas:HTMLCanvasElement;width:number;height:number};
export type CutShot={photo:ShotPhoto;cut:HTMLCanvasElement;logits:ArrayBuffer;box:number[];guess:number[];labels:string[];colour:CutColour|null;/** Số độ xoay nhẹ cho món đứng thẳng. */tilt:number;/** Dưới gấu còn một phần khác màu, như quần đi kèm áo dài. */twoPart:boolean;/** Phần cạnh ảnh mà món chạm vào: lớn là chụp thiếu một góc món. */edge:number;/** Các ô máy đã tự bỏ (cái móc áo), giữ lại để những lần sửa tay sau vẫn bỏ. */gone?:Uint8Array};
type Reply={pixels:ArrayBuffer;logits:ArrayBuffer;box:number[]|null;guess:number[];labels:string[]};

let worker:Worker|null=null,counter=0,rest=0;
const waiting=new Map<number,{resolve:(value:never)=>void;reject:(reason:Error)=>void}>();
const stop=(reason?:Error)=>{window.clearTimeout(rest);worker?.terminate();worker=null;if(reason)for(const item of waiting.values())item.reject(reason);if(reason)waiting.clear();};
/** Nghỉ một lúc không dùng thì trả lại bộ nhớ cho máy. */
const settle=()=>{window.clearTimeout(rest);if(!waiting.size)rest=window.setTimeout(()=>stop(),REST);};
function ask<T>(message:Record<string,unknown>,moved:Transferable[]=[]):Promise<T>{
 if(!worker){
  worker=new Worker(CUTTER);
  worker.onmessage=({data})=>{const item=waiting.get(data.id);waiting.delete(data.id);if(data.ok)item?.resolve(data as never);else item?.reject(new Error(data.message));settle();};
  worker.onerror=()=>stop(new Error('worker'));
 }
 window.clearTimeout(rest);const id=++counter;
 return new Promise((resolve,reject)=>{waiting.set(id,{resolve,reject});worker!.postMessage({...message,id},moved);});
}
/** Máy quá cũ thì vẫn thêm món được, chỉ là giữ nguyên ảnh. */
export const canCut=()=>typeof Worker==='function'&&typeof WebAssembly==='object';
/** Tải sẵn khoảng 1,3 MB khi vừa mở trang chụp, để chụp xong là có ngay. */
export const warmCutter=()=>ask<object>({type:'open'}).then(()=>true,()=>false);
export const closeCutter=()=>stop(new Error('closed'));

const canvasOf=(width:number,height:number)=>{const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(width));canvas.height=Math.max(1,Math.round(height));return canvas;};
const penOf=(canvas:HTMLCanvasElement)=>{const pen=canvas.getContext('2d',{willReadFrequently:true});if(!pen)throw new Error('canvas');pen.imageSmoothingQuality='high';return pen;};
const KINDS=['image/jpeg','image/png','image/webp','image/heic','image/heif','image/avif'];
/** Đọc ảnh, xoay đúng chiều máy đã ghi, thu về cỡ vừa đủ nét. */
export async function openShot(file:File):Promise<ShotPhoto>{
 if(file.type&&!KINDS.includes(file.type))throw new Error('Chọn ảnh chụp món đồ (JPG, PNG, WebP hoặc HEIC).');
 if(file.size>40*1024*1024)throw new Error('Ảnh này quá lớn. Chọn ảnh dưới 40 MB.');
 const url=URL.createObjectURL(file),image=new Image();
 try{
  image.src=url;await image.decode();const scale=Math.min(1,LONG/Math.max(image.naturalWidth,image.naturalHeight));if(!image.naturalWidth)throw new Error('empty');
  const canvas=canvasOf(image.naturalWidth*scale,image.naturalHeight*scale),pen=penOf(canvas);pen.fillStyle='#ffffff';pen.fillRect(0,0,canvas.width,canvas.height);pen.drawImage(image,0,0,canvas.width,canvas.height);
  return {canvas,width:canvas.width,height:canvas.height};
 }catch{throw new Error('Chưa đọc được ảnh này. Thử chụp lại hoặc chọn ảnh khác.');}
 finally{URL.revokeObjectURL(url);}
}

const pixelsOf=(canvas:HTMLCanvasElement)=>penOf(canvas).getImageData(0,0,canvas.width,canvas.height).data.buffer;
/** Xoay cả tấm theo góc vuông, theo chiều kim đồng hồ. */
function turned(source:HTMLCanvasElement,quarters:number){
 const flip=quarters%2===1,canvas=canvasOf(flip?source.height:source.width,flip?source.width:source.height),pen=penOf(canvas);
 pen.translate(canvas.width/2,canvas.height/2);pen.rotate(quarters*Math.PI/2);pen.drawImage(source,-source.width/2,-source.height/2);return canvas;
}
function small(source:HTMLCanvasElement,box:number[],side:number){
 const [x0,y0,x1,y1]=box,scale=side/Math.max(x1-x0,y1-y0),canvas=canvasOf((x1-x0)*scale,(y1-y0)*scale),pen=penOf(canvas);pen.drawImage(source,x0,y0,x1-x0,y1-y0,0,0,canvas.width,canvas.height);
 return {data:pen.getImageData(0,0,canvas.width,canvas.height).data,width:canvas.width,height:canvas.height};
}
const solidOf=({data,width,height}:{data:Uint8ClampedArray;width:number;height:number})=>{const solid=new Uint8Array(width*height);for(let i=0;i<solid.length;i++)solid[i]=data[i*4+3]>127?1:0;return solid;};
function read(photo:ShotPhoto,reply:Reply,known?:Pick<CutShot,'tilt'|'guess'|'labels'|'gone'>):CutShot|null{
 if(!reply.box)return null;const {width,height}=photo,cut=canvasOf(width,height),image=new ImageData(new Uint8ClampedArray(reply.pixels),width,height);penOf(cut).putImageData(image,0,0);
 const [x0,y0,x1,y1]=reply.box;if((x1-x0)*(y1-y0)<width*height*.012)return null;
 // Món chạm mép ảnh nhiều nghĩa là chụp thiếu một góc.
 const data=image.data,touch=(count:number,at:(i:number)=>number)=>{let n=0;for(let i=0;i<count;i++)if(data[at(i)*4+3]>127)n++;return n/count;};
 const edge=Math.max(touch(width,i=>i),touch(width,i=>(height-1)*width+i),touch(height,i=>i*width),touch(height,i=>i*width+width-1));
 const view=small(cut,reply.box,110),colour=mainColour(view.data) as CutColour|null;
 return {photo,cut,logits:reply.logits,box:reply.box,colour,twoPart:twoPart(view.data,view.width,view.height),edge,...(known||{guess:reply.guess,labels:reply.labels,tilt:0})};
}
/** Nhóm lớn mà bộ đoán nghiêng về nhất; giày, mũ và túi là đồ không treo. */
const topOf=(shot:CutShot)=>{const best=shot.labels.reduce((most,label,index)=>shot.guess[index]>shot.guess[most]?index:most,0);return ['shoes','hat','bag'].includes(shot.labels[best])?'flat':shot.labels[best];};
/** Độ nghiêng chỉ xét với quần áo; giày và túi hay chụp chéo nên giữ nguyên dáng. */
function tiltOf(shot:CutShot){
 if(topOf(shot)==='flat')return 0;
 const view=small(shot.cut,shot.box,96);return straighten(solidOf(view),view.width,view.height) as number;
}
/** Cùng cách tính lưới nét tô với bộ tính toán (scripts/garment-cutter/mask.c). */
const gridOf=(width:number,height:number)=>{const k=Math.min(1,360/Math.max(width,height));return {columns:Math.max(1,Math.floor(width*k+.5)),rows:Math.max(1,Math.floor(height*k+.5))};};
/** Xoay cả ảnh gốc, món đã cắt và kết quả thô, để nét tô sau đó vẫn khớp. */
export function turnShot(shot:CutShot,quarters=1):CutShot{
 let {box,gone}=shot,raw=new Float32Array(shot.logits),{width,height}=shot.photo;const side=Math.round(Math.sqrt(raw.length));
 for(let n=0;n<quarters;n++){const next=new Float32Array(raw.length);for(let y=0;y<side;y++)for(let x=0;x<side;x++)next[x*side+side-1-y]=raw[y*side+x];raw=next;if(gone){const {columns,rows}=gridOf(width,height);gone=gone.length===columns*rows?turnCells(gone,columns,rows) as Uint8Array:undefined;}box=[height-box[3],box[0],height-box[1],box[2]];[width,height]=[height,width];}
 const canvas=turned(shot.photo.canvas,quarters);return {...shot,photo:{canvas,width:canvas.width,height:canvas.height},cut:turned(shot.cut,quarters),logits:raw.buffer,box,gone,tilt:0};
}

/** Tách nền một ảnh; trả về null khi không thấy rõ món nào. */
export async function cutShot(photo:ShotPhoto):Promise<CutShot|null>{
 const pixels=pixelsOf(photo.canvas);let shot=read(photo,await ask<Reply>({type:'cut',width:photo.width,height:photo.height,pixels},[pixels]));if(!shot)return null;
 // Ảnh nằm ngang: xoay lại rồi đoán loại đồ thêm lần nữa, vì bộ đoán quen nhìn món đang đứng.
 const quarters=turnNeeded(shot.guess,shot.labels) as number;
 if(quarters){shot=turnShot(shot,quarters);const data=pixelsOf(shot.cut);shot.guess=(await ask<Reply>({type:'name',width:shot.cut.width,height:shot.cut.height,pixels:data},[data])).guess;}
 // Áo chụp lúc đang treo: bỏ luôn cái móc còn dính ở cổ.
 if(topOf(shot)!=='flat'){const {columns,rows}=await shotGrid(shot.photo),view=canvasOf(columns,rows);penOf(view).drawImage(shot.cut,0,0,columns,rows);const hook=hangerHook(solidOf({data:penOf(view).getImageData(0,0,columns,rows).data,width:columns,height:rows}),columns,rows) as Uint8Array|null;if(hook)shot=await recut({...shot,gone:hook},new Uint8Array(hook.length))||shot;}
 shot.tilt=tiltOf(shot);return shot;
}
/** Tách một người khỏi nền: không xoay, không gỡ móc như khi chụp riêng một món. */
export async function cutWhole(photo:ShotPhoto):Promise<CutShot|null>{const pixels=pixelsOf(photo.canvas);return read(photo,await ask<Reply>({type:'cut',width:photo.width,height:photo.height,pixels},[pixels]));}
export const shotGrid=(photo:ShotPhoto)=>ask<{columns:number;rows:number}>({type:'grid',width:photo.width,height:photo.height});
/** Chỉnh lại theo nét tô: 1 là giữ lại, 2 là xoá bớt. */
export async function recut(shot:CutShot,strokes:Uint8Array):Promise<CutShot|null>{
 const pixels=pixelsOf(shot.photo.canvas),drawn=(overGone(strokes,shot.gone) as Uint8Array<ArrayBuffer>).buffer,logits=shot.logits.slice(0),reply=await ask<Reply>({type:'cut',width:shot.photo.width,height:shot.photo.height,pixels,logits,strokes:drawn},[pixels,logits,drawn]);
 return read(shot.photo,reply,{tilt:shot.tilt,guess:shot.guess,labels:shot.labels,gone:shot.gone});
}
/** Món đã xoay thẳng và cắt sát, cạnh dài tối đa 900 điểm ảnh. */
export function trimmed(shot:CutShot,most=KEEP):HTMLCanvasElement{
 const [x0,y0,x1,y1]=shot.box,angle=shot.tilt*Math.PI/180;let source=shot.cut,[a,b,c,d]=shot.box;
 if(angle){
  const side=Math.ceil(Math.hypot(x1-x0,y1-y0))+8,canvas=canvasOf(side,side),pen=penOf(canvas);pen.translate(side/2,side/2);pen.rotate(angle);pen.drawImage(shot.cut,x0,y0,x1-x0,y1-y0,-(x1-x0)/2,-(y1-y0)/2,x1-x0,y1-y0);
  const {data}=pen.getImageData(0,0,side,side);a=side;b=side;c=0;d=0;for(let y=0;y<side;y++)for(let x=0;x<side;x++)if(data[(y*side+x)*4+3]>40){if(x<a)a=x;if(x>=c)c=x+1;if(y<b)b=y;if(y>=d)d=y+1;}
  source=canvas;
 }
 const w=Math.max(1,c-a),h=Math.max(1,d-b),scale=Math.min(1,most/Math.max(w,h)),out=canvasOf(w*scale,h*scale);penOf(out).drawImage(source,a,b,w,h,0,0,out.width,out.height);return out;
}
const LIMIT=380_000;
/** Nén thành WebP giữ nền trong suốt. Trình duyệt không tự nén được thì nhờ bộ nén đi kèm. */
export async function packShot(canvas:HTMLCanvasElement):Promise<Blob>{
 for(const quality of [.84,.72,.58,.42]){
  let blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/webp',quality));
  if(blob?.type!=='image/webp'){const pixels=pixelsOf(canvas);blob=new Blob([(await ask<{bytes:ArrayBuffer}>({type:'encode',width:canvas.width,height:canvas.height,pixels,quality:quality*100},[pixels])).bytes],{type:'image/webp'});}
  if(blob.size<=LIMIT)return blob;
 }
 throw new Error('Ảnh này chưa thu gọn được. Thử chụp lại trên nền đơn giản hơn.');
}
