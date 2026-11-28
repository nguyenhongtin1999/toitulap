# Tôi Tự Lập — Kế hoạch phát triển nội dung và công cụ đời sống

Ngày lập: 28/09/2026 · Bản kế hoạch 1.0 · Đối chiếu ứng dụng v64.

Đầu vào: toàn bộ tài liệu “Markdown đã dán (1)(1).md” người dùng cung cấp. Tài liệu có một tuyên ngôn, 31 ý ở phần đầu và 61 đề mục trong 10 nhóm: tổng cộng 93 điểm cần xử lý, không phải 93 công cụ độc lập. Kế hoạch này giữ đủ các ý, gom các ý trùng hoặc dùng chung dữ liệu, phát triển luồng dùng và đặt thứ tự triển khai.

Đây là bản thiết kế sản phẩm và biên tập để triển khai sau. Nội dung trong tài liệu chưa được đưa lên ứng dụng. Không coi bản thảo sức khỏe, pháp lý hoặc sự cố là nội dung đã được chuyên gia duyệt.

## 1. Hướng sản phẩm

**Giúp người dùng giải quyết một việc đời sống với ít công sức hơn, hiểu rõ lựa chọn hơn và tự quyết định bước tiếp theo.**

Lời giới thiệu đề xuất:

> Tôi Tự Lập giúp bạn gỡ những việc nhỏ trong đời sống: nhớ điều cần nhớ, chuẩn bị điều cần làm và nhìn rõ các lựa chọn. Bạn quyết định nhịp của mình — làm ngay, để sau hoặc bỏ qua đều được.

Mỗi lượt sử dụng nên tạo ra một kết quả nhỏ: một danh sách đã chốt, một con số hiểu được, một tin nhắn có thể sửa, một việc bớt vướng hoặc một hướng dẫn đủ để biết bước tiếp theo. Không bắt người dùng mở ứng dụng rồi nhận thêm một loạt nhiệm vụ.

### Nguyên tắc chuyển thành hành vi cụ thể

| Nguyên tắc | Thiết kế tương ứng |
|---|---|
| Quyền quyết định thuộc người dùng | Có xem trước, sửa, bỏ qua; thêm Việc hoặc bật nhắc cần thao tác rõ ràng |
| Ít nhập liệu | Chỉ hỏi dữ liệu cần để tạo kết quả; phần bổ sung mở sau; tái dùng dữ liệu khi người dùng cho phép |
| Không biến ghi chú thành gánh nặng | Ghi nhanh mặc định là ghi chú; chỉ thành Việc khi người dùng chọn |
| Không thúc ép | Không mất chuỗi, không phạt bỏ ngày, không chấm điểm “sống tốt”, không nhắc dồn sau thời gian vắng |
| Trung thực về khả năng | Phân biệt mẫu soạn sẵn, phép tính, nội dung biên tập và câu trả lời AI; không hứa chống trộm, chẩn đoán hay bảo đảm lấy lại cọc |
| Có điểm kết thúc | Mỗi công cụ có “Đủ xong khi…” và nút kết thúc; không kéo sang luồng vô tận |
| Riêng tư có kiểm chứng | Nêu rõ lưu ở đâu, phạm vi đồng bộ/chia sẻ, khả năng xuất/xóa; không dùng câu “bảo mật tuyệt đối” |
| Nhẹ khi không đủ sức | Có bản ngắn, không đếm việc chưa làm như thất bại; chế độ nhẹ do người dùng chọn và có thể tắt |

Đổi một số cách gọi: “Hội chứng hay quên” thành **Đỡ quên**; “Chống trộm” thành **Giữ đồ an tâm**; “Chữa lành” thành **Một chút nhẹ lòng**; “Cảnh báo cháy ví” thành **Xem trước tiền còn lại**. Các tên mới mô tả đúng chức năng và giữ giọng gần gũi.

## 2. Điểm xuất phát của v64

Đã đọc mã tại commit `64f7043c081e285b5885f34f16d2808f925ef9d6` và hồ sơ hai đợt phát triển gần nhất. Không suy ra mức hoàn thiện chỉ từ tên biểu tượng trong thư viện.

| Thành phần | Hiện trạng đối chiếu | Hướng kế thừa |
|---|---|---|
| Khám phá | 14 hướng dẫn đã mở; kho biên tập 24 mục, 10 mục còn chờ | Giữ ID và dấu tích, bổ sung theo luồng; không xuất bản đồng loạt bản nháp |
| Soạn đồ nhanh | Chuyến đi, thời lượng, trạng thái món, sửa/thêm/bỏ, lưu tiếp | Thêm mẫu túi dự phòng, ra riêng, về quê; nhiều chuyến lưu riêng sau |
| Soạn lời | Năm tình huống, hai giọng, sửa và sao chép; dùng mẫu | Mở rộng thông báo chuyển phòng, xin nghỉ, lời chúc; không gắn nhãn AI khi chưa gọi mô hình |
| Nhà dễ thở | Bốn vùng, bản nhẹ, checklist và xác nhận kết quả | Thêm tìm nguyên nhân phòng bừa, khách sắp đến và lịch tự chọn |
| Việc | Thêm/sửa, ngày dự kiến, xóa mềm/khôi phục, hoàn tác, xem trước chống trùng | Là điểm nhận hành động chung; nâng độ bền dữ liệu trước khi mở nhiều luồng mới |
| Dự án và ở ghép | Mẫu dự án 7 ngày; bảng chia việc lưu riêng, chưa cộng tác nhiều người | Giữ bản riêng; chia sẻ có quyền truy cập là đợt riêng |
| Ví tỉnh táo, Đừng mua vội | Có giao diện/tính toán cơ bản và quy tắc cố định trong trang chính | Rà lại công thức, dữ liệu đầu vào và lời kết luận; chưa coi là sổ tài chính đầy đủ |
| Ăn gì, Giặt đồ, Ví giấy tờ, Sự Cố | Có mini app hoặc nội dung cũ | Kiểm kê từng luồng, rà nguồn và hành vi trước khi mở rộng |
| Năng lượng/ngày nhẹ | Đã có lựa chọn nhịp ngày và hiển thị năng lượng | Chuyển thành tự báo mức sức; không trình bày như phép đo y tế |
| Đã lưu, ngoại tuyến | Bookmark liên thông; có tải hướng dẫn HTML | Chưa tương đương mở lại toàn app khi mất mạng |
| Dữ liệu tài khoản | Nhóm công cụ mới có bản thiết bị và đồng ý đồng bộ; một số nhóm cũ, gồm Việc, còn giới hạn | Chuẩn hóa lưu bền, quyền theo nhóm và phục hồi trước khi lưu tài chính/nhật ký rộng hơn |
| Kiểm tra | V64 có 44 kiểm tra tự động đạt và build thành công | Còn cần thử điện thoại thật, bàn phím, light/dark và nhiều thiết bị; không dùng kết quả cũ để nghiệm thu phần mới |

Giữ cấu trúc điều hướng hiện có, tên Tôi Tự Lập, logo, Cò Vàng, các điều khiển đầu màn hình và ngôn ngữ thẻ sáng/tối. Không mở đợt thiết kế lại toàn bộ ứng dụng chỉ để thêm nội dung.

## 3. Tổ chức nội dung theo vấn đề người dùng

Giữ các mục điều hướng hiện tại. Nhóm dưới đây là danh mục bên trong Khám phá/Thư viện, không phải thêm tám nút vào thanh điều hướng.

| Nhóm | Câu hỏi dẫn vào | Công cụ dùng chung | Kết quả chính |
|---|---|---|---|
| Nhớ và chuẩn bị | “Có điều gì bạn muốn cất khỏi đầu?” | Ghi nhanh, Việc, Soạn đồ, Đã lưu, Lịch | Ghi lại hoặc chuẩn bị đủ |
| Tiền và mua sắm | “Bạn đang cần tính khoản nào?” | Ngân sách, danh sách mua, chia tiền | Một phương án có số liệu và giả định rõ |
| Ăn uống | “Bạn có gì và muốn nấu thế nào?” | Đồ dự trữ, gợi ý món, danh sách mua | Chốt một bữa và đồ còn thiếu |
| Nhà và ở trọ | “Điều gì đang làm bạn vướng?” | Dọn một vùng, checklist, chuyển phòng | Một vùng dễ dùng hoặc kế hoạch chuyển |
| Học, làm và giấy tờ | “Bạn sắp cần chuẩn bị việc gì?” | Soạn lời, hồ sơ, lịch, chi phí | Một bản nháp hoặc bộ chuẩn bị |
| Nhịp sống và tâm trạng | “Lúc này bạn muốn nhẹ đi ở đâu?” | Chế độ nhẹ, nhật ký, khoảng nghỉ | Một lựa chọn vừa sức hoặc nghỉ |
| An toàn và sự cố | “Bạn cần tìm bước tiếp theo nào?” | Sự Cố, liên hệ, gói đọc đã lưu | Hướng dẫn đã duyệt và cách tìm trợ giúp |
| Dịp đặc biệt và chia sẻ | “Bạn chuẩn bị cho dịp nào?” | Ngân sách, Soạn đồ, Soạn lời, chia sẻ | Kế hoạch dịp lễ hoặc nội dung đã chọn để chia sẻ |

