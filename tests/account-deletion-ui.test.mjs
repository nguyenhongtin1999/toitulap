import test from 'node:test';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
test('account deletion UI binds confirmation to the displayed owner and blocks premature writes',async()=>{const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('delete-ui-',runtime));try{
 const hooks=dir+'/hooks.mjs',account=dir+'/account.mjs',auth=dir+'/auth.mjs',clean=dir+'/clean.mjs';
 await writeFile(hooks,'export const useState=initial=>globalThis.__deleteHooks.state(initial);export const useRef=initial=>globalThis.__deleteHooks.ref(initial);export const useEffect=()=>{};');
 await writeFile(account,'export const useAccount=()=>globalThis.__deleteAccount;');await writeFile(auth,'export const browserAuth=async()=>globalThis.__deleteAuth;export const logoutIdentity=async()=>{};');await writeFile(clean,'export const clearOwnedDeviceData=async()=>{};');
 const outfile=dir+'/test.mjs';await build({entryPoints:[new URL('./account-deletion-ui-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',plugins:[{name:'deletion-ui',setup(b){b.onResolve({filter:/^react$/},()=>({path:hooks}));b.onResolve({filter:/account-provider$/},()=>({path:account}));b.onResolve({filter:/firebase-client$/},()=>({path:auth}));b.onResolve({filter:/account-device-cleanup$/},()=>({path:clean}));}}]});const result=await promisify(execFile)(process.execPath,[outfile]);console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}});
