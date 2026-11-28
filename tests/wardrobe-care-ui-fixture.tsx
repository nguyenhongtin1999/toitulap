import {emptyMoving} from '../lib/moving';
import {validMoving} from '../lib/moving-records.mjs';
import {emptyClothing,validClothing} from '../lib/clothing-records.mjs';
import type {ClothingState} from '../lib/clothing-types';
export const fixture={values:{clothing:emptyClothing() as ClothingState,moving:emptyMoving()},ready:true,conflicts:{} as Record<string,unknown>,recovery:{} as Record<string,unknown>,consent:{clothing:false},fail:false,writes:0,refresh:()=>{},isMember:false,accountId:'test-owner'};
export function useLife(){return {...fixture,reload:()=>fixture.refresh(),set:(group:string,next:any,options?:{base?:any})=>{fixture.writes++;if(fixture.fail)return false;if(group==='clothing'?!validClothing(next):group==='moving'?!validMoving(next):true)throw Error('Invalid wardrobe UI write');const key=group as 'clothing'|'moving';if(options?.base&&options.base!==fixture.values[key])return false;(fixture.values as any)[key]=next;fixture.refresh();return true;}};}
export function useAccount(){return {isMember:fixture.isMember,session:{account:{id:fixture.accountId}}};}
export function CollectionSaveButton(){return <button type="button">Giữ tham chiếu</button>;}
export function LifeSaveStatus(){return <div>Trạng thái lưu thử nghiệm</div>;}

export function LaundryMachineModel(){return null;}
