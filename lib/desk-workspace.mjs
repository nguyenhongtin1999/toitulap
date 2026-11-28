import {HOME_APP_NAME} from './app-names.mjs';
import {emptyFocusGoal,validFocusGoal} from './focus-session.mjs';
export const DESK_STEPS=[{id:'context',title:'Chỗ của bạn',version:1},{id:'chair',title:'Ghế & chân',version:1},{id:'screen',title:'Màn hình',version:1},{id:'distraction',title:'Bớt xao nhãng',version:1},{id:'zone',title:'Vùng thao tác',version:1},{id:'trial',title:'Thử một việc',version:1}];
export const DESK_STATUSES={untried:'Chưa thử',tried:'Đã thử',adjust:'Cần điều chỉnh',later:'Để sau',na:'Không áp dụng'};
export const DESK_PAPER_GROUPS=[{id:'all',title:'Tất cả',categories:[]},{id:'identity',title:'Định danh',categories:['identity']},{id:'study-work',title:'Học & làm',categories:['education','work']},{id:'health',title:'Sức khỏe',categories:['health']},{id:'family-home',title:'Gia đình & cư trú',categories:['civil','housing']},{id:'travel-other',title:'Đi lại & khác',categories:['travel','other']}];
export const DESK_ACCESSORIES=[{id:'keyboard',title:'Bàn phím rời'},{id:'pointer',title:'Thiết bị trỏ rời'},{id:'support',title:'Chỗ đỡ laptop phù hợp'},{id:'light',title:'Đèn cho chỗ làm'},{id:'tray',title:'Khay đồ đang dùng'},{id:'cable',title:'Kẹp giữ đầu dây phụ kiện'}];
const OPTIONS={context:['unknown','private','shared','fold','temporary'],work:['unknown','typing','reading','writing','call','other'],obstacle:['unknown','hands','screen','find','noise','phone','space'],chair:['unknown','adjustable','fixed'],feet:['unknown','supported','unsupported'],device:['unknown','laptop','display','phone','paper'],keyboard:['unknown','yes','no'],pointer:['unknown','yes','no'],raised:['unknown','yes','no'],support:['unknown','yes','no'],phone:['unknown','tool','contact','away'],hazard:['unknown','yes','no']};
const obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v),str=(v,n)=>typeof v==='string'&&v.length<=n,id=v=>str(v,160)&&!!v.trim(),time=v=>Number.isSafeInteger(v)&&v>=0;
const keys=(v,allowed)=>Object.keys(v).every(k=>allowed.includes(k));
const ensure=(condition,message)=>{if(!condition)throw new Error(message);};
const unique=rows=>new Set(rows.map(r=>r.id)).size===rows.length;
export const foldDesk=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase().trim();
export function deskPaperMatches(paper,group='all',query=''){const categories=DESK_PAPER_GROUPS.find(g=>g.id===group)?.categories||[];return !paper.archived&&(!categories.length||categories.includes(paper.category))&&foldDesk(paper.title+' '+paper.place).includes(foldDesk(query));}
export const emptyDesk=()=>({version:1,revision:0,updatedAt:0,selected:null,open:false,scrollTop:0,profiles:[]});
export const emptyDeskData=()=>({...Object.fromEntries(Object.keys(OPTIONS).map(k=>[k,'unknown'])),name:'',contact:'',action:'',issue:'',trial:''});
function newProfile(id,at){return {id,data:emptyDeskData(),step:0,steps:DESK_STEPS.map(s=>({...s,status:'untried',note:''})),goal:emptyFocusGoal(),places:[],placeDraft:{id:'',title:'',place:''},purchaseDraft:{item:'keyboard',quantity:'1',need:'later'},paperRefs:[],finished:false,updatedAt:at};}
export function validDeskWorkspace(v){
 if(!obj(v)||!keys(v,['version','revision','updatedAt','selected','open','scrollTop','profiles'])||v.version!==1||!Number.isSafeInteger(v.revision)||v.revision<0||!time(v.updatedAt)||typeof v.open!=='boolean'||!Number.isFinite(v.scrollTop)||v.scrollTop<0||v.scrollTop>1000000||!Array.isArray(v.profiles)||v.profiles.length>3||!unique(v.profiles)||!(v.selected===null||v.profiles.some(p=>p.id===v.selected)))return false;
 const place=p=>obj(p)&&keys(p,['id','title','place'])&&str(p.id,160)&&str(p.title,80)&&str(p.place,160);
 for(const p of v.profiles){
  if(!obj(p)||!keys(p,['id','data','step','steps','goal','places','placeDraft','purchaseDraft','paperRefs','finished','updatedAt'])||!id(p.id)||!obj(p.data)||!keys(p.data,[...Object.keys(OPTIONS),'name','contact','action','issue','trial'])||!Object.entries(OPTIONS).every(([k,values])=>values.includes(p.data[k]))||!str(p.data.name,80)||!['contact','action','issue','trial'].every(k=>str(p.data[k],500))||!Number.isInteger(p.step)||p.step<0||p.step>=DESK_STEPS.length||typeof p.finished!=='boolean'||!time(p.updatedAt)||!validFocusGoal(p.goal))return false;
  if(!Array.isArray(p.steps)||p.steps.length!==DESK_STEPS.length||!p.steps.every((s,i)=>obj(s)&&keys(s,['id','title','version','status','note'])&&s.id===DESK_STEPS[i].id&&s.version===1&&str(s.title,80)&&Object.hasOwn(DESK_STATUSES,s.status)&&str(s.note,1000)))return false;
  if(!Array.isArray(p.places)||p.places.length>16||!unique(p.places)||!p.places.every(r=>place(r)&&id(r.id)&&r.title.trim()&&r.place.trim())||!place(p.placeDraft))return false;
  if(!obj(p.purchaseDraft)||!keys(p.purchaseDraft,['item','quantity','need'])||!DESK_ACCESSORIES.some(a=>a.id===p.purchaseDraft.item)||!str(p.purchaseDraft.quantity,3)||!['now','soon','later'].includes(p.purchaseDraft.need))return false;
  if(!Array.isArray(p.paperRefs)||p.paperRefs.length>16||new Set(p.paperRefs.map(r=>r.kind+':'+r.id)).size!==p.paperRefs.length||!p.paperRefs.every(r=>obj(r)&&id(r.id)&&['paper','dossier'].includes(r.kind)&&Object.keys(r).every(k=>k==='id'||k==='kind')))return false;
 }
 try{return new TextEncoder().encode(JSON.stringify(v)).length<=32768;}catch{return false;}
}
export function deskRaisedAllowed(data){return data.device!=='laptop'||data.raised!=='yes'||data.keyboard==='yes'&&data.pointer==='yes'&&data.support==='yes';}
export function reduceDesk(value,command,at=Date.now()){
 ensure(validDeskWorkspace(value),'Bản chỗ làm chưa hợp lệ. Bản gốc được giữ.');
 ensure(command.revision===value.revision,'Chỗ làm đã đổi. Mở lại bản mới trước khi sửa.');
 const next=structuredClone(value);let p=next.profiles.find(p=>p.id===(command.profileId||next.selected));
 const profile=()=>{ensure(!!p,'Hãy chọn chỗ làm trước.');return p;};
 switch(command.type){
  case 'create':ensure(next.profiles.length<3&&id(command.id)&&!next.profiles.some(p=>p.id===command.id),`Mỗi bản ${HOME_APP_NAME} giữ tối đa 3 chỗ làm.`);p=newProfile(command.id,at);next.profiles.push(p);next.selected=p.id;next.open=true;next.scrollTop=0;break;
  case 'select':profile();next.selected=p.id;next.scrollTop=0;break;
  case 'view':if(command.open!==undefined){ensure(typeof command.open==='boolean','Trạng thái chưa hợp lệ.');next.open=command.open;}if(command.scrollTop!==undefined)next.scrollTop=command.scrollTop;break;
  case 'remove':profile();next.profiles=next.profiles.filter(row=>row.id!==p.id);next.selected=next.profiles[0]?.id||null;if(!next.profiles.length)next.open=false;break;
  case 'data':{
   profile();ensure(obj(command.patch)&&Object.keys(command.patch).every(k=>Object.hasOwn(p.data,k)),'Trường chưa được hỗ trợ.');
   const changed=Object.keys(command.patch).filter(k=>p.data[k]!==command.patch[k]);p.data={...p.data,...command.patch};
   const affected=new Set();for(const key of changed){if(['chair','feet'].includes(key))affected.add('chair');else if(['device','keyboard','pointer','raised','support'].includes(key))affected.add('screen');else if(['phone','contact','action','obstacle'].includes(key))affected.add('distraction');else if(key==='hazard')affected.add('zone');else if(['context','work'].includes(key)){affected.add('context');affected.add('zone');}if(key!=='name')affected.add('trial');}
   p.steps=p.steps.map(s=>affected.has(s.id)?{...s,status:'untried'}:s);if(changed.length)p.finished=false;break;
  }
  case 'step':profile();p.step=command.step;break;
  case 'status':profile();ensure(Object.hasOwn(DESK_STATUSES,command.status),'Trạng thái bước chưa hợp lệ.');ensure(!(command.status==='tried'&&p.steps[p.step].id==='screen'&&!deskRaisedAllowed(p.data)),'Cần bàn phím, thiết bị trỏ rời và chỗ đỡ ổn định, thoáng trước khi ghi đã thử nâng laptop.');ensure(!(command.status==='tried'&&p.steps[p.step].id==='zone'&&p.data.hazard==='yes'),'Dừng sắp xếp phần điện đang có dấu hiệu bất thường.');p.steps[p.step].status=command.status;p.finished=false;break;
  case 'note':profile();p.steps[p.step].note=command.note;break;
  case 'goal':profile();ensure(validFocusGoal(command.goal),'Mục tiêu chưa hợp lệ.');p.goal=structuredClone(command.goal);break;
  case 'finish':profile();p.finished=true;break;
  case 'place-draft':profile();p.placeDraft=command.draft;break;
  case 'purchase-draft':profile();p.purchaseDraft=command.draft;break;
  case 'place-save':{profile();const draft=p.placeDraft;ensure(draft.title.trim()&&draft.place.trim(),'Ghi tên nhóm đồ và nơi trả về.');const existing=p.places.find(r=>r.id===draft.id);ensure(!!existing||p.places.length<16,'Tối đa 16 nhóm đồ cho mỗi chỗ.');const row={...draft,id:existing?.id||command.id,title:draft.title.trim(),place:draft.place.trim()};ensure(id(row.id),'Thiếu mã nhóm đồ.');p.places=existing?p.places.map(r=>r.id===row.id?row:r):[...p.places,row];p.placeDraft={id:'',title:'',place:''};break;}
  case 'place-remove':profile();p.places=p.places.filter(r=>r.id!==command.id);break;
  case 'paper-toggle':profile();ensure(obj(command.ref)&&id(command.ref.id)&&['paper','dossier'].includes(command.ref.kind),'Nguồn giấy chưa hợp lệ.');{const found=p.paperRefs.some(r=>r.id===command.ref.id&&r.kind===command.ref.kind);ensure(found||p.paperRefs.length<16,'Tối đa 16 liên kết giấy cho mỗi chỗ.');p.paperRefs=found?p.paperRefs.filter(r=>r.id!==command.ref.id||r.kind!==command.ref.kind):[...p.paperRefs,{id:command.ref.id,kind:command.ref.kind}];}break;
  default:throw new Error('Thao tác chỗ làm chưa được hỗ trợ.');
 }
 if(p&&next.profiles.includes(p))p.updatedAt=at;next.revision++;next.updatedAt=at;
 ensure(validDeskWorkspace(next),'Nội dung vượt giới hạn lưu (32 KiB). Phần đang nhập vẫn được giữ để sửa hoặc xuất.');return next;
}
