// Tách nền ảnh món đồ của trang Mặc gì. Chạy trọn trong máy người dùng, chỉ đọc mấy tệp nằm cạnh nó và không gửi ảnh đi đâu.
// Mã nguồn C của phần tính toán và cách dựng lại: scripts/garment-cutter.
'use strict';
const SIMD=new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,253,98,11]);
const file=async name=>{const reply=await fetch(new URL(name,self.location.href));if(!reply.ok)throw new Error('load '+name);return reply.arrayBuffer();};
let opening=null,encoding=null;

/** Bộ nhớ của máy tính có thể nới ra sau mỗi lần xin chỗ, nên lúc nào cần mới lấy khung nhìn. */
function room(api,bytes){const at=api.alloc(bytes);if(!at)throw new Error('memory');return at;}
const put=(api,data)=>{const at=room(api,data.byteLength);new Uint8Array(api.memory.buffer).set(data,at);return at;};

/** Một mạng: tiêu đề JSON, danh sách phép tính, tỉ lệ, trọng số 8 bit. */
function load(api,buffer){
 const size=new DataView(buffer).getUint32(0,true),info=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,size)));let at=4+size;
 const next=bytes=>{const place=put(api,new Uint8Array(buffer,at,bytes));at+=bytes;return place;};
 const steps=next(info.steps*48),scales=next(info.scales*4),weights=next(info.weights),spectrum=room(api,info.spectrum*4);
 api.prepare(steps,info.steps,weights,scales,spectrum);
 return {info,run(fill){
  const tensors=room(api,info.tensors*4),a=room(api,36*24*info.maxIn*4),b=room(api,36*24*(info.maxOut+3)*4+1024);
  fill(tensors+info.input*4);api.run(steps,info.steps,scales,spectrum,tensors,a,b,weights);
  return new Float32Array(api.memory.buffer,tensors+info.output*4,info.shape.reduce((x,y)=>x*y,1)).slice();
 }};
}

const open=()=>opening||(opening=(async()=>{
 const [code,mask,kind]=await Promise.all([file(WebAssembly.validate(SIMD)?'engine-simd-1.wasm':'engine-1.wasm'),file('mask-1.bin'),file('kind-1.bin')]);
 const api=(await WebAssembly.instantiate(code,{})).instance.exports,nets={mask:load(api,mask),kind:load(api,kind)};
 return {api,...nets,base:api.mark()};
})().catch(error=>{opening=null;throw error;}));

/** Tách nền một ảnh. Có sẵn kết quả thô của mạng (`logits`) thì chỉ chỉnh lại mặt nạ theo nét người dùng tô. */
async function cut({width,height,pixels,logits,strokes}){
 const {api,mask,kind,base}=await open();api.release(base);
 const image=put(api,new Uint8Array(pixels)),alpha=room(api,width*height),side=mask.info.size;let raw=logits&&new Float32Array(logits);
 if(!raw){const keep=api.mark();raw=mask.run(input=>api.feed(image,width,height,input,side));api.release(keep);}
 const rawAt=put(api,new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength)),drawn=strokes?put(api,new Uint8Array(strokes)):0;
 api.matte(image,width,height,rawAt,mask.info.shape[2],alpha,drawn);api.clean(image,alpha,width,height);
 const corner=room(api,16);let found=0;
 const guess=kind.run(input=>{found=api.crop(image,width,height,input,kind.info.size,corner);});
 const box=[...new Int32Array(api.memory.buffer,corner,4)],result=new Uint8Array(api.memory.buffer,image,width*height*4).slice().buffer;
 return {pixels:result,logits:raw.buffer,box:found?box:null,guess:[...guess],labels:kind.info.labels};
}
/** Đoán lại loại đồ sau khi xoay ảnh. */
async function name({width,height,pixels}){
 const {api,kind,base}=await open();api.release(base);const image=put(api,new Uint8Array(pixels)),corner=room(api,16);
 const guess=kind.run(input=>{api.crop(image,width,height,input,kind.info.size,corner);});return {guess:[...guess],labels:kind.info.labels};
}
/** Safari chưa tự lưu được ảnh WebP còn nền trong suốt, nên dùng bộ nén riêng. */
async function encode({width,height,pixels,quality}){
 encoding||=file('webp-1.wasm').then(code=>WebAssembly.instantiate(code,{})).then(made=>made.instance.exports);
 const api=await encoding,at=api.alloc(width*height*4);if(!at)throw new Error('memory');new Uint8Array(api.memory.buffer).set(new Uint8Array(pixels),at);
 const out=api.encode(at,width,height,quality),size=out?api.size():0,bytes=out?new Uint8Array(api.memory.buffer,out,size).slice().buffer:null;api.release(at);if(out)api.release(out);
 if(!bytes)throw new Error('encode');return {bytes};
}
/** Lưới để ghi nét tô của người dùng: cùng tỉ lệ với ảnh, cạnh dài 360 ô. */
async function grid({width,height}){const {api}=await open(),packed=api.grid(width,height);return {columns:packed>>>16,rows:packed&65535};}

const WORK={open:async()=>{await open();return {};},cut,name,encode,grid};
self.onmessage=async({data})=>{
 try{const result=await WORK[data.type](data),moved=['pixels','logits','bytes'].flatMap(key=>result[key]?[result[key]]:[]);self.postMessage({id:data.id,ok:true,...result},moved);}
 catch(error){self.postMessage({id:data.id,ok:false,message:String(error&&error.message||error)});}
};
