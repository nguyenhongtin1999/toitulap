import type {QuickAlert,QuickStat} from './quick-summary';

// Xem nhanh, đợt 2: một danh sách "Cần để ý" gom lời nhắc, việc tới hạn, checklist đang dở và các mốc từ ứng dụng.
export type AttentionTone='late'|'now'|'soon'|'calm';
export type AttentionItem={key:string;kind:'reminder'|'task'|'checklist'|'alert';ref:string;app:string;view?:string;when:string;tone:AttentionTone;title:string;sub:string;days:number};
type ScheduleRow={id:string;title:string;occurrence:string;at:number;due:boolean};
type TaskRow={id:string;text:string;dueOn?:string};
type RunningRow={template:{id:string;title:string;kind?:string};run:{id:string;title?:string};progress:{done:number;total:number}};

/** Rows shown in Cần để ý before "Xem thêm". */
export const ATTENTION_VISIBLE=5;
const clock=new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
export const clockText=(at:number)=>clock.format(at);
const dayDiff=(from:string,to:string)=>Math.round((Date.parse(to+'T00:00:00Z')-Date.parse(from+'T00:00:00Z'))/86400000);
const dayMonth=(day:string)=>`${Number(day.slice(8,10))}/${Number(day.slice(5,7))}`;
/** Short label for the time column: "Quá 2 ngày", "Hôm nay", "Ngày mai", "5 ngày". */
export const shortWhen=(days:number)=>days<0?`Quá ${-days} ngày`:days===0?'Hôm nay':days===1?'Ngày mai':`${days} ngày`;
/** One plain line per app: "2 khoản tới hạn trong 3 ngày", "Bình yên · cảm xúc hôm nay", "Đang mở dữ liệu". */
export const statLine=(stat:QuickStat)=>stat.value==='—'?stat.label.charAt(0).toLocaleUpperCase('vi')+stat.label.slice(1)
  :/^[\d.,:/+\s-]+$/.test(stat.value)?`${stat.value} ${stat.label}`:`${stat.value} · ${stat.label}`;

/** Gần nhất lên trước. Trong hôm nay: lời nhắc đã đến giờ, rồi việc và mốc tới hạn, rồi lời nhắc còn lại theo giờ. */
export function quickAttention({today,schedule,tasks,running,alerts,appName}:{today:string;schedule:readonly ScheduleRow[];tasks:readonly TaskRow[];running:readonly RunningRow[];alerts:readonly QuickAlert[];appName:(id:string)=>string}):AttentionItem[] {
  const rows:{item:AttentionItem;phase:number;minute:number;rank:number}[]=[];
  for(const reminder of schedule){
    if(!reminder.due&&reminder.occurrence!==today)continue;
    const days=reminder.due?Math.min(0,dayDiff(today,reminder.occurrence)):0,time=clockText(reminder.at),[hour=0,minute=0]=time.split(':').map(Number);
    rows.push({phase:reminder.due?0:2,minute:hour*60+minute,rank:0,item:{key:`reminder:${reminder.id}:${reminder.occurrence}`,kind:'reminder',ref:reminder.id,app:'calendar',
      when:days<0?shortWhen(days):time,tone:!reminder.due?'calm':days<0?'late':'now',title:reminder.title,sub:!reminder.due?'Lời nhắc · sắp tới':days<0?`Lời nhắc · từ ${dayMonth(reminder.occurrence)}`:'Lời nhắc · đã đến giờ',days}});
  }
  for(const task of tasks.filter(item=>item.dueOn&&item.dueOn<=today).slice(0,3)){
    const days=dayDiff(today,task.dueOn!);
    rows.push({phase:1,minute:0,rank:1,item:{key:'task:'+task.id,kind:'task',ref:task.id,app:'tasks',when:shortWhen(days),tone:days<0?'late':'now',title:task.text,sub:'Việc · '+(days<0?'hạn '+dayMonth(task.dueOn!):'hạn hôm nay'),days}});
  }
  // Checklist đang làm dở hiện trong Hôm nay, nên tính vào góc Nhịp ngày.
  for(const {template,run,progress} of running.slice(0,2)){
    const survey=template.kind==='survey';
    rows.push({phase:1,minute:0,rank:2,item:{key:`checklist:${template.id}:${run.id}`,kind:'checklist',ref:template.id,app:'today',when:'Đang dở',tone:'calm',title:run.title||template.title,
      sub:`${survey?'Khảo sát':'Checklist'} · ${progress.done}/${progress.total} ${survey?'câu':'mục'}`,days:0}});
  }
  alerts.forEach((alert,index)=>rows.push({phase:1,minute:0,rank:10+index,item:{key:'alert:'+alert.id,kind:'alert',ref:alert.id,app:alert.app,view:alert.view,when:shortWhen(alert.days),
    tone:alert.days<0?'late':alert.days===0?'now':'soon',title:alert.title,sub:[appName(alert.app),alert.detail].filter(Boolean).join(' · '),days:alert.days}}));
  rows.sort((a,b)=>a.item.days-b.item.days||(a.item.days===0?a.phase-b.phase:0)||a.minute-b.minute||a.rank-b.rank);
  return rows.map(row=>row.item);
}

/** What a Các góc sống tile says when closed: the first app with something going on, else the first app with data, else the group's note. */
export function areaLine(ids:readonly string[],stats:Readonly<Record<string,QuickStat|undefined>>,note:string) {
  const list=ids.flatMap(id=>stats[id]?[stats[id]!]:[]);
  const lead=list.find(stat=>stat.active)||list.find(stat=>!['0','—'].includes(stat.value));
  return lead?statLine(lead):note;
}
