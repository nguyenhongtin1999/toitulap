import {emptyClothing} from '../lib/clothing-records.mjs';
import {emptyShopping} from '../lib/everyday';
import {emptyPapers} from '../lib/papers-os.mjs';
import {emptyHome,type HomeState} from '../lib/life-tools';
import {validLifeRecord} from '../lib/life-records.mjs';

export const fixture={values:{home:emptyHome(),shopping:emptyShopping(),papers:emptyPapers(),clothing:emptyClothing()},ready:true,conflicts:{} as Record<string,unknown>,localError:'',activityError:'',writes:[] as HomeState[]};
export function useLife(){return {...fixture,set:(group:string,next:HomeState)=>{
 if(!['home','shopping','papers'].includes(group)||!validLifeRecord('ttl-life-'+group+'-v1',next))throw new Error('Invalid '+group+' write');
 if(group!=='home'){Object.assign(fixture.values,{[group]:next});return true;}
 fixture.writes.push(structuredClone(next));fixture.values.home=next;return true;
}};}
export function LifeSaveStatus({group}:{group:string}){return <div data-save-group={group}>Đã lưu trên thiết bị này</div>;}
export function useAccount(){return {isMember:false,session:{account:null}};}
