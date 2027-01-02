import {deskDecorTitle,deskDecorDescription} from './desk-decor.mjs';
import {laundryFlow,LAUNDRY_STAGES} from './laundry-flow.mjs';
import {wardrobeCare,wardrobeOwned,wardrobeEntryLabel} from './wardrobe-domain.mjs';
import {clothingStorage,storagePath} from './clothing-storage.mjs';
import {WARDROBE_GUIDES,WARDROBE_SOURCES,WARDROBE_REVIEWED} from '../content/wardrobe-guides';
import {housingView,HOUSING_TOPICS,HOUSING_RESULTS,HOUSING_SOURCES,HOUSING_REPLIES,HOUSING_TERMS} from './housing-domain.mjs';
import {walletPaymentLabel} from './wallet-ledger.mjs';
import type {LifeValues,LifeGroup} from './life-tools';
import type {CollectionSource} from './collections';
import {COLLECTION_RECORD_TYPES} from './collection-sources.mjs';
import {RECIPES} from '../content/meal-catalog';
import {HEALTH_GUIDES,HEALTH_SOURCES,HEALTH_READ_AT} from '../content/health-catalog';
import {TRANSPORT_GUIDES,TRANSPORT_SOURCES} from '../content/transport-catalog';
import {MOOD_GUIDES} from '../content/mood-catalog';
import {CLOTHING_GUIDES,CLOTHING_LOOKS,CLOTHING_PIECES} from '../content/clothing-catalog';
import {HOUSE_CLEAN,HOUSE_ORGANIZE,HOUSE_LOOKS} from '../content/house-catalog';
import {PET_GUIDES,PET_SOURCES} from '../content/pet-catalog';
import {LAUNDRY_STAINS,LAUNDRY_SOURCES,LAUNDRY_FLOW_GUIDES} from '../content/laundry-catalog';
import {PAPER_TEMPLATES,PAPER_GUIDES} from '../content/papers-catalog';
import {PAPER_FORMS} from '../content/paper-forms';
import {INCIDENTS} from '../content/incident-catalog';
import {EXPLORE_EDITORIAL,EXPLORE_VIDEOS,EXPLORE_PODCASTS} from '../content/explore-catalog';
import {budgetText} from './wallet-budget.mjs';
import {WALLET_GUIDES} from '../content/wallet-guides';
import {paperNoteText} from './paper-note.mjs';
import {currentPaperLines,dossierProgress} from './papers-os.mjs';
import {localDay} from './task-board';
import {coachThreadTitle} from './coach-history.mjs';

import {DEFAULT_LAUNDRY_EDITORIAL, LAUNDRY_EDITORIAL_SOURCE, parseLaundryEditorialEntry, type LaundryEditorialEntry} from './laundry-editorial.ts';

