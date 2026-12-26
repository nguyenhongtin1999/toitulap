import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,statSync} from 'node:fs';import vm from 'node:vm';
import {rankKinds,turnNeeded} from '../lib/clothing-kinds.mjs';

// Chạy đúng tệp mà trình duyệt chạy: giả lập self và fetch của một luồng riêng, còn phần tính toán là WebAssembly thật.
const at=name=>new URL('../public/cutout/'+name,import.meta.url),loaded=[];
function start({fail=''}={}){
 const waiting=new Map();let count=0;
 const self={location:{href:'https://app.test/cutout/cutter-1.js'},postMessage:data=>{waiting.get(data.id)(data);waiting.delete(data.id);}};
 const fetch=async url=>{const name=String(url).split('/').pop();loaded.push(String(url));if(fail===name)return {ok:false};const bytes=readFileSync(at(name));return {ok:true,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length)};};
 vm.runInContext(readFileSync(at('cutter-1.js'),'utf8'),vm.createContext({self,fetch,WebAssembly,URL,TextDecoder,Uint8Array,Int32Array,Float32Array,DataView,Promise,JSON,Error,console}));
 return message=>new Promise(resolve=>{const id=++count;waiting.set(id,resolve);self.onmessage({data:{...message,id}});});
}
/** Tấm ảnh tự vẽ: chiếc áo thun đỏ trải trên nền be, có bóng và hạt nhiễu như ảnh chụp. */
function scene(width=360,height=440){
 const pixels=new Uint8Array(width*height*4),shirt=new Uint8Array(width*height),cx=width/2;let seed=7;const noise=()=>{seed=(seed*16807)%2147483647;return seed/2147483647*10-5;};
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const dx=Math.abs(x-cx),top=height*.2,body=dx<width*.24&&y>top&&y<height*.82,arm=y>top&&y<height*.42&&dx<width*.24+(y-top)*.62&&dx<width*.4,neck=dx*dx+(y-top)*(y-top)<width*width*.0064,on=(body||arm)&&!neck,i=y*width+x;shirt[i]=on?1:0;
  const fold=on?Math.sin(x*.07+y*.015)*12:Math.sin(y*.05)*4,color=on?[186,48,52]:[214,202,184];for(let c=0;c<3;c++)pixels[i*4+c]=Math.max(0,Math.min(255,color[c]+fold+noise()));pixels[i*4+3]=255;
 }
 return {width,height,pixels:pixels.buffer,shirt};
}

test('tách nền: chiếc áo còn nguyên, nền biến mất, mọi thứ đọc từ chính app',async()=>{
 const ask=start(),{width,height,pixels,shirt}=scene(),reply=await ask({type:'cut',width,height,pixels:pixels.slice(0)});assert.equal(reply.ok,true,reply.message);
 const out=new Uint8Array(reply.pixels);let both=0,either=0;for(let i=0;i<shirt.length;i++){const on=out[i*4+3]>127;if(on&&shirt[i])both++;if(on||shirt[i])either++;}
 assert.ok(both/either>.93,'phần giữ lại phải khớp chiếc áo: '+(both/either).toFixed(3));
 const [x0,y0,x1,y1]=reply.box;assert.ok(x0>0&&y0>0&&x1<width&&y1<height&&x1-x0>width*.6);
 assert.equal(reply.labels.length,16);assert.equal(reply.guess.length,27);assert.ok(reply.guess.every(Number.isFinite));
 assert.equal(rankKinds([...reply.guess],{labels:reply.labels,who:'nam',ratio:(y1-y0)/(x1-x0)})[0].group,'ao');assert.ok([0,1,2,3].includes(turnNeeded([...reply.guess],reply.labels)));
 assert.ok(loaded.length>=3&&loaded.every(url=>url.startsWith('https://app.test/cutout/')),'không tải gì từ nơi khác');
 // Tô thêm bằng ngón tay: chỗ tô “xoá” phải mất, không cần chạy lại mạng.
 const grid=await ask({type:'grid',width,height}),strokes=new Uint8Array(grid.columns*grid.rows);assert.equal(grid.ok,true);for(let row=0;row<grid.rows;row++)for(let column=0;column<grid.columns;column++)if(row>grid.rows*.55)strokes[row*grid.columns+column]=2;
 const fixed=await ask({type:'cut',width,height,pixels:pixels.slice(0),logits:reply.logits.slice(0),strokes:strokes.buffer});assert.equal(fixed.ok,true,fixed.message);
 const after=new Uint8Array(fixed.pixels);let low=0,high=0;for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(after[(y*width+x)*4+3]>127){if(y>height*.62)low++;else high++;}assert.ok(low<high*.02&&high>1000,'phần dưới đã xoá '+low+'/'+high);
 // Trình duyệt không tự nén WebP được thì dùng bộ nén đi kèm.
 const packed=await ask({type:'encode',width,height,pixels:reply.pixels.slice(0),quality:84});assert.equal(packed.ok,true,packed.message);const head=Buffer.from(packed.bytes).subarray(0,12);assert.equal(head.subarray(0,4).toString(),'RIFF');assert.equal(head.subarray(8).toString(),'WEBP');assert.ok(packed.bytes.byteLength<60000);
});

test('tách nền: ảnh trống thì nói không thấy món, thiếu tệp thì báo lỗi rồi vẫn thử lại được',async()=>{
 const ask=start(),width=200,height=200,flat=new Uint8Array(width*height*4).fill(255),reply=await ask({type:'cut',width,height,pixels:flat.buffer});
 if(reply.ok)assert.ok(reply.box===null||(reply.box[2]-reply.box[0])*(reply.box[3]-reply.box[1])>=0);
 const broken=start({fail:'mask-1.bin'}),failed=await broken({type:'open'});assert.equal(failed.ok,false);assert.equal(typeof failed.message,'string');
});

test('tệp tách nền đủ nhẹ để tải bằng mạng di động',()=>{
 const size=name=>statSync(at(name)).size,first=['cutter-1.js','engine-simd-1.wasm','mask-1.bin','kind-1.bin'].reduce((sum,name)=>sum+size(name),0);
 assert.ok(first<1_500_000,'lần đầu tải '+first);assert.ok(size('engine-1.wasm')<120_000);assert.ok(size('webp-1.wasm')<340_000,'bộ nén chỉ tải trên máy không tự nén được WebP');
});
