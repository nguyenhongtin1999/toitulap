# Bố trí góc làm việc — phạm vi tích hợp và kiểm chứng

Ngày cập nhật: 29/10/2026 (giờ Việt Nam). Nền giữ nguyên: Tôi Tự Lập v478, commit `c70119475123fa74c6fc3509f7422708b69c11e4`.

Tài liệu áp dụng: **Toi-Tu-Lap-Phan-tich-va-dac-ta-goc-lam-viec(1).docx**, 28 trang, Library ID `libfile_d8c5e6a11e5c81919f6b416d6349ea32`. SHA-256 đã đối chiếu khi đọc bản đính kèm: `968a7698acd9e003b7b375bd763ebf48b5708c410b16fd930318b81ac4c5422f`.

## Phần đã triển khai

| Nhóm | Vị trí và hành vi |
| --- | --- |
| D01 | Nhà → Góc sống → chọn Bàn làm việc → Chuẩn bị chỗ làm. Sáu bước có ID và phiên bản; không tự tạo tiến độ mẫu. Bàn riêng, dùng chung, gấp và chỗ tạm; một nhu cầu và một trở ngại. Tối đa ba chỗ làm, ghi chú riêng và năm trạng thái bước. |
| D02 | Ghế chỉnh được/cố định, chân, màn hình và đầu vào. Nhánh laptop nâng cao cần bàn phím, thiết bị trỏ rời và chỗ đỡ ổn định, thông thoáng trước khi ghi Đã thử. Có hướng chỉnh chữ/phản chiếu, dừng khi khó chịu; hình SVG dựng riêng. |
| D03 | Chọn một cách giảm xao nhãng. Tách điện thoại làm công cụ, chờ liên lạc và không cần dùng; giữ kênh liên lạc tùy chọn. Không giả bật Không làm phiền hoặc giám sát người dùng. |
| D04 | Chọn việc thật qua Việc và nguồn liên kết; tham chiếu ID ổn định hoặc mục tiêu tự nhập tối đa 160 ký tự. Có xem trước, Focus 1–120 phút, preset 10/25/45, đồng hồ ngoài hoặc không hẹn. Một bộ điều khiển dùng chung cho Focus, Điều khiển, hoạt động và Cò Vàng theo quyền. |
| D05 | Tối đa 16 nhóm đồ/chỗ làm, mỗi nhóm có nơi trả về. Tìm không dấu, sửa/xóa từng nhóm, giữ bản nhập đang dở. Dùng lại Sắp xếp bàn. |
| D06 | Đọc giấy và hồ sơ gốc; tìm tên/nơi cất. Bộ lọc Định danh, Học & làm, Sức khỏe, Gia đình & cư trú, Đi lại & khác; vẫn giữ cả tám danh mục cũ. Mở đúng paper/dossier; chỉ lưu tham chiếu ID tại chỗ làm. |
| D07 | Tự quan sát vùng điện; khi có dấu hiệu bất thường, dừng phần liên quan và có lối sang Sự cố → hỏng thiết bị khi đã ở nơi an toàn. Không hướng dẫn sửa điện, giấu nguồn nhiệt hoặc bó mọi dây như nhau. |
| D08 | Dùng lại `desk-clear`, `desk-personal`, moodboard và bảng dự tính Nhà. Xem trước món/số lượng/mức cần; giá trống; ID liên kết chống thêm trùng vào dự tính và Cần mua gì. Việc chuẩn bị mở qua màn xem trước hiện có. |

## Hợp đồng dữ liệu và phiên

