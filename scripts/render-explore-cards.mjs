// Vẽ sẵn ảnh hiện dưới link của từng món (1200×630) vào public/explore-cards, bằng đúng phần vẽ thẻ chia sẻ của app (lib/explore-card.ts).
// Chạy tay khi thêm món mới hoặc đổi mặt thẻ: node scripts/render-explore-cards.mjs [tên link, tên link…]. Cần Chrome trên máy; đặt biến CHROME nếu không ở chỗ quen.
// Bài Cẩm nang và Thư viện dùng chung ảnh theo chủ đề. Không truyền tên nào thì vẽ lại tất cả.
import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {extname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {coverNames} from './lib/explore-page.ts';

const root=fileURLToPath(new URL('..',import.meta.url)),out=join(root,'public/explore-cards'),asked=process.argv.slice(2),names=coverNames().filter(name=>!asked.length||asked.includes(name));
const chrome=[process.env.CHROME,'/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(path=>path&&existsSync(path));
if(!chrome)throw new Error('Không thấy Chrome. Đặt biến CHROME trỏ tới tệp chạy.');
if(!names.length)throw new Error('Không có tên nào khớp.');
const code=await build({stdin:{contents:`
import {drawShareCard,CARD_SIZES} from './lib/explore-card.ts';import {entryShare} from './lib/explore-share.ts';import {LINKS} from './content/explore-links.ts';import {LIBRARY_LOOK} from './lib/explore-search.ts';
const names=${JSON.stringify(names)},topics={home:['Nhà cửa, từng bước','/library-art/nha-cua.webp'],money:['Tiền bạc, từng bước','/library-art/tai-chinh.webp'],meal:['Bữa ăn, từng bước','/library-art/nau-an.webp'],share:['Nói chuyện khó, từng bước','/explore-topics/share.webp'],work:['Đi làm, từng bước','/explore-topics/work.webp'],health:['Sức khoẻ, từng bước','/library-art/suc-khoe.webp'],rhythm:['Kỹ năng mới, từng bước','/library-art/nang-suat.webp'],first:['Việc lần đầu, từng bước','/library-art/ky-nang.webp']};
const specOf=name=>{
 if(name.startsWith('tung-buoc-')){const [title,art]=topics[name.slice(10)];return {id:name,title,note:'Cẩm nang, làm trong vài phút',tone:name.slice(10),art,cover:{kind:'lead',text:''}};}
 if(name.startsWith('doc-ky-')){const [topic,look]=Object.entries(LIBRARY_LOOK).find(([,item])=>item.tone===name.slice(7));return {id:name,title:'Đọc kỹ về '+topic.toLocaleLowerCase('vi-VN'),note:'Thư viện, vài phút một bài',tone:look.tone,art:look.art,cover:{kind:'lead',text:''}};}
 return entryShare(LINKS[name],'2027-01-01');
};
const face=(family,file,weight)=>new FontFace(family,'url(/fonts/'+file+'.woff2)',{weight});
(async()=>{
 for(const font of await Promise.all([face('Dela Gothic One','dela-gothic-one-vietnamese','400').load(),face('Geist','geist-52306abf','100 900').load()]))document.fonts.add(font);
 const result={};
 for(const name of names){const spec=specOf(name),art=new Image();art.src=spec.art;await art.decode();const canvas=document.createElement('canvas');[canvas.width,canvas.height]=CARD_SIZES.link;drawShareCard(canvas.getContext('2d'),spec,'link',art,'');result[name]=canvas.toDataURL('image/jpeg',.72).split(',')[1];}
 await fetch('/xong',{method:'POST',body:JSON.stringify(result)});
})().catch(error=>fetch('/loi',{method:'POST',body:String(error&&error.stack||error)}));`,resolveDir:root,loader:'ts'},bundle:true,format:'iife',write:false,logLevel:'error'});
const css=`@font-face{font-family:Geist;font-weight:100 900;src:url(/fonts/geist-52306abf.woff2) format("woff2");unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB}@font-face{font-family:Geist;font-weight:100 900;src:url(/fonts/geist-98bbbccb.woff2) format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}@font-face{font-family:"Dela Gothic One";src:url(/fonts/dela-gothic-one-vietnamese.woff2) format("woff2");unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB}@font-face{font-family:"Dela Gothic One";src:url(/fonts/dela-gothic-one-latin.woff2) format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}`;
const page=`<!doctype html><meta charset="utf-8"><style>${css}</style><p style="font-family:'Dela Gothic One'">Vẽ thẻ ăâđêôơư 0123456789½</p><p style="font-family:Geist">Vẽ thẻ ăâđêôơư <b>đậm</b></p><script src="/ve.js"></script>`;
const profile=await mkdtemp(join(tmpdir(),'the-'));let browser;
try{
 const drawn=await new Promise((resolve,reject)=>{
  const types={'.webp':'image/webp','.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg'};
  const server=createServer(async(request,response)=>{
   const path=new URL(request.url,'http://localhost').pathname;
   if(request.method==='POST'){let body='';for await(const part of request)body+=part;response.end();server.close();return path==='/xong'?resolve(JSON.parse(body)):reject(new Error(body));}
   if(path==='/')return response.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(page);
   if(path==='/ve.js')return response.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8'}).end(code.outputFiles[0].text);
   try{const file=join(root,'public',decodeURIComponent(path));if(!file.startsWith(join(root,'public')))throw new Error('ngoài thư mục');const data=await readFile(file);response.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'}).end(data);}catch{response.writeHead(404).end();}
  });
  server.listen(0,'127.0.0.1',()=>{browser=spawn(chrome,['--headless=new','--no-sandbox','--disable-gpu','--force-color-profile=srgb',`--user-data-dir=${profile}`,`http://127.0.0.1:${server.address().port}/`],{stdio:'ignore'});browser.on('error',reject);});
  setTimeout(()=>reject(new Error('Chrome không trả lời sau 3 phút.')),180_000).unref();
 });
 await mkdir(out,{recursive:true});let bytes=0;
 for(const [name,data] of Object.entries(drawn)){const image=Buffer.from(data,'base64');bytes+=image.length;await writeFile(join(out,name+'.jpg'),image);}
 console.log(`Đã vẽ ${Object.keys(drawn).length} ảnh vào public/explore-cards, trung bình ${Math.round(bytes/Object.keys(drawn).length/1024)} KB.`);
}finally{browser?.kill();await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200}).catch(()=>{});}
