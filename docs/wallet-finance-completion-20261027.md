# Ví tự lập: hoàn thiện kết nối đặc tả quản lý tài chính

Đối chiếu tài liệu 18 trang “Đặc tả quản lý tài chính cho Tôi Tự Lập”, bản đề xuất 1.0, 26/10/2026. Nâng cấp tiếp phần Kỳ này đã có trong v471, không thay ý nghĩa số dư thủ công hay dữ liệu cũ.

## Phạm vi đã triển khai

- Kỳ linh hoạt; sáu hũ có tên và thứ tự sửa được; nháp, chia thử, xem lại và điều chỉnh nguyên tử.
- Chung phép chi ròng và nợ còn lại giữa Ví, Việc, Hôm nay, Trợ lý và thẻ nguồn. Trả một phần, hoàn tiền liên kết khoản gốc; tiền hoàn không thành thu nhập, không tự sửa số dư.
- Hoàn tiền sau chốt/chuyển kỳ giữ nguyên bản chốt. Khoản chuyển tiếp cần xác nhận lại tổng phải trả; không tự mở lại các bản lịch sử hoặc bịa số nợ mới.
- Quỹ đóng góp/sử dụng/đối chiếu; liên kết phần dành. Tổng dùng lũy kế có mốc, phát hiện sửa dữ liệu cũ.
- Xem trước nguồn Cần mua, Ăn uống, Nhà, Giặt đồ, Chuyển phòng, Chia tiền, Đi chơi, Cân nhắc mua và Sự cố; không nhập cọc có thể hoàn thành chi. Cùng nguồn cập nhật cùng dòng; nguồn sửa/xóa không tự sửa/xóa sổ tài chính.
- Việc/Lịch giữ tham chiếu đúng kỳ hoặc hóa đơn; đọc nợ hiện hành, có đường mở nguồn, không tự xác nhận thanh toán.
- Chi đã ghi nhóm theo hũ; Cân nhắc mua và Đừng mua vội xem tác động đến phần dành.
- Tám bài Sổ tay có nguồn video. Ví dụ minh họa tách dữ liệu thật.
- Kế hoạch là thẻ, tổng kết là ghi chú, bản xuất PDF là tệp riêng. Không tự công khai lên hồ sơ/Nổi bật. PDF có phông tiếng Việt, chia trang và bản chụp nội dung tại thời điểm tạo.
- Nhận diện revision/idempotency, kiểm tra lưu/đọc lại và bản cũ. Xung đột cho so sánh bản đang lưu với bản đang nhập. Chủ tài khoản được tách theo cơ chế đang có.

## Kiểm chứng

- 1.417/1.417 kiểm tra trong toàn bộ bộ Node đạt sau bổ sung hoàn tiền/chuyển kỳ và sửa lỗi Hôm nay.
- 14/14 kiểm tra hồi quy liên kết tài chính và giao diện Việc đạt sau chỉnh số tiền trên thẻ nổi bật.
- TypeScript và build Worker có kiểm tra cấu trúc đạt ở mốc trước kiểm tra giao diện; bản phát hành chạy lại build theo cùng quy trình.
- Browser với dữ liệu giả: 6 triệu, 600 nghìn dự phòng, 2 triệu bắt buộc, bốn hũ 850 nghìn; trả 1 triệu rồi hoàn 200 nghìn cho kết quả chi ròng 800 nghìn, nợ 1,2 triệu, cần giữ 5,2 triệu và chờ đối chiếu.
- Browser: tạo mốc Lịch và việc đúng khoản; tải lại vẫn còn ghi chú/tài liệu; tạo thư mục phù hợp cho ghi chú/PDF; không ép sang thư mục sai loại.
- Browser: mở đúng món tại Cần mua, sửa giá 100 nghìn thành 120 nghìn, cảnh báo cũ/mới, xác nhận cập nhật giữ một khoản.
- Browser: hai cửa sổ cùng dữ liệu. Bản cũ bị từ chối, nháp giữ nguyên; tải bản mới hiển thị so sánh trước khi chọn tiếp.
- 320/430 px qua hai iframe thật của app; chữ 150%; 320 px không tràn ngang, bảng hũ một cột. Panel ở vùng nhìn cao 360 px giữ nút xác nhận trong vùng nhìn; vùng nội dung cuộn riêng. Đây là mô phỏng vùng nhìn thấp, không phải bàn phím iPhone vật lý.
- PDF thật được tạo bằng cùng hàm của app, trích xuất tiếng Việt và kiểm tra hình hai trang A4; chuỗi dài, tiêu đề dài và ngắt trang không bị tràn.

## Giới hạn kiểm chứng

- Môi trường trình duyệt điều khiển không trả về sự kiện tải file Blob khi bấm liên kết PDF. Đã xác nhận tạo được Blob PDF và liên kết có tên tệp; chưa xác nhận việc lưu file trên một iPhone thật. Có thêm lựa chọn Mở PDF để dùng trình xem/chia sẻ của trình duyệt.
- Chưa thực nghiệm đồng bộ trên hai thiết bị vật lý. Có kiểm tra hai cửa sổ, kiểm tra cô lập chủ, lỗi dung lượng và bản sao bằng mã; giữ nguyên cơ chế đồng bộ tùy chọn hiện tại.
- Không thêm ngân hàng, thanh toán tự động, chia sẻ tài chính hay thông báo đẩy khi ứng dụng đóng. Đây là phần tách dự án trong đặc tả, không phải nút giả hứa khả năng chưa có.
- Dữ liệu kiểm tra chỉ nằm ở bản preview. Trang khung QA tạm đã gỡ trước khi đóng gói; không có tiền hay giao dịch mẫu được cài vào bản phát hành.

