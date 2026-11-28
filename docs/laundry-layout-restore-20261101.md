# Giặt đồ: khôi phục cách trình bày v489, giữ theo dõi tùy chọn

Theo lựa chọn mới của người dùng, giao diện ưu tiên các thẻ minh họa và cách sắp xếp của v489 (6a0985c4f1eeb25a78eab313dd71f528b2691ac7). Bản này thay thế cách chia bốn ô công cụ, các nhóm thu gọn và phần bìa nhỏ hơn ở v490.

Đã khôi phục: kích thước bìa, thẻ chuẩn bị lớn, hai thẻ xử lý vết bẩn/phơi, mô hình máy giặt hiển thị trực tiếp, thẻ tình huống, công cụ giặt chung/tính liều/chăm đồ, danh sách tiện ích và phần cẩm nang chăm/ủi.

Ngoại lệ có chủ đích là “Mẻ giặt của bạn”: vẫn là “Theo dõi từng món”, mặc định thu gọn, có giải thích và nằm sau các công cụ. Không trở lại vị trí đầu trang. Dữ liệu mẻ, lịch sử, hồ sơ máy và các liên kết không đổi.

Bộ đếm độc lập hiển thị theo bố cục cũ; chỉnh số phút trong phần mở rộng. Giữ thao tác bắt đầu trực tiếp sau khi nhập/chọn phút và chặn giá trị sai. Tìm kiếm chỉ ẩn phần công cụ, không tháo thành phần làm mất nháp.

Kiểm chứng: 23 kiểm thử liên quan đạt, gồm giao diện gốc, công cụ, lưu nháp và bản mẻ, kết nối, bộ đếm độc lập không ghi tủ; TypeScript và build Worker đạt. Trình duyệt bản xem trước xác nhận bố cục cũ và vị trí thu gọn của phần theo dõi. Chưa thử trên iPhone/Safari thật.
