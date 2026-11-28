import {HOME_APP_NAME} from './app-names.mjs';
import {checklistSituationKind,validChecklistContext} from './checklist-context.mjs';
import {checklistDay} from './checklists.mjs';
import {PAPER_TEMPLATES} from '../content/papers-catalog.ts';
import {RECIPES} from '../content/meal-catalog.ts';
import {recipeInventory,ingredientMatches} from './meal-os.mjs';
import {PACK_STATES,type LifeValues,type LifeGroup} from './life-tools.ts';
import {todayReminders} from './today-view.mjs';
import {foldText} from './everyday-math.mjs';
import {validLifeRecord} from './life-records.mjs';
import {LIFE_KEYS} from './life-tools.ts';
import type {ChecklistToolTarget} from './checklist-tools';

export type SituationKind='send'|'appointment'|'trip'|'room'|'bill'|'meal';
export type ChecklistContext={version:1;kind:SituationKind;recordKind:'manual'|'dossier'|'reminder'|'packing'|'trip'|'room'|'payment'|'meal'|'recipe';recordId:string;label:string;occurrence:string;fingerprint:string;fields:Record<string,string>;paperIds?:string[]};
export type SituationOption={key:string;label:string;context:ChecklistContext};
export type SituationFact={label:string;value:string};
export type SituationView={state:'live'|'manual'|'missing'|'conflict'|'loading';changed:boolean;fingerprint:string;facts:SituationFact[];gaps:string[];missing:string[];carry:string[];actions:ChecklistToolTarget[];sourceNote:string};
type Conflicts=Partial<Record<LifeGroup,unknown>>;
const groups:Record<SituationKind,LifeGroup>={send:'papers',appointment:'diary',trip:'packing',room:'moving',bill:'finance',meal:'pantry'};
const fingerprint=(value:unknown)=>{let n=2166136261;for(const c of JSON.stringify(value)){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}return (n>>>0).toString(16).padStart(8,'0');};
const lines=(value='')=>[...new Set(value.split(/\n/).map(s=>s.trim()).filter(Boolean))];
const dateLabel=(value:string)=>value?value.split('-').reverse().join('/'):'Chưa ghi';
const fact=(label:string,value:string|undefined)=>({label,value:value?.trim()||'Chưa ghi'});
const option=(kind:SituationKind,recordKind:ChecklistContext['recordKind'],recordId:string,label:string,fields:Record<string,string>={},occurrence=''):SituationOption=>({key:JSON.stringify([recordKind,recordId,occurrence]),label,context:{version:1,kind,recordKind,recordId,label:label.slice(0,80),occurrence,fingerprint:'',fields}});

/** Explicitly choosing a saved record is allowed even with recommendation history disabled. */
export function checklistSituationOptions(templateId:string,values:LifeValues,at:number,conflicts:Conflicts={}):SituationOption[]{
 const kind=checklistSituationKind(templateId) as SituationKind|null;if(!kind||conflicts[groups[kind]])return [];
 let rows:SituationOption[]=[];
 if(kind==='send')rows=PAPER_TEMPLATES.filter(t=>values.papers.dossiers[t.id]?.saved).map(t=>option(kind,'dossier',t.id,t.title,{recipient:values.papers.dossiers[t.id].tracking?.recipient||''}));
 if(kind==='appointment')rows=todayReminders(values.diary.reminders,at).filter((r:{active?:boolean})=>r.active!==false).map((r:{id:string;title:string;occurrence:string;time:string})=>option(kind,'reminder',r.id,r.title,{day:r.occurrence,time:r.time},r.occurrence));
 if(kind==='trip'){
  if(values.packing.updatedAt>0&&values.packing.items.length)rows.push(option(kind,'packing','current',values.packing.title||'Danh sách đang soạn'));
  rows.push(...(values.packing.trips||[]).map(t=>option(kind,'trip',t.id,t.name)));
 }
 if(kind==='room')rows=values.moving.rooms.map(r=>option(kind,'room',r.id,r.name,{rent:r.rent,fees:r.utilities,deposit:r.deposit,observations:r.note}));
 if(kind==='bill')rows=values.finance.lines.filter(r=>r.kind==='expense').map(r=>option(kind,'payment',r.id,r.title,{amount:r.amount,due:r.day}));
 if(kind==='meal'){
  rows=values.pantry.meals.slice().sort((a,b)=>b.day.localeCompare(a.day)).map(m=>option(kind,'meal',m.id,m.title,{ingredients:m.ingredients,note:m.note}));
  rows.push(...RECIPES.map(r=>option(kind,'recipe',r.id,r.title,{ingredients:r.ingredients.map(i=>i.name).join('\n')})));
 }
 return rows.map(row=>({...row,context:{...row.context,fingerprint:checklistSituationView(row.context,values,at,conflicts).fingerprint}}));
}