export type CollectionNativeRecord=CollectionSource&{kind:'record';refId:string;runId:string;app:string;group:string;label:string;body:string;library:boolean;updatedAt:number;done?:boolean;doneCount?:number;total?:number;parentId?:string;view?:string;unlisted?:boolean};
export type CollectionNativeInput={values:Partial<LifeValues>;extras?:Record<string,any>;conflicts?:Partial<Record<LifeGroup,unknown>>};
const list=(value:any):any[]=>Array.isArray(value)?value:[];
const text=(value:any)=>typeof value==='string'?value:'';
const lines=(...values:any[])=>values.flat().filter(value=>typeof value==='string'&&value.trim()).join('\n\n');
const sources=(catalog:Record<string,any>,ids:string[])=>ids.flatMap(id=>catalog[id]?[lines(catalog[id].label||catalog[id].title,catalog[id].url)]:[]);
const labels:Record<string,string>={now:'Cần ngay',soon:'Nên có',later:'Để sau',none:'Không lặp',daily:'Hằng ngày',weekly:'Hằng tuần',monthly:'Hằng tháng',expense:'Chi',income:'Thu',reserve:'Dự phòng',active:'Đang làm',paused:'Tạm dừng',achieved:'Đã đạt',stopped:'Đã dừng',sang:'Bữa sáng',trua:'Bữa trưa',toi:'Bữa tối',phu:'Bữa phụ',original:'Bản gốc',copy:'Bản sao',digital:'Bản điện tử',unknown:'Chưa rõ',have:'Đã có',prepare:'Cần chuẩn bị',lost:'Đang thất lạc',cat:'Mèo',dog:'Chó',other:'Khác',UNDECIDED:'Chưa quyết định',PACKED:'Đã xếp',NEEDS_PREP:'Cần chuẩn bị',AVAILABLE_THERE:'Có ở nơi đến',NOT_TAKING:'Không mang',WAITING:'Đang chờ',shirts:'Áo',bottoms:'Quần / váy',towels:'Khăn',bedding:'Ga / vỏ gối'};
const label=(value:string)=>labels[value]||value;
const amount=(value:string)=>value.trim()?value+' đ':'Chưa ghi số tiền';
function make(refId:string,runId:string,title:string,body:string,options:Partial<CollectionNativeRecord>={}):CollectionNativeRecord{
  const meta=COLLECTION_RECORD_TYPES[refId as keyof typeof COLLECTION_RECORD_TYPES];
  return {kind:'record',refId,runId,title:title.slice(0,160),app:meta.app,group:meta.group,label:meta.label,body,library:false,updatedAt:0,...options};
}
function laundryEditorialRecord(entry: LaundryEditorialEntry) {
 return make(LAUNDRY_EDITORIAL_SOURCE,entry.id,entry.label,entry.hint||'Tra hướng dẫn theo tình trạng của máy giặt.',{library:true,view:entry.id,image:'/laundry-art/rescue-v4.webp'});
}
export const COLLECTION_NATIVE_LIBRARY:CollectionNativeRecord[]=[
  laundryEditorialRecord(DEFAULT_LAUNDRY_EDITORIAL.entry),
  ...WALLET_GUIDES.map(g=>make('wallet-guide',g.id,g.title,lines(g.note,g.steps,'Kiểm tra nhanh',g.check,g.source?g.source.title+' · '+g.source.url:''),{library:true,view:g.app})),
  ...RECIPES.map(r=>make('recipe',r.id,r.title,lines(r.subtitle,r.ingredients.map(i=>i.name+' · '+i.quantity),r.equipment,r.steps,r.tip),{library:true})),
  ...HEALTH_GUIDES.map(g=>make('health-guide',g.id,g.title,lines(g.note,g.paragraphs,'Nguồn tham khảo · Đọc '+HEALTH_READ_AT,sources(HEALTH_SOURCES,g.sources)),{library:true,view:g.tool})),
  ...TRANSPORT_GUIDES.map(g=>make('transport-guide',g.id,g.title,lines(g.note,g.paragraphs,sources(TRANSPORT_SOURCES,g.sources||[])),{library:true,view:g.tool})),
  ...MOOD_GUIDES.map(g=>make('mood-guide',g.id,g.title,lines(g.summary,g.steps),{library:true,view:g.target})),
  ...WARDROBE_GUIDES.map(g=>make('wardrobe-guide',g.id,g.title,lines(g.scope,g.steps,g.stop,'Đối chiếu '+WARDROBE_REVIEWED,sources(WARDROBE_SOURCES,g.sources)),{library:true,view:'care'})),
  ...CLOTHING_GUIDES.map(g=>make('clothing-guide',g.id,g.title,lines(g.note,g.steps),{library:true,view:g.target})),
  ...CLOTHING_LOOKS.map(g=>make('clothing-look',g.id,g.title,lines(g.style,g.note,g.occasions),{library:true,...(g.image?{image:g.image}:{}),view:'looks'})),
  ...[...HOUSE_CLEAN,...HOUSE_ORGANIZE,...HOUSE_LOOKS].map(g=>make('house-plan',g.id,g.title,lines(g.note,g.steps),{library:true,view:g.id.startsWith('clean-')?'clean':g.id.startsWith('organize-')?'organize':'decor'})),
  ...PET_GUIDES.map(g=>make('pet-guide',g.id,g.title,lines(g.tag,g.points,sources(PET_SOURCES,g.source?[g.source]:[])),{library:true,view:'guides'})),
  ...LAUNDRY_FLOW_GUIDES.map(g=>make('laundry-guide','flow-'+g.id,g.title,lines(g.body,'Đối chiếu 01/11/2026',g.sources.map(k=>LAUNDRY_SOURCES[k].name+' · '+LAUNDRY_SOURCES[k].url)),{library:true})),
  ...LAUNDRY_STAINS.map(g=>make('laundry-guide',g.id,g.title,lines(g.hint,g.steps,g.avoid,g.stop,sources(LAUNDRY_SOURCES,g.sources)),{library:true})),
  ...INCIDENTS.map(g=>make('incident-guide',g.id,g.title,lines(g.first,g.steps,g.avoid),{library:true})),
  ...PAPER_FORMS.map(g=>make('paper-form',g.id,g.title,lines(g.note,g.use,g.caution),{library:true,view:'forms'})),
  ...currentPaperLines(PAPER_GUIDES,localDay()).map(g=>make('paper-guide',g.id,g.title,lines(g.note,g.steps,(g.sources||[]).map(s=>s.label+' · '+s.url)),{library:true,view:'learn'})),
  ...EXPLORE_EDITORIAL.map(g=>make('editorial',g.id,g.title,lines(g.intro,g.steps),{library:true,image:g.image})),
  ...EXPLORE_VIDEOS.map(g=>make('media',g.id,g.title,lines(g.creator+', '+g.minutes+' phút',g.description,'Nguồn: '+g.source),{library:true,image:g.image,url:g.source})),
  ...EXPLORE_PODCASTS.map(g=>make('media',g.id,g.episode,lines(g.name+', '+g.minutes+' phút',g.creator,g.description,'Nguồn: '+g.source),{library:true,image:g.image,url:g.source})),
];

