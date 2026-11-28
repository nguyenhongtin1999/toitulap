import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {build} from 'esbuild';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {pathToFileURL} from 'node:url';
const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const libraryDir=await mkdtemp(new URL('saved-source-groups-',runtime));
await build({entryPoints:[new URL('../lib/saved-library.ts',import.meta.url).pathname],outfile:libraryDir+'/library.mjs',bundle:true,format:'esm',platform:'node',packages:'external',logLevel:'warning'});
const {groupSavedLibrary,filterSavedLibrary}=await import(pathToFileURL(libraryDir+'/library.mjs').href);await rm(libraryDir,{recursive:true,force:true});
test('source shelves preserve sorted rows, independent files and local filtering',()=>{const rows=[{key:'1',app:'meal',title:'A'},{key:'2',app:'',title:'B'},{key:'3',app:'meal',title:'C'}];const groups=groupSavedLibrary(rows);assert.deepEqual(groups.map(g=>[g.id,g.items.map(i=>i.key)]),[['meal',['1','3']],['personal',['2']]]);assert.deepEqual(filterSavedLibrary(rows,{app:'personal'}).map(r=>r.key),['2']);});
test('real React saved library uses native components and preserves source actions',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('saved-content-test-',runtime));
 try{const file=dir+'/smoke.mjs';await build({entryPoints:[new URL('./saved-content-ui-smoke.tsx',import.meta.url).pathname],outfile:file,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning',plugins:[{name:'next-image-in-node',setup(b){b.onResolve({filter:/^next\/image$/},()=>({path:'image',namespace:'test-image'}));b.onLoad({filter:/.*/,namespace:'test-image'},()=>({resolveDir:new URL('../',import.meta.url).pathname,contents:"import {createElement} from 'react';export default function Image(p){return createElement('img',p);}"}));}}]});const result=await promisify(execFile)(process.execPath,[file],{maxBuffer:2e6});console.log(result.stdout.trim());}finally{await rm(dir,{recursive:true,force:true});}
});
