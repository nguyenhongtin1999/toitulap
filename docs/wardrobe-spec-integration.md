# Tủ quần áo và chăm đồ — đối chiếu triển khai

Ngày rà soát triển khai: 01/11/2026 (Việt Nam). Nguồn yêu cầu hiện tại: **Toi-Tu-Lap-Dac-ta-tu-quan-ao-va-cham-do(2).docx**, 24 trang, 346 khối nội dung. SHA-256: `f5d3946e68b41417b34031810c1e30c1ee2d8369a7cc557eec9c7d78ea41c391`. Nội dung trùng khớp bản (1); đã đọc toàn bộ và đối chiếu lại các khoảng trống trước khi nâng cấp.

Nâng cấp từ v485 của cùng ứng dụng. Mốc v485 là nền đã phát hành; ghi chú dưới đây mô tả cả phần giữ lại và phần bổ sung trong lượt cập nhật hiện tại. Không đổi quyền truy cập, DB hay kho ảnh.

## Phạm vi đã triển khai

| Mã | Nội dung hiện có | Vị trí chính | Giới hạn rõ ràng |
| --- | --- | --- | --- |
| F01 | Nơi cất phân cấp; nhóm mô tả; liên kết món; tìm theo tên và đường dẫn; kích thước, mức với tới và ảnh tùy chọn; hộp có lối mở, ngày muốn xem lại tùy chọn | `components/clothing-storage.tsx`, `lib/clothing-storage.mjs` | Không đo giả, không tính tải hay sức chứa từ mô hình |
| F02 | Lượt sắp xếp theo một nơi, bố trí và thử lấy, lưu tiếp tục; “Cần chỉnh thêm” vẫn đang làm | Cùng workspace nơi cất; thẻ lượt dọn dùng chung | Một lượt đang làm tại mỗi nơi; không tự xác nhận đồ đã cất |
| F03 | Tách tình trạng có thể mặc, bước chăm, các việc còn chờ và nơi cất; xác nhận cất đúng một món | `lib/wardrobe-domain.mjs`, `components/wardrobe-care.tsx`, workspace nơi cất | Sẵn sàng có thể chưa cất; khô nhưng cần ủi vẫn chờ chăm |
| F04 | Bản ghi nhãn có chữ, ảnh, nguồn, bảng ký hiệu, giới hạn nhiệt, hơi, tự đối chiếu và lịch sử | Care hub dùng chung giữa Mặc gì và Giặt đồ | Chưa rõ / mâu thuẫn / không ủi chặn dùng nhiệt; không tự đổi 110 thành 120°C |
| F05 | Thiết bị theo hãng và mã, sách máy và loại nước riêng; phiên tự đối chiếu theo đúng món/phần áo/nguồn; có thể dừng và theo dõi | Care hub, `content/wardrobe-guides.ts` | **Chưa bật minh hoạ chuyển động tay ủi dùng nhiệt đã thẩm định**; có 5 sơ đồ riêng để nhận biết cổ, tay, vai, thân trước và lưng; kèm việc chuẩn bị |
| F06 | Việc, Đã lưu, Bộ sưu tập mở đúng món / nơi / lượt / bài / phiên; phiếu nhận liên kết các ID đã chọn; Nhà tạo checklist thực tế cho nơi được chọn; Chuyển phòng ghi hộp có nguồn, nội dung, đích đến, lối mở và trạng thái người dùng xác nhận | `lib/collection-native.ts`, `lib/task-hub*.ts`, `components/wardrobe-scope.tsx`, `app/page.tsx` | Không lưu mini app; không sao chép cả tủ; không chọn món thay khi mất nguồn |
| F07 | Giữ 3 bài tủ cũ, thêm Hộp trái mùa và Cất sau giặt; hộp kéo ra / lấy đồ / trả lại; nhãn hộp mẫu sửa được; 2D, thu phóng, bàn phím, giảm chuyển động | `content/model-guides.ts`, `content/model-practice.ts`, mô hình tủ | Mở cửa, đọc bài hoặc thực hành mẫu không ghi trạng thái hay lịch sử mặc thật |

