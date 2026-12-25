import {HOME_APP_NAME} from './app-names.mjs';
import {walletPaymentLabel} from './wallet-ledger.mjs';
import {spendingBetween} from './money-book.ts';
import {mergeMeals} from './meal-merge.ts';
import {ASSISTANT_APPS,assistantPreferences} from './assistant-catalog.mjs';
import {vietnamNow} from './quick-start.mjs';
import {budgetSummary} from './everyday-math.mjs';
import {dueReminders} from './everyday-reminders.mjs';
import {checklistPeriod,checklistReviewLabel,checklistRunIsComplete} from './checklists.mjs';
import {activityRows} from './day-activity.mjs';
import {dayRhythm,RHYTHM_QUESTIONS} from './day-rhythm.mjs';
import {taskPlanMeta} from './task-plan-view.ts';
import {COMMUNITY_OPEN,lockedText} from './launch-locks.ts';
import {buildAssistantDay} from './assistant-daily.mjs';
import {describeAssistantTask,findAssistantRecords} from './assistant-records.mjs';
import {taskAllowsAutomaticAction} from './task-hub-records.mjs';
const rows=value=>Array.isArray(value)?value:[];
const short=value=>String(value??'').replace(/\s+/g,' ').trim().slice(0,140);
const currency=amount=>new Intl.NumberFormat('vi-VN',{style:'currency',currency:'VND',maximumFractionDigits:0}).format(amount);
const date=day=>day.slice(8)+'/'+day.slice(5,7);
const shiftDay=(day,n)=>{const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
/** Thứ hai đầu tuần (giờ Việt Nam) của một ngày YYYY-MM-DD. */
export const assistantWeekStart=day=>shiftDay(day,-((new Date(day+'T12:00:00Z').getUTCDay()+6)%7));
const amountOf=value=>{const n=Number(String(value??'').replace(/\D/g,''));return String(value??'').trim()&&Number.isSafeInteger(n)?n:null;};

/** A bounded read-only view of the CURRENT owner. No storage reads, network calls or writes.
 * Full diary text, message drafts, IDs on papers, contacts, credentials and attachments never enter this view.
 * @param {*} input
 * @returns {import('./assistant-types').AssistantContext} */
export function buildAssistantContext(input={}){
 const at=Number.isSafeInteger(input.at)?input.at:Date.now(),clock=vietnamNow(new Date(at));
 const values=input.values||{},prefs=assistantPreferences(input.preferences),remembered=input.historyEnabled!==false;
 const ready=input.ready===true,facts=[],counts={},alerts=[],conflicts=input.conflicts||{};
 // A tool can also be switched off on its own (Dữ liệu được phép dùng › Bản đồ nguồn).
 const off=new Set(Array.isArray(input.sourcesOff)?input.sourcesOff:[]),blockedTool=app=>app.scope&&(!prefs[app.scope]||off.has(app.id));
 const sources=ASSISTANT_APPS.map(app=>({id:app.id,title:app.title,scope:app.scope,action:app.action,state:!ready?'loading':blockedTool(app)?'disabled':'empty',summary:!ready?'Đang mở dữ liệu':blockedTool(app)?(prefs[app.scope]?'Bạn đã tắt công cụ này':'Bạn đã tắt sử dụng dữ liệu'):'Chưa có bản ghi để tham chiếu',updatedAt:null}));
 const source=id=>sources.find(s=>s.id===id);
 const allowed=(id,group)=>ready&&source(id)?.state!=='disabled'&&!conflicts[group];
 const set=(id,summary,hasData=true,updatedAt=null)=>{
  const s=source(id);if(!s||!ready||s.state==='disabled')return;
  Object.assign(s,{state:hasData?'ready':'empty',summary,updatedAt:Number.isSafeInteger(updatedAt)&&updatedAt>0?updatedAt:null});
 };
 const fact=(id,sourceId,text,action,day,task,meal)=>{if(source(sourceId)?.state==='ready')facts.push({id,sourceId,text:short(text),...(action?{action}:{}),...(day?{day}:{}),...(task?{task}:{}),...(meal?{meal}:{})});};
 const alert=(id,title,note,prompt,icon,tone,sourceIds)=>alerts.push({id,title,note,prompt,icon,tone,sourceIds});
 const groupApps={diary:['today','calendar','journal','mood'],pantry:['meal','health'],finance:['money','pausebuy'],shopping:['shopping'],packing:['pack'],writing:['message'],home:['homecare'],papers:['documents'],moving:['moving']};
 for(const [group,ids] of Object.entries(groupApps))if(conflicts[group])for(const id of ids){const s=source(id);if(s?.state!=='disabled'&&ready)Object.assign(s,{state:'conflict',summary:'Có hai bản cần bạn lựa chọn'});}
 const keptTasks=rows(input.tasks).filter(t=>!t.deletedAt),tasks=keptTasks.filter(t=>!t.archivedAt);
 if(allowed('tasks')){
  const pending=tasks.filter(t=>t.promoted&&!t.done),eligible=pending.filter(t=>taskAllowsAutomaticAction(t)&&(!t.dueOn||t.dueOn<=clock.day)).sort((a,b)=>(a.dueOn||'9999').localeCompare(b.dueOn||'9999'));
  counts.pending=pending.length;counts.todayTasks=eligible.filter(t=>t.dueOn===clock.day).length;counts.actionable=eligible.length;counts.waiting=pending.filter(t=>t.hub?.stage==='waiting').length;counts.intentions=pending.filter(t=>t.hub?.stage==='intention').length;
  set('tasks',pending.length?pending.length+' việc chưa xong':tasks.length?'Các việc đã lưu đều đã xong':'Chưa thêm việc',tasks.some(t=>t.promoted));
  set('notes',tasks.filter(t=>!t.promoted).length+' ghi chú đang giữ',tasks.some(t=>!t.promoted));
  const selected=[],seenPlans=new Set();
  for(const t of eligible){const meta=taskPlanMeta(t);if(meta&&seenPlans.has(meta.id))continue;if(meta)seenPlans.add(meta.id);selected.push(t);if(selected.length===4)break;}
  const focus=keptTasks.find(t=>t.promoted&&t.id===input.focusTaskId);
  if(focus&&!selected.some(t=>t.id===focus.id)){selected.push(focus);set('tasks',pending.length?pending.length+' việc chưa xong':'Có việc bạn đang xem lại',true);}
  for(const t of selected){
   const described=describeAssistantTask(t,keptTasks,clock.day);
   fact('task:'+t.id,'tasks','“'+short(t.text)+'” · '+described.note,described.action,undefined,described.task);
  }
  if(eligible.length)alert('task','Chọn một việc trước mắt',eligible.length+' việc đang giữ phù hợp để xem lúc này.','Việc nào nên làm trước?','list','violet',['tasks']);
 }
 const diary=values.diary;
 if(diary){
  if(allowed('calendar','diary')){
   const active=rows(diary.reminders).filter(r=>r.active),due=dueReminders(active,new Date(at));
   counts.reminders=active.length;
   set('calendar',active.length+' lời nhắc đang bật',active.length>0,diary.updatedAt);
   for(const r of due.slice(0,3))fact('reminder:'+r.id,'calendar','“'+short(r.title)+'” · '+r.time+' ngày '+date(r.occurrence),{label:'Xem lời nhắc',appId:'calendar',recordId:r.id,recordKind:'reminder'},r.occurrence);
   if(due.length)alert('reminder','Có mốc bạn chọn cần nhớ',short(due[0].title)+' · '+due[0].time,'Tôi có lịch gì cần nhớ?','calendar','blue',['calendar']);
  }
  const rhythm=dayRhythm(diary.rhythm);
  if(allowed('today','diary'))set('today',rhythm.settings.startAt?'Giờ bắt đầu bạn chọn: '+rhythm.settings.startAt:'Gợi ý theo giờ hiện tại',!!diary.updatedAt||rhythm.settings.mode!=='general'||!!(rhythm.settings.wakeAt||rhythm.settings.startAt||rhythm.settings.endAt||rhythm.settings.sleepAt),diary.updatedAt);
  if(remembered&&prefs.wellbeing&&allowed('journal','diary')){
   for(const a of rhythm.answers.filter(a=>a.day===clock.day&&a.at<=at&&a.answer!=='skip').slice(-6)){
    const q=RHYTHM_QUESTIONS.find(q=>q.id===a.question),label=q?.options.find(o=>o[0]===a.answer)?.[1];
    if(label){set('journal','Có lựa chọn bạn đã xác nhận hôm nay',true,diary.updatedAt);fact('answer:'+a.question,'journal',q.title+' · Bạn chọn “'+label+'”',undefined,clock.day);}
   }
   const mood=rows(diary.entries).filter(e=>e.day===clock.day&&e.mood);
   set('mood',mood.length?'Bạn đã ghi cảm nhận hôm nay':'Chưa ghi cảm nhận hôm nay',mood.length>0,diary.updatedAt);
   if(mood.length)fact('mood-today','mood','Cảm nhận bạn tự ghi hôm nay: “'+short(mood.at(-1).mood)+'”.',undefined,clock.day);
  }
 }
 const checklists=input.checklists;
 if(checklists&&allowed('checklist')){
  const current=rows(checklists.runs).filter(r=>!r.archived&&r.period===checklistPeriod(r.cadence,at));
  const open=current.filter(r=>!checklistRunIsComplete(r));
  counts.checklists=open.length;
  set('checklist',open.length?open.length+' lượt kiểm tra đang dở':rows(checklists.runs).length+' lượt đã giữ',rows(checklists.runs).length>0,checklists.updatedAt);
  for(const run of open.slice(0,3))fact('checklist:'+run.id,'checklist','“'+short(run.title)+'” · '+checklistReviewLabel(run),{label:'Mở lượt kiểm tra',destination:'checklist',recordId:run.context?run.id:run.templateId,recordKind:'checklist'});
 }
 const finance=values.finance;
 if(finance&&allowed('money','finance')){
  const budget=budgetSummary(finance),unpaid=rows(finance.lines).filter(l=>(l.kind==='expense'||l.kind==='reserve'&&!!l.budget&&l.budget.cycleId===finance.budget?.activeId)&&!l.paid),due=unpaid.filter(l=>l.day&&l.day<=clock.day);
  set('money',finance.balance?currency(budget.balance)+' số dư bạn nhập':finance.updatedAt?'Chưa nhập số dư':'Chưa có bảng tiền',!!finance.updatedAt,finance.updatedAt);
  counts.payments=due.length;
  if(budget.balance!==null)fact('balance','money','Số dư bạn nhập: '+currency(budget.balance)+'. Khoản cần dành đã biết giá: '+currency(budget.reserved)+'.'+(budget.unknown?' Còn '+budget.unknown+' khoản chưa có số tiền.':''));
  if(budget.remaining!==null)fact('remaining','money','Còn '+currency(budget.remaining)+' sau các khoản cần dành đã biết giá.'+(budget.unknown?' Chưa trừ khoản còn thiếu số tiền.':''));
  for(const l of due.slice(0,3))fact('payment:'+l.id,'money','“'+short(l.title)+'” · tới ngày '+date(l.day)+' bạn ghi · '+walletPaymentLabel(finance,l),{label:'Xem khoản này',appId:'money',variant:'cash',recordId:l.id,recordKind:'payment'});
  if(due.length)alert('payment','Rà một khoản tới ngày',short(due[0].title)+' · '+walletPaymentLabel(finance,due[0]),'Xem tiền và khoản chi cần chú ý','wallet','mint',['money']);
  if(budget.remaining!==null&&budget.remaining<0)alert('budget','Xem lại các khoản cần dành','Khoản đã biết giá đang vượt số dư bạn nhập.','Xem tiền và khoản chi cần chú ý','wallet','mint',['money']);
  set('pausebuy',finance.compare?.title?'Có món đang so sánh':'Chưa có món đang so sánh',!!finance.compare?.title,finance.updatedAt);
 }
 const shopping=values.shopping;
 if(shopping&&allowed('shopping','shopping')){
  const pending=rows(shopping.items).filter(i=>!i.bought&&!i.deletedAt),now=pending.filter(i=>i.need==='now');
  counts.shopping=pending.length;counts.shoppingNow=now.length;
  set('shopping',pending.length+' món chưa mua',pending.length>0,shopping.updatedAt);
  if(pending.length)fact('shopping','shopping',(now.length?now.length+' món bạn chọn cần ngay: ':pending.length+' món chưa mua: ')+(now.length?now:pending).slice(0,5).map(i=>short(i.title)).join(', '));
  if(now.length)alert('shopping','Tiện đường, xem món cần mua',now.slice(0,3).map(i=>short(i.title)).join(' · '),'Có món nào cần mua không?','basket','mint',['shopping']);
 }
 const pantry=values.pantry;
 if(pantry&&allowed('meal','pantry')){
  // Món xếp ở Thực đơn tuần (input.kitchen) cũng là bữa đã chọn.
  const meals=mergeMeals(rows(pantry.meals).filter(m=>m.day===clock.day),rows(input.kitchen)).filter(m=>m.day===clock.day),planned=meals.filter(m=>m.status==='planned'),eaten=meals.filter(m=>m.status==='eaten');
  const available=rows(pantry.items).filter(i=>!i.used),expiring=available.filter(i=>i.expiry&&i.expiry<=clock.day);
  counts.plannedMeals=planned.length;counts.eatenMeals=eaten.length;counts.pantry=available.length;
  set('meal',meals.length?planned.length+' bữa dự kiến · '+eaten.length+' bữa đã ghi ăn':available.length?available.length+' món đang có':'Chưa lưu bữa hoặc đồ ăn',!!pantry.updatedAt||meals.length>0,pantry.updatedAt);
  const representatives=['sang','trua','toi'].flatMap(slot=>[eaten.find(m=>m.slot===slot),planned.find(m=>m.slot===slot)].filter(Boolean));
  const selectedMeals=[...representatives,...planned,...eaten].filter((m,index,list)=>list.findIndex(row=>row.id===m.id)===index).slice(0,6);
  for(const m of selectedMeals)fact('meal:'+m.id,'meal',m.status==='eaten'?'Bạn đã ghi ăn “'+short(m.title)+'” hôm nay.':'Bạn đã chọn “'+short(m.title)+'” cho hôm nay.',{label:'Xem bữa đã chọn',appId:'meal',variant:'plan',recordId:m.id,recordKind:'meal'},clock.day,undefined,{title:short(m.title),slot:m.slot||'',status:m.status});
  if(available.length)fact('pantry','meal','Đồ bạn ghi đang có: '+available.slice(0,6).map(i=>short(i.title)).join(', '));
  if(expiring.length)fact('pantry-date','meal',expiring.length+' món đã tới ngày bạn ghi. Cần tự kiểm tra lại hạn và trạng thái.');
  const portions=rows(pantry.kitchen?.portions).filter(p=>p.remaining>0);
  if(portions.length)fact('stored-portions','meal',portions.length+' phần để dành có bản ghi. Cần hỏi rõ giờ nấu, làm lạnh, nơi cất và sự cố trước khi đề xuất; không tự xác nhận an toàn hoặc đã ăn.');
  const kitchen=pantry.kitchen;
  if(kitchen)fact('kitchen-context','meal','Bếp do bạn ghi: '+({unknown:'chưa rõ',induction:'từ',gas:'ga',radiant:'hồng ngoại',none:'không có bếp'}[kitchen.context.stove]||'chưa rõ')+'. Chỗ cất lạnh: '+({unknown:'chưa rõ',yes:'có',no:'không có'}[kitchen.context.cold]||'chưa rõ')+'. Dụng cụ chưa rõ nhãn cần đối chiếu trước; không suy tương thích từ vật liệu.');
  if(planned.length)alert('meal','Bữa bạn đã chọn hôm nay',short(planned[0].title)+' · mở lại trước khi nghĩ món khác.','Ăn gì cho đỡ phải nghĩ?','meal','yellow',['meal']);
 }
 if(pantry&&allowed('health','pantry')){
  const water=rows(pantry.os?.water).filter(w=>w.day===clock.day),ml=water.reduce((n,w)=>n+w.ml,0);
  set('health',water.length?ml+' ml nước tự ghi hôm nay':'Chưa có bản ghi chăm sóc hôm nay',water.length>0,pantry.updatedAt);
  if(water.length)fact('water','health',ml+' ml nước bạn tự ghi hôm nay; không phải toàn bộ lượng đã uống.',undefined,clock.day);
 }
 const packing=values.packing;
 if(packing&&allowed('pack','packing')){
  const active=rows(packing.items).filter(i=>i.active),pending=active.filter(i=>!['PACKED','AVAILABLE_THERE','NOT_TAKING'].includes(i.state));
  counts.packPending=pending.length;
  set('pack',active.length?(active.length-pending.length)+'/'+active.length+' món đã chốt':'Chưa có danh sách đang soạn',active.length>0,packing.updatedAt);
  if(active.length)fact('packing','pack',(packing.title?short(packing.title)+': ':'Danh sách đang soạn: ')+pending.length+' món chưa chốt.'+(pending.length?' '+pending.slice(0,4).map(i=>short(i.title)).join(', '):''));
  if(pending[0]){fact('pack-next','pack','Món chưa chốt: '+short(pending[0].title),{label:'Xem món này',appId:'pack',recordId:pending[0].id,recordKind:'packing'});alert('pack','Trước khi đi, rà đồ đang soạn',pending.length+' món chưa chốt trong danh sách.','Danh sách mang theo còn thiếu gì?','backpack','violet',['pack']);}
 }
 const home=values.home;
 if(home&&allowed('homecare','home')){
  const sessions=Object.values(home.sessions||{}),pending=sessions.filter(s=>!s.done&&s.checks.length);
  set('homecare',pending.length?pending.length+' góc đang dọn':home.updatedAt?'Có lựa chọn và bản lưu của '+HOME_APP_NAME:'Chưa có bản lưu của '+HOME_APP_NAME,!!home.updatedAt,home.updatedAt);
  if(pending.length)fact('home-progress','homecare',pending.length+' góc có bước đã đánh dấu nhưng chưa xác nhận xong.');
 }
 if(values.writing&&allowed('message','writing'))set('message',values.writing.draft?.trim()?'Có bản nháp đang giữ':'Chưa có bản nháp',!!values.writing.draft?.trim(),values.writing.updatedAt);
 const papers=values.papers;
 if(papers&&allowed('documents','papers')){
  const items=rows(papers.items).filter(i=>!i.archived),end=new Date(Date.parse(clock.day+'T12:00:00Z')+7*86400000).toISOString().slice(0,10);
  const due=items.filter(i=>i.expiry&&i.expiry<=end);
  set('documents',items.length+' giấy tờ đang theo dõi',items.length>0,papers.updatedAt);counts.papersDue=due.length;
  if(due.length)fact('papers-date','documents',due.length+' giấy tờ có ngày đã qua hoặc trong 7 ngày tới, theo mốc bạn nhập.');
  for(const item of due.sort((a,b)=>a.expiry.localeCompare(b.expiry)).slice(0,3))fact('paper:'+item.id,'documents','“'+short(item.title)+'” · mốc '+date(item.expiry)+' bạn nhập. Tự đối chiếu yêu cầu thực tế.',{label:'Xem giấy tờ này',appId:'documents',recordKind:'paper',recordId:item.id});
  if(due.length)alert('papers','Xem lại mốc giấy tờ',due.length+' giấy tờ có mốc cần xem trong 7 ngày.','Giấy tờ nào cần xem lại?','file','blue',['documents']);
 }
 if(values.moving&&allowed('moving','moving')){
  set('moving',rows(values.moving.rooms).length+' phòng đã ghi',!!values.moving.updatedAt,values.moving.updatedAt);
  if(values.moving.updatedAt)fact('moving','moving',rows(values.moving.rooms).length+' phòng để so sánh; '+rows(values.moving.handover).filter(i=>!i.done).length+' mục bàn giao chưa đánh dấu.');
 }
 if(remembered&&prefs.wellbeing&&ready&&!conflicts.diary){
  const activities=activityRows(values,prefs.plans?tasks:[],prefs.plans?checklists:null,at,conflicts).filter(r=>r.day===clock.day&&source(r.app)?.state!=='disabled'&&source(r.app)?.state!=='conflict');
  counts.activities=activities.length;
  const confirmed=facts.some(f=>f.sourceId==='journal'&&f.id.startsWith('answer:'));
  set('journal',activities.length?activities.length+' hoạt động đã ghi nhận hôm nay':confirmed?'Có lựa chọn bạn đã xác nhận hôm nay':'Chưa có hoạt động được ghi nhận hôm nay',activities.length>0||confirmed,diary?.updatedAt);
  for(const row of activities.slice(-5))fact('activity:'+row.id,'journal',row.title,undefined,row.day);
 }
 if(allowed('profile')){
  if(input.profile?.supportStyle){set('profile','Cách hỗ trợ hiện tại: '+short(input.profile.supportStyle),true);fact('support-style','profile','Cách hỗ trợ đang dùng: “'+short(input.profile.supportStyle)+'”.');}
  if(rows(input.savedIds).length){set('profile',rows(input.savedIds).length+' mục trong Đã lưu',true);fact('saved','profile',rows(input.savedIds).length+' mục trong phần Đã lưu của bạn.');}
 }
 if(ready&&prefs.community&&source('explore')?.state!=='disabled'){
  const community=input.community;
  if(community&&input.communityFresh===true){
   set('explore',community.friends?community.friends.active+' bạn đang hoạt động':'Bài cộng đồng được phép xem',true,community.checkedAt);
   if(community.friends)fact('friends','explore',community.friends.active+' bạn đang hoạt động · '+community.friends.new_posts+' bài mới hôm nay.');
   if(rows(community.groups).length)fact('groups','explore',rows(community.groups).reduce((n,g)=>n+g.active,0)+' lượt thành viên hoạt động trong các nhóm · '+rows(community.groups).reduce((n,g)=>n+g.new_posts,0)+' bài mới hôm nay. Một người có thể ở nhiều nhóm.');
  }else Object.assign(source('explore'),{state:'unavailable',summary:!COMMUNITY_OPEN?'Góc cộng đồng, bạn bè và nhóm '+lockedText:input.communityLoading?'Đang cập nhật cộng đồng':'Chưa có số liệu cộng đồng mới'});
 }
 if(ready){
  for(const id of ['utilities','library','settings','notifications'])set(id,'Mở trực tiếp trong ứng dụng',true);
  set('music',input.runtime?.musicPlaying?'Đang phát nhạc':input.runtime?.musicTracks?input.runtime.musicTracks+' bài trong thư viện':'Chưa thêm nhạc',!!input.runtime?.musicTracks);
  if(allowed('focus')){const r=input.runtime||{};const states={ready:'Sẵn sàng',running:'Đang chạy',paused:'Tạm dừng',expired:'Đã hết phiên',ended:'Đã kết thúc',review:'Cần xem lại giờ'};set('focus',r.focusState?(states[r.focusState]||'Cần xem lại')+(r.focusObjective?' · '+String(r.focusObjective).slice(0,160):'')+(r.focusRunning?' · còn '+Math.ceil(r.focusSeconds/60)+' phút':'')+(r.focusSound?' · âm đã chọn: '+r.focusSound:'')+' · Chưa xác nhận việc đã xong':r.focusRunning?'Đang chạy · còn '+Math.ceil(r.focusSeconds/60)+' phút':'Chưa bật hẹn giờ',!!r.focusRunning);}
  if(allowed('laundry'))set('laundry',input.runtime?.laundryRunning?'Đang hẹn giờ · còn '+Math.ceil(input.runtime.laundrySeconds/60)+' phút':'Chưa bật hẹn giờ',!!input.runtime?.laundryRunning);
  if(allowed('roommate'))set('roommate',rows(input.roommateAgreements).length+' quy ước đang dùng',rows(input.roommateAgreements).length>0);
  if(allowed('incident'))set('incident',Object.keys(input.incidentTickets||{}).length+' phiếu sự cố đang giữ',Object.keys(input.incidentTickets||{}).length>0);
 }
 /* Đợt 3 (N6): số liệu tuần này và các mốc sắp tới. Chỉ là số đếm, tổng tiền và tên ngắn từ nguồn bạn cho phép;
  * không đọc nội dung nhật ký, số giấy tờ hay ghi chú riêng. */
 const weekStart=assistantWeekStart(clock.day),week={start:weekStart,end:shiftDay(weekStart,6)},upcoming={payments:[],papers:[],food:[]};
 const inWeek=day=>typeof day==='string'&&day>=week.start&&day<=week.end;
 if(allowed('tasks')){
  const pendingTasks=tasks.filter(t=>t.promoted&&!t.done);
  week.tasksDone=keptTasks.filter(t=>t.promoted&&t.done&&Number.isSafeInteger(t.completedAt)&&inWeek(vietnamNow(new Date(t.completedAt)).day)).length;
  week.tasksOpen=pendingTasks.length;week.tasksLate=pendingTasks.filter(t=>t.dueOn&&t.dueOn<clock.day).length;
 }
 if(finance&&allowed('money','finance')){
  // Khoản ghi ở Sổ chi tiêu (input.ledger) và ở phần khác của Ví, cùng một tổng với “Đã chi” trong Ví.
  const spent=spendingBetween({...finance,lines:rows(finance.lines)},rows(input.ledger),week.start,week.end);
  week.spentCount=spent.count;week.spentVnd=spent.total;week.spentUnknown=spent.unknown;
  const horizon=shiftDay(clock.day,14);
  const open=rows(finance.lines).filter(l=>(l.kind==='expense'||l.kind==='reserve'&&!!l.budget&&l.budget.cycleId===finance.budget?.activeId)&&!l.paid&&l.day&&l.day<=horizon).sort((a,b)=>a.day.localeCompare(b.day));
  upcoming.payments=open.slice(0,5).map(l=>({title:short(l.title)||'Khoản chưa đặt tên',day:l.day,late:l.day<clock.day,amount:amountOf(l.amount),label:walletPaymentLabel(finance,l)}));
  week.unpaid=open.length;
 }
 if(papers&&allowed('documents','papers')){
  const end=shiftDay(clock.day,30);
  upcoming.papers=rows(papers.items).filter(i=>!i.archived&&i.expiry&&i.expiry<=end).sort((a,b)=>a.expiry.localeCompare(b.expiry)).slice(0,5).map(i=>({title:short(i.title),day:i.expiry,late:i.expiry<clock.day}));
 }
 if(pantry&&allowed('meal','pantry')){
  const end=shiftDay(clock.day,3);
  upcoming.food=rows(pantry.items).filter(i=>!i.used&&i.expiry&&i.expiry<=end).sort((a,b)=>a.expiry.localeCompare(b.expiry)).slice(0,5).map(i=>({title:short(i.title),day:i.expiry,late:i.expiry<clock.day}));
  week.mealsEaten=rows(pantry.meals).filter(m=>m.status==='eaten'&&inWeek(m.day)).length;
 }
 if(remembered&&prefs.wellbeing&&ready&&!conflicts.diary){
  week.activities=activityRows(values,prefs.plans?tasks:[],prefs.plans?checklists:null,at,conflicts).filter(r=>inWeek(r.day)&&r.day<=clock.day&&source(r.app)?.state!=='disabled'&&source(r.app)?.state!=='conflict').length;
 }
 const daily=buildAssistantDay(at,values,sources,remembered);
 if(daily.personal)for(const id of daily.sourceIds)fact('day-context:'+id,id,daily.label+' · '+daily.basis+'.');
 if(daily.countdown){const c=daily.countdown;fact('next-clock-milestone',c.sourceIds[0],c.title+' · '+c.time+' · còn khoảng '+c.minutes+' phút tại thời điểm trả lời.',c.action);}
 const lookup=findAssistantRecords(input,sources,clock.day),lookupFacts=[];
 for(const match of lookup?.matches||[]){
  if(source(match.sourceId)?.state==='empty')set(match.sourceId,'Có mục khớp với tên bạn vừa tìm',true);
  const existing=facts.findIndex(f=>f.action?.appId===match.action.appId&&f.action?.recordKind===match.action.recordKind&&f.action?.recordId===match.action.recordId);
  if(existing>=0)facts.splice(existing,1);
  lookupFacts.push({id:'lookup:'+match.sourceId+':'+match.action.recordId,sourceId:match.sourceId,text:short('“'+match.title+'” · '+match.note),action:match.action,...(match.task?{task:match.task}:{}),...(match.meal?{meal:match.meal}:{}),...(match.meal?{day:mergeMeals(rows(values.pantry?.meals),rows(input.kitchen)).find(m=>m.id===match.action.recordId)?.day}:{})});
 }
 return {version:1,at,day:clock.day,time:clock.time,ready,preferences:prefs,remembered,sources,facts:[...lookupFacts,...facts].slice(0,48),counts,alerts:alerts.slice(0,10),daily,...(ready?{week,upcoming}:{}),...(lookup?{lookup}:{})};
}

/** @param {import('./assistant-types').AssistantContext} context
 * @returns {import('./assistant-types').AssistantSuggestion[]} */
export function assistantSuggestions(context,mode='help'){
 if(mode==='review')return [{id:'review',title:'Ngày này đã diễn ra thế nào?',note:context.counts.activities?context.counts.activities+' hoạt động thực sự được ghi nhận.':'Xem lại điều đã xác nhận, hoặc mở Nhật ký để bổ sung.',prompt:'Hôm nay tôi đã làm gì?',icon:'history',tone:'blue',sourceIds:['journal']},{id:'money-review',title:'Rà tiền trước khi chốt',note:'Phân biệt số tiền đã ghi với khoản còn chưa rõ.',prompt:'Xem tiền và khoản chi cần chú ý',icon:'wallet',tone:'mint',sourceIds:['money']}];
 if(mode==='prepare')return [{id:'before-leaving',title:'Ra cửa, rà một lượt',note:'Gom mốc hẹn, đồ đang soạn và giấy tờ đã ghi.',prompt:'Trước khi ra ngoài cần nhớ gì?',icon:'backpack',tone:'violet',sourceIds:['calendar','pack','documents']},{id:'papers',title:'Đi làm thủ tục, đỡ quay về',note:'Mở hồ sơ bạn giữ để rà giấy tờ cần mang.',prompt:'Giấy tờ nào cần xem lại?',icon:'file',tone:'blue',sourceIds:['documents']}];
 if(mode==='write')return [{id:'late',title:'Báo trễ, nói sao cho gọn?',note:'Tạo bản nháp có thể sửa và tự gửi.',prompt:'Soạn tin báo trễ 15 phút',icon:'message',tone:'pink',sourceIds:['message']},{id:'landlord',title:'Nhắn chủ trọ một chuyện',note:'Nói rõ vấn đề và thời điểm cần trao đổi.',prompt:'Soạn tin cho chủ trọ',icon:'house',tone:'yellow',sourceIds:['message']}];
 if(mode==='split')return [{id:'next-task',title:'Chọn một việc trước',note:context.counts.pending?context.counts.pending+' việc đang giữ; xem một bước vừa sức.':'Mở bàn việc để xem các nguồn, hoặc giữ một dự định với bước đầu rõ ràng.',prompt:'Chọn một bước cho việc đang giữ',icon:'list',tone:'violet',sourceIds:['tasks']},{id:'home',title:'Phòng bừa, làm ít thôi',note:'Chọn một góc, một bước và một điểm dừng.',prompt:'Dọn phòng một bước nhẹ',icon:'house',tone:'mint',sourceIds:['homecare']}];
 if(mode==='check')return [{id:'check',title:'Rà một lượt trước khi đi',note:'Giữ đúng vai trò kiểm tra của Checklist.',prompt:'Tôi cần kiểm tra những gì?',icon:'check',tone:'blue',sourceIds:['checklist']},{id:'find-record',title:'Tìm lại điều đã lưu',note:'Theo tên việc, bữa ăn, lịch hẹn hoặc giấy tờ.',prompt:'Tìm mục đã lưu',icon:'search',tone:'yellow',sourceIds:[]},{id:'buy',title:'Mua hay để sau?',note:'Xem giá và mức chi mình đã chọn.',prompt:'Mua món này hay để sau?',icon:'receipt',tone:'pink',sourceIds:['pausebuy','money']}];
 if(mode==='incident')return [{id:'incident',title:'Có chuyện cần xử lý ngay',note:'Chọn tình huống để mở đúng bước hỗ trợ.',prompt:'Tôi cần xử lý một sự cố',icon:'shield',tone:'coral',sourceIds:['incident']},{id:'scam',title:'Tin nhắn có dấu hiệu lạ',note:'Mở quy trình kiểm tra trong Sự Cố.',prompt:'Tôi nghi bị lừa đảo',icon:'shield',tone:'yellow',sourceIds:['incident']}];
 const dayNow={id:'day-now',title:context.daily?.quiet?'Một khoảng yên lúc này':'Lúc này, chọn gì cho tiện?',note:context.daily?.label||'Vài lựa chọn theo giờ hiện tại.',prompt:'Lúc này nên chọn gì?',icon:'sun',tone:'yellow',sourceIds:context.daily?.sourceIds||[]};
 if(context.daily?.quiet)return [dayNow,{id:'rest',title:'Muốn nhẹ đầu một chút',note:'Chọn một khoảng mình thấy dễ chịu.',prompt:'Tôi muốn nhẹ đầu một chút',icon:'smile',tone:'violet',sourceIds:['mood']},{id:'quiet-music',title:'Một bài nhạc mình thích',note:'Chọn bài, tự bật và dừng khi muốn.',prompt:'Nghe nhạc đã thêm vào app',icon:'music',tone:'blue',sourceIds:['music']},{id:'quiet-support',title:'Nhắn người mình tin',note:'Sửa lời hỏi thăm hoặc lời muốn nhờ.',prompt:'Soạn lời nhờ người thân hỗ trợ',icon:'message',tone:'pink',sourceIds:['message']}];
 const hour=Number(context.time.slice(0,2)),nightshift=context.daily?.phase==='nightshift',mealTitle=nightshift?'Một bữa tiện giữa ca':hour<11?'Mua món sáng nào?':hour<15?'Chọn nhanh bữa trưa':'Tối nay ăn gì?';
 const defaults=[{id:'meal-choice',title:mealTitle,note:hour<11&&!nightshift?'Chọn theo món muốn ăn và quãng đường của bạn.':'Đổi món, dùng đồ đang có hoặc chọn bữa đã lưu.',prompt:nightshift?'Ăn gì giữa ca cho tiện?':hour<11?'Chọn giúp tôi món ăn sáng để mua':hour<15?'Chọn giúp tôi món ăn trưa':'Ăn gì cho đỡ phải nghĩ?',icon:'meal',tone:'yellow',sourceIds:['meal']},{id:'rest',title:'Muốn nhẹ đầu một chút',note:'Một khoảng thư giãn, nhạc hoặc người để trò chuyện.',prompt:'Tôi muốn nhẹ đầu một chút',icon:'smile',tone:'violet',sourceIds:['mood']},{id:'bill',title:'Chia tiền ăn cho gọn',note:'Nhập số tiền và số người, xem từng phần.',prompt:'Chia tiền ăn',icon:'wallet',tone:'mint',sourceIds:['money']},{id:'writing',title:'Tin nhắn khó nói',note:'Chọn điều cần nói, sửa theo giọng của mình.',prompt:'Tôi chưa biết nhắn thế nào',icon:'message',tone:'pink',sourceIds:['message']}];
 return mode==='choose'?defaults:[dayNow,...context.alerts,...defaults].filter((item,index,list)=>list.findIndex(i=>i.id===item.id)===index).slice(0,4);
}
