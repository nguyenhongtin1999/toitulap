# Tích hợp đặc tả tìm và thuê nhà

Nguồn: `Toi-Tu-Lap-Dac-ta-tim-va-thue-nha(1).docx`, SHA-256 `e3ea465e705ca32cc73e96d271158cdd9305bf84a39de0366a712732e1a0b2ad`. Đọc toàn bộ 273 đoạn và hàng bảng, không chỉ phần đề xuất màn hình. Bản nền là Site v482, commit `521de5a84086069e568b6976cb7e3bab497e9857`; giữ các cập nhật bếp của bản nền.

## Phạm vi được triển khai

- Giữ mini app Chỗ ở & chuyển phòng và ba mục cũ. Thêm chặng bắt đầu nhanh, tìm/lọc sáu phòng, lựa chọn tối đa hai phòng để đối chiếu, tên hai phòng luôn dễ thấy và vùng bảng cuộn riêng.
- Hồ sơ từng phòng có bốn mục Thông tin, Đi xem, Hỏi rõ, Hồ sơ. Chỉ tên là bắt buộc. Tiền trống khác số 0. Nguồn biết phòng không tạo nhãn đã xác minh.
- Lần xem ngày/tối riêng; quan sát tách nguồn và kết quả; câu hỏi và phản hồi; chiều đi/về có thời gian, phương tiện và phút riêng. Giữ sáu tiêu chí phù hợp cá nhân cũ, chỉ ưu tiên thứ tự, không tạo điểm hoặc xếp hạng an toàn.
- Trước khi chọn để lập kế hoạch có phần xem lại điều còn chưa rõ; lựa chọn không đặt phòng, ký hay trả tiền.
- Bản đọc hợp đồng có sáu nhóm điều khoản, nơi giữ dự thảo, phiên bản, ngày, nguồn và trạng thái. Thay đổi giữ lịch sử, không điền mức tăng mặc định hoặc đánh giá hiệu lực từ công chứng.
- Đợt nhận/trả riêng và không đổi loại bản đã lưu. Đợt trả liên kết bản nhận, chọn từng tài sản để ghi hiện trạng mới; không sao chép điều kiện cũ thành điều đã kiểm tra lúc trả. Sổ tài sản giữ số lượng, sở hữu, được giao, hiện trạng, nơi giữ bản gốc và phản hồi. Điện/nước có bản riêng và đơn vị riêng.
- Chi phí tháng và tiền cần có ban đầu tách riêng. Cọc chưa nhận không giảm tiền cần chuẩn bị. Ghi nhiều lần thực trả/nhận, khấu trừ đang trao đổi/đã thống nhất/còn khác ý, lịch sử thay đổi khấu trừ và bảng đối chiếu cọc.
- Bản xem trước từ phòng sang kế hoạch và từ kế hoạch sang Ví dùng nguồn ổn định, không trùng; chặn bản xem trước đã cũ, bảo vệ khoản Ví đã trả hoặc có thanh toán liên kết. Lịch sử tại Chuyển phòng **không tự hạch toán tiền thực tế trong Ví**; giao diện nói rõ cần chủ động đối chiếu tại Ví. Dự tính hoàn chưa nhận vẫn là khoản chưa có trong tiền thực có.
- Giấy tờ mở hai bộ hồ sơ chuẩn đang có, kèm ngữ cảnh đúng phòng và bản đọc hợp đồng; không tạo kho hồ sơ trùng hoặc đánh dấu checklist chung cho từng phòng.
- Việc chỉ nhận bản ghi mới có lựa chọn Theo dõi. Lịch mở bản nháp để người dùng chọn ngày/giờ, giữ định danh và nút mở đúng bản gốc. Giữ luồng chọn checklist bàn giao cũ để thêm vào Việc.
- Soạn lời nhận đúng ngữ cảnh câu hỏi hoặc đợt bàn giao, người dùng tự xem và gửi. Mua sắm chỉ nhận món đã chọn. Điều kiện bếp được xem trước từng trường, chỉ cập nhật các trường người dùng chọn. Ở ghép và Sự cố mở công cụ phù hợp đang có.
- Đã lưu/Bộ sưu tập dùng cùng thẻ nguồn: phòng, bản đọc và đợt bàn giao vào Thẻ; quan sát/câu hỏi vào Ghi chú. Không giả lập tài liệu, tệp hoặc ảnh; không thêm nút giữ mini app trên thanh tiêu đề. Xóa tham chiếu không xóa phòng, hồ sơ hoặc tiền gốc.

