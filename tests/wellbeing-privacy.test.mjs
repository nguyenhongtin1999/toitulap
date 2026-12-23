import test from 'node:test';
import {mkdir,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';

test('sensitive saves require consent for the displayed owner and storage, while draft deletion remains local',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('wellbeing-privacy-',runtime));
 try{
  const react=fileURLToPath(new URL('../node_modules/react/index.js',import.meta.url)),hooks=dir+'/hooks.mjs',life=dir+'/life.mjs',account=dir+'/account.mjs',sound=dir+'/sound.mjs';
  await writeFile(hooks,`export * from ${JSON.stringify(react)};
export const useState=initial=>{const f=globalThis.__wellbeingFrame,i=f.cursor++;if(!(i in f.states))f.states[i]=typeof initial==='function'?initial():initial;return [f.states[i],next=>{f.states[i]=typeof next==='function'?next(f.states[i]):next;}];};
export const useRef=initial=>{const f=globalThis.__wellbeingFrame,i=f.refCursor++;if(!(i in f.refs))f.refs[i]={current:initial};return f.refs[i];};
export const useEffect=(effect,deps)=>{const f=globalThis.__wellbeingFrame,i=f.effectCursor++,old=f.effects[i];if(!old||!deps||deps.some((d,n)=>!Object.is(old[n],d))){f.effects[i]=deps;f.pending.push(effect);}};
export const useCallback=fn=>fn;`);
  await writeFile(life,`import {createElement as h} from ${JSON.stringify(react)};export const useLife=()=>globalThis.__wellbeingLife;export const LifeSaveStatus=()=>h('span',null,'Nơi lưu');`);
  await writeFile(account,'export const useAccount=()=>globalThis.__wellbeingAccount;');
  await writeFile(sound,'export const useMoodSound=()=>globalThis.__wellbeingSound;');
  const image=dir+'/image.mjs';await writeFile(image,`import {createElement as h} from ${JSON.stringify(react)};export default props=>h('img',props);`);
  const collections=dir+'/collections.mjs';await writeFile(collections,'export const useCollections=()=>globalThis.__wellbeingCollections;');
  const journal=dir+'/journal.mjs';await writeFile(journal,'export const MoodJournal=()=>null;export const HealthRecords=()=>null;export const openHealthTab=()=>{};');
  const space=dir+'/space.mjs';await writeFile(space,'export const useLifeSpace=()=>globalThis.__wellbeingSpace;');
  const outfile=dir+'/check.mjs';await build({entryPoints:[new URL('./wellbeing-privacy-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning',plugins:[{name:'wellbeing-controller',setup(b){
   b.onResolve({filter:/node_modules\/react\/index\.js$/},args=>({path:args.path,external:true}));
   b.onResolve({filter:/^next\/image$/},()=>({path:image}));
   b.onResolve({filter:/^react$/},()=>({path:hooks}));
   b.onResolve({filter:/(^|\/)life-workspace$/},()=>({path:life}));
   b.onResolve({filter:/(^|\/)account-provider$/},()=>({path:account}));
   b.onResolve({filter:/(^|\/)mood-sound$/},()=>({path:sound}));
   b.onResolve({filter:/(^|\/)use-collections$/},()=>({path:collections}));
   b.onResolve({filter:/^\.\/mood-journal$/},()=>({path:journal}));
   b.onResolve({filter:/(^|\/)use-life-space$/},()=>({path:space}));
   b.onResolve({filter:/(^|\/)health-records$/},()=>({path:journal}));
  }}]});
  const result=await promisify(execFile)(process.execPath,[outfile],{maxBuffer:1024*1024});console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});
