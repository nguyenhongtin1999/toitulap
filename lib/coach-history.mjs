import {validAssistantAction,validAssistantDetail,validAssistantPreferences} from './assistant-protocol.mjs';
import {assistantOutlineLines} from './assistant-plans.mjs';
import {validCoachAttachments} from './coach-attachments.mjs';
import {COACH_QUICK_TOOL_IDS} from './coach-quick-tools.mjs';
import {cleanCoachSourcesOff,validCoachSourcesOff} from './coach-data-map.mjs';
import {validCoachDefaultMode} from './coach-mode-guide.mjs';
import {validChecklistChatAttachment,checklistChatContext,checklistChatIntro} from './checklist-chat.mjs';
export const COACH_HISTORY_KEY = 'ttl-os-coach-history-v1';
export const COACH_WELCOME = 'Chọn một chuyện đang vướng, hoặc nhắn một câu. Mình giúp xem dữ liệu liên quan, chốt một hướng và chuẩn bị bước tiếp theo.';
export const COACH_HISTORY_LIMIT = 20;
export const COACH_HISTORY_MAX_CHARS = 120_000;
export const COACH_MESSAGE_LIMIT = 100;
/** How much of each answer Cò Vàng shows first. Presentation only; the answer itself is unchanged. */
export const COACH_ANSWER_LENGTHS = ['short','medium','long'];
const PREVIOUS_WELCOME = 'Bạn đang vướng việc gì? Nói một câu thôi, tôi sẽ tìm bước nhỏ nhất có thể làm ngay.';
const blank = () => ({conversations:[],activeId:null,drafts:{}});
const plain = value => value !== null && typeof value === 'object' && !Array.isArray(value);

export function coachConversationTitle(messages) {
 const checklist=messages.find(message=>message.role==='user'&&validChecklistChatAttachment(message.checklist))?.checklist;
 if(checklist)return checklist.title.length>52?checklist.title.slice(0,52).trimEnd()+'…':checklist.title;
 const first = messages.find(message => message.role === 'user')?.text?.replace(/\s+/g,' ').trim() || 'Cuộc trò chuyện';
 return first.length > 52 ? `${first.slice(0,52).trimEnd()}…` : first;
}

export function validCoachHistoryRecord(record) {
 if(!plain(record) || !Array.isArray(record.conversations) || record.conversations.length > COACH_HISTORY_LIMIT || !plain(record.drafts)) return false;
 if(record.preferences!==undefined&&!validAssistantPreferences(record.preferences))return false;
 if(record.answerLength!==undefined&&!COACH_ANSWER_LENGTHS.includes(record.answerLength))return false;
 if(record.sourcesOff!==undefined&&!validCoachSourcesOff(record.sourcesOff))return false;
 if(record.defaultMode!==undefined&&!validCoachDefaultMode(record.defaultMode))return false;
 if(record.activeId !== null && typeof record.activeId !== 'string') return false;
 const ids = new Set();
 for(const thread of record.conversations) {
  if(!plain(thread) || typeof thread.id !== 'string' || !/^[\w-]{1,80}$/.test(thread.id) || ids.has(thread.id) || !Number.isSafeInteger(thread.updatedAt) || thread.updatedAt < 0 || !Array.isArray(thread.messages) || !thread.messages.length || thread.messages.length > COACH_MESSAGE_LIMIT) return false;
  ids.add(thread.id);
  if(thread.name!==undefined&&!validCoachThreadName(thread.name))return false;
  if(thread.pinnedAt!==undefined&&(!Number.isSafeInteger(thread.pinnedAt)||thread.pinnedAt<1))return false;
  for(const message of thread.messages) {
   if(!plain(message) || !Number.isSafeInteger(message.id) || message.id < 1 || !['assistant','user'].includes(message.role) || typeof message.text !== 'string' || message.text.length > 3000) return false;
   if(message.replyTo!==undefined&&(message.role!=='user'||!Number.isSafeInteger(message.replyTo)||message.replyTo<2||message.replyTo>=message.id))return false;
   if(message.selectedChoice!==undefined&&(message.role!=='user'||message.replyTo===undefined||!Number.isInteger(message.selectedChoice)||message.selectedChoice<0||message.selectedChoice>2))return false;
   if(message.action !== undefined && (!plain(message.action) || typeof message.action.label !== 'string' || message.action.label.length > 100)) return false;
   if(message.quickRequest !== undefined && (message.role !== 'assistant' || typeof message.quickRequest !== 'string' || message.quickRequest.length > 500 || !Number.isSafeInteger(message.quickAt) || message.quickAt < 1)) return false;
   if(message.detail!==undefined&&(message.role!=='assistant'||!validAssistantDetail(message.detail)))return false;
   if(message.liked!==undefined&&(message.role!=='assistant'||message.liked!==true))return false;
   if(message.checklist!==undefined&&(message.role!=='user'||!validChecklistChatAttachment(message.checklist)))return false;
   if(message.attachments!==undefined&&(message.role!=='user'||!validCoachAttachments(message.attachments)))return false;
   if(message.tool!==undefined&&(message.role!=='user'||!COACH_QUICK_TOOL_IDS.includes(message.tool)))return false;
   if(message.edited!==undefined&&(message.role!=='user'||message.edited!==true))return false;
   if(message.quote!==undefined&&(message.role!=='user'||typeof message.quote!=='string'||!message.quote.trim()||message.quote.length>COACH_QUOTE_MAX))return false;
  }
 }
 if(record.activeId !== null && !ids.has(record.activeId)) return false;
 for(const [key,value] of Object.entries(record.drafts)) if((key !== 'new' && !ids.has(key)) || typeof value !== 'string' || value.length > 500) return false;
 return JSON.stringify(record).length <= COACH_HISTORY_MAX_CHARS;
}

