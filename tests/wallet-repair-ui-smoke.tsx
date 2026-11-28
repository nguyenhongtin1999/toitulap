import assert from 'node:assert/strict';
import React from 'react';
import {parseHTML} from 'linkedom';
import {LifeWorkspaceProvider,useLife} from '../components/life-workspace';
import {configureAppStorage,currentRecords} from '../lib/app-storage';
import {emptyFinance} from '../lib/everyday';
import {newBudgetDraft,applyBudgetCommand} from '../lib/wallet-budget.mjs';

const {window,document}=parseHTML('<html><body><div id="root"></div></body></html>');
class MemoryStorage {
 values=new Map<string,string>();fail=false;
 get length(){return this.values.size;}
 key(i:number){return [...this.values.keys()][i]??null;}
 getItem(k:string){return this.values.get(k)??null;}
 setItem(k:string,v:string){if(this.fail)throw new Error('QuotaExceededError');this.values.set(k,String(v));}
 removeItem(k:string){this.values.delete(k);}
}
const storage=new MemoryStorage();
Object.assign(globalThis,{window,document,localStorage:storage,CustomEvent:window.CustomEvent,IS_REACT_ACT_ENVIRONMENT:true});
const {createRoot}=await import('react-dom/client');
const key='ttl-life-finance-v1',consentKey='ttl-life-consent-v1',day='2026-10-28';
let f=emptyFinance(),seq=0;
const run=(value:any,type:string,payload:Record<string,unknown>={})=>applyBudgetCommand(value,{type,id:'repair-'+(++seq),at:seq,expectedRevision:value.budget?.revision||0,...payload});
const draft=newBudgetDraft(f,day,null,'cycle');draft.sourceVnd=6000000;draft.envelopes.forEach((e:any)=>e.plannedVnd=1000000);f=run(f,'apply',{draft,excludesFund:true});
f=run(f,'line',{line:{id:'bill',title:'Khoản thử',amountVnd:1000000,envelopeId:draft.envelopes[1].id,dueDate:day}});f=run(f,'pay',{lineId:'bill',amountVnd:1000000,day});
f.lines.find((l:any)=>l.id==='bill')!.amount='';
const raw=JSON.stringify(f),consent=JSON.stringify({version:1,updatedAt:1,packing:false,writing:false,home:false,guides:false,finance:true});
let context!:ReturnType<typeof useLife>,root:any;
function Probe(){context=useLife();return <div>{context.ready?'ready':'loading'}</div>;}
const mount=async(owner:string,member:boolean,local:any,cloud:any,sync=true)=>{
 storage.values.clear();storage.fail=false;
 (globalThis as any).__walletTestAccount={isMember:member,session:{account:member?{id:owner}:null},status:'saved'};
 if(local)storage.setItem('ttl-life-device-v1:'+owner,JSON.stringify({finance:local}));
 configureAppStorage(member?'member':'guest',member?{...(cloud?{[key]:JSON.stringify(cloud)}:{}),[consentKey]:sync?consent:JSON.stringify({...JSON.parse(consent),finance:false})}:{});
 root=createRoot(document.querySelector('#root')!);
 await React.act(async()=>{root.render(<LifeWorkspaceProvider><Probe/></LifeWorkspaceProvider>);});
 assert.equal(context.ready,true);
};
const unmount=async()=>React.act(async()=>root.unmount());
const saved=(owner:string)=>JSON.parse(storage.getItem('ttl-life-device-v1:'+owner)!).finance;

// Opening or reloading projects a correct status but never rewrites the user's record.
await mount('guest',false,f,null);
assert.equal(context.values.finance.lines.find(l=>l.id==='bill')!.paid,false);
assert.equal(JSON.stringify(saved('guest')),raw);
await React.act(async()=>{context.reload('finance');});
assert.equal(context.values.finance.lines.find(l=>l.id==='bill')!.paid,false);
assert.equal(JSON.stringify(saved('guest')),raw);
await unmount();

