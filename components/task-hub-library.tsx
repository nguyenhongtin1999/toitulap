'use client';
import type {ReactNode,UIEvent} from 'react';
import {SourceContentCard} from './source-content-card';
import {ArrowLeft,ArrowUpRight,CalendarDays,Check,ChevronLeft,ChevronRight,Clock3,FileText,ListChecks,MessageSquare,ShoppingBag,UtensilsCrossed} from 'lucide-react';
import {ChecklistLibraryCard,type ChecklistCardTemplate} from './checklist-card';
import {LaundryReceiptCard} from './laundry-receipt-card';
import {OutfitCanvas,GarmentSketch} from './clothing-art';
import {WalletIllustration} from './wallet-genz-art';
import {MovingGenzArt} from './moving-genz';
import {PetArt} from './pet-genz';
import {HouseItemArt} from './house-genz-art';
import {CHECKLIST_TEMPLATES} from '../content/checklist-catalog.mjs';
import type {ClothingPiece} from '../content/clothing-catalog';
import {GUIDES} from '../content/guides';
import {RECIPES} from '../content/meal-catalog';
import {PAPER_CATEGORIES_LABELS,PAPER_TEMPLATES} from '../content/papers-catalog';
import {HOUSE_CLEAN,HOUSE_ORGANIZE,HOUSE_LOOKS,HOUSE_ESSENTIALS,HOUSE_SPACES} from '../content/house-catalog';
import {PET_SCENARIOS} from '../content/pet-catalog';
import {clothingWearer,wearerCatalog} from '../lib/clothing-wearer.mjs';
import {money} from '../lib/everyday';
import {readAmount} from '../lib/everyday-math.mjs';
import {walletLineRemaining} from '../lib/wallet-ledger.mjs';
import {DOSSIER_STAGES,dossierProgress} from '../lib/papers-os.mjs';
import {PET_AWAY_CHECKS} from '../lib/pet-care.mjs';
import {HOME_PLANS,PACK_STATES,type LifeValues} from '../lib/life-tools';
import {HUB_APP_NAMES,HUB_STAGE_NAMES,hubDateLabel,hubDue,hubFocusRecord,hubQuickRecord,type HubEntry,type HubExtras} from '../lib/task-hub';

import {TaskFocusControls,taskFocusFoot,taskFocusOpen,type TaskFocusRows} from './task-focus-controls';
import {smallStep} from '../lib/task-focus';

type SourceValues=Partial<LifeValues>;
type CardProps={entry:HubEntry;values:SourceValues;extras:HubExtras;today:string;onOpen:()=>void;onComplete?:(entry:HubEntry)=>void;focus?:TaskFocusRows};
type PreviewLine={id:string;label:string;meta?:string;done?:boolean};

function Lines({items}:{items:PreviewLine[]}){
 return <span className="th-record-lines">{items.slice(0,3).map(item=><span key={item.id} data-complete={item.done||undefined}><i aria-hidden="true">{item.done?<Check size={11}/>:null}</i><span>{item.label}</span>{item.meta&&<small>{item.meta}</small>}</span>)}</span>;
}

const pendingFirst=(items:PreviewLine[])=>[...items.filter(item=>!item.done),...items.filter(item=>item.done)];

function Facts({items}:{items:{label:string;value?:string}[]}){
 return <span className="th-record-facts">{items.filter(item=>item.value).map(item=><span key={item.label}><small>{item.label}</small><span>{item.value}</span></span>)}</span>;
}

function Progress({entry,unit='mục'}:{entry:HubEntry;unit?:string}){
 if(!entry.total||entry.total<1)return null;
 const done=Math.min(entry.total,Math.max(0,entry.done||0));
 return <span className="th-record-progress"><span role="progressbar" aria-label={'Tiến độ '+entry.title} aria-valuenow={done} aria-valuemin={0} aria-valuemax={entry.total}><i style={{width:done/entry.total*100+'%'}}/></span><small>{done}/{entry.total} {unit}</small></span>;
}