function retainMessages(values){
 const recent=values.slice(-COACH_MESSAGE_LIMIT),anchor=values.find(message=>message.role==='user'&&validChecklistChatAttachment(message.checklist));
 return anchor&&!recent.includes(anchor)?[anchor,...recent.slice(-(COACH_MESSAGE_LIMIT-1))]:recent;
}

function cleanMessages(values, validApp) {
 if(!Array.isArray(values)) return [];
 return retainMessages(values.filter(value => plain(value) && Number.isSafeInteger(value.id) && value.id > 0 && ['assistant','user'].includes(value.role) && typeof value.text === 'string')).map(value => {
  const message = {id:value.id,role:value.role,text:value.id===1 && value.role==='assistant' && value.text===PREVIOUS_WELCOME ? COACH_WELCOME : value.text.slice(0,3000)};
  if(value.role==='user'&&Number.isSafeInteger(value.replyTo)&&value.replyTo>1&&value.replyTo<value.id)message.replyTo=value.replyTo;
  if(message.replyTo!==undefined&&Number.isInteger(value.selectedChoice)&&value.selectedChoice>=0&&value.selectedChoice<=2)message.selectedChoice=value.selectedChoice;
  if(value.role==='assistant' && validAssistantAction(value.action) && (!value.action.appId || validApp(value.action.appId))) {
   message.action=structuredClone(value.action);
  } else if(value.role==='assistant' && plain(value.action) && typeof value.action.label==='string' && (!value.action.appId || validApp(value.action.appId))) {
   message.action = {label:value.action.label.slice(0,100),...(typeof value.action.appId==='string'?{appId:value.action.appId}:{}),...(typeof value.action.incidentId==='string'?{incidentId:value.action.incidentId.slice(0,80)}:{}),...(typeof value.action.variant==='string'?{variant:value.action.variant.slice(0,40)}:{})};
  }
  if(value.role==='assistant' && typeof value.quickRequest==='string' && Number.isSafeInteger(value.quickAt) && value.quickAt > 0) {
   message.quickRequest=value.quickRequest.slice(0,500);message.quickAt=value.quickAt;
  }
  if(value.role==='assistant'&&validAssistantDetail(value.detail))message.detail=structuredClone(value.detail);
  if(value.role==='assistant'&&value.liked===true)message.liked=true;
  if(value.role==='user'&&validChecklistChatAttachment(value.checklist))message.checklist=structuredClone(value.checklist);
  if(value.role==='user'&&validCoachAttachments(value.attachments))message.attachments=structuredClone(value.attachments);
  if(value.role==='user'&&COACH_QUICK_TOOL_IDS.includes(value.tool))message.tool=value.tool;
  if(value.role==='user'&&value.edited===true)message.edited=true;
  if(value.role==='user'&&typeof value.quote==='string'&&value.quote.trim()&&value.quote.length<=COACH_QUOTE_MAX)message.quote=value.quote;
  return message;
 });
}

