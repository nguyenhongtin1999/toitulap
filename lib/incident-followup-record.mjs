/** Shared by account normalization and the incident editor. No storage or side effects. */
export const INCIDENT_FOLLOWUP_STATUS={todo:'Cần làm',waiting:'Chờ phản hồi',reviewed:'Đã kiểm tra'};
const object=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
const string=(value,max)=>typeof value==='string'&&value.length<=max;
export function validIncidentFollowupDraft(value){
 return object(value)&&typeof value.status==='string'&&Object.hasOwn(INCIDENT_FOLLOWUP_STATUS,value.status)&&string(value.task,240)&&string(value.contact,160)&&string(value.outcome,600);
}
export function incidentFollowupProblem(value){
 if(!validIncidentFollowupDraft(value))return 'Kiểm tra nội dung: việc cần theo dõi tối đa 240 ký tự, người liên hệ 160 và kết quả 600 ký tự.';
 if(!value.task.trim())return 'Ghi một việc cụ thể bạn muốn kiểm tra lại.';
 if(value.status==='reviewed'&&!value.outcome.trim())return 'Ghi kết quả bạn đã kiểm tra trước khi chọn “Đã kiểm tra”.';
 return '';
}
export const validIncidentFollowup=value=>incidentFollowupProblem(value)==='';
export const sameIncidentFollowup=(a,b)=>a===null||b===null?a===b:validIncidentFollowup(a)&&validIncidentFollowup(b)&&['task','contact','status','outcome','caseId'].every(key=>a[key]===b[key]);