## Dữ liệu và riêng tư

`Moving version 1` được mở rộng tùy chọn bằng `housing`, `Room.review` và `MoveCost.ledger`. Đọc bản cũ không ghi migration ngầm hoặc tạo hàng mới. Giữ nguyên id, tiền, chọn phòng, tiêu chí, ghi chú và dấu tích cũ. Bàn giao cũ có nhãn chưa phân loại; chỉ gắn vào một đợt khi người dùng chọn. Khoản cũ hoàn tất có `legacySettled`, không bịa ngày hoặc lần thanh toán. Bản cũ chưa biết số tiền vẫn hiện chưa rõ trong đối chiếu.

Validators dùng chung luồng thiết bị, tài khoản, xuất/nhập và sao lưu. Giữ giới hạn 140.000 ký tự của Moving; có giới hạn hàng, phiên bản và bản nháp. Khi đầy hoặc sai dữ liệu, giữ bản đang nhập và cung cấp xuất bản riêng. Baseline của từng bản ghi và baseline nhóm trên Life Provider ngăn ghi đè thay đổi từ tab khác. Khi lỗi ghi, không gọi thông báo thành công hoặc đóng biểu mẫu. Khi đóng bản đã sửa, giữ bản nháp cùng baseline gốc; có màn hình xem bản gốc mới để người dùng tự đối chiếu.

Phạm vi tệp chọn đúng phương án văn bản được tài liệu cho phép: lưu **nơi giữ bản gốc**, không tải ảnh/hợp đồng mới. Không có nút tải giả hoặc tuyên bố tệp đã được lưu. Dữ liệu theo chủ sở hữu và lựa chọn đồng bộ hiện có; không đẩy lên Tôi, Nổi bật hoặc bài công khai. Không gửi tin, ký hợp đồng hoặc chuyển tiền tự động. Không thêm sự kiện phân tích chứa nội dung riêng tư.

## Nội dung và nguồn

Tám bài ngắn biên soạn mới, dẫn video Giang Ơi và mốc đoạn; không đóng gói bản chép lời hoặc media gốc. Bản ghi nguồn được rà soát ngày 29/10/2026. Link Luật Nhà ở 79/VBHN-VPQH trên Công báo, khuyến cáo PCCC Công an Khánh Hòa và văn bản tố tụng 99/VBHN-VPQH được giữ để tra cứu; ứng dụng không đưa ra kết luận pháp lý cho một giao dịch.

Thủ tục cư trú được đối chiếu lại với hướng dẫn của Cổng Chính phủ đăng 26/10/2026, dẫn Quyết định 5860/QĐ-BCA-C06 và CT01 theo Thông tư 116/2026/TT-BCA. Nguồn CT01 hiện có trong app được xác nhận còn phù hợp; không thay bằng mẫu 2025 từ một trang tra cứu cũ. Liên kết cư trú và mốc đọc riêng trong Giấy tờ được cập nhật. Không sao chép phí hoặc thời hạn thành quy tắc chung trong phần Chuyển phòng.

## Đối chiếu nghiệm thu

