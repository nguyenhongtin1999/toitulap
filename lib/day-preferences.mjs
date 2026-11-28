import {HOME_APP_NAME} from './app-names.mjs';
import {validTaskDate} from './task-records.mjs';
import {taskAllowsAutomaticAction} from './task-hub-records.mjs';

export const DAY_FEEDBACK_KINDS=['task','reminder','checklist','survey-step','packing','home','writing','money','payment','shopping','meal','pantry','paper','dossier'];
export const DAY_FEEDBACK_LABELS={task:'Việc',reminder:'Lời nhắc',checklist:'Checklist đang dở','survey-step':'Gợi ý từ khảo sát',packing:'Soạn đồ',home:HOME_APP_NAME,writing:'Soạn lời',money:'Khoản cần dành',payment:'Khoản chi đến ngày',shopping:'Cần mua',meal:'Bữa đã chọn',pantry:'Nguyên liệu',paper:'Giấy tờ',dossier:'Hồ sơ'};
export const DAY_PROJECT_STATES={active:'Đang làm',paused:'Tạm nghỉ',achieved:'Đã đạt',stopped:'Đã dừng'};
const obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const text=(v,n)=>typeof v==='string'&&v.length<=n;
const id=v=>text(v,120)&&!!v.trim();
const time=v=>Number.isFinite(v)&&v>=0;
const month=v=>typeof v==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(v);
const unique=values=>new Set(values).size===values.length;
const keys=(v,allowed)=>Object.keys(v).every(k=>allowed.includes(k));
export const emptyDayPreferences=()=>({remember:false,feedback:[],projects:[]});
export function validDayFeedback(v){return obj(v)&&keys(v,['kind','choice','at'])&&DAY_FEEDBACK_KINDS.includes(v.kind)&&['helpful','less'].includes(v.choice)&&time(v.at);}
export function validDayProject(v){return obj(v)&&keys(v,['id','title','outcome','dueOn','status','taskIds','goalMonth','updatedAt'])&&id(v.id)&&text(v.title,80)&&!!v.title.trim()&&text(v.outcome,300)&&typeof v.dueOn==='string'&&(!v.dueOn||validTaskDate(v.dueOn))&&Object.hasOwn(DAY_PROJECT_STATES,v.status)&&Array.isArray(v.taskIds)&&v.taskIds.length<=12&&v.taskIds.every(id)&&unique(v.taskIds)&&(v.goalMonth===undefined||month(v.goalMonth))&&time(v.updatedAt);}
export function validDayPreferences(v){return obj(v)&&keys(v,['remember','feedback','projects'])&&typeof v.remember==='boolean'&&Array.isArray(v.feedback)&&v.feedback.length<=DAY_FEEDBACK_KINDS.length&&v.feedback.every(validDayFeedback)&&unique(v.feedback.map(f=>f.kind))&&Array.isArray(v.projects)&&v.projects.length<=8&&v.projects.every(validDayProject)&&unique(v.projects.map(p=>p.id));}
/** @param {unknown} value @returns {import('./everyday').DayPreferences} */
export function dayPreferences(value){return validDayPreferences(value)?value:emptyDayPreferences();}
export function recordDayFeedback(prefs,kind,choice,at=Date.now()){
 const value={kind,choice,at};if(!validDayFeedback(value))throw new Error('Phản hồi chưa hợp lệ.');
 return {...prefs,feedback:[value,...prefs.feedback.filter(f=>f.kind!==kind)]};
}
export function rememberDayFeedback(prefs,on){return {...prefs,remember:on,feedback:on?prefs.feedback:[]};}
export function dayFeedbackScore(action,feedback=[]){
 // Feedback can rearrange small options, never bury an actual due task or reminder.
 if(action.score>=90)return action.score;
 const choice=feedback.find(f=>f.kind===action.kind)?.choice;
 return action.score+(choice==='helpful'?3:choice==='less'?-3:0);
}
/** @param {import('./everyday').DayPreferences} prefs @param {import('./everyday').DayProject} draft @param {string|null} baseline */
export function saveDayProject(prefs,draft,baseline=null){
 if(!validDayProject(draft))throw new Error('Kiểm tra tên, ngày và các bước của kế hoạch.');
 const existing=prefs.projects.find(p=>p.id===draft.id);
 if((existing?JSON.stringify(existing):null)!==baseline)throw new Error('Kế hoạch đã thay đổi. Mở lại bản mới trước khi sửa.');
 if(!existing&&prefs.projects.length>=8)throw new Error('Bạn đã có 8 kế hoạch. Gỡ một kế hoạch trước khi thêm.');
 return {...prefs,projects:existing?prefs.projects.map(p=>p.id===draft.id?{...draft,taskIds:[...draft.taskIds]}:p):[{...draft,taskIds:[...draft.taskIds]},...prefs.projects]};
}
export function removeDayProject(prefs,id,baseline){
 const existing=prefs.projects.find(p=>p.id===id);
 if(!existing||JSON.stringify(existing)!==baseline)throw new Error('Kế hoạch đã thay đổi. Mở lại bản mới trước khi gỡ.');
 return {...prefs,projects:prefs.projects.filter(p=>p.id!==id)};
}
export function restoreDayProject(prefs,project){
 if(prefs.projects.some(p=>p.id===project.id))throw new Error('Kế hoạch này đã có trong bản lưu.');
 return saveDayProject(prefs,project,null);
}
/** @param {import('./everyday').DayProject} project @param {import('./task-board').PersonalTask[]} tasks @param {string} day */
export function dayProjectProgress(project,tasks,day){
 const steps=project.taskIds.map(id=>{const task=tasks.find(t=>t.id===id&&t.promoted&&!t.deletedAt);return {id,task,state:!task||task.archivedAt&&!task.done?'missing':task.done?'done':'pending'};});
 const next=steps.find(s=>s.state!=='done');
 return {steps,done:steps.filter(s=>s.state==='done').length,total:steps.length,missing:steps.filter(s=>s.state==='missing').length,next,canSuggest:!!(project.status==='active'&&next?.state==='pending'&&taskAllowsAutomaticAction(next.task)&&(!next.task.dueOn||next.task.dueOn<=day))};
}
/** @param {import('./everyday').DayProject[]} projects @param {import('./task-board').PersonalTask[]} tasks @param {string} day */
export function dayProjectPaths(projects,tasks,day){
 const paths=new Map();
 for(const project of projects){const p=dayProjectProgress(project,tasks,day);if(p.canSuggest&&!paths.has(p.next.id))paths.set(p.next.id,{projectId:project.id,projectTitle:project.title,projectStep:project.taskIds.indexOf(p.next.id)+1,projectTotal:p.total});}
 return paths;
}
