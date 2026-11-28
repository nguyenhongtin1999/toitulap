import test from 'node:test';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';

test('shared headers hide redundant Back, retain centered titles and expose profile and incident controls in both themes',async()=>{
 const root=new URL('../',import.meta.url),runtime=new URL('../.sites-runtime/',import.meta.url);
 await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('app-header-test-',runtime));
 try{
  const outfile=dir+'/smoke.mjs';
  await build({entryPoints:[new URL('./app-header-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning'});
  const result=await promisify(execFile)(process.execPath,[outfile],{cwd:root,maxBuffer:1024*1024});
  console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});