function RecordCard({entry,today,onOpen,onComplete,focus,kind,label,lead,children,note,unit,action}:{entry:HubEntry;today:string;onOpen:()=>void;onComplete?:(entry:HubEntry)=>void;focus?:TaskFocusRows;kind:string;label:string;lead?:ReactNode;children?:ReactNode;note?:string;unit?:string;action?:string}){
 const description=note===undefined?entry.detail:note,due=hubDue(entry,today),quick=onComplete&&hubQuickRecord(entry);
 return <SourceContentCard kind={kind} label={label} status={HUB_STAGE_NAMES[entry.stage]} due={due} extra={quick?<button type="button" className="th-quick-done" aria-label={'Đánh dấu xong: '+entry.title} onClick={()=>onComplete!(entry)}><span aria-hidden="true"><Check size={13}/></span>Xong</button>:undefined} below={taskFocusFoot(entry,focus)} title={entry.title} lead={lead} note={description} onOpen={onOpen} ariaLabel={(entry.records?'Xem việc: ':'Mở '+HUB_APP_NAMES[entry.link.app]+': ')+entry.title} entryId={entry.id} app={entry.app} stage={entry.stage} footer={<>
   {entry.waitingFor&&<span className="th-record-wait"><Clock3 size={13}/><span>Chờ: {entry.waitingFor}</span></span>}
   <Progress entry={entry} unit={unit}/>
   <span className="th-record-footer">{entry.dueOn&&!due&&<span data-past={entry.dueOn<today&&entry.stage!=='done'||undefined}><CalendarDays size={12}/>{hubDateLabel(entry.dueOn,today)}</span>}<strong>{action||(entry.records?'Xem việc':'Mở '+HUB_APP_NAMES[entry.link.app])}<ArrowUpRight size={14}/></strong></span>
  </>}>{children}</SourceContentCard>;
}

function ChecklistWorkCard({entry,extras,onOpen}:CardProps){
 const run=extras.checklists?.runs.find(run=>run.id===entry.link.runId);
 if(!run)return null;
 const original=[...CHECKLIST_TEMPLATES,...(extras.checklists?.custom||[])].find(template=>template.id===run.templateId);
 // Use the retained run's title/items, including custom and situation-specific work.
 const template:ChecklistCardTemplate={id:run.templateId,description:entry.detail,group:'Đời sống',style:'card',minutes:0,...original,title:run.title,cadence:run.cadence,kind:run.kind||original?.kind,items:run.items};
 return <ChecklistLibraryCard template={template} run={run} runId={run.id} compact className="th-checklist-mini" ariaLabel={'Checklist đang giữ: '+entry.title} onOpen={onOpen}/>;
}

function DocumentsWorkCard({entry,values,today,onOpen}:CardProps){
 const base={entry,today,onOpen},papers=values.papers;
 if(entry.link.kind==='dossier'){
  const template=PAPER_TEMPLATES.find(template=>template.id===entry.link.recordId),record=papers?.dossiers[entry.link.recordId||''];
  const progress=template&&record?dossierProgress(template,record):undefined;
  const rows:PreviewLine[]=progress?progress.active.map((item:{id:string;title:string})=>({id:item.id,label:item.title,done:record!.checks.includes(item.id)})):[];
  return <RecordCard {...base} entry={progress?{...entry,done:progress.checked,total:progress.total}:entry} kind="dossier" label={record?.tracking?DOSSIER_STAGES[record.tracking.stage]:'Hồ sơ đã ghim'} action="Mở hồ sơ" unit="mục chuẩn bị" note={record?.tracking?.note||entry.detail} lead={<span className="th-dossier-tab" aria-hidden="true"><FileText size={30}/><span>HỒ SƠ<small>{template?.group}</small></span></span>}>
   {rows.length>0&&<><span className="th-preview-caption">{rows.some(item=>!item.done)?'Mục còn cần chuẩn bị':'Các mục bạn đã đánh dấu'}</span><Lines items={pendingFirst(rows)}/></>}
   {record?.tracking?.recipient&&<Facts items={[{label:'Nơi liên hệ',value:record.tracking.recipient}]}/>}
  </RecordCard>;
 }
 const paper=papers?.items.find(item=>item.id===entry.link.recordId),formats={original:'Bản chính',copy:'Bản sao',digital:'Bản điện tử',unknown:'Chưa phân loại'};
 return <RecordCard {...base} kind="dossier" label={paper?.state==='lost'?'Bạn ghi chưa tìm thấy':'Giấy tờ cần chuẩn bị'} action="Mở giấy tờ" note={paper?.note||''} lead={<span className="th-dossier-tab" aria-hidden="true"><FileText size={30}/><span>GIẤY TỜ<small>{paper&&PAPER_CATEGORIES_LABELS[paper.category]}</small></span></span>}>
  {paper&&<Facts items={[{label:'Loại bản',value:formats[paper.format]},{label:'Nơi cất đã ghi',value:paper.place},{label:'Ngày trên giấy',value:paper.expiry?paper.expiry.split('-').reverse().join('/'):undefined}]}/>}
 </RecordCard>;
}

