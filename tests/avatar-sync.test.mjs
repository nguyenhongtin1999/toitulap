import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {mkdtemp,mkdir,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {sharedAvatarFor,authorAvatarURL} from '../lib/profile-avatar.ts';
test('avatar identity retains old private photos until changed and explicit removal never restores them',()=>{
 const id=crypto.randomUUID(),legacy='/api/account/avatar?id='+crypto.randomUUID();
 assert.equal(sharedAvatarFor(null,legacy).avatar,legacy);
 assert.equal(sharedAvatarFor({account_id:id,avatar_id:id,updated_at:4},legacy).avatar,'/api/community/media/'+id);
 assert.equal(sharedAvatarFor({account_id:id,avatar_id:null,avatar_updated_at:5,updated_at:5},legacy).avatar,'');
 assert.equal(authorAvatarURL('__proto__'),'');assert.equal(authorAvatarURL(id,4,true),'/api/community/avatars/'+id+'?v=4&preview=public');
});
test('real React keeps all own avatars synchronized without crossing accounts',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('avatar-test-',runtime));
 try{const file=dir+'/smoke.mjs';await build({entryPoints:[new URL('./avatar-sync-ui-smoke.tsx',import.meta.url).pathname],outfile:file,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning',plugins:[{name:'test-auth',setup(b){b.onResolve({filter:/firebase-client$/},()=>({path:'auth',namespace:'test-auth'}));b.onLoad({filter:/.*/,namespace:'test-auth'},()=>({contents:'export const browserAuth=async()=>null, observeIdentity=async()=>()=>{}, logoutIdentity=async()=>{}, authErrorMessage=e=>String(e);'}));}}]});const r=await promisify(execFile)(process.execPath,[file],{maxBuffer:2e6});console.log(r.stdout.trim());}finally{await rm(dir,{recursive:true,force:true});}
});
