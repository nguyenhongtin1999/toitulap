/** 3D art for Cò Vàng start tiles and the support-mode pill. Purely decorative
 * (always rendered with alt=""); anything without art falls back to the line icon. */
const ICON_ART = {
 sun:'/wallet-art/compare-v2.webp',lightbulb:'/wallet-art/compare-v2.webp',compass:'/wallet-art/compare-v2.webp',search:'/wallet-art/compare-v2.webp',
 meal:'/fix-art/t-lunchbox.webp',basket:'/fix-art/t-groceries.webp',
 wallet:'/fix-art/t-shared-bill.webp',receipt:'/fix-art/t-shared-bill.webp',
 message:'/writing-art/messages-v1.webp',
 smile:'/fix-art/t-headphones.webp',music:'/fix-art/t-headphones.webp',
 list:'/fix-art/t-goals.webp',check:'/fix-art/t-notepad.webp',
 calendar:'/fix-art/t-calendar.webp',bell:'/fix-art/t-alarm.webp',timer:'/fix-art/t-alarm.webp',
 backpack:'/fix-art/t-backpack.webp',file:'/fix-art/t-documents.webp',house:'/fix-art/t-key.webp',
 shield:'/fix-art/t-safety.webp',users:'/fix-art/t-friends.webp',shirt:'/fix-art/t-shirt.webp',
 history:'/reflect-art/memory-v1.webp',
};
const MODE_ART = {
 help:'/fix-art/t-key.webp',choose:'/wallet-art/compare-v2.webp',prepare:'/fix-art/t-backpack.webp',write:'/writing-art/messages-v1.webp',
 split:'/fix-art/t-planner.webp',check:'/fix-art/t-notepad.webp',review:'/reflect-art/memory-v1.webp',incident:'/fix-art/t-safety.webp',
};

/** @param {string|undefined} icon */
export const coachIconArt = icon => ICON_ART[icon||''] || null;
/** @param {string|undefined} mode */
export const coachModeArt = mode => MODE_ART[mode||''] || null;
export const COACH_ART_FILES = [...new Set([...Object.values(ICON_ART),...Object.values(MODE_ART)])];

/* Mẫu 213: gợi ý hỏi tiếp nằm ngay trên ô nhắn, mỗi gợi ý có một hình 3D theo nội dung câu hỏi.
 * Thứ tự quan trọng: quy tắc cụ thể đứng trước (ví dụ “chia nhỏ” là việc, “chia tiền” là tiền). */
const FOLLOW_UP_ART = [
 [/sự cố|lừa đảo|mất điện thoại|quên chìa|khẩn cấp/, '/fix-art/t-safety.webp'],
 [/soạn đồ|mang theo|túi|du lịch|hành lý/, '/fix-art/t-backpack.webp'],
 [/nhắc|hẹn giờ|báo thức/, '/fix-art/t-alarm.webp'],
 [/lịch/, '/fix-art/t-calendar.webp'],
 [/soạn tin|soạn lời|nhắn|từ chối|xin nghỉ/, '/writing-art/messages-v1.webp'],
 [/bước|việc nào|làm trước|chia nhỏ/, '/fix-art/t-goals.webp'],
 [/tập trung|ôn thi|ôn bài/, '/fix-art/t-course.webp'],
 [/giấy tờ|hồ sơ/, '/fix-art/t-documents.webp'],
 [/chia|tiền|chi tiêu|khoản(?!g)/, '/fix-art/t-shared-bill.webp'],
 [/mua|đi chợ/, '/fix-art/t-groceries.webp'],
 [/(?:^|\s)ăn(?=[\s?.,!]|$)|món|bữa/, '/fix-art/t-lunchbox.webp'],
 [/checklist|danh sách/, '/fix-art/t-notepad.webp'],
 [/đã làm|nhìn lại/, '/reflect-art/memory-v1.webp'],
 [/vì sao|tại sao|so sánh|hay để sau/, '/wallet-art/compare-v2.webp'],
 [/cập nhật|ngắn hơn|chi tiết/, '/fix-art/t-notepad.webp'],
];
/** @param {string} prompt @param {string|undefined} [mode] cách hỗ trợ của câu trả lời, dùng khi không khớp quy tắc nào */
export const coachFollowUpArt = (prompt, mode) => {
 const text = String(prompt||'').normalize('NFC').toLowerCase();
 return FOLLOW_UP_ART.find(([rule]) => rule.test(text))?.[1] || MODE_ART[mode||''] || MODE_ART.help;
};
