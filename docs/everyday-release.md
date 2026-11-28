# Bản nâng cấp công cụ đời sống

Ngày: 28/09/2026. Nền kế thừa: v64, commit `64f7043c081e285b5885f34f16d2808f925ef9d6`. Không thay logo, khung avatar, máy nhạc, màn hình khóa hoặc cơ chế xác thực Firebase.

## Phạm vi đã triển khai

| Nơi mở | Hành vi dùng được |
|---|---|
| Khám phá | 22 hướng dẫn có nguồn nội bộ; chọn chủ đề quan tâm, tìm không dấu, lưu, tải bản đọc; mở đúng công cụ/biến thể |
| Hộp ghi nhanh / Việc | Ghi chú, ý tưởng, lưu trữ, chuyển thành việc theo lựa chọn; ngày dự kiến, hoàn thành, xóa/khôi phục |
| Cần mua gì? | Mức cần, lượng/đơn vị, giá tùy chọn, ngày/nơi thấy giá, mua/xóa/khôi phục, tìm, tổng phần đã biết, xem trước bản TXT/PNG |
| Ví tỉnh táo | Tiền thực có và khoản cần dành; dự tính đi chơi; chia hóa đơn đều/theo món/phần trăm, giảm giá/phí, đã trả; quỹ nhỏ, dòng tiền dự kiến, khoản chi đã ghi, so sánh món mua |
| Bếp của bạn | Ghi đồ đang có và ngày muốn kiểm tra; sáu ý tưởng món theo tên nguyên liệu, bộ lọc tránh món, chọn bữa và xác nhận đã ăn riêng; chuyển phần thiếu sang danh sách mua sau xác nhận |
| Soạn lời | Chín tình huống gồm báo chuyển, xin nghỉ, rủ nấu, lời chúc; bản nháp sửa/sao chép; không tự gửi |
| Nhà dễ thở | Thêm khách sắp đến, quần áo, phòng bừa; bản nhẹ và xác nhận đủ xong |
| Nhịp của bạn | Người dùng chọn tối đa hai việc hiển thị trong ngày nhẹ; nhật ký, mức sức tự ghi, mục tiêu tháng, nhìn lại tuần/tháng chỉ tính mốc đã ghi |
| Lịch | Lời nhắc một lần/ngày/tuần/tháng; sửa/tắt/đã xem, giờ yên lặng trên Hôm nay; tải ICS để tự nhập vào lịch điện thoại |
| Tính nhẩm | Bài ngắn tự chọn mức, trả lời/xem kết quả/dừng; không bảng xếp hạng hoặc phạt chuỗi |
| Cài đặt → Dữ liệu của tôi | Nhập bản sao JSON có xem trước, chọn nguồn từng nhóm, giữ các nhóm khác và ảnh hiện tại; tải bản trước khi thay; kiểm tra định dạng/dung lượng |
| Cài đặt → Ngoại tuyến | Chọn mang theo Cần mua, Soạn đồ, Nhà dễ thở; HTML độc lập không gọi mạng, cập nhật dấu tích và tải JSON để phục hồi |
| Quản lý tài khoản | Bản dự phòng thay đổi chưa đồng bộ theo tài khoản/lần mở trang, nhận diện xung đột; phục hồi bản của cửa sổ đã đóng |

Soạn đồ và danh sách trong hướng dẫn có bước chọn món cần mua, không tự đánh dấu đã chuẩn bị. Các mốc lịch và số tiền cũ có mục xem lại/chuyển thủ công; khóa dữ liệu cũ không bị xóa. Những lời nhắc lịch mẫu không còn hiển thị như lời nhắc cá nhân trên màn hình chính.

## Hợp đồng dữ liệu và các giới hạn

