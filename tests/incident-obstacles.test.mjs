import test from 'node:test';
import {mkdir,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';

test('stalled stages retain the right case and offer reviewed writing without altering private work',async()=>{
 const root=new URL('../',import.meta.url),runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('incident-obstacles-',runtime));
 try{
  const hooks=dir+'/hooks.mjs',react=fileURLToPath(new URL('../node_modules/react/index.js',import.meta.url));
  await writeFile(hooks,`export * from ${JSON.stringify(react)};
let values=[],index=0;export function __resetHooks(){values=[];index=0;}export function __beginRender(){index=0;}
export const useState=initial=>{const i=index++;if(!(i in values))values[i]=typeof initial==='function'?initial():initial;return[values[i],value=>{values[i]=typeof value==='function'?value(values[i]):value;}];};
export const useEffect=()=>{};export const useRef=initial=>{const i=index++;if(!(i in values))values[i]={current:initial};return values[i];};`);
  const outfile=dir+'/smoke.mjs';await build({entryPoints:[new URL('./incident-obstacles-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning',plugins:[{name:'obstacle-controller',setup(b){b.onResolve({filter:/^react$/},()=>({path:hooks}));}}]});
  const result=await promisify(execFile)(process.execPath,[outfile],{cwd:root,maxBuffer:1024*1024});console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});
