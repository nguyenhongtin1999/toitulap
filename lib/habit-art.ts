// Hình 3D của trang Thói quen: chọn theo chữ trong tên người dùng tự đặt, không khớp chữ nào thì dùng hình chung.
// Mỗi hình có hai cỡ trong public/habit-art: <tên>-v1.webp (480px) và <tên>-s-v1.webp (192px, cho ô nhỏ).

export type HabitArt = 'clock' | 'water' | 'book' | 'gym' | 'language' | 'clean' | 'journal' | 'phone-off' | 'sleep' | 'run' | 'calm' | 'cook' | 'fruit'
  | 'teeth' | 'skincare' | 'medicine' | 'plant' | 'call' | 'savings' | 'music' | 'paint' | 'study' | 'loop';
export type QuitArt = 'milk-tea' | 'smoking' | 'late-food' | 'soda' | 'shopping' | 'scrolling' | 'sleep' | 'shield';
export type SceneArt = 'calendar-empty' | 'screen-time';
export type ArtName = HabitArt | QuitArt | SceneArt;

type Rule<T> = readonly [T, readonly string[]];
// Thứ tự là thứ tự ưu tiên: cụm hẹp đứng trước cụm rộng (“rửa mặt” trước “rửa”, “ăn chay” trước “chạy”).
const QUIT: readonly Rule<QuitArt>[] = [
  ['milk-tea', ['trà sữa']],
  ['soda', ['nước ngọt', 'nước có ga', 'nước tăng lực', 'soda', 'coca', 'pepsi']],
  ['shopping', ['mua sắm', 'mua đồ', 'shopping', 'chốt đơn', 'săn sale', 'shopee']],
  ['late-food', ['ăn khuya', 'ăn đêm', 'đồ ăn', 'ăn vặt', 'mì gói', 'mì tôm', 'đồ ngọt']],
  ['smoking', ['thuốc lá', 'hút thuốc', 'vape', 'hút']],
  ['scrolling', ['lướt', 'điện thoại', 'tiktok', 'facebook', 'instagram', 'mạng xã hội', 'game']],
  ['sleep', ['thức khuya', 'ngủ muộn', 'ngủ trễ']],
];
const HABIT: readonly Rule<HabitArt>[] = [
  ['phone-off', ['điện thoại', 'màn hình', 'lướt', 'tiktok', 'facebook', 'mạng xã hội']],
  ['teeth', ['răng', 'chỉ nha khoa']],
  ['plant', ['tưới', 'trồng', 'chăm cây', 'cây cảnh', 'làm vườn']],
  ['skincare', ['rửa mặt', 'dưỡng da', 'chăm da', 'skincare', 'chống nắng', 'tẩy trang', 'mặt nạ']],
  ['medicine', ['thuốc', 'vitamin', 'viên uống', 'thực phẩm chức năng']],
  ['calm', ['thiền', 'hít thở', 'biết ơn', 'thư giãn', 'tĩnh tâm']],
  ['call', ['gọi', 'hỏi thăm', 'gia đình', 'bố mẹ', 'ba mẹ', 'cha mẹ']],
  ['water', ['nước', 'lít']],
  ['fruit', ['trái cây', 'hoa quả', 'rau', 'salad', 'ăn sạch', 'ăn chay', 'eat clean']],
  ['cook', ['nấu', 'ăn sáng', 'bữa sáng', 'ăn trưa', 'ăn tối', 'cơm', 'ăn đúng giờ']],
  ['savings', ['tiết kiệm', 'chi tiêu', 'thu chi', 'để dành', 'tiền']],
  ['music', ['podcast', 'nhạc', 'đàn', 'guitar', 'piano', 'hát']],
  ['paint', ['vẽ', 'tô màu']],
  ['study', ['code', 'lập trình', 'làm bài', 'ôn bài', 'ôn thi', 'học bài', 'deadline', 'email']],
  ['book', ['sách', 'đọc', 'truyện']],
  ['sleep', ['ngủ']],
  ['clock', ['dậy']],
  ['run', ['chạy', 'đi bộ', 'bước', 'jogging', 'đạp xe']],
  ['journal', ['nhật ký', 'nhật kí', 'viết', 'ghi chép', 'journal']],
  ['language', ['tiếng anh', 'tiếng trung', 'tiếng nhật', 'tiếng hàn', 'tiếng pháp', 'tiếng đức', 'ngoại ngữ', 'từ vựng', 'anh văn', 'ielts', 'toeic', 'duolingo']],
  ['study', ['học', 'tập trung']],
  ['gym', ['tập', 'gym', 'thể dục', 'thể thao', 'yoga', 'plank', 'hít đất', 'squat', 'giãn cơ', 'vận động', 'bơi', 'cầu lông', 'đá bóng']],
  ['clean', ['dọn', 'lau', 'rửa', 'giặt', 'quét', 'gấp', 'đổ rác']],
];

// Khớp theo từng tiếng, nên “phát triển” không dính “hát”. Tên gõ không dấu thì so cả hai bên khi đã bỏ dấu.
const spoken = (name: string) => ` ${name.normalize('NFC').toLocaleLowerCase('vi').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;
const toneless = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');
function match<T>(rules: readonly Rule<T>[], name: string): T | null {
  const full = spoken(name), bare = toneless(full) === full;
  return rules.find(([, words]) => words.some(word => full.includes(` ${word} `) || (bare && full.includes(` ${toneless(word)} `))))?.[0] ?? null;
}

/** Hình cho một thói quen. Tên kiểu “Không uống trà sữa”, “Bớt ăn vặt” lấy hình của chính món đó. */
export function habitArt(name: string): ArtName {
  const habit = match(HABIT, name);
  if (habit !== 'phone-off' && / (không|ko|bỏ|bớt|giảm|cai|hạn chế) /.test(spoken(name))) return match(QUIT, name) ?? habit ?? 'loop';
  return habit ?? 'loop';
}
/** Hình cho một việc đang cai. */
export const quitArt = (name: string): QuitArt => match(QUIT, name) ?? 'shield';
export const artSrc = (art: ArtName, small = false) => `/habit-art/${art}${small ? '-s' : ''}-v1.webp`;
