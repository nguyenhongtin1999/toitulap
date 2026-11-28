import {finishLaundryPutaway} from './laundry-flow-records.mjs';
import {validTaskDate} from './task-records.mjs';
import {prepareClothingWrite,wardrobeEntry,wardrobeIndex,validWardrobePhoto,WARDROBE_FEATURES} from './wardrobe-domain.mjs';
/** Storage is optional metadata on the existing clothing record. Entries are the source of garment readiness; the wardrobe map is a compatibility index. samples never become owned
 * by opening a location, a lesson or an organisation session. */
export const STORAGE_KINDS=[['rail','Khoang treo'],['shelf','Kệ'],['drawer','Ngăn kéo'],['open-box','Hộp mở'],['closed-box','Hộp có nắp'],['other','Nơi khác']];
export const STORAGE_LAYOUTS=[['short-long','Tách đồ treo ngắn và dài'],['low','Chia thành các nhóm thấp'],['boxes','Chia hộp dễ lấy'],['own','Cách sắp của mình']];
export const STORAGE_LIMITS=Object.freeze({locations:12,groups:24,runs:24});
export const emptyClothingStorage=()=>({version:1,revision:0,locations:[],groups:[],placements:{},runs:[],putaway:null});
/** Local record identity also works in non-HTTPS development previews. */
export function clothingStorageId(source=globalThis.crypto){
 if(typeof source?.randomUUID==='function')return source.randomUUID();
 if(typeof source?.getRandomValues==='function'){const bytes=new Uint8Array(16);source.getRandomValues(bytes);return 'store-'+Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');}
 return 'store-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,15);
}
export const clothingStorage=state=>state.storage||emptyClothingStorage();
const object=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const text=(v,n)=>typeof v==='string'&&v.length<=n;
const identifier=v=>typeof v==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9-]{1,95}$/.test(v);
const stamp=v=>Number.isSafeInteger(v)&&v>=0&&v<=8640000000000000;
const revision=v=>Number.isSafeInteger(v)&&v>=0&&v<Number.MAX_SAFE_INTEGER;
const only=(v,keys)=>object(v)&&Object.keys(v).every(k=>keys.includes(k));
const unique=items=>new Set(items.map(i=>i?.id)).size===items.length;
const folded=v=>String(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase().trim();
export function storagePieces(state,catalog){return catalog.filter(p=>p.kind!=='none'&&(state.version===2?!!wardrobeEntry(state,p.id):(['ready','laundry'].includes(state.wardrobe[p.id])||(state.personal||[]).some(own=>own.id===p.id))));}
export function storagePath(storage,id){
 const parts=[],seen=new Set();let at=id;
 while(at&&!seen.has(at)){seen.add(at);const item=storage.locations.find(l=>l.id===at);if(!item)break;parts.unshift(item.name);at=item.parentId;}
 return parts.join(' / ');
}
export function storageDescendants(storage,id){
 const found=new Set([id]);let changed=true;
 while(changed){changed=false;for(const l of storage.locations)if(l.parentId&&found.has(l.parentId)&&!found.has(l.id)){found.add(l.id);changed=true;}}
 return [...found];
}
export function storageSummary(state,catalog){
 const s=clothingStorage(state),pieces=storagePieces(state,catalog),ready=pieces.filter(p=>state.wardrobe[p.id]==='ready');
 const placed=ready.filter(p=>s.placements[p.id]?.state==='in-place').length;
 return {known:pieces.length,placed,pending:ready.length-placed,locations:s.locations.length,active:s.runs.filter(r=>r.status==='active').length};
}
export function validClothingStorage(s,state,catalog){
 if(!object(state)||!object(state.wardrobe)||(state.personal!==undefined&&!Array.isArray(state.personal)))return false;
 if(!only(s,['version','revision','locations','groups','placements','runs','putaway'])||s.version!==1||!revision(s.revision))return false;
 if(!Array.isArray(s.locations)||s.locations.length>STORAGE_LIMITS.locations||!unique(s.locations))return false;
 const ids=s.locations.map(l=>l?.id),place=id=>id===''||ids.includes(id);
 for(const l of s.locations){
  if(!only(l,['id','name','kind','parentId','note','dimensions','reach','photo','revision','opening','reviewOn'])||!identifier(l.id)||!text(l.name,60)||!l.name.trim()||!STORAGE_KINDS.some(([id])=>id===l.kind)||!place(l.parentId)||!text(l.note,300))return false;
  if(l.opening!==undefined&&!['unknown','top','front','side'].includes(l.opening)||l.reviewOn!==undefined&&l.reviewOn!==''&&!validTaskDate(l.reviewOn))return false;
  if(l.dimensions!==undefined&&(!only(l.dimensions,['width','depth','height'])||!['width','depth','height'].every(k=>typeof l.dimensions[k]==='string'&&/^\d{0,4}(\.\d{1,2})?$/.test(l.dimensions[k]))))return false;
  if(l.reach!==undefined&&!['unknown','easy','high','hard'].includes(l.reach)||l.photo!==undefined&&!validWardrobePhoto(l.photo)||l.revision!==undefined&&!revision(l.revision))return false;
  const seen=new Set([l.id]);let parent=l.parentId;
  while(parent){if(seen.has(parent))return false;seen.add(parent);parent=s.locations.find(x=>x?.id===parent)?.parentId||'';}
 }
 if(!Array.isArray(s.groups)||s.groups.length>STORAGE_LIMITS.groups||!unique(s.groups)||!s.groups.every(g=>only(g,['id','locationId','name','note','review'])&&identifier(g.id)&&place(g.locationId)&&text(g.name,60)&&!!g.name.trim()&&text(g.note,300)&&(g.review===undefined||['unknown','keep','care','review','move'].includes(g.review))))return false;
 const owned=new Set(storagePieces(state,catalog).map(p=>p.id));
 if(!object(s.placements)||Object.keys(s.placements).length>owned.size)return false;
 for(const [id,p] of Object.entries(s.placements)){
  if(!owned.has(id)||!only(p,['locationId','state','confirmedAt'])||!place(p.locationId)||!['unknown','pending','in-place'].includes(p.state)||!stamp(p.confirmedAt))return false;
  if(p.state==='in-place'&&(!p.locationId||state.wardrobe[id]!=='ready'||p.confirmedAt===0))return false;
 }
 if(!Array.isArray(s.runs)||s.runs.length>STORAGE_LIMITS.runs||!unique(s.runs))return false;
 const activeLocations=new Set();
 for(const r of s.runs){
  if(!only(r,['id','locationId','locationName','step','reviewed','layout','note','tried','fits','status','updatedAt'])||!identifier(r.id)||!place(r.locationId)||!text(r.locationName,60)||!r.locationName.trim()||!Number.isInteger(r.step)||r.step<0||r.step>2||typeof r.reviewed!=='boolean'||!['',...STORAGE_LAYOUTS.map(([id])=>id)].includes(r.layout)||!text(r.note,500)||typeof r.tried!=='boolean'||typeof r.fits!=='boolean'||!['active','done'].includes(r.status)||!stamp(r.updatedAt))return false;
  if(r.step>0&&!r.reviewed||r.step===2&&!r.layout)return false;
  if(r.status==='done'&&(r.step!==2||!r.reviewed||!r.layout||!r.tried||!r.fits))return false;
  if(r.status==='active'&&r.locationId){if(activeLocations.has(r.locationId))return false;activeLocations.add(r.locationId);}
 }
 if(s.putaway!==null){const d=s.putaway;if(!only(d,['pieceId','locationId','dry','clear','ironing','updatedAt'])||!owned.has(d.pieceId)||!place(d.locationId)||typeof d.dry!=='boolean'||typeof d.clear!=='boolean'||!['unknown','no','needed'].includes(d.ironing)||!stamp(d.updatedAt))return false;}
 return true;
}
const failure=reason=>({ok:false,reason,value:null});
/** One metadata transaction, conditional on the revision shown in its panel. */
function legacyChangeClothingStorage(state,action,catalog,expectedRevision,at=Date.now()){
 const s=clothingStorage(state),owned=storagePieces(state,catalog);
 if(!validClothingStorage(s,state,catalog)||!object(action)||!stamp(at)||at===0)return failure('invalid');
 if(expectedRevision!==s.revision)return failure('changed');
 const place=id=>id===''||s.locations.some(l=>l.id===id);
 const name=v=>typeof v==='string'?v.trim():v;
 let next=structuredClone(s),wardrobe=state.wardrobe;
 if(action.type==='save-location'){
  const existing=s.locations.find(x=>x.id===action.id);
  const l={...existing,id:action.id,name:name(action.name),kind:action.kind,parentId:action.parentId,note:name(action.note),...(action.dimensions!==undefined?{dimensions:action.dimensions}:{}),...(action.reach!==undefined?{reach:action.reach}:{}),...(action.photo!==undefined?{photo:action.photo}:{}),...(action.opening!==undefined?{opening:action.opening}:{}),...(action.reviewOn!==undefined?{reviewOn:action.reviewOn}:{}),...(state.version===2?{revision:(existing?.revision||0)+1}:{})};
  if(action.existing&&!existing)return failure('missing');
  if(!existing&&s.locations.length>=STORAGE_LIMITS.locations)return failure('location-limit');
  if(s.locations.some(x=>x.id!==l.id&&x.parentId===l.parentId&&folded(x.name)===folded(l.name)))return failure('duplicate');
  next.locations=existing?s.locations.map(x=>x.id===l.id?l:x):[...s.locations,l];
  if(action.runId){if(s.runs.length>=STORAGE_LIMITS.runs||s.runs.some(r=>r.locationId===l.id&&r.status==='active'))return failure('active-run');next.runs=[{id:action.runId,locationId:l.id,locationName:l.name,step:0,reviewed:false,layout:'',note:'',tried:false,fits:false,status:'active',updatedAt:at},...s.runs];}
  if(existing)next.runs=s.runs.map(r=>r.locationId===l.id&&r.status==='active'?{...r,locationName:l.name}:r);
 }else if(action.type==='delete-location'){
  const current=s.locations.find(x=>x.id===action.id);if(!current)return failure('missing');
  if(!place(action.destinationId)||storageDescendants(s,current.id).includes(action.destinationId))return failure('invalid');
  next.locations=s.locations.filter(x=>x.id!==current.id).map(l=>l.parentId===current.id?{...l,parentId:action.destinationId||''}:l);
  next.groups=s.groups.map(g=>g.locationId===current.id?{...g,locationId:action.destinationId}:g);
  next.placements=Object.fromEntries(Object.entries(s.placements).map(([id,p])=>[id,p.locationId===current.id?{locationId:action.destinationId,state:action.destinationId?'pending':'unknown',confirmedAt:0}:p]));
  next.runs=s.runs.map(r=>r.locationId===current.id?{...r,locationId:'',locationName:current.name}:r);
  if(next.putaway?.locationId===current.id)next.putaway.locationId=action.destinationId;
 }else if(action.type==='save-group'){
  const existing=s.groups.find(x=>x.id===action.id),g={...existing,id:action.id,locationId:action.locationId,name:name(action.name),note:name(action.note),...(action.review!==undefined?{review:action.review}:{})};
  if(action.existing&&!existing)return failure('missing');
  if(!existing&&s.groups.length>=STORAGE_LIMITS.groups)return failure('group-limit');
  next.groups=existing?s.groups.map(x=>x.id===g.id?g:x):[...s.groups,g];
 }else if(action.type==='delete-group'){
  if(!s.groups.some(x=>x.id===action.id))return failure('missing');next.groups=s.groups.filter(x=>x.id!==action.id);
 }else if(action.type==='assign-piece'){
  if(!owned.some(p=>p.id===action.pieceId)||!place(action.locationId))return failure('missing');
  next.placements[action.pieceId]={locationId:action.locationId,state:action.locationId?'pending':'unknown',confirmedAt:0};
 }else if(action.type==='begin-run'){
  const location=s.locations.find(l=>l.id===action.locationId);if(!location)return failure('missing');
  if(s.runs.length>=STORAGE_LIMITS.runs)return failure('run-limit');
  if(s.runs.some(r=>r.status==='active'&&r.locationId===location.id))return failure('active-run');
  next.runs=[{id:action.id,locationId:location.id,locationName:location.name,step:0,reviewed:false,layout:'',note:'',tried:false,fits:false,status:'active',updatedAt:at},...s.runs];
 }else if(action.type==='save-run'){
  const run=s.runs.find(r=>r.id===action.id);if(!run||run.status==='done')return failure('missing');
  const location=s.locations.find(l=>l.id===action.locationId);
  if(!location)return failure('choose-location');
  next.runs=s.runs.map(r=>r.id===run.id?{...r,locationId:location.id,locationName:location.name,step:action.step,reviewed:action.reviewed,layout:action.layout,note:name(action.note),tried:action.tried,fits:action.fits,status:action.status,updatedAt:at}:r);
 }else if(action.type==='delete-run'){
  if(!s.runs.some(r=>r.id===action.id))return failure('missing');next.runs=s.runs.filter(r=>r.id!==action.id);
 }else if(action.type==='putaway-draft'||action.type==='putaway-confirm'){
  if(!owned.some(p=>p.id===action.pieceId)||!place(action.locationId))return failure('missing');
  if(action.type==='putaway-draft')next.putaway={pieceId:action.pieceId,locationId:action.locationId,dry:action.dry,clear:action.clear,ironing:action.ironing,updatedAt:at};
  else{
   if((state.wardrobe[action.pieceId]||'unrecorded')!==action.expectedStatus)return failure('changed');
   if(action.dry!==true||action.clear!==true||action.ironing!=='no')return failure('check-first');
   if(action.placed!==true&&action.placed!==false)return failure('invalid');
   if(action.placed&&!action.locationId)return failure('choose-location');
   wardrobe={...state.wardrobe,[action.pieceId]:'ready'};
   next.placements[action.pieceId]={locationId:action.locationId,state:action.placed?'in-place':'pending',confirmedAt:action.placed?at:0};
   next.putaway=null;
  }
 }else if(action.type==='discard-putaway')next.putaway=null;
 else return failure('invalid');
 next.revision=s.revision+1;
 const value={...state,wardrobe,storage:next};
 return validClothingStorage(next,value,catalog)?{ok:true,reason:'',value}:failure('invalid');
}
export function changeClothingStorage(state,action,catalog,expectedRevision,at=Date.now()){
 if(!WARDROBE_FEATURES.storage)return failure('paused');const r=legacyChangeClothingStorage(state,action,catalog,expectedRevision,at);if(!r.ok||state.version!==2)return r;
 try{let value=r.value;if(action.type==='putaway-confirm'){if(action.laundry&&state.entries?.[action.pieceId]?.revision!==action.expectedEntryRevision)return failure('changed');const e=wardrobeEntry(state,action.pieceId);if(!e)return failure('missing');value={...value,entries:{...state.entries,[e.pieceId]:{...e,availability:'ready',careStage:'none',pendingCare:[],revision:e.revision+1,updatedAt:at}}};value.wardrobe=wardrobeIndex(value.entries);if(action.laundry&&action.placed){const linked=finishLaundryPutaway(value,action.laundry,action.pieceId,at,state,catalog);if(!linked)return failure('changed');value=linked;}}
 else if(action.type==='putaway-draft'&&action.ironing==='needed'){const e=wardrobeEntry(state,action.pieceId);if(e){value={...value,entries:{...state.entries,[e.pieceId]:{...e,availability:'unavailable',careStage:'needsIron',pendingCare:[...new Set([...e.pendingCare,'needsIron'])],revision:e.revision+1,updatedAt:at}}};value.wardrobe=wardrobeIndex(value.entries);if(value.storage.placements[e.pieceId]?.state==='in-place')value.storage.placements[e.pieceId]={...value.storage.placements[e.pieceId],state:'pending',confirmedAt:0};}}
 return {ok:true,reason:'',value:prepareClothingWrite(state,value,catalog,at)};}catch{return failure('check-first');}
}
/** Called for existing wardrobe writes too, so laundry/removal cannot leave a
 * stale claim that a garment is still put away. No storage is added to old data. */
export function reconcileClothingStorage(state,catalog,previous){
 if(!state.storage)return state;
 const s=state.storage,owned=new Set(storagePieces(state,catalog).map(p=>p.id));
 const placements=Object.fromEntries(Object.entries(s.placements).filter(([id])=>owned.has(id)).map(([id,p])=>[id,p.state==='in-place'&&state.wardrobe[id]!=='ready'?{...p,state:'pending',confirmedAt:0}:p]));
 const putaway=s.putaway&&(!owned.has(s.putaway.pieceId)||(previous&&previous.wardrobe[s.putaway.pieceId]!==state.wardrobe[s.putaway.pieceId]))?null:s.putaway;
 if(JSON.stringify(placements)===JSON.stringify(s.placements)&&putaway===s.putaway)return state;
 return {...state,storage:{...s,revision:s.revision+1,placements,putaway}};
}
export function clothingPlacementLabel(state,id){
 const s=clothingStorage(state),p=s.placements[id],name=p?storagePath(s,p.locationId):'';
 return name?(p.state==='in-place'&&state.wardrobe[id]==='ready'?'Đã cất · ':'Nơi thường cất · ')+name:'';
}
export function undoClothingStorage(state,before,afterRevision,afterWardrobe,catalog,afterEntries,afterCareRevision,afterLaundryRevision){
 const s=clothingStorage(state);
 if(afterLaundryRevision!==undefined&&(state.laundryFlow?.revision||0)!==afterLaundryRevision)return failure('changed');
 if(s.revision!==afterRevision||JSON.stringify(state.wardrobe)!==JSON.stringify(afterWardrobe))return failure('changed');
 if(state.version===2&&(JSON.stringify(state.entries)!==JSON.stringify(afterEntries)||(state.care?.revision||0)!==afterCareRevision))return failure('changed');
 if(!object(before)||!object(before.wardrobe)||!Object.entries(before.wardrobe).every(([id,status])=>catalog.some(p=>p.id===id&&p.kind!=='none')&&['ready','laundry'].includes(status)))return failure('missing');
 const storage={...structuredClone(clothingStorage(before)),revision:s.revision+1},value={...state,wardrobe:{...before.wardrobe},storage,...(afterLaundryRevision!==undefined?{laundryFlow:before.laundryFlow?{...structuredClone(before.laundryFlow),revision:(state.laundryFlow?.revision||0)+1}:undefined}:{}),...(state.version===2?{entries:Object.fromEntries(Object.entries(before.entries||{}).map(([id,e])=>[id,{...e,revision:(state.entries[id]?.revision||e.revision)+1,updatedAt:Date.now()}]))}:{})};
 return validClothingStorage(storage,value,catalog)?{ok:true,reason:'',value}:failure('missing');
}
export function clothingStorageText(state,catalog){
 if(!state.storage)return '';
 const s=state.storage;
 return ['NƠI CẤT DO BẠN GHI',...s.locations.map(l=>'- '+storagePath(s,l.id)+' · '+(STORAGE_KINDS.find(([id])=>id===l.kind)?.[1]||'Nơi khác')+(l.note?' · '+l.note:'')),...s.groups.map(g=>'- Nhóm: '+g.name+' · '+(storagePath(s,g.locationId)||'Chưa chọn nơi')+(g.note?' · '+g.note:'')),...storagePieces(state,catalog).filter(p=>s.placements[p.id]).map(p=>{const at=s.placements[p.id];return '- '+p.name+' · Nơi thường cất: '+(storagePath(s,at.locationId)||'Chưa chọn')+' · '+(at.state==='in-place'?'Bạn đã xác nhận cất':'Chưa xác nhận cất');}),...s.runs.map(r=>'- Lượt sắp '+r.locationName+' · '+(r.status==='done'?'Đã thử và lưu kết quả':'Đang làm bước '+(r.step+1))+(r.note?' · '+r.note:'')),s.putaway?'Lượt cất đang để làm tiếp. Chưa xác nhận món đã khô hoặc đã cất.':''].filter(Boolean).join('\n');
}