Màn bắt đầu “Bạn muốn xử lý vấn đề nào?” dùng các cửa vào đã có: chuẩn bị, chốt lựa chọn, cất việc khỏi đầu, gặp sự cố. Chỉ gợi ý tối đa ba lựa chọn liên quan một lần. Tìm kiếm có/không dấu dẫn đến đúng biến thể công cụ, không chỉ về màn chủ của công cụ.

### Ba hành trình thể hiện sự kết nối

1. **Sắp chuyển phòng:** xem phòng → bảng so sánh theo tiêu chí tự chọn → tổng chi phí → đồ cần mua → kiểm kê/soạn đồ → soạn tin báo chuyển → checklist bàn giao. Mỗi bước có thể dùng độc lập, không ép hoàn tất toàn bộ.
2. **Vừa nhận lương:** nhập số tiền thực có → giữ phần đã cam kết → phân phần còn lại → đối chiếu món định mua → xem lịch tiền. Lưu kế hoạch là hành động riêng; không thực hiện giao dịch.
3. **Hôm nay quá tải:** tự chọn “Nhẹ hôm nay” → chọn một việc hoặc nghỉ → ghi điều đang vướng → nhận một gợi ý ngắn → kết thúc. Việc khác chỉ ẩn khỏi tầm nhìn tạm thời, vẫn truy cập được.

## 4. Các đợt triển khai và điều kiện kết thúc

Đây là thứ tự đề xuất theo phụ thuộc và giá trị, chưa phải lịch ngày phát hành. Ký hiệu Đ0–Đ5 trong danh mục là đợt sớm nhất để đưa vào sử dụng, vẫn phải đạt điều kiện chuyên môn/kỹ thuật.

| Đợt | Phạm vi | Kết quả để nghiệm thu |
|---|---|---|
| Đ0 — Nền tin cậy | Kiểm kê luồng cũ; dữ liệu Việc/ghi nhanh; quyền đồng bộ; phục hồi có xem trước; kiểm tra giao diện mobile; chuẩn nội dung và công thức | Không mất sửa khi đóng/mở sau mất mạng; đổi tài khoản không lộ dữ liệu; nhập bản sao có đối chiếu; định nghĩa nguồn và trạng thái nội dung rõ |
| Đ1 — Giải quyết việc nhỏ | Tám luồng cụ thể ở mục 5; nhập tay và mẫu biên tập | Mỗi luồng có đầu vào, kết quả sửa được, lưu tiếp và lối kết thúc; công thức được kiểm thử; cả sáng/tối dùng được |
| Đ2 — Kết nối đời sống | Quỹ nhỏ, dòng tiền dự kiến, chi phí chuyển/đi làm, mua sắm; bếp sau duyệt nội dung; hành trình chuyển phòng | Không tính trùng khoản; danh sách dùng chung có nguồn gốc; thiếu dữ liệu được nói rõ; đủ điều kiện nội dung trước khi mở bài |
| Đ3 — Nhịp dài hạn | Gói dùng khi mất mạng, lời nhắc tự chọn, nhật ký, nhìn lại tuần/tháng, kế hoạch tháng, gói dịp lễ | Mở gói đã lưu khi mất mạng; không nhắc trùng; tắt nhắc có hiệu lực; báo cáo phản ánh đúng phần dữ liệu đã ghi |
| Đ4 — Hỗ trợ chuyên sâu | Nội dung y tế/pháp lý/an toàn mở rộng; AI hỏi đáp và đọc tài liệu; theo dõi dinh dưỡng/cân nặng trong phạm vi đã duyệt | Có người/phương thức rà phù hợp, nguồn và ngày kiểm tra, luồng chuyển trợ giúp; đánh giá dữ liệu và giới hạn AI; chi phí được duyệt trước khi bật dịch vụ trả phí |
| Đ5 — Cùng người khác | Phòng chung thật, bảng chia việc nhiều người, chia chi phí, mẹo cộng đồng, hỏi dưới biệt danh, thử thách tự chọn | Có phân quyền, lời mời/chấp nhận/rời nhóm, báo cáo/chặn, kiểm duyệt, xử lý lạm dụng và người vận hành |

Nội dung an toàn nền cần thiết cho các đợt đầu được rà ngay trong Đ0–Đ1. Việc đặt sản phẩm chuyên sâu ở Đ4 không có nghĩa giữ nội dung nguy hiểm hoặc sai trong app cũ đến đợt đó: phát hiện mục chưa đủ cơ sở thì sửa, hạn chế hoặc tạm ẩn trước.

**Ưu tiên đầu tư:** Đ0 + Đ1 trước. Chưa dùng bảng xếp hạng, nguồn cấp video dài hay AI đa năng làm trung tâm sản phẩm. Đ2–Đ5 có thể đổi thứ tự từng hạng mục sau thử người dùng, nhưng không bỏ qua phụ thuộc dữ liệu, nguồn và vận hành.

## 5. Đặc tả tám luồng của đợt đầu

### 5.1 Ghi nhanh và Ý tưởng

- Mục tiêu: cất một ý khỏi đầu trong một thao tác, không bắt đặt tiêu đề hay ngày.
- Nhập: đoạn ngắn; nhãn/đính kèm để sau. Đợt đầu chỉ văn bản.
- Kết quả: một mục trong “Hộp ghi nhanh”, có sửa, tìm, lưu trữ, xóa/khôi phục.
- Hành động tùy chọn: “Giữ làm ý tưởng”, “Thêm vào Việc”, “Hẹn xem lại”. Không tự suy ra nhiệm vụ từ câu viết.
- Tái dùng ghi nhanh hiện có, không tạo hai kho cho cùng một đoạn. Khi chuyển thành Việc, giữ liên kết nguồn và nói rõ bản nào tiếp tục được sửa.
- Đủ xong: ý đã lưu trên thiết bị và trạng thái lưu rõ; không bắt “dọn sạch hộp thư”.
- Ca nghiệm thu: đóng tab sau khi ghi; hết dung lượng; mất mạng; đổi tài khoản; chuyển cùng mục hai lần; xóa rồi khôi phục.

### 5.2 Cần mua gì?

- Nhập: tên món; số lượng, giá dự kiến và mục đích đều tùy chọn.
- Ba mức: “Cần ngay”, “Nên có”, “Để sau”; thêm trạng thái “Đã có/đã mua” riêng. Mức cần không đồng nghĩa trạng thái đã mua.
- Người dùng được tự đổi mức. App có thể đề xuất khi có ngữ cảnh chuyển phòng/bữa ăn, nhưng không tự đẩy món lên “Cần ngay”.
- Hiển thị tổng giá đã biết và số món chưa có giá. Không coi ô trống là 0 đồng.
- Kết nối: món thiếu từ Soạn đồ hoặc bếp → xem trước → danh sách mua; Việc chỉ nhận hành động như “Mua đồ cho chuyến đi” khi người dùng chọn.
- Đủ xong: đã quyết định món nào cần trước, món nào chờ; mua xong có thể chuyển sang kho đồ sau xác nhận.
- Ca nghiệm thu: đơn vị khác nhau, món trùng từ hai nguồn, sửa giá/số lượng, giá chưa biết, xóa mềm.

### 5.3 Chia tiền kỳ thu nhập

- Tên thẻ: **“Lương về, chia cho dễ thở”**. Mô tả: “Giữ các khoản cần trước, rồi chọn cách dùng phần còn lại.”
- Nhập tối thiểu: số tiền thực có cho kỳ này, ngày kết thúc kỳ, các khoản đã cam kết. Có thêm tiền dự kiến nhận sau nhưng phải tách khỏi tiền hiện có.
- Danh mục sửa được: chỗ ở, ăn, đi lại, trả nợ đã có, khoản khác. Tiết kiệm/giải trí là phần người dùng chọn, không mặc định tỷ lệ áp cho mọi người.
- Kết quả: đã dành, còn chưa phân, thiếu nếu có; mỗi số bấm được để thấy cách tính. Đưa một phần đã dành về lại phần chưa phân phải cập nhật ngay.
- Không chia đều tiền phòng, ăn và nợ; không tự quyết người dùng nên cắt khoản thiết yếu nào. Phần âm phải hiển thị thiếu, không làm tròn thành “0 còn lại”.
- Đủ xong: người dùng lưu một phương án; có thể giữ bản nháp, chưa cần chuyển thành Việc hoặc bật nhắc.
- Ca nghiệm thu: thu nhập bằng 0, khoản bắt buộc vượt tiền, ngày đầu/cuối tháng, khoản đã thanh toán, sửa kỳ, không tính trùng tiền chuyển vào quỹ.

### 5.4 Tính tiền trước khi rủ đi chơi