Thư viện có **12 bài biên soạn mới** với ID, nguồn, phạm vi, 3–5 bước, điểm dừng và hành động tiếp tục. Thời lượng đọc là ước lượng biên tập, không phải số đã đo trên người dùng. Mỗi bài có minh hoạ SVG riêng gắn với chủ đề. Các nút tiếp tục mở đúng công việc: tạo/tiếp tục lượt sắp, nhóm trong ngăn, ghi phương án, nơi cất hoặc món đang chọn. Chọn móc và cân nhắc trước mua có thể ghi chú khi chưa sở hữu món. Bài áo sơ mi được đặt tên “Nhận biết từng phần áo sơ mi” để phản ánh đúng phần được phát hành.

Hai ví dụ thiết bị Philips DST3031/20 và Tefal FV9845G0 có đường dẫn và yêu cầu nước riêng. Chọn ví dụ chỉ điền bản đang chỉnh, không tự xác nhận người dùng đã đọc sách hay sở hữu thiết bị. Các nguồn kỹ thuật được đối chiếu ngày **29/10/2026**; ngày rà soát mã không làm thay đổi ngày đối chiếu nguồn.

## Dữ liệu và khôi phục

- `entries` v2 là nguồn duy nhất cho tình trạng; `wardrobe` chỉ là chỉ mục tương thích được dẫn xuất. Vị trí và xác nhận đã cất được giữ riêng trong `storage`.
- v1 được chuyển có tính lặp lại an toàn: ready giữ sẵn sàng, laundry giữ chưa sẵn sàng/chưa rõ bước chăm, món cá nhân chưa ghi giữ unknown. Không suy sở hữu từ đồ mẫu.
- Trước khi ghi v2 hoặc đồng bộ lần đầu, giữ và đọc kiểm tra bản v1 theo đúng chủ tài khoản. Bản giữ trước đó không bị thay thế. Có thể xuất bản giữ trong trạng thái lưu.
- Chặn ghi đè bản hỏng, phiên bản chưa hỗ trợ hoặc dữ liệu vượt ngân sách bằng tủ rỗng. Giữ mức 16 món cá nhân và 140.000 ký tự.
- Mỗi cập nhật dùng mốc bản đang xem; xác nhận cũ và hoàn tác cũ không được đè thay đổi mới. Phiên chăm còn đối chiếu revision nhãn và thiết bị.
- Ghi thất bại giữ nguyên biểu mẫu, cho xem bản mới và đối chiếu lại hoặc xuất bản đang nhập. Nháp có kiểu, ID và mốc nguồn, giới hạn 8 bản; đổi chủ không chuyển nháp sang người khác.
- Chỉ liên kết phiếu nhận đã hoàn tất và còn khớp bản nguồn. Số áo trên phiếu không được chia ngẫu nhiên sang các ID; liên kết không ghi khô/sẵn sàng/đã cất.
- Lịch mặc và bài đã xem không tạo WearEvent. Chỉ xác nhận đã thực sự mặc mới tạo một sự kiện có ID ổn định.

Các ngưỡng v2: 64 nhãn, 8 thiết bị, 24 phiên, 64 lần mặc, 20 phiếu liên kết, 6 bản lịch sử trên nhãn. Vượt ngưỡng báo lỗi và giữ nội dung để xuất; không âm thầm cắt bớt dữ liệu.

## Kết nối nội dung gốc

`clothing-item`, `clothing-location`, `clothing-organize`, `clothing-care` dùng thẻ nội dung tương thích thư mục thẻ. `wardrobe-guide` là tài liệu. `moving-box` dùng thẻ hộp gốc, mở đúng ID và phạm vi nơi cất, xuất hiện trong Việc khi chưa đến nơi. Giữ cùng nguồn trong hai thư mục vẫn đọc bản gốc mới nhất; gỡ liên kết không xoá nguồn. Nguồn đang tải, xung đột, chưa đọc được và bị bỏ có diễn giải riêng. Không thêm nút giữ trên thanh tiêu đề mini app.

Lượt sắp xếp đang làm và phiên chăm do người dùng chọn theo dõi xuất hiện trong Việc với khóa ổn định. Đích mở mang ID bản ghi, không chỉ tên ứng dụng. Mặc gì ↔ Giặt đồ giữ đúng món khi mở nhãn, phơi và xử lý vết bẩn, có lối quay về chính món và kiểm tra nháp trước khi chuyển. Nhà / Chuyển phòng chỉ nhận phạm vi nơi cất được chọn, có lối quay về nơi đó. Checklist Nhà là bản gốc trong thư viện Checklist, tái sử dụng lượt đang làm. Hộp chuyển phòng có nháp, kiểm tra bản nguồn, đối chiếu lại khi có thay đổi và bảo vệ khi chuyển trang; không tự ghi trạng thái áo quần. Nhãn hộp thực hành chỉ điền biểu mẫu sau khi người dùng chọn áp dụng; vẫn phải xác nhận lưu nơi cất thật. Mô hình trưng bày ở Tôi tiếp tục dùng đồ mẫu, không đọc tủ riêng tư.

