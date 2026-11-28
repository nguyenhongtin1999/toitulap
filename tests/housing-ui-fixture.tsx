import {emptyMoving} from '../lib/moving';
import {emptyPantry,emptyFinance,emptyShopping,emptyDiary} from '../lib/everyday';
import {validLifeRecord} from '../lib/life-records.mjs';
export const housingFixture={ready:true,conflicts:{} as Record<string,unknown>,recovery:{},values:{diary:emptyDiary(),moving:emptyMoving(),pantry:emptyPantry(),finance:emptyFinance(),shopping:emptyShopping()},failedGroup:'',writes:[] as string[]};
export function useLife(){return {...housingFixture,set:(group:string,value:any,options?:{base?:any})=>{if(housingFixture.failedGroup===group||housingFixture.conflicts[group])return false;if(options?.base&&JSON.stringify((housingFixture.values as any)[group])!==JSON.stringify(options.base))return false;if(!validLifeRecord('ttl-life-'+group+'-v1',value))throw Error('Invalid '+group+' write');housingFixture.values={...housingFixture.values,[group]:value};housingFixture.writes.push(group);return true;}};}
export function LifeSaveStatus(){return <div>Đã lưu trên thiết bị</div>;}
