import {useSyncExternalStore} from 'react';
import {emptyPacking,type Packing} from '../lib/life-tools';
import {validLifeRecord} from '../lib/life-records.mjs';
const listeners=new Set<()=>void>();let revision=0;
export const fixture={values:{packing:emptyPacking(),shopping:{items:[]}},ready:true,conflicts:{} as Record<string,unknown>,localError:'',activityError:'',accept:true,writes:[] as Packing[]};
export function refresh(){revision++;for(const fn of listeners)fn();}
export function useLife(){
 useSyncExternalStore(fn=>{listeners.add(fn);return()=>{listeners.delete(fn);};},()=>revision,()=>revision);
 return {...fixture,set:(group:string,next:Packing)=>{
  if(!fixture.accept)return false;
  if(group!=='packing'||!validLifeRecord('ttl-life-packing-v1',next))throw new Error('Invalid packing write');
  if(next.items.some(item=>'kind' in item||'zone' in item))throw new Error('The scene must never persist its derived display properties');
  fixture.writes.push(structuredClone(next));fixture.values.packing=next;refresh();return true;
 }};
}
export function LifeSaveStatus({group}:{group:string}){return <div data-save-group={group}>Đã lưu danh sách</div>;}
export function useAccount(){return {isMember:false,session:{account:null}};}
