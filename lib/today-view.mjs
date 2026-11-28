import {CHECKLIST_TEMPLATES} from '../content/checklist-catalog.mjs';
import {checklistProgress,checklistRunIsComplete,currentChecklistRuns,validChecklistRecord} from './checklists.mjs';
import {dueReminders,occurrenceOnOrBefore} from './everyday-reminders.mjs';
import {todayTasks} from './workspace-view.mjs';
const DAY=86400000;
export const todayDay=now=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(now));
const atFor=(day,time)=>new Date(day+'T'+time+':00+07:00').getTime();
/** @param {import('./everyday').Reminder[]} reminders
 * @param {number} now
 * @returns {Array<import('./everyday').Reminder & {occurrence:string;at:number;due:boolean}>} */
export function todayReminders(reminders,now) {
  const today=todayDay(now),due=dueReminders(reminders,new Date(now));
  const items=due.map(reminder=>({...reminder,at:atFor(reminder.occurrence,reminder.time),due:true}));
  const dueIds=new Set(due.map(r=>r.id));
  for(const reminder of reminders) {
    if(!reminder.active||dueIds.has(reminder.id))continue;
    if(reminder.repeat==='none') {
      const at=atFor(reminder.day,reminder.time);
      if(at>now&&reminder.ack<reminder.day)items.push({...reminder,occurrence:reminder.day,at,due:false});
      continue;
    }
    for(let offset=0;offset<=62;offset++) {
      const day=new Date(new Date(today+'T12:00:00Z').getTime()+offset*DAY).toISOString().slice(0,10);
      const occurrence=occurrenceOnOrBefore(reminder,day),at=atFor(day,reminder.time);
      if(occurrence===day&&at>now&&reminder.ack<day){items.push({...reminder,occurrence:day,at,due:false});break;}
    }
  }
  return items.sort((a,b)=>a.at-b.at);
}
/** @param {{items?:import('./task-board').PersonalTask[],reminders?:import('./everyday').Reminder[],checklists?:unknown,now?:number}} options */
export function todayOverview({items=[],reminders=[],checklists=null,now=Date.now()}={}) {
  const today=todayDay(now);
  const tasks=todayTasks(items,today);
  const notes=items.filter(item=>!item.promoted&&!item.deletedAt&&!item.archivedAt);
  const completed=items.filter(item=>item.promoted&&item.done&&!item.deletedAt&&item.completedAt&&todayDay(item.completedAt)===today).length;
  const running=[];
  if(validChecklistRecord(checklists)) {
    for(const template of [...CHECKLIST_TEMPLATES,...checklists.custom]) {
      for(const run of currentChecklistRuns(checklists,template,now)){
        if(checklistRunIsComplete(run))continue;
        const progress=checklistProgress(run,template);
        if(progress.reviewed>0||run.context)running.push({template,run,progress});
      }
    }
    running.sort((a,b)=>b.run.updatedAt-a.run.updatedAt);
  }
  const schedule=todayReminders(reminders,now),due=schedule.filter(r=>r.due);
  const priority=due.length?{kind:'reminder',id:due[0].id,title:due[0].title}:tasks.length?{kind:'task',id:tasks[0].id,title:tasks[0].text}:running.length?{kind:'checklist',id:running[0].template.id,title:running[0].run.title,...(running[0].run.context?{checklistRunId:running[0].run.id}:{})}:null;
  return {today,tasks,notes,completed,running,schedule,due,priority};
}
