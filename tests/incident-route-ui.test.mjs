import test from 'node:test';
import {mkdir,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import {transform as transformCss} from 'lightningcss';
import {readFile} from 'node:fs/promises';

test('route shortcuts and next-stage controls open the selected case without changing records or drafts',async()=>{
 const root=new URL('../',import.meta.url),runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('incident-route-',runtime));
 try{
  const hooks=dir+'/hooks.mjs',react=fileURLToPath(new URL('../node_modules/react/index.js',import.meta.url));
  await writeFile(hooks,`export * from ${JSON.stringify(react)};
let values=[],index=0,effects=[];
export function __resetHooks(){values=[];index=0;effects=[];}
export function __beginRender(){index=0;}
export function __flushEffects(){const queued=effects;effects=[];for(const effect of queued)effect();}
export const useState=initial=>{const i=index++;if(!(i in values))values[i]=typeof initial==='function'?initial():initial;return[values[i],value=>{values[i]=typeof value==='function'?value(values[i]):value;}];};
export const useRef=initial=>{const i=index++;if(!(i in values))values[i]={current:initial};return values[i];};
export const useEffect=(effect,deps)=>{const i=index++,before=values[i];values[i]=deps;if(!before||!deps||deps.some((value,n)=>!Object.is(value,before[n])))effects.push(effect);};`);
  const outfile=dir+'/smoke.mjs';await build({entryPoints:[new URL('./incident-route-ui-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning',plugins:[{name:'controller-hooks',setup(b){b.onResolve({filter:/^react$/},()=>({path:hooks}));}}]});
  const result=await promisify(execFile)(process.execPath,[outfile],{cwd:root,maxBuffer:1024*1024});console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('route controls compile with Safari 16 CSS support',async()=>{
 const css=await readFile(new URL('../app/incident-life.css',import.meta.url));
 const result=transformCss({filename:'incident-life.css',code:css,targets:{safari:16<<16},errorRecovery:false});
 if(result.warnings.length)throw new Error(JSON.stringify(result.warnings));
 // Parse the emitted stylesheet as well; browser layout is a separate check.
 transformCss({filename:'incident-life-emitted.css',code:result.code,errorRecovery:false});
});