export function makeChecklistSituation(templateId:string,selected:SituationOption|null,label:string,fields:Record<string,string>,paperIds:string[],manualId:string):ChecklistContext{
 const kind=checklistSituationKind(templateId) as SituationKind;
 const context:ChecklistContext={...(selected?.context||{version:1,kind,recordKind:'manual',recordId:manualId,occurrence:'',fingerprint:''}),label:label.trim(),fields:{...fields},...(kind==='send'?{paperIds:[...paperIds]}:{})};
 if(!validChecklistContext(context,templateId))throw new Error('Kiểm tra tên phiếu, ngày, giờ và độ dài các mục trước khi lưu.');
 return context;
}

/** Live facts never tick an item, confirm a payment or alter a source record. */
export function checklistSituationView(context:ChecklistContext,values:LifeValues,at:number,conflicts:Conflicts={},ready=true):SituationView{
 const result:SituationView={state:context.recordKind==='manual'?'manual':'live',changed:false,fingerprint:'',facts:[],gaps:[],missing:[],carry:[],actions:[],sourceNote:'Theo dữ liệu bạn đã ghi; dấu tích của phiếu được lưu riêng.'};
 const group=groups[context.kind],manual=context.recordKind==='manual',needsSource=!manual||context.kind==='meal'||context.kind==='send'&&!!context.paperIds?.length;
 if(!ready)return {...result,state:'loading',sourceNote:'Đang mở dữ liệu liên kết…'};
 if(needsSource&&conflicts[group])return {...result,state:'conflict',sourceNote:'Dữ liệu liên kết có hai bản cần lựa chọn trong công cụ.'};
 const f=context.fields;let snapshot:unknown=null,found=manual;
 if(context.kind==='send'){
  const t=manual?undefined:PAPER_TEMPLATES.find(t=>t.id===context.recordId),d=manual?undefined:values.papers.dossiers[context.recordId];
  if(!manual&&t&&d?.saved){found=true;snapshot={title:t.title,record:d};result.facts.push(fact('Hồ sơ liên kết',t.title),fact('Nơi nhận trên hồ sơ',d.tracking?.recipient));}
  const papers=(context.paperIds||[]).map(id=>values.papers.items.find(p=>p.id===id&&!p.archived));
  if(papers.length){snapshot={source:snapshot,papers};result.facts.push(fact('Giấy tờ liên kết',papers.map(p=>p?p.title+' · '+(p.state==='have'?'bạn ghi đã có':'cần xem lại'):'không còn trong tủ').join('\n')));}
  if(!f.recipient?.trim()&&!d?.tracking?.recipient?.trim())result.gaps.push('Chưa ghi người hoặc nơi nhận.');
  if(!f.body?.trim())result.gaps.push('Chưa ghi nội dung muốn gửi.');
  if(!f.files?.trim()&&!papers.some(Boolean))result.gaps.push('Chưa ghi tệp hoặc chọn giấy tờ cần dùng.');
  if(papers.some(p=>!p||p.state!=='have'))result.gaps.push('Có giấy tờ liên kết cần bổ sung hoặc kiểm tra lại.');
  result.sourceNote='Giấy tờ ở đây là thông tin nơi cất; app không đính kèm hoặc gửi tệp.';
  result.actions.push({app:'message',label:'Soạn lời từ phiếu',description:'Mở bản nháp để xem lại trước khi tự gửi.',...(f.body?.trim()?{writing:{scenario:'work',draft:f.body,source:'Checklist · '+context.label}}:{})});
  if(!manual&&t&&d?.saved)result.actions.push({app:'documents',view:'dossiers',paper:{kind:'dossier',id:t.id},label:'Hồ sơ này',description:'Mở đúng thành phần và phiếu theo dõi đã liên kết.'});
  for(const p of papers)if(p)result.actions.push({app:'documents',view:'vault',paper:{kind:'paper',id:p.id},label:p.title,description:'Xem nơi cất và trạng thái bạn đã ghi.'});
 }
 if(context.kind==='appointment'){
  const r=manual?undefined:values.diary.reminders.find(r=>r.id===context.recordId&&r.active),day=manual?f.day:context.occurrence||r?.day,time=manual?f.time:r?.time;
  if(r&&!manual){found=true;snapshot={id:r.id,title:r.title,day:r.day,time:r.time,repeat:r.repeat,active:r.active};result.actions.push({app:'calendar',reminderId:r.id,label:'Cuộc hẹn này',description:'Mở đúng lịch hẹn để đối chiếu giờ và ngày.'});}
  result.facts=[fact('Ngày hẹn',dateLabel(day||'')),fact('Giờ Việt Nam',time),fact('Địa điểm',f.place)];result.carry=lines(f.carry);
  if(!day||!time)result.gaps.push('Chưa đủ ngày và giờ hẹn.');if(!f.place?.trim())result.gaps.push('Chưa ghi địa điểm hoặc đường dẫn.');
  if(manual&&day&&time)result.actions.push({app:'calendar',reminderDraft:{title:context.label,day,time},label:'Ghi cuộc hẹn vào Lịch',description:'Xem và sửa lời nhắc trước khi lưu.'});
  result.actions.push({app:'pack',label:'Soạn đồ',description:'Xem danh sách đồ đang chuẩn bị.'});
 }
 if(context.kind==='trip'){
  const saved=context.recordKind==='trip'?values.packing.trips?.find(t=>t.id===context.recordId):undefined,packing=context.recordKind==='packing'?values.packing:saved?.data;
  if(!manual&&packing&&(context.recordKind==='trip'||packing.updatedAt>0)){found=true;snapshot={title:packing.title,context:packing.context,items:packing.items,ready:packing.ready};
   const items=packing.items.filter(i=>i.active),counts=Object.fromEntries(Object.keys(PACK_STATES).map(s=>[s,items.filter(i=>i.state===s).length]));
   result.facts=[fact('Đồ trong danh sách',`${counts.PACKED} đã xếp · ${counts.NEEDS_PREP} cần chuẩn bị · ${counts.WAITING} đang chờ`),fact('Lựa chọn còn lại',`${counts.UNDECIDED} chưa chốt · ${counts.AVAILABLE_THERE} có ở nơi đến · ${counts.NOT_TAKING} không mang`)];
   result.gaps=items.filter(i=>['NEEDS_PREP','WAITING','UNDECIDED'].includes(i.state)).map(i=>i.title+' · '+PACK_STATES[i.state]);
   const next=items.find(i=>i.state==='NEEDS_PREP')||items.find(i=>i.state==='WAITING')||items.find(i=>i.state==='UNDECIDED');
   result.actions.push({app:'pack',...(saved?{tripId:saved.id}:next?{packingItemId:next.id}:{}),label:saved?'Danh sách chuyến này':'Đồ còn cần chuẩn bị',description:saved?'Xem bản chuyến đã lưu; chọn riêng nếu muốn khôi phục.':'Mở đúng món còn thiếu hoặc đang chờ.'});
  }
  result.facts.push(fact('Khởi hành',dateLabel(f.day||'')),fact('Nơi đến',f.destination));
  if(manual)result.actions.push({app:'pack',label:'Soạn đồ',description:'Mở danh sách đồ đang chuẩn bị.'});
  result.actions.push({app:'transport',label:'Đi lại',description:'Xem phương án di chuyển cho chuyến này.'});
 }
 if(context.kind==='room'){
  const r=manual?undefined:values.moving.rooms.find(r=>r.id===context.recordId);
  if(manual)result.facts=[fact('Tiền thuê đã hỏi',f.rent),fact('Phí đã hỏi',f.fees),fact('Cọc đã hỏi',f.deposit)];
  if(!manual&&r){found=true;snapshot=r;result.facts=[fact('Tiền thuê đã ghi',r.rent),fact('Phí đã ghi',r.utilities),fact('Cọc đã ghi',r.deposit),fact('Khu vực',r.area)];result.actions.push({app:'moving',view:'rooms',roomId:r.id,label:'Phòng này',description:'Mở đúng phòng để cập nhật và so sánh.'});}
  if(!f.rent?.trim()&&!r?.rent.trim())result.gaps.push('Chưa rõ tiền thuê.');if(!f.fees?.trim()&&!r?.utilities.trim())result.gaps.push('Chưa ghi các khoản phí; chưa coi phần trống là 0.');
  result.actions.push({app:'money',view:'budget',label:'Ngân sách ở riêng',description:'Đối chiếu khả năng chi trước khi quyết định.'});
 }
 if(context.kind==='bill'){
  const b=manual?undefined:values.finance.lines.find(r=>r.id===context.recordId&&r.kind==='expense'),due=f.due||b?.day;
  if(manual){result.facts=[fact('Số tiền trên phiếu',f.amount),fact('Ngày đến hạn',dateLabel(due||''))];result.actions.push({app:'money',view:'cash',label:'Thu chi & hóa đơn',description:'Ghi khoản này trong Ví khi bạn muốn đối chiếu.'});}
  if(!manual&&b){found=true;snapshot=b;result.facts=[fact('Số tiền đang ghi',b.amount),fact('Ngày đang ghi',dateLabel(b.day)),fact('Trạng thái trong Ví',b.paid?'Bạn ghi đã trả':'Bạn chưa ghi đã trả')];result.actions.push({app:'money',view:'cash',paymentId:b.id,label:'Khoản này trong Ví',description:'Đối chiếu đúng khoản; phiếu không đổi trạng thái trả tiền.'});}
  if(!f.amount?.trim()&&!b?.amount.trim())result.gaps.push('Chưa ghi số tiền để đối chiếu.');if(!due)result.gaps.push('Chưa có ngày đến hạn đã biết.');
  if(f.unclear?.trim())result.gaps.push('Còn thông tin cần làm rõ: '+f.unclear);
  if(due)result.actions.push({app:'calendar',reminderDraft:{title:('Đối chiếu: '+context.label).slice(0,150),day:due,time:'18:00'},label:'Chọn lời nhắc xem lại',description:'Mở ngày và giờ để bạn xác nhận trước khi lưu.'});
 }
 if(context.kind==='meal'){
  const meal=context.recordKind==='meal'?values.pantry.meals.find(m=>m.id===context.recordId):null,recipe=manual?undefined:RECIPES.find(r=>r.id===(meal?.recipeId||context.recordId));
  if(!manual&&(meal||context.recordKind==='recipe'&&recipe)){found=true;snapshot={meal,recipeId:recipe?.id,items:values.pantry.items};result.actions.push({app:'meal',view:meal?'plan':'recipes',record:{kind:meal?'meal':'recipe',id:meal?.id||recipe!.id},label:meal?'Bữa này':'Công thức này',description:'Mở đúng bữa hoặc công thức đang kiểm tra.'});}
  if(manual)snapshot={items:values.pantry.items};
  const needed=recipe?.ingredients.map(i=>i.name)||lines(f.ingredients||meal?.ingredients),inventory=recipe?recipeInventory(recipe,values.pantry,checklistDay(at)):null;
  const missing=inventory?.missing||needed.filter(name=>!values.pantry.items.some(item=>!item.used&&ingredientMatches(item.title,name)));
  result.missing=[...new Set([...missing,...lines(f.missing)])];
  result.facts=[fact('Nguyên liệu theo tên đã ghi',`${needed.length-missing.length}/${needed.length} tên khớp trong Tủ lạnh`),fact('Chưa thấy tên khớp',missing.join(', ')|| (needed.length?'Không có':'Chưa ghi nguyên liệu'))];
  if(!needed.length)result.gaps.push('Chưa ghi nguyên liệu cần dùng.');if(missing.length)result.gaps.push(missing.length+' nguyên liệu chưa có tên khớp trong Tủ lạnh.');const check=inventory?.check||needed.filter(name=>values.pantry.items.some(item=>!item.used&&ingredientMatches(item.title,name)&&item.expiry&&item.expiry<=checklistDay(at)));if(check.length)result.gaps.push('Cần kiểm tra thực tế trước khi dùng: '+check.join(', '));
  result.sourceNote='Khớp theo tên đã ghi, chưa xác nhận lượng hoặc tình trạng thực phẩm.';
  result.actions.push({app:'meal',view:'pantry',label:'Tủ lạnh',description:'Đối chiếu lượng và tình trạng thực tế.'});
 }
 if(!found)return {...result,state:'missing',facts:[],missing:[],carry:[],actions:[],sourceNote:'Bản gốc không còn hoặc đã được cất. Phiếu đã ghi vẫn được giữ.'};
 result.fingerprint=snapshot?fingerprint(snapshot):'';result.changed=!!context.fingerprint&&context.fingerprint!==result.fingerprint;
 return result;
}

