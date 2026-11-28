# Đợt kết nối nội dung và Việc · 28/09/2026

Bản nền: v63, commit `259cea878dddd4ee4207c56b8d04995e61a203a8`. Đợt này triển khai một phần chặng 3; không tuyên bố hoàn tất router an toàn, AI thật, push nền hoặc thử Beta.

## Nội dung đã mở

| Mục | Trải nghiệm dùng được |
|---|---|
| MONEY-02 | Danh sách tối đa năm khoản gia hạn; tự ghi ngày/quyết định và tích đã kiểm tra, không hủy dịch vụ hộ |
| RENT-02 | Bốn nhóm việc ở ghép, người phụ trách, thời điểm, tiêu chí đủ xong, mốc cùng xem lại; chọn bản sao vào Việc |
| MIND-02 | Mẫu Soạn lời nhờ một người hỗ trợ một việc cụ thể; xem trước, sửa rồi tự gửi |
| TALK-02 | Mẫu từ chối cho mượn mở ở bản gợi ý, chưa thay bản đang viết cho đến khi chọn dùng |
| MOVE-02 | Checklist chuẩn bị đi một mình, tải bản đọc và mở Soạn đồ |
| LEARN-02 | Đầu ra dự án, bảy bước chỉnh sửa được, xác nhận từng bước và xem trước bản sao vào Việc |

Tổng 14 hướng dẫn xuất bản, có ID/version/nguồn như đợt trước. Việc chọn các mục trên dựa trên đặc tả nguồn đã cung cấp và giới hạn ở tổ chức công việc/thao tác do người dùng tự quyết định; không phải duyệt chuyên môn độc lập. `reviewed_for_stage_3` không thay thế xác nhận chuyên môn cho các chủ đề rủi ro cao.

## Mười mục giữ lại và điều kiện mở

| Mục | Việc còn thiếu trước khi đưa vào ứng dụng |
|---|---|
| MONEY-01 | Hoàn thiện máy tính khoản bắt buộc, kết quả âm và rà nguồn tài chính; không mở bài hứa một luồng chưa có |
| RENT-01 | Nguồn về thủ tục/tiền cọc, checklist phòng và giới hạn địa phương; chưa suy diễn yêu cầu pháp lý |
| DOC-01, DOC-02 | Đối chiếu nguồn thủ tục chính thức hiện hành; công cụ theo dõi không chứa thông tin định danh không cần thiết |
| HEALTH-01, HEALTH-02 | Rà nội dung với nguồn y tế phù hợp, giới hạn dùng, cách chuyển trợ giúp và phạm vi dữ liệu |
| MIND-01 | Router an toàn và bộ kiểm thử ngăn đưa nhiệm vụ năng suất vào tình huống nguy hiểm |
| SAFE-01, SAFE-02 | Đối chiếu cảnh báo chính thức hiện hành và route sự cố khi đã lộ thông tin/tài khoản |
| MOVE-01 | Rà nguồn giao thông tại bối cảnh Việt Nam, điều kiện đường đi và chuyển trợ giúp khẩn phù hợp |

## Việc của bạn

- Việc riêng hiển thị trước; gợi ý/nhìn lại cũ được giữ trong mục mở rộng.
- Tạo, sửa nội dung (500 ký tự), ghi chú/tiêu chí đủ xong (1000 ký tự), ngày dự kiến tùy chọn, đưa ghi nhanh thành Việc.
- Bộ lọc chưa xong, hôm nay, để sau, đã xong và đã xóa. Hôm nay gồm những việc có ngày dự kiến đến hoặc đã qua. Hôm nay/Thông báo không đưa việc đã xóa hoặc chưa tới ngày vào danh sách cần làm.
- Hoàn thành idempotent: thao tác lặp không đổi mốc hoàn thành. Có mở lại, xóa mềm, khôi phục và hoàn tác lần thay đổi gần nhất. Chỉ cho xóa vĩnh viễn ở mục Đã xóa sau xác nhận; thao tác này không có hoàn tác.
- Hoàn tác chỉ thay đúng mục của lần thao tác, không loại bỏ các mục thêm sau. Nếu mục đã thay đổi khác thì từ chối áp dụng snapshot cũ.
- Bản xem trước nhận tối đa bảy việc. Mục trùng nội dung được bỏ chọn sẵn và có thông báo; người dùng có thể chủ động chọn tạo thêm một bản. Chưa tự đặt hạn, thông báo, gửi hoặc giao việc cho tài khoản khác.
- Ngày theo múi giờ Việt Nam. Ngày dự kiến là thông tin sắp xếp trong app, không phải push khi đóng trang.

## Dữ liệu và kết nối

Dùng khóa `ttl-os-quick-captures` cũ, thêm trường tùy chọn notes/dueOn/completedAt/deletedAt/source. Không migration phá hủy, không xóa bản ghi cũ. Server kiểm tra trường mới và ngày thực (từ chối 31/02), dữ liệu tài khoản vẫn theo revision/quyền sở hữu hiện có. Mục đã xóa không xuất hiện trong profile, danh sách cần làm hoặc thống kê hoàn thành.

Tiến độ kế hoạch/ghi chú chia việc nằm trong nhóm `guides` của đợt trước, lưu thiết bị theo tài khoản, có lựa chọn đồng bộ riêng. Chuyển vào Việc tạo bản sao độc lập có xác nhận; trạng thái hai nơi chưa đồng bộ hai chiều. Khi đổi mục tiêu/bước dự án, dấu tích của bước bị thay đổi được bỏ để không ghi nhận hoàn thành sai nội dung mới.

Bookmark trong Khám phá và Đã lưu dùng chung trạng thái `guides`; bookmark công cụ/hướng dẫn Sự Cố cũ vẫn dùng khóa cũ. Phần Đã lưu có trạng thái lưu/xử lý xung đột của nhóm hướng dẫn mới. Ngoại tuyến nhận danh mục 14 bài mới; có tải từng bài. HTML chỉ chứa nội dung hướng dẫn, không chứa bản nháp, người phụ trách hoặc ghi chú cá nhân. Bản nhẹ và tiêu chí đủ xong có trong bản đọc.

Khóa Việc vẫn dùng chính sách lưu cũ: khách lưu trình duyệt, thành viên tự đồng bộ; cần đợi lưu xong trước khi đóng. Đợt này không nâng Việc thành hàng đợi ngoại tuyến bền vững của tài khoản và không hoàn tất quyền đồng bộ cho mọi khóa cũ. Bản JSON xuất toàn bộ giữ các trường mới; bản cũ v63 không có UI lọc deletedAt, vì vậy cần đánh giá/backup trước khi rollback giao diện quản lý việc.

## Kiểm tra

Kiểm thử tập trung vào sửa/hoãn/xóa/khôi phục, hoàn tác đúng mục, không đếm trùng khi hoàn thành, ngày Việt Nam và năm nhuận, phát hiện mục trùng, dữ liệu cũ và trường mới, draft dự án/chia việc, xuất HTML có escape. Kiểm thử API dùng SQLite cô lập và mô phỏng phản hồi Google; không gọi đăng nhập thật. Gate nội dung, TypeScript, build và các kiểm tra hồi quy chạy trước phát hành.

Chưa có kiểm thử đầy đủ trên iPhone/Android thật, bàn phím mobile, tương tác sáng/tối của các panel mới. Kết nối QA trình duyệt trước đó bị chính sách môi trường chặn; không dùng đường vòng để vượt chặn. Hạn chế này không được diễn đạt thành “đã thử toàn bộ giao diện”.
