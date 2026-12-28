// Mã 'focus' của trang đã gỡ vẫn hợp lệ để việc đã lưu từ trước không bị loại.
export const TASK_HUB_APP_IDS=['tasks','today','coach','explore','profile','incident','money','meal','clothing','transport','mood','health','homecare','message','laundry','documents','focus','calendar','pack','pausebuy','roommate','shopping','notes','journal','mentalMath','moving','pets','checklist'];
export function validTaskHubMeta(value){return !!value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).every(key=>['stage','app','waitingFor','updatedAt'].includes(key))&&['intention','doing','waiting'].includes(value.stage)&&TASK_HUB_APP_IDS.includes(value.app)&&typeof value.waitingFor==='string'&&value.waitingFor.length<=160&&Number.isSafeInteger(value.updatedAt)&&value.updatedAt>=0;}

/** Callers retain their existing date/completion rules for legacy records. */
export function taskAllowsAutomaticAction(task){return !task?.hub||task.hub.stage==='doing';}
