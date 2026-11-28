# Tôi Tự Lập — kết quả triển khai chuẩn bị phát hành, 04/11/2026

Mục tiêu truyền thông 01/01/2027; đã chấp nhận xuất hiện sớm trên kho. Giữ hai trang Sức khoẻ và Tâm trạng của v517. Báo cáo phân biệt mã đã làm, kiểm tra đã chạy và điều kiện chưa được nghiệm thu.

## Kết quả cụ thể

| Hạng mục | Kết quả hiện tại | Giới hạn |
| --- | --- | --- |
| Kiểm kê dữ liệu | 43 khoá bản ghi tài khoản; liệt kê riêng kho trên máy, IndexedDB, D1, R2 và các nhà cung cấp trong release/data-inventory.json và CSV | Đối chiếu mã nguồn, chưa phải đo toàn bộ lưu lượng bản native |
| Thông tin riêng tư | Có trang /quyen-rieng-tu và nội dung trong Cài đặt; sửa thông tin sai rằng hồ sơ không công khai | Chủ thể, email liên hệ, thời hạn log/backup và URL không cần đăng nhập chưa được xác nhận |
| Xoá tài khoản | Có lối trong Dữ liệu của tôi và trang /xoa-tai-khoan; xác nhận bằng cụm từ và kiểm tra đăng nhập gần đây | Không chạy xoá trên tài khoản người dùng thật trong lần kiểm tra này |
| Xoá trên máy chủ | Ghi nhận ý định xoá, chặn tải ảnh mới, đợi upload cũ; chép danh sách tệp trước FK cascade, gỡ blob theo lượt rồi xoá Firebase | Lỗi giữa các hệ thống được giữ để tiếp tục, không coi đã xong; mất phiên/phiếu cần đăng nhập lại |
| Bảo vệ người khác | Thử tài khoản khác, token sai, khả năng tiếp tục sai, lease đang chạy; giữ bài của thành viên khác riêng tư khi nhóm do chủ bị xoá được giải thể | Không chuyển quyền quản trị ngầm; bản sao ngoài hệ thống không thể xoá từ xa |
| Dữ liệu máy hiện tại | Dọn namespace chủ sở hữu, bản chờ, PIN, nhạc/playlist và bản xem lại màn hình thuộc tài khoản | Thiết bị khác, file đã xuất và bản sao lưu hạ tầng cần xử lý riêng |
| Android prototype | Capacitor 8.6.0, React/Vite bundle cục bộ, Android project, Back, xuất/chia sẻ bản sao thử nghiệm, kiểm tra manifest | Chế độ khách; chưa nối auth/API sản xuất và chưa thay toàn bộ tải file web bằng adapter native |
| APK/AAB | Kiểm tra môi trường đã chạy và báo đúng thiếu SDK 36/JDK 21 | Chưa tạo binary; máy hiện có JDK 17, không có Android SDK |
| Điều kiện phát hành | Có release/readiness.json và lệnh npm run release:check | Hiện phải báo ready:false; không đồng nghĩa hai kho đã duyệt |

## Luồng xoá và bằng chứng

Người dùng đăng nhập gần đây, xem tên/contact của tài khoản sẽ xoá và nhập đúng “XÓA TÀI KHOẢN”. Trình duyệt đối chiếu owner đang hiển thị với owner trả từ máy chủ trước khi bắt đầu. Máy chủ kiểm tra cùng nguồn, header chủ sở hữu và auth_time đã được Firebase xác minh.

Sau xác nhận, máy chủ ghi ý định xoá và từ chối cấp phép tải ảnh mới. Các lượt tải đã bắt đầu có bản ghi bền vững; máy chủ đợi chúng kết thúc, gỡ các tệp đang chờ dọn rồi mới tạo manifest. Một giao dịch giữ bài của người khác riêng tư, xoá bản snapshot báo cáo liên quan và xoá tài khoản với các quan hệ FK. Upload bị treo không tự hết hạn để báo thành công; cần tiếp tục hoặc vận hành kiểm tra nếu tiến trình đã mất. Lỗi dọn ảnh cộng đồng trước đó cũng giữ khoá tệp để lượt xoá tài khoản có thể thử lại. Một phiếu ngẫu nhiên chỉ cho phép tiếp tục lượt xoá đó; máy chủ chỉ giữ hash. Mỗi lần gỡ tối đa 40 blob, có lease chống hai cửa sổ chạy cùng lúc. Chỉ sau khi không còn blob mới yêu cầu Firebase xoá đúng danh tính. Lỗi provider/kho ảnh không được báo hoàn tất.

