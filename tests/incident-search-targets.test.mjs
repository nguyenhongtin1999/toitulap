import test from 'node:test';
import {mkdir,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';

test('search opens the exact public stage or obstacle after route restoration and cancels stale arrivals',async()=>{
 const root=new URL('../',import.meta.url),runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('incident-search-targets-',runtime));
 try{
  const hooks=dir+'/hooks.mjs',react=fileURLToPath(new URL('../node_modules/react/index.js',import.meta.url));
  await writeFile(hooks,`export * from ${JSON.stringify(react)};
let values=[],index=0,effects=[];
export function __unmount(){for(const value of values)if(value?.effect)value.cleanup?.();effects=[];}
export function __resetHooks(){__unmount();values=[];index=0;}
export function __beginRender(){index=0;}
export function __flushEffects(){const queued=effects;effects=[];for(const fn of queued)fn();}
export function __replayEffects(){for(const value of values)if(value?.effect){value.cleanup?.();value.cleanup=value.run();}}
export const useState=initial=>{const i=index++;if(!(i in values))values[i]=typeof initial==='function'?initial():initial;return[values[i],value=>{values[i]=typeof value==='function'?value(values[i]):value;}];};
export const useRef=initial=>{const i=index++;if(!(i in values))values[i]={current:initial};return values[i];};
export const useEffect=(run,deps)=>{const i=index++,before=values[i];if(!before||!deps||deps.some((value,n)=>!Object.is(value,before.deps?.[n]))){const entry={effect:true,run,deps,cleanup:undefined};values[i]=entry;effects.push(()=>{before?.cleanup?.();entry.cleanup=run();});}};
`);
  const outfile=dir+'/smoke.mjs';await build({entryPoints:[new URL('./incident-search-targets-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning',plugins:[{name:'search-target-controller',setup(b){b.onResolve({filter:/^react$/},()=>({path:hooks}));}}]});
  const result=await promisify(execFile)(process.execPath,[outfile],{cwd:root,maxBuffer:1024*1024});console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});
