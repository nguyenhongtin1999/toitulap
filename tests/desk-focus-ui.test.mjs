import test from 'node:test';
import {mkdir,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
test('real desk, House handoffs, Focus UI and device hook preserve explicit choices',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('desk-focus-ui-',runtime));
 try{const hooks=dir+'/hooks.mjs',react=fileURLToPath(new URL('../node_modules/react/index.js',import.meta.url));await writeFile(hooks,`export * from ${JSON.stringify(react)};
let values=[],index=0,effects=[];const changed=(a,b)=>!a||!b||a.length!==b.length||a.some((v,i)=>!Object.is(v,b[i]));
export function __resetHooks(){for(const v of values)if(v?.cleanup)v.cleanup();values=[];index=0;effects=[];}
export function __beginRender(){index=0;}export function __flushEffects(){const queue=effects;effects=[];for(const f of queue)f();}
export const useState=initial=>{const i=index++;if(!(i in values))values[i]=typeof initial==='function'?initial():initial;return[values[i],v=>{values[i]=typeof v==='function'?v(values[i]):v;}];};
export const useRef=initial=>{const i=index++;if(!(i in values))values[i]={current:initial};return values[i];};
export const useEffect=(effect,deps)=>{const i=index++,before=values[i];if(changed(before?.deps,deps)){effects.push(()=>{before?.cleanup?.();const cleanup=effect();values[i]={deps,cleanup};});}};
export const useMemo=(fn,deps)=>{const i=index++,before=values[i];if(!before||changed(before.deps,deps))values[i]={deps,value:fn()};return values[i].value;};export const useCallback=(fn,deps)=>useMemo(()=>fn,deps);`);
  const outfile=dir+'/smoke.mjs';await build({entryPoints:[new URL('./desk-focus-ui-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',alias:{'next/image':new URL('../node_modules/vinext/dist/shims/image.js',import.meta.url).pathname},jsx:'automatic',logLevel:'warning',plugins:[{name:'hooks',setup(b){b.onResolve({filter:/^react$/},()=>({path:hooks}));b.onResolve({filter:/^\.\/(life-workspace|account-provider)$/},()=>({path:new URL('./house-ui-fixture.tsx',import.meta.url).pathname}));}}]});
  const result=await promisify(execFile)(process.execPath,[outfile],{cwd:new URL('../',import.meta.url),maxBuffer:1024*1024});console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});
