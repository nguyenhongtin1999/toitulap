/** @param {unknown} value */
export function validDayGoal(value){
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const goal=/** @type {{month?:unknown,text?:unknown,review?:unknown}} */(value);
 return Object.keys(value).length===3&&typeof goal.month==='string'&&(!goal.month||/^\d{4}-(0[1-9]|1[0-2])$/.test(goal.month))&&typeof goal.text==='string'&&goal.text.length<=300&&typeof goal.review==='string'&&goal.review.length<=1500;
}

/** Saving is explicit and may change only the goal, not the surrounding diary or plan.
 * @param {{month:string,text:string,review:string}} current
 * @param {{month:string,text:string,review:string}} draft @param {string} baseline */
export function saveDayGoal(current,draft,baseline){
 if(JSON.stringify(current)!==baseline)throw new Error('Mục tiêu đã thay đổi ở bản lưu. Hãy huỷ bản nháp để xem nội dung mới trước khi sửa lại.');
 if(!validDayGoal(draft))throw new Error('Hãy kiểm tra tháng và độ dài nội dung mục tiêu.');
 return {...draft};
}
