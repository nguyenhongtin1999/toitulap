import {emptyPantry,emptyShopping,emptyFinance} from '../lib/everyday';
import {validLifeRecord} from '../lib/life-records.mjs';
export const kitchenFixture={ready:true,conflicts:{} as Record<string,unknown>,recovery:{},values:{pantry:emptyPantry(),shopping:emptyShopping(),finance:emptyFinance()},failedGroup:'',writes:[] as string[]};
export function useLife(){return {...kitchenFixture,set:(group:string,value:any,options?:{base?:any})=>{if(kitchenFixture.failedGroup===group)return false;if(options?.base&&JSON.stringify((kitchenFixture.values as any)[group])!==JSON.stringify(options.base))return false;if(kitchenFixture.conflicts[group])return false;if(!validLifeRecord('ttl-life-'+group+'-v1',value))throw Error('Invalid '+group+' write');kitchenFixture.values={...kitchenFixture.values,[group]:value};kitchenFixture.writes.push(group);return true;},reload:()=>kitchenFixture.values};}
export function LifeSaveStatus(){return <div>Đã lưu trên thiết bị</div>;}