Khi đã xong, trình duyệt dọn bản thuộc tài khoản trên máy hiện tại và đăng xuất. Nếu dọn IndexedDB bị chặn/lỗi, giao diện nói rõ còn bản trên máy cần xử lý. Bản khách và dữ liệu tài khoản khác được giữ.

Kiểm tra tự động dùng SQLite riêng, kho ảnh giả và provider giả, chạy mã xác thực/D1 thật. Không đọc hoặc xoá dữ liệu sản xuất. Cần thêm một cuộc diễn tập với tài khoản thử dùng một lần trên hạ tầng thực và thiết bị trước khi đánh dấu nghiệm thu.

## Những việc đã phát hiện ngoài hai trang

- Quyền riêng tư cũ bỏ sót hồ sơ/cộng đồng có thể chia sẻ. Đã sửa lời mô tả, không thay đổi audience của website.
- Xoá dữ liệu công cụ khác với xoá đăng ký/danh tính/ảnh. Đã tách hai hành động rõ ràng.
- Phân tích checklist gửi tới OpenAI đã có consent riêng. Ngữ cảnh Cò Vàng theo dữ liệu cho phép không bao gồm toàn văn Nhật ký; không được tuyên bố toàn bộ trợ lý luôn offline.
- Bản xem lại màn hình và nhạc nằm trong IndexedDB, cần tính vào riêng tư và dọn theo owner.
- Ba lỗi test cũ xuất phát từ tên Nhà ở, vị trí danh mục Thú cưng và parser bộ ngoại tuyến. Đã sửa kỳ vọng/parser theo nguồn hiện tại; không đổi nghiệp vụ để làm xanh test.

## Việc tiếp theo và chủ trì

| Ưu tiên | Đầu ra cần có | Người thực hiện |
| --- | --- | --- |
| P0 · trước chọn loại tài khoản kho | Xác nhận chủ thể phát hành phù hợp khi giữ nội dung sức khoẻ | Chủ dự án; xác minh chính sách trực tiếp với kho khi cần |
| P0 · trước chính sách chính thức | Tên pháp lý chủ thể, kênh hỗ trợ/riêng tư hoạt động, thời hạn lưu log/backup và quyền xử lý dữ liệu | Chủ dự án + rà soát pháp lý phù hợp |
| P0 · trước nộp kho | URL riêng tư/xoá tài khoản truy cập được không cần đăng nhập; không tự đổi audience site hiện tại | Chủ dự án chọn hosting/audience; sau đó kiểm tra truy cập |
| P0 · thử kỹ thuật | Cài môi trường Android, build debug, đo mở/khôi phục/back/keyboard trên điện thoại | Chủ dự án trên PC/Android; có thể dùng dự án mobile đã chuẩn bị |
| P0 · trước RC | Nối native auth/API/file storage, kiểm tra mạng/SDK và hoàn thiện Data safety/App Privacy | Phát triển + chủ tài khoản kho |
| P0 · trước mở rộng công khai | Chặn người dùng, báo cáo, kiểm duyệt, đầu mối hỗ trợ và nội quy cộng đồng | Phát triển + vận hành |
| P0 · trước phát hành | Đăng nhập/xoá tài khoản thật, restore drill, kiểm tra bảo mật, bộ ký, closed test/TestFlight phù hợp | Chủ dự án và người kiểm thử |

Không đăng ký công ty, trả phí, tạo tài khoản kho, chấp nhận hợp đồng nhà phát hành hoặc tự công khai website trong lần triển khai này. Không điền thông tin pháp lý còn thiếu bằng dữ liệu suy đoán.

## Căn cứ được đối chiếu

- Google Play Console requirements: https://support.google.com/googleplay/android-developer/answer/10788890
- Google account deletion: https://support.google.com/googleplay/android-developer/answer/13327111
- Apple account deletion: https://developer.apple.com/support/offering-account-deletion-in-your-app/
- Apple review, privacy and sensitive services: https://developer.apple.com/app-store/review/guidelines/
- Firebase accounts:delete: https://firebase.google.com/docs/reference/rest/auth#section-delete-account
- Capacitor environment/config: https://capacitorjs.com/docs/getting-started/environment-setup và https://capacitorjs.com/docs/config

Giữ tính năng sức khoẻ không tự trở thành đủ điều kiện Personal bằng cách đổi tên hoặc thêm thông báo. Google yêu cầu Organization cho health apps. Apple xét phạm vi dịch vụ và dữ liệu theo 5.1.1(ix). Quyết định cuối thuộc từng kho; công việc kỹ thuật ở đây không phải bảo đảm xét duyệt.