// A synced account keeps the raw local/cloud copies equal until an explicit edit.
await mount('member-a',true,f,f);
assert.equal(context.conflicts.finance,undefined);
assert.equal(context.values.finance.lines.find(l=>l.id==='bill')!.paid,false);
assert.equal(JSON.stringify(saved('member-a')),raw);assert.equal(currentRecords()[key],raw);
let success=false;
await React.act(async()=>{const next=run(context.values.finance,'reconcile',{amountVnd:5000000,excludesFund:true});success=context.set('finance',next);});
assert.equal(success,true);assert.equal(saved('member-a').lines.find((l:any)=>l.id==='bill').paid,false);assert.equal(currentRecords()[key],JSON.stringify(saved('member-a')));
assert.equal(saved('member-a').lines.filter((l:any)=>l.paymentFor==='bill').length,1);
const priorCloud=currentRecords()[key],other=JSON.parse(storage.getItem('ttl-life-device-v1:member-a')!);other.finance.lines[0].title='Bản mới từ cửa sổ khác';storage.setItem('ttl-life-device-v1:member-a',JSON.stringify(other));
await React.act(async()=>{const next=run(context.values.finance,'reconcile',{amountVnd:4000000,excludesFund:true});success=context.set('finance',next);});
assert.equal(success,false);assert.equal(saved('member-a').lines[0].title,'Bản mới từ cửa sổ khác');assert.equal(currentRecords()[key],priorCloud);
await unmount();

// A real device/cloud disagreement still requires an explicit choice.
const remote=structuredClone(f);remote.lines.find((l:any)=>l.id==='bill')!.title='Bản tài khoản';
await mount('member-b',true,f,remote);
assert.ok(context.conflicts.finance);assert.equal(JSON.stringify(saved('member-b')),raw);assert.equal(currentRecords()[key],JSON.stringify(remote));
await React.act(async()=>{context.resolve('finance',false);});
assert.equal(context.conflicts.finance,undefined);assert.equal(context.values.finance.lines.find(l=>l.id==='bill')!.title,'Bản tài khoản');assert.equal(context.values.finance.lines.find(l=>l.id==='bill')!.paid,false);assert.equal(currentRecords()[key],JSON.stringify(saved('member-b')));
await unmount();

// A failed device write must not be presented as saved or sent to the account.
await mount('member-c',true,f,f);storage.fail=true;
await React.act(async()=>{const next=run(context.values.finance,'reconcile',{amountVnd:5000000,excludesFund:true});success=context.set('finance',next);});
assert.equal(success,false);assert.equal(JSON.stringify(saved('member-c')),raw);assert.equal(currentRecords()[key],raw);
storage.fail=false;await unmount();

// Opting in to account sync does not rewrite an old device record on its own.
await mount('member-d',true,f,null,false);
assert.equal(currentRecords()[key],undefined);assert.equal(context.values.finance.lines.find(l=>l.id==='bill')!.paid,false);
await React.act(async()=>{context.sync('finance',true);});
assert.equal(JSON.stringify(saved('member-d')),raw);assert.equal(currentRecords()[key],raw);
await unmount();

// A previously synced account can open on a fresh browser and save explicitly.
await mount('member-e',true,null,f);
assert.equal(context.values.finance.lines.find(l=>l.id==='bill')!.paid,false);assert.equal(storage.getItem('ttl-life-device-v1:member-e'),null);assert.equal(currentRecords()[key],raw);
await React.act(async()=>{const next=run(context.values.finance,'reconcile',{amountVnd:5000000,excludesFund:true});success=context.set('finance',next);});
assert.equal(success,true);assert.equal(saved('member-e').lines.find((l:any)=>l.id==='bill').paid,false);assert.equal(currentRecords()[key],JSON.stringify(saved('member-e')));
await unmount();
console.log('Wallet repair view: legacy data, account sync, conflicts, stale writes and failed device saves verified.');