- D1 là bản tài khoản; các nhóm công cụ mặc định trên thiết bị, từng nhóm cần đồng ý mới gửi máy chủ. Quyền cũ không tự cấp quyền cho shopping/finance/diary/pantry. API dùng cùng kiểm tra chủ sở hữu/phiên bản hiện hành.
- Không cần migration D1 mới: dùng bản ghi JSON được kiểm tra qua allowlist/schema trong mô hình hiện hữu. Nhóm công cụ có giới hạn số dòng và 140 KB; tổng bản tài khoản 450 KB. Có xuất dữ liệu và thông báo khi không lưu được.
- Mỗi lần mở trang dùng ID hàng đợi riêng, kể cả tab sao chép sessionStorage. Sau tải lại, bản chưa đồng bộ cũ ở phần khôi phục của Quản lý tài khoản. Chỉ phục hồi sau khi cửa sổ nguồn đã đóng. Không tự thắng bản máy chủ khi cùng khóa đã đổi.
- Dữ liệu cục bộ không mã hóa bằng PIN; đăng xuất không xóa bản thiết bị; xóa dữ liệu trình duyệt có thể làm mất bản đó. Chưa có khả năng tải lạnh toàn app khi ngoại tuyến. Bản HTML tải về giữ tiến độ chỉ trong lần mở; cần tải JSON trước khi đóng.
- Bản nhập thay toàn bộ nhóm đã chọn, không gộp từng dòng. Không nhập token, mật khẩu, ảnh nhị phân hoặc lựa chọn đồng bộ. Chọn khôi phục là quyết định thay dữ liệu; nên tải bản hiện tại trước.
- Tiền đều là số VND do người dùng nhập. Ô trống không đồng nghĩa 0. Số thiếu không bị chặn thành 0. Chia phần lẻ nguyên đồng theo phần dư lớn nhất, bằng nhau theo thứ tự tên. Khoản dự kiến/đã trả/tiền cọc chưa hoàn không tự cộng thành tiền thực có. Tổng lớn dùng số nguyên chính xác.
- Gợi ý bữa không phải đánh giá dinh dưỡng, dị ứng hay an toàn món đang có. Ngày kiểm tra không phải hạn an toàn. Tham chiếu WHO về nguyên tắc an toàn thực phẩm đã kiểm tra 28/09/2026; không gán WHO là tác giả thực đơn.
- Lời nhắc chỉ hiển thị khi mở app. ICS là bản xuất; sửa/xóa trong app không tự sửa lịch ngoài. Giờ theo Việt Nam; lịch tháng ngày 29–31 bỏ qua tháng thiếu ngày tương ứng. Không tự tạo thông báo đẩy hoặc đăng ký dịch vụ trả phí.
- Cò Vàng là bộ điều hướng bằng quy tắc và mẫu, không phải AI suy luận. Không thực hiện giao dịch, gửi tin hay kết luận chuyên môn.

## Kiểm chứng

Các kiểm thử chạy phép tính, schema, quyền đồng bộ theo nhóm, đọc/ghi API D1 cô lập, xung đột đồng thời, phục hồi và phân tách tài khoản, lịch lặp/ICS, gợi ý bếp, bảo toàn nguyên đồng và thực thi bản HTML ngoại tuyến rồi nhập kết quả. Bộ tình huống điều hướng gồm hơn 100 câu có dấu/không dấu, câu nguy cấp, chuyên môn và trường hợp dễ nhầm như “từ từ”, “đang chạy bộ”, “cô đơn”.

Chạy `npx tsc --noEmit`, `npm run build`, `node --test tests/*.test.mjs`. Kết quả nghiệm thu được ghi khi phát hành. Không dùng kiểm thử phản hồi Firebase cô lập làm bằng chứng Google/SMS thật đã được cấu hình.

Chưa nghiệm thu trực quan trên điện thoại thật hoặc phiên trình duyệt tương tác ở đợt này: kết nối preview trước đó bị chính sách truy cập chặn. CSS kế thừa biến màu sáng/tối, hỗ trợ giảm chuyển động, phóng to trang và trường nhập có nhãn; vẫn cần rà bàn phím iOS/Android, chữ dài, light/dark và thao tác cuộn trên máy thật.

## Phần tiếp theo của kế hoạch

Đây là phần triển khai nền và các công cụ thực dụng thuộc Đ0–Đ3, không phải tuyên bố hoàn tất toàn bộ Đ0–Đ5. Tài liệu kế hoạch gốc giữ nguyên làm đường cơ sở; `development-catalog.json` giữ đủ 93 điểm nguồn, trạng thái hướng dẫn chỉ áp dụng cho bài được mở, không phải toàn bộ tính năng của mỗi ý.

- Còn cần thử thiết bị thật và nhiều thiết bị trước khi nghiệm thu toàn diện Đ0–Đ1.
- Hành trình chuyển phòng mới có ngân sách/mua sắm/soạn lời/soạn đồ; chưa có so sánh nhà và bàn giao liên thông đầy đủ, nhiều chuyến lưu riêng, túi dự phòng chuyên biệt hoặc toàn bộ gói dịp lễ.
- Chưa triển khai PWA khởi động lạnh, push nền, cộng tác trực tiếp/phòng chung, lời mời/phân quyền nhóm, cộng đồng và quy trình kiểm duyệt.
- Nội dung y tế/pháp lý/an toàn chuyên sâu, dinh dưỡng/cân nặng, đọc tài liệu/OCR cần nguồn và rà chuyên môn phù hợp. Các bản nháp chưa đạt điều kiện vẫn ở kho biên tập.
- AI máy chủ cần cấu hình nhà cung cấp, đánh giá dữ liệu và ngân sách riêng. Không dùng ngân sách SMS $5/tháng làm ngân sách AI; không thay Firebase Blaze, SMS, DNS hoặc nhà cung cấp đăng nhập ở đợt này.
