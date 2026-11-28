import test from 'node:test';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
test('T11/T12/T17/T19/T24: actual care UI preserves failed forms and isolates exact sources and owners',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('wardrobe-care-ui-',runtime));try{
  const file=dir+'/smoke.mjs';await build({entryPoints:[new URL('./wardrobe-care-ui-smoke.tsx',import.meta.url).pathname],outfile:file,sourcemap:'inline',bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',loader:{'.css':'empty'},logLevel:'warning',plugins:[{name:'test-provider-boundary',setup(b){b.onResolve({filter:/^\.\/(life-workspace|account-provider|collection-save)$/},()=>({path:new URL('./wardrobe-care-ui-fixture.tsx',import.meta.url).pathname}));}}]});const result=await promisify(execFile)(process.execPath,['--enable-source-maps',file],{cwd:new URL('../',import.meta.url),maxBuffer:2*1024*1024});console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});
