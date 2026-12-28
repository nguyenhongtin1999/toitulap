import {ASSISTANT_APP_IDS,ASSISTANT_DESTINATIONS,ASSISTANT_APPS,ASSISTANT_MODES,ASSISTANT_SCOPES,knownAssistantApp} from './assistant-catalog.mjs';
import {liveAppId} from './retired-apps.mjs';
import {checklistChatContext} from './checklist-chat.mjs';
import {validAssistantOutline} from './assistant-plans.mjs';
export const ASSISTANT_PROTOCOL_VERSION='ttl-assistant.v1';
const object=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const text=(v,n)=>typeof v==='string'&&v.trim().length>0&&v.length<=n;
const keys=(v,allowed)=>Object.keys(v).every(k=>allowed.includes(k));
const variants={
 money:['home','budget','cash','bill','outing','fund','compare'],
 meal:['home','recipes','plan','pantry','nutrition','water','shopping','saved'],
 message:['roommate','landlord','work','decline','leave','move','cook','wish','support','reschedule'],
 homecare:['desk','kitchen','bed','entry','guest','clothes','clutter'],
 tasks:['library'],
 explore:['friends','groups','community'],
};
const recordApps={task:'tasks',reminder:'calendar',packing:'pack',payment:'money',meal:'meal',pantry:'meal',paper:'documents',dossier:'documents'};
export function validAssistantAction(action){
 if(!object(action)||!keys(action,['label','appId','destination','variant','recordId','recordKind','incidentId'])||!text(action.label,100))return false;
 if(Boolean(action.appId)===Boolean(action.destination))return false;
 if(action.appId&&!ASSISTANT_APP_IDS.has(liveAppId(action.appId))||action.destination&&!ASSISTANT_DESTINATIONS.has(action.destination))return false;
 if(action.variant!==undefined&&(!action.appId||!variants[action.appId]?.includes(action.variant)))return false;
 if(action.incidentId!==undefined&&(!text(action.incidentId,80)||action.appId!=='incident'||!/^[a-z0-9-]+$/.test(action.incidentId)))return false;
 if(action.recordId!==undefined||action.recordKind!==undefined){
  if(!text(action.recordId,120)||!/^[a-zA-Z0-9_-]+$/.test(action.recordId))return false;
  if(action.recordKind==='checklist'){if(action.destination!=='checklist')return false;}
  else if(!recordApps[action.recordKind]||recordApps[action.recordKind]!==action.appId)return false;
 }
 return true;
}
export function validAssistantDetail(detail){
 return object(detail)&&keys(detail,['title','mode','sourceIds','steps','followUps','actions','at','progress','choices','compare','outline'])&&text(detail.title,100)&&ASSISTANT_MODES.some(m=>m.id===detail.mode)&&
 Array.isArray(detail.sourceIds)&&detail.sourceIds.length<=6&&new Set(detail.sourceIds).size===detail.sourceIds.length&&detail.sourceIds.every(knownAssistantApp)&&
 Array.isArray(detail.steps)&&detail.steps.length<=4&&detail.steps.every(s=>text(s,300))&&Array.isArray(detail.followUps)&&detail.followUps.length<=4&&detail.followUps.every(s=>text(s,160))&&
 Array.isArray(detail.actions)&&detail.actions.length<=3&&detail.actions.every(validAssistantAction)&&Number.isSafeInteger(detail.at)&&detail.at>0&&detail.at<=8_640_000_000_000_000&&
 (detail.progress===undefined||validAssistantProgress(detail.progress))&&
 (detail.choices===undefined||Array.isArray(detail.choices)&&detail.choices.length>0&&detail.choices.length<=3&&detail.choices.every(choice=>validAssistantChoice(choice)&&choice.sourceIds.every(id=>detail.sourceIds.includes(id))))&&
 (detail.compare===undefined||validAssistantCompare(detail.compare))&&
 (detail.outline===undefined||validAssistantOutline(detail.outline));
}
/** Mẫu 261: 2–3 cột, 1–4 hàng, mỗi hàng đủ ô cho từng cột. */
export function validAssistantCompare(compare){
 if(!object(compare)||!keys(compare,['columns','rows','pick','reason','general'])||!Array.isArray(compare.columns)||compare.columns.length<2||compare.columns.length>3)return false;
 if(!compare.columns.every(column=>object(column)&&keys(column,['title','note','prompt'])&&text(column.title,40)&&(column.note===undefined||text(column.note,60))&&(column.prompt===undefined||text(column.prompt,160))))return false;
 if(!Array.isArray(compare.rows)||compare.rows.length<1||compare.rows.length>4||!compare.rows.every(row=>object(row)&&keys(row,['label','cells'])&&text(row.label,40)&&Array.isArray(row.cells)&&row.cells.length===compare.columns.length&&row.cells.every(cell=>text(cell,80))))return false;
 return (compare.pick===undefined||Number.isInteger(compare.pick)&&compare.pick>=0&&compare.pick<compare.columns.length)&&(compare.reason===undefined||text(compare.reason,240))&&(compare.general===undefined||compare.general===true);
}
export function validAssistantChoice(choice){return object(choice)&&keys(choice,['title','note','action','sourceIds','prompt'])&&(choice.prompt===undefined||text(choice.prompt,200))&&text(choice.title,80)&&text(choice.note,240)&&validAssistantAction(choice.action)&&Array.isArray(choice.sourceIds)&&choice.sourceIds.length<=2&&new Set(choice.sourceIds).size===choice.sourceIds.length&&choice.sourceIds.every(knownAssistantApp);}
export function validAssistantProgress(progress){return object(progress)&&keys(progress,['label','done','total','parked'])&&text(progress.label,100)&&Number.isInteger(progress.total)&&progress.total>0&&progress.total<=1000&&Number.isInteger(progress.done)&&progress.done>=0&&progress.done<=progress.total&&(progress.parked===undefined||Number.isInteger(progress.parked)&&progress.parked>=0&&progress.parked<=progress.total-progress.done);}
export function validAssistantPreferences(value){return object(value)&&keys(value,ASSISTANT_SCOPES.map(s=>s.id))&&ASSISTANT_SCOPES.every(s=>typeof value[s.id]==='boolean');}

