# Thú cưng — căn cước gọn, cuộn thẻ và mẫu premium

Nền: v242, source `e18f47ad0b4ed6f4093e87ccae94cb8f3676b86c`. Giữ Site, audience custom, quyền truy cập, dữ liệu cũ và ứng dụng mặc định trên trang chính.

## Các yêu cầu đã xử lý

- Bỏ trạng thái lưu thành công khỏi đầu trang Thú cưng. Cuối trang có mục nhỏ Lưu trữ & sao lưu; vẫn hiện lỗi, chờ đồng bộ và lựa chọn bản xung đột khi cần. Các trang khác giữ giao diện trạng thái hiện có.
- Thẻ gọn hơn: tiêu đề CĂN CƯỚC THÚ CƯNG nằm một dòng, thương hiệu chỉ còn TÔI TỰ LẬP, QR nhỏ hơn và có thể phóng to, bỏ mã số nhìn thấy cùng con dấu/đường chéo dưới ảnh. Giữ mã định danh nội bộ trong payload QR để phân biệt các bé.
- Ảnh đã có là hình tĩnh trên thẻ, không có chữ Đổi ảnh và không bấm để thay. Thay hoặc gỡ ảnh trong Chỉnh sửa; căn ảnh và các thông tin được giữ trong cùng bản nháp, chỉ ghi khi Lưu hồ sơ. Khung chưa có ảnh vẫn cho tải ảnh lần đầu và mở trình chỉnh sửa hồ sơ.
- Từ hai bé có dải cuộn ngang native scroll-snap, điểm chỉ vị trí, tên/số thẻ và nút trước/sau, hỗ trợ phím mũi tên và giảm chuyển động. Chỉ chọn sau khi thả tay và dừng cuộn, đổi toàn bộ hồ sơ/sổ theo pet ID. Lỗi ghi lựa chọn sẽ đưa dải thẻ về vị trí cũ. Theo dõi thay đổi kích thước và hủy timer khi rời trang/tài khoản. Tạo bé mới tự chuyển sang thẻ mới.
- Tưởng nhớ dành riêng cho bé mất tích hoặc qua đời, với lựa chọn rõ ràng, ngày tùy chọn và lời gửi. Mất tích có nơi thấy lần cuối và ngôn ngữ chờ đón, không mặc định bé đã chết. Qua đời có góc tưởng nhớ riêng. Bản v242 không có lý do vẫn được đọc trung tính, không suy đoán. Chuyển về hồ sơ chăm bé giữ lời nhắn/nơi thấy cũ thành một kỷ niệm; nếu sổ đầy thì không đổi trạng thái hoặc bỏ dữ liệu.
- Thêm Bạch kim (Plus): bạc ánh tím, hiệu ứng kim loại và viền kép; Hắc kim (Pro): nền đen, ánh vàng và nét trang trí. Có nhãn Plus/Pro trên góc phải của thẻ và mẫu chọn. Sáu mẫu miễn phí vẫn giữ.

## Quyền gói

Dùng grant Plus/Pro đang có trong cấu hình máy chủ CHECKLIST_AI_ENTITLEMENTS: account ID, plan, status active, expiresAt hợp lệ và còn hạn. Phiên xác thực nhận quyền gói từ máy chủ; vai trò Admin, avatar, hồ sơ, localStorage hoặc body plan/membership không mở quyền thẻ.

Plus dùng Bạch kim; Pro dùng cả hai mẫu. Máy chủ kiểm tra trên đăng ký/import và cập nhật dữ liệu. Gói hết hạn vẫn giữ lựa chọn và dữ liệu, nhưng giao diện/ảnh xuất dùng mẫu miễn phí. Người dùng vẫn sửa được các dữ liệu cũ, đổi về mẫu miễn phí và chăm bé. Thay quyền được phản ánh theo hạn phiên và kết quả đồng bộ, không gán quyền từ phản hồi của tài khoản cũ cho tài khoản khác.

Thanh toán/đăng ký gói hiện vẫn chưa mở; không thêm checkout hoặc tự cấp gói. Có xem trước mẫu bị khóa và đường vào trang gói, mô tả đúng mẫu được mở theo từng gói. Không thay quyền thử khung avatar hoặc AI của Admin.

## Lưu và kiểm tra

Không migration DB; thêm hai trường nhận dạng tùy chọn cho lý do tưởng nhớ và nơi thấy lần cuối. Dữ liệu/ảnh tiếp tục thuộc nhóm pets, consent và phạm vi tài khoản hiện có; vị trí mất tích không tự lọt vào bản chia sẻ/QR hay ngữ cảnh Cò Vàng.

- 247/247 tests mục tiêu: dữ liệu cũ/mới, consent, backup, tài khoản, giả mạo quyền, gói hết hạn, cấp Plus/Pro, cách ly người dùng, nhập dữ liệu premium và các luồng AI/avatar không liên quan giữ nguyên.
- Harness controller/SSR: 100 trạng thái HTML và 76 thao tác, gồm khóa mẫu, hết hạn, ảnh lưu cùng hồ sơ, nháp khi lỗi, mất tích/qua đời/trở về, cuộn sau thả tay, quay về khi lưu lỗi, chuyển bé và tạo bé mới. Đây là kiểm tra điều khiển, không phải browser UI.
- Tám PNG 1600×860 được tạo thật; QR nhỏ đã đọc lại bằng jsQR độc lập, gồm tiếng Việt. So sánh dữ liệu PNG xác nhận xuất mẫu premium khi không có gói sẽ dùng mẫu miễn phí. Căn ảnh 3×4, dữ liệu dài và hai tình trạng tưởng nhớ đã kiểm tra. Native Canvas dùng font tiếng Việt đầy đủ thay cho các font subset CSS.
- CSS phân tích hợp lệ: 506 rules theo phạm vi Thú cưng (không tính keyframe), kiểm tra màu chữ trên mẫu/gradient đạt tối thiểu 5,74:1, một dòng tiêu đề, cuộn snap, focus và giảm chuyển động.
- TypeScript đã qua; workflow chạy lại TypeScript, build và xác thực archive trước khi phát hành.
- Không có browser-control được hỗ trợ trong phiên; chưa xác minh tương tác thực trên trình duyệt hoặc thiết bị cảm ứng. Các kiểm tra trên không thay thế browser QA.