- Nhập: số người lớn hơn 0; các khoản dự kiến ăn/uống/di chuyển/vé; dự phòng tự chọn.
- Kết quả: tổng và dự kiến mỗi người; khi có người chịu khoản riêng, hiện phân bổ thay vì chia tất cả.
- Hai chế độ: “Ước tính trước” và “Đối chiếu sau”. Không trộn chi phí dự kiến với hóa đơn thực tế.
- Kết nối: từ ước tính tạo bản nháp lời rủ; người dùng kiểm tra rồi tự gửi. Có thể chuyển dữ liệu sang Chia hóa đơn sau khi xác nhận.
- Đủ xong: có một khoảng hoặc con số dự tính và những mục chưa tính, không hứa giá chính xác địa điểm.
- Ca nghiệm thu: chi phí 0, thiếu giá, một người, nhóm lẻ, thay số người, phụ phí, hủy chuyến.

### 5.5 Chia hóa đơn cho nhóm — nhập tay trước

- Nhập: người tham gia bằng tên tùy chọn, dòng món, số tiền, người dùng món; giảm giá/phí chung; ai đã thanh toán.
- Cách chia: đều, theo món, theo tỷ lệ hoặc số tiền tùy chỉnh. Tỷ lệ phải đủ 100%; khoản không khớp phải hiện rõ trước khi chốt.
- Kết quả: phần mỗi người, đã trả, còn cần đối chiếu. Đơn vị tiền VND dùng số nguyên; phân bổ phần dư theo quy tắc ổn định và hiển thị.
- Phân biệt “người trong bảng tính riêng” với thành viên app. Nhập tên không tạo tài khoản, không tự gửi yêu cầu trả tiền.
- Bản đầu không OCR. Đợt sau nhận ảnh phải xem lại từng dòng trước khi dùng kết quả nhận dạng; cho xóa ảnh.
- Đủ xong: tổng phần của các người đúng bằng tổng hóa đơn sau điều chỉnh; có bản xem trước để sao chép/chia sẻ.
- Ca nghiệm thu: 100.000 đồng chia 3 ra 33.334 + 33.333 + 33.333; giảm giá vượt tiền bị chặn; người rời nhóm; món chung; phí riêng; không làm mất 1 đồng do số thực.

### 5.6 Soạn lời mở rộng

- Ba mẫu đầu: báo chuyển phòng, xin nghỉ, rủ cùng nấu ăn. Tận dụng năm tình huống và hai giọng đã có.
- Đầu vào theo từng tình huống; chỉ hỏi người nhận, điều muốn nói, ngày/mốc cần nói và chi tiết do người dùng cung cấp.
- Kết quả: bản gợi ý → sửa → sao chép. Không tự gửi; không tự thêm lời hứa, chẩn đoán sức khỏe hay kết luận về quyền lấy lại cọc.
- Mẫu chuyển phòng nhắc người dùng đối chiếu thỏa thuận của mình; không tự chèn “báo trước X ngày” như quy tắc chung.
- Ca nghiệm thu: thiếu ngày, xưng hô khác nhau, dấu tiếng Việt, đổi giọng không mất bản đã sửa, sao chép lỗi có cách chọn văn bản.

### 5.7 Nhà dễ thở — dọn đúng chỗ đang vướng

- Thêm lựa chọn nguyên nhân: đồ chưa có chỗ, bàn bị phủ, quần áo đang chờ, rác, khách sắp đến.
- Mỗi lựa chọn mở một kế hoạch tối đa bốn bước; có bản nhẹ một bước. Thời gian ghi là ước lượng, không ép chạy đua.
- “Khách sắp đến” ưu tiên một khoảng ngồi, lối đi và một bề mặt dùng được; không biến thành tổng vệ sinh.
- Lịch 15 ngày/chăn ga chuyển sang Đ3 vì cần mô hình nhắc lặp. Không gắn timer trong tab rồi gọi là lời nhắc nền.
- Ca nghiệm thu: đổi vùng không xóa tiến độ vùng khác; sửa bước làm lại dấu tích đúng phần; dừng giữa chừng; không thêm tất cả bước vào Việc mặc định.

### 5.8 Nhẹ hôm nay

- Điểm vào tự chọn: “Hôm nay mình ít sức”. Mức tự báo: “Ít sức”, “Vừa sức”, “Còn dư sức”, có “Bỏ qua”.
- Kết quả: người dùng chọn tối đa 1–2 việc để nhìn trước, hoặc “Chưa làm gì lúc này”. Các việc khác giữ nguyên dữ liệu/ngày.
- Hiển thị rõ “Đang xem ít việc hơn” và nút “Xem tất cả”. Không tự sửa hạn, tự bỏ nhiệm vụ hoặc suy luận bệnh tâm lý.
- Khoảng nghỉ ngắn, một postcard hoặc bản nhạc là lựa chọn phụ. Không tự bật âm thanh.
- Nếu người dùng chủ động mô tả nguy hiểm hiện tại, chuyển đúng luồng hỗ trợ đã duyệt; không đưa cùng lời nhắc khẩn cho mọi người nói mệt hoặc cô đơn.
- Ca nghiệm thu: tắt chế độ trở lại đầy đủ; việc đã hoàn thành không sống lại; ngày mới không sinh thêm việc; quyền riêng tư của ghi tâm trạng.

## 6. Phát triển các hệ thống nội dung kế tiếp

### 6.1 Tiền bạc: chung một sổ tính, nhiều tình huống

Quỹ nhỏ, chi tiêu vô hình, chuyển phòng, đi làm, Tết và so sánh món đồ dùng chung định nghĩa khoản tiền. Tách **dự kiến**, **đã phát sinh**, **chuyển nội bộ**, **để dành** để không cộng một khoản hai lần. Không kết nối ngân hàng hoặc giữ tiền trong phạm vi bản đầu.

- **Quỹ nhỏ:** mục tiêu tự đặt; mỗi lần ghi đã để riêng phải xác nhận. 5k/10k/20k chỉ là nút nhập nhanh, cho 0 hoặc mức khác. Không tự đánh dấu đã tiết kiệm khi đến ngày. Cho tạm nghỉ; không mất chuỗi.
- **Chi tiêu vô hình:** gom các khoản nhỏ và gia hạn mà người dùng đã nhập; hiển thị “Từ các khoản bạn đã ghi”. Không mặc định một khoản là lãng phí.
- **Tiền còn lại theo thời gian:** lấy số dư đầu kỳ cộng dòng tiền vào đã khai báo trừ dòng tiền ra theo ngày. Tiền dự kiến chưa chắc chắn được vẽ/tô khác. Nói rõ “theo lịch bạn nhập”, chỉ điểm thiếu đầu tiên, không hứa dự báo hành vi khi chưa có dữ liệu.
- **Trước khi vay:** xây bảng dòng tiền theo khoản vay, lịch trả và phí được cung cấp; ô nào thiếu thì kết quả chưa đầy đủ. Không chấm điểm tín dụng, không gợi ý nhà cho vay, không trả lời thay người dùng “nên vay”. Kiểm tra công thức/phí cùng người có chuyên môn trước phát hành.
- **So sánh món đồ:** giá món chia mức chi bữa/ngày tự nhập. Không lấy chi phí trung bình bịa sẵn và không chặn người dùng mua. Mức chi bằng 0/không có thì không hiển thị phép chia.
- **Bảng giá đi chợ:** bản đầu là sổ giá tự ghi có cửa hàng/khu vực, ngày, đơn vị, quy cách. Giá nhập không trở thành “giá thị trường”. Khi có nguồn giá bên ngoài phải có quyền dùng, ngày cập nhật và cách xử lý giá cũ.

### 6.2 Bếp: biết mình có gì, chốt một bữa

Chuỗi chính: đồ đang có → tối đa ba món phù hợp → chọn món → kiểm tra phần thiếu → danh sách mua → xác nhận đã nấu → lịch sử.

- Lưu món ăn đã **chọn** khác món đã **nấu/ăn**. Không dùng nút xem món như bằng chứng đã ăn.
- Món vừa dùng được giảm ưu tiên hôm sau theo lựa chọn người dùng; có nút “Vẫn muốn ăn lại”. Không làm danh sách rỗng chỉ vì đã ăn món duy nhất phù hợp.
- Kho đồ lưu số lượng/đơn vị, ngày mua tùy chọn, hạn trên nhãn nếu có, trạng thái mở bao bì và nơi bảo quản khi cần. Ngày mua không tự biến thành hạn an toàn.
- “Tủ đồ khô” phải phân loại theo cách bảo quản của sản phẩm. Không mặc định trứng, đậu hũ hoặc mọi loại sữa là đồ khô để ngoài được. Nội dung bảo quản phải được rà nguồn trước khi xuất bản.
- Đổi cảnh báo “Sắp hư” thành “Đến lúc kiểm tra” hoặc “Hạn bạn đã ghi sắp tới”. App không nhìn thấy thực phẩm nên không xác nhận còn ăn an toàn.
- Lọc theo dụng cụ, thời gian, ngân sách tự nhập, nguyên liệu muốn tránh và dị ứng tự khai. Công thức thiếu dữ liệu dị ứng không được gắn nhãn bảo đảm an toàn.
- Nhóm nội dung “Thử một kiểu rau bạn thấy dễ ăn” dùng lựa chọn và món nhỏ, không phán xét. Không dùng chuỗi vài bữa để kết luận thiếu vi chất.
- “Tháp dinh dưỡng” là tài liệu giáo dục có nhóm tuổi/đối tượng và nguồn phù hợp; giảm/tăng cân là phạm vi riêng Đ4, không tự gắn chỉ tiêu calo cho mọi tài khoản.

