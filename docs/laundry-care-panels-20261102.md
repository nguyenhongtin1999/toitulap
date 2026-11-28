# Giặt đồ — đồng bộ panel Nhãn & ủi đồ và Sổ tay tủ đồ

Nền: v500, c825c8f9a3fc8336853087bef77946ea821135d9. Ngày xác minh: 02/11/2026.

## Sửa lỗi

WardrobeCareHub dùng LifeDialog được portal trực tiếp vào iphone-shell, nên các panel của phần chăm đồ chưa nhận giao diện laundry-atelier của trang phía dưới. Khi mode=laundry, panel nay dùng cùng lớp laundry-atelier-dialog như các công cụ Giặt đồ, với lớp la-care-dialog nối các biến màu và các quy tắc wc-dialog có độ ưu tiên cao.

Đồng bộ khung, chiều cao tối đa, thanh tiêu đề, nút đóng tròn, khoảng cách cuộn và thanh hành động cuối panel. Nút lưu/đóng dùng màu và hình dạng tương ứng với công cụ Giặt đồ. Mode clothing giữ nguyên wc-dialog. Không đổi nội dung, mô hình dữ liệu, thao tác giữ nháp, lưu bản ghi, kiểm tra nhãn hoặc nguồn thiết bị.

## Xác minh

- 7/7 bài đạt: `node --test tests/wardrobe-care-ui.test.mjs tests/laundry-ui.test.mjs tests/life-dialog-back.test.mjs`.
- Actual React kiểm tra chế độ clothing không nhận lớp Laundry; guide và form Laundry nhận đúng lớp, một nút Đóng, footer còn nguyên. Các kiểm tra lỗi ghi, mở lại nháp, chặn Không ủi, đối chiếu bản nguồn mới và cách ly chủ tài khoản vẫn đạt.
- CSS giữ giới hạn Laundry và biên dịch cho Safari 16.
- Trình duyệt, khung mobile 430px: panel chuẩn Món này giặt thế nào?, form Thiết bị bạn đang dùng và bài Đọc chỉ dẫn ủi của một món đều có chiều rộng 390px, chiều cao 807.75px, tiêu đề 17px, header padding 14px 16px, nút đóng 44x44px bo tròn 50%, body padding 17px 16px 24px.
- Tiêu đề bài không chồng nút đóng, nội dung không tràn ngang. Form cuộn tới scrollTop=562; thanh tiêu đề và footer vẫn nằm trong khung. Nút đóng mở/đóng được các panel. Đã xem bài cẩm nang và form thiết bị ở cả sáng/tối.
- Ảnh: laundry-care-guide-panel-20261102.jpg, laundry-care-device-panel-dark-20261102.jpg.

Chưa kiểm tra trên iPhone vật lý. Build sản xuất được kiểm tra riêng khi đóng gói.
