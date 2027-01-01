// Ví · Hình cho từng khoản và từng danh mục. Tên khoản do người dùng tự gõ nên chỉ đoán theo từ nguyên vẹn; không chắc thì lấy hình
// theo danh mục đã chọn, rồi mới tới hình chung. Hình chỉ để nhận ra nhanh, tên khoản luôn được viết kèm.
import type { Expense, Income } from './life-spaces.ts';
import { stripVi } from './ledger.ts';

type Box = readonly [left: number, top: number, right: number, bottom: number];
// `box` là khung thật của vật trong hình, bỏ lề trong suốt: nhờ vậy các hình đặt cạnh nhau thẳng hàng và to đều.
const at = (src: string, width: number, height: number, box: Box = [0, 0, width, height]) => ({ src, width, height, box });
export const PICTURES = {
  week: at('/wallet-cards/week-v1.webp', 392, 386), tet: at('/wallet-cards/lixi-v1.webp', 440, 370, [1, 1, 439, 369]), savings: at('/wallet-cards/savings-v1.webp', 240, 238),
  water: at('/wallet-cards/water-v1.webp', 204, 240), power: at('/wallet-cards/plug-v1.webp', 160, 240), wifi: at('/wallet-cards/router-v1.webp', 240, 229), meal: at('/wallet-cards/meal-v1.webp', 240, 227),
  bus: at('/transport-art/transit-v2.webp', 360, 260, [0, 0, 360, 258]), fuel: at('/transport-art/fuel-v2.webp', 313, 360), scooter: at('/fix-art/t-scooter-fix.webp', 256, 256, [14, 7, 242, 249]), travel: at('/fix-art/di-v4.webp', 256, 256, [6, 18, 250, 238]), trip: at('/fix-art/t-weekender.webp', 256, 256, [7, 9, 249, 247]),
  rent: at('/fix-art/t-rent.webp', 256, 256, [7, 22, 249, 233]), home: at('/fix-art/nha-v4.webp', 256, 256, [7, 11, 249, 246]), repair: at('/fix-art/t-repair-kit.webp', 256, 256, [7, 9, 249, 246]), laundry: at('/fix-art/giat-v4.webp', 256, 256, [6, 13, 250, 243]), trash: at('/fix-art/t-wastebasket.webp', 256, 256, [28, 7, 228, 249]),
  gift: at('/fix-art/t-gift-box.webp', 256, 256, [7, 12, 248, 244]), market: at('/fix-art/mua-v4.webp', 256, 256, [6, 11, 250, 244]), shopping: at('/fix-art/t-shopping-pause.webp', 256, 256, [7, 9, 249, 246]), clothes: at('/fix-art/t-shirt.webp', 256, 256, [13, 7, 243, 249]),
  phone: at('/fix-art/t-online.webp', 256, 256, [10, 7, 246, 249]), fun: at('/fix-art/t-headphones.webp', 256, 256, [7, 13, 249, 243]), sport: at('/fix-art/t-sneakers.webp', 256, 256, [7, 22, 249, 233]), study: at('/fix-art/t-book.webp', 256, 256, [7, 25, 249, 231]),
  health: at('/fix-art/suckhoe-v4.webp', 256, 256, [10, 6, 245, 250]), papers: at('/fix-art/giayto-v4.webp', 256, 256, [7, 8, 249, 249]), bill: at('/fix-art/t-shared-bill.webp', 256, 256, [6, 19, 249, 236]),
  due: at('/fix-art/viec-v4.webp', 256, 256, [6, 18, 250, 237]), shift: at('/fix-art/t-alarm.webp', 256, 256, [7, 29, 249, 227]), desk: at('/fix-art/t-work-desk.webp', 256, 256, [7, 13, 249, 243]), friends: at('/fix-art/t-friends.webp', 256, 256, [7, 29, 249, 227]), family: at('/fix-art/t-family.webp', 256, 256, [12, 7, 243, 249]),
  goals: at('/fix-art/t-goals.webp', 256, 256, [7, 10, 248, 245]), notes: at('/fix-art/t-notepad.webp', 256, 256, [7, 8, 249, 248]), boxes: at('/fix-art/t-moving-box.webp', 256, 256, [7, 30, 249, 225]), map: at('/transport-art/trip-v2.webp', 360, 287, [0, 0, 360, 286]), files: at('/fix-art/t-documents.webp', 256, 256, [10, 7, 246, 249]),
  card: at('/wallet-cards/pay-card-v1.webp', 250, 230), cash: at('/wallet-cards/pay-cash-v1.webp', 250, 227), bank: at('/wallet-cards/pay-transfer-v1.webp', 250, 246), work: at('/explore-topics/work.webp', 320, 320, [7, 27, 313, 293]),
  planner: at('/fix-art/t-planner.webp', 256, 256, [7, 19, 249, 237]), album: at('/fix-art/t-album.webp', 256, 256, [7, 20, 249, 236]), key: at('/fix-art/t-key.webp', 256, 256, [7, 9, 249, 247]), alert: at('/fix-art/suco-v4.webp', 256, 256, [6, 16, 250, 239]),
  pay: at('/explore-topics/money.webp', 320, 320, [31, 27, 296, 285]), wallet: at('/fix-art/tien-v4.webp', 256, 256, [8, 6, 247, 250]),
  // Lấy từ kho Hình minh hoạ (Quản trị nội dung, lib/art-library.ts): H105, H97, H94, H31, H95, H49. Hũ xu có bản riêng, lót màu kính phía sau để nền tối không lộ chỗ trong suốt.
  jar: at('/wallet-cards/jar-v1.webp', 260, 330), report: at('/art-library/report-clip-v1.webp', 268, 330), register: at('/art-library/cash-register-v1.webp', 330, 279), piggy: at('/art-library/pig-pink-coin-v1.webp', 254, 330), book: at('/art-library/notebook-pen-v1.webp', 330, 318), safe: at('/art-library/safe-violet-v1.webp', 330, 262),
} as const;
export type PictureId = keyof typeof PICTURES;

