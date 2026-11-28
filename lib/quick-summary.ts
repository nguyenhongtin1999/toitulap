import type {LifeValues} from './life-tools';
import type {PersonalTask} from './task-board';
import {todayDay} from './today-view.mjs';
import {recordedExpenses} from './wallet-os.mjs';
import {mealOS,waterTotal} from './meal-os.mjs';

export type QuickStat={value:string;label:string;detail:string;active?:boolean;view?:string;progress?:{done:number;total:number}};
export type QuickAlert={id:string;app:string;title:string;detail:string;view?:string};
const daysAfter=(day:string,offset:number)=>new Date(Date.parse(day+'T12:00:00Z')+offset*86400000).toISOString().slice(0,10);
const currency=(amount:number)=>new Intl.NumberFormat('vi-VN',{style:'currency',currency:'VND',maximumFractionDigits:0}).format(amount);

export function quickSummary(values:LifeValues,items:PersonalTask[],now:number){
 const today=todayDay(now),weekEnd=daysAfter(today,7),v=values;
 const pending=items.filter(t=>t.promoted&&!t.done&&!t.deletedAt&&!t.archivedAt);
 const notes=items.filter(t=>!t.promoted&&!t.deletedAt&&!t.archivedAt);
 const purchases=v.shopping.items.filter(i=>!i.bought&&!i.deletedAt),needed=purchases.filter(i=>i.need==='now');
 const expenses=recordedExpenses(v.finance,today),unpaid=v.finance.lines.filter(l=>l.kind==='expense'&&!l.paid);
 const payments=unpaid.filter(l=>l.day&&l.day<=today);
 const meals=v.pantry.meals.filter(m=>m.day===today),planned=meals.filter(m=>m.status==='planned');
 const expiring=v.pantry.items.filter(i=>!i.used&&i.expiry&&i.expiry<=today);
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
 const stats:Record<string,QuickStat>={
  tasks:{value:String(pending.length),label:'việc chưa xong',detail:pending.length?pending.filter(t=>t.dueOn===today).length+' việc dự kiến hôm nay':'Chưa thêm việc',active:pending.length>0},
  today:{value:String(pending.filter(t=>!t.dueOn||t.dueOn<=today).length),label:'việc trước mắt',detail:'Nhịp ngày và lựa chọn vừa sức'},
  calendar:{value:String(v.diary.reminders.filter(r=>r.active).length),label:'lời nhắc đang bật',detail:'Các ngày và giờ bạn đã chọn'},
  journal:{value:String(v.diary.entries.length),label:'dòng nhật ký',detail:journalToday.length?journalToday.length+' dòng đã ghi hôm nay':'Chưa ghi hôm nay'},
  mood:{value:journalToday.some(e=>e.mood)?'Đã ghi':'—',label:'nhịp hôm nay',detail:journalToday.some(e=>e.mood)?'Cảm nhận được giữ trong Nhật ký':'Thư giãn và ghi lại cảm nhận'},
  notes:{value:String(notes.length),label:'ghi chú đang giữ',detail:'Ghi nhanh, ý tưởng và điều cần nhớ'},
  shopping:{value:String(purchases.length),label:'món chưa mua',detail:needed.length?needed.length+' món bạn chọn cần ngay':'Danh sách mua của bạn',active:needed.length>0},
  money:{value:String(unpaid.length),label:'khoản chi chưa ghi đã trả',detail:expenses.lines.length?(expenses.unknown?'Chi tháng này: '+expenses.unknown+' khoản chưa có số tiền':'Chi tháng này: '+currency(expenses.total)):'Chưa ghi chi tiêu tháng này',active:payments.length>0,view:'cash'},
  meal:{value:String(planned.length),label:'bữa đã lên lịch hôm nay',detail:meals.length?meals.filter(m=>m.status==='eaten').length+' bữa bạn ghi đã ăn':'Chưa lên lịch bữa hôm nay',active:planned.length>0,view:'plan'},
  health:{value:waterRows.length?waterTotal(water,today).toLocaleString('vi-VN'):'—',label:'ml nước bạn ghi hôm nay',detail:waterRows.length?waterRows.length+' lần ghi từ Ăn uống':'Chưa có lần ghi nước hôm nay'},
  homecare:{value:String(houseInProgress.length),label:'vùng dọn đang dở',detail:essentials.length?essentials.length+' đồ thiết yếu bạn chọn cần thêm':sessions.filter(s=>s.done).length+' vùng bạn đánh dấu đã xong',active:houseInProgress.length>0},
  pack:{value:packing.length?packed.length+'/'+packing.length:'—',label:'mục đã chốt để soạn đồ',detail:packing.length?(v.packing.title||'Danh sách đang chuẩn bị'):'Chưa tạo danh sách',active:packing.length>packed.length,progress:packing.length?{done:packed.length,total:packing.length}:undefined},
  documents:{value:String(paperItems.length),label:'giấy tờ đang theo dõi',detail:papersDue.length+followUps.length?papersDue.length+followUps.length+' mốc cần xem trong 7 ngày':'Ngày, nơi cất và hồ sơ của bạn',active:papersDue.length+followUps.length>0},
  moving:{value:String(v.moving.rooms.length),label:'phòng đã ghi để so sánh',detail:movingStarted?handover+' mục bàn giao chưa đánh dấu':'Chưa bắt đầu kế hoạch chuyển phòng',active:movingStarted&&handover>0},
  message:{value:draft?'1':'0',label:'bản nháp đang giữ',detail:draft?'Chưa gửi · mở để xem và chỉnh':'Chưa có bản nháp',active:draft},
 };
 const alerts:QuickAlert[]=[];
 if(payments.length)alerts.push({id:'payments',app:'money',view:'cash',title:payments.length+' khoản chi tới ngày đã chọn',detail:'Chưa ghi nhận đã trả trong Ví'});
 if(papersDue.length+followUps.length)alerts.push({id:'papers',app:'documents',title:papersDue.length+followUps.length+' mốc giấy tờ cần xem',detail:'Ngày đã qua hoặc trong 7 ngày tới · theo ngày bạn ghi'});
 if(expiring.length)alerts.push({id:'pantry',app:'meal',view:'pantry',title:expiring.length+' món tới ngày đã ghi',detail:'Mở tủ đồ ăn để kiểm tra lại ngày và trạng thái'});
 if(needed.length)alerts.push({id:'shopping',app:'shopping',title:needed.length+' món bạn chọn cần ngay',detail:'Đang nằm trong danh sách chưa mua'});
 return {today,stats,alerts,pending:pending.length,recordedApps:Object.values(stats).filter(s=>s.value!=='0'&&s.value!=='—').length};
}