function PetWorkCard({entry,values,today,onOpen}:CardProps){
 const pets=values.pets,pet=pets?.pets.find(pet=>pet.id===entry.link.petId),view=entry.link.view;
 const milestone=view==='milestones'?pets?.milestones.find(item=>entry.id==='pets:milestone:'+item.id):undefined;
 const away=view==='away'?pets?.away.find(item=>item.petId===pet?.id):undefined;
 const plan=view==='guide'?pets?.extras?.plans.find(item=>entry.id==='pets:plan:'+item.petId+':'+item.scenario):undefined,scenario=plan?PET_SCENARIOS.find(item=>item.id===plan.scenario):undefined;
 const daily=!view?pets?.days.find(item=>item.petId===pet?.id&&item.day===today):undefined;
 const rows:PreviewLine[]=view==='supplies'?(pets?.supplies.filter(item=>item.petId===pet?.id&&item.needed).map(item=>({id:item.id,label:item.title}))||[]):away?PET_AWAY_CHECKS.map(item=>({id:item.id,label:item.title,done:away.checks.includes(item.id)})):plan&&scenario?scenario.steps.map(item=>({id:item.id,label:item.title,done:plan.checks.includes(item.id)})):daily?daily.items.map(item=>({id:item.id,label:item.title,done:item.done})):[];
 const label=view==='milestones'?'Mốc đã ghi trong Sổ nhỏ':view==='supplies'?'Đồ cần chuẩn bị':view==='away'?'Phiếu dặn khi đi vắng':view==='guide'?'Kế hoạch chăm đang làm':'Nhịp chăm hôm nay';
 return <RecordCard entry={entry} today={today} onOpen={onOpen} kind="pet" label={label} action={view==='milestones'?'Mở mốc đã ghi':view==='supplies'?'Mở đồ cần chuẩn bị':view==='away'?'Mở phiếu dặn':view==='guide'?'Tiếp tục kế hoạch':'Tiếp tục chăm'} unit={daily?'việc':'bước'} note={milestone?.note||away?.note||(rows.length?'':entry.detail)} lead={<span className="th-pet-preview">{pet?.identity?.photo?<img src={pet.identity.photo} alt="" loading="lazy" decoding="async"/>:<PetArt kind={pet?.species||'other'}/>}<span>{pet?.name}<small>{view==='away'?'Nếp của bé khi mình vắng':'Góc riêng của bé'}</small></span></span>}>
  {rows.length>0&&<Lines items={pendingFirst(rows)}/>}
  {milestone?.time&&<Facts items={[{label:'Giờ đã hẹn',value:milestone.time}]}/>}
  {away&&<Facts items={[{label:'Người trông đã ghi',value:away.carer},{label:'Đến ngày',value:away.until?away.until.split('-').reverse().join('/'):undefined}]}/>}
 </RecordCard>;
}

