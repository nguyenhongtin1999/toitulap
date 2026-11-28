import test from 'node:test';
import {mkdir,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';

test('old Wallet records reopen safely without changing local or account data',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('wallet-repair-',runtime));
 try{
  const account=dir+'/account.mjs',file=dir+'/smoke.mjs';await writeFile(account,'export const useAccount=()=>globalThis.__walletTestAccount;');
  await build({entryPoints:[new URL('./wallet-repair-ui-smoke.tsx',import.meta.url).pathname],outfile:file,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning',plugins:[{name:'account-boundary',setup(b){b.onResolve({filter:/(^|\/)account-provider$/},args=>args.importer.endsWith('/life-workspace.tsx')?{path:account}:undefined);}}]});
  const result=await promisify(execFile)(process.execPath,[file],{cwd:new URL('../',import.meta.url),maxBuffer:1024*1024});console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});
