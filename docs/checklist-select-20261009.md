# Bảng chọn trong Checklist

Theo ảnh IMG_2565.png người dùng gửi ngày 09/10/2026: menu chọn công thức mặc định của Safari dài, tối màu và che gần toàn bộ biểu mẫu.

## Trình bày

Dùng một thành phần chọn chung cho các biểu mẫu kết quả, chọn phiếu/lượt, cách lưu mục riêng, tạo danh sách và bộ lọc Checklist. Nút chọn mở bảng ngay dưới trường, nằm trong luồng cuộn của biểu mẫu. Danh sách có chiều cao giới hạn theo màn hình và cuộn riêng, không mở menu chọn mặc định của thiết bị. Nhãn dài hiển thị tối đa hai dòng; tên đầy đủ vẫn có trong nội dung trợ năng và thuộc tính title.

Danh sách có hơn bảy mục có ô tìm kiếm; lọc tiếng Việt có hoặc không có dấu, không phụ thuộc thứ tự các từ. Công thức tách tên món và thời gian nấu thành hai cấp chữ. Các danh sách ngắn mở để chọn nhanh. Bảng chọn dùng các biến màu chung của ứng dụng cho Sáng/Tối; trạng thái đang chọn và vị trí bàn phím phân biệt rõ.

## Giữ hành vi

Mở, tìm kiếm, di chuyển bằng phím mũi tên/Home/End và đóng bảng không đổi giá trị đã chọn hoặc tự lưu vào công cụ. Chỉ nhấp mục hoặc xác nhận bằng Enter/Space cập nhật lựa chọn. Chọn lại chính mục đang dùng không gọi lại thay đổi, nên không đặt lại phần đã chỉnh trong bản nháp. Escape đóng bảng chọn và giữ biểu mẫu Checklist; nhấp ngoài hoặc chuyển tiêu điểm ra ngoài cũng đóng bảng.

Bản ghi đã biến mất được hiển thị rõ, không tự chọn bản khác. Không cho chọn mục bị vô hiệu hóa. Trường bắt buộc giữ kiểm tra hợp lệ qua select ẩn; khi thiếu mục hoặc mục đã mất, lỗi xuất hiện ở bảng chọn đang hiển thị. Select ẩn không nhận tiêu điểm hoặc mở menu mặc định. Trường ngày/giờ và bố cục đã sửa trước đó tiếp tục dùng bộ chọn ngày/giờ của thiết bị. Các thao tác lưu kết quả và trở về Checklist giữ nguyên.

## Xác nhận

- Kiểm tra bộ lọc tiếng Việt, di chuyển tiêu điểm không đổi lựa chọn, bỏ qua mục bị vô hiệu hóa, bản ghi đã mất và trạng thái đóng ban đầu.
- Các kiểm tra giao diện kết quả, thông tin phiếu và lịch sử hiện có tiếp tục xác nhận chỉ thay đổi qua thao tác rõ ràng, không tự tạo kết quả.
- Kiểm tra tương tác DOM bằng React/JSDOM trong thư mục tạm: mở, tìm kiếm, chọn, Escape không đóng lớp cha, chọn lại cùng mục, mục bị vô hiệu hóa, mục đã mất, nhấp ngoài, chuyển tiêu điểm, trường bắt buộc, giữ bản nháp và chỉ lưu biểu mẫu khi bấm Lưu.
- TypeScript và xây dựng Site trước khi đưa bản cập nhật lên trang.

Chưa kiểm tra bố cục, cuộn cảm ứng hay VoiceOver trực tiếp trên iPhone/Safari. Kiểm tra DOM không mô phỏng phần hiển thị của thiết bị. Phiên này không có control-browser mà quy trình Sites yêu cầu.

Tham khảo mẫu [listbox của WAI/APG](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/) cho lựa chọn đơn, vị trí tiêu điểm, phím điều hướng và trạng thái trợ năng. Chọn không tự đi theo tiêu điểm; việc lưu vẫn cần xác nhận riêng.