function HomeWorkCard({entry,values,today,onOpen}:CardProps){
 const home=values.home,os=home?.os,kind=entry.link.kind,cleanRun=kind==='clean-run'?home?.cleaning?.runs.find(run=>run.id===entry.link.recordId):undefined,plan=[...HOUSE_CLEAN,...HOUSE_ORGANIZE,...HOUSE_LOOKS].find(plan=>plan.id===entry.link.recordId),zone=kind==='zone'?HOME_PLANS.find(plan=>plan.id===entry.link.recordId):undefined;
 const checks=(zone?home?.sessions[zone.id]?.checks:plan?os?.checks[plan.id]:[])||[];
 const rows:PreviewLine[]=cleanRun?cleanRun.steps.map(step=>({id:step.id,label:step.title,done:cleanRun.checks.includes(step.id)})):kind==='project'?(os?.project.items.map(item=>({id:item.id,label:item.name,meta:String(item.quantity)+' món',done:item.owned}))||[]):kind==='essentials'?HOUSE_ESSENTIALS.filter(item=>['need','later'].includes(os?.essentials[item.id]||'')).map(item=>({id:item.id,label:item.name,meta:os?.essentials[item.id]==='need'?'Cần chuẩn bị':'Để sau'})):(zone?.steps||plan?.steps||[]).map((step,index)=>({id:String(index),label:step,done:checks.includes(step)}));
 const look=entry.link.kind==='plan'?HOUSE_LOOKS.find(look=>look.id===entry.link.recordId):undefined,room=cleanRun?.region||zone?.label||HOUSE_SPACES.find(room=>room.id===(plan?.space||os?.room))?.title;
 const art=kind==='project'?'objects':kind==='essentials'?'essentials':entry.link.view==='organize'?'organize':entry.link.view==='decor'?'decor':'clean';
 return <RecordCard entry={entry} today={today} onOpen={onOpen} kind="home" label={kind==='project'?'Dự tính góc sống':kind==='essentials'?'Đồ thiết yếu đang thiếu':cleanRun?'Lượt dọn bạn chọn':'Một vùng đang làm'} unit={kind==='project'?'món':'bước'} note={kind==='project'?os?.project.note||'':rows.length?'':entry.detail} lead={look?<span className="th-home-photo"><img src={look.image} alt="" loading="lazy" decoding="async"/></span>:<span className="th-home-preview"><HouseItemArt kind={art}/>{room&&<span>{room}</span>}</span>}>
  {rows.length>0&&<><span className="th-preview-caption">{kind==='project'?'Các món đang dự tính':kind==='essentials'?'Từ danh sách đồ thiết yếu':'Bước đang làm tiếp'}</span><Lines items={pendingFirst(rows)}/></>}
 </RecordCard>;
}

function MovingWorkCard({entry,values,today,onOpen}:CardProps){
 const moving=values.moving,rooms=entry.link.view==='rooms',costsOnly=entry.link.view==='plan',costs=moving?.costs.filter(item=>!item.settled)||[];
 const rows:PreviewLine[]=rooms?[]:costsOnly?costs.map(item=>{const amount=readAmount(item.amount),type={expense:'Khoản chi',deposit:'Cọc cần chuẩn bị',refund:'Cọc dự kiến nhận lại'}[item.kind];return {id:item.id,label:item.title||'Khoản chưa đặt tên',meta:type+' · '+(amount===null?'Chưa ghi tiền':money(amount))};}):(moving?.handover.filter(item=>!item.done).map(item=>({id:item.id,label:item.title}))||[]);
 const mode=rooms?'rooms':costsOnly?'cost':'handover';
 return <RecordCard entry={costsOnly?{...entry,done:undefined,total:undefined}:entry} today={today} onOpen={onOpen} kind="moving" label={rooms?'So sánh các phòng đã ghi':costsOnly?'Khoản chuyển phòng còn chờ':'Bản ghi bàn giao'} unit="bước" action={rooms?'Mở so sánh phòng':costsOnly?'Mở khoản cần đối chiếu':'Tiếp tục bàn giao'} note={rooms?'':costsOnly?costs.length+' khoản chưa đối chiếu':''} lead={<span className="th-moving-mark" data-moving-preview={mode}><MovingGenzArt id={mode}/><span>{rooms?(moving?moving.rooms.length+' phòng đang giữ':'So sánh phòng'):moving?.day?hubDateLabel(moving.day,today):'Chưa chốt ngày'}</span></span>}>
  {rooms?<span className="th-room-comparison">{moving?.rooms.slice(0,3).map((room,index)=>{const rent=readAmount(room.rent);return <span key={room.id}><b>{room.name||'Phòng '+(index+1)}</b><small>{room.area||'Chưa ghi khu vực'}</small><strong>{rent===null?'Chưa ghi tiền thuê':money(rent)}{rent!==null&&<small>/tháng</small>}</strong></span>;})}</span>:rows.length>0&&<Lines items={rows}/>}
 </RecordCard>;
}