| Mã | Phần kiểm tra |
| --- | --- |
| T01–T03 | Tạo chỉ tên; nguồn tin không suy diễn; nhiều tiêu chí cá nhân không che lối ra còn chưa rõ |
| T04–T07 | Ngày/tối độc lập; đi/về riêng; thấy tivi không thành đồ được giao; đã gửi khác phản hồi |
| T08–T09 | Điều khoản tăng để trống; không tạo phán quyết từ tình trạng công chứng; lưu phiên bản |
| T10–T12 | 3,6 triệu/tháng; ban đầu 9,5 triệu; không trừ cọc dự kiến; 0 khác trống; cọc 6 - 0,5 - 3 = 2,5 triệu |
| T13 | Nhập Ví lặp không trùng, bảo vệ đã trả và paymentFor; bản xem trước cũ không ghi |
| T14 | Đọc dữ liệu v1 nhiều lần không sửa/nhân bản, giữ dấu cũ và không bịa ngày trả |
| T15 | Đúng loại thư mục, thẻ dùng chung với nguồn, xóa tham chiếu không xóa nguồn, điều hướng đúng id |
| T16 | CSS kiểm tra cú pháp cho Safari 16; kiểm tra trình duyệt ở 320/390/430, sáng/tối, chữ lớn, khung thấp và cuộn riêng |
| T17 | Lỗi ghi và stale revision giữ form, nháp giữ baseline và đi qua backup, nguồn thiếu không mở nhầm |

Kiểm thử tập trung: `tests/housing-domain.test.mjs` và `tests/housing-ui.test.mjs`; kiểm tra hành động thực tế của controller qua `housing-ui-smoke.tsx`. Controller kiểm tra thất bại ghi thật tại ranh giới Provider, khôi phục nháp, lưu thanh toán có xác nhận, từ chối snapshot Ví cũ và chỉ cập nhật trường bếp được chọn. Không mô phỏng trình duyệt hay gọi đây là kiểm tra Safari thiết bị thật.

Kiểm tra trình duyệt đã thực hiện trên bản preview: chỉ tên và tiền chưa biết; đóng/mở bản nháp; lưu lần xem; hợp đồng dài tại 320 × 480 (nội dung cuộn tới cuối, nút lưu vẫn hiện); 390 và 430 pixel; chữ lớn; sáng/tối; hai phòng và tổng tháng 3,6 triệu; xem lại trước khi chọn; preview cọc/thuê kỳ đầu; tạo đợt nhận; tài sản vẫn chưa rõ sở hữu/được giao; Giấy tờ và quay lại giữ đúng phòng/mục; Lịch lưu và mở đúng lần xem dù phòng được chọn để lập kế hoạch là phòng khác. Đo DOM xác nhận chiều rộng trang 320/390 bằng scrollWidth, vùng bảng so sánh cuộn chủ đích.

## Giới hạn xác nhận

Chưa thử trên iPhone/Safari vật lý hoặc bàn phím hệ điều hành thật; khung thấp chỉ kiểm tra bố cục khi vùng hiển thị thu hẹp. Chưa thử nghiệm sử dụng với người thuê nhà thực tế hoặc rà soát pháp lý từng giao dịch. Các điều này không được mô tả là đã hoàn thành. Đẩy thông báo ngoài app, kho ảnh/hợp đồng tải mới và chia sẻ bản xem trước không nằm trong phương án lưu chữ đã chọn; không tạo giao diện thành công giả.

## Kết quả kiểm tra cuối

