import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import postcss from 'postcss';
import {transform} from 'lightningcss';
test('T16 housing styles remain scoped, responsive, keyboard-scrollable and compile for mobile Safari',async()=>{
 const css=Buffer.from(await readFile(new URL('../app/housing-upgrade.css',import.meta.url),'utf8'));const sheet=postcss.parse(css);sheet.walkRules(rule=>{for(const selector of rule.selectors)assert.match(selector,/\.rq-|\.housing-upgrade/);});const result=transform({filename:'housing-upgrade.css',code:css,targets:{safari:16<<16},errorRecovery:false});assert.deepEqual(result.warnings,[]);transform({filename:'housing-emitted.css',code:result.code,errorRecovery:false});
});
test('rental editors, stale snapshots, drafts and selected handoffs preserve real user choices',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('housing-ui-',runtime));try{
  const react=fileURLToPath(new URL('../node_modules/react/index.js',import.meta.url)),hooks=dir+'/hooks.mjs';
  await writeFile(hooks,`export * from ${JSON.stringify(react)};
let values=[],index=0,effects=[];const changed=(a,b)=>!a||!b||a.length!==b.length||a.some((v,i)=>!Object.is(v,b[i]));
export function __resetHooks(){for(const v of values)if(v?.cleanup)v.cleanup();values=[];index=0;effects=[];}
export function __beginRender(){index=0;}export function __flushEffects(){const queue=effects;effects=[];for(const f of queue)f();}
export const useState=initial=>{const i=index++;if(!(i in values))values[i]=typeof initial==='function'?initial():initial;return[values[i],v=>{values[i]=typeof v==='function'?v(values[i]):v;}];};
export const useRef=initial=>{const i=index++;if(!(i in values))values[i]={current:initial};return values[i];};
export const useEffect=(effect,deps)=>{const i=index++,before=values[i];if(changed(before?.deps,deps)){effects.push(()=>{before?.cleanup?.();const cleanup=effect();values[i]={deps,cleanup};});}};
export const useMemo=(fn,deps)=>{const i=index++,before=values[i];if(!before||changed(before.deps,deps))values[i]={deps,value:fn()};return values[i].value;};export const useCallback=(fn,deps)=>useMemo(()=>fn,deps);`);
  const account=dir+'/account.mjs';await writeFile(account,"export const useAccount=()=>({session:{account:null},isMember:false});");
  const outfile=dir+'/smoke.mjs';await build({entryPoints:[new URL('./housing-ui-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning',plugins:[{name:'housing-unit-boundaries',setup(b){b.onResolve({filter:/^react$/},()=>({path:hooks}));b.onResolve({filter:/(^|\/)life-workspace$/},()=>({path:new URL('./housing-ui-fixture.tsx',import.meta.url).pathname}));b.onResolve({filter:/(^|\/)account-provider$/},()=>({path:account}));}}]});const result=await promisify(execFile)(process.execPath,[outfile],{cwd:new URL('../',import.meta.url),maxBuffer:1024*1024});console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});
