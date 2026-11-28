# Đối chiếu tích hợp tài liệu “Làm sạch đúng cách”

Ngày đối chiếu: 28/10/2026. Ứng dụng: Tôi Tự Lập, trang Nhà → Vệ sinh.

Tài liệu gốc: `Toi-Tu-Lap-Phan-tich-va-dac-ta-lam-sach-dung-cach(2).docx` (23 trang).
SHA-256: `ba282f31f5293bff80b885e1926291ff30ba7ad8398b91619902fc527b04fd16`.

## Kết quả và giới hạn

Các chức năng C01–C07 đã được lập trình và kết nối trong ứng dụng. Kiểm tra TypeScript, bản dựng Sites và 1.454 kiểm thử tự động đạt. Kiểm thử giao diện ở đây gồm SSR và thao tác với controller React thực, không phải xác nhận bố cục bằng trình duyệt.

Chưa thể ký nghiệm thu toàn bộ A23–A24: môi trường trình duyệt QA bị timeout ở các lần kiểm tra trước; chưa có bằng chứng môi trường đã phục hồi để kiểm tra lại. Không có iPhone/Safari thực tế trong môi trường này. Không coi kiểm tra mã, SSR hoặc mockup là bằng chứng về bố cục, bàn phím hay focus trên máy thật. Đây là phần kiểm tra còn cần hoàn tất, không phải chức năng đã xác nhận đạt.

## Các nhóm chức năng

| Nhóm | Đã tích hợp | Bằng chứng chính |
| --- | --- | --- |
| C01 | Lượt bàn, vùng bếp đã nguội từ kế hoạch bếp, góc sàn; 6 bước với id và tên lưu theo lượt; nhánh vụn/bụi, vệt bám, khe hẹp, lông/xơ, vết cứng đầu, dừng khi cần hỗ trợ; dừng/tiếp tục | `house-cleaning.mjs`, `house-cleaning-guidance.mjs`, `house-cleaning-practice.tsx`, `house-cleaning-guides.tsx` |
| C02 | Bộ lọc chỉ đồ lau dọn trong Đồ thiết yếu; trạng thái dùng chung; dụng cụ và phương án thay thế theo việc; xem trước số lượng/mức cần, giá trống; mở lại món đã liên kết | `house-cleaning-kit.tsx`, `house-workspace.tsx`, catalog; controller kiểm tra đường mở bộ lọc thực |
| C03 | Hồ sơ đúng chai/phiên bản/mục đích; pha sẵn riêng; ml/nắp rõ dung tích; nước thêm vào/tổng dung dịch cuối; lỗi cạnh từng trường; không có công thức mặc định | `house-cleaning-labels.tsx`, phép tính và validator; dữ liệu giả 60/5000/500 → 6 ml, nắp 20 ml → 0,3 nắp |
| C04 | Đổi mặt/thay/hết khăn tại bước lau; số khăn tùy chọn, phân biệt chưa ghi và 0; chuyển sang Giặt đồ kèm vùng và run id; tạo việc chỉ sau thao tác, quay lại đúng lượt, không thêm khăn vào tủ đồ mặc | `house-cleaning-cloths.tsx`, `laundry-workspace.tsx`, điều hướng shell và controller |
| C05 | Chọn cây lau/xô, cây phun, máy hút hoặc dụng cụ khác đang có; gom trước; chừa lối ra; chăm đầu lau; gỗ/lớp phủ cần nguồn của hãng và xác nhận đọc; không biết vật liệu thì chưa hướng dẫn lau | `house-cleaning-guides.tsx`, điều kiện chuyển bước trong reducer |
| C06 | 7 điểm thực tế do người dùng chọn; hướng dẫn và ghi nhận riêng từng điểm; điện thoại chọn hãng/model, nguồn chính thức theo hãng; remote/công tắc cần nguồn đúng thiết bị; không áp một sản phẩm cho tất cả | `house-cleaning-guidance.mjs`, `house-cleaning-guides.tsx`; kiểm thử nguồn/model và tách trạng thái |
| C07 | Bản nhập chưa hoàn chỉnh lưu trong cùng Home, khôi phục sau reload, không khôi phục xác nhận nhãn cũ; bản cũ bị đổi revision chỉ cho xuất/đối chiếu; lịch sử trước đổi bề mặt/sản phẩm/nguồn/ghi chú; Việc/Hôm nay/Lịch opt-in; deadline tuyệt đối | reducer, practice controller, `task-hub`, `reminder-handoff`, `calendar-workspace`, `offline-kit` |

## Đối chiếu A01–A24

“Tự động” ghi nhận mức bằng chứng kiểm thử phần mềm; không thay cho các thao tác trên thiết bị thực.

