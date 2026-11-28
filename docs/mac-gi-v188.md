# Mặc gì — cập nhật v188

Phạm vi: trang Mặc gì, danh mục nội dung của trang và nhóm lưu dữ liệu riêng.
Không sửa onboarding, các ảnh outfit gốc hay giao diện của các mini app khác.

## Giao diện

- Lookbook dạng biên tập: Đồ quen / Gu mới, ảnh flatlay lớn, chọn mood và dải outfit ngang.
- Khu chọn nhanh theo dịp, điều kiện do người dùng chọn và trạng thái tủ đồ.
- Thẻ Tủ đồ / Đã lưu, bảng màu và cẩm nang dạng danh sách ngắn tạo nhịp khác nhau.
- Dock bốn mục: Khám phá, Phối đồ, Tủ đồ, Đã lưu; giữ tìm kiếm, Control Center và switcher.
- Sáng/Tối, container query cho khung dưới 325px, vùng chạm chính 44px trở lên,
  tăng khoảng trống cuộn ở cuối để dock không che nội dung, tôn trọng reduced motion.

## Tính năng

- 8 outfit có ảnh, 6 bảng màu, 20 hướng dẫn, 6 dịp mặc.
- Phòng phối: bản minh hoạ vector thay đổi theo lựa chọn thật, giữ từng phần,
  đổi phần còn lại, tuỳ chọn chỉ dùng món sẵn sàng trong tủ.
- Tủ đồ dùng danh mục mẫu: Chưa ghi / Sẵn sàng / Đang giặt. Chưa ghi không được
  coi là thiếu; không suy ra người dùng đã sở hữu đồ chỉ vì họ xem một ảnh.
- Lưu tối đa 40 bản phối, ghi chú, ngày dự định mặc; ghim outfit độc lập.
- Ngày mặc chỉ là kế hoạch trong Mặc gì, không tự tạo sự kiện hoặc thông báo.
- Khi bỏ bản phối: xác nhận và một lượt hoàn tác. Khi đổi bản đang phối: có lựa
  chọn lưu bộ cũ rồi đổi trong một lần ghi nguyên tử.
- Nhóm ttl-life-clothing-v1 dùng LifeWorkspace: riêng theo chủ sở hữu, lưu trên
  thiết bị, đồng bộ tài khoản chỉ sau opt-in riêng, xuất/khôi phục theo cơ chế chung.
- Lỗi lưu giữ draft và chặn thoát có cảnh báo; tải lại cần xác nhận thay draft.
- Có lối mở Giặt đồ, Soạn đồ nhanh và Lịch; không chuyển dữ liệu qua các app tự động.

## Giới hạn trung thực

Không có thử đồ trên cơ thể, tải ảnh tủ cá nhân hoặc dự báo thời tiết trực tiếp
trong trang này. Gợi ý dùng quy tắc danh mục, không phải một mô hình AI thời trang.
Ảnh gốc và nguồn cẩm nang đã có từ v187 được giữ, không tuyên bố xu hướng realtime.

## Kiểm tra

- TypeScript, dữ liệu, recommendation, shuffle, xuất/nhập, consent, chủ sở hữu,
  20 trường hợp render nội dung Sáng/Tối và màu tương phản đã kiểm tra.
- Chạy toàn bộ kiểm tra: 837/838 đạt. Một kiểm tra Checklist về câu “Đã lưu 1 kết quả”
  thất bại giống trên worktree v187 (7892ab3); không sửa ngoài phạm vi này.
- Chưa kiểm tra bố cục trực quan và thao tác trực tiếp trên Safari/iPhone vì
  không có control-browser trong môi trường Sites hiện tại.
