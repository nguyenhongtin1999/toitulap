# Tâm trạng & Sức khoẻ — giữ nội dung v515, làm rõ công dụng và quyền riêng tư

Rà soát kỹ thuật: 04/11/2026. Nền thiết kế/nội dung: phiên bản đang chạy v515, commit 7cc64a5c439418ec8a412fe4037fa20906a6ae35. Việc khôi phục nội dung từ v515 được ghi bằng commit mới, không sửa lại lịch sử Git. Không di chuyển hoặc xoá dữ liệu người dùng.

## Phạm vi thực hiện

Giữ nguyên hai trang, toàn bộ 8 công cụ ở mỗi trang, 16 cẩm nang Sức khoẻ, 28 cẩm nang Tâm trạng, 12 khoảng nhỏ, minh hoạ, dock và các lối mở từ Tìm kiếm/Việc/Đã lưu/Bộ sưu tập. Không đưa lại các trang tạm dừng hoặc sổ thay thế của v516.

| Khu hiện có | Nội dung/công dụng được giữ | Giới hạn và dữ liệu |
| --- | --- | --- |
| Sức khoẻ / Nhịp sống | Sổ nước, bữa ăn, nhịp ngủ và liên kết công cụ | Số liệu do người dùng nhập; không đo bằng cảm biến hoặc suy ra mục tiêu cho mọi người |
| Đi khám | Ba checklist ngữ cảnh và phiếu 5 mục tuỳ chọn | Bản tạm trong React state; không phân tích triệu chứng; bảo vệ trước khi rời trang |
| Hỗ trợ | Chuẩn bị câu hỏi, mở hướng dẫn kênh bệnh viện | Không cung cấp bác sĩ/chat/đặt lịch/điều phối |
| BHYT | Giấy tờ và nguồn cơ quan chính thức | Không đại diện BHXH/VNeID, không đọc hồ sơ hoặc xác nhận quyền lợi |
| Thuốc | Các câu hỏi để trao đổi với bác sĩ/dược sĩ | Không kê đơn, tính liều, dò tương tác hoặc tự thay đổi điều trị |
| Phòng bệnh | Kiến thức chung có nguồn | Không phải cam kết ngăn ngừa bệnh; hỏi nhân viên y tế về trường hợp riêng |
| Khẩn cấp | Mở chức năng gọi 115 và thông tin cần nói | Chỉ dùng ngữ cảnh Việt Nam; không xác nhận cuộc gọi, không điều phối cấp cứu; không chờ nhập liệu |
| Cẩm nang Sức khoẻ | 16 nội dung và các nguồn gốc | Giữ ngày đọc nguồn cũ 02/10/2026; ngày rà soát kỹ thuật không phải ngày kiểm định y khoa |
| Tâm trạng / Cảm xúc | Gọi tên cảm xúc, mức sức tự cảm nhận, viết một dòng | Không tính điểm, sàng lọc hoặc dự đoán; gợi ý cố định được gọi rõ là để tự chọn |
| Thả lỏng | Bộ đếm nhẹ, thở tự nhiên và chú ý xung quanh | Không đo hơi thở/hiệu quả; có thể bỏ qua/dừng, không dùng khi lái xe; dừng khi khó chịu |
| Xả lòng | Bốn dòng và lá thư chưa gửi | Bản tạm; không gửi tự động, không suy đoán nội dung |
| Không khí | Màu nền và âm thanh tổng hợp | Không micro; chỉ phát khi yêu cầu, dừng theo thời gian/ẩn trang/rời trang |
| Một bước | Chọn một việc nhỏ, tự đánh dấu, xem trước để thêm Việc | Không xác nhận hoàn thành ngoài thực tế hoặc bắt buộc tiến độ |
| Cùng bạn | Lời nhắn nháp, câu hỏi và lời hẹn | Không tự gửi, truy cập danh bạ hay đặt cuộc hẹn |
| Góc vui | Các hoạt động và ghi một điều dễ chịu | Tự chọn; không hứa hẹn cải thiện cảm xúc |
| Cẩm nang & khoảng nhỏ | 28 bài, 12 tình huống và nguồn WHO/NHS | Biên soạn phổ thông; không thay thế thăm khám hoặc trị liệu |

## Những thay đổi kỹ thuật

1. Thêm lối mở “Công dụng & riêng tư” gọn trong hệ thiết kế hiện có. Giải thích công dụng, giới hạn, nguồn bên ngoài và từng đường lưu dữ liệu, không chỉ đặt một dòng miễn trừ.
2. Phiếu Sức khoẻ vẫn có thể sao chép/tải/lưu Bộ sưu tập. Lưu bản sao vào Bộ sưu tập bắt buộc có xác nhận riêng trước thao tác ghi; thông báo khác nhau cho khách và tài khoản. Hàm xử lý cũng chặn khi chưa xác nhận, không chỉ nút bị vô hiệu.
3. Bản Tâm trạng sang Nhật ký tiếp tục qua xem trước. Thông báo nơi lưu hiện tại và yêu cầu xác nhận. Đổi tài khoản, nội dung hoặc lựa chọn đồng bộ sẽ huỷ xác nhận trước đó.
4. Thêm xác nhận xoá bản tạm: Sức khoẻ xoá phiếu/dấu tích/gần đây; Tâm trạng xoá bản viết/lựa chọn/bản hẹn/bước nhỏ/khoảng nhỏ và dừng âm thanh/bộ đếm. Không xoá Nhật ký, Việc, Bộ sưu tập hay bản xuất đã có.
5. Panel Tâm trạng dùng vùng thân cuộn riêng, tiêu đề/nút đóng cố định và xử lý visualViewport khi bàn phím mở. Không đổi giao diện các trang khác.
6. Mô tả phạm vi đồng bộ Nhật ký nay nói rõ có cảm xúc và mức sức tự ghi từ Tâm trạng.

