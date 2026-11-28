import type {HubEntry} from './task-hub';
import type {FocusChoice} from './focus-types';
// Plans expose their actual task IDs, never a list position or an invented sample.
export function focusChoices(entries:HubEntry[]):FocusChoice[]{
 const rows:FocusChoice[]=[],seen=new Set<string>();
 for(const entry of entries){
  if(entry.records?.length){for(const task of entry.records){const id='task:'+task.id;if(seen.has(id))continue;seen.add(id);rows.push({source:{id,title:task.text,app:'tasks',taskId:task.id,link:{app:'tasks',recordId:task.id,kind:'task'}},available:!task.deletedAt&&!task.archivedAt&&!task.done,status:task.deletedAt?'Đã xóa':task.archivedAt?'Đã cất':task.done?'Đã xong':'Việc bạn đã ghi'});}}
  else if(!seen.has(entry.id)){seen.add(entry.id);rows.push({source:{id:entry.id,title:entry.title,app:entry.app,link:entry.link},available:!['trash','parked','done'].includes(entry.stage),status:entry.detail});}
 }
 return rows;
}
