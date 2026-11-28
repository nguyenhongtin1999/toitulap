import test from 'node:test';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
test('real connected UI creates only confirmed records, preserves failed drafts and returns to the exact source',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('wardrobe-upgrade-ui-',runtime));try{const file=dir+'/smoke.mjs';await build({entryPoints:[new URL('./wardrobe-upgrade-ui-smoke.tsx',import.meta.url).pathname],outfile:file,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',sourcemap:'inline',loader:{'.css':'empty'},logLevel:'warning',plugins:[{name:'test-providers-only',setup(b){b.onResolve({filter:/^\.\/(life-workspace|account-provider|collection-save|laundry-machine-model)$/},()=>({path:new URL('./wardrobe-care-ui-fixture.tsx',import.meta.url).pathname}));}}]});const result=await promisify(execFile)(process.execPath,['--enable-source-maps',file],{cwd:new URL('../',import.meta.url),timeout:30000,maxBuffer:2*1024*1024});console.log(result.stdout.trim());}finally{await rm(dir,{recursive:true,force:true});}
});
