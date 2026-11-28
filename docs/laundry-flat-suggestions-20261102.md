# Giặt đồ — bỏ dải phân loại gợi ý

Theo ảnh IMG_2896.jpeg: xoá đúng bốn nút Hay gặp / Vết bẩn / Theo món / Máy & giặt. Xoá trạng thái lọc và CSS không còn dùng; dải hai hàng giờ chứa đủ 24 thẻ theo thứ tự hiện có. Gợi ý vẫn ẩn khi vào trang, hiện khi chạm ô nhập, và đóng khi chọn thẻ hoặc chạm ra ngoài.

Kiểm tra: 6/6 bài trong `tests/laundry-extra-ui.test.mjs` và `tests/laundry-ui.test.mjs` đạt. Bao gồm 193 lượt render công cụ bổ sung và 263 lượt render Laundry; kiểm tra CSS Safari 16 vẫn đạt.

Trình duyệt, khung mobile 430px: không có gợi ý trước focus; sau focus có 24 thẻ, không có dải phân loại, không tràn ngang. Đã xem cả sáng/tối. Ảnh: `laundry-suggestions-flat-20261102.jpg`.

Chưa kiểm tra trên iPhone vật lý. Build sản xuất được xác minh riêng khi đóng gói.
