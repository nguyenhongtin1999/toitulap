import { APP_LIBRARY_GROUPS } from './app-library.ts';

// Các góc sống của Xem nhanh: mỗi góc là một đồ vật trên mặt bàn, một thẻ trong Tổng quan hôm nay và một dòng trong Tuỳ chỉnh.
// Góc đi theo nhóm của Thư viện ứng dụng, riêng ứng dụng Tâm trạng tách khỏi nhóm "Ghi chép & cảm xúc" thành góc Tâm trạng
// (tách cà phê trên bàn); góc Ghi chép còn ghi nhanh, nhật ký và ký ức. Thư viện ứng dụng vẫn giữ chín nhóm như cũ.
// Khoá của góc là khoá lưu cách ghim, ẩn và sắp xếp; người đã lưu cách sắp xếp từ trước thấy góc Tâm trạng ở cuối.
export type QuickCorner = { key: string; title: string; note: string; ids: readonly string[] };

export const MOOD_CORNER: QuickCorner = { key: 'mood', title: 'Tâm trạng', note: 'Gọi tên cảm xúc, nghỉ một nhịp', ids: ['mood'] };

export const QUICK_CORNERS: readonly QuickCorner[] = APP_LIBRARY_GROUPS.flatMap((group): QuickCorner[] => group.key !== 'notes' ? [group]
  : [{ key: group.key, title: 'Ghi chép & ký ức', note: group.note, ids: group.ids.filter(id => id !== 'mood') }, MOOD_CORNER]);
