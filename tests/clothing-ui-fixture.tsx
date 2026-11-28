import {emptyClothing,validClothing} from '../lib/clothing-records.mjs';
import type {ClothingState} from '../lib/clothing-types';
export const fixture={values:{clothing:emptyClothing() as ClothingState},ready:true,conflicts:{} as Record<string,unknown>,localError:'',activityError:'',consent:{clothing:false}};
export function useLife(){return {...fixture,set:(group:string,next:ClothingState)=>{if(group!=='clothing'||!validClothing(next))throw new Error('Invalid clothing write');fixture.values.clothing=next;return true;},reload:()=>fixture.values};}
export function LifeSaveStatus({group}:{group:string}){return <div data-save-group={group}>Đã lưu trên thiết bị này</div>;}
export function useAccount(){return {isMember:false,session:{account:null}};}