/** Cỡ và chỗ đặt hình ở góc trên trái một ô, tính theo khung thật: hình nào cũng chiếm cùng một diện tích, mép trái và chân hình thẳng hàng.
    Trả về bề ngang, mép trái, mép trên của tệp hình; `foot` là chỗ chân hình chạm tới. Đơn vị: điểm của bản vẽ rộng 412. */
export const PICTURE_FIT = { area: 5100, width: 78, height: 74, foot: 82 } as const;
/** Bề ngang thật của vật sau khi co như trên, để đặt vật vào giữa một khung. */
export const pictureWide = (id: PictureId) => { const { width, box: [left, , right] } = PICTURES[id]; return Math.round((right - left) * pictureFit(id).width / width * 100) / 100; };
export function pictureFit(id: PictureId) {
  const { width, box: [left, top, right, bottom] } = PICTURES[id], w = right - left, h = bottom - top;
  const scale = Math.min(Math.sqrt(PICTURE_FIT.area / (w * h)), PICTURE_FIT.width / w, PICTURE_FIT.height / h), round = (n: number) => Math.round(n * 100) / 100;
  return { width: round(width * scale), left: round(-left * scale), top: round(PICTURE_FIT.foot - bottom * scale) };
}

/** Đặt hình vào một khung bất kỳ, cũng theo khung thật của vật. `area` giữ cho hình dọc, hình ngang đều to như nhau; `corner` là đặt sát góc trái dưới, không thì nằm giữa. Cùng đơn vị với `frame`. */
export function pictureIn(id: PictureId, [w, h]: readonly [width: number, height: number], area: number, corner = false) {
  const { width, box: [left, top, right, bottom] } = PICTURES[id], across = right - left, down = bottom - top;
  const scale = Math.min(Math.sqrt(area / (across * down)), w / across, h / down), round = (n: number) => Math.round(n * 100) / 100;
  return { width: round(width * scale), left: round((corner ? 0 : (w - across * scale) / 2) - left * scale), top: round((corner ? h - down * scale : (h - down * scale) / 2) - top * scale) };
}

