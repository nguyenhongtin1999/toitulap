export const PROJECT_STEPS=['Chọn đầu ra và thế nào là đủ xong','Tìm hai mẫu để tham khảo','Tạo bản thô đầu tiên','Làm xong phần chính','Tự thử hoặc nhờ một người xem','Sửa một điểm quan trọng','Lưu bản hoàn chỉnh và ghi điều học được'];
export type ProjectDraft={version:1;goal:string;days:string[]};
export function readProjectDraft(raw:string):ProjectDraft{try{const v=JSON.parse(raw);if(v.version===1&&typeof v.goal==='string'&&Array.isArray(v.days)&&v.days.length===7&&v.days.every((s:unknown)=>typeof s==='string'))return {version:1,goal:v.goal.slice(0,120),days:v.days.map((s:string)=>s.slice(0,200))};}catch{}return {version:1,goal:'',days:[...PROJECT_STEPS]};}
export function projectTasks(p:ProjectDraft){if(!p.goal.trim())return [];return p.days.flatMap((step,i)=>step.trim()?[`${p.goal.trim()} · Ngày ${i+1}: ${step.trim()}`]:[]);}
export const CHORE_ZONES=['Bếp','Nhà vệ sinh','Rác','Khu chung'];
export type ChoreRow={person:string;when:string;result:string};
export type ChoreDraft={version:1;rows:ChoreRow[];review:string};
export function readChoreDraft(raw:string):ChoreDraft{try{const v=JSON.parse(raw);if(v.version===1&&Array.isArray(v.rows)&&v.rows.length===4&&v.rows.every((r:ChoreRow)=>r&&[r.person,r.when,r.result].every(x=>typeof x==='string'))&&typeof v.review==='string')return {version:1,rows:v.rows.map((r:ChoreRow)=>({person:r.person.slice(0,40),when:r.when.slice(0,60),result:r.result.slice(0,160)})),review:v.review.slice(0,80)};}catch{}return {version:1,rows:CHORE_ZONES.map(()=>({person:'',when:'',result:''})),review:''};}
export function choreTasks(p:ChoreDraft){return p.rows.flatMap((r,i)=>r.result.trim()?[`${CHORE_ZONES[i]}: ${r.result.trim()}${r.person.trim()?` · Phụ trách: ${r.person.trim()}`:''}${r.when.trim()?` · Dự kiến: ${r.when.trim()}`:''}`]:[]);}
