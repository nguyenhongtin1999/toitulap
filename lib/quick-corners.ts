import { APP_LIBRARY_GROUPS } from './app-library.ts';

// Các góc sống của Xem nhanh: mỗi góc là một đồ vật trên mặt bàn; góc có thẻ trong Tổng quan hôm nay thì có một dòng trong Tuỳ chỉnh bảng.
// Góc đi theo nhóm của Thư viện ứng dụng, riêng ứng dụng Tâm trạng tách khỏi nhóm "Ghi chép & cảm xúc" thành góc Tâm trạng
// (tách cà phê trên bàn); góc Ghi chép còn ghi nhanh, nhật ký và ký ức. Thư viện ứng dụng vẫn giữ chín nhóm như cũ.
// Góc Tâm trạng chỉ ở trên bàn: không có thẻ trong Tổng quan hôm nay, không có dòng trong Tuỳ chỉnh bảng (không ghim, ẩn hay xếp),
// tách cà phê luôn nằm trên bàn. Khoá của góc là khoá lưu cách ghim, ẩn và sắp xếp; khoá mood trong cách sắp xếp đã lưu được bỏ qua.
export type QuickCorner = { key: string; title: string; note: string; ids: readonly string[] };

export const MOOD_CORNER: QuickCorner = { key: 'mood', title: 'Tâm trạng', note: 'Gọi tên cảm xúc, nghỉ một nhịp', ids: ['mood'] };

export const QUICK_CORNERS: readonly QuickCorner[] = APP_LIBRARY_GROUPS.flatMap((group): QuickCorner[] => group.key !== 'notes' ? [group]
  : [{ key: group.key, title: 'Ghi chép & ký ức', note: group.note, ids: group.ids.filter(id => id !== 'mood') }, MOOD_CORNER]);

/** Góc chỉ có trên mặt bàn và luôn hiện: tách cà phê Tâm trạng. */
export const DESK_ONLY_CORNERS: readonly QuickCorner[] = [MOOD_CORNER];

/** Các góc có thẻ trong Tổng quan hôm nay, theo thứ tự gốc; Tuỳ chỉnh bảng ghim, ẩn và sắp xếp các góc này (ẩn góc thì cất cả đồ vật khỏi bàn). */
export const BOARD_CORNERS: readonly QuickCorner[] = QUICK_CORNERS.filter(corner => !DESK_ONLY_CORNERS.includes(corner));
