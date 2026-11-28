import {foldText} from './everyday-math.mjs';
import {validAssistantDetail,validAssistantAction} from './assistant-protocol.mjs';
import {assistantRecordQuery} from './assistant-records.mjs';

const recordNouns={task:'việc',reminder:'lời nhắc',meal:'bữa',pantry:'nguyên liệu',packing:'món đồ',paper:'giấy tờ',payment:'khoản chi'};

/** A choice belongs to one answer in the current conversation. The index carries
 * no authority by itself: resolve the original, validated record action again. */
export function assistantRecordSelection(messages=[],messageId,index){
 if(!Number.isSafeInteger(messageId)||!Number.isInteger(index)||index<0||index>2)return null;
 const parent=messages.find(message=>message.id===messageId&&message.role==='assistant');
 if(!validAssistantDetail(parent?.detail)||parent.detail.mode!=='check'||parent.quickRequest)return null;
 const choice=parent.detail.choices?.[index],action=choice?.action,noun=recordNouns[action?.recordKind];
 if(!noun||!validAssistantAction(action)||!action.recordId||choice.sourceIds.length!==1||choice.sourceIds[0]!==action.appId)return null;
 const name=choice.title.replace(/[“”"‘’']/g,' ').replace(/\s+/g,' ').trim();
 let query='Xem '+noun+' "'+name+'"';
 // The actual ID stays mandatory, including when a title is just “Hôm nay”.
 if(!assistantRecordQuery(query))query='Xem '+noun+' "Mục được chọn"';
 return {choice,query,record:action};
}

// Deliberately bounded follow-ups, not a claim of general language understanding.
// A new, explicit topic never inherits the previous topic.
export function assistantFollowUpKind(text){
 const q=foldText(String(text)).replace(/[.!?…]+/g,'').trim();
 if(/^(?:vay )?(?:buoc tiep theo(?: la gi)?|lam gi tiep|tiep tuc(?: viec nay)?|chia nho(?: hon| viec nay)?|mot buoc thoi)$/.test(q))return 'next';
 if(/^(?:vi sao|tai sao)(?: chon viec nay| lai chon viec nay| goi y nay| vay)?$/.test(q))return 'why';
 if(/^(?:cap nhat lai|cap nhat du lieu|xem lai du lieu|ra lai du lieu)$/.test(q))return 'refresh';
 if(/^(?:ngan hon|ngan gon hon|gon hon|noi ngan gon|rut gon|nhe hon)$/.test(q))return 'short';
 if(/^(?:toi muon )?(?:mang di|de mang|de mang di|mang theo)$/.test(q))return 'carry';
 if(/^(?:toi muon )?ngoi an$/.test(q))return 'sit';
 if(/^(?:toi )?(?:khong nau|khong muon nau|mua san)$/.test(q))return 'buy';
 return null;
}

/** Only the supplied current conversation/branch is consulted. No global memory,
 * saved drafts, other threads or raw diary entries are read.
 * @param {import('./assistant-types').AssistantMessage[]} messages */
export function assistantThreadContext(messages=[]){
 const end=messages.findLastIndex(message=>message.role==='assistant'&&message.id!==1);
 const previous=messages[end];
 if(!previous||!validAssistantDetail(previous.detail))return null;
 // Walk only earlier answers in this conversation. A persisted parent keeps a
 // follow-up on an older answer's topic even after it is appended at the end.
 let cursor=end,topic=null,choice,selected;
 while(cursor>=0){
  const userIndex=messages.findLastIndex((message,index)=>index<cursor&&message.role==='user');
  if(userIndex<0)break;
  const user=messages[userIndex],kind=assistantFollowUpKind(user.text);
  if(!kind){
   selected=assistantRecordSelection(messages.slice(0,userIndex),user.replyTo,user.selectedChoice);
   if(user.selectedChoice!==undefined&&!selected)return null;
   topic=selected?.query||user.text.trim().slice(0,500);break;
  }
  if(choice===undefined&&['carry','sit','buy'].includes(kind))choice=kind;
  const parent=messages.findLastIndex((message,index)=>index<userIndex&&message.role==='assistant'&&message.id!==1&&(user.replyTo===undefined||message.id===user.replyTo));
  if(parent<0||!validAssistantDetail(messages[parent].detail))break;
  cursor=parent;
 }
 if(!topic)return null;
 const actions=[...(previous.detail?.actions||[]),...(previous.action?[previous.action]:[]),...(previous.detail?.choices?.length===1?[previous.detail.choices[0].action]:[])];
 const record=actions.find(action=>validAssistantAction(action)&&action.recordId)||selected?.record;
 const focus=actions.find(action=>validAssistantAction(action)&&action.recordKind==='task')||(record?.recordKind==='task'?record:undefined);
 return {previous,topic,focus,record,choice};
}

/** Clicking a follow-up under an older answer follows THAT answer's branch. */
export function assistantMessageBranch(messages=[],messageId){
 if(messageId===undefined)return messages;
 const index=messages.findIndex(message=>message.id===messageId&&message.role==='assistant');
 return index<0?[]:messages.slice(0,index+1);
}
