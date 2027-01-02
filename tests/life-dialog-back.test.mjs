import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build,transform} from 'esbuild';

test('LifeDialog keeps Close separate from optional local Back, with the existing default and closing guard',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('dialog-back-',runtime));
 try{
  const react=fileURLToPath(new URL('../node_modules/react/index.js',import.meta.url)),hooks=dir+'/hooks.mjs',portal=dir+'/portal.mjs',back=dir+'/back.mjs',account=dir+'/account.mjs';
  await writeFile(hooks,`export * from ${JSON.stringify(react)};
export const useState=()=>[{},()=>{}];export const useEffect=()=>{};export const useId=()=>'dialog-test';
export const useRef=value=>{const f=globalThis.__dialogBackHarness,i=f.index++;return f.refs[i]??(f.refs[i]={current:value});};`);
  await writeFile(portal,'export const createPortal=node=>node;');
  await writeFile(back,'export const useSystemBack=(ref,action)=>{globalThis.__dialogBackHarness.back=action;};');
  await writeFile(account,'export const useAccount=()=>({isMember:false});');
  const outfile=dir+'/smoke.mjs';
  await build({entryPoints:[new URL('./life-dialog-back-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning',plugins:[{name:'dialog-back-controller',setup(b){
   b.onResolve({filter:/node_modules\/react\/index\.js$/},a=>({path:a.path,external:true}));
   b.onResolve({filter:/^react$/},()=>({path:hooks}));b.onResolve({filter:/^react-dom$/},()=>({path:portal}));
   b.onResolve({filter:/(^|\/)use-system-back$/},()=>({path:back}));b.onResolve({filter:/(^|\/)account-provider$/},()=>({path:account}));
  }}]});
  const result=await promisify(execFile)(process.execPath,[outfile],{cwd:new URL('../',import.meta.url),maxBuffer:1024*1024});console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});

// Xoá một thứ đang mở ở hai hộp thoại chồng nhau thì cả hai đóng cùng lúc: trang phía sau phải bấm lại được.
test('Two stacked dialogs closing in the same step unlock the page, and a page that was already locked stays locked',async()=>{
 const source=await readFile(new URL('../components/life-dialog.tsx',import.meta.url),'utf8');
 const rules=source.split('\n').filter(line=>/^const (holds|holdUnderlay|releaseUnderlay)=/.test(line));assert.equal(rules.length,3);
 const {code}=await transform(rules.join('\n')+'\nexport {holdUnderlay,releaseUnderlay};',{loader:'ts',format:'esm'});
 const {holdUnderlay,releaseUnderlay}=await import('data:text/javascript,'+encodeURIComponent(code)),none=()=>false;
 const page={inert:false};holdUnderlay(page);holdUnderlay(page);assert.equal(page.inert,true);
 releaseUnderlay(page,none);assert.equal(page.inert,true);releaseUnderlay(page,none);assert.equal(page.inert,false);
 holdUnderlay(page);releaseUnderlay(page,()=>true);assert.equal(page.inert,true);
 const locked={inert:true};holdUnderlay(locked);releaseUnderlay(locked,none);assert.equal(locked.inert,true);
 assert.match(source,/if\(underlay\)holdUnderlay\(underlay\);/);assert.match(source,/if\(underlay\)releaseUnderlay\(underlay,/);
});