function SourceWorkCard(props:CardProps){
 const {entry,values,extras}=props,base={entry,today:props.today,onOpen:props.onOpen};
 if(entry.records){
  const plan=entry.records.length>1;
  return <RecordCard {...base} onComplete={props.onComplete} focus={props.focus} kind={plan?'steps':'note'} label={plan?'Kế hoạch · '+entry.records.length+' bước':entry.stage==='intention'?'Dự định tự ghi':'Việc tự ghi'} unit="bước" lead={<span className="th-note-fold" aria-hidden="true"><FileText size={22}/></span>} note={entry.waitingFor?'':entry.detail}>
   {plan&&<Lines items={entry.records.slice(0,3).map(record=>({id:record.id,label:record.text,done:record.done}))}/>}
  </RecordCard>;
 }
 if(entry.app==='checklist'&&extras.checklists?.runs.some(run=>run.id===entry.link.runId))return <ChecklistWorkCard {...props}/>;
 if(entry.app==='laundry'){
  const receipt=extras.laundry?.receipts.find(receipt=>receipt.id===entry.link.recordId);
  if(receipt)return <article className="th-record th-record--receipt" data-source-card="receipt" data-entry-id={entry.id} data-stage={entry.stage}><LaundryReceiptCard receipt={receipt} compact ariaLabel={'Mở Giặt đồ: '+entry.title} onOpen={props.onOpen}/></article>;
 }
 if(entry.app==='clothing'&&values.clothing){
  const clothing=values.clothing,catalog=wearerCatalog(clothingWearer(clothing),clothing.personal||[]) as ClothingPiece[];
  if(entry.link.view==='mix')return <RecordCard {...base} kind="outfit" label="Bản phối đang chuẩn bị" action="Tiếp tục phối" lead={<OutfitCanvas selection={clothing.selection} catalog={catalog} small/>} note={clothing.note||clothing.occasion}/>;
  const pieces=catalog.filter(piece=>clothing.wardrobe[piece.id]==='laundry');
  return <RecordCard {...base} kind="wardrobe" label="Từ tủ đồ của bạn" action="Mở chăm đồ" note="" lead={<span className="th-wardrobe-preview">{pieces.slice(0,3).map(piece=><span key={piece.id}><GarmentSketch piece={piece}/><small>{piece.name}</small></span>)}</span>}/>;
 }
 if(entry.app==='money'||entry.app==='pausebuy'){
  const finance=values.finance,line=finance?.lines.find(line=>line.id===entry.link.recordId),price=entry.app==='pausebuy'?readAmount(finance?.compare.price||''):line&&finance?walletLineRemaining(finance,line):null;
  const bill=entry.link.view==='bill';
  return <RecordCard {...base} kind={bill?'bill':'payment'} label={bill?'Bảng chia đang giữ':entry.app==='pausebuy'?'Món đang cân nhắc':'Khoản chưa đánh dấu trả'} lead={<span className="th-money-preview"><span>{price!==null?<><small>{entry.app==='pausebuy'?'Giá bạn ghi':line?.kind==='reserve'?'Còn phải trả':'Số tiền đã ghi'}</small><b>{money(price)}</b></>:<small>{bill?(finance?.bill.names.length||0)+' người trong bảng chia':line?.refundReview?'Cần đối chiếu sau hoàn tiền':'Chưa ghi số tiền'}</small>}</span><WalletIllustration id={bill?'bill':entry.app==='pausebuy'?'compare':'cash'}/></span>}>
   {bill&&finance&&<span className="th-bill-people">{finance.bill.names.slice(0,4).map((name,index)=><span key={index}>{name||'Người '+(index+1)}</span>)}</span>}
  </RecordCard>;
 }
 if(entry.app==='pack'&&values.packing){
  const pack=values.packing,active=pack.items.filter(item=>item.active),pending=active.filter(item=>!['PACKED','AVAILABLE_THERE','NOT_TAKING'].includes(item.state));
  return <RecordCard {...base} kind="packing" label="Danh sách soạn đồ" action="Tiếp tục soạn" unit="món" note="" lead={<span className="th-pack-ticket"><ShoppingBag size={24}/><span>{pack.context.days} ngày<small>{pack.ready?'Đã chốt danh sách':'Đang chuẩn bị'}</small></span></span>}>
   <Lines items={(pending.length?pending:active).slice(0,3).map(item=>({id:item.id,label:item.title,meta:PACK_STATES[item.state],done:['PACKED','AVAILABLE_THERE','NOT_TAKING'].includes(item.state)}))}/>
  </RecordCard>;
 }
 if(entry.app==='meal'){
  const meal=values.pantry?.meals.find(meal=>meal.id===entry.link.recordId),slot=({sang:'Bữa sáng',trua:'Bữa trưa',toi:'Bữa tối',phu:'Bữa phụ'} as Record<string,string>)[meal?.slot||''],recipe=meal?.recipeId?RECIPES.find(recipe=>recipe.id===meal.recipeId):undefined;
  return <RecordCard {...base} kind="meal" label={slot||'Bữa đã lên kế hoạch'} action="Mở bữa đã chọn" note={meal?.note||meal?.ingredients||entry.detail} lead={recipe?.image?<span className="th-meal-photo"><img src={recipe.image} alt="" loading="lazy" decoding="async"/></span>:<span className="th-meal-place" aria-hidden="true"><span><UtensilsCrossed size={30}/></span><i/><i/></span>}/>;
 }
 if(entry.app==='calendar'){
  const reminder=values.diary?.reminders.find(reminder=>reminder.id===entry.link.recordId);
  return <RecordCard {...base} kind="agenda" label="Lời nhắc đã đặt" action="Mở mốc hẹn" lead={<span className="th-agenda-date"><span>THÁNG {entry.dueOn.slice(5,7)}</span><b>{entry.dueOn.slice(8,10)}</b>{reminder?.time&&<small><Clock3 size={13}/>{reminder.time}</small>}</span>} note={reminder?({none:'Một lần',daily:'Lặp hằng ngày',weekly:'Lặp hằng tuần',monthly:'Lặp hằng tháng'} as const)[reminder.repeat]:entry.detail}/>;
 }
 if(entry.app==='message')return <RecordCard {...base} kind="letter" label="Bản nháp đang giữ" action="Tiếp tục soạn" lead={<span className="th-letter-mark" aria-hidden="true"><MessageSquare size={24}/><span>“</span></span>} note={values.writing?.draft||entry.detail}/>;
 if(entry.app==='shopping'){
  const items=values.shopping?.items.filter(item=>!item.bought&&!item.deletedAt)||[];
  return <RecordCard {...base} kind="shopping" label="Danh sách mua" action="Mở danh sách" note="" lead={<span className="th-shopping-total"><ShoppingBag size={23}/><b>{items.length}<small>món đang giữ</small></b></span>}><Lines items={items.slice(0,3).map(item=>({id:item.id,label:item.title,meta:item.quantity+' '+item.unit}))}/></RecordCard>;
 }
 if(entry.app==='documents')return <DocumentsWorkCard {...props}/>;
 if(entry.app==='pets')return <PetWorkCard {...props}/>;
 if(entry.app==='homecare')return <HomeWorkCard {...props}/>;
 if(entry.app==='moving')return <MovingWorkCard {...props}/>;
 if(entry.app==='explore'||entry.app==='roommate'){
  const guide=GUIDES.find(guide=>guide.id===entry.link.recordId);
  return <RecordCard {...base} kind="guide" label={entry.app==='roommate'?'Việc đã bàn cùng nhau':'Từ cẩm nang đã mở'} unit={guide?.variant==='project'?'ngày':guide?.target==='list'?'mục':'bước'} action="Tiếp tục cẩm nang" lead={<span className="th-guide-mark"><ListChecks size={24}/>{guide?.duration&&<small>{guide.duration}</small>}</span>}/>;
 }
 const family=entry.app==='incident'?'followup':entry.app==='today'?'project':'saved';
 return <RecordCard {...base} kind={family} label={entry.app==='incident'?'Phiếu đang xử lý':entry.app==='today'?'Dự định đang theo đuổi':'Việc đã lưu'} unit="bước" lead={<span className="th-saved-mark" aria-hidden="true">{entry.stage==='waiting'?<Clock3 size={26}/>:<FileText size={26}/>}</span>}/>;
}