// Xét từ trên xuống: từ nói rõ hơn đứng trước (“xăng xe” là xăng, “phòng tập” là thể thao, “nhà thuốc” là sức khoẻ, “dự phòng” là để dành).
const WORDS: readonly [PictureId, readonly string[]][] = [
  ['fuel', ['xăng', 'dầu nhớt', 'nhớt']],
  ['phone', ['điện thoại', 'sim', '4g', '5g', 'nạp thẻ', 'di động', 'icloud', 'google one', 'chatgpt', 'canva', 'tên miền', 'hosting']],
  ['wifi', ['mạng', 'internet', 'wifi', 'wi fi', 'cáp quang', 'truyền hình', 'viettel', 'vnpt', 'fpt']],
  ['power', ['điện', 'evn']],
  ['water', ['nước']],
  ['trip', ['máy bay', 'du lịch', 'khách sạn', 'homestay', 'tour', 'vali']],
  ['bus', ['vé xe', 'xe khách', 'xe buýt', 'xe bus', 'tàu', 'metro', 'về quê']],
  ['repair', ['sửa nhà', 'sửa', 'bảo trì']],
  ['scooter', ['xe', 'grab', 'taxi']],
  ['health', ['thuốc', 'khám', 'bệnh viện', 'viện phí', 'nha khoa', 'bác sĩ', 'bảo hiểm', 'bhyt', 'bhxh', 'vitamin', 'niềng răng']],
  ['sport', ['gym', 'phòng tập', 'yoga', 'bơi', 'thể thao', 'thể dục', 'bóng đá', 'cầu lông', 'pickleball']],
  ['meal', ['ăn', 'ăn uống', 'cơm', 'bữa', 'nhà hàng', 'cà phê', 'cafe', 'trà sữa', 'lẩu', 'tiệc', 'tất niên', 'phở', 'bún', 'bánh']],
  ['market', ['chợ', 'siêu thị', 'thực phẩm', 'gạo', 'bách hóa', 'tạp hóa', 'sữa']],
  ['gift', ['quà', 'sinh nhật', 'cưới', 'mừng', 'thôi nôi', 'đầy tháng', 'lì xì', 'hiếu hỉ', 'biếu']],
  ['study', ['học phí', 'học', 'khóa học', 'sách', 'tiếng anh', 'chứng chỉ', 'lệ phí thi', 'ielts', 'toeic']],
  ['fun', ['spotify', 'netflix', 'youtube', 'nhạc', 'phim', 'game', 'karaoke', 'concert', 'giải trí', 'tai nghe']],
  ['clothes', ['quần áo', 'áo', 'váy', 'giày', 'dép']],
  ['laundry', ['giặt', 'giặt ủi', 'giặt là']],
  ['shopping', ['mua sắm', 'shopee', 'lazada', 'tiktok shop', 'mỹ phẩm']],
  ['trash', ['rác', 'vệ sinh']],
  ['savings', ['dự phòng', 'tiết kiệm', 'để dành', 'quỹ']],
  ['rent', ['nhà', 'trọ', 'phòng', 'thuê', 'chung cư', 'ký túc xá', 'ktx', 'cọc', 'quản lý']],
  ['papers', ['hộ chiếu', 'căn cước', 'giấy tờ', 'hồ sơ', 'công chứng', 'lệ phí', 'thuế', 'bằng lái']],
  ['tet', ['thưởng']],
  ['friends', ['đi chơi', 'phần chia', 'hẹn hò']],
  ['desk', ['làm thêm', 'tăng ca', 'dạy kèm', 'gia sư', 'freelance']],
  ['pay', ['lương']],
];
// Bỏ dấu câu, gom khoảng trắng, đưa hai cách đặt dấu “hoá/hóa”, “khoá/khóa” về một.
const plain = (text: string) => ` ${text.normalize('NFC').toLocaleLowerCase('vi-VN').replace(/[^\p{L}\p{N}]+/gu, ' ').replace(/oá/g, 'óa').replace(/uý/g, 'úy').trim()} `;
/** Hình hợp với tên khoản, hoặc null khi không có từ nào nói rõ. Gõ không dấu thì so không dấu; gõ có dấu thì so đúng dấu (“thuê” khác “thuế”). */
export function wordPicture(title: string): PictureId | null {
  const text = plain(title), bare = stripVi(text), accented = bare !== text.trim();
  for (const [id, words] of WORDS) if (words.some(word => accented ? text.includes(plain(word)) : ` ${bare} `.includes(` ${stripVi(word)} `))) return id;
  return null;
}

export const CATEGORY_PICTURES: Record<Expense['category'], PictureId> = { 'Ăn uống': 'meal', 'Đi lại': 'travel', 'Nhà ở': 'home', 'Mua sắm': 'shopping', 'Hóa đơn': 'bill', 'Sức khỏe': 'health', 'Học tập': 'study', 'Giải trí': 'fun', 'Khác': 'wallet' };
export const INCOME_PICTURES: Record<Income['source'], PictureId> = { 'Lương': 'pay', 'Thưởng': 'tet', 'Làm thêm': 'desk', 'Kinh doanh': 'market', 'Được tặng': 'gift', 'Khác': 'wallet' };
const INCOME_WORDS: ReadonlySet<PictureId> = new Set(['gift', 'tet', 'desk']);

/** Hình cho một khoản có ngày: theo tên, theo danh mục, rồi theo loại. Tiền vào là chiếc ví có tiền, trừ khi tên nói rõ là thưởng, làm thêm, quà. */
export function linePicture({ title, income, category, kind }: { title: string; income: boolean; category?: Expense['category'] | null; kind?: string }): PictureId {
  const word = wordPicture(title);
  if (income) return word && INCOME_WORDS.has(word) ? word : 'pay';
  // Nợ và thẻ tín dụng mang tên người hoặc ngân hàng, không phải tên món chi.
  if (kind === 'owe' || kind === 'lent' || kind === 'card') return 'wallet';
  if (word) return word;
  if (category && category !== 'Khác') return CATEGORY_PICTURES[category];
  return kind === 'sub' || kind === 'trial' ? 'phone' : 'bill';
}
