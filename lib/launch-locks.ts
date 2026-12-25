// Hai phần tạm đóng khi ra mắt bản web, chờ giấy tờ theo Nghị định 147/2024/NĐ-CP.
//
// COMMUNITY_OPEN: Góc cộng đồng, kết nối bạn bè, nhóm và trang cá nhân chia sẻ (/u/…).
//   false: máy chủ từ chối mọi yêu cầu liên quan tới người khác (server/community-lock.ts), giao diện chỉ ghi LOCKED_LABEL.
//   Khoảnh khắc riêng, ảnh, Đã lưu của chính người dùng vẫn chạy. Dữ liệu cũ nằm nguyên trong cơ sở dữ liệu.
// GAMES_OPEN: hai mini game Bóp bong bóng và Ghép đôi vui vẻ. false: không còn lối vào và không có chữ nào nhắc tới trò chơi.
//
// Mở lại khi đã có giấy: đổi thành true, chạy npm test rồi phát hành.
export const COMMUNITY_OPEN: boolean = false;
export const GAMES_OPEN: boolean = false;

// Chữ trên các ô đang khoá, không hứa ngày mở. Đổi ở đây là đổi ở mọi màn hình, câu trả lời của Cò Vàng và của máy chủ.
export const LOCKED_LABEL = 'Chưa mở';
/** Cùng chữ ấy, dùng giữa câu: “Góc cộng đồng … chưa mở.” */
export const lockedText = LOCKED_LABEL.toLocaleLowerCase('vi-VN');
