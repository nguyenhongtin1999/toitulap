/** Ghi chú phát hành cho trang Có gì mới. Bản mới nhất đứng đầu; ngày ghi dd/mm/yyyy. */
export type ReleaseNote = { version: string; date: string; items: string[] };

export const RELEASE_NOTES: ReleaseNote[] = [
  {
    version: '0.2.0',
    date: '20/12/2026',
    items: [
      'Cỡ chữ cho toàn app trong Trợ năng: Vừa, Lớn hoặc Rất lớn, đổi ngay không cần tải lại.',
      'Thiết bị đã đăng nhập: xem các máy đang dùng tài khoản và đăng xuất từ xa máy bạn không còn dùng.',
      'Cài đặt và hoạt động xếp theo việc bạn muốn chỉnh; ô tìm mở thẳng tới mục bên trong các trang.',
      'Trang riêng cho Khoá ứng dụng bằng mã, Trợ lý Cò Vàng và Màn hình chính.',
      'Dữ liệu của bạn gọn hơn: khôi phục ở một chỗ, có xem trước; phần Xoá tách riêng ở cuối.',
      'Quyền riêng tư có tóm tắt ở đầu trang, từng nhóm dữ liệu mở ra xem.',
      'Giao diện có thêm chế độ Tự động theo điện thoại.',
      'Khi app đang mở, lời nhắc tới giờ hiện ở Dynamic Island; thẻ lời nhắc và việc có nút Xong và Nhắc lại sau.',
      'Cài đặt thông báo dạng công tắc, mở nhanh bằng nút cạnh nút đóng.',
      'Giảm chuyển động được giữ nguyên sau khi mở lại ứng dụng.',
    ],
  },
];