export function restoreCoachHistory(raw,legacy={},validApp=id=>true) {
 if(typeof raw==='string') {
  try {
   const stored=JSON.parse(raw);
   if(plain(stored) && Array.isArray(stored.conversations)) {
    const seen=new Set();
    const conversations=stored.conversations.slice(0,COACH_HISTORY_LIMIT).filter(item => plain(item) && typeof item.id==='string' && /^[\w-]{1,80}$/.test(item.id) && !seen.has(item.id) && Array.isArray(item.messages) && (seen.add(item.id),true)).map(item => ({id:item.id,updatedAt:Number.isSafeInteger(item.updatedAt)&&item.updatedAt>=0?item.updatedAt:0,messages:cleanMessages(item.messages,validApp),...(validCoachThreadName(item.name)?{name:item.name}:{}),...(Number.isSafeInteger(item.pinnedAt)&&item.pinnedAt>0?{pinnedAt:item.pinnedAt}:{})})).filter(item => item.messages.some(message => message.role==='user')).sort((a,b)=>b.updatedAt-a.updatedAt);
    const activeId=stored.activeId===null?null:conversations.some(item=>item.id===stored.activeId)?stored.activeId:conversations[0]?.id??null;
    const drafts={};if(plain(stored.drafts))for(const [key,value] of Object.entries(stored.drafts))if((key==='new'||conversations.some(item=>item.id===key))&&typeof value==='string')drafts[key]=value.slice(0,500);
    const result={conversations,activeId,drafts,...(validAssistantPreferences(stored.preferences)?{preferences:stored.preferences}:{}),...(COACH_ANSWER_LENGTHS.includes(stored.answerLength)?{answerLength:stored.answerLength}:{}),...(Array.isArray(stored.sourcesOff)?{sourcesOff:cleanCoachSourcesOff(stored.sourcesOff)}:{}),...(validCoachDefaultMode(stored.defaultMode)?{defaultMode:stored.defaultMode}:{})};
    if(validCoachHistoryRecord(result))return result;
   }
  } catch { /* Recover from the previous single-conversation format below. */ }
 }
 const messages=cleanMessages(legacy.coachMessages,validApp);
 const first=messages.find(message=>message.role==='user');
 const conversations=first?[{id:`legacy-${first.id}`,updatedAt:Math.max(0,messages.at(-1)?.id||first.id),messages}]:[];
 const draft=(typeof legacy.coachChatDraft==='string'&&legacy.coachChatDraft.trim()?legacy.coachChatDraft:legacy.coachInput)||'';
 const result={conversations,activeId:conversations[0]?.id??null,drafts:draft?{[conversations[0]?.id??'new']:String(draft).slice(0,500)}:{}};
 // An older single chat can be larger than the new account record. Keep its first
 // prompt (the title) and the latest turns instead of discarding the whole chat.
 while(conversations.length && !validCoachHistoryRecord(result) && conversations[0].messages.length>2) {
  const index=conversations[0].messages.findIndex((message,position)=>position>0 && message!==first);
  if(index<0) break;
  conversations[0].messages.splice(index,1);
 }
 return validCoachHistoryRecord(result)?result:blank();
}

/* Vào lại ứng dụng: Trợ lý mở ở màn bắt đầu thay vì cuộc trò chuyện lần trước.
 * Các cuộc trò chuyện, chữ đang soạn dở và cài đặt vẫn giữ nguyên trong Lịch sử. */
export const COACH_RETURN_AFTER_MS = 15*60*1000;
export const coachHistoryAtStart = history => history.activeId===null?history:{...history,activeId:null};
/** Ứng dụng chạy nền từ 15 phút trở lên rồi mở lại được tính như vào lại ứng dụng. */
export const coachReturnedAfterAway = (hiddenAt,visibleAt) => Number.isFinite(hiddenAt)&&Number.isFinite(visibleAt)&&visibleAt-hiddenAt>=COACH_RETURN_AFTER_MS;

export function appendCoachTurn(history,threadId,user,answer,at) {
 const existing=history.conversations.find(item=>item.id===threadId);
 const intro={id:1,role:'assistant',text:COACH_WELCOME};
 const updated={...(existing||{}),id:threadId,updatedAt:at,messages:retainMessages([...(existing?.messages||[intro]),user,answer])};
 const conversations=[updated,...history.conversations.filter(item=>item.id!==threadId)];
 return {...history,conversations,activeId:threadId,drafts:{...history.drafts,[history.activeId??'new']:''}};
}

