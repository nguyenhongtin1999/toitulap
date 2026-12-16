/** Mẫu 212 "Đang trả lời": câu trả lời mới hiện sau một thẻ ngắn cho biết Cò Vàng đang xem nguồn nào.
 * Câu trả lời được tạo ngay trong app, nên thẻ chỉ diễn lại các nguồn mà câu trả lời đã dùng,
 * mỗi nguồn một nhịp ngắn, tổng cộng khoảng một giây. Không áp dụng cho câu trả lời cũ, sự cố,
 * hoặc khi máy bật giảm chuyển động. */
export const COACH_REVEAL_STEP_MS = 320;
export const COACH_REVEAL_MAX_SOURCES = 3;
export const COACH_REVEAL_FRESH_MS = 2500;

/** Số nhịp trước khi hiện câu trả lời: một nhịp cho mỗi nguồn và một nhịp “Xong” cuối; ít nhất hai nhịp. */
export const coachRevealSteps = count => Math.max(2, Math.min(Math.max(0, Math.floor(Number(count) || 0)), COACH_REVEAL_MAX_SOURCES) + 1);

/** @returns {'done'|'reading'|'waiting'} */
export const coachRevealRowState = (index, step) => index < step ? 'done' : index === step ? 'reading' : 'waiting';

/** Chỉ câu trả lời vừa tạo mới được diễn lại; câu mở lại từ lịch sử hiện ngay. */
export function coachRevealFresh(message, now) {
 if (!message || message.role !== 'assistant') return false;
 const at = Number(message.detail?.at ?? message.id);
 return Number.isFinite(at) && now - at > -1000 && now - at < COACH_REVEAL_FRESH_MS;
}

/** “Đã xem Việc và Lịch”; từ bốn nguồn trở lên gộp phần còn lại. */
export function coachSeenLabel(titles = []) {
 const list = [...new Set(titles.filter(title => typeof title === 'string' && title.trim()))];
 if (!list.length) return '';
 const shown = list.length > 3 ? [...list.slice(0, 2), (list.length - 2) + ' nguồn khác'] : list;
 return 'Đã xem ' + (shown.length === 1 ? shown[0] : shown.slice(0, -1).join(', ') + ' và ' + shown.at(-1));
}
