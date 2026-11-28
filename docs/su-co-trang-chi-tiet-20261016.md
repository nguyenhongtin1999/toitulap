# Sự cố — trang chi tiết thay cho panel

Nền v247, source `e94204aaf689cc8bb6b02b8db2d41f803fe5fe4e`. Giữ nguyên Site, audience custom, dữ liệu và cách lưu hiện có.

## Trải nghiệm

- Chọn một trong 12 sự cố mở trang chi tiết trong màn hình ứng dụng, dùng chung header và nút Trở về. Bỏ hai panel cũ của hướng dẫn và phiếu theo dõi.
- Trang có bìa theo tình huống, việc nên làm trước, các bước theo thứ tự, điều cần tránh, phiếu theo dõi và danh bạ trợ giúp. Đọc đầy đủ các bước mà không cần mở thêm từng panel. Có nút chuyển nhanh đến phần cần xem và tải TXT như trước.
- Hai mục Hướng dẫn / Phiếu của tôi nằm trên thanh cố định khi cuộn. Phiếu chưa có chỉ được tạo khi người dùng chọn tạo. Phiếu đã có giữ tiến độ, liên hệ, bằng chứng, mốc kiểm tra lại và trạng thái an toàn do người dùng tự xác nhận.
- Back trở về danh sách với vị trí cuộn đã lưu, giữ bộ lọc đang dùng và trả focus cho thẻ sự cố khi còn hiển thị. Mở từ tìm kiếm, Cò Vàng, mục đã lưu, thông báo và Live Activity cũng đi vào cùng trang; có danh sách Sự cố trong đường trở về trước khi quay lại nguồn mở.
- Đổi mục Hướng dẫn / Phiếu thay thế màn hình chi tiết hiện tại, không tạo chuỗi Back dư. Mở lại biểu tượng ứng dụng khi ở trang chi tiết trở về danh sách, không lặp danh sách trong lịch sử.
- Lịch sử điều hướng chỉ chứa ID sự cố và vị trí màn hình, không chứa liên hệ hay bằng chứng. Đổi tài khoản hoặc về Home dùng cơ chế xóa lịch sử hiện có.

## Nội dung và dữ liệu

Tách nguyên văn 12 hướng dẫn và bộ lọc đang phát hành sang `content/incident-catalog.ts`; đã so sánh với bản nền. Không bổ sung hướng dẫn y tế, pháp lý, tài chính hay số điện thoại mới trong thay đổi này.

Giữ key `ttl-os-incident-tickets` và schema cũ; không migration. Đánh dấu hết bước không tự đổi trạng thái an toàn. Mốc kiểm tra lại chưa tự đặt lịch nhắc; trường bằng chứng chỉ lưu văn bản. Tạo/sửa phiếu chờ dữ liệu sẵn sàng, chặn callback từ chủ tài khoản cũ, giữ phiếu trong bộ nhớ khi thao tác lưu báo lỗi.

## Kiểm tra

- 194 tests qua: điều hướng mới/cũ, điểm vào tìm kiếm và trợ lý, ranh giới hành động, ngữ cảnh trợ lý, lưu trữ và tài khoản.
- Trong đó kiểm tra UI bằng SSR/controller gồm 120 trạng thái và 264 callback trên 12 tình huống, sáng/tối: đầy đủ nội dung, tạo phiếu chủ động, trường nhập, đổi mốc, tự xác nhận an toàn, nút bị khóa khi dữ liệu chưa sẵn sàng và phiếu không bị sửa khi chỉ đọc.
- CSS được phân tích: 96 rules trong phạm vi trang chi tiết. Các cặp màu chữ/nền chính đạt tối thiểu 5,14:1.
- TypeScript và kiểm tra khoảng trắng đã qua. Workflow Sites chạy build, xác thực và đóng gói trước phát hành.
- Phiên không có browser-control được hỗ trợ. Chưa kiểm tra bố cục cuộn, sticky, khôi phục focus, cảm ứng hay bàn phím ảo trong trình duyệt thực; SSR/controller không thay thế browser QA.
