import {ASSISTANT_MODES} from './assistant-catalog.mjs';

/**
 * Cách hỗ trợ (mẫu 142): the longer description shown under the eight mode buttons.
 * Each line says what the mode actually changes in this app: the start suggestions
 * it offers and the kind of answer they lead to. Nothing here promises more.
 */
export const COACH_MODE_ABOUT = {
 help:'Cò Vàng xem giờ, lịch và những gì bạn đã ghi để gợi ý điều nên làm lúc này, rồi cùng bạn chọn một hướng bắt đầu.',
 choose:'Cò Vàng đưa ra vài lựa chọn gọn, như bữa ăn hay cách chia tiền, để bạn chốt một cái thay vì nghĩ mãi.',
 prepare:'Cò Vàng gom mốc hẹn, đồ đang soạn và giấy tờ đã ghi để bạn rà một lượt trước khi ra ngoài hoặc đi làm thủ tục.',
 write:'Cò Vàng viết bản nháp tin nhắn, như báo trễ hay nhắn chủ trọ. Bạn sửa lại rồi tự gửi; Cò Vàng không gửi thay bạn.',
 split:'Cò Vàng chọn một việc bạn đang giữ và tìm một bước nhỏ làm được ngay, thay vì cả danh sách dài.',
 check:'Cò Vàng rà Checklist và những gì bạn đã lưu, giúp bạn kiểm tra đủ trước khi đi, quyết định hoặc mua.',
 review:'Cò Vàng tóm tắt hoạt động đã ghi nhận trong ngày và khoản chi cần chú ý. Chỉ dùng điều bạn đã xác nhận.',
 incident:'Cò Vàng mở đúng bước xử lý trong Sự Cố, như khi nghi bị lừa đảo. Nếu có người gặp nguy hiểm, gọi 113 hoặc 115 trước.',
};

/** Sự cố luôn mở được từ bảng, nhưng không đặt làm cách mặc định khi mở chat. */
export const COACH_DEFAULT_MODE_IDS = ASSISTANT_MODES.map(mode => mode.id).filter(id => id !== 'incident');
/** @param {unknown} value */
export const validCoachDefaultMode = value => typeof value === 'string' && COACH_DEFAULT_MODE_IDS.includes(value);
/** @param {unknown} value */
export const coachDefaultMode = value => validCoachDefaultMode(value) ? /** @type {string} */ (value) : 'help';

/**
 * Two example questions for the chosen mode. They are the prompts of that mode's own
 * start suggestions, so tapping one asks something Cò Vàng answers in that mode.
 * @param {{prompt:string}[]} suggestions
 */
export const coachModeExamples = (suggestions, limit = 2) => [...new Set(suggestions.map(item => item.prompt).filter(Boolean))].slice(0, limit);
