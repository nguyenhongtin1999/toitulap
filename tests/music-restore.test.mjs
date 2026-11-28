import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';

test('saved music reload survives partial native APIs, media failures and incomplete records',async()=>{
  const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});
  const dir=await mkdtemp(new URL('music-restore-',runtime));
  try {
    const out=dir+'/fixture.mjs';
    await build({entryPoints:[new URL('./music-restore-fixture.tsx',import.meta.url).pathname],outfile:out,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning',plugins:[{name:'test-account',setup(b){
      b.onResolve({filter:/account-provider$/},()=>({path:'account',namespace:'music-test'}));
      b.onLoad({filter:/.*/,namespace:'music-test'},()=>({contents:'export const useAccount=()=>({isMember:false,session:{kind:"guest"}});',loader:'js'}));
    }}]});
    for(const mode of ['missing','native-throws','native-unavailable','native-getter-throws','blob-url-denied','play-rejects','supported']){
      const result=await promisify(execFile)(process.execPath,[out,mode],{cwd:new URL('../',import.meta.url),timeout:20000,maxBuffer:1024*1024});
      assert.match(result.stdout,/Music restore passed/);console.log(result.stdout.trim());
    }
  } finally {await rm(dir,{recursive:true,force:true});}
});