## Kiểm tra tiếp sau v472

- Đã mở thật đường Tôi → Đã lưu → bản PDF → Mở Ví; tham chiếu mở đúng tài liệu đã chọn, không mở một kế hoạch khác.
- Phát hiện và sửa lỗi đặt lại việc liên kết: bản trước chỉ bỏ qua việc trùng dù người dùng sửa tên/hạn. Bản mới đọc việc đã có, cập nhật cùng ID và giữ ghi chú/trạng thái chờ. Mỗi chế độ Lịch/Việc có bản nhập riêng.
- Có baseline cho tên/hạn của việc. Đọc lại kho khách ngay trước ghi; ghi có điều kiện và chỉ hợp nhất khóa tác vụ, giữ thay đổi không liên quan ở cửa sổ khác. Bản lỗi hoặc lỗi dung lượng không được báo lưu thành công.
- Đã kiểm tra hai cửa sổ trên trình duyệt: A sửa và lưu; B giữ nguyên bản nhập, bị chặn và nhìn thấy hai bản; chỉ cập nhật sau khi chọn rõ bản muốn giữ. Đổi tên và hạn sang 30/10 vẫn giữ đúng một việc, không tăng tổng mục trong Việc.
- Thêm kiểm thử máy chủ dùng SQLite và luồng xác thực thật của ứng dụng (chỉ giả lập phản hồi nhà cung cấp danh tính). Kế hoạch, hoàn tiền, ghi chú, tài liệu PDF và tham chiếu thư mục khôi phục nguyên vẹn qua phiên đăng nhập mới; chủ khác không được đọc/ghi; revision cũ và bản hoàn tiền hỏng bị từ chối. Đây là kiểm thử phiên, không phải hai iPhone vật lý.
- Khi rời màn hình trong lúc tạo PDF, kết quả muộn không lưu thêm tài liệu hoặc tạo URL không còn người dùng. Mỗi ID tài liệu có phiên xem riêng. URL PDF giữ thêm một phút sau khi đóng panel để trình duyệt di động còn thời gian nhận file.
- Nút Mở PDF tạo được tab Blob; môi trường trình duyệt điều khiển từ chối quan sát giao thức Blob (chỉ cho HTTP/HTTPS). Không thay ứng dụng hay nới chính sách để vượt giới hạn này. Không coi việc không quan sát được tab/tải Blob là bằng chứng PDF hỏng; vẫn chưa xác nhận lưu tệp trên iPhone thật.
- Bộ kiểm tra toàn ứng dụng: 1.420/1.420 đạt. Sau đó kiểm tra thêm giới hạn dung lượng của cả kho trước khi ghi; 55/55 kiểm tra tài khoản, lưu trữ và liên kết tài chính đạt với điều kiện bổ sung này. Dữ liệu quá giới hạn bị từ chối trước khi thay bản cũ.

## Kiểm tra tiếp sau v473

- Sửa trường hợp đã ghi trả đủ rồi xóa số dự kiến: tổng và nợ còn lại trở về trạng thái chưa biết; số dư chưa phân không được tính như thể khoản đó bằng 0. Khi nhập lại tổng, nợ và trạng thái trả được tính từ các lần ghi trả thực tế trừ phần hoàn.
- Khoản đã được hoàn hết cũng cập nhật trạng thái đúng khi thay tổng giữa số dương, số 0 và ô trống. Bản nháp kỳ không cho nhập tổng thấp hơn số đã trả ròng.
- Không chuyển phần dành ra khỏi hũ đang có khoản hoặc lần chi chưa biết số tiền; cách chia thử phần còn lại cũng yêu cầu bổ sung khoản chưa gán chưa rõ số tiền. Dòng tiền hiển thị “Chưa biết” khi một khoản đang cần đối chiếu, không thay số chưa rõ bằng 0.
- Khoản cũ có cờ trả không khớp với các lần thanh toán được hiển thị theo dữ liệu thanh toán mà không tự ghi đè bản lưu. Lần người dùng chủ động lưu mới ghi lại trạng thái; so sánh bản thiết bị và tài khoản, phát hiện cửa sổ cũ và xử lý lỗi dung lượng vẫn giữ nguyên. Khoản cũ chỉ đánh dấu đã trả, không có lần thanh toán liên kết, giữ ý nghĩa đánh dấu của người dùng.
- Nếu khoản của kỳ đã chốt có nợ chưa biết, có thể chuyển nó sang kỳ mới mà vẫn để trống số tiền. Văn bản kỳ đã chốt không đổi và không tạo số nợ giả.
- Kiểm tra trên bản xem trước với dữ liệu giả: khoản 1 triệu đã trả, xóa tổng, đối chiếu tiền hiện có, xem lại khoản báo “Chưa biết”; nhập lại tổng 1,5 triệu thì nợ còn 500 nghìn. Tải lại giao diện và trạng thái liên quan tiếp tục dùng cùng số liệu.
- Đã kiểm thử chế độ khách, đồng bộ tài khoản đã chọn, bật đồng bộ, tài khoản trên trình duyệt mới, bản thiết bị/tài khoản khác nhau, ghi từ cửa sổ cũ và lỗi lưu thiết bị. Các kiểm thử dùng dữ liệu mô phỏng; không đọc hay sửa Ví thật của người dùng.
- Việc lưu PDF vào Tệp trên iPhone thật, bố cục khi bàn phím iOS mở và đồng bộ giữa hai thiết bị vật lý vẫn chưa được nghiệm thu trên phần cứng thực tế.