### 6.3 Nhà và chuyển phòng: chuẩn bị và bằng chứng do người dùng quản lý

So sánh phòng theo tiêu chí do người dùng ưu tiên: tổng chi tháng, di chuyển, riêng tư, tiện ích, điều chưa xác minh. Mục chưa biết hiển thị “Chưa kiểm tra”, không nhận 0 điểm rồi kết luận khách quan. Đổi “Định giá có đáng thuê” thành “So sánh phòng theo nhu cầu”.

Chi phí chuyển tách khoản chi, cọc bị giữ tạm, cọc dự kiến được hoàn và khoản còn chờ. Không cộng tiền cọc chưa nhận lại vào tiền đang có. Checklist bàn giao gồm lưu hiện trạng/thỏa thuận và việc cần đối chiếu; đổi tên “không mất cọc” thành “Chuẩn bị bàn giao và đối chiếu tiền cọc”.

Ảnh hiện trạng/giấy tờ nếu triển khai: riêng tư mặc định, không đi vào ảnh checklist chia sẻ. Bảng phân công ở ghép của v64 vẫn là bản riêng; muốn nhiều người dùng phải tạo nhóm và quyền thành viên thật ở Đ5.

Mùi lạ, điện, mốc và chất tẩy cần tách khỏi mẹo dọn thông thường. Không đưa hướng dẫn pha hóa chất hoặc sửa điện dưới nhãn “dọn nhanh”; nội dung nhận diện dấu hiệu nguy hiểm cần nguồn và luồng trợ giúp thích hợp.

### 6.4 Tinh thần: nhẹ, riêng tư, không phán xét

- **Tâm trạng và năng lượng:** người dùng tự chọn; không đọc lịch dùng app để khẳng định họ kiệt sức. Nếu hỏi công việc chiếm bao nhiêu năng lượng, cho mức mô tả trước; phần trăm chỉ là tự ước lượng, không phép đo.
- **Quà theo tâm trạng:** postcard, âm thanh do người dùng bật hoặc một gợi ý ngắn miễn phí; không quà may rủi, không bán hàng theo trạng thái buồn.
- **Nhật ký một phút:** một câu tự chọn; không bắt ghi biết ơn, không chấm tích cực/tiêu cực; riêng tư mặc định, không dùng trong báo cáo chung nếu chưa chọn.
- **Khoảng nghỉ:** người dùng đặt thời gian rảnh/yên lặng, không âm thầm đoán lịch làm việc. Luôn có “Không gợi ý mục này nữa”.
- **Ngủ lại/ốm một mình:** chỉ phát hành sau rà nguồn y tế phù hợp, có phạm vi và cách tìm hỗ trợ. Không phát triển hướng dẫn tự điều trị từ văn bản ý tưởng này.
- **Báo cáo tuần/tháng:** “Điều bạn đã ghi tuần này”, số ngày có dữ liệu, việc tự đánh dấu đã xong và một điều muốn điều chỉnh. Không suy ra tuần sống kém vì không mở app.

### 6.5 Cò Vàng: ba mức hỗ trợ rõ ràng

1. **Tìm nhanh nội dung đã duyệt:** tìm theo ý định/từ khóa, trả tối đa ba lựa chọn. Dùng được trước khi có AI.
2. **Công cụ và mẫu:** số liệu do bộ tính quyết định; soạn lời theo mẫu, cho sửa. Không để mô hình tự tính hóa đơn hoặc tự cập nhật tiền.
3. **AI tùy chọn ở Đ4:** đọc câu hỏi/tài liệu mà người dùng chủ động gửi, lấy nội dung nguồn phù hợp, ghi rõ điều chưa chắc và dẫn về công cụ. Trước lần gửi, nói rõ phạm vi dữ liệu xử lý bên ngoài.

AI không tự gửi tin, sửa lịch, tạo nhiệm vụ, chuyển tiền hay kết luận hợp đồng hợp pháp. Với tóm tắt hợp đồng, tách trích nguyên văn có vị trí khỏi phần giải thích; nếu tài liệu thiếu trang hoặc OCR mờ thì phải nói rõ. Các yêu cầu nâng cấp liên quan dữ liệu và chi phí AI cần kiểm tra riêng; chưa chọn nhà cung cấp trong kế hoạch này.

### 6.6 Cộng đồng: hoàn thiện nền vận hành rồi mới mở

Đầu tiên xuất checklist/ảnh do người dùng duyệt. Tiếp theo thử nhóm kín bằng lời mời. Sau đó mới đến mẹo công khai, kinh nghiệm và hỏi dưới biệt danh.

- “Ẩn danh” cần mô tả đúng: có thể ẩn danh với người đọc nhưng không hứa ẩn tuyệt đối với hệ thống/người kiểm duyệt.
- Mẹo có tác giả, ngày, chủ đề, báo cáo; kinh nghiệm cá nhân không được đóng nhãn chuyên gia.
- Bài nghi lừa đảo không hiển thị công khai số điện thoại, CCCD, tài khoản ngân hàng hay địa chỉ của người bị cáo buộc; xử lý bằng quy trình báo cáo/kiểm duyệt và quyền phản hồi.
- “Chiến thần tiết kiệm” chuyển thành thử thách mục tiêu riêng, tham gia tự nguyện; không xếp hạng số tiền tiết kiệm tuyệt đối giữa người có thu nhập khác nhau. Không khuyến khích bỏ ăn hoặc bỏ nhu cầu thiết yếu để đạt hạng.
- Nội dung meme/video ưu tiên tự làm hoặc có quyền sử dụng, phụ đề và lựa chọn tắt chuyển động; nguồn cấp có điểm kết thúc. Không tự sao chép video cộng đồng.

## 7. Danh mục đầy đủ và ánh xạ nguồn

Cột “Dòng” trỏ về dòng bắt đầu trong tệp Markdown gốc. “Đợt” là lần triển khai sớm nhất; “Nền” là nguyên tắc xuyên suốt. ID ở đây là ID kế hoạch, chưa thay canonical ID trong ứng dụng.

### 7.1 Tuyên ngôn và 31 ý mở đầu

