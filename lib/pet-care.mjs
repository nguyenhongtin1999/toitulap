import {createRecordId} from './record-id.mjs';
import {validTaskDate} from './task-records.mjs';
import {vietnamNow} from './quick-start.mjs';
import {petIdentity,validPetIdentity} from './pet-identity.mjs';

export const PET_LIMITS={pets:5,routine:10,days:120,milestones:80,costs:150,supplies:60,observations:60,memories:40,budgets:30,plans:30,bytes:140000};
export const PET_APPETITE={unknown:'Chưa ghi',usual:'Như thường lệ',less:'Ăn ít hơn',more:'Ăn nhiều hơn'};
export const PET_ENERGY={unknown:'Chưa ghi',usual:'Như thường lệ',quiet:'Yên hơn thường lệ',restless:'Bồn chồn hơn'};
export const PET_MEMORY_KINDS={first:'Lần đầu',habit:'Nếp quen',joy:'Vui nhỏ',other:'Điều muốn nhớ'};
export const PET_SCENARIO_IDS=['welcome','workday','shared','move','visit','away'];
export const PET_PLAN_STEPS=['place','supplies','routine','contact','helper'];
export const PET_GUIDE_IDS=['before','water','corner','dog-play','cat-play','away','vet','urgent','cat-carrier','cat-moving','cat-hide','cat-scratch','cat-touch','dog-rest','dog-reward','dog-company','dog-toys','diet-change','poison','weight','shared-home','workday','cost-plan','sitter-check'];
export const PET_SPECIES={cat:'Mèo',dog:'Chó',other:'Bé khác'};
export const PET_COST_CATEGORIES={food:'Ăn uống',hygiene:'Vệ sinh',vet:'Thú y',gear:'Đồ dùng',other:'Khác'};
export const PET_AWAY_CHECKS=[{id:'person',title:'Đã trao đổi với người trông'},{id:'routine',title:'Đã ghi nếp ăn và sinh hoạt'},{id:'contact',title:'Đã kiểm tra liên hệ chủ và thú y'},{id:'supplies',title:'Đã chuẩn bị đồ dùng cần thiết'},{id:'safe',title:'Đã kiểm tra chỗ ở và lối ra vào'},{id:'confirm',title:'Đã thống nhất cách cập nhật tình hình'}];
const obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const keys=(v,allowed)=>obj(v)&&Object.keys(v).length===allowed.length&&Object.keys(v).every(k=>allowed.includes(k));
const shape=(v,required,optional)=>obj(v)&&required.every(k=>Object.hasOwn(v,k))&&Object.keys(v).every(k=>required.includes(k)||optional.includes(k));
const str=(v,n)=>typeof v==='string'&&v.length<=n;
const title=(v,n)=>str(v,n)&&!!v.trim();
const id=v=>title(v,120)&&!/[^A-Za-z0-9:_-]/.test(v);
const stamp=v=>Number.isSafeInteger(v)&&v>=0&&v<=8640000000000000;
const optionalDay=v=>v===''||validTaskDate(v);
const clock=v=>typeof v==='string'&&v.length===5&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const unique=(v,key)=>new Set(v.map(key)).size===v.length;
const list=(v,max,test,key=r=>r.id)=>Array.isArray(v)&&v.length<=max&&unique(v,key)&&v.every(test);
const dayAt=at=>vietnamNow(new Date(at)).day;
const month=v=>typeof v==='string'&&v.length===7&&validTaskDate(v+'-01');
/** Missing extras are a read-only default for v240 records; no migration write on opening. @returns {import('./pet-types').PetExtras} */
export const petExtras=s=>s.extras||{observations:[],memories:[],budgets:[],plans:[],savedGuides:[]};
/** @returns {import('./pet-types').PetDetails} */
export const petDetails=p=>({...{breed:'',sex:'unknown',likes:'',avoid:''},...p.details});
function validDetails(d){return keys(d,['breed','sex','likes','avoid'])&&str(d.breed,100)&&['unknown','female','male'].includes(d.sex)&&str(d.likes,400)&&str(d.avoid,400);}
function validExtras(e,pets,at){
 const owns=petId=>pets.some(p=>p.id===petId);
 if(!keys(e,['observations','memories','budgets','plans','savedGuides']))return false;
 if(!list(e.observations,60,r=>keys(r,['id','petId','day','at','weight','appetite','energy','note'])&&id(r.id)&&owns(r.petId)&&validTaskDate(r.day)&&r.day<=dayAt(at)&&stamp(r.at)&&r.at>0&&r.at<=at&&str(r.weight,7)&&(r.weight===''||/^\d{1,3}(\.\d{1,3})?$/.test(r.weight)&&Number(r.weight)>0)&&Object.hasOwn(PET_APPETITE,r.appetite)&&Object.hasOwn(PET_ENERGY,r.energy)&&str(r.note,1500)&&(r.weight!==''||r.appetite!=='unknown'||r.energy!=='unknown'||!!r.note.trim())))return false;
 if(!list(e.memories,40,r=>keys(r,['id','petId','day','title','note','kind','sticker'])&&id(r.id)&&owns(r.petId)&&validTaskDate(r.day)&&r.day<=dayAt(at)&&title(r.title,100)&&str(r.note,1200)&&Object.hasOwn(PET_MEMORY_KINDS,r.kind)&&['paw','heart','star','ball'].includes(r.sticker)))return false;
 if(!list(e.budgets,30,r=>keys(r,['petId','month','amount'])&&owns(r.petId)&&month(r.month)&&str(r.amount,11)&&r.amount.length>0&&!/\D/.test(r.amount),r=>r.petId+'|'+r.month))return false;
 if(!list(e.plans,30,r=>keys(r,['petId','scenario','checks'])&&owns(r.petId)&&PET_SCENARIO_IDS.includes(r.scenario)&&Array.isArray(r.checks)&&r.checks.length<=5&&unique(r.checks,k=>k)&&r.checks.every(k=>PET_PLAN_STEPS.includes(k)),r=>r.petId+'|'+r.scenario))return false;
 return Array.isArray(e.savedGuides)&&e.savedGuides.length<=PET_GUIDE_IDS.length&&unique(e.savedGuides,k=>k)&&e.savedGuides.every(k=>PET_GUIDE_IDS.includes(k));
}
/** @returns {import('./pet-types').PetState} */
export const emptyPets=()=>({version:1,updatedAt:0,selected:'',pets:[],days:[],milestones:[],costs:[],supplies:[],away:[]});
export function routineFor(species){
 const titles=species==='cat'?['Kiểm tra nước uống','Chuẩn bị bữa theo nếp của bé','Dọn khay vệ sinh','Chơi và quan sát bé']:species==='dog'?['Kiểm tra nước uống','Chuẩn bị bữa theo nếp của bé','Vận động phù hợp với bé','Dọn chỗ sinh hoạt','Chơi và quan sát bé']:['Kiểm tra kế hoạch chăm đúng loài','Quan sát bé và vệ sinh chỗ ở'];
 return titles.map(title=>({id:createRecordId(),title}));
}
/** @param {import('./pet-types').PetSpecies} [species] @returns {import('./pet-types').PetProfile} */
export const newPet=(species='cat')=>({id:createRecordId(),name:'',species,birthday:'',food:'',care:'',ownerPhone:'',vetName:'',vetPhone:'',routine:routineFor(species)});
/** @returns {import('./pet-types').PetAway} */
export const emptyPetAway=petId=>({petId,title:'',from:'',until:'',carer:'',phone:'',note:'',checks:[]});
export function validPets(v){
 if(!shape(v,['version','updatedAt','selected','pets','days','milestones','costs','supplies','away'],['extras'])||v.version!==1||!stamp(v.updatedAt)||JSON.stringify(v).length>PET_LIMITS.bytes)return false;
 if(!list(v.pets,5,p=>shape(p,['id','name','species','birthday','food','care','ownerPhone','vetName','vetPhone','routine'],['details','identity'])&&(p.details===undefined||validDetails(p.details))&&(p.identity===undefined||validPetIdentity(p.identity,dayAt(v.updatedAt),p.birthday))&&id(p.id)&&title(p.name,60)&&Object.hasOwn(PET_SPECIES,p.species)&&optionalDay(p.birthday)&&(!p.birthday||p.birthday<=dayAt(v.updatedAt))&&str(p.food,1500)&&str(p.care,2000)&&str(p.ownerPhone,50)&&str(p.vetName,100)&&str(p.vetPhone,50)&&list(p.routine,10,r=>keys(r,['id','title'])&&id(r.id)&&title(r.title,120))&&unique(p.routine,r=>r.title.trim().toLowerCase())))return false;
 if(v.extras!==undefined&&!validExtras(v.extras,v.pets,v.updatedAt))return false;
 const owns=petId=>v.pets.some(p=>p.id===petId);
 if(typeof v.selected!=='string'||(v.pets.length?!owns(v.selected):v.selected!==''))return false;
 if(!list(v.days,120,d=>keys(d,['petId','day','items','note'])&&owns(d.petId)&&validTaskDate(d.day)&&d.day<=dayAt(v.updatedAt)&&str(d.note,2000)&&list(d.items,10,r=>keys(r,['id','title','done','at'])&&id(r.id)&&title(r.title,120)&&typeof r.done==='boolean'&&stamp(r.at)&&(r.done?r.at>0&&r.at<=v.updatedAt&&dayAt(r.at)===d.day:r.at===0)),d=>d.petId+'|'+d.day))return false;
 if(!list(v.milestones,80,r=>keys(r,['id','petId','title','day','time','note','done'])&&id(r.id)&&owns(r.petId)&&title(r.title,120)&&validTaskDate(r.day)&&(r.time===''||clock(r.time))&&str(r.note,1500)&&typeof r.done==='boolean'))return false;
 if(!list(v.costs,150,r=>keys(r,['id','petId','title','day','amount','category'])&&id(r.id)&&owns(r.petId)&&title(r.title,120)&&validTaskDate(r.day)&&str(r.amount,11)&&!/\D/.test(r.amount)&&Object.hasOwn(PET_COST_CATEGORIES,r.category)))return false;
 if(!list(v.supplies,60,r=>keys(r,['id','petId','title','needed'])&&id(r.id)&&owns(r.petId)&&title(r.title,120)&&typeof r.needed==='boolean'))return false;
 return list(v.away,5,r=>keys(r,['petId','title','from','until','carer','phone','note','checks'])&&owns(r.petId)&&str(r.title,100)&&optionalDay(r.from)&&optionalDay(r.until)&&(!r.from||!r.until||r.until>=r.from)&&str(r.carer,100)&&str(r.phone,50)&&str(r.note,2000)&&Array.isArray(r.checks)&&r.checks.length<=6&&unique(r.checks,x=>x)&&r.checks.every(k=>PET_AWAY_CHECKS.some(c=>c.id===k)),r=>r.petId);
}
function finish(s,patch,at){
 if(!validPets(s))throw new Error('Chưa đọc được bản Thú cưng. Hãy mở lại bản lưu.');
 if(!stamp(at)||at<s.updatedAt)throw new Error('Giờ thiết bị đã thay đổi. Kiểm tra giờ rồi thử lại.');
 const next={...s,...patch,updatedAt:at};
 const limits={pets:[5,'hồ sơ'],days:[120,'ngày chăm'],milestones:[80,'mốc'],costs:[150,'khoản chi'],supplies:[60,'món đồ']};
 for(const [group,[max,label]] of Object.entries(limits))if(next[group]?.length>max)throw new Error(`Đã đủ ${max} ${label} cho tất cả các bé. Tải bản sao và xóa mục không cần trước khi thêm.`);
 for(const [group,label] of [['observations','lần quan sát'],['memories','kỷ niệm'],['budgets','dự tính tháng'],['plans','bộ chuẩn bị']])if(next.extras?.[group]?.length>PET_LIMITS[group])throw new Error(`Đã đủ ${PET_LIMITS[group]} ${label}. Tải bản sao và xóa mục không cần trước khi thêm.`);
 if(!validPets(next))throw new Error('Chưa lưu được: kiểm tra ngày, nội dung và giới hạn. Tải bản sao rồi xóa mục không cần nếu đã đầy.');
 return next;
}
function petOf(s,petId){const p=s.pets.find(p=>p.id===petId);if(!p)throw new Error('Bé này không còn trong bản lưu.');return p;}
export function petRoutineFromText(raw,previous=[]){
 const titles=raw.split('\n').map(t=>t.trim()).filter(Boolean);
 if(titles.length>10||titles.some(t=>t.length>120)||!unique(titles,t=>t.toLowerCase()))throw new Error('Tối đa 10 dòng, mỗi dòng 120 ký tự; hãy gộp các dòng trùng nhau.');
 return titles.map(title=>({id:previous.find(r=>r.title===title)?.id||createRecordId(),title}));
}
export function savePetProfile(s,pet,at=Date.now()){
 const p={...pet,name:pet.name.trim(),routine:pet.routine.map(r=>({...r,title:r.title.trim()}))};
 return finish(s,{pets:s.pets.some(r=>r.id===p.id)?s.pets.map(r=>r.id===p.id?p:r):[...s.pets,p],selected:s.selected||p.id},at);
}
export function selectPet(s,petId,at=Date.now()){petOf(s,petId);return finish(s,{selected:petId},at);}
/** Patch only the chosen pet's current identity, preserving concurrent care and profile changes. */
export function savePetIdentity(s,petId,patch,at=Date.now()){
 const pet=petOf(s,petId),identity={...petIdentity(pet),...patch};
 return finish(s,{pets:s.pets.map(p=>p.id===petId?{...p,identity}:p)},at);
}
export function removePetIdentity(s,petId,at=Date.now()){
 return savePetIdentity(s,petId,{photo:'',theme:'rose',hidden:true},at);
}
export function savePetRemembrance(s,petId,row,at=Date.now()){
 if(!['missing','passed'].includes(row.reason))throw new Error('Hãy chọn bé đang mất tích hoặc đã qua đời.');
 return savePetIdentity(s,petId,{status:'memorial',memorialReason:row.reason,memorialDay:row.memorialDay,tribute:row.tribute,lastSeen:row.reason==='missing'?row.lastSeen:''},at);
}
/** A deliberate return to care keeps the previous note as a memory instead of discarding it. */
export function restorePetCompanion(s,petId,at=Date.now()){
 const p=petOf(s,petId),i=petIdentity(p);let next=s;
 if(i.status==='memorial'&&(i.tribute.trim()||i.lastSeen))next=savePetExtra(next,'memories',{id:createRecordId(),petId,day:i.memorialDay||dayAt(at),title:i.memorialReason==='missing'?'Những ngày chờ bé về':'Lời thương đã ghi',note:[i.tribute,i.lastSeen&&'Nơi thấy bé lần cuối: '+i.lastSeen].filter(Boolean).join('\n'),kind:'other',sticker:'heart'},at);
 return savePetIdentity(next,petId,{status:'active',memorialDay:'',tribute:'',memorialReason:'',lastSeen:''},at);
}
export function removePet(s,petId,at=Date.now()){
 petOf(s,petId);const pets=s.pets.filter(p=>p.id!==petId),patch={pets,selected:s.selected===petId?pets[0]?.id||'':s.selected};
 for(const k of ['days','milestones','costs','supplies','away'])patch[k]=s[k].filter(r=>r.petId!==petId);
 if(s.extras){patch.extras={...s.extras};for(const k of ['observations','memories','budgets','plans'])patch.extras[k]=s.extras[k].filter(r=>r.petId!==petId);}
 return finish(s,patch,at);
}
/** Read-only: opening a day never creates a saved record. @returns {import('./pet-types').PetDay} */
export function petDay(s,petId,day){
 const pet=petOf(s,petId);if(!validTaskDate(day))throw new Error('Ngày chưa hợp lệ.');
 const row=s.days.find(d=>d.petId===petId&&d.day===day);
 return row?{...row,items:row.items.map(i=>({...i}))}:{petId,day,items:pet.routine.map(r=>({...r,done:false,at:0})),note:''};
}
function saveDay(s,row,at){if(row.day!==dayAt(at))throw new Error('Đã sang ngày mới. Mở lại Nhịp ngày trước khi ghi.');return finish(s,{days:s.days.some(d=>d.petId===row.petId&&d.day===row.day)?s.days.map(d=>d.petId===row.petId&&d.day===row.day?row:d):[...s.days,row]},at);}
export function togglePetCare(s,petId,day,itemId,at=Date.now()){
 const row=petDay(s,petId,day);if(!row.items.some(i=>i.id===itemId))throw new Error('Bước này đã thay đổi. Mở lại danh sách.');
 return saveDay(s,{...row,items:row.items.map(i=>i.id===itemId?{...i,done:!i.done,at:i.done?0:at}:i)},at);
}
export function savePetDayNote(s,petId,day,note,at=Date.now()){return saveDay(s,{...petDay(s,petId,day),note},at);}
export function deletePetDay(s,petId,day,at=Date.now()){return finish(s,{days:s.days.filter(d=>d.petId!==petId||d.day!==day)},at);}
export function savePetRow(s,kind,row,at=Date.now()){
 if(!['milestones','costs','supplies'].includes(kind))throw new Error('Nhóm dữ liệu chưa hợp lệ.');
 petOf(s,row.petId);const previous=s[kind].find(r=>r.id===row.id);
 if(previous&&previous.petId!==row.petId)throw new Error('Mục này thuộc một bé khác.');
 const next={...row,title:row.title.trim()};
 return finish(s,{[kind]:previous?s[kind].map(r=>r.id===row.id?next:r):[...s[kind],next]},at);
}
export function deletePetRow(s,kind,petId,rowId,at=Date.now()){
 if(!['milestones','costs','supplies'].includes(kind))throw new Error('Nhóm dữ liệu chưa hợp lệ.');
 return finish(s,{[kind]:s[kind].filter(r=>r.petId!==petId||r.id!==rowId)},at);
}
export function savePetAway(s,row,at=Date.now()){petOf(s,row.petId);return finish(s,{away:s.away.some(r=>r.petId===row.petId)?s.away.map(r=>r.petId===row.petId?{...row,checks:[...row.checks]}:r):[...s.away,{...row,checks:[...row.checks]}]},at);}
/** @returns {{known:number;unknown:number;rows:import('./pet-types').PetCost[]}} */
export function petMonthlyCosts(s,petId,month){
 if(typeof month!=='string'||month.length!==7||!validTaskDate(month+'-01'))throw new Error('Tháng chưa hợp lệ.');
 const rows=s.costs.filter(r=>r.petId===petId&&r.day.startsWith(month));
 return {known:rows.reduce((sum,r)=>sum+(r.amount===''?0:Number(r.amount)),0),unknown:rows.filter(r=>r.amount==='').length,rows};
}
export function petPhoneHref(raw){
 if(typeof raw!=='string'||/[^+0-9() .-]/.test(raw))return '';
 const n=raw.replace(/[() .-]/g,'');return /^\+?\d{7,15}$/.test(n)?'tel:'+n:'';
}
export function petHandoffText(s,petId){
 const p=petOf(s,petId),a=s.away.find(r=>r.petId===petId)||emptyPetAway(petId),d=petDetails(p),v=x=>x||'Chưa ghi';
 return `PHIẾU CHĂM ${p.name.toLocaleUpperCase('vi-VN')}\n${v(a.title)}\nTừ ${v(a.from)} đến ${v(a.until)}\nNgười trông: ${v(a.carer)} · ${v(a.phone)}\n\nNẾP ĂN\n${v(p.food)}\n\nNHỊP SINH HOẠT\n${p.routine.map(r=>'• '+r.title).join('\n')||'Chưa ghi'}\n\nĐIỀU CẦN BIẾT\n${v(p.care)}\nBé thích: ${v(d.likes)}\nCần tránh / lưu ý: ${v(d.avoid)}\n\nLIÊN HỆ\nChủ: ${v(p.ownerPhone)}\nThú y: ${v(p.vetName)} · ${v(p.vetPhone)}\n\nDẶN RIÊNG KHI ĐI VẮNG\n${v(a.note)}\n\nNội dung do chủ ghi. Cần trao đổi và xác nhận trực tiếp với người trông; phiếu này chưa xác nhận việc nhận chăm.`;
}
export function petHistoryText(s,petId){
 const p=petOf(s,petId);return `NHỊP CHĂM · ${p.name}\nDấu tích do bạn ghi nhận.\n\n`+s.days.filter(r=>r.petId===petId).sort((a,b)=>b.day.localeCompare(a.day)).map(d=>`${d.day}\n${d.items.map(i=>`${i.done?'[x]':'[ ]'} ${i.title}${i.done?' · '+vietnamNow(new Date(i.at)).time:''}`).join('\n')}\nGhi chú: ${d.note||'Chưa ghi'}`).join('\n\n');
}

