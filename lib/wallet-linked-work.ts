import {applyTaskAction,type PersonalTask} from './task-board';
import {validTaskDate,validTaskRecord,validWalletLink} from './task-records.mjs';

export type WalletTaskRequest={cycleId:string;lineId?:string;title:string;day:string;expectedTask:string|null};
export type WalletTaskResult={ok:true;status:'created'|'updated'|'unchanged'}|{ok:false;message:string};
export const findWalletTask=(items:PersonalTask[],link:{cycleId:string;lineId?:string})=>items.find(t=>!t.deletedAt&&!t.archivedAt&&!t.done&&t.promoted&&t.wallet?.cycleId===link.cycleId&&t.wallet?.lineId===link.lineId);
// Only the editable fields form the baseline. Other notes and task stages can be
// merged from the latest record without discarding another action.
export const walletTaskStamp=(task?:PersonalTask)=>task?JSON.stringify([task.id,task.text,task.dueOn||'',task.wallet]):null;
export function upsertWalletTask(items:PersonalTask[],request:WalletTaskRequest,meta:{id:string;at:number;createdAt:string}){
 const link={cycleId:request.cycleId,...(request.lineId?{lineId:request.lineId}:{})};
 if(!validWalletLink(link)||!request.title.trim()||request.title.length>150||!validTaskDate(request.day)||!Number.isSafeInteger(meta.at)||meta.at<1||!items.every(validTaskRecord))throw new Error('Kiểm tra tên việc, ngày và khoản liên kết.');
 const existing=findWalletTask(items,link);
 if(request.expectedTask!==walletTaskStamp(existing))throw new Error('Việc liên kết đã thay đổi. So sánh bản đang lưu và phần đang nhập trước khi cập nhật.');
 if(existing&&existing.text===request.title.trim()&&existing.dueOn===request.day)return {items,status:'unchanged' as const};
 if(!existing&&(!meta.id||items.some(i=>i.id===meta.id)))throw new Error('Mã việc đã được dùng. Giữ phần đang nhập và thử lại.');
 const item:PersonalTask=existing?{...existing,text:request.title.trim(),dueOn:request.day,...(existing.hub?{hub:{...existing.hub,updatedAt:meta.at}}:{})}:{id:meta.id,text:request.title.trim(),createdAt:meta.createdAt,promoted:true,done:false,dueOn:request.day,source:'Ví tự lập',wallet:link,hub:{app:'money',stage:'doing',waitingFor:'',updatedAt:meta.at}};
 return {items:applyTaskAction(items,{type:'save',item}).items,status:existing?'updated' as const:'created' as const};
}
