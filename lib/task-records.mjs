import {validPaperNote} from './paper-note.mjs';
import {validTaskHubMeta} from './task-hub-records.mjs';
// New optional fields are checked without changing the shape of older captures.
export function validTaskDate(value){if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;const d=new Date(`${value}T12:00:00Z`);return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===value;}
export const validWalletLink=v=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).every(k=>['cycleId','lineId'].includes(k))&&typeof v.cycleId==='string'&&/^[a-zA-Z0-9:_-]{1,120}$/.test(v.cycleId)&&(v.lineId===undefined||typeof v.lineId==='string'&&/^[a-zA-Z0-9:_-]{1,120}$/.test(v.lineId));
export function validTaskPlan(v){
 return !!v&&typeof v==='object'&&!Array.isArray(v)&&
 ['id','templateId','name','outcome'].every(k=>typeof v[k]==='string'&&!!v[k].trim()&&v[k].length<=({id:220,templateId:80,name:80,outcome:240})[k])&&
 ['home','meal','money','work','people','digital'].includes(v.category)&&
 Number.isInteger(v.total)&&v.total>=1&&v.total<=20&&Number.isInteger(v.step)&&v.step>=1&&v.step<=v.total;
}
export function validTaskRecord(v){return !!v&&typeof v==='object'&&!Array.isArray(v)&&typeof v.id==='string'&&typeof v.text==='string'&&typeof v.createdAt==='string'&&['done','promoted'].every(k=>v[k]===undefined||typeof v[k]==='boolean')&&(v.notes===undefined||(typeof v.notes==='string'&&v.notes.length<=1000))&&(v.source===undefined||(typeof v.source==='string'&&v.source.length<=200))&&(v.dueOn===undefined||v.dueOn===''||validTaskDate(v.dueOn))&&(v.kind===undefined||['note','idea'].includes(v.kind))&&(v.paper===undefined||validPaperNote(v.paper))&&(v.plan===undefined||validTaskPlan(v.plan))&&(v.hub===undefined||validTaskHubMeta(v.hub))&&(v.wallet===undefined||validWalletLink(v.wallet))&&['completedAt','deletedAt','archivedAt'].every(k=>v[k]===undefined||(Number.isFinite(v[k])&&v[k]>=0));}
export const normalizeTaskText=text=>text.normalize('NFC').trim().replace(/\s+/g,' ').toLocaleLowerCase('vi-VN');
export function proposalSelections(titles,existingTitles=[]){const seen=new Set(existingTitles.map(normalizeTaskText));return titles.map(title=>{const key=normalizeTaskText(title),duplicate=seen.has(key);seen.add(key);return {title,selected:!duplicate,duplicate};});}
