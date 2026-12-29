import type {LifeValues} from './life-tools';
import type {PersonalTask} from './task-board';
import type {LifeItem} from './life-spaces.ts';
import {todayDay} from './today-view.mjs';
import {spendingBook} from './money-book.ts';
import {mergeMeals} from './meal-merge.ts';
import {datedTasks} from './calendar-widget.mjs';
import {mealOS,waterTotal} from './meal-os.mjs';
import {daysBetween,dueSoon} from './commitments.ts';
import {garageDue} from './vehicle-book.ts';
import {homeDue} from './home-book.ts';
import {papersDue as paperBookDue} from './papers-book.ts';
import {healthToday} from './health-records.ts';
import {peopleToday} from './people.ts';
import {careViews} from './pet-care-book.ts';
import {bookViews,challengeViews,dueCards} from './growth.ts';
import {habitViews} from './habits.ts';
import {choreViews} from './chores.ts';
import {moodDays} from './mood-journal.ts';
import {FEELING_LABELS} from './wellbeing-more.ts';
import {reflectTodayRows} from './reflect-today.ts';
import {KIT_ITEMS} from '../content/home-book.ts';

export type QuickStat={value:string;label:string;detail:string;active?:boolean;view?:string;progress?:{done:number;total:number}};
/** One thing to look at before the rest. `days` counts from today: negative is late, 0 is today. */
export type QuickAlert={id:string;app:string;title:string;detail:string;view?:string;days:number;when:string};
/** Records kept by the newer apps (the same stores the Hôm nay cards read). */
export type QuickBooks={money:readonly LifeItem[];garage:readonly LifeItem[];home:readonly LifeItem[];papers:readonly LifeItem[];health:readonly LifeItem[];people:readonly LifeItem[];petcare:readonly LifeItem[];learning:readonly LifeItem[];goals:readonly LifeItem[];reflect:readonly LifeItem[];habits:readonly LifeItem[];chores:readonly LifeItem[];mood:readonly LifeItem[];kitchen?:readonly LifeItem[]};
export type QuickScheduleRow={at:number;title:string;occurrence:string;due:boolean};
export type QuickFollow={ref:string;title:string;late:number;waiting:boolean};
export type QuickExtras={
 books?:QuickBooks|null;
 /** Google Play edition: medicines and visits (the "Y tế" group) stay hidden. */
 play?:boolean;
 schedule?:readonly QuickScheduleRow[];
 score?:{total:number|null;weakest:string|null}|null;
 /** Saved Gỡ rối nhanh fixes exist; follows is null while their guide data is still loading. */
 hasFixes?:boolean;follows?:readonly QuickFollow[]|null;
 /** Lượt Checklist đang dở (todayOverview().running), lượt vừa chạm đứng trước. */
 checks?:readonly {run:{title:string};progress:{reviewed:number;total:number}}[];
};

const daysAfter=(day:string,offset:number)=>new Date(Date.parse(day+'T12:00:00Z')+offset*86400000).toISOString().slice(0,10);
const currency=(amount:number)=>new Intl.NumberFormat('vi-VN',{style:'currency',currency:'VND',maximumFractionDigits:0}).format(amount);
const clock=(at:number)=>new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit'}).format(at);
const shortDay=(day:string)=>`${Number(day.slice(8,10))}/${Number(day.slice(5,7))}`;
export const whenText=(days:number)=>days<0?`Quá hạn ${-days} ngày`:days===0?'Hôm nay':days===1?'Ngày mai':`Còn ${days} ngày`;
const KIT_INFO=Object.fromEntries(Object.entries(KIT_ITEMS).map(([key,item])=>[key,{name:item.name,recommended:item.recommended}]));
// Same-day items sort by how much they matter right away.
const ORDER=['payments','money','health','people','pets','pantry','shopping','garage','papers','documents','home','chores','growth','reflect','fixes'];
const rank=(id:string)=>{const i=ORDER.indexOf(id.split(':')[0]);return i<0?ORDER.length:i;};