/** Mẫu 263: đoạn trích từ câu trả lời đi kèm câu hỏi, tối đa 160 ký tự cộng dấu “…”. */
export const COACH_QUOTE_MAX=161;
/** Gọn đoạn chữ đã chọn: một dòng, không quá 160 ký tự. */
export const cleanCoachQuote=value=>{const text=String(value||'').normalize('NFC').replace(/\s+/g,' ').trim();return text.length>160?text.slice(0,160).trimEnd()+'…':text;};

/** Mẫu 244: Sửa rồi hỏi lại thay đúng câu hỏi đó và câu trả lời ngay sau nó, tại chỗ.
 * Các lượt sau vẫn giữ nguyên. Trả về null nếu không thay tại chỗ được (khi đó trang hỏi như câu mới). */
export function replaceCoachTurn(history,threadId,user,answer,at) {
 const thread=history.conversations.find(item=>item.id===threadId);
 const index=thread?thread.messages.findIndex(message=>message.id===user.id&&message.role==='user'):-1;
 if(!thread||index<0||thread.messages[index+1]?.role!=='assistant'||thread.messages[index+1].id!==answer.id)return null;
 const messages=thread.messages.map((message,position)=>position===index?user:position===index+1?answer:message);
 const updated={...thread,updatedAt:at,messages};
 return {...history,conversations:[updated,...history.conversations.filter(item=>item.id!==threadId)],activeId:threadId,drafts:{...history.drafts,[threadId]:''}};
}

/** Handoff is atomic: retain other conversations and unsent drafts, and refuse an overfull record. */
export function openChecklistChat(history,attachment,at,messageId=at){
 if(!validChecklistChatAttachment(attachment)||!Number.isSafeInteger(at)||at<1||!Number.isSafeInteger(messageId)||messageId<2)return {error:'invalid'};
 const key=JSON.stringify(attachment),existing=history.conversations.find(thread=>JSON.stringify(checklistChatContext(thread.messages))===key);
 if(existing){
  const next={...history,activeId:existing.id};
  return validCoachHistoryRecord(next)?{history:next,answerId:existing.messages.findLast(message=>message.role==='assistant')?.id}:{error:'capacity'};
 }
 const threadId='coach-checklist-'+messageId;
 if(history.conversations.length>=COACH_HISTORY_LIMIT||history.conversations.some(thread=>thread.id===threadId))return {error:'capacity'};
 const user={id:messageId,role:'user',text:'Cùng tôi tiếp tục từ checklist “'+attachment.title+'”.',checklist:structuredClone(attachment)};
 const answer={id:messageId+1,role:'assistant',...checklistChatIntro(attachment,at)};
 const next={...history,activeId:threadId,conversations:[{id:threadId,updatedAt:at,messages:[user,answer]},...history.conversations],drafts:{...history.drafts}};
 return validCoachHistoryRecord(next)?{history:next,answerId:answer.id}:{error:'capacity'};
}

/** Marks or unmarks one answer as helpful. Only assistant answers can be marked. */
export function toggleCoachLike(history,threadId,messageId) {
 const thread=history.conversations.find(item=>item.id===threadId);
 if(!thread||!thread.messages.some(message=>message.id===messageId&&message.role==='assistant'))return history;
 const messages=thread.messages.map(message=>{if(message.id!==messageId)return message;const {liked,...rest}=message;return liked?rest:{...rest,liked:true};});
 return {...history,conversations:history.conversations.map(item=>item.id===threadId?{...item,messages}:item)};
}

export function removeCoachConversation(history,threadId) {
 const conversations=history.conversations.filter(item=>item.id!==threadId);
 const drafts={...history.drafts};delete drafts[threadId];
 return {...history,conversations,activeId:history.activeId===threadId?null:history.activeId,drafts};
}

/** Tên tự đặt cho một cuộc trò chuyện (mẫu 179): 1–60 ký tự, không xuống dòng. */
export const COACH_THREAD_NAME_MAX = 60;
export const cleanCoachThreadName = value => String(value??'').normalize('NFC').replace(/\s+/g,' ').trim().slice(0,COACH_THREAD_NAME_MAX).trim();
export const validCoachThreadName = value => typeof value==='string'&&value.length>0&&value===cleanCoachThreadName(value);
/** Tên hiện trong lịch sử: tên bạn đặt, nếu không có thì câu hỏi đầu tiên. */
export const coachThreadTitle = thread => (validCoachThreadName(thread?.name)?thread.name:coachConversationTitle(thread?.messages||[]));