/** Live, read-only projections. Never writes progress, promotes a note, or copies private bodies into a folder. */
export function collectCollectionNative({values:v,extras:e={},conflicts:b={}}:CollectionNativeInput):CollectionNativeRecord[]{
  const out:CollectionNativeRecord[]=[];
  const add=(type:string,id:string,title:string,body:string,options:Partial<CollectionNativeRecord>={})=>{if(typeof id==='string'&&/^[a-zA-Z0-9:_-]{1,160}$/.test(id)&&title.trim())out.push(make(type,id,title,body,options));};
  for(const d of list(e.paperForms?.drafts)){const form=PAPER_FORMS.find(f=>f.id===d.formId);if(form)add('paper-draft',d.id,d.title,lines(form.title,form.fields.filter(f=>!f.private&&d.fields[f.id]).map(f=>f.label+': '+d.fields[f.id])),{updatedAt:d.updatedAt,view:'forms'});}
  if(list(e.roommate).length){const names:Record<string,string>={quiet:'Giờ yên lặng',kitchen:'Bếp chung',bills:'Tiền chung',guests:'Khách ghé',bath:'Phòng tắm buổi sáng',shared:'Đồ dùng chung',own:'Đồ riêng',leave:'Khi muốn dọn đi'};add('roommate-agreement','current','Quy ước ở ghép',lines('Các mục do bạn đánh dấu; chưa phải xác nhận của người ở cùng.',list(e.roommate).map(id=>names[id]).filter(Boolean)));}
  for(const n of list(e.tasks).filter(n=>!n.deletedAt&&!n.promoted))add('note',n.id,n.paper?.title||n.text,lines(n.paper?paperNoteText(n.paper):n.notes,n.archivedAt?'Đang tạm cất':''));
  for(const c of list(e.coach?.conversations))add('coach-thread',c.id,coachThreadTitle(c),list(c.messages).map(m=>(m.role==='user'?'Bạn: ':'Cò Vàng: ')+m.text).join('\n\n'),{updatedAt:c.updatedAt});
  for(const r of list(e.laundry?.receipts))add('laundry-receipt',r.id,r.shop||'Phiếu giao nhận đồ',lines('Hẹn nhận: '+(r.pickupDate||'Chưa ghi'),r.note,r.issueNote,r.items?.map((i:any)=>label(i.id)+' · '+i.count+' món')), {done:r.status==='done'});
  for(const [id,t] of Object.entries(e.tickets||{}) as [string,any][]){const incident=INCIDENTS.find(i=>i.id===id);if(incident)add('incident-ticket',id,'Xử lý · '+incident.title,lines(t.contact,t.evidence,t.checkpoint,t.followup?.task,t.followup?.outcome),{done:t.followup?.status==='reviewed'});}
  if(!b.diary&&v.diary){
    for(const n of v.diary.entries)add('journal',n.id,n.text.split('\n')[0]||'Nhật ký '+n.day,lines(n.day,n.mood,n.text),{updatedAt:v.diary.updatedAt});
    for(const r of v.diary.reminders)add('reminder',r.id,r.title,lines(r.day+' '+r.time,r.active?'Đang bật nhắc':'Đã tắt nhắc',label(r.repeat)),{updatedAt:v.diary.updatedAt,done:!r.active});
    for(const p of v.diary.dayPlan?.projects||[])add('project',p.id,p.title,lines(p.outcome,p.dueOn,label(p.status)),{updatedAt:p.updatedAt,done:p.status==='achieved'});
  }
  if(!b.writing&&v.writing?.draft.trim())add('message','current',v.writing.subject||'Bản nháp tin nhắn',v.writing.draft,{updatedAt:v.writing.updatedAt});
  if(!b.shopping)for(const r of v.shopping?.items||[])if(!r.deletedAt)add('shopping',r.id,r.title,lines(r.quantity+' '+r.unit,label(r.need),r.shop,r.bought?'Đã mua':'Chưa mua'),{done:r.bought,updatedAt:v.shopping?.updatedAt});
  if(!b.finance&&v.finance){
    const f=v.finance;
    for(const d of f.budget?.documents||[])add('wallet-document',d.id,d.title,d.text,{view:'budget',updatedAt:d.createdAt});
    for(const n of f.budget?.notes||[])add('wallet-review',n.id,n.title,n.text,{view:'budget',updatedAt:n.updatedAt});
    for(const c of f.budget?.cycles||[])add('wallet-cycle',c.id,c.title,budgetText(f,c),{done:c.status==='closed',view:'budget',updatedAt:c.updatedAt});
    for(const r of f.lines)add('money-line',r.id,r.title,lines(amount(r.amount),r.day,label(r.kind),r.kind==='refund'?'Tiền được hoàn về khoản gốc':r.carriedTo?'Đã chuyển phần còn mở sang kỳ khác':r.kind==='reserve'&&!r.paid?walletPaymentLabel(f,r):r.paid?'Đã đánh dấu phát sinh / đã trả':'Dự kiến / cần dành'),{done:r.paid,updatedAt:f.updatedAt});
    if(f.bill.lines.length)add('bill','current','Bảng chia hoá đơn',lines(f.bill.names.join(' · '),f.bill.lines.map(r=>r.title+' · '+amount(r.amount)),'Mở Ví để xem cách chia, phí và đối chiếu phần đã trả.'),{updatedAt:f.updatedAt});
    if(f.fund.entries.length||f.fund.target)add('wallet-fund','current',f.fund.title||'Sổ quỹ nhỏ',lines('Mục tiêu: '+amount(f.fund.target),f.fund.entries.map(r=>r.day+' · '+(r.kind==='use'?'Dùng quỹ −':'Để riêng +')+amount(r.amount)),'Các khoản do bạn ghi nhận, không phải số dư tài khoản.'),{updatedAt:f.updatedAt});
    if(f.outing.lines.length)add('wallet-outing','current','Dự tính đi chơi',lines(f.outing.people+' người',f.outing.lines.map(r=>r.title+' · '+amount(r.amount)),'Dự phòng: '+amount(f.outing.buffer)),{updatedAt:f.updatedAt});
    if(f.compare.title.trim())add('wallet-compare','current',f.compare.title,lines('Giá món: '+amount(f.compare.price),'Chi một ngày: '+amount(f.compare.dayCost),'Chi một bữa: '+amount(f.compare.mealCost)),{updatedAt:f.updatedAt});
  }
  if(!b.pantry&&v.pantry){
    for(const r of v.pantry.items)add('pantry',r.id,r.title,lines(r.quantity,r.place,r.expiry,r.used?'Đã dùng':'Đang có'),{done:r.used,updatedAt:v.pantry.updatedAt});
    for(const r of v.pantry.meals)add('meal',r.id,r.title,lines(r.day,r.slot?label(r.slot):'',r.ingredients,r.note,r.status==='eaten'?'Đã ăn':'Đã lên lịch'),{done:r.status==='eaten',updatedAt:v.pantry.updatedAt});
    for(const r of v.pantry.kitchen?.portions||[]){const batch=v.pantry.kitchen?.batches.find(b=>b.id===r.batchId);add('stored-portion',r.id,r.title,lines(r.remaining+' phần còn theo bạn ghi',batch?.cookedAt?'Giờ nấu: '+batch.cookedAt:'Chưa rõ giờ nấu',r.events.map(e=>e.kind+' · '+e.at+' · '+e.place+' · '+e.note),'Thông tin do bạn ghi; không phải xác nhận an toàn thực phẩm.'),{done:r.remaining===0,updatedAt:r.updatedAt});}
  }
  if(!b.moving&&v.moving){
    for(const r of v.moving.rooms)add('room',r.id,r.name,lines(r.area,'Tiền thuê: '+r.rent,'Tiện ích: '+r.utilities,r.note),{updatedAt:v.moving.updatedAt});
    for(const box of v.moving.boxes||[])add('moving-box',box.id,box.name,lines(box.contents,box.destination,box.note),{view:'plan',done:box.state==='arrived',updatedAt:box.updatedAt});
    for(const r of housingView(v.moving).records){const room=v.moving.rooms.find(x=>x.id===r.roomId),refId='housing-'+r.kind;if(!['lease','session','question','observation'].includes(r.kind))continue;const title=(r.kind==='lease'?'Bản đọc hợp đồng':r.kind==='session'?(r.sessionKind==='moveIn'?'Nhận phòng':'Trả phòng'):r.kind==='question'?r.title:HOUSING_TOPICS[r.topic])+(room?' · '+room.name:' · Phòng không còn');const body=lines(r.day,r.note,r.kind==='lease'?r.terms.map((t:any)=>HOUSING_TERMS[t.key]+': '+(t.note||'Chưa ghi')+' · '+HOUSING_RESULTS[t.result]):r.kind==='observation'?HOUSING_RESULTS[r.result]+' · '+HOUSING_SOURCES[r.source]:r.kind==='session'?HOUSING_REPLIES[r.reply]:r.status,r.replyNote);add(refId,r.id,title,body,{parentId:r.roomId,view:r.kind==='session'?'handover':'rooms',updatedAt:r.updatedAt});}
    if(v.moving.updatedAt)add('move','current',v.moving.title,lines(v.moving.day,v.moving.handover.map(r=>(r.done?'✓ ':'○ ')+r.title+(r.note?' · '+r.note:''))),{doneCount:v.moving.handover.filter(r=>r.done).length,total:v.moving.handover.length,view:'handover',updatedAt:v.moving.updatedAt});
  }
  if(!b.packing&&v.packing){
    const describe=(p:any)=>list(p.items).filter(i=>i.active).map(i=>i.title+' × '+i.quantity+' · '+label(i.state)).join('\n');
    if(v.packing.items.some(i=>i.active))add('packing','current',v.packing.title||'Danh sách đang soạn',describe(v.packing),{done:v.packing.ready,updatedAt:v.packing.updatedAt});
    for(const r of v.packing.trips||[])add('trip',r.id,r.name,describe(r.data),{done:r.data.ready,updatedAt:r.savedAt});
  }
  if(!b.papers&&v.papers){
    for(const r of v.papers.items)if(!r.archived)add('paper',r.id,r.title,lines(label(r.format),label(r.state),r.place,r.expiry,r.note),{updatedAt:v.papers.updatedAt});
    for(const [id,r] of Object.entries(v.papers.dossiers)){const template=PAPER_TEMPLATES.find(t=>t.id===id);if(template){const p=dossierProgress(template,r);add('dossier',id,template.title,lines(template.scope,p.active.map((i:{id:string;title:string})=>(r.checks.includes(i.id)?'✓ ':'○ ')+i.title),r.tracking?.note),{doneCount:p.checked,total:p.total,done:p.total>0&&p.checked===p.total,updatedAt:v.papers.updatedAt});}}
  }
  if(!b.home&&v.home?.cleaning)for(const r of v.home.cleaning.runs)add('house-clean-session',r.id,r.region,lines(r.kind==='floor'?'Một góc sàn':'Một vùng bàn',r.stage==='done'?'Bạn đã tự xác nhận đủ dùng':r.steps[r.step].title,'Tiến độ bạn tự ghi nhận'),{done:r.stage==='done',doneCount:r.checks.length,total:r.steps.length,view:'clean',updatedAt:r.updatedAt});
  if(!b.home&&v.home?.deskDecor?.saved){const d=v.home.deskDecor;add('desk-decor','current',deskDecorTitle(d.saved),deskDecorDescription(d.saved),{updatedAt:d.savedAt,view:'home'});}
  if(!b.home&&v.home?.os){const p=v.home.os.project;if(p.name||p.note||p.items.length)add('house-project','current',p.name||'Dự tính góc sống',lines(p.note,p.budget,p.items.map(i=>i.name+' × '+i.quantity)),{updatedAt:v.home.updatedAt});}
  if(!b.clothing&&v.clothing){const c=v.clothing,s=clothingStorage(c),care=wardrobeCare(c),catalog=[...CLOTHING_PIECES,...(c.personal||[])];
    for(const r of laundryFlow(c).runs)add('laundry-run',r.id,r.name,lines(LAUNDRY_STAGES[r.stage as keyof typeof LAUNDRY_STAGES],r.items.map((i:any)=>i.name+' · '+(i.completion==='handled'?'Đã xử lý':'Còn chờ')),r.note,r.endNote),{done:['completed','cancelled'].includes(r.stage),updatedAt:r.updatedAt});
    for(const p of wardrobeOwned(c,catalog))add('clothing-item',p.id,p.name,lines(p.color,wardrobeEntryLabel(c,p.id),storagePath(s,s.placements[p.id]?.locationId||'')),{view:'care',updatedAt:c.updatedAt});
    for(const l of s.locations)add('clothing-location',l.id,l.name,lines(storagePath(s,l.id),l.note,s.groups.filter((g:any)=>g.locationId===l.id).map((g:any)=>g.name+' · '+g.note)),{view:'capsule',updatedAt:c.updatedAt});
    for(const r of s.runs)add('clothing-organize',r.id,'Sắp lại · '+r.locationName,lines(r.layout,r.note,r.status==='done'?'Đã thử và ghi nhận':'Bước '+(r.step+1)+'/3'),{view:'capsule',done:r.status==='done',updatedAt:r.updatedAt});
    for(const r of care.sessions)add('clothing-care',r.id,'Chăm · '+(catalog.find(p=>p.id===r.pieceIds[0])?.name||'Món gốc không còn'),lines(r.note,r.state==='done'?'Đã lưu việc tự kiểm tra':'Bước '+(r.step+1)+'/4'),{view:'care',done:r.state==='done',updatedAt:r.updatedAt});
  }
  if(!b.clothing)for(const r of v.clothing?.boards||[])add('clothing-board',r.id,r.name,lines(r.note,r.occasion,r.day,Object.values(r.selection).map(id=>[...CLOTHING_PIECES,...(v.clothing?.personal||[])].find(p=>p.id===id)?.name||'Món đồ không còn trong tủ')),{updatedAt:v.clothing?.updatedAt});
  if(!b.pets&&v.pets){
    for(const r of v.pets.pets)if(!r.identity?.hidden)add('pet',r.id,r.name,lines(label(r.species),r.birthday,r.food,r.care,r.identity?.bio),{parentId:r.id,updatedAt:v.pets.updatedAt});
    const visible=(id:string)=>v.pets!.pets.some(p=>p.id===id&&!p.identity?.hidden);
    for(const r of v.pets.extras?.memories||[])if(visible(r.petId))add('pet-memory',r.id,r.title,lines(r.day,r.note),{parentId:r.petId,view:'memories',updatedAt:v.pets.updatedAt});
    for(const r of v.pets.milestones)if(visible(r.petId))add('pet-milestone',r.id,r.title,lines(r.day,r.time,r.note),{parentId:r.petId,view:'milestones',done:r.done,updatedAt:v.pets.updatedAt});
  }
  const laundryEditorial=parseLaundryEditorialEntry(e.laundryEditorial);
  return [...out,...(laundryEditorial?COLLECTION_NATIVE_LIBRARY.map(record=>record.refId===LAUNDRY_EDITORIAL_SOURCE&&record.runId===laundryEditorial.id?laundryEditorialRecord(laundryEditorial):record):COLLECTION_NATIVE_LIBRARY)];
}
export const nativeCollectionSource=(record:CollectionNativeRecord):CollectionSource=>({kind:'record',refId:record.refId,runId:record.runId,title:record.title});
