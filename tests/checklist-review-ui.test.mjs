import test from 'node:test';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';

test('Checklist renders distinct outcomes and history, and opens exact tools only after user clicks',async()=>{
 const root=new URL('../',import.meta.url),runtime=new URL('../.sites-runtime/',import.meta.url);
 await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('checklist-review-ui-',runtime));
 try{
  const outfile=dir+'/smoke.mjs';
  await build({entryPoints:[new URL('./checklist-review-ui-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning'});
  const result=await promisify(execFile)(process.execPath,[outfile],{cwd:root,maxBuffer:2*1024*1024});console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});