export function checklistSituationTool(context:ChecklistContext,view:SituationView,itemId:string):ChecklistToolTarget|null{
 if(['loading','missing','conflict'].includes(view.state))return null;
 if(itemId==='quick-meal-4')return null;
 if(context.kind==='send'){if(itemId.endsWith('-3'))return view.actions.find(a=>a.app==='documents')||{app:'documents',view:'vault',label:'Giấy tờ',description:'Chọn bản và nơi cất tài liệu cần dùng.'};return view.actions.find(a=>a.app==='message')||null;}
 if(context.kind==='appointment')return view.actions.find(a=>a.app===(itemId.endsWith('-1')?'calendar':itemId.endsWith('-2')?'pack':'transport'))|| (itemId.endsWith('-3')?{app:'transport',label:'Đi lại',description:'Xem phương án đến nơi hẹn.'}:null);
 if(context.kind==='trip'){if(itemId.endsWith('-1'))return view.actions.find(a=>a.app==='transport')||null;if(itemId.endsWith('-2'))return {app:'documents',view:'vault',label:'Giấy tờ',description:'Đối chiếu giấy tờ cần cho chuyến đi.'};if(itemId.endsWith('-6'))return {app:'homecare',view:'chores',zone:'clutter',label:HOME_APP_NAME,description:'Xem phần cần xử lý ở nhà trước khi đi.'};return view.actions.find(a=>a.app==='pack')||null;}
 if(context.kind==='room')return view.actions.find(a=>a.app==='moving')||{app:'moving',view:'rooms',label:'So sánh phòng',description:'Giữ thông tin phòng để đối chiếu trước khi chọn.'};
 if(context.kind==='bill')return view.actions.find(a=>a.app===(itemId.endsWith('-2')?'calendar':'money'))||view.actions[0]||null;
 return itemId==='quick-meal-3'?view.actions.find(a=>a.app==='meal'&&a.record)||{app:'meal',view:'recipes',label:'Công thức',description:'Chọn món vừa với nguyên liệu và thời gian.'}:view.actions.find(a=>a.app==='meal'&&a.view==='pantry')||null;
}

