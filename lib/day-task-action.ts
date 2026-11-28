import {applyTaskAction,type PersonalTask,type TaskAction} from './task-board.ts';
import {taskAllowsAutomaticAction} from './task-hub-records.mjs';

/** Commit the original task, or keep the view/draft unchanged if storage fails. */
export function commitDayTask(items:PersonalTask[],action:TaskAction,save:(items:PersonalTask[])=>boolean){
 if(action.type!=='save'){
  const current=items.find(item=>item.id===action.id);
  if(!current||!current.promoted||current.done||current.deletedAt||current.archivedAt||!taskAllowsAutomaticAction(current))throw new Error('Việc này đã thay đổi. Hãy mở lại để kiểm tra.');
 }
 const result=applyTaskAction(items,action);
 if(!result.undo)throw new Error('Mục này đã thay đổi. Hãy mở lại để kiểm tra.');
 if(!save(result.items))throw new Error('Chưa lưu được. Nội dung vẫn được giữ; hãy thử lại.');
 return result.undo;
}