/** Bước nhỏ người dùng vừa giữ cho việc sẽ chạy tiếp. */
export const hubSmallStep=(entry:HubEntry)=>{const record=hubFocusRecord(entry);return record?smallStep(record):'';};

/** Việc riêng: danh sách dọc gọn để lướt nhanh; nguồn khác giữ thẻ lớn. */
function TaskRows({entries,today,onOpen,onComplete,focus}:{entries:HubEntry[];today:string;onOpen:(entry:HubEntry)=>void;onComplete?:(entry:HubEntry)=>void;focus?:TaskFocusRows}){
 return <ul className="th-task-list">{entries.map(entry=>{const due=hubDue(entry,today),quick=onComplete&&hubQuickRecord(entry),plan=(entry.total||0)>1,step=hubSmallStep(entry);
  return <li key={entry.id} data-entry-id={entry.id} data-stage={entry.stage} data-due={due?.tone} data-focus-open={taskFocusOpen(entry,focus)}>
   {quick?<button type="button" className="th-task-check" aria-label={'Đánh dấu xong: '+entry.title} onClick={()=>onComplete!(entry)}><Check size={13} aria-hidden="true"/></button>:<span className="th-task-mark" aria-hidden="true">{plan?<ListChecks size={15}/>:entry.stage==='waiting'?<Clock3 size={15}/>:<FileText size={15}/>}</span>}
   <button type="button" className="th-task-open" aria-label={'Xem việc: '+entry.title} onClick={()=>onOpen(entry)}><span><strong>{entry.title}</strong><small>{due?<span className="th-task-due" data-due={due.tone}>{due.label}</span>:<span>{hubDateLabel(entry.dueOn,today)}</span>}<span>{HUB_STAGE_NAMES[entry.stage]}</span>{plan&&<span>{entry.done||0}/{entry.total} bước</span>}{entry.waitingFor&&<span>Chờ: {entry.waitingFor}</span>}{step&&<span>Bước nhỏ: {step}</span>}</small></span><ChevronRight size={16} aria-hidden="true"/></button>
   <TaskFocusControls entry={entry} focus={focus}/>
  </li>;})}</ul>;
}

