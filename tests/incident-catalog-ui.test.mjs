import test from 'node:test';
import {mkdir,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';

test('incident catalogue preserves filters, original guidance, help and explicit ticket navigation',async()=>{
 const root=new URL('../',import.meta.url),runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('incident-catalog-ui-',runtime));
 try{
  const hooks=dir+'/hooks.mjs',react=fileURLToPath(new URL('../node_modules/react/index.js',import.meta.url));await writeFile(hooks,`export * from ${JSON.stringify(react)};export const useRef=value=>({current:value});`);
  const outfile=dir+'/smoke.mjs';await build({entryPoints:[new URL('./incident-catalog-ui-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning',plugins:[{name:'controller-ref',setup(b){b.onResolve({filter:/^react$/},()=>({path:hooks}));}}]});
  const result=await promisify(execFile)(process.execPath,[outfile],{cwd:root,maxBuffer:1024*1024});console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});