| ID | Dòng | Ý gốc | Phát triển/điểm đến | Đợt |
|---|---:|---|---|---|
| P00 | 1 | Hỗ trợ, không quyết định/kiểm soát thay | Quyền sửa/bỏ qua, xem trước, không ép chuỗi; áp dụng toàn app | Nền |
| A01 | 3 | Bạn muốn xử lý vấn đề nào? | Cửa vào theo vấn đề; tối đa ba gợi ý liên quan | Đ1 |
| A02 | 5 | Soạn đồ ra riêng/du lịch/công tác | Mở rộng Soạn đồ, mẫu theo bối cảnh; nhiều chuyến lưu riêng | Đ2 |
| A03 | 7 | Giải quyết bất tiện hằng ngày | Tiêu chí chọn tính năng: một kết quả rõ trong ít bước | Nền |
| A04 | 9 | Hỏi nhanh – Đáp lẹ | Tìm hướng dẫn đã duyệt trước; AI tự chọn sau | Đ1/Đ4 |
| A05 | 11 | Trợ lý Cò Vàng | Bộ điều hướng và mẫu có giới hạn; bổ sung AI theo mục 6.5 | Đ1/Đ4 |
| A06 | 13 | Quà theo tâm trạng | Postcard/âm thanh/gợi ý tự chọn, không quà ngẫu nhiên trả phí | Đ3 |
| A07 | 15 | Bộ não thứ hai | Hộp ghi nhanh + tìm lại + Đã lưu + chuyển Việc có xác nhận | Đ1 |
| A08 | 17 | Túi dự phòng | Mẫu Soạn đồ tùy hoàn cảnh; phần khẩn cấp rà riêng | Đ2 |
| A09 | 19 | Xả stress | Khoảng nghỉ có điểm kết thúc, không hứa điều trị | Đ3 |
| A10 | 21 | Chống quên | Đỡ quên: ghi nhanh, nhắc tự chọn; bỏ cách gọi hội chứng | Đ1/Đ3 |
| A11 | 23 | Dùng khi mất mạng | Gói tải tự chọn và ghi cục bộ; kiểm thử mở lại offline | Đ3 |
| A12 | 25 | Ghi chú ý tưởng | Nhãn Ý tưởng trong Hộp ghi nhanh; không ép thành Việc | Đ1 |
| A13 | 27 | Chi tiêu vô hình | Tổng các khoản nhỏ/gia hạn đã ghi, có nguồn và kỳ | Đ2 |
| A14 | 29 | Tháp dinh dưỡng | Nội dung giáo dục có nguồn, nhóm đối tượng rõ | Đ4 |
| A15 | 31 | % năng lượng cho công việc | Tự ước lượng, tùy chọn, không thang đo y tế | Đ1 |
| A16 | 33 | Sở thích bảo mật để gợi ý | Chọn/xóa sở thích; đồng ý riêng cho dùng gợi ý/đồng bộ | Đ0/Đ3 |
| A17 | 35 | Nhắc Việc/bài đã lưu | Nhắc một lần/lặp, giờ yên lặng, hoãn/tắt | Đ3 |
| A18 | 37 | Tổng kết cuối tháng | Nhìn lại dữ liệu đã ghi, không suy diễn phần thiếu | Đ3 |
| A19 | 39 | Mục tiêu đầu/giữa tháng | Một mục tiêu + lần tự xem lại; nối mẫu dự án 7 ngày | Đ3 |
| A20 | 41 | Bài viết/video meme có ích | Nội dung ngắn có quyền dùng, phụ đề, một mẹo cụ thể | Đ3/Đ5 |
| A21 | 43 | Không giao thêm việc | Mặc định gợi ý; thêm Việc là chọn riêng, có hoàn tác | Nền |
| A22 | 45 | Chọn lúc rảnh để nghỉ | Khung giờ do người dùng đặt, không tự dò lịch riêng | Đ3 |
| A23 | 47 | Luyện tính nhẩm | Lượt ngắn, có đáp án/cách tính, không bảng hạng bắt buộc | Đ3 |
| A24 | 49 | Bảng giá đi chợ | Sổ giá tự ghi theo ngày/nơi/đơn vị; không giả giá trực tiếp | Đ2 |
| A25 | 51 | Chống trộm | Giữ đồ an tâm: checklist và liên hệ; không hứa giám sát nền | Đ2 |
| A26 | 53 | Cần mua gì? | Danh sách ba mức cần; nối bếp/chuyển phòng/Soạn đồ | Đ1 |
| A27 | 55 | Năng lượng cảm xúc/động lực | Mức tự báo, gợi ý vừa sức; không suy luận năng lực con người | Đ1 |
| A28 | 57 | Postcard động lực/chữa lành | Một chút nhẹ lòng, thông điệp cụ thể không ép tích cực | Đ3 |
| A29 | 59 | Giảm/tăng cân | Theo dõi tự chọn và nội dung được duyệt; không mặc định mục tiêu cân | Đ4 |
| A30 | 61 | Món từ đồ dự trữ, tránh lặp, lịch sử/rau | Kho đồ → chốt bữa → món thiếu → đã nấu; dinh dưỡng chuyên sâu riêng | Đ2/Đ4 |
| A31 | 63 | Đua top tiết kiệm | Thử thách mục tiêu riêng tự nguyện; đánh giá trước khi mở cạnh tranh | Đ5 |

### 7.2 Tiền bạc — bảy ý

| ID | Dòng | Ý gốc | Phát triển/điều kiện | Đợt |
|---|---:|---|---|---|
| M01 | 69 | Quỹ khẩn cấp/10.000đ mỗi ngày | Sổ để dành do người dùng xác nhận; mức linh hoạt/tạm nghỉ | Đ2 |
| M02 | 75 | Chia tiền sau lương | Chia theo khoản đã cam kết; hiện thiếu; không chia đều | Đ1 |
| M03 | 83 | Dự báo cháy ví | Dòng tiền theo ngày đã nhập; phân biệt chắc chắn/dự kiến | Đ2 |
| M04 | 89 | Tiền trước khi rủ đi chơi | Ước tính tổng/người, chi phí chưa biết, không giá giả | Đ1 |
| M05 | 95 | Có nên vay? | Mô phỏng nghĩa vụ trả và tiền còn; rà công thức/phí | Đ4 |
| M06 | 101 | Chia hóa đơn | Nhập tay, đều/món/tỷ lệ, tổng khớp; OCR có xác nhận sau | Đ1/Đ4 |
| M07 | 107 | Món đồ so với sinh hoạt | Dùng mức chi tự nhập; phương án mua/để sau do người dùng chọn | Đ2 |

### 7.3 Bếp — ba ý

| ID | Dòng | Ý gốc | Phát triển/điều kiện | Đợt |
|---|---:|---|---|---|
| F01 | 115 | Tủ đồ khô sinh tồn | Kho chia nhóm bảo quản; sửa danh sách mẫu theo nguồn | Đ2 |
| F02 | 121 | Không có tủ lạnh | Món theo thiết bị/điều kiện; rà bảo quản trước mở | Đ2 |
| F03 | 127 | Đồ sắp hư | Nhắc kiểm tra theo hạn/ngày người dùng ghi; không chứng nhận an toàn | Đ2/Đ3 |

### 7.4 Dọn phòng — bảy ý

| ID | Dòng | Ý gốc | Phát triển/điều kiện | Đợt |
|---|---:|---|---|---|
| H01 | 137 | Phòng bừa vì đâu? | Chọn trở ngại rồi mở kế hoạch ngắn trong Nhà dễ thở | Đ1 |
| H02 | 143 | Lịch vệ sinh 15 ngày | Mẫu tùy chọn, bỏ/đổi ngày, không ép lịch cố định | Đ3 |
| H03 | 149 | Nguồn mùi hôi | Checklist quan sát; tách dấu hiệu nguy hiểm và chuyển trợ giúp | Đ2 |
| H04 | 155 | Toilet tối giản | Nội dung dùng vật dụng theo nhãn, rà lưu ý hóa chất | Đ2 |
| H05 | 161 | Giặt chăn ga gối | Nhắc lặp do người dùng đặt, hoãn/tắt, không mặc định mọi người cùng lịch | Đ3 |
| H06 | 167 | Cứu đồ mốc | Phạm vi vật liệu/mức hư rõ; không hứa cứu được mọi món | Đ4 |
| H07 | 173 | Khách sắp đến | Bản dọn ngắn, ưu tiên vùng cần dùng, có điểm dừng | Đ1 |

### 7.5 Thuê/chuyển phòng — tám ý

| ID | Dòng | Ý gốc | Phát triển/điều kiện | Đợt |
|---|---:|---|---|---|
| R01 | 183 | Tổng chi phí chuyển | Chi/cọc giữ/cọc dự kiến hoàn tách riêng | Đ2 |
| R02 | 189 | Trả phòng không mất cọc | Đổi tên bàn giao/đối chiếu cọc; nguồn theo địa phương, không bảo đảm | Đ2 |
| R03 | 195 | Tin báo chuyển | Mẫu sửa được, ngày do người dùng nhập; đối chiếu thỏa thuận | Đ1 |
| R04 | 201 | Đi xem phòng hỏi gì? | Checklist theo nhu cầu, lưu điều chưa xác minh | Đ2 |
| R05 | 207 | Một mình hay ở ghép | So sánh chi phí/riêng tư/trách nhiệm, trọng số tự chọn | Đ2 |
| R06 | 213 | Đồ cần mua khi chuyển | Mẫu dùng chung Cần mua gì, ba mức ưu tiên | Đ2 |
| R07 | 219 | Định giá đáng thuê | Đổi thành so sánh theo nhu cầu, không giả định giá thị trường | Đ2 |
| R08 | 225 | Kiểm kê trước khi chuyển | Danh mục/phòng/thùng, trạng thái đã chuyển; ảnh riêng nếu có | Đ2 |

### 7.6 An toàn — bảy ý

| ID | Dòng | Ý gốc | Phát triển/điều kiện | Đợt |
|---|---:|---|---|---|
| S01 | 239 | Trước khi ngủ | Checklist đã rà, tùy đồ trong phòng, không kéo thao tác nguy hiểm | Đ2 |
| S02 | 245 | Rời phòng dài ngày | Nối Soạn đồ; lưu ý thiết bị phải duy trì hoạt động, tránh “tắt mọi thứ” | Đ2 |
| S03 | 251 | Số khẩn cấp của tôi | Người dùng tự lưu liên hệ; số công cộng kiểm tra địa phương; chạm gọi do người dùng | Đ2 |
| S04 | 257 | Mất giấy tờ | Cây tình huống và nguồn thủ tục hiện hành, không thu ảnh định danh mặc định | Đ4 |
| S05 | 263 | Người lạ gõ cửa | Nội dung an toàn đã rà, lối liên hệ; không tự báo công an | Đ4 |
| S06 | 269 | Điện an toàn? | Nhận diện dấu hiệu cần trợ giúp, không chứng nhận hay hướng dẫn sửa điện | Đ4 |
| S07 | 275 | Mưa bão/ngập | Checklist đã duyệt + nguồn cảnh báo; không suy ra thời tiết trực tiếp | Đ4 |

### 7.7 Học/làm/giấy tờ — bảy ý

