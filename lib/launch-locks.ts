// Góc cộng đồng tạm đóng khi ra mắt bản web, chờ giấy tờ theo Nghị định 147/2024/NĐ-CP.
//
// COMMUNITY_OPEN: Góc cộng đồng, kết nối bạn bè, nhóm và trang cá nhân chia sẻ (/u/…).
//   false: máy chủ từ chối mọi yêu cầu liên quan tới người khác (server/community-lock.ts), giao diện chỉ ghi LOCKED_LABEL.
//   Khoảnh khắc riêng, ảnh, Đã lưu của chính người dùng vẫn chạy. Dữ liệu cũ nằm nguyên trong cơ sở dữ liệu.
//
// Mở lại khi đã có giấy: đổi thành true, chạy npm test rồi phát hành.
export const COMMUNITY_OPEN: boolean = false;

// Chữ trên các ô của Góc cộng đồng khi đang khoá. Đổi ở đây là đổi ở mọi màn hình, câu trả lời của Cò Vàng và của máy chủ.
export const LOCKED_LABEL = 'Sắp ra mắt';
/** Cùng chữ ấy, dùng giữa câu: “Góc cộng đồng … sắp ra mắt.” */
export const lockedText = LOCKED_LABEL.toLocaleLowerCase('vi-VN');

// Ô Chơi trong Khám phá: bên trong chưa có gì. Chữ này không hứa ngày mở và không nhắc tới trò chơi nào, vì trò chơi chưa có giấy
// thì chưa được quảng cáo, kể cả trên trang của mình (khoản 8 Điều 54 Nghị định 147/2024/NĐ-CP).
export const PLAY_LABEL = 'Chưa mở';