export function savePetExtra(s,kind,row,at=Date.now()){
 if(!['observations','memories'].includes(kind))throw new Error('Nhóm dữ liệu chưa hợp lệ.');
 petOf(s,row.petId);const e=petExtras(s),previous=e[kind].find(r=>r.id===row.id);
 if(previous&&previous.petId!==row.petId)throw new Error('Mục này thuộc một bé khác.');
 const next={...row,...(kind==='memories'?{title:row.title.trim()}:{}),...(kind==='observations'?{at:previous?.at||at}:{})};
 return finish(s,{extras:{...e,[kind]:previous?e[kind].map(r=>r.id===row.id?next:r):[...e[kind],next]}},at);
}
export function deletePetExtra(s,kind,petId,rowId,at=Date.now()){
 if(!['observations','memories'].includes(kind))throw new Error('Nhóm dữ liệu chưa hợp lệ.');
 const e=petExtras(s);return finish(s,{extras:{...e,[kind]:e[kind].filter(r=>r.petId!==petId||r.id!==rowId)}},at);
}
export function savePetBudget(s,row,at=Date.now()){
 petOf(s,row.petId);const e=petExtras(s),exists=e.budgets.some(r=>r.petId===row.petId&&r.month===row.month);
 return finish(s,{extras:{...e,budgets:exists?e.budgets.map(r=>r.petId===row.petId&&r.month===row.month?{...row}:r):[...e.budgets,{...row}]}},at);
}
export function deletePetBudget(s,petId,month,at=Date.now()){const e=petExtras(s);return finish(s,{extras:{...e,budgets:e.budgets.filter(r=>r.petId!==petId||r.month!==month)}},at);}
export function togglePetPlan(s,petId,scenario,step,at=Date.now()){
 petOf(s,petId);if(!PET_SCENARIO_IDS.includes(scenario)||!PET_PLAN_STEPS.includes(step))throw new Error('Bước chuẩn bị chưa hợp lệ.');
 const e=petExtras(s),row=e.plans.find(r=>r.petId===petId&&r.scenario===scenario)||{petId,scenario,checks:[]};
 const next={...row,checks:row.checks.includes(step)?row.checks.filter(k=>k!==step):[...row.checks,step]};
 return finish(s,{extras:{...e,plans:e.plans.some(r=>r.petId===petId&&r.scenario===scenario)?e.plans.map(r=>r.petId===petId&&r.scenario===scenario?next:r):[...e.plans,next]}},at);
}
export function togglePetGuide(s,guideId,at=Date.now()){
 if(!PET_GUIDE_IDS.includes(guideId))throw new Error('Nội dung này không còn trong thư viện.');
 const e=petExtras(s);return finish(s,{extras:{...e,savedGuides:e.savedGuides.includes(guideId)?e.savedGuides.filter(k=>k!==guideId):[...e.savedGuides,guideId]}},at);
}
export function petBudgetSummary(s,petId,month){
 const totals=petMonthlyCosts(s,petId,month),budget=petExtras(s).budgets.find(r=>r.petId===petId&&r.month===month)||null;
 const categories=Object.entries(PET_COST_CATEGORIES).map(([id,label])=>({id,label,amount:totals.rows.filter(r=>r.category===id).reduce((sum,r)=>sum+(r.amount===''?0:Number(r.amount)),0)}));
 return {...totals,budget,remaining:budget?Number(budget.amount)-totals.known:null,categories};
}
export function petAge(birthday,today){
 if(!birthday||!validTaskDate(birthday)||!validTaskDate(today)||birthday>today)return '';
 let months=(Number(today.slice(0,4))-Number(birthday.slice(0,4)))*12+Number(today.slice(5,7))-Number(birthday.slice(5,7));if(today.slice(8)<birthday.slice(8))months--;
 if(months<1)return 'Dưới 1 tháng';const years=Math.floor(months/12),rest=months%12;return [years?years+' tuổi':'',rest?rest+' tháng':''].filter(Boolean).join(' ');
}
export function petObservationText(s,petId){
 const p=petOf(s,petId),rows=petExtras(s).observations.filter(r=>r.petId===petId).sort((a,b)=>b.day.localeCompare(a.day)||b.at-a.at);
 return `SỔ QUAN SÁT · ${p.name}\nThông tin do bạn ghi, không đánh giá sức khỏe.\n\n`+rows.map(r=>`${r.day}\nCân nặng: ${r.weight?r.weight+' kg':'Chưa ghi'}\nĂn uống: ${PET_APPETITE[r.appetite]}\nSinh hoạt: ${PET_ENERGY[r.energy]}\nGhi chú: ${r.note||'Chưa ghi'}`).join('\n\n');
}
export function petProfileText(s,petId){
 const p=petOf(s,petId),d=petDetails(p),v=x=>x||'Chưa ghi';
 return `THẺ HỒ SƠ · ${p.name}\nLoài: ${PET_SPECIES[p.species]}\nGiống / mô tả: ${v(d.breed)}\nGiới tính: ${d.sex==='female'?'Cái':d.sex==='male'?'Đực':'Chưa ghi'}\nNgày sinh: ${v(p.birthday)}\n\nBÉ THÍCH\n${v(d.likes)}\nCẦN TRÁNH / LƯU Ý\n${v(d.avoid)}\n\nNẾP ĂN\n${v(p.food)}\n\nNHỊP CHĂM\n${p.routine.map(r=>'• '+r.title).join('\n')||'Chưa ghi'}\n\nGHI CHÚ\n${v(p.care)}\n\nLIÊN HỆ CHỦ\n${v(p.ownerPhone)}\nTHÚ Y ĐÃ GHI\n${v(p.vetName)} · ${v(p.vetPhone)}\n\nNội dung do bạn ghi, chưa xác minh hoặc chẩn đoán.`;
}