| ID | Dòng | Ý gốc | Phát triển/điều kiện | Đợt |
|---|---:|---|---|---|
| W01 | 289 | Hồ sơ xin việc | Bộ mục và bản nháp; không bắt lưu CCCD; xuất có xem trước | Đ2 |
| W02 | 291 | Chuẩn bị phỏng vấn | Nối Soạn đồ, đường đi tự nhập và câu hỏi theo vai trò | Đ2 |
| W03 | 295 | Tóm tắt hợp đồng | Trích điều khoản có vị trí; dữ liệu riêng; rà pháp lý, không kết luận thay luật sư | Đ4 |
| W04 | 299 | Xin nghỉ phép | Mẫu Soạn lời, không tự gửi hay thêm lý do không có thật | Đ1 |
| W05 | 303 | Ngày đầu đi làm | Checklist theo nơi làm, lưu liên hệ/mốc tự nhập | Đ2 |
| W06 | 307 | Chi phí đi làm | Số ngày, khoản cố định/biến đổi; dùng chung bộ tính tiền | Đ2 |
| W07 | 311 | Cân bằng học/làm/thêm | Lịch tự nhập và thời gian trùng; ngưỡng tự đặt, không chẩn đoán quá tải | Đ3 |

### 7.8 Quan hệ/ở ghép — hai ý

| ID | Dòng | Ý gốc | Phát triển/điều kiện | Đợt |
|---|---:|---|---|---|
| G01 | 325 | Rủ nấu chung/chia nguyên liệu tiền | Bản riêng + Soạn lời trước; chia sẻ trong nhóm có quyền sau | Đ1/Đ5 |
| G02 | 329 | Bảng phân công chia sẻ | Kế thừa mẫu riêng v64; nhóm, lời mời, nhận việc và lịch sử thay đổi | Đ5 |

### 7.9 Sức khỏe/tinh thần — năm ý

| ID | Dòng | Ý gốc | Phát triển/điều kiện | Đợt |
|---|---:|---|---|---|
| B01 | 341 | Hôm nay không ổn | Tự chọn điều đang vướng; gợi ý nhẹ, không dán nhãn tâm lý | Đ1 |
| B02 | 347 | Routine ngủ lại | Nhật ký tự chọn + hướng dẫn đã rà, không phác đồ cá nhân tự động | Đ4 |
| B03 | 353 | Bệnh một mình | Nội dung và chuyển trợ giúp theo nguồn y tế đã kiểm tra | Đ4 |
| B04 | 359 | Nhật ký một phút | Một dòng tự do, riêng tư, xuất/xóa riêng, không chấm điểm cảm xúc | Đ3 |
| B05 | 365 | Ngày quá tải | Nhẹ hôm nay do người dùng bật, xem 1–2 việc, không sửa hạn | Đ1 |

### 7.10 Lễ/quà/phong tục — tám ý

| ID | Dòng | Ý gốc | Phát triển/điều kiện | Đợt |
|---|---:|---|---|---|
| T01 | 381 | Ngân sách Tết | Mẫu ngân sách gồm trước/trong/sau Tết, không áp mức “đúng” | Đ3 |
| T02 | 387 | Chia lì xì | Nhóm/người/mức tự chọn, tổng trong ngân sách; không mặc định nghĩa vụ | Đ3 |
| T03 | 393 | Quà Tết vừa tiền | Loại quà theo ngân sách/sở thích; giá có nguồn/ngày nếu giới thiệu sản phẩm | Đ3 |
| T04 | 399 | Về quê ăn Tết | Mẫu Soạn đồ + rời phòng đã duyệt; nhiều chuyến | Đ3 |
| T05 | 405 | Cúng lễ tối giản | Nội dung tham khảo có nguồn/vùng, không bắt buộc | Đ3 |
| T06 | 411 | Quà 8/3 | Mẫu chọn quà theo quan hệ và ý người nhận; không áp giới/chi tiêu | Đ3 |
| T07 | 417 | Lời chúc không sến | Mẫu Soạn lời theo giọng/dịp, AI tùy chọn sau | Đ3 |
| T08 | 423 | Cẩm nang phong tục | Nêu khác biệt gia đình/vùng/niềm tin, tách mô tả khỏi khuyến nghị | Đ3 |

### 7.11 Cộng đồng/chia sẻ — bảy ý

| ID | Dòng | Ý gốc | Phát triển/điều kiện | Đợt |
|---|---:|---|---|---|
| C01 | 439 | Mẹo một phút cộng đồng | Nội dung biên tập trước, gửi bài/kiểm duyệt/tác giả sau | Đ5 |
| C02 | 445 | Hỏi ẩn danh | Biệt danh với người đọc, báo cáo/chặn, giới hạn spam, kiểm duyệt | Đ5 |
| C03 | 451 | Người từng trải | Hồ sơ kinh nghiệm tự khai, không danh hiệu chuyên gia tự phong | Đ5 |
| C04 | 457 | Cảnh báo lừa đảo | Tình huống đã ẩn dữ liệu nhận diện, kiểm chứng và phản hồi | Đ5 |
| C05 | 463 | Checklist thành ảnh | Xem trước, chọn mục, ẩn thông tin riêng, logo không che nội dung | Đ2 |
| C06 | 469 | Bản đồ nỗi lo | Danh mục vấn đề riêng tư; mẹo đã duyệt trước, chuyện cộng đồng sau | Đ1/Đ5 |
| C07 | 475 | Báo cáo sống ổn mỗi tuần | Nhìn lại phần dữ liệu đã ghi; không điểm số tổng con người | Đ3 |

## 8. Chuẩn bài hướng dẫn và tám bản nháp khởi đầu

Giữ cấu trúc 14 bài hiện có: ID ổn định, phiên bản, tóm tắt ba ý, tối đa bốn bước, bản nhẹ, đủ xong khi, lưu ý và nút mở đúng công cụ. Bổ sung metadata trong đợt triển khai: loại nguồn, người/đơn vị rà khi có, phạm vi áp dụng, ngày kiểm tra lại, phụ thuộc công cụ, trạng thái bản nháp/đã biên tập/đã duyệt/đã mở/tạm ẩn. Không tự ghi danh người duyệt hoặc “chuyên gia xác nhận”.

Mỗi chủ đề nên có ba lớp: thẻ đọc nhanh khoảng 20–40 từ; bản làm ngay khoảng 120–250 từ; tham khảo mở rộng chỉ khi cần. Đây là giới hạn biên tập đề xuất, không bắt mọi bài dài bằng nhau.

Các bản dưới là mẫu nội dung sản phẩm cho Đ1. Phần nút là nhãn/đích dự kiến, chưa khẳng định route đã được triển khai. Tất cả cần biên tập trong mã và kiểm tra trước xuất bản.

### Bản nháp 01 — Cất ý này xuống trước đã

Tóm tắt: Bạn chưa cần sắp xếp mọi thứ trong đầu. Ghi lại một câu cũng được. Chỉ biến nó thành việc khi bạn muốn.

1. Viết điều vừa nghĩ tới, không cần đặt tên hay viết cho gọn.
2. Chọn giữ làm ghi chú hoặc gắn nhãn Ý tưởng nếu thấy hữu ích.
3. Khi muốn làm, chọn phần cụ thể để chuyển sang Việc; xem lại trước khi lưu.

Bản nhẹ: Viết một từ khóa rồi đóng lại.

Đủ xong khi: Bạn có chỗ tìm lại điều vừa nghĩ tới.

Nút: **Ghi nhanh**. Lưu ý: Không tự tạo lời nhắc từ ghi chú này.

### Bản nháp 02 — Món nào cần trước?

Tóm tắt: Danh sách mua không nhất thiết là danh sách phải mua. Tách việc cần ngay khỏi điều có thể chờ. Chưa có giá thì cứ để trống.

1. Thêm những món đang nghĩ tới.
2. Đánh dấu Cần ngay, Nên có hoặc Để sau theo hoàn cảnh của bạn.
3. Nhập giá những món đã biết để xem tổng phần này.
4. Chọn món sẽ mua đợt này; giữ phần còn lại để xem sau.

Bản nhẹ: Chọn một món cần nhất hôm nay.

Đủ xong khi: Bạn biết mình định mua gì trước và tổng nào còn thiếu giá.

Nút: **Mở danh sách mua**. Lưu ý: App không tự đặt mức cần thay bạn.

### Bản nháp 03 — Lương về, chia cho dễ thở

Tóm tắt: Bắt đầu từ số tiền thực có. Giữ các khoản đã cam kết trước. Phần còn lại phân theo nhu cầu của bạn.

1. Nhập tiền đang dành cho kỳ này và ngày muốn tính đến.
2. Ghi các khoản cần dành riêng; bỏ qua khoản không áp dụng.
3. Xem phần còn chưa phân hoặc phần đang thiếu.
4. Sửa phương án rồi lưu khi thấy phản ánh đúng tình hình của mình.

Bản nhẹ: Chỉ ghi số tiền thực có và một khoản sắp đến hạn.

Đủ xong khi: Bạn nhìn được khoản đã dành và khoản còn cần cân nhắc.

Nút: **Lập phương án tiền**. Lưu ý: Kết quả theo dữ liệu bạn nhập; không phải giao dịch hoặc lời khuyên vay/đầu tư.

### Bản nháp 04 — Biết khoảng tiền trước khi rủ

Tóm tắt: Một buổi đi chơi dễ chốt hơn khi biết khoảng tiền. Ghi vài khoản chính là đủ để bắt đầu. Khoản chưa biết cứ để riêng.