| Mã | Kết quả được kiểm tra | Mức bằng chứng |
| --- | --- | --- |
| A01 | Mở trang không tạo lượt mẫu; khách có thể bắt đầu lượt, không cần kho dụng cụ | Controller/SSR |
| A02 | Home cũ không có `cleaning` vẫn hợp lệ; `zone/light/sessions/os.checks` được giữ nguyên | Tự động |
| A03 | Chưa biết vật liệu vẫn gom, chặn xác nhận lau khi thiếu hướng dẫn | Tự động + controller |
| A04 | Chai pha sẵn không có kết quả pha | Tự động + controller |
| A05 | Không suy cơ sở từ “1:10” | Tự động |
| A06 | Số nắp thiếu ml không được tính; đầu vào được giữ | Tự động + controller |
| A07 | 60 ml / 5.000 ml nước × 500 ml nước → 6 ml sản phẩm, tổng 506 ml | Tự động |
| A08 | Cơ sở tổng dung dịch cuối tính riêng sản phẩm và nước | Tự động |
| A09 | Âm, 0 mẫu số, ký pháp mũ, đơn vị sai bị chặn, có lỗi đúng trường; bản nhập thô không bị sửa | Tự động + controller |
| A10 | Đổi chai/phiên bản/bề mặt/nguồn bỏ xác nhận và hẹn phụ thuộc; giữ lịch sử cũ; callback từ render cũ không phục hồi xác nhận | Tự động + controller |
| A11 | Nhánh vết cứng đầu không tự điền thời gian | Catalog + controller |
| A12 | Điện thoại/công tắc có nhánh riêng; ghi model/nguồn; không xịt trực tiếp | Catalog + reducer + controller |
| A13 | Đổi mặt/thay khăn giữ bước, hết khăn chặn lau; sang Giặt đồ có ngữ cảnh | Tự động + controller |
| A14 | Hoàn thành chỉ thuộc run/vùng được chọn, không hoàn thành cả phòng | Tự động |
| A15 | Hết hẹn chỉ cần tự kiểm tra, không tự đánh dấu sạch/khô/khử khuẩn | Tự động |
| A16 | Đọc lại deadline tuyệt đối, không tự chạy lại | Tự động |
| A17 | Hẹn Nhà độc lập với hẹn giặt; thao tác ngữ cảnh khăn không gọi thay/tắt timer giặt | Tự động + controller |
| A18 | Ghi lỗi giữ buffer/bản gốc, không báo hoàn tất đã lưu; có thử lại/xuất; không đóng bản nhập như đã lưu | Lỗi lưu giả lập + controller |
| A19 | Kiểm tra revision; owner khác đọc Home riêng; xung đột đi qua cơ chế có sẵn; bản nháp stale không ghi đè | Tự động + controller |
| A20 | Operation id thử lại không nhân đôi; món mua có id ổn định; Lịch dùng một id gắn đúng run | Tự động + UI/controller |
| A21 | `house-plan` vào tài liệu, `house-clean-session` vào thẻ; resolver theo owner; không lưu mini app | Tự động tích hợp |
| A22 | Xuất/nhập giữ Home cũ+mới, lịch sử, hồ sơ và raw draft; JSON/snapshot lỗi bị từ chối; giới hạn 32 KiB không tự xóa lượt/lịch sử | Tự động |
| A23 | Có CSS responsive, control ≥44 px, input 16 px, cuộn panel theo visualViewport | **Chưa nghiệm thu bằng trình duyệt** tại 320/375/390/430 px, landscape, chữ lớn và bàn phím |
| A24 | Có sáng/tối, focus-visible, giảm chuyển động, hướng dẫn chữ độc lập SVG; dùng LifeDialog với cơ chế focus hiện có | **Chưa nghiệm thu bằng trình duyệt/iPhone** cho focus, Escape, bàn phím và giao diện thực |

## Lưu trữ và phục hồi

- Vẫn dùng `ttl-life-home-v1` và cơ chế `useLife`; không có kho Home hoặc kho nháp localStorage thứ hai.
- `cleaning` vẫn tùy chọn, version 1; tối đa 12 lượt, 8 hồ sơ và 32 KiB UTF-8. Mỗi lượt giữ tối đa 8 ghi nhận thay đổi; khi đầy phải xuất hoặc chủ động xóa, không tự đẩy mất dữ liệu cũ.
- Bản nháp giữ vùng, vật liệu, lịch đang nhập và dữ liệu thô của nhãn, số khăn, mua dụng cụ, hẹn, nguồn hướng dẫn/thiết bị, ghi chú. Số chưa hợp lệ như `-1`, `0`, `1e3` có thể được giữ để sửa, nhưng không được dùng để tính hoặc xác nhận.
- Khôi phục xác định run/revision; xác nhận nhãn/nguồn cần đọc lại. Bản nháp lệch revision cho xuất đối chiếu và chủ động bỏ, không ghi đè.
- Trước thay đổi phụ thuộc, snapshot giữ bước và tên bước, dấu tích, bề mặt, nhãn, hẹn, ghi chú và nguồn trước đó. Bản hoàn tất không bị sửa lại khi hồ sơ nhãn chung thay đổi.
- Bản ngoại tuyến chỉ đọc phần được chọn. JSON giữ dữ liệu đầy đủ; giao diện ngoại tuyến trình bày lịch sử/bản nhập và không tính công thức hay xác nhận thay người dùng.

## Phạm vi không yêu cầu

Không thêm ảnh nhãn, ảnh nhà, WebGL/3D bắt buộc, công thức hóa chất có sẵn, khả năng đo sạch/khử khuẩn hoặc cam kết thông báo nền. Các mục này không được coi là phần còn thiếu của đợt tích hợp này.

## Lệnh kiểm tra

```text
npx tsc --noEmit
node --test tests/house-cleaning*.test.mjs tests/house-os.test.mjs tests/life-dialog-back.test.mjs
node <Sites plugin>/scripts/build-site.mjs
node --test tests/*.test.mjs
git diff --check
```

Các trường hợp tương tác nằm trong `tests/house-cleaning-ui-smoke.tsx`, được runner đóng gói và gọi controller thực. Các phép tính, ràng buộc, tích hợp dữ liệu và ngoại tuyến lần lượt ở `house-cleaning.test.mjs`, `house-cleaning-completion.test.mjs`, `house-cleaning-integration.test.mjs`, `house-cleaning-offline.test.mjs`.