export type ChecklistTransfer={kind:'packing'|'shopping';source:string;titles:string[];baseline:string};
export function checklistTransferPreview(kind:ChecklistTransfer['kind'],values:LifeValues,titles:string[],source:string):ChecklistTransfer{
 const items=kind==='packing'?values.packing.items.filter(i=>i.active):values.shopping.items.filter(i=>!i.bought&&!i.deletedAt),existing=new Set(items.map(i=>foldText(i.title.trim()))),max=kind==='packing'?80:120;
 const unique=new Map<string,string>();for(const title of titles){const name=title.trim();if(!name)continue;if(name.length>max)throw new Error(`Tên một món dài quá ${max} ký tự. Sửa tên trên phiếu trước khi thêm.`);const key=foldText(name);if(!existing.has(key))unique.set(key,name);}
 if(unique.size>40)throw new Error('Chọn tối đa 40 món mỗi lần.');
 return {kind,source:source.slice(0,150),titles:[...unique.values()],baseline:JSON.stringify(values[kind])};
}
/** A stale preview cannot overwrite a newer tool list, and no item is marked done. */
export function applyChecklistTransfer(values:LifeValues,preview:ChecklistTransfer,chosen:string[],newId:()=>string,at:number):LifeValues['packing']|LifeValues['shopping']{
 const group=preview.kind,current=values[group];if(JSON.stringify(current)!==preview.baseline)throw new Error('Danh sách đã đổi. Mở lại bản xem trước để đối chiếu.');
 if(!chosen.length||new Set(chosen).size!==chosen.length||chosen.some(t=>!preview.titles.includes(t)))throw new Error('Chọn những món có trong bản xem trước.');
 const items=chosen.map(title=>group==='packing'?{id:newId(),title,note:preview.source,quantity:1,round:values.packing.round as 0|1|2,state:'UNDECIDED' as const,core:false,custom:true,edited:true,active:true}:{id:newId(),title,quantity:1,unit:'',price:'',need:'soon' as const,bought:false,source:preview.source});
 const next={...current,updatedAt:at,...(group==='packing'?{ready:false}:{}),items:[...current.items,...items]};
 if(!validLifeRecord(LIFE_KEYS[group],next))throw new Error('Danh sách đã đầy hoặc nội dung chưa hợp lệ. Giữ phiếu và dọn danh sách trước khi thêm.');
 return next as LifeValues['packing']|LifeValues['shopping'];
}