function updateRailButtons(node:HTMLElement){
 const shelf=node.closest('[data-source-shelf]'),previous=shelf?.querySelector<HTMLButtonElement>('[data-rail-previous]'),next=shelf?.querySelector<HTMLButtonElement>('[data-rail-next]');
 if(previous)previous.disabled=node.scrollLeft<2;
 if(next)next.disabled=node.scrollLeft+node.clientWidth>=node.scrollWidth-2;
}

function moveRail(button:HTMLButtonElement,direction:number){
 const rail=button.closest('[data-source-shelf]')?.querySelector<HTMLElement>('[data-source-rail]');
 if(!rail)return;
 const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches||typeof document!=='undefined'&&document.documentElement?.dataset.reduceMotion==='true';
 rail.scrollBy({left:direction*Math.max(rail.clientWidth*.85,180),behavior:reduced?'auto':'smooth'});
}

export function TaskHubLibrary({entries,values,extras,today,focused,limit,contextKey,railOffsets,onRailScroll,onOpen,onComplete,onSource,renderAppIcon,focus,inToday=[]}:{entries:HubEntry[];/** Việc tự ghi đang hiện ở dải Hôm nay: không lặp lại ở kệ bên dưới (thẻ của mini app khác vẫn giữ vì có thêm thông tin). */inToday?:string[];values:SourceValues;extras:HubExtras;today:string;focused:boolean;limit:number;contextKey:string;railOffsets:Record<string,number>;onRailScroll:(app:string,left:number)=>void;onOpen:(entry:HubEntry)=>void;onComplete?:(entry:HubEntry)=>void;onSource:(app:string)=>void;renderAppIcon:(id:string,size?:'small'|'regular')=>ReactNode;focus?:TaskFocusRows}){
 const groups=new Map<string,HubEntry[]>();
 for(const entry of entries){const group=groups.get(entry.app);if(group)group.push(entry);else groups.set(entry.app,[entry]);}
 if(!entries.length)return null;
 return <div className="th-library" data-focused={focused||undefined}>
  {!focused&&<div className="th-library-caption"><span>{groups.size} nguồn có việc</span></div>}
  {[...groups].map(([app,items])=>{
   const rows=app==='tasks',visible=focused?items:items.filter(entry=>!inToday.includes(entry.id)),lifted=items.length-visible.length,shown=visible.slice(0,focused?limit:rows?5:4),railId='th-work-rail-'+app,unit=app==='checklist'&&items.every(entry=>!entry.records)?'lượt':'mục';
   return <section className="th-source-shelf" data-source-shelf={app} data-source={app} key={app+':'+contextKey} aria-labelledby={'th-source-title-'+app}>
    <header className="th-shelf-heading"><span className="th-shelf-glyph" aria-hidden="true">{renderAppIcon(app,'small')}</span><div><h4 id={'th-source-title-'+app} tabIndex={-1}>{HUB_APP_NAMES[app]}</h4><span>{items.length} {unit} đang giữ</span></div>{focused?<button type="button" className="th-shelf-all" onClick={()=>onSource('all')}><ArrowLeft size={13}/>Mọi nguồn</button>:<button type="button" className="th-shelf-all" aria-label={'Xem '+items.length+' mục của '+HUB_APP_NAMES[app]} onClick={()=>onSource(app)}>Xem tất cả<ArrowUpRight size={13}/></button>}
     {!focused&&!rows&&shown.length>1&&<span className="th-rail-navigation"><button type="button" data-rail-previous aria-label={'Cuộn thẻ '+HUB_APP_NAMES[app]+' về trước'} aria-controls={railId} disabled={(railOffsets[app]||0)<2} onClick={event=>moveRail(event.currentTarget,-1)}><ChevronLeft size={14}/></button><button type="button" data-rail-next aria-label={'Cuộn thẻ '+HUB_APP_NAMES[app]+' tiếp theo'} aria-controls={railId} onClick={event=>moveRail(event.currentTarget,1)}><ChevronRight size={14}/></button></span>}
    </header>
    {!focused&&lifted>0&&<p className="th-shelf-lifted">{shown.length?lifted+' việc của '+HUB_APP_NAMES[app]+' đang ở dải Hôm nay':'Các việc của '+HUB_APP_NAMES[app]+' đang ở dải Hôm nay'}</p>}
    {!shown.length?null:rows?<TaskRows entries={shown} today={today} onOpen={onOpen} onComplete={onComplete} focus={focus}/>:<div className={focused?'th-library-grid':'th-source-rail'} id={railId} data-source-rail={!focused||undefined} role="region" aria-label={'Việc từ '+HUB_APP_NAMES[app]} tabIndex={focused||shown.length<2?undefined:0} ref={node=>{if(!node||focused)return;const first=shown[0]?.id||'';if(!node.dataset.positioned){node.scrollLeft=railOffsets[app]||0;node.dataset.positioned='true';}else if(node.dataset.first!==first&&node.scrollLeft){node.scrollLeft=0;onRailScroll(app,0);}node.dataset.first=first;updateRailButtons(node);}} onScroll={focused?undefined:(event:UIEvent<HTMLDivElement>)=>{onRailScroll(app,event.currentTarget.scrollLeft);updateRailButtons(event.currentTarget);}}>
     {shown.map(entry=><div className="th-library-item" key={entry.id}><SourceWorkCard entry={entry} values={values} extras={extras} today={today} onOpen={()=>onOpen(entry)} onComplete={onComplete} focus={focus}/></div>)}
    </div>}
    {!focused&&visible.length>shown.length&&<button type="button" className="th-shelf-more" onClick={()=>onSource(app)}>Còn {visible.length-shown.length} mục khác trong {HUB_APP_NAMES[app]}<ChevronRight size={13}/></button>}
   </section>;
  })}
 </div>;
}