export function quickSummary(values:LifeValues,items:PersonalTask[],now:number,extras:QuickExtras={}){
 const today=todayDay(now),weekEnd=daysAfter(today,7),v=values,books=extras.books??null,play=!!extras.play;
 // null: the newer stores are still opening; undefined: the caller only has the older records.
 const loading=extras.books===null;
 const pending=items.filter(t=>t.promoted&&!t.done&&!t.deletedAt&&!t.archivedAt);
 const notes=items.filter(t=>!t.promoted&&!t.deletedAt&&!t.archivedAt);
 const purchases=v.shopping.items.filter(i=>!i.bought&&!i.deletedAt),needed=purchases.filter(i=>i.need==='now');
 const spending=spendingBook(v.finance,books?.money??[],today),unpaid=v.finance.lines.filter(l=>l.kind==='expense'&&!l.paid);
 const payments=unpaid.filter(l=>l.day&&l.day<=today),paymentsSoon=unpaid.filter(l=>l.day&&l.day>today&&l.day<=daysAfter(today,3));
 // Món xếp ở Thực đơn tuần cũng là bữa đã lên lịch.
 const meals=mergeMeals(v.pantry.meals.filter(m=>m.day===today),books?.kitchen).filter(m=>m.day===today),planned=meals.filter(m=>m.status==='planned');
 const pantryLeft=v.pantry.items.filter(i=>!i.used&&i.expiry);
 const expiring=pantryLeft.filter(i=>i.expiry!<=today),expiringSoon=pantryLeft.filter(i=>i.expiry!<=daysAfter(today,2));
 const water=mealOS(v.pantry),waterRows=water.water.filter((r:{day:string})=>r.day===today);
 const paperItems=v.papers.items.filter(i=>!i.archived);
 const papersDue=paperItems.filter(i=>i.expiry&&i.expiry<=weekEnd);
 const dossiers=Object.values(v.papers.dossiers).filter(d=>d.saved),followUps=dossiers.filter(d=>d.tracking?.followUp&&d.tracking.followUp<=weekEnd&&d.tracking.stage!=='received');
 const packing=v.packing.items.filter(i=>i.active),packed=packing.filter(i=>['PACKED','AVAILABLE_THERE','NOT_TAKING'].includes(i.state));
 const sessions=Object.values(v.home.sessions),houseInProgress=sessions.filter(s=>!s.done&&s.checks.length>0);
 const essentials=Object.values(v.home.os?.essentials||{}).filter(s=>s==='need');
 const journalToday=v.diary.entries.filter(e=>e.day===today);
 const movingStarted=v.moving.rooms.length>0||v.moving.costs.length>0||v.moving.updatedAt>0;
 const handover=movingStarted?v.moving.handover.filter(i=>!i.done).length:0;
 const draft=!!v.writing.draft.trim();

 // The newer stores: everything below reads exactly what the app itself (and its Hôm nay card) reads.
 const moneyDue=books?dueSoon(books.money,today,3):[];
 const garage=books?garageDue(books.garage,today):[],vehicles=books?books.garage.filter(i=>i.kind==='vehicle').length:0;
 const homeRows=books?homeDue(books.home,today,KIT_INFO):[];
 const paperRows=books?paperBookDue(books.papers,today):[];
 const choresDue=books?choreViews(books.chores,today).filter(c=>c.due):[];
 const health=books&&!play?healthToday(books.health,today):null,visit=health?.visits[0]??null;
 const people=books?peopleToday(books.people,today):{dates:[],people:[]},persons=books?books.people.filter(i=>i.kind==='person').length:0;
 const pets=v.pets?.pets??[];
 const care=books?pets.flatMap(pet=>careViews(books.petcare,pet.id,today).open.filter(row=>row.due).map(row=>({pet,row,days:row.due!.daysLeft}))).sort((a,b)=>a.days-b.days):[];
 const careSoon=care.filter(c=>c.days<=7);
 const cardsDue=books?dueCards(books.learning,null,today).length:0;
 const challenges=books?challengeViews(books.goals,today).filter(c=>c.challenge.status==='active'&&c.started&&!c.over):[];
 const challengesLeft=challenges.filter(c=>!c.checkedToday).length;
 const reading=books?bookViews(books.learning).find(b=>b.book.status==='reading')??null:null;
 const habits=books?habitViews(books.habits,today):[],habitsDone=habits.filter(h=>h.doneToday).length;
 const moodToday=books?moodDays(books.mood,today,1).today:null;
 const reflect=books?reflectTodayRows({reflect:books.reflect,money:books.money,habits:books.habits,goals:books.goals},today):[];
 const wardrobe=Object.values(v.clothing?.wardrobe||{}),inLaundry=wardrobe.filter(s=>s==='laundry').length;
 // Lịch cũng hiện việc đã đặt ngày, nên không báo “chưa có mốc” khi còn việc phía trước.
 const dated=datedTasks(items).filter(t=>t.dueOn!>=today);
 const schedule=extras.schedule??[],nextMark=schedule.find(r=>!r.due),dueMarks=schedule.filter(r=>r.due);
 const score=extras.score??null,follows=extras.follows??null;
 const owed=moneyDue.length+payments.length+paymentsSoon.length,paperMarks=papersDue.length+followUps.length+paperRows.length;
 const peopleCount=people.dates.length+people.people.length;
 // While a newer store is still opening, its tiles say so instead of guessing an empty state.
 const wait:QuickStat={value:'—',label:'đang mở dữ liệu',detail:'Chờ một chút'};

 const stats:Record<string,QuickStat>={
  tasks:{value:String(pending.length),label:'việc chưa xong',detail:pending.length?pending.filter(t=>t.dueOn===today).length+' việc dự kiến hôm nay':'Chưa thêm việc',active:pending.length>0},
  today:{value:String(pending.filter(t=>!t.dueOn||t.dueOn<=today).length),label:'việc trước mắt',detail:'Nhịp ngày và lựa chọn vừa sức'},
  checklist:{value:String(extras.checks?.length??0),label:'lượt đang dở',detail:extras.checks?.[0]?`${extras.checks[0].run.title} · ${extras.checks[0].progress.reviewed}/${extras.checks[0].progress.total} mục đã xem`:'Chưa có danh sách nào đang tích dở',active:!!extras.checks?.length},
  calendar:nextMark?{value:clock(nextMark.at),label:'mốc tiếp theo',detail:nextMark.title+' · '+(nextMark.occurrence===today?'Hôm nay':shortDay(nextMark.occurrence)),active:dueMarks.length>0}
   :dueMarks.length?{value:String(dueMarks.length),label:'lời nhắc đến hạn',detail:dueMarks[0].title,active:true}
   :dated.length?{value:String(dated.length),label:'việc có ngày sắp tới',detail:dated[0].text+' · '+(dated[0].dueOn===today?'Hôm nay':shortDay(dated[0].dueOn!))}
   :{value:'—',label:'chưa có mốc sắp tới',detail:'Thêm lời nhắc khi cần nhớ một ngày, một giờ'},
  journal:{value:String(v.diary.entries.length),label:'dòng nhật ký',detail:journalToday.length?journalToday.length+' dòng đã ghi hôm nay':'Chưa ghi hôm nay'},
  mood:loading?wait:moodToday?{value:FEELING_LABELS[moodToday.feeling],label:'cảm xúc hôm nay',detail:moodToday.energy!==null?`Năng lượng ${moodToday.energy}/5`:'Đã điểm danh trong Tâm trạng'}
   :journalToday.some(e=>e.mood)?{value:'Đã ghi',label:'cảm nhận hôm nay',detail:'Đã ghi trong Nhật ký'}
   :{value:'—',label:'chưa điểm danh hôm nay',detail:'Ghi lại cảm xúc khi bạn muốn'},
  notes:{value:String(notes.length),label:'ghi chú đang giữ',detail:'Ghi nhanh, ý tưởng và điều cần nhớ'},
  shopping:{value:String(purchases.length),label:'món chưa mua',detail:needed.length?needed.length+' món bạn chọn cần ngay':'Danh sách mua của bạn',active:needed.length>0},
  money:{value:String(owed),label:'khoản tới hạn trong 3 ngày',detail:spending.count?(spending.unknown?'Chi tháng này: '+spending.unknown+' khoản chưa có số tiền':'Chi tháng này: '+currency(spending.total)):'Chưa ghi chi tiêu tháng này',active:owed>0,view:moneyDue.length?'wallet:'+moneyDue[0].tool:'cash'},
  meal:{value:String(planned.length),label:'bữa đã lên lịch hôm nay',detail:expiringSoon.length?expiringSoon.length+' món tới ngày dùng trong 2 ngày':meals.length?meals.filter(m=>m.status==='eaten').length+' bữa bạn ghi đã ăn':'Chưa lên lịch bữa hôm nay',active:planned.length>0||expiring.length>0,view:expiringSoon.length?'pantry':'plan'},
  health:loading?wait:health&&health.total?{value:`${health.total-health.left}/${health.total}`,label:'liều thuốc đã uống hôm nay',detail:visit?`${visit.title} · ${whenText(visit.due.daysLeft)}`:waterRows.length?'Nước: '+waterTotal(water,today).toLocaleString('vi-VN')+' ml':'Chưa ghi nước hôm nay',active:health.left>0,view:'health:records',progress:{done:health.total-health.left,total:health.total}}
   :{value:waterRows.length?waterTotal(water,today).toLocaleString('vi-VN'):'—',label:'ml nước bạn ghi hôm nay',detail:visit?`${visit.title} · ${whenText(visit.due.daysLeft)}`:waterRows.length?waterRows.length+' lần ghi nước':'Chưa có lần ghi nước hôm nay',active:!!visit&&visit.due.daysLeft<=1,view:visit?'health:records':undefined},
  homecare:loading?wait:{value:String(choresDue.length),label:'việc nhà đến hạn',detail:[choresDue.slice(0,2).map(c=>c.chore.title).join(', '),homeRows[0]?.title??''].filter(Boolean).join(' · ')||(houseInProgress.length?houseInProgress.length+' vùng dọn đang dở':essentials.length?essentials.length+' đồ thiết yếu bạn chọn cần thêm':'Chưa có việc nhà đến hạn'),active:choresDue.length>0||homeRows.length>0,view:choresDue.length?'house-chores':homeRows.length?'house:homebook':undefined},
  pack:{value:packing.length?packed.length+'/'+packing.length:'—',label:'mục đã chốt để soạn đồ',detail:packing.length?(v.packing.title||'Danh sách đang chuẩn bị'):'Chưa tạo danh sách',active:packing.length>packed.length,progress:packing.length?{done:packed.length,total:packing.length}:undefined},
  documents:{value:String(paperItems.length),label:'giấy tờ đang theo dõi',detail:paperMarks?paperMarks+' mốc giấy tờ sắp tới':'Ngày, nơi cất và hồ sơ của bạn',active:paperMarks>0,view:!papersDue.length&&!followUps.length&&paperRows.length?'papers:warranty':undefined},
  moving:{value:String(v.moving.rooms.length),label:'phòng đã ghi để so sánh',detail:movingStarted?handover+' mục bàn giao chưa đánh dấu':'Chưa bắt đầu kế hoạch chuyển phòng',active:movingStarted&&handover>0},
  message:{value:draft?'1':'0',label:'bản nháp đang giữ',detail:draft?'Chưa gửi · mở để xem và chỉnh':'Chưa có bản nháp',active:draft},
  mentalMath:{value:'Công cụ',label:'mở khi cần',detail:'Một lượt tính nhẩm ngắn, không lưu điểm'},
  clothing:wardrobe.length?{value:String(wardrobe.length),label:'món trong tủ đồ',detail:inLaundry?inLaundry+' món đang giặt':'Món nào cũng sẵn sàng để mặc'}
   :{value:'—',label:'chưa thêm món nào',detail:'Thêm đồ bạn có để phối nhanh hơn'},
  pets:loading?wait:pets.length?{value:String(careSoon.length),label:'lịch chăm trong 7 ngày',detail:care[0]?`${care[0].row.care.name} · ${care[0].pet.name} · ${whenText(care[0].days)}`:'Chưa có lịch chăm sắp tới',active:careSoon.length>0}
   :{value:'—',label:'chưa thêm bé nào',detail:'Thêm hồ sơ bé để có lịch chăm'},
  reflect:loading?wait:{value:String(reflect.length),label:'mục để nhìn lại hôm nay',detail:reflect[0]?.title||'Chưa có thư hay ký ức đến hẹn',active:reflect.length>0,view:reflect[0]?.view?'reflect:'+reflect[0].view:undefined},
  growth:loading?wait:{value:String(cardsDue),label:'thẻ cần ôn',detail:challenges.length?(challengesLeft?challengesLeft+' thử thách chưa điểm danh hôm nay':'Đã điểm danh thử thách hôm nay'):reading?'Đang đọc '+reading.book.title:'Chưa có thử thách đang chạy',active:cardsDue>0},
  habits:loading?wait:habits.length?{value:`${habitsDone}/${habits.length}`,label:'thói quen đã đánh dấu hôm nay',detail:habitsDone===habits.length?'Đã đánh dấu hết hôm nay':`${habits.length-habitsDone} thói quen chưa đánh dấu`,progress:{done:habitsDone,total:habits.length}}
   :{value:'—',label:'chưa có thói quen',detail:'Bắt đầu một thói quen nhỏ'},
  progress:extras.score===null?wait:score&&score.total!==null?{value:String(score.total),label:'điểm tuần này',detail:score.weakest?'Mảng nên chăm: '+score.weakest:'Tính từ những gì bạn ghi trong tuần'}
   :{value:'—',label:'chưa đủ dữ liệu tuần này',detail:'Ghi một thói quen, khoản chi hoặc giờ ngủ để có điểm'},
  transport:loading?wait:vehicles||garage.length?{value:String(garage.length),label:'mốc xe trong 14 ngày',detail:garage[0]?`${garage[0].title} · ${whenText(garage[0].due.daysLeft)}`:vehicles+' xe trong Sổ xe',active:garage.length>0,view:'transport:garage'}
   :{value:'—',label:'chưa có xe trong Sổ xe',detail:'Thêm xe để nhớ đăng kiểm, bảo hiểm'},
  fixes:loading?wait:!extras.hasFixes?{value:'—',label:'chưa lưu bài nào',detail:'Mở khi gặp một trục trặc nhỏ'}
   :follows===null?{value:'—',label:'đang mở sổ Gỡ rối',detail:'Việc hẹn làm tiếp sẽ hiện ở đây'}
   :{value:String(follows.length),label:'việc hẹn làm tiếp hôm nay',detail:follows[0]?.title||'Không có việc hẹn hôm nay',active:follows.length>0,view:follows[0]?'life:fix:'+follows[0].ref:undefined},
  people:loading?wait:persons||peopleCount?{value:String(peopleCount),label:'mốc và người nên hỏi thăm',detail:people.dates[0]?`${people.dates[0].date.title} · ${people.dates[0].label}`:people.people[0]?'Hỏi thăm '+people.people[0].person.name:persons+' người đang giữ liên lạc',active:peopleCount>0}
   :{value:'—',label:'chưa thêm người thân',detail:'Thêm người để nhớ ngày quan trọng'},
 };

 const alerts:QuickAlert[]=[];
 const push=(alert:Omit<QuickAlert,'when'>)=>alerts.push({...alert,when:whenText(alert.days)});
 if(payments.length)push({id:'payments',app:'money',view:'cash',title:payments.length+' khoản chi tới ngày đã chọn',detail:'Chưa ghi đã trả trong Ví',days:Math.min(...payments.map(l=>daysBetween(today,l.day!)))});
 if(paymentsSoon.length)push({id:'payments:soon',app:'money',view:'cash',title:paymentsSoon.length+' khoản chi sắp tới ngày đã chọn',detail:'Trong Ví',days:Math.min(...paymentsSoon.map(l=>daysBetween(today,l.day!)))});
 for(const d of moneyDue)push({id:'money:'+d.key+d.kind,app:'money',view:'wallet:'+d.tool,title:d.title,detail:currency(d.amount),days:d.due.daysLeft});
 if(papersDue.length+followUps.length)push({id:'papers',app:'documents',title:papersDue.length+followUps.length+' mốc giấy tờ cần xem',detail:'Theo ngày bạn ghi trong Giấy tờ',days:Math.min(...papersDue.map(i=>daysBetween(today,i.expiry!)),...followUps.map(d=>daysBetween(today,d.tracking!.followUp!)))});
 for(const p of paperRows)push({id:'documents:'+p.key,app:'documents',view:'papers:warranty',title:p.title,detail:p.detail,days:p.due.daysLeft});
 if(expiring.length)push({id:'pantry',app:'meal',view:'pantry',title:expiring.length+' món tới ngày đã ghi',detail:'Mở tủ đồ ăn để kiểm tra lại',days:Math.min(...expiring.map(i=>daysBetween(today,i.expiry!)))});
 if(needed.length)push({id:'shopping',app:'shopping',title:needed.length+' món bạn chọn cần ngay',detail:'Đang nằm trong danh sách chưa mua',days:0});
 if(health&&health.left)push({id:'health:doses',app:'health',view:'health:records',title:`Còn ${health.left}/${health.total} liều thuốc hôm nay`,detail:'Sổ sức khoẻ',days:0});
 for(const row of health?.visits??[])push({id:'health:'+row.id+row.kind,app:'health',view:'health:records',title:row.title,detail:row.detail,days:row.due.daysLeft});
 for(const d of people.dates)push({id:'people:'+d.id,app:'people',title:d.date.title,detail:d.label.replace(/^(Hôm nay|Ngày mai|Còn \d+ ngày)( · )?/,'')||'Giữ liên lạc',days:d.daysLeft});
 if(people.people.length)push({id:'people:checkin',app:'people',title:'Hỏi thăm '+people.people.map(p=>p.person.name).join(', '),detail:'Lâu rồi chưa liên lạc',days:0});
 for(const c of careSoon)push({id:'pets:'+c.row.id,app:'pets',title:`${c.row.care.name} · ${c.pet.name}`,detail:'Lịch chăm thú cưng',days:c.days});
 for(const g of garage)push({id:'garage:'+g.key,app:'transport',view:'transport:garage',title:g.title,detail:g.detail,days:g.due.daysLeft});
 for(const h of homeRows)push({id:'home:'+h.key,app:'homecare',view:'house:homebook',title:h.title,detail:h.detail,days:h.due.daysLeft});
 if(choresDue.length)push({id:'chores',app:'homecare',view:'house-chores',title:choresDue.length+' việc nhà đến hạn',detail:choresDue.slice(0,2).map(c=>c.chore.title).join(', '),days:-Math.max(...choresDue.map(c=>c.overdueDays))});
 if(cardsDue)push({id:'growth',app:'growth',title:cardsDue+' thẻ cần ôn',detail:'Học & mục tiêu',days:0});
 for(const r of reflect.slice(0,2))push({id:'reflect:'+r.key,app:'reflect',view:r.view?'reflect:'+r.view:undefined,title:r.title,detail:r.detail,days:0});
 for(const f of (follows??[]).slice(0,3))push({id:'fixes:'+f.ref,app:'fixes',view:'life:fix:'+f.ref,title:f.title,detail:f.waiting?'Hỏi lại hôm nay':'Bạn đã hẹn làm tiếp',days:-f.late});
 alerts.sort((a,b)=>a.days-b.days||rank(a.id)-rank(b.id));
 return {today,stats,alerts,pending:pending.length,recordedApps:Object.values(stats).filter(s=>s.value!=='0'&&s.value!=='—').length};
}