- `HomeState.workspace` là trường tùy chọn phiên bản 1, tối đa 32 KiB UTF-8. Giữ `zone`, `light`, `sessions`, `os`, `cleaning` và các phần cũ. Dữ liệu Nhà, sao lưu và bản HTML ngoại tuyến giữ được phần mở rộng; HTML chỉ đọc chỗ làm và không chạy Focus.
- `ttl-os-focus-session-v1:<owner>` giữ riêng phiên Focus trên thiết bị, tối đa 16 KiB. Chưa đồng bộ qua tài khoản, chưa đưa vào bản sao lưu chuẩn hoặc Bộ sưu tập. Mục Dữ liệu của tôi nêu rõ giới hạn này; xóa dữ liệu ứng dụng cũng xóa phiên của owner trên thiết bị.
- Khi chạy chỉ dùng `deadline`; khi dừng dùng `remaining` và bỏ deadline. Tick cập nhật giao diện, không ghi mỗi giây. Tải lại/quay về đối chiếu hạn; đồng hồ bất thường chuyển sang xem lại. Kết thúc giờ không hoàn thành việc, cộng năng suất hay tạo lịch sử thành tích.
- Tạm dừng/tiếp tục giữ ID; đặt lại tạo ID mới sau xác nhận. Thêm 5 phút giữ cùng phiên trong trần 120 phút. Thay phiên đang giữ có xác nhận.
- So sánh bản gốc/revision trước ghi; Web Locks, hoặc giao dịch IndexedDB khi thiếu Web Locks, tuần tự hóa giữa các tab. Nếu cả hai không dùng được, không ghi phiên bằng một cơ chế khóa giả. Bản lỗi giữ nguyên và có xuất bản sao.
- Mã cũ trong `ttl-os-tool-state` không bị ghi đè bằng phiên mới. Chỉ đề xuất phần giây hợp lệ ở trạng thái tạm dừng sau thao tác rõ; không lấy việc theo chỉ số cũ.
- Âm tổng hợp chỉ phát từ thao tác người dùng; dừng/giải phóng khi hết phiên, khóa, đổi owner hoặc ẩn trang. Quay lại không tự bật. Giao diện phân biệt âm đã chọn và âm thực sự đang phát.
- Đổi ghế/đầu vào làm cần xem lại bước phụ thuộc, giữ ghi chú. Không sao chép dữ liệu giấy, ảnh, audio context, camera hoặc trường ngoài hợp đồng vào bản ghi mới.
- Dùng đúng nguồn Bộ sưu tập: `record/house-plan`, `record/paper`, `record/dossier`; không thêm nguồn tạm `focus-session` hay lưu biểu tượng mini app.

## Đối chiếu 28 ca trong tài liệu

“Tự động” ở bảng này gồm reducer, lớp lưu và thực thi component/controller bằng môi trường React kiểm soát. Nó không tương đương thao tác Safari hoặc kiểm tra bố cục trên máy thật.

| Ca | Phần kiểm chứng và giới hạn |
| --- | --- |
| A01 | Tự động: Home cũ không có workspace vẫn hợp lệ, không tự thêm profile; cleaning/OS/backup giữ nguyên. |
| A02 | Tự động: component hiển thị nhánh bàn chung và điện thoại làm công cụ. |
| A03 | Tự động và rà nội dung: ghế cố định không khuyên chồng gối; có Để sau/Cần điều chỉnh. |
| A04 | Tự động: thiếu đầu vào/chỗ đỡ ngăn ghi Đã thử nâng laptop. |
| A05 | Rà nội dung: cỡ chữ, vị trí và phản chiếu; không bắt mua màn hình. |
| A06 | Rà nội dung: không xác nhận tư thế từ nhãn ghế hay hứa hết đau. |
| A07 | Rà nội dung và bộ lọc: không mặc định yêu cầu sổ hộ khẩu giấy cũ. |
| A08 | Tự động: tám loại giấy vẫn truy cập được, danh mục gốc không bị sửa. |
| A09 | Tự động: dấu hiệu bất thường chặn ghi Đã thử vùng điện; nội dung dừng và chuyển Sự cố. |
| A10 | Rà component: giữ kênh liên lạc; không giả chặn thông báo. |
| A11 | Tự động: đồng hồ ngoài/không hẹn không tạo timer. |
| A12 | Tự động: bộ chọn lấy ID việc thật; không còn vòng chỉ số trên mảng mẫu. |
| A13 | Tự động: đổi thứ tự/đổi tên vẫn nhận đúng ID; nguồn mất được hiển thị và có bỏ liên kết. |
| A14 | Tự động: phút nguyên 1–120, giữ bản nhập sai để sửa, không tạo phiên sai. |
| A15 | Tự động: tạm dừng → JSON tải lại → tiếp tục giữ ID và phần còn. |
| A16 | Tự động: khôi phục/cập nhật khi quay lại theo deadline; không tự hoàn thành việc. Khóa màn hình thực trên iPhone còn cần kiểm tra. |
| A17 | Tự động: đặt lại/xác nhận/ID mới và thêm 5 phút đúng trần tổng. |
| A18 | Tự động: lệch wall/monotonic và giờ lùi chuyển xem lại, giữ dữ liệu. |
| A19 | Tự động: hai tác vụ cùng baseline chỉ có một bên ghi được, cả Web Locks và IndexedDB; hook có cảnh báo tab khác/mở bản mới. |
| A20 | Tự động: hook che phiên khi khóa/đổi owner; lỗi ghi không báo thành công. Vòng đời Web Audio đã rà trong mã; âm thực trên iOS còn cần kiểm tra. |
| A21 | Tự động/rà nối trạng thái: mọi nơi lấy cùng phiên và lựa chọn âm; không tự phát khi khôi phục. |
| A22 | Tự động: nguồn giấy đúng `record/paper/runId`; bộ kiểm tra Bộ sưu tập hiện có giữ bộ lọc nguồn. |
| A23 | Rà mã: không có nút lưu kết quả Focus khi chưa đăng ký hợp đồng nguồn. |
| A24 | Tự động: gọi callback thật của Nhà, giá trống, số lượng/mức cần rõ và chống thêm trùng. |
| A25 | Tự động: bản nháp/bước giữ sau dựng lại component; mở đúng nguồn giấy. Có lưu vị trí cuộn; cuộn/focus thực sau Back cần kiểm tra trình duyệt. |
| A26 | Tự động: chuẩn hóa/sao lưu Home cũ + workspace; Focus riêng không được nhập vào đồng bộ. |
| A27 | **Chưa nghiệm thu trên trình duyệt/thiết bị:** 320, 375, 414, 430 px; chữ lớn; bàn phím; landscape. Đã có CSS 16 px, vùng chạm 44–50 px, dải cuộn tự nhiên và panel theo visualViewport. |
| A28 | **Chưa nghiệm thu trên trình duyệt/thiết bị:** sáng/tối, giảm chuyển động, focus/đóng panel. Đã có bảng màu hai chế độ, trạng thái bằng chữ, LifeDialog và hình SVG không cần tải ảnh ngoài. |

