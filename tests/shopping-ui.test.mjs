import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import postcss from 'postcss';
import {transform} from 'lightningcss';

test('shopping styles stay below the app header, support Safari 16 and have no global rules',async()=>{
 const css=await readFile(new URL('../app/shopping-paper-glass.css',import.meta.url));
 const sheet=postcss.parse(css);
 sheet.walkRules(rule=>{for(const selector of rule.selectors){
  assert.ok(/\.app-shopping|\.shopping-paper|\.shopping-glass-dialog/.test(selector),selector);
  assert.doesNotMatch(selector,/\.mini-app-header|\.round-icon-button/);
 }});
 sheet.walkAtRules(rule=>assert.ok(['media','container','supports'].includes(rule.name),rule.name));
 const compiled=transform({filename:'shopping-paper-glass.css',code:css,targets:{safari:16<<16},errorRecovery:false});
 assert.equal(compiled.warnings.length,0);
 transform({filename:'shopping-emitted.css',code:compiled.code,errorRecovery:false});
});

test('shopping filters, edits, restore, undo, private exports and storage gates survive the redesign',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});
 const dir=await mkdtemp(new URL('shopping-ui-',runtime));
 try{
  const react=fileURLToPath(new URL('../node_modules/react/index.js',import.meta.url));
  const hooks=dir+'/hooks.mjs',life=dir+'/life.mjs',account=dir+'/account.mjs',dialog=dir+'/dialog.mjs';
  await writeFile(hooks,`export * from ${JSON.stringify(react)};
export const useEffect=()=>{};
export const useRef=value=>({current:value});
export const useState=value=>{const f=globalThis.__shoppingHarness,i=f.state++;return [Object.hasOwn(f.values,i)?f.values[i]:typeof value==='function'?value():value,next=>f.updates.push({index:i,value:next})];};`);
  await writeFile(life,`import {createElement as h} from ${JSON.stringify(react)};
export const useLife=()=>globalThis.__shoppingHarness.life;
export const LifeSaveStatus=({group})=>h('div',{'data-save-group':group},'Lưu trữ & sao lưu');`);
  await writeFile(account,`export const useAccount=()=>({session:{account:null}});`);
  await writeFile(dialog,`import {createElement as h} from ${JSON.stringify(react)};
export const LifeDialog=({title,onClose,children,className,scrollBody,initialFocus})=>h('section',{className,role:'dialog','data-scroll-body':scrollBody,'data-initial-focus':initialFocus},h('h3',null,title),h('button',{'aria-label':'Đóng',onClick:onClose},'Đóng'),children);`);
  const priceBook=dir+'/price-book.mjs';await writeFile(priceBook,`import {createElement as h} from ${JSON.stringify(react)};export const PriceBook=()=>h('section',{'data-test-price-book':true},'Sổ giá chợ');`);
  const outfile=dir+'/smoke.mjs';
  await build({entryPoints:[new URL('./shopping-ui-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning',plugins:[{name:'shopping-controller',setup(b){
   b.onResolve({filter:/node_modules\/react\/index\.js$/},a=>({path:a.path,external:true}));
   b.onResolve({filter:/^react$/},()=>({path:hooks}));
   b.onResolve({filter:/(^|\/)life-workspace$/},()=>({path:life}));
   b.onResolve({filter:/(^|\/)account-provider$/},()=>({path:account}));
   b.onResolve({filter:/(^|\/)life-dialog$/},()=>({path:dialog}));
   b.onResolve({filter:/(^|\/)price-book$/},()=>({path:priceBook}));
  }}]});
  const result=await promisify(execFile)(process.execPath,[outfile],{cwd:new URL('../',import.meta.url),maxBuffer:1024*1024});
  console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});