1. Chọn số người dự kiến đi cùng.
2. Ghi các khoản ăn uống, vé và di chuyển nếu có.
3. Kiểm tra tổng và phần mỗi người; chỉnh khoản riêng nếu cần.
4. Sao chép bản dự tính để tự trao đổi trước khi chốt.

Bản nhẹ: Chỉ tính hai khoản lớn nhất.

Đủ xong khi: Bạn có một dự tính và biết khoản nào chưa tính.

Nút: **Tính buổi đi chơi**. Lưu ý: Đây là ước tính, không phải báo giá của địa điểm.

### Bản nháp 05 — Chia hóa đơn cho rõ

Tóm tắt: Chọn cách chia trước, rồi đối chiếu tổng. Món riêng và món chung có thể khác nhau. Chỉ chia sẻ bản mọi người đã có thể kiểm tra.

1. Nhập hóa đơn và các tên cần có trong bảng tính.
2. Chọn chia đều, theo món hoặc tỷ lệ; thêm phí/giảm giá nếu có.
3. Kiểm tra phần từng người và khoản đã thanh toán.
4. Xem lại bản tổng trước khi sao chép hoặc chia sẻ.

Bản nhẹ: Nhập tổng và chia đều, rồi sửa phần riêng nếu cần.

Đủ xong khi: Tổng phần của mọi người khớp tổng hóa đơn sau điều chỉnh.

Nút: **Chia hóa đơn**. Lưu ý: Nhập tên chỉ tạo bảng tính riêng, không gửi yêu cầu thanh toán.

### Bản nháp 06 — Báo chuyển phòng rõ ràng

Tóm tắt: Ghi điều cần báo và ngày dự kiến trước. Phần tiền cọc/điện nước cần đối chiếu theo thỏa thuận. Bạn sửa lại lời nhắn trước khi gửi.

1. Xem lại nội dung báo trước trong thỏa thuận mình có.
2. Nhập ngày dự kiến và điều muốn trao đổi khi bàn giao.
3. Chọn giọng phù hợp, đọc và sửa bản gợi ý.
4. Sao chép rồi tự gửi khi đã sẵn sàng.

Bản nhẹ: Soạn trước một câu thông báo ý định; bổ sung ngày sau.

Đủ xong khi: Lời nhắn đúng thông tin và đúng điều bạn muốn đề nghị.

Nút: **Soạn tin báo chuyển**. Lưu ý: Bản mẫu không xác định quyền hoàn cọc hay thời hạn pháp lý.

### Bản nháp 07 — Có khách, dọn một khoảng thôi

Tóm tắt: Chọn nơi sắp dùng trước. Không cần làm mọi góc cùng lúc. Dừng khi khoảng đó đã đủ tiện.

1. Chọn chỗ ngồi hoặc bề mặt cần dùng khi khách đến.
2. Gom những món đang cản chỗ và để vào một vị trí xác định.
3. Thu rác nhìn thấy và làm gọn lối đi liên quan.
4. Kiểm tra lại khoảng vừa dọn rồi kết thúc.

Bản nhẹ: Chừa một chỗ ngồi và một lối đi.

Đủ xong khi: Khoảng cần dùng đã dùng được.

Nút: **Dọn chỗ đón khách**. Lưu ý: Đây là dọn nhanh, không thay quy trình xử lý hóa chất, mốc hay sự cố.

### Bản nháp 08 — Hôm nay, nhìn ít việc hơn

Tóm tắt: Bạn có thể chọn nhịp nhẹ hơn. Các việc khác vẫn được giữ lại. Nghỉ lúc này cũng là một lựa chọn.

1. Bật Nhẹ hôm nay nếu bạn thấy phù hợp.
2. Chọn một việc muốn nhìn trước, hoặc chọn chưa làm lúc này.
3. Khi muốn, mở Xem tất cả để đổi lựa chọn.

Bản nhẹ: Chỉ cất điều đang vướng vào Ghi nhanh.

Đủ xong khi: Màn hình đang cho bạn thấy lượng việc bạn muốn nhìn.

Nút: **Chọn nhịp nhẹ**. Lưu ý: Chế độ này không sửa ngày dự kiến hay đánh giá sức khỏe.

## 9. Dữ liệu, tài khoản và dùng khi mất mạng

### Mô hình dữ liệu đề xuất

Tách “mẫu nội dung dùng chung” khỏi “bản người dùng đang làm”. Mỗi bản người dùng có ID ổn định, chủ sở hữu, phiên bản, thời gian cập nhật, trạng thái xóa và liên kết nguồn nếu có. Không dùng email/số điện thoại làm quyền sở hữu ở phía giao diện.

| Nhóm | Dữ liệu tối thiểu | Quyền và vòng đời |
|---|---|---|
| Ghi nhanh/Việc | Nội dung, ngày tùy chọn, trạng thái, liên kết nguồn | Lưu bền trên thiết bị; đồng bộ theo chính sách rõ; xóa/khôi phục |
| Mua sắm | Món, mức cần, trạng thái, lượng, giá tùy chọn | Không tự công khai/chuyển sang kho đồ |
| Tiền | Kỳ, khoản, loại dự kiến/thực tế, ngày, số nguyên VND | Đồng ý riêng; không gửi nội dung chi tiết vào phân tích hành vi |
| Bếp | Món đồ, đơn vị, hạn ghi trên nhãn, món đã chọn/đã ăn | Đổi trạng thái có xác nhận; chỉ nhật ký tự khai |
| Tâm trạng/nhật ký | Mức/câu chữ tự nhập | Riêng tư mặc định; dùng gợi ý hay báo cáo phải chọn riêng |
| Liên hệ/giấy tờ | Nhãn và thông tin người dùng chủ động lưu | Tối thiểu dữ liệu, tránh ảnh định danh nếu không cần |
| Nhắc | Đối tượng, lịch, múi giờ, trạng thái, kênh | Người dùng bật, hoãn/tắt; không hồi sinh lịch đã hủy |
| Nhóm chia sẻ | Nhóm, thành viên, vai trò, lời mời, bản dùng chung | Phân quyền server; chỉ thêm khi mở Đ5 |

Đ0 phải giải quyết sự khác biệt giữa dữ liệu cũ và nhóm công cụ mới: hàng đợi thay đổi bền vững, xung đột không ghi đè âm thầm, xuất/nhập JSON có xem trước. Nhập dữ liệu khách vào tài khoản là lựa chọn riêng; không tự hợp nhất khi đăng nhập.

PIN màn khóa hiện tại không được giới thiệu là mã hóa dữ liệu. Khi đăng xuất trên thiết bị dùng chung, cho biết có bản lưu trên máy và cung cấp xóa bản thiết bị đúng phạm vi. Khả năng xóa dữ liệu ứng dụng và xóa danh tính tài khoản là hai luồng cần mô tả riêng.

### Ba mức ngoại tuyến phải hiển thị đúng

1. **Bản đọc tải xuống:** đã có ở v64; dùng độc lập dưới dạng tệp, không có nghĩa toàn app hoạt động offline.
2. **Gói công cụ đã lưu:** triển khai bộ nhớ đệm phần giao diện/tài nguyên và dữ liệu cần thiết; người dùng biết gói nào sẵn dùng, dung lượng, bản cập nhật và có thể xóa.
3. **Ghi và đồng bộ lại:** ghi thay đổi vào hàng đợi theo tài khoản, có ID chống lặp, xử lý xung đột khi có mạng. Không cache bừa phản hồi tài khoản nhạy cảm hoặc token đăng nhập.

Tài liệu web.dev phân biệt cache tài nguyên và kho dữ liệu trình duyệt; service worker giúp phục vụ tài nguyên khi không có mạng [S2]. Với ứng dụng hiện tại, cần một thử nghiệm kỹ thuật nhỏ cho app shell/offline route trước khi cam kết toàn bộ mini app. Cache chỉ các route đã xác định, tránh ghép nhầm phiên bản tài nguyên hoặc đưa dữ liệu tài khoản vào cache dùng chung.

### Lời nhắc

Tách nhắc trong app, tệp lịch do người dùng tải và thông báo nền. Bản đầu kiểm tra khả năng từng thiết bị, giải thích trạng thái và luôn có lựa chọn không bật. Theo hướng dẫn WebKit, Web Push trên iOS/iPadOS áp dụng cho web app thêm vào màn hình chính; yêu cầu quyền cần xuất phát từ thao tác của người dùng [S1]. Các khả năng mới như Declarative Web Push cần dò hỗ trợ và thử tương thích, không giả định một cơ chế dùng được ở mọi trình duyệt [S3].

Lịch nhắc nền cần cơ chế gửi phía máy chủ được kiểm tra trong hạ tầng triển khai hiện tại; không coi Firebase Authentication là dịch vụ lập lịch nhắc. Dùng múi giờ Asia/Ho_Chi_Minh mặc định, cho đổi; có giờ yên lặng, chống gửi trùng, chính sách nhắc quá hạn và dừng khi tắt quyền. Chưa hứa nhắc đúng phút khi offline hoặc hệ điều hành hạn chế.

