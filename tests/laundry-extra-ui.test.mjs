import test from 'node:test';
import {mkdir,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
test('new Laundry controls, care gates and durable receipt lifecycle',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('laundry-extra-ui-',runtime));
 try{
  const react=fileURLToPath(new URL('../node_modules/react/index.js',import.meta.url)),hooks=dir+'/hooks.mjs',exports=dir+'/exports.mjs';
  await writeFile(hooks,`export * from ${JSON.stringify(react)};
export const useEffect=()=>{};
export const useId=()=> 'laundry-model-test';
export const useRef=value=>{const f=globalThis.__laundryExtra,i=f.ref++;return f.refs[i]??=( {current:value} );};
export const useState=value=>{const f=globalThis.__laundryExtra,i=f.index++;if(!Object.hasOwn(f.values,i))f.values[i]=typeof value==='function'?value():value;return [f.values[i],next=>{f.values[i]=typeof next==='function'?next(f.values[i]):next;}];};`);
  await writeFile(exports,`import {createElement as h} from ${JSON.stringify(react)};export const TextExport=({title,text})=>h('pre',{'data-export':title},text);`);
  const outfile=dir+'/smoke.mjs';
  await build({entryPoints:[new URL('./laundry-extra-ui-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',sourcemap:'inline',jsx:'automatic',logLevel:'warning',plugins:[{name:'controlled-extra-tools',setup(b){
   b.onResolve({filter:/node_modules\/react\/index\.js$/},a=>({path:a.path,external:true}));
   b.onResolve({filter:/^react$/},()=>({path:hooks}));
   b.onResolve({filter:/(^|\/)everyday-shared$/},()=>({path:exports}));
  }}]});
  const result=await promisify(execFile)(process.execPath,['--enable-source-maps',outfile],{cwd:new URL('../',import.meta.url),maxBuffer:1024*1024});console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});