## Nghiệm thu theo tài liệu

| Ca | Bằng chứng và trạng thái |
| --- | --- |
| T01–T03 | Kiểm thử storage và v2: nơi tối thiểu, nhóm không tăng số món, liên kết ID/đường dẫn; giao diện tìm có ô xoá và bộ lọc |
| T04–T05 | Kiểm thử mở lại lượt, đúng bước; fits=false vẫn active |
| T06–T08 | Kiểm thử chỉ một món đổi; việc ủi giữ riêng; sẵn sàng không đồng nghĩa đã cất |
| T09–T10 | Kiểm thử chuyển v1, món riêng unknown, lặp lại không nhân bản |
| T11 | Kiểm thử backup ghi/readback lỗi, vượt ngưỡng, bản hỏng; React thực giữ biểu mẫu và nháp khi ghi thất bại |
| T12 | Kiểm thử stale revision / undo; React thực đọc bản mới, đối chiếu rồi lưu nội dung đang nhập |
| T13 | Kiểm thử bỏ nơi cha, giữ món, nhóm, hộp con và ghi chú |
| T14 | Kiểm thử phiếu liên kết chỉ ID đã chọn; không đổi entry |
| T15–T16 | Kiểm thử hai thư mục cùng nguồn, đúng loại, thẻ live; Việc mở đúng lượt và phiên, không tạo trùng |
| T17–T18 | Kiểm thử nhãn cấm/không rõ/mâu thuẫn, không dùng steamer để lách; bảng cũ giữ 110°C và lịch sử |
| T19–T20 | Hai ví dụ máy khác yêu cầu nước; phiên giữ nguồn, hoàn tất không chứng thực ngắt điện hay đồ đã sẵn sàng |
| T21 | Kiểm thử đã xem/ngày mặc không tự tạo lịch sử; ghi mặc cần xác nhận |
| T22 | Trình duyệt ở khung 320px, panel cuộn riêng, chữ trường 16px, tăng thử 20px và sáng/tối. Đã đo biểu mẫu nơi cất và hộp: vùng cuộn rộng 278px, scrollWidth 278px; chân nút hộp cũng không tràn. LifeDialog cập nhật theo visualViewport cho các panel tủ, chăm đồ và giặt đồ. **Chưa kiểm tra bàn phím ảo trên điện thoại vật lý** |
| T23 | React thực: fallback khi mất WebGL, điều khiển có nhãn, bàn phím, thu phóng, giảm chuyển động và dừng khi ẩn; **không thay thế kiểm tra GPU thật trên từng thiết bị** |
| T24 | React thực: không lộ dữ liệu khi provider chưa sẵn sàng hoặc đổi chủ; mẫu tách dữ liệu thật |

Lệnh kiểm tra phạm vi phát hành:

```sh
node node_modules/typescript/bin/tsc --noEmit
node --test --test-concurrency=4 tests/wardrobe-integration.test.mjs tests/wardrobe-connections.test.mjs tests/wardrobe-care-ui.test.mjs tests/wardrobe-upgrade.test.mjs tests/wardrobe-upgrade-ui.test.mjs tests/wardrobe-model.test.mjs tests/clothing-records.test.mjs tests/clothing-storage.test.mjs tests/clothing-personal.test.mjs tests/clothing-ui.test.mjs tests/collection-native.test.mjs tests/saved-library.test.mjs tests/task-hub.test.mjs tests/laundry-tools.test.mjs tests/laundry-ui.test.mjs tests/accounts.test.mjs tests/housing-ui.test.mjs tests/model-guide.test.mjs tests/model-practice.test.mjs tests/life-dialog-back.test.mjs tests/checklists.test.mjs tests/checklist-custom.test.mjs tests/checklist-storage.test.mjs tests/moving-packing.test.mjs
```