Giới hạn $5/tháng người dùng từng đặt là **SMS đăng nhập**, không phải ngân sách chung cho AI, push, OCR hoặc nội dung. Kế hoạch này không bật thanh toán hay thay đổi DNS/Firebase; trước khi thêm dịch vụ tính phí cần có dự toán riêng và lựa chọn của người dùng.

## 10. Thiết kế giao diện và nội dung hiển thị

- Tiêu đề cố định, một vùng cuộn nội dung; ô nhập không bị bàn phím che; nút đóng giữ kiểu đã thống nhất trong app.
- Bề mặt sáng hơi trong suốt, đường viền nhẹ; dark mode dùng cùng cấu trúc, kiểm tra tương phản và trạng thái focus.
- Thẻ công cụ chỉ cần: điều sẽ giải quyết, dữ liệu tối thiểu, kết quả, một hành động chính. Chi tiết/cách tính mở thêm khi cần.
- Tiền dùng chữ số rõ, căn cột nhất quán và nhãn đơn vị; âm hiển thị cả dấu và lời giải thích. Không dùng chỉ màu đỏ/xanh để truyền ý nghĩa.
- Danh sách kéo dài dùng vùng cuộn ổn định, không giật khi chạm chấm/chuyển trang. Kiểm tra lại lỗi cuộn trước đây ở panel và tài khoản.
- Cò Vàng xuất hiện ở chỗ cần dẫn dắt hoặc kết thúc; không che biểu mẫu. Mặc định âm thanh tắt, chuyển động tôn trọng lựa chọn giảm hiệu ứng.
- Trạng thái rỗng có một lối bắt đầu; lỗi nói rõ dữ liệu còn được giữ hay chưa. Không hiện “Đã đồng bộ” khi còn hàng đợi chưa gửi.
- Chia sẻ ảnh/tệp có màn xem trước. Bỏ mặc định số tiền riêng, tên thật, số điện thoại, địa chỉ, ghi chú và tâm trạng; người dùng chọn mục nào mới đưa mục đó vào.

## 11. Điều kiện nghiệm thu và thử người dùng

### Mỗi luồng phải qua cùng bộ kiểm tra

| Mảng | Cần chứng minh |
|---|---|
| Tính đúng | Công thức/rounding/ngày/đơn vị; tổng khớp; dữ liệu thiếu không được diễn giải thành 0 |
| Quyền tự quyết | Không tự thêm việc, nhắc, chia sẻ, thanh toán; xem trước phản ánh đúng dữ liệu sẽ lưu |
| Lưu dữ liệu | Đóng/mở, mất mạng, thử lại, đổi tài khoản, nhiều thiết bị; không mất hoặc trộn bản |
| Sửa/xóa | Hành động có hiệu lực, hoàn tác đúng mục; xóa liên kết không xóa nhầm bản gốc |
| Nội dung | Nguồn, ngày, phạm vi, người/phương thức rà; CTA đi đúng biến thể; không có lời hứa quá khả năng |
| Giao diện | Điện thoại thật, màn nhỏ, chữ lớn, bàn phím, sáng/tối, nội dung dài, giảm chuyển động |
| Lỗi dịch vụ | Không mạng, cache thiếu, từ chối quyền, lỗi AI/OCR nếu đã mở; luôn nói rõ phần chưa làm được |
| Quyền riêng tư | Kiểm tra ở server; dữ liệu nhạy cảm không xuất hiện trong ảnh chia sẻ/log phân tích; xuất/xóa đúng phạm vi |

Mở thử với khoảng 5–8 người phù hợp bối cảnh sống tự lập, sau khi các lỗi dữ liệu và quyền đã xử lý. Đây là đề xuất quy mô thử nhỏ, chưa có kết quả nghiên cứu. Cho các tình huống thật: ghi một ý, lập danh sách mua, chia hóa đơn, rủ đi chơi, báo chuyển phòng, đổi sang ngày nhẹ. Quan sát họ có tự hoàn tất, hiểu con số và tìm lại bản lưu không.

Mục tiêu thử đề xuất: ít nhất 4/5 người hoàn tất luồng cốt lõi mà không cần hướng dẫn; không lỗi sai tiền/quyền hoặc mất dữ liệu; người dùng phân biệt được bản nháp và phần đã lưu. Tốc độ chỉ là phụ: đo thời gian đến kết quả hữu ích đầu tiên và số lần phải nhập lại, không ép người dùng hoàn thành nhanh.

Chỉ số vận hành nên là: lưu thành công, tiếp tục bản đang làm, kết quả được người dùng xác nhận hữu ích, tỷ lệ phải sửa gợi ý, tỷ lệ tắt nhắc vì phiền. Không lấy thời gian ở lại app hoặc số thông báo gửi làm mục tiêu chính. Thu sự kiện tối thiểu và có lựa chọn; không ghi nội dung nhật ký/tin nhắn, số tiền cụ thể vào analytics.

## 12. Trình tự bắt đầu khi triển khai

1. Chốt v64 làm mốc; sao lưu dữ liệu thử, kiểm kê luồng đang hoạt động và phần chỉ là gợi ý. Không đánh số v65 cho tài liệu kế hoạch.
2. Hoàn thiện Đ0: bền dữ liệu, nhập/xuất, trạng thái lưu, tiêu chuẩn nội dung/công thức, thử thiết bị thật.
3. Xây lát cắt đầu: **Ghi nhanh → chọn chuyển Việc → lưu → tìm lại**, cùng **Cần mua gì → tổng giá đã biết → lưu/chỉnh**. Nghiệm thu trước khi thêm luồng.
4. Xây bộ tính tiền chung và ba luồng Chia kỳ thu nhập, Dự tính đi chơi, Chia hóa đơn. Viết test từ kết quả mong đợi, không chỉ chép công thức vào test.
5. Mở rộng Soạn lời, Nhà dễ thở và Nhẹ hôm nay. Biên tập tám bản nháp ở mục 8 thành nội dung thật, kiểm tra CTA/dấu tích/ngoại tuyến.
6. Thử người dùng, sửa điểm họ vướng; phát hành từng lát cắt đã đạt. Mỗi lần ghi rõ phần đã hoàn thành, phần chưa thử và cách phục hồi dữ liệu nếu quay lại phiên bản cũ.
7. Dùng phản hồi để chọn cụm Đ2 tiếp theo: ưu tiên hành trình chuyển phòng hoặc bếp, không mở cả hai khi nền dữ liệu/nội dung chưa đủ.

Các mặc định đề xuất đã đủ để bắt đầu thiết kế: nhập tay trước; VND là đơn vị đầu; dữ liệu riêng tư; không mua dịch vụ; không cộng đồng công khai; mẫu trước AI. Những quyết định cần bổ sung trước Đ4–Đ5: người rà nội dung chuyên môn, nhà cung cấp/ngân sách AI-OCR, chính sách lưu tài liệu và đội vận hành cộng đồng.

## 13. Nguồn và giới hạn của kế hoạch

- **Tài liệu chủ đạo:** “Markdown đã dán (1)(1).md”, người dùng cung cấp trong cuộc trò chuyện ngày 28/09/2026. 93 điểm đã được ánh xạ tại mục 7; chưa coi ý tưởng trong tài liệu là bằng chứng chuyên môn.
- **Mã đã đối chiếu:** `app/page.tsx`, `lib/life-tools.ts`, `content/guides.ts`, `package.json`, README và `docs/development-stage-1-2.md`, `docs/development-stage-3.md` của commit v64 nêu trên. Đối chiếu cục bộ; không kiểm tra tài khoản người dùng hoặc thay ứng dụng đang chạy trong lượt lập kế hoạch.
- **[S1] WebKit — Web Push for Web Apps on iOS and iPadOS:** https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/ — kiểm tra 28/09/2026. Dùng cho yêu cầu cài màn hình chính/quyền của Web Push, không suy ra đã hoạt động trên app hiện tại.
- **[S2] web.dev — Assets and data:** https://web.dev/learn/pwa/assets-and-data — kiểm tra 28/09/2026. Dùng cho phân biệt tài nguyên, dữ liệu và phục vụ ngoại tuyến.
- **[S3] WebKit — Meet Declarative Web Push:** https://webkit.org/blog/16535/meet-declarative-web-push/ — kiểm tra 28/09/2026. Ghi nhận có nhiều cơ chế/khả năng cần dò hỗ trợ; không cam kết tương thích mọi thiết bị.

Thứ tự, số lượng luồng và tiêu chí thử là đề xuất thiết kế dựa trên tài liệu và trạng thái mã, chưa phải kết quả nghiên cứu người dùng. Chưa có ước lượng thời gian/chi phí đáng tin cho toàn bộ Đ0–Đ5; lập sau thử nghiệm nền và chọn phạm vi từng lần phát hành. Trước khi viết chi tiết các nội dung sức khỏe, tiền vay, pháp lý, thực phẩm và sự cố cần nghiên cứu nguồn chính thức phù hợp từng chủ đề, kiểm tra hiệu lực/địa phương và rà chuyên môn khi cần.