/** Ghim lên đầu (mẫu 175). Ghim mới nhất đứng trước; bỏ ghim trả cuộc về đúng ngày của nó. */
export function pinCoachConversation(history,threadId,pinned,at) {
 if(!history.conversations.some(item=>item.id===threadId))return history;
 return {...history,conversations:history.conversations.map(item=>{
  if(item.id!==threadId)return item;
  if(pinned)return {...item,pinnedAt:Math.max(1,Math.trunc(at))};
  const {pinnedAt:_,...rest}=item;return rest;
 })};
}

/** Đổi tên (mẫu 179). Để trống thì quay về tên tự động; chỉ đổi tên, không đổi nội dung. */
export function renameCoachConversation(history,threadId,name) {
 const clean=cleanCoachThreadName(name);
 return {...history,conversations:history.conversations.map(item=>{
  if(item.id!==threadId)return item;
  const {name:_,...rest}=item;
  return clean&&clean!==coachConversationTitle(item.messages)?{...rest,name:clean}:rest;
 })};
}

export const COACH_OLD_DAYS = 30;
/** Các cuộc cũ hơn 30 ngày, không tính cuộc đã ghim và cuộc đang mở (mẫu 194). */
export const oldCoachConversations = (history,at,days=COACH_OLD_DAYS) => history.conversations.filter(item=>!item.pinnedAt&&item.id!==history.activeId&&at-item.updatedAt>days*24*60*60*1000);
export function removeOldCoachConversations(history,at,days=COACH_OLD_DAYS) {
 const old=new Set(oldCoachConversations(history,at,days).map(item=>item.id));
 const drafts={...history.drafts};for(const id of old)delete drafts[id];
 return {history:{...history,conversations:history.conversations.filter(item=>!old.has(item.id)),drafts},removed:old.size};
}
/** Xóa toàn bộ cuộc trò chuyện; giữ các cài đặt (cách mặc định, độ dài, dữ liệu được phép dùng). */
export function clearCoachHistory(history) {
 const {conversations:_,activeId:__,drafts:___,...settings}=history;
 return {...settings,conversations:[],activeId:null,drafts:{}};
}

const two=value=>String(value).padStart(2,'0');
const stamp=timestamp=>{const date=new Date(timestamp+7*60*60*1000);return two(date.getUTCDate())+'/'+two(date.getUTCMonth()+1)+'/'+date.getUTCFullYear()+' '+two(date.getUTCHours())+':'+two(date.getUTCMinutes());};
/** Nội dung một cuộc dạng chữ, để sao chép hoặc tải bản sao. Không gồm lời chào mở đầu. */
export function coachConversationText(thread) {
 const lines=[coachThreadTitle(thread)+' ('+stamp(thread.updatedAt)+')'];
 for(const message of thread.messages){
  if(message.id===1)continue;
  if(message.role==='user'){lines.push('','Bạn: '+(message.quote?'(về “'+message.quote+'”) ':'')+(message.checklist?.title||message.text));continue;}
  lines.push('','Cò Vàng: '+[message.detail?.title,message.text].filter(Boolean).join('\n'));
  for(const step of message.detail?.steps||[])lines.push('- '+step);
  for(const choice of message.detail?.choices||[])lines.push('- '+choice.title+': '+choice.note);
  const compare=message.detail?.compare;
  if(compare)compare.columns.forEach((column,index)=>lines.push('- '+column.title+(column.note?' ('+column.note+')':'')+': '+compare.rows.map(row=>row.label+' '+row.cells[index]).join('; ')));
  if(message.detail?.outline)lines.push(...assistantOutlineLines(message.detail.outline));
 }
 return lines.join('\n');
}
/** Bản sao toàn bộ lịch sử (mẫu 194), cuộc đã ghim trước, rồi mới nhất trước. */
export function coachHistoryText(history,at) {
 const list=[...history.conversations].sort((a,b)=>(b.pinnedAt||0)-(a.pinnedAt||0)||b.updatedAt-a.updatedAt);
 return ['Lịch sử trò chuyện Cò Vàng','Tải lúc '+stamp(at)+' · '+list.length+' cuộc trò chuyện',...list.map(thread=>'\n────────\n\n'+coachConversationText(thread))].join('\n');
}
