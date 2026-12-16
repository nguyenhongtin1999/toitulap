import {ASSISTANT_SOURCE_OFF_TEXT} from './assistant-engine.mjs';
import {COACH_DATA_TOOLS,cleanCoachSourcesOff} from './coach-data-map.mjs';

/* Mẫu 243: nút nổi trên ô nhắn.
 * “Câu trả lời mới nhất” khi câu trả lời mới nhất nằm dưới vùng đang xem;
 * “Lên đầu câu trả lời” khi đang đọc giữa một câu trả lời dài mà phần đầu đã trôi qua. */
export const COACH_JUMP_PAST_TOP = 160;
/**
 * @param {{top:number,bottom:number}} pane vùng cuộn
 * @param {{id:number,top:number,bottom:number}[]} answers các câu trả lời theo thứ tự
 * @param {number|undefined} latestId
 * @returns {{kind:'latest'|'top',id:number}|null}
 */
export function coachJumpTarget(pane, answers, latestId) {
 if (!pane || !Array.isArray(answers) || !answers.length) return null;
 const latest = answers.find(answer => answer.id === latestId);
 if (latest && latest.top > pane.bottom - 48) return {kind: 'latest', id: latest.id};
 const middle = pane.top + (pane.bottom - pane.top) / 2;
 const reading = answers.find(answer => answer.top < pane.top - COACH_JUMP_PAST_TOP && answer.bottom > middle);
 return reading ? {kind: 'top', id: reading.id} : null;
}

/* Mẫu 244: sửa câu hỏi đã gửi. Câu đã sửa thay câu cũ tại chỗ, câu trả lời ngay sau nó được trả lời lại (replaceCoachTurn). */
/** Câu hỏi nào sửa được: câu bạn tự gõ, không phải câu chọn từ danh sách hay checklist gửi kèm. */
export const coachQuestionEditable = message => !!message && message.role === 'user' && typeof message.text === 'string' && !!message.text.trim() && message.selectedChoice === undefined && !message.checklist;
/** Giờ trả lời câu hỏi đó, để dải “Đang sửa câu hỏi lúc 10:05” nói đúng câu nào. */
export function coachQuestionAt(messages, id) {
 const index = Array.isArray(messages) ? messages.findIndex(message => message.id === id && message.role === 'user') : -1;
 if (index < 0) return null;
 const answer = messages.slice(index + 1).find(message => message.role === 'assistant');
 const at = Number(answer?.detail?.at);
 return Number.isFinite(at) && at > 0 ? at : null;
}

/* Mẫu 254: khi chưa xem được dữ liệu. */
/** Nguồn đang tắt khiến câu trả lời chỉ nói chung; null nếu không phải trường hợp này hoặc nguồn đã bật lại. */
export function coachBlockedSource(message, context) {
 if (!message || message.role !== 'assistant' || typeof message.text !== 'string' || !message.text.startsWith(ASSISTANT_SOURCE_OFF_TEXT)) return null;
 const actions = [...(message.detail?.actions || []), ...(message.action ? [message.action] : [])];
 for (const action of actions) {
  const id = action?.appId || action?.destination;
  const tool = COACH_DATA_TOOLS.find(item => item.id === id);
  if (tool && context?.sources?.find(source => source.id === tool.id)?.state === 'disabled') return tool.id;
 }
 return null;
}
/** Câu hỏi ngay trước câu trả lời, để hỏi lại sau khi bật nguồn; null nếu không hỏi lại nguyên văn được. */
export function coachQuestionBefore(messages, answerId) {
 const index = Array.isArray(messages) ? messages.findIndex(message => message.id === answerId) : -1;
 const question = index > 0 ? messages[index - 1] : null;
 return question && coachQuestionEditable(question) && !question.tool && !question.attachments?.length ? question.text.trim() : null;
}
/**
 * Chỉ cho Cò Vàng xem đúng một công cụ. Nếu cả nhóm đang tắt thì bật nhóm nhưng giữ tắt các công cụ khác trong nhóm,
 * để không mở thêm dữ liệu bạn chưa đồng ý.
 * @param {{preferences:Record<string,boolean>,sourcesOff?:string[]}} settings preferences là giá trị đang áp dụng (đã có mặc định)
 */
export function coachAllowSource(settings, id) {
 const tool = COACH_DATA_TOOLS.find(item => item.id === id);
 if (!tool) return null;
 const preferences = {...(settings?.preferences || {})};
 let sourcesOff = cleanCoachSourcesOff(settings?.sourcesOff);
 if (!preferences[tool.scope]) {
  preferences[tool.scope] = true;
  sourcesOff = [...new Set([...sourcesOff, ...COACH_DATA_TOOLS.filter(item => item.scope === tool.scope && item.id !== tool.id).map(item => item.id)])];
 }
 return {preferences, sourcesOff: sourcesOff.filter(value => value !== tool.id)};
}