- Build phát hành: kiểm tra nội dung, TypeScript, Vinext và kiểm tra artifact Worker/manifest đều đạt.
- Bộ kiểm thử toàn ứng dụng: 1.532 bài, 1.531 đạt ở lượt chạy đồng thời; một bài smoke Bếp 3D vượt giới hạn 90 giây khi chạy cùng các tác vụ khác. Chạy riêng `tests/mini-kitchen.test.mjs` đạt 16/16, gồm cả SVG fallback và ranh giới 3D native (117,5 giây cho cả hai kịch bản; 120,8 giây cho file).
- Sau bổ sung lời nhắc đối chiếu bàn giao: `tests/housing*.test.mjs` và `tests/task-hub.test.mjs` đạt 48/48. Controller mới kiểm tra bản nháp Lịch trỏ chính xác đợt bàn giao, không tự lưu lời nhắc, mở lại dùng cùng id lời nhắc đã lưu. Quan sát và ngày bàn giao không bị tự dùng làm hạn của Việc.
- Sau tinh chỉnh giao diện cuối, bài kiểm tra CSS cho Safari 16 và controller đều đạt. Preview xác nhận hai tên phòng được giữ dễ thấy ở 320 px, không tràn ngang toàn trang.
- Kiểm tra `git diff --check` đạt. Không đóng gói trang hoặc dữ liệu thử trên trình duyệt vào mã phát hành.

Bản nguồn/gói này dành cho lần nâng cấp sau v482. Xác nhận phiên bản và trạng thái phát hành qua kết quả Sites; không dùng kết quả build để tự tuyên bố ứng dụng đã lên production.

## Khắc phục sau đối chiếu v483 · 29/10/2026

Lần đối chiếu sau phát hành tái hiện ba lỗi chưa có trong kiểm thử trước đó. Vì vậy, kết quả kiểm tra v483 ở trên không được hiểu là đã nghiệm thu đầy đủ mọi thao tác.

- Nút “Sửa bản ghi chung” của đợt bàn giao nay dùng hành động mở biểu mẫu chỉnh sửa, tách khỏi hành động xem bản ghi. Lưu hoặc hủy trở lại đúng đợt, không thêm một màn hình giống hệt vào lịch sử Trở về. Bản không còn phòng gốc được giữ để xem và vô hiệu hóa nút sửa. Lần sửa vẫn giữ loại nhận/trả và lịch sử phiên bản.
- Khi chọn loại công tơ, đơn vị kWh/m³ được cập nhật ngay trong dữ liệu đang nhập. Bản nháp giữ số thập phân chưa chuyển đổi, mở lại đúng loại và đơn vị; chỉ chuẩn hóa số khi người dùng lưu bản ghi. Lỗi ghi vẫn giữ biểu mẫu mở, không báo thành công giả.
- Phần tổng hợp Việc dùng cùng phép tính số tiền còn lại với Chuyển phòng, thay vì chỉ đọc dấu hoàn tất cũ. Đã ghi trả/nhận đủ không còn bị đếm là khoản đang chờ; phần trả một phần và chưa biết số tiền vẫn cần đối chiếu. Không sửa dấu hoàn tất hoặc lịch sử nguồn khi tạo phần tổng hợp.

Kiểm thử mới đã tái hiện lỗi trước khi sửa và đạt sau khi sửa: cả hai chiều đổi loại công tơ, lỗi ghi/giữ nháp/mở lại/lưu, nút sửa đúng đợt và lịch sử Trở về, sửa ngày/phản hồi/theo dõi mà giữ bản trước. Ma trận 18 trường hợp kiểm tra chi/cọc/hoàn với tiền chưa biết, số 0, trả một phần, nhiều lần trả đủ, vượt dự tính và dấu hoàn tất cũ. Bộ kiểm tra Housing + Việc đạt 49/49; controller gồm 60 lượt dựng giao diện và kiểm tra hành động. Đây không phải xác nhận đã thử trên iPhone/Safari vật lý.

Preview trình duyệt: kiểm tra khung ứng dụng 410 px, panel 390 px, input 16 px và nút chân panel đủ 44 px, còn trong vùng nhìn thấy. Tạo đợt nhận, mở nút sửa, lưu nội dung và “Tôi đã gửi”, thấy một phiên bản trước; đóng trở về đúng hồ sơ phòng. Chọn nước, nhập `42,25`, giữ nháp, tải lại trang, mở lại đúng loại/đơn vị/số/ghi chú rồi lưu; đợt gốc hiển thị `42.25 m³`. Dữ liệu thử chỉ ở preview, không nằm trong gói phát hành.
