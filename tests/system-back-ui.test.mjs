import test from 'node:test';
import {mkdir,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';

test('the real left-edge gesture controller cancels stale, interrupted and multi-touch actions and closes a modal before a page',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('system-back-ui-',runtime));
 try{
  const react=fileURLToPath(new URL('../node_modules/react/index.js',import.meta.url)),hooks=dir+'/hooks.mjs';
  await writeFile(hooks,`export * from ${JSON.stringify(react)};
export const useRef=value=>{const f=globalThis.__backHarness,i=f.index++;return f.refs[i]??(f.refs[i]={current:value});};
export const useEffect=effect=>globalThis.__backHarness.effects.push(effect);`);
  const outfile=dir+'/smoke.mjs';await build({entryPoints:[new URL('./system-back-ui-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning',plugins:[{name:'back-controller',setup(b){b.onResolve({filter:/^react$/},()=>({path:hooks}));}}]});
  const result=await promisify(execFile)(process.execPath,[outfile],{cwd:new URL('../',import.meta.url),maxBuffer:1024*1024});console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});
