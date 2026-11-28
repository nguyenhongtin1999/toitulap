import test from 'node:test';
import {mkdir,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';

test('incident reminders survive detours and repeated calendar handoffs reopen the same saved record',async()=>{
 const root=new URL('../',import.meta.url),runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('incident-reminders-',runtime));
 try{
  const hooks=dir+'/hooks.mjs',activity=dir+'/activity.mjs',react=fileURLToPath(new URL('../node_modules/react/index.js',import.meta.url));
  await writeFile(hooks,`export * from ${JSON.stringify(react)};let values=[],index=0,effects=[];export function __resetHooks(){values=[];index=0;effects=[];}export function __beginRender(){index=0;}export function __flushEffects(){const queued=effects;effects=[];for(const effect of queued)effect();}export const useState=initial=>{const i=index++;if(!(i in values))values[i]=typeof initial==='function'?initial():initial;return[values[i],value=>{values[i]=typeof value==='function'?value(values[i]):value;}];};export const useRef=initial=>{const i=index++;if(!(i in values))values[i]={current:initial};return values[i];};export const useEffect=(effect,deps)=>{const i=index++,before=values[i];values[i]=deps;if(!before||!deps||deps.some((value,n)=>!Object.is(value,before[n])))effects.push(effect);};`);
  await writeFile(activity,`export const useActivityIndex=()=>({rows:[],dates:new Set(),ready:true,error:''});export const JournalWorkspace=()=>null;export const DayActivityRecap=()=>null;`);
  const outfile=dir+'/smoke.mjs';await build({entryPoints:[new URL('./incident-reminders-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning',plugins:[{name:'calendar-controller',setup(b){b.onResolve({filter:/^react$/},()=>({path:hooks}));b.onResolve({filter:/^\.\/life-workspace$/},()=>({path:fileURLToPath(new URL('./reminder-life-fixture.tsx',import.meta.url))}));b.onResolve({filter:/^\.\/day-activity$/},()=>({path:activity}));}}]});
  const result=await promisify(execFile)(process.execPath,[outfile],{cwd:root,maxBuffer:1024*1024});console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});
