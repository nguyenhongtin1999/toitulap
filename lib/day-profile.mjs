const FOCUS = new Map([
 ['Việc sinh hoạt', {kinds:['home','meal','pantry','shopping'], detail:'Góc nhà, bữa ăn, tủ lạnh và danh sách cần mua'}],
 ['Chuẩn bị & soạn đồ', {kinds:['packing','paper','dossier'], detail:'Soạn đồ và các giấy tờ bạn đã ghi'}],
 ['Ra quyết định', {kinds:['money','shopping','writing'], detail:'Các khoản, danh sách cần mua và bản nháp'}],
 ['Việc đang chiếm chỗ trong đầu', {kinds:['task'], detail:'Những việc bạn đã chủ động thêm vào Việc'}],
]);
const STYLES = new Map([
 ['Nhẹ và rõ','gentle'], ['Thẳng và ngắn','brief'], ['Chỉ dữ kiện','facts'], ['Chỉ trả lời khi hỏi','on-request'],
]);

/** Explicit profile choices only; unknown values and opt-outs never become inferred preferences.
 * @param {unknown} value @param {boolean} useHistory */
export function dayProfile(value,useHistory=true){
 const fields=value&&typeof value==='object'?/** @type {{focusArea?:unknown,supportStyle?:unknown}} */(value):{};
 const focus=useHistory&&typeof fields.focusArea==='string'&&FOCUS.has(fields.focusArea)?fields.focusArea:null;
 const styleLabel=typeof fields.supportStyle==='string'&&STYLES.has(fields.supportStyle)?fields.supportStyle:null;
 const choice=focus?FOCUS.get(focus):null;
 return {focus,kinds:choice?[...choice.kinds]:[],detail:choice?.detail||'',style:styleLabel?STYLES.get(styleLabel):'gentle',styleLabel};
}

/** A small tie-breaking preference never overtakes a due task, payment or reminder.
 * @param {{kind:string,score:number}} action @param {ReturnType<typeof dayProfile>} profile */
export function dayFocusBoost(action,profile){return action.score<90&&profile.kinds.includes(action.kind)?5:0;}

/** Requests last only in this visit and reset when the day or relevant profile choice changes.
 * @param {string} day @param {unknown} value @param {boolean} useHistory */
export function dayRequestScope(day,value,useHistory=true){
 const profile=dayProfile(value,useHistory);
 return JSON.stringify([day,profile.focus,profile.style,useHistory]);
}
