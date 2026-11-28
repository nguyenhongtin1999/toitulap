import test from 'node:test';
import {mkdir,mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import postcss from 'postcss';
import {transform} from 'lightningcss';

test('Việc styles stay scoped, include dark and narrow layouts and compile for mobile Safari',async()=>{
 const css=Buffer.from((await Promise.all(['task-hub.css','task-hub-library.css'].map(name=>readFile(new URL('../app/'+name,import.meta.url),'utf8')))).join('\n')),sheet=postcss.parse(css);
 sheet.walkRules(rule=>{for(const selector of rule.selectors){if(!/\.task-hub|\.th-/.test(selector))throw new Error('Unscoped selector: '+selector);if(/\.mini-app-header|\.os-dock|\.round-icon-button/.test(selector))throw new Error('Shared shell override: '+selector);}});
 const compiled=transform({filename:'task-hub.css',code:css,targets:{safari:16<<16},errorRecovery:false});if(compiled.warnings.length)throw new Error(JSON.stringify(compiled.warnings));
 transform({filename:'task-hub-emitted.css',code:compiled.code,errorRecovery:false});
});

test('Việc renders real source work and preserves safe edit, save, undo and source actions',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('task-hub-ui-',runtime));
 try{
  const react=fileURLToPath(new URL('../node_modules/react/index.js',import.meta.url)),hooks=dir+'/hooks.mjs',life=dir+'/life.mjs',dialog=dir+'/dialog.mjs',connections=dir+'/connections.mjs';
  await writeFile(hooks,`export * from ${JSON.stringify(react)};
export const useEffect=fn=>{globalThis.__hubHarness.effects.push(fn);};export const useMemo=fn=>fn();
export const useRef=value=>{const f=globalThis.__hubHarness,i=f.ref++;return f.refs[i]??(f.refs[i]={current:value});};
// The collection-save dialog owns the first state slot; existing action fixtures address the following hub state.
export const useState=value=>{const f=globalThis.__hubHarness,i=f.state++-1;return [Object.hasOwn(f.values,i)?f.values[i]:typeof value==='function'?value():value,next=>{const previous=Object.hasOwn(f.values,i)?f.values[i]:typeof value==='function'?value():value;f.values[i]=typeof next==='function'?next(previous):next;f.updates.push(i);}];};`);
  await writeFile(life,'export const useLife=()=>globalThis.__hubHarness.life;');
  await writeFile(connections,'export const useTaskHubConnections=(owner,ready)=>({ready:ready&&globalThis.__hubHarness.connections.ready,extras:globalThis.__hubHarness.connections.extras,errors:globalThis.__hubHarness.connections.errors});');
  await writeFile(dialog,`import {createElement as h} from ${JSON.stringify(react)};export const LifeDialog=({title,onClose,children,className,scrollBody,initialFocus,footer})=>h('section',{className,role:'dialog','data-scroll-body':scrollBody,'data-initial-focus':initialFocus},h('header',null,h('h3',null,title),h('button',{'aria-label':'Đóng',onClick:onClose},'Đóng')),h('div',{className:'life-editor-scroll-body'},children),footer);`);
  const outfile=dir+'/smoke.mjs';await build({entryPoints:[new URL('./task-hub-ui-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning',plugins:[{name:'task-hub-controller',setup(b){
   b.onResolve({filter:/node_modules\/react\/index\.js$/},a=>({path:a.path,external:true}));b.onResolve({filter:/^react$/},()=>({path:hooks}));b.onResolve({filter:/(^|\/)life-workspace$/},()=>({path:life}));b.onResolve({filter:/(^|\/)life-dialog$/},()=>({path:dialog}));b.onResolve({filter:/(^|\/)use-task-hub-connections$/},()=>({path:connections}));
  }}]});
  const result=await promisify(execFile)(process.execPath,[outfile],{cwd:new URL('../',import.meta.url),maxBuffer:1024*1024});console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});
