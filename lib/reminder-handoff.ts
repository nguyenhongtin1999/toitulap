import type {HousingTarget} from './housing-types';
import {validHousingTarget} from './housing-domain.mjs';
import {createRecordId} from './record-id.mjs';
import {validChecklistContextDay} from './checklist-context.mjs';
import type {Reminder} from './everyday';

export type ReminderHandoffDraft={title:string;day:string;time:string;id?:string;house?:{runId:string};housing?:HousingTarget};
export const validReminderHandoffId=(value:unknown):value is string=>typeof value==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
/** Resolve a repeated handoff by identity, never by a private title or inferred date. No writes. */
export function reminderFromHandoff(reminders:readonly Reminder[],draft:ReminderHandoffDraft,createId:()=>string=createRecordId):Reminder{
 if(draft.id!==undefined&&!validReminderHandoffId(draft.id))throw new Error('Mã bản nháp lời nhắc chưa hợp lệ. Mở lại phần đặt mốc để thử lại.');
 if(draft.house!==undefined&&(!draft.house||typeof draft.house.runId!=='string'||!/^[a-zA-Z0-9:_-]{1,120}$/.test(draft.house.runId)))throw new Error('Không nhận ra lượt dọn được liên kết.');
 if(draft.housing!==undefined&&!validHousingTarget(draft.housing))throw new Error('Không nhận ra bản ghi chỗ ở được liên kết.');
 const saved=draft.id?reminders.find(item=>item.id===draft.id):undefined;
 if(saved){if(draft.housing&&JSON.stringify(saved.housing)!==JSON.stringify(draft.housing))throw new Error('Lời nhắc đã lưu thuộc bản ghi khác.');if(draft.house&&saved.house?.runId!==draft.house.runId)throw new Error('Mốc đã lưu thuộc nội dung khác. Hãy kiểm tra trong Lịch.');return {...saved};}
 if(typeof draft.title!=='string'||!draft.title.trim()||draft.title.length>150||typeof draft.day!=='string'||!validChecklistContextDay(draft.day)||typeof draft.time!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(draft.time))throw new Error('Kiểm tra lại tên, ngày và giờ trên phiếu trước khi tạo lời nhắc.');
 return {id:draft.id||createId(),title:draft.title,day:draft.day,time:draft.time,repeat:'none',active:true,ack:'',...(draft.housing?{housing:{...draft.housing}}:{}),...(draft.house?{house:{runId:draft.house.runId}}:{})};
}