Kết quả phạm vi phát hành v486: **204 kiểm thử**, kèm dựng ứng dụng và xác thực gói Worker. Đây là phạm vi hồi quy liên quan, không phải tuyên bố đã kiểm thử mọi chức năng toàn ứng dụng.

Kiểm tra trực tiếp trong trình duyệt: phơi đồ và quay lại đúng món; bài hộp trái mùa sửa nhãn và mở biểu mẫu đúng giá trị; tạo checklist 3 mục cho nơi cất và xuất hiện trong thư viện; tạo, lưu và mở lại hộp chuyển phòng. Kiểm thử React bổ sung xác nhận sau khi bài viết tạo nơi mới, lượt sắp được tạo trong cùng giao dịch và mở tiếp; nháp lỗi giữ nguyên, đối chiếu lại bản hộp mới và không chuyển nháp sang chủ khác.

## Phần còn cần thẩm định

Tài liệu yêu cầu ảnh kỹ thuật và chuyển động tay ủi được thẩm định trước phát hành. Chưa có xác nhận chuyên gia cho áp lực, tốc độ, hướng tay và thao tác dùng nhiệt. `WARDROBE_FEATURES.precisionIroning=false` giữ phần đó chưa bật. Bản hiện tại có nhận biết bộ phận, nguồn nhãn/sách máy và ghi việc người dùng tự đối chiếu; không tuyên bố mô phỏng đã hướng dẫn ủi chuẩn chuyên môn.

Chưa có thử nghiệm với thiết bị ủi thật, bàn phím iOS/Android thật hoặc nghiên cứu người dùng để hứa giảm thời gian hay mua ít hơn. Không coi số bài đã xem, số kiểm thử hoặc bản dựng thành công là thay thế những bước nghiệm thu này.


## Hoàn thiện điều hướng và panel mobile — 01/11/2026

Từ nền v486, bổ sung ngữ cảnh quay lại trong lịch sử điều hướng: màn hình con, bộ lọc Tủ đồ, câu tìm kiếm, bộ lọc tình trạng/nơi cất trong Chăm đồ, ID panel và vị trí cuộn. Nút trên tiêu đề và nút Về đúng món cùng trở về tuyến đã có, không tạo vòng Mặc gì → Giặt đồ → Mặc gì. Đích cố ý khác (ví dụ mở Cất món) vẫn mở đúng chức năng được chọn.

Ngữ cảnh chỉ giữ tham chiếu và lựa chọn hiển thị theo chủ tài khoản, không sao chép ảnh, bản nháp hay tình trạng món. Panel nhãn đọc bản gốc mới nhất khi mở lại; bản nháp tiếp tục do cơ chế giữ nháp và kiểm tra phiên bản hiện có quản lý. Mất nguồn không chọn món khác thay thế. Ngữ cảnh đã dùng không làm panel đã đóng tự mở lại khi đổi tab. Không dùng ngữ cảnh của tài khoản cũ cho tài khoản mới.

Panel tủ, chăm đồ và giặt đồ tiếp tục giới hạn theo visualViewport. Khi bàn phím làm vùng nhìn nhỏ đi, ô đang nhập được cuộn vào phần nội dung nhìn thấy, phía trên chân nút. Kiểm thử React giả lập viewport kiểm tra thay đổi chiều cao và vị trí ô nhập, đồng thời gỡ listener khi đóng. Đây chưa phải kiểm tra bàn phím iOS/Android trên máy vật lý.

Bổ sung các bộ kiểm thử `wardrobe-navigation`, `wardrobe-return-ui`, `dialog-viewport` và hồi quy `app-navigation`. Tổng phạm vi liên quan: **228 kiểm thử**. Kiểm tra trực tiếp trình duyệt xác nhận nút quay về món giữ câu tìm xanh, bộ lọc Sẵn sàng và scrollTop 668px trong trang Chăm đồ.

Kiểm tra trình duyệt bổ sung: đóng panel Cứu vết bẩn rồi dùng nút Trở về Mặc gì trên tiêu đề mở lại đúng Sơ mi xanh nhạt. Panel nhãn ở khung 320px, chữ thử 20px, cả sáng/tối: vùng nội dung và chân nút có clientWidth = scrollWidth = 278px, ô nguồn đang nhập nằm trong vùng nhìn thấy. Các thay đổi CSS phục vụ kiểm tra đã được gỡ khỏi bản phát hành.
