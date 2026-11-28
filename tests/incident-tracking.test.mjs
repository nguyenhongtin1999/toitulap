import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import {validIncidentFollowup,validIncidentFollowupDraft,incidentFollowupProblem,sameIncidentFollowup} from '../lib/incident-followup-record.mjs';
import {normalizeRecords} from '../lib/account-data.mjs';

const pending={task:'Hỏi mã tiếp nhận',contact:'Đơn vị đã liên hệ',status:'waiting',outcome:''};
test('a reviewed follow-up requires an actual recorded outcome and validates optional fields',()=>{
 assert.ok(validIncidentFollowup(pending));assert.ok(validIncidentFollowup({...pending,status:'todo'}));
 assert.ok(validIncidentFollowupDraft({...pending,task:'',status:'reviewed'}));
 assert.match(incidentFollowupProblem({...pending,status:'reviewed'}),/Ghi kết quả/);
 assert.ok(validIncidentFollowup({...pending,status:'reviewed',outcome:'Đã nhận mã tiếp nhận.'}));
 for(const value of [null,[],{}, {...pending,task:' '},{...pending,task:'x'.repeat(241)},{...pending,contact:'x'.repeat(161)},{...pending,outcome:'x'.repeat(601)},{...pending,status:'safe'},{...pending,status:'__proto__'},{...pending,status:'constructor'},{...pending,status:{}},{...pending,status:'reviewed',outcome:'\n '}])assert.equal(validIncidentFollowup(value),false);
 assert.ok(validIncidentFollowup({...pending,task:'x'.repeat(240),contact:'x'.repeat(160),outcome:'x'.repeat(600)}));
 assert.ok(sameIncidentFollowup(pending,{outcome:'',status:'waiting',contact:pending.contact,task:pending.task}));assert.ok(sameIncidentFollowup(null,null));assert.equal(sameIncidentFollowup(null,pending),false);assert.equal(sameIncidentFollowup(pending,{...pending,outcome:'Vừa đổi'}),false);
});

test('normalization retains old tickets, new follow-ups and private evidence without dropping a malformed optional section',()=>{
 const legacy={incidentId:'scam',completedSteps:['Bước cũ'],contact:'PRIVATE_ORIGINAL_CONTACT',evidence:'PRIVATE_EVIDENCE\nnguyên vẹn',checkpoint:'Tối nay',safe:true};
 for(const allowInline of [false,true]){
  const input={scam:legacy,phone:{...legacy,incidentId:'phone',followup:pending},rent:{...legacy,incidentId:'rent',followup:{...pending,status:'reviewed'}}},before=JSON.stringify(input),key='ttl-os-incident-tickets';
  const normalized=JSON.parse(normalizeRecords({[key]:JSON.stringify(input)},allowInline)[key]);
  assert.deepEqual(normalized.scam,legacy);assert.deepEqual(normalized.phone.followup,pending);assert.deepEqual(normalized.rent,{...legacy,incidentId:'rent'});assert.equal(JSON.stringify(input),before);
  assert.deepEqual(JSON.parse(normalizeRecords({[key]:JSON.stringify(normalized)},allowInline)[key]),normalized);
 }
});

test('all incidents support explicit follow-up editing, waiting messages, safe result recording and reminder handoffs',async()=>{
 const root=new URL('../',import.meta.url),runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('incident-tracking-',runtime));
 try{
  const hooks=dir+'/hooks.mjs',react=fileURLToPath(new URL('../node_modules/react/index.js',import.meta.url));await writeFile(hooks,`export * from ${JSON.stringify(react)};let values=[],index=0;export function __resetHooks(){values=[];index=0;}export function __beginRender(){index=0;}export const useState=initial=>{const i=index++;if(!(i in values))values[i]=typeof initial==='function'?initial():initial;return[values[i],value=>{values[i]=typeof value==='function'?value(values[i]):value;}];};export const useEffect=()=>{};export const useRef=value=>({current:value});`);
  const outfile=dir+'/smoke.mjs';await build({entryPoints:[new URL('./incident-tracking-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning',plugins:[{name:'controller-hooks',setup(b){b.onResolve({filter:/^react$/},()=>({path:hooks}));}}]});
  const result=await promisify(execFile)(process.execPath,[outfile],{cwd:root,maxBuffer:1024*1024});console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});
