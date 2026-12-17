/* Đợt 2 (N5): thu hàng Công cụ, Lịch sử, Riêng tư, Chat mới khi cuộn xuống đọc; cuộn lên thì hiện lại.
 * Hàm thuần để kiểm tra được: mỗi lần cuộn đưa vào vị trí mới, nhận lại trạng thái kế tiếp. */

/** Gần đầu cuộc trò chuyện thì luôn hiện hàng công cụ. */
export const COACH_BAR_SHOW_TOP = 48;
/** Cần cuộn liên tục ít nhất chừng này (điểm) theo một hướng mới đổi trạng thái, tránh giật khi tay rung. */
export const COACH_BAR_STEP = 24;
/** Sau mỗi lần đổi, bỏ qua thay đổi vị trí do chính khung cuộn co giãn gây ra. */
export const COACH_BAR_LOCK_MS = 320;

export const coachBarStart = () => ({hidden: false, acc: 0, last: 0, lockUntil: 0});

/**
 * @param {{hidden:boolean,acc:number,last:number,lockUntil:number}} state
 * @param {{top:number,max:number,now:number,active:boolean}} input active: đang trong một cuộc có tin nhắn
 */
export function coachBarStep(state, {top, max, now, active}) {
 const delta = top - state.last;
 const next = {...state, last: top};
 if (!active || top <= COACH_BAR_SHOW_TOP) return {...next, hidden: false, acc: 0};
 if (now < state.lockUntil) return {...next, acc: 0};
 // Đang ở cuối mà vị trí lùi lại: thường do khung cuộn vừa cao thêm, không phải người dùng cuộn lên.
 if (delta < 0 && top >= max - 2) return {...next, acc: 0};
 const acc = delta > 0 ? Math.max(0, state.acc) + delta : delta < 0 ? Math.min(0, state.acc) + delta : state.acc;
 if (!state.hidden && acc >= COACH_BAR_STEP) return {...next, hidden: true, acc: 0, lockUntil: now + COACH_BAR_LOCK_MS};
 if (state.hidden && acc <= -COACH_BAR_STEP) return {...next, hidden: false, acc: 0, lockUntil: now + COACH_BAR_LOCK_MS};
 return {...next, acc};
}
