// Ví · Các ô công cụ ở cuối trang chính: trang nào là ô lớn, trang nào là ô nhỏ, và dòng tình trạng trên sáu ô lớn. Chỉ đếm những gì người dùng đã ghi;
// trang chưa ghi gì thì nói ngắn trang ấy để làm gì, không hiện số 0.
import type { LifeItem } from './life-spaces.ts';

/** Sáu trang hay mở. Hàng đầu là ba trang không có ở thanh dưới. */
export const MAIN_TOOLS = ['budget', 'cash', 'recurring', 'ledger', 'bill', 'fund'] as const;
/** Mười hai trang còn lại, trang cùng việc đứng cạnh nhau. Sáu và mười hai chia hết cho hai, ba và bốn nên máy nào hàng cuối cũng đủ ô. */
export const MORE_TOOLS = ['debt', 'group', 'saving', 'wealth', 'sidejob', 'tax', 'event', 'tet', 'outing', 'compare', 'small', 'learn'] as const;
export type MainTool = (typeof MAIN_TOOLS)[number];

/** Khoản lặp lại còn đang chạy ở trang Hóa đơn & định kỳ: hóa đơn, đăng ký chưa huỷ, trả góp chưa xong, thẻ tín dụng. */
export const regularCount = (items: readonly LifeItem[]) => items.filter(({ kind, data }) => kind === 'bill' || kind === 'ccard' || kind === 'sub' && data.status !== 'cancelled' || kind === 'installment' && Number(data.paidPeriods) < Number(data.periods)).length;

/** `more` là phần nói thêm, chỗ hẹp thì ẩn đi mà câu vẫn đủ nghĩa. `alert`: có việc cần xem lại. */
export type ToolLine = { text: string; more?: string; alert?: true };
export type ToolCounts = {
  /** Khoản cần dành chưa trả trong Kỳ này. */ reserves: number; /** Đang có kế hoạch kỳ. */ planned: boolean;
  /** Khoản sắp thu, sắp chi chưa xong ở Dòng tiền. */ waiting: number; /** Dự tính có ngày không đủ tiền. */ short: boolean;
  regular: number; /** Khoản chi đã ghi tháng này. */ spent: number;
  /** Hóa đơn đang chia. */ dishes: number; people: number;
  /** Phần trăm mục tiêu quỹ; chưa đặt mục tiêu thì null. */ progress: number | null; /** Số lần ghi quỹ. */ saved: number;
};
/** Một dòng trong ô dài tối đa chừng này chữ; số lớn làm câu dài hơn thì bỏ phần nói thêm. */
const ROOM = 14, line = (text: string, more: string): ToolLine => text.length + more.length <= ROOM ? { text, more } : { text };
export const toolLines = (n: ToolCounts): Record<MainTool, ToolLine> => ({
  budget: n.reserves ? line(`${n.reserves} khoản`, ' dành') : { text: n.planned ? 'Đang có kỳ' : 'Chia sáu hũ' },
  cash: n.short ? { text: 'Có ngày thiếu', alert: true } : n.waiting ? line(`${n.waiting} khoản`, ' chờ') : { text: 'Lịch thu, chi' },
  recurring: n.regular ? line(`${n.regular} khoản`, ' mỗi kỳ') : { text: 'Nhắc hạn trả' },
  ledger: n.spent ? line(`${n.spent} khoản`, ' chi') : { text: 'Ghi thu, chi' },
  bill: n.dishes ? line(`${n.dishes} món`, `, ${n.people} người`) : { text: 'Chia hóa đơn' },
  fund: { text: n.progress !== null ? `Đạt ${n.progress}%` : n.saved ? `${n.saved} lần ghi` : 'Để dành dần' },
});
