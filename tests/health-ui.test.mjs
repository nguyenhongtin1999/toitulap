import test from 'node:test';
import {mkdir,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';

test('health views and panels retain their content, truthful data and explicit actions',async()=>{
 const root=new URL('../',import.meta.url),runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('health-ui-',runtime));
 try{
  const react=fileURLToPath(new URL('../node_modules/react/index.js',import.meta.url)),hooks=dir+'/hooks.mjs',life=dir+'/life.mjs',dialog=dir+'/dialog.mjs',exporter=dir+'/export.mjs',collection=dir+'/collection.mjs';
  await writeFile(hooks,`export * from ${JSON.stringify(react)};
export const useEffect=()=>{};
export const useRef=value=>{const f=globalThis.__healthHarness,i=f.ref++;return {current:f.refs[i]??value};};
export const useState=value=>{const f=globalThis.__healthHarness,i=f.state++;return [Object.hasOwn(f.values,i)?f.values[i]:typeof value==='function'?value():value,next=>{f.updates.push({index:i,value:next});}];};`);
  await writeFile(life,'export const useLife=()=>globalThis.__healthHarness.life;');
  await writeFile(dialog,`import {createElement as h} from ${JSON.stringify(react)};
export const LifeDialog=({title,onClose,children,className,scrollBody,initialFocus})=>h('section',{className,role:'dialog','data-scroll-body':scrollBody,'data-initial-focus':initialFocus},h('header',null,h('h3',null,title),h('button',{'aria-label':'Đóng',onClick:onClose},'Đóng')),h('div',{className:'life-editor-scroll-body'},children));`);
  await writeFile(exporter,`import {createElement as h} from ${JSON.stringify(react)};export const TextExport=({text})=>h('pre',{'data-test-export':true},text);`);
  const records=dir+'/records.mjs';await writeFile(records,`import {createElement as h} from ${JSON.stringify(react)};export const EmergencyCardPanel=()=>h('section',{'data-test-emergency-card':true},'Thẻ khẩn cấp của bạn');export const HealthRecords=()=>h('section',{'data-test-health-records':true},'Thuốc · Lịch hẹn · Chỉ số · Triệu chứng · Giấc ngủ');export const openHealthTab=()=>{};`);
  await writeFile(collection,`import {createElement as h} from ${JSON.stringify(react)};export const CollectionSnapshotButton=({title,text,privacyNotice})=>h('button',{'data-test-collection-snapshot':title,'data-snapshot-text':text,'data-privacy-notice':privacyNotice},'Bộ sưu tập');`);
  const outfile=dir+'/smoke.mjs';await build({entryPoints:[new URL('./health-ui-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning',plugins:[{name:'health-controller',setup(b){
   b.onResolve({filter:/node_modules\/react\/index\.js$/},args=>({path:args.path,external:true}));
   b.onResolve({filter:/^react$/},()=>({path:hooks}));
   b.onResolve({filter:/(^|\/)life-workspace$/},()=>({path:life}));
   b.onResolve({filter:/(^|\/)life-dialog$/},()=>({path:dialog}));
   b.onResolve({filter:/(^|\/)everyday-shared$/},()=>({path:exporter}));
   b.onResolve({filter:/(^|\/)collection-save$/},()=>({path:collection}));
   b.onResolve({filter:/(^|\/)health-records$/},()=>({path:records}));
   b.onResolve({filter:/(^|\/)wellbeing-health$/},()=>({path:records}));
  }}]});
  const result=await promisify(execFile)(process.execPath,[outfile],{cwd:root,maxBuffer:1024*1024});console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});