## Đường dữ liệu thực tế

| Hành động | Nơi nhận | Điều cần giải thích |
| --- | --- | --- |
| Điền phiếu, chọn cảm xúc, viết nháp | State trong lượt mở | Không tự lưu bền vững. Thoát/khoá/tải lại có thể làm mất |
| Lưu phiếu vào Bộ sưu tập | appStorage / bản ghi collections; đồng bộ tài khoản nếu thành viên | Đồng ý rõ trước mỗi bản sao; không có lựa chọn chỉ-thiết-bị riêng cho từng mục collections |
| Lưu Tâm trạng vào Nhật ký | Life device store theo owner; diary account record nếu đã bật consent.diary | Xem trước + xác nhận. Bật đồng bộ sau có thể chuyển cả nhật ký đã lưu |
| Sao chép / tải .txt | Clipboard / hệ thống tải của trình duyệt | Ra ngoài phạm vi xoá của trang; người dùng tự quản lý bản sao |
| Cò Vàng đọc dữ liệu được phép | Ngữ cảnh trợ lý giới hạn | Có thể đọc mức sức đã lưu nếu nhóm “Hoạt động & lựa chọn của bạn” đang bật; toàn văn nhật ký không được chiếu vào context |
| Mở trang nguồn | Website WHO/NHS/BHXH/bệnh viện | Website ngoài có chính sách riêng; app không đại diện, bảo trợ hoặc gửi phiếu cho họ |

Các bản đã lưu trước cập nhật vẫn được giữ. Không tuyên bố dữ liệu không nhạy cảm chỉ vì do người dùng tự ghi hoặc được lưu cục bộ.

## Điều kiện phát hành còn mở — không được tuyên bố đã đủ điều kiện

- **Google Play:** chính sách Play Console Requirements yêu cầu Organization cho health apps. Giữ các chức năng/thông tin sức khoẻ này không tự trở thành phù hợp tài khoản Personal sau khi đổi lời văn hoặc thêm đồng ý. Cần xác lập đúng tài khoản/được kho xác nhận cách áp dụng trước khi nộp. Khai báo sức khoẻ phải phản ánh cả hai trang và các phần liên quan trong toàn app.
- **Apple:** 5.1.1(ix) áp dụng cho dịch vụ thuộc lĩnh vực quản lý chặt như healthcare hoặc đòi hỏi thông tin nhạy cảm. Phải đánh giá mục đích, dữ liệu và tư cách phát hành của bản native; không kết luận mọi tiện ích ghi chép đều bắt buộc pháp nhân, cũng không kết luận hai trang này chắc chắn được nộp cá nhân.
- Cần hoàn thiện chính sách riêng tư HTML công khai không cần đăng nhập, chủ thể chịu trách nhiệm/liên hệ, lưu giữ/xoá dữ liệu và bên xử lý thực tế; khai báo Data safety/App Privacy khớp bản build. Panel giải thích trong hai trang không thay thế chính sách toàn ứng dụng.
- Nội dung y tế cần chủ sở hữu biên tập, quy trình kiểm tra nguồn và chuyên môn thích hợp theo mức rủi ro. Nguồn dẫn WHO/NHS không đồng nghĩa họ đã thẩm định app. Chưa thực hiện kiểm định lâm sàng trong lần sửa này.
- Cần rà soát toàn bộ SDK, mạng, phân quyền/đồng ý, bản sao lưu và các trang có nội dung liên quan (Ăn uống, Sự Cố, Giấy tờ, trợ lý) trước khai báo toàn app. Chưa đo lưu lượng của bản native trong lần sửa này.
- Chưa có AAB/IPA ký phát hành, kiểm thử thiết bị thật, tài khoản kho hoặc kết quả xét duyệt. Quyết định duyệt thuộc từng kho. Không có chế độ che chức năng chỉ dành cho người xét duyệt.

## Căn cứ chính sách kiểm tra ngày 04/11/2026

- Google Play Console Requirements: https://support.google.com/googleplay/android-developer/answer/10788890
- Health app categories: https://support.google.com/googleplay/android-developer/answer/13996367
- Health Content and Services: https://support.google.com/googleplay/android-developer/answer/16679511
- Apple App Review Guidelines, 1.4.1, 5.1.1, 5.1.1(ix), 5.1.3: https://developer.apple.com/app-store/review/guidelines/

Đây là hồ sơ phạm vi/kỹ thuật để chuẩn bị phát hành, không phải chứng nhận tuân thủ hoặc cam kết xét duyệt.