## Kiểm tra phát hành

- Bộ kiểm tra toàn ứng dụng trên bản dựng sau các chỉnh sửa validator/nhãn/giao diện: **1.476 bài đạt, 0 lỗi**. Lượt kiểm tra toàn bộ cuối hoàn tất trong 128 giây. Sau đó rà thêm nhánh âm khi phiên đã tạm dừng và chỉ cập nhật giao diện theo giây khi phiên đang chạy; bộ kiểm tra liên quan được chạy lại trước khi đóng gói.
- Bộ tập trung mới và các phần liên quan sau chỉnh sửa cuối: **96 bài đạt, 0 lỗi** (gồm các kiểm tra Bộ sưu tập, Nhà, lượt dọn và ngữ cảnh trợ lý).
- TypeScript và bản dựng Worker: đạt trước khi lưu phiên bản phát hành. Không đổi audience của Site.
- Trình duyệt điều khiển ở phiên làm việc này không sử dụng được; chưa có bằng chứng hạ tầng được khôi phục. Không thay bằng kết quả từ stub/SSR để tuyên bố đã kiểm tra Safari, Web Audio, bàn phím hoặc độ vừa màn hình trên iPhone 11 Pro Max.

## Tệp chính

`lib/desk-workspace.mjs`, `lib/desk-types.ts`, `components/house-desk-workspace.tsx`, `components/house-workspace.tsx`, `lib/focus-session.mjs`, `lib/focus-device.mjs`, `lib/focus-types.ts`, `lib/focus-targets.ts`, `components/use-focus-session.ts`, `components/focus-workspace.tsx`, `app/desk-focus.css`; tích hợp ở `app/page.tsx`, Giấy tờ, Điều khiển, Cò Vàng, dữ liệu và bản ngoại tuyến.

Kiểm tra mới: `tests/focus-session.test.mjs`, `tests/desk-workspace.test.mjs`, `tests/desk-focus-ui.test.mjs` và `tests/desk-focus-ui-smoke.tsx`.

Nguồn nội dung được đối chiếu: [HSE — chỗ ngồi và thiết bị](https://www.hse.gov.uk/msd/dse/good-posture.htm), [HSE — nghỉ và đổi hoạt động](https://www.hse.gov.uk/msd/dse/work-routine.htm), [WHO — nghe an toàn](https://www.who.int/news-room/questions-and-answers/item/deafness-and-hearing-loss-safe-listening). Nội dung điện và giấy tờ tuân theo giới hạn biên tập của tài liệu người dùng cung cấp, không biến ví dụ video thành tiêu chuẩn hay yêu cầu thủ tục hiện hành.