/** Provider output is data, never authority to execute. UI confirmation still owns every write. */
export function parseAssistantResponse(value){
 if(!object(value)||!keys(value,['text','action','quickRequest','quickAt','detail'])||!text(value.text,3000))throw new Error('Câu trả lời chưa đúng định dạng.');
 if(value.action!==undefined&&!validAssistantAction(value.action))throw new Error('Hành động chưa được hỗ trợ.');
 if(value.detail!==undefined&&!validAssistantDetail(value.detail))throw new Error('Chi tiết câu trả lời chưa hợp lệ.');
 if(value.quickRequest!==undefined&&(!text(value.quickRequest,500)||!Number.isSafeInteger(value.quickAt)||value.quickAt<1||value.quickAt>8_640_000_000_000_000))throw new Error('Bản chuẩn bị chưa hợp lệ.');
 return structuredClone(value);
}
export const ASSISTANT_TOOL_CONTRACT=[
 {name:'open_app',effect:'navigation',requiresConfirmation:false,description:'Mở một công cụ được phép; không sửa dữ liệu.',destinations:ASSISTANT_APPS.map(app=>({id:app.id,action:app.action}))},
 {name:'prepare_action',effect:'draft',requiresConfirmation:true,description:'Chuẩn bị bản có thể sửa, chỉ lưu khi người dùng bấm xác nhận.',kinds:['task','note','reminder','shopping','packing','home','bill','writing']},
];

/** Minimal future API envelope. Only selected source facts and a bounded conversation are passed.
 * The caller must obtain separate external-AI consent before transmitting it. This function does not send anything.
 * @param {string} text
 * @param {import('./assistant-types').AssistantContext} context
 * @param {import('./assistant-types').AssistantMessage[]} messages
 * @param {string[]} sourceIds */
export function createAssistantRequest(text,context,messages=[],sourceIds=[]){
 if(!text?.trim()||text.length>500)throw new Error('Tin nhắn cần từ 1 đến 500 ký tự.');
 const selected=new Set(sourceIds.length?sourceIds:context.sources.filter(s=>s.state==='ready').map(s=>s.id));
 const sources=context.sources.filter(s=>selected.has(s.id)&&s.state==='ready').map(({id,title,summary,updatedAt})=>({id,title,summary,updatedAt}));
 const facts=context.facts.filter(f=>selected.has(f.sourceId)&&sources.some(s=>s.id===f.sourceId)).slice(0,16);
 const permitted=new Set(sources.map(s=>s.id));
 const conversation=messages.filter((m,index)=>{
  if(m.role==='assistant')return (!checklistChatContext(messages.slice(0,index+1))||permitted.has('checklist'))&&m.detail&&m.detail.sourceIds.every(id=>permitted.has(id));
  if(m.role!=='user')return false;
  if(m.selectedChoice===undefined)return true;
  const parent=messages.find(answer=>answer.role==='assistant'&&answer.id===m.replyTo&&answer.id<m.id);
  const choice=Number.isInteger(m.selectedChoice)&&m.selectedChoice>=0&&m.selectedChoice<=2&&validAssistantDetail(parent?.detail)&&parent.detail.mode==='check'?parent.detail.choices?.[m.selectedChoice]:null;
  return !!choice?.action.recordId&&choice.sourceIds.length===1&&choice.sourceIds[0]===choice.action.appId&&permitted.has(choice.sourceIds[0]);
 }).slice(-8).map(m=>({role:m.role,text:String(m.text).slice(0,1200)}));
 const focused=context.lookup?.focused&&context.lookup.matches.length===1?context.lookup.matches[0].action:undefined;
 const focusFactId=focused?facts.find(fact=>fact.action?.recordId===focused.recordId&&fact.action?.recordKind===focused.recordKind&&fact.action?.appId===focused.appId)?.id:undefined;
 const d=context.daily;
 const checklist=permitted.has('checklist')?checklistChatContext(messages):null;
 const daily=d&&d.sourceIds.every(id=>permitted.has(id))?{phase:d.phase,label:d.label,quiet:d.quiet,slot:d.slot,personal:d.personal,basis:d.basis,sourceIds:d.sourceIds,...(permitted.has('journal')?{mealEaten:d.mealEaten,...(d.eveningPreference?{eveningPreference:d.eveningPreference}:{})}:{}),...(d.countdown&&d.countdown.sourceIds.every(id=>permitted.has(id))?{countdown:d.countdown}:{})}:undefined;
 return {protocol:ASSISTANT_PROTOCOL_VERSION,message:text.trim(),conversation,context:{at:context.at,timeZone:'Asia/Ho_Chi_Minh',day:context.day,time:context.time,sources,facts,...(focusFactId?{focusFactId}:{}),...(daily?{daily}:{}),...(checklist?{checklist:structuredClone(checklist)}:{})},permissions:{externalActions:false,writes:'user_confirmation',externalAiConsentRequired:true},tools:ASSISTANT_TOOL_CONTRACT};
}
