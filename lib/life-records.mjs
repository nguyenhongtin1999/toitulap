import {validDeskDecor} from './desk-decor.mjs';
import {validPets} from './pet-care.mjs';
import {validActivityLog} from './day-activity.mjs';
import {validMoving} from './moving-records.mjs';
import {validEverydayRecord} from './everyday-records.mjs';
import {validPapers} from './papers-os.mjs';
import {validHouseOS} from './house-os.mjs';
import {validCleaning} from './house-cleaning.mjs';
import {validDeskWorkspace} from './desk-workspace.mjs';
import {validClothing} from './clothing-records.mjs';
export const LIFE_RECORD_GROUPS = {'ttl-life-packing-v1':'packing','ttl-life-writing-v1':'writing','ttl-life-home-v1':'home','ttl-life-guides-v1':'guides','ttl-life-shopping-v1':'shopping','ttl-life-finance-v1':'finance','ttl-life-diary-v1':'diary','ttl-life-pantry-v1':'pantry','ttl-life-moving-v1':'moving','ttl-life-papers-v1':'papers','ttl-life-clothing-v1':'clothing','ttl-life-pets-v1':'pets'};
export const LIFE_CONSENT_KEY = 'ttl-life-consent-v1';
const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const str=(x,max)=>typeof x==='string'&&x.length<=max;
const strings=(x,max=200)=>Array.isArray(x)&&x.length<=max&&x.every(v=>str(v,500));
const time=x=>Number.isFinite(x)&&x>=0;
function validPackingSnapshot(v){return obj(v)&&(v.activity===undefined||validActivityLog(v.activity,'packing'))&&v.version===1&&time(v.updatedAt)&&(v.title===undefined||str(v.title,80))&&obj(v.context)&&Number.isInteger(v.context.days)&&v.context.days>=1&&v.context.days<=30&&['personal','work','visit','everyday','move'].includes(v.context.purpose)&&['none','sun','rain','cold'].includes(v.context.weather)&&typeof v.context.air==='boolean'&&typeof v.ready==='boolean'&&Number.isInteger(v.round)&&v.round>=0&&v.round<=2&&str(v.templateVersion,80)&&Array.isArray(v.items)&&v.items.length<=120&&new Set(v.items.map(x=>x?.id)).size===v.items.length&&v.items.every(i=>obj(i)&&str(i.id,120)&&str(i.title,80)&&i.title.trim()&&str(i.note,500)&&Number.isInteger(i.quantity)&&i.quantity>=1&&i.quantity<=99&&[0,1,2].includes(i.round)&&['UNDECIDED','PACKED','NEEDS_PREP','AVAILABLE_THERE','NOT_TAKING','WAITING'].includes(i.state)&&['core','custom','edited','active'].every(k=>typeof i[k]==='boolean'));}
export function validLifeRecord(key,v){
 if(!obj(v)||(v.version!==1&&!(key==='ttl-life-clothing-v1'&&v.version===2))||!time(v.updatedAt)||JSON.stringify(v).length>140000)return false;
 if(v.activity!==undefined&&!validActivityLog(v.activity,LIFE_RECORD_GROUPS[key]))return false;
 if(key==='ttl-life-pets-v1')return validPets(v);
 if(key==='ttl-life-moving-v1')return validMoving(v);
 if(key==='ttl-life-papers-v1')return validPapers(v);
 if(key==='ttl-life-clothing-v1')return validClothing(v);
 if(key===LIFE_CONSENT_KEY)return ['packing','writing','home','guides'].every(g=>typeof v[g]==='boolean')&&['shopping','finance','diary','pantry','moving','papers','clothing','pets'].every(g=>v[g]===undefined||typeof v[g]==='boolean');
 if(['ttl-life-shopping-v1','ttl-life-finance-v1','ttl-life-diary-v1','ttl-life-pantry-v1'].includes(key))return validEverydayRecord(key,v);
 if(key==='ttl-life-packing-v1')return validPackingSnapshot(v)&&(v.trips===undefined||Array.isArray(v.trips)&&v.trips.length<=8&&new Set(v.trips.map(t=>t?.id)).size===v.trips.length&&v.trips.every(t=>obj(t)&&str(t.id,120)&&t.id.trim()&&str(t.name,80)&&t.name.trim()&&time(t.savedAt)&&t.savedAt<=8640000000000000&&obj(t.data)&&t.data.trips===undefined&&validPackingSnapshot(t.data)))&&JSON.stringify(v).length<=140000;
 if(key==='ttl-life-writing-v1')return ['roommate','landlord','work','decline','support','move','leave','cook','wish','reschedule'].includes(v.scenario)&&['gentle','direct'].includes(v.tone)&&['subject','impact','when'].every(k=>str(v[k],300))&&str(v.draft,3000);
 if(key==='ttl-life-home-v1')return ['desk','kitchen','bed','entry','guest','clothes','clutter'].includes(v.zone)&&typeof v.light==='boolean'&&obj(v.sessions)&&Object.keys(v.sessions).length<=8&&Object.values(v.sessions).every(s=>obj(s)&&strings(s.checks,10)&&typeof s.done==='boolean')&&(v.os===undefined||validHouseOS(v.os))&&(v.cleaning===undefined||validCleaning(v.cleaning))&&(v.workspace===undefined||validDeskWorkspace(v.workspace))&&(v.deskDecor===undefined||validDeskDecor(v.deskDecor));
 if(key==='ttl-life-guides-v1')return (v.interests===undefined||strings(v.interests,20))&&strings(v.saved,80)&&obj(v.checks)&&Object.keys(v.checks).length<=80&&Object.values(v.checks).every(a=>strings(a,50))&&obj(v.notes)&&Object.keys(v.notes).length<=80&&Object.values(v.notes).every(n=>str(n,3000));
 return false;
}
export function assertLifeConsent(changes,current){
 const raw=Object.hasOwn(changes,LIFE_CONSENT_KEY)?changes[LIFE_CONSENT_KEY]:current[LIFE_CONSENT_KEY];
 let consent;try{consent=JSON.parse(raw||'{}');}catch{consent={};}
 for(const [key,value] of Object.entries(changes))if(LIFE_RECORD_GROUPS[key]&&value!==null&&consent[LIFE_RECORD_GROUPS[key]]!==true)throw new Error('Hãy xác nhận đồng bộ công cụ này trước khi lưu vào tài khoản.');
}
