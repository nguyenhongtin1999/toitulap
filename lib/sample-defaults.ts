// Trước đây app điền sẵn vài thứ như thể người dùng đã ghi: một tin nhắn mẫu nằm trong Bản nháp, món “Chìa khóa” đã
// đánh dấu trong túi sáng mai, quy ước “Giờ yên lặng” đã ghi nhận. Người mới giờ bắt đầu trống; dữ liệu cũ còn đúng bằng
// nội dung mẫu thì coi như chưa ghi. Người dùng đã sửa một chữ hay chọn thêm một món thì giữ nguyên.
import type { Writing } from './life-tools.ts';

export const MESSAGE_PRESETS: Record<string, string> = {
  roommate:
    "Mình nhắn để thống nhất trước: tối nay mình cần nghỉ sớm, nên nhờ bạn giữ âm lượng nhỏ sau 23 giờ nhé. Nếu bạn cần dùng không gian chung, mình cùng chọn một khung giờ phù hợp hơn.",
  landlord:
    "Anh/chị ơi, em báo tình trạng vòi nước trong phòng đang rò từ tối nay. Em đã khóa bớt van để tránh lãng phí. Anh/chị cho em xin thời gian dự kiến kiểm tra hoặc người phụ trách sửa giúp em nhé.",
  work:
    "Em báo sớm để anh/chị sắp xếp: thứ Sáu em cần đổi ca. Em có thể bù vào chiều thứ Bảy hoặc nhận phần việc cần hoàn tất trước. Anh/chị xem giúp em phương án nào phù hợp ạ.",
  decline:
    "Cảm ơn bạn đã rủ. Lần này mình không tham gia được nên xin phép từ chối sớm để bạn chủ động sắp xếp. Khi có dịp phù hợp hơn mình sẽ chủ động nhắn nhé.",
};
const PRESET_TEXTS = new Set(Object.values(MESSAGE_PRESETS));
export const isSampleMessage = (draft: unknown): boolean => typeof draft === 'string' && PRESET_TEXTS.has(draft);

/**
 * Bản ghi Soạn lời chỉ có tin mẫu do app tự chép vào, các ô khác còn trống: đọc như chưa có bản nháp. Chỉ đổi lúc đọc;
 * bản lưu trên máy và trong tài khoản vẫn nguyên cho tới lần người dùng tự lưu.
 */
export function withoutSampleDraft<T>(value: T): T {
  const w = value as Partial<Writing> | null | undefined;
  if (!w || typeof w !== 'object' || !isSampleMessage(w.draft) || w.subject || w.impact || w.when || w.tone !== 'gentle') return value;
  return { ...value, draft: '' };
}

const same = (list: unknown, sample: readonly string[]) => Array.isArray(list) && list.length === sample.length && list.every((v, i) => v === sample[i]);
/** Danh sách soạn đồ đời cũ: chỉ còn đúng món mẫu “Chìa khóa” thì bỏ. */
export const cleanPackChecks = <T extends Record<string, string[]>>(checks: T): T => same(checks['Sáng mai'], ['Chìa khóa']) && Object.entries(checks).every(([key, list]) => key === 'Sáng mai' || !list?.length) ? { ...checks, 'Sáng mai': [] } : checks;
/** Quy ước ở ghép: chỉ còn đúng mục chọn sẵn “Giờ yên lặng” thì bỏ, một lần duy nhất (về sau người dùng tự chọn thì giữ). */
export const cleanAgreements = (list: string[], cleaned: boolean): string[] => !cleaned && same(list, ['quiet']) ? [] : list;
