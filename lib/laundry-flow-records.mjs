const obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v),str=(v,n)=>typeof v==='string'&&v.length<=n,id=v=>str(v,120)&&/^[a-zA-Z0-9][a-zA-Z0-9:_-]{0,119}$/.test(v),time=v=>Number.isSafeInteger(v)&&v>=0&&v<=8640000000000000;
const keys=(v,k)=>obj(v)&&Object.keys(v).every(x=>k.includes(x)),unique=(v,max,check)=>Array.isArray(v)&&v.length<=max&&new Set(v.map(x=>x?.id)).size===v.length&&v.every(check),bool=(v,k)=>k.every(x=>typeof v[x]==='boolean'),one=(v,a)=>a.includes(v);
export const LAUNDRY_FLOW_LIMITS=Object.freeze({machines:3,runs:20,items:32,actions:512});
export const emptyLaundryFlow=()=>({version:1,revision:0,machines:[],runs:[]});
export const laundryFlow=s=>s.laundryFlow||emptyLaundryFlow();
export function validLaundryManual(v){try{if(v==='')return true;const u=new URL(v);return str(v,1500)&&u.protocol==='https:'&&!u.username&&!u.password;}catch{return false;}}
export function validLaundryMachine(m){return keys(m,['id','name','type','brand','model','manualUrl','checked','note','revision','updatedAt','care'])&&id(m.id)&&str(m.name,80)&&!!m.name.trim()&&one(m.type,['front','top','shared','hand'])&&str(m.brand,80)&&str(m.model,100)&&validLaundryManual(m.manualUrl)&&typeof m.checked==='boolean'&&str(m.note,500)&&time(m.revision)&&time(m.updatedAt)&&keys(m.care,['afterAt','drumAt','filterAt','nextDay'])&&['afterAt','drumAt','filterAt'].every(k=>time(m.care[k]))&&str(m.care.nextDay,10)&&(m.care.nextDay===''||/^\d{4}-\d{2}-\d{2}$/.test(m.care.nextDay)&&Number.isFinite(Date.parse(m.care.nextDay+'T12:00:00Z'))&&new Date(m.care.nextDay+'T12:00:00Z').toISOString().slice(0,10)===m.care.nextDay);}
export function validLaundryItem(i){return keys(i,['id','pieceId','name','sourceStamp','fabric','color','label','separate','special','small','strings','delicate','shape','bagReady','dryState','checkedAt','completion'])&&id(i.id)&&(i.pieceId===null||id(i.pieceId))&&str(i.name,80)&&!!i.name.trim()&&str(i.sourceStamp,3000)&&one(i.fabric,['','daily','denim','sport','delicate','wool','towels','bedding'])&&one(i.color,['','white','light','dark','new'])&&one(i.label,['','machine','hand','no-water','unknown'])&&bool(i,['separate','special','small','strings','delicate','shape','bagReady'])&&one(i.dryState,['unchecked','damp','dry-care','dry-clear'])&&time(i.checkedAt)&&one(i.completion,['pending','handled']);}
export function validLaundryRun(r){
 if(!keys(r,['id','name','stage','step','draftItemName','plannedMinutes','checkingItemId','machineId','machineRevision','method','items','matchedCare','pockets','stainsChecked','loadChecked','cycle','dose','timing','dryPlan','follow','note','endNote','revision','createdAt','updatedAt','actionIds'])||!id(r.id)||!str(r.name,80)||!r.name.trim()||!one(r.stage,['preparing','washing','awaiting-removal','drying','checking','completed','cancelled'])||!Number.isInteger(r.step)||r.step<0||r.step>2||!str(r.machineId,120)||(r.machineId!==''&&!id(r.machineId))||!time(r.machineRevision)||!one(r.method,['machine','hand'])||!unique(r.items,32,validLaundryItem)||new Set(r.items.filter(i=>i.pieceId).map(i=>i.pieceId)).size!==r.items.filter(i=>i.pieceId).length||!bool(r,['matchedCare','pockets','stainsChecked','loadChecked','follow'])||!str(r.note,800)||!str(r.endNote,500)||!['revision','createdAt','updatedAt'].every(k=>time(r[k])))return false;
 if(r.draftItemName!==undefined&&!str(r.draftItemName,80))return false;
 if(r.plannedMinutes!==undefined&&(!str(r.plannedMinutes,3)||r.plannedMinutes!==''&&!/^\d{1,3}$/.test(r.plannedMinutes)))return false;
 if(r.checkingItemId!==undefined&&(!str(r.checkingItemId,120)||r.checkingItemId!==''&&!r.items.some(i=>i.id===r.checkingItemId)))return false;
 const c=r.cycle,d=r.dose,t=r.timing,p=r.dryPlan;
 if(!keys(c,['programme','temperature','spin','reviewed'])||!['programme','temperature','spin'].every(k=>str(c[k],100))||typeof c.reviewed!=='boolean')return false;
 if(!keys(d,['product','dose','cap','volume','price','conditions','omitted','confirmed','basis'])||!str(d.product,100)||!['dose','cap','volume','price'].every(k=>str(d[k],15))||!str(d.conditions,500)||!str(d.basis,10000)||!bool(d,['omitted','confirmed']))return false;
 if(!keys(t,['startedAt','expectedEndAt','durationMinutes','removedAt'])||!['startedAt','expectedEndAt','removedAt'].every(k=>time(t[k]))||!Number.isInteger(t.durationMinutes)||t.durationMinutes<0||t.durationMinutes>240||t.expectedEndAt<t.startedAt)return false;
 if(r.stage==='preparing'&&(t.startedAt||t.expectedEndAt||t.removedAt))return false;
 if(['washing','awaiting-removal','drying','checking','completed'].includes(r.stage)&&(!t.startedAt||!t.expectedEndAt||!t.durationMinutes))return false;
 if(['drying','checking','completed'].includes(r.stage)&&!t.removedAt)return false;
 if(!keys(p,['place','weather','fabric','dryer','confirmed'])||!one(p.place,['','balcony','room'])||!one(p.weather,['','wet','dry'])||!one(p.fabric,['','normal','wool'])||!one(p.dryer,['','allowed','forbidden','none','unknown'])||typeof p.confirmed!=='boolean')return false;
 return Array.isArray(r.actionIds)&&r.actionIds.length<=512&&new Set(r.actionIds).size===r.actionIds.length&&r.actionIds.every(id);
}
export function validLaundryFlow(f){if(!keys(f,['version','revision','machines','runs'])||f.version!==1||!time(f.revision)||!unique(f.machines,3,validLaundryMachine)||!unique(f.runs,20,validLaundryRun))return false;
 const active=f.runs.filter(r=>['washing','awaiting-removal'].includes(r.stage));if(active.length>1)return false;
 const pieces=f.runs.filter(r=>['washing','awaiting-removal','drying','checking'].includes(r.stage)).flatMap(r=>r.items.filter(i=>i.pieceId&&i.completion==='pending').map(i=>i.pieceId));return new Set(pieces).size===pieces.length;
}
export function finishLaundryPutaway(state,link,pieceId,at,sourceState=state,catalog=[]){
 const f=laundryFlow(state),r=f.runs.find(r=>r.id===link.runId),i=r?.items.find(i=>i.id===link.itemId);
 const piece=catalog.find(p=>p.id===pieceId);let snapshot;try{snapshot=JSON.parse(i?.sourceStamp||'');}catch{return null;}
 if(JSON.stringify(snapshot.entry)!==JSON.stringify(sourceState.entries?.[pieceId])||JSON.stringify(snapshot.placement)!==JSON.stringify(sourceState.storage?.placements[pieceId]||null)||piece&&(piece.name!==snapshot.name||piece.color!==snapshot.color))return null;
 if(!r||r.revision!==link.revision||!['drying','checking'].includes(r.stage)||i?.pieceId!==pieceId||i.dryState!=='dry-clear'||i.completion!=='pending')return null;
 return {...state,laundryFlow:{...f,revision:f.revision+1,runs:f.runs.map(x=>x.id===r.id?{...x,revision:x.revision+1,updatedAt:at,items:x.items.map(item=>item.id===i.id?{...item,completion:'handled'}:item)}:x)}};
}
