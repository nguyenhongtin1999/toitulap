# Mặc gì · bản nâng cấp 03/10/2026

## Phạm vi

Trang Mặc gì mở bằng thư viện ảnh outfit. Giữ tiêu đề “Tủ đồ của bạn / Mặc gì”, shell và Dynamic Island của Tôi Tự Lập, giao diện sáng/tối chung, dock, widget, Spotlight, Control Center, chuyển mini app và các sheet LifeDialog. Hai nút Home và trở về thư viện có vùng riêng; tiêu đề vẫn ở tâm giữa.

Tám mini app có bố cục theo chức năng: Outfit, Phối đồ, Đi đâu, Tông màu, Tủ gọn, Chăm đồ, Chuẩn bị, Cẩm nang. Thư viện có tám ảnh outfit gốc, bộ lọc dịp/phong cách, tìm không dấu, ghim và chi tiết từng món. Nội dung gồm sáu dịp, sáu tông màu, 16 cẩm nang ba bước, bốn nhóm chăm đồ và sáu mục chuẩn bị.

Phòng phối có 29 lựa chọn (27 món cùng hai lựa chọn không dùng lớp/phần dưới), năm phần áo/váy liền, phần dưới, lớp ngoài, giày, túi. Giữ từng phần và đổi ngẫu nhiên phần còn lại. Váy liền không cộng thêm phần dưới; đổi về áo tách rời khôi phục phần dưới hợp lệ. Bộ mẫu được đối chiếu dữ liệu món thật trong danh mục. Đổi bộ có xác nhận khi đã phối; giữ tên và ghi chú của người dùng. Ghim bản phối tạo snapshot độc lập, không lặp bản giống nhau.

Tủ gọn bắt đầu rỗng. Chỉ các món người dùng đánh dấu đang có mới được đếm; số cách ghép là tổ hợp áo × phần dưới × giày cộng váy × giày, loại trùng/không hợp lệ và không nhân phụ kiện. Đây là cách ghép cơ bản cần tự xem lại, không phải đánh giá đẹp hay hợp người.

## Dữ liệu và giới hạn

Lựa chọn, bản phối, ghim, danh sách và điều kiện do người dùng chọn giữ trong lượt mở Mặc gì, chưa đồng bộ tài khoản. Chuyển mini app không mất nội dung; rời app hoặc tải lại kết thúc lượt. Có nhắc trước khi rời và beforeunload khi đã nhập/đánh dấu. Bản văn bản xuất bao gồm đủ tên, ghi chú, các snapshot, mục ghim, món tự đánh dấu và mục tự kiểm tra. Sao chép là phương thức được xác nhận trực tiếp qua giao diện; tải TXT dùng primitive xuất hiện có của ứng dụng.

Điều kiện nóng/mưa/phòng máy lạnh do người dùng chọn; không lấy thời tiết hoặc vị trí. Ảnh là cảm hứng trang phục gốc, không phải ảnh sản phẩm, thử đồ trên cơ thể hay công cụ xác định size. Không có bảng xếp hạng xu hướng trực tiếp. Nội dung thời trang 2026 có nguồn đọc riêng, các gợi ý phối và checklist là biên soạn cho app.

Liên kết Ví tự lập, Giặt đồ, Soạn đồ và Lịch nhỏ mở công cụ hiện có sau cùng nhắc giữ lượt đang mở. Không thay đổi đăng nhập Firebase, schema, đồng bộ công cụ khác, quyền hoặc chia sẻ website.

## Mẫu Drive

Xem [DRIVE_REUSE.md](../DRIVE_REUSE.md) cho ba nguồn đã đọc và phần áp dụng. Chỉ tái sử dụng bố cục, hệ thống card, chip và nhấn màu thích hợp; không chạy script của mẫu. Tám ảnh được tạo riêng cho nội dung Mặc gì, không tuyên bố lấy ảnh thời trang từ Drive.

## Nguồn nội dung

- UNIQLO LifeWear, City Walk Wardrobe, Thu Đông 2026: https://www.uniqlo.com/vn/en/special-feature/lifewear-magazine/26fw/city-walk-wardrobe
- UNIQLO LifeWear, Washing clothes, 2026: https://www.uniqlo.com/vn/en/special-feature/lifewear-magazine/26fw/lifewear-and-the-future
- adidas Originals, thông tin văn hoá bóng đá và streetwear 02/04/2026: https://news.adidas.com/originals/adidas-originals-celebrates-football-culture-with-new-collection-and-campaign-ahead-of-fifa-world-cu/s/f4d82c5e-5823-4857-916f-e67c1c6dfece

Đối chiếu trong lượt làm việc 03/10/2026 theo giờ Việt Nam. Hai trang UNIQLO đã mở đọc; adidas dùng đoạn thông tin chính thức được truy xuất trong kết quả tìm kiếm, trang trực tiếp yêu cầu JavaScript. Không khẳng định đã đọc toàn bài adidas hoặc xu hướng phổ biến nhất của Gen Z Việt Nam.

## Kiểm chứng

Bảy bài kiểm thử logic đã qua: giữ phần và không sửa đầu vào, phối áo/váy với phần dưới hợp lệ, không cộng phần dưới cho váy, số tổ hợp tủ đồ, tìm không dấu nhiều từ, xuất đủ tên/ghi chú và xác thực bộ mẫu/ảnh/liên kết cẩm nang. TypeScript đã qua. Quy trình phát hành chạy kiểm tra toàn ứng dụng và bản dựng tương thích Workers trước khi lưu và cập nhật website.

Trên preview quản lý, đã xác nhận:
- Lọc “denim” còn một bộ; kết hợp Đi làm trả trạng thái rỗng; bỏ lọc trả đủ tám.
- Tám ảnh WebP tải thành công khi cuộn vào khung nhìn, kích thước tự nhiên khác không.
- Giữ áo rồi đổi ngẫu nhiên giữ đúng áo; chọn váy khoá phần dưới; đổi sang bộ office có nhắc và giữ tên/ghi chú.
- Ghim bản, xem toàn văn xuất và Sao chép hiện “Đã sao chép”.
- Tủ gọn đánh dấu một áo, một quần, một đôi giày cho đúng ba món / một cách ghép; mở Ví có nhắc giữ dữ liệu và ở lại giữ nguyên.
- Chọn chăm Denim thay bước; checklist chuẩn bị phản ánh ô đã chọn; điều kiện “Có thể mưa” là lựa chọn thủ công.
- Spotlight “nhan cham soc” tìm được cẩm nang, sheet có nguồn và nút mở đúng mini app.
- Chuyển mini app và widget giữ trạng thái; Control Center đổi chủ đề chung; cả sáng và tối đã xem trực tiếp.
- Tiêu đề có tâm 681.492 so với tâm khung 681.5 px khi có thêm nút trở về.
- Nút Home hiện nhắc giữ và “Rời Mặc gì” thực sự về màn hình chính; mở lại bắt đầu lượt rỗng.

Giới hạn kiểm chứng: click tải TXT gửi yêu cầu và có phản hồi trung thực trong UI, nhưng trình quan sát download của browser không trả tệp trong thời hạn năm giây. Không ghi nhận tải tệp đầu-cuối là đã xác nhận. Sao chép và toàn văn bản xem trước đã xác nhận.

Ảnh kiểm chứng: [sáng](clothing-os-home-light-20261003.jpg), [tối](clothing-os-home-dark-20261003.jpg). Tám asset 800 × 1000 WebP tổng khoảng 384 KB; thông tin prompt, SHA-256 và đánh giá riêng trong [manifest ảnh](clothing-assets-20261003.json).

