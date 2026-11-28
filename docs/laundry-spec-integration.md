# Tích hợp đặc tả Giặt quần áo bền đẹp

Ngày đối chiếu: 01/11/2026. Đầu vào: `Toi-Tu-Lap-Phan-tich-va-dac-ta-giat-quan-ao-ben-dep(1).docx`, 25 trang. Triển khai tiếp trên v487; các điểm trong tài liệu đối chiếu v470 được chuyển sang nguồn wardrobe v2 hiện tại. Không thêm kho đồ hoặc nguồn ready thứ hai.

## Phạm vi đã triển khai

| Mục | Kết quả | Điểm triển khai |
|---|---|---|
| L01 | Tối đa 3 hồ sơ máy tự khai, hãng/model/link HTTPS, ghi chú và tình trạng tự đối chiếu. Thay máy hoặc phiên bản hồ sơ buộc xem lại chương trình/liều. | laundry-flow-types / records / domain / workspace |
| L02 | Bản chuẩn bị 3 bước; chọn món thuộc tủ hoặc mô tả ngoài tủ; nhãn/màu/nhóm từng món; kiểm tra mọi cặp; tách mẻ thành hai bản chuẩn bị nguyên tử; nhánh vệ sinh riêng. | laundry-flow.mjs và LaundryFlowWorkspace |
| L03 | Ba minh hoạ túi; không dùng túi để vượt nhãn. Dùng lại bộ tính liều với ml thật; cỡ nắp/giá thiếu vẫn null; kết quả công cụ điền vào bản chỉnh để xem và xác nhận. | laundry-bag-art, laundry-extras, studio bridge |
| L04 | preparing → washing → chờ lấy → drying → checking → completed/cancelled; deadline bền vững; app shell sở hữu một đồng hồ. Tới hạn vẫn chờ kiểm tra, lấy sớm cần xác nhận, đổi giờ có lựa chọn mốc và xem trước. | app/page.tsx, laundry-flow.mjs |
| L05 | Lưu cách phơi từ công cụ hiện có, hình đỡ/phơi phẳng đồ len; kiểm tra và nhớ món đang xem. Chỉ mở cất đúng pieceId; xác nhận F03 mới, entry/run/placement ghi nguyên tử. Món ngoài tủ không tạo ownership. Kết thúc còn chờ cần ghi chú; huỷ không đảo đồ. | laundry-flow và clothing-storage |
| L06 | Xác nhận sau mẻ/lồng/lọc độc lập; model chưa rõ và máy chung không mở thao tác lọc; không áp lịch bảo dưỡng chung. Người dùng tự mở Lịch nhỏ để đặt mốc. | hồ sơ máy và tool machine |
| L07 | Giữ mô hình SVG, xoay/zoom/màu/nút/âm thanh tuỳ chọn. Thêm bài 3 mẫu, túi thoáng và sau mẻ; bài sau mẻ bắt đầu từ máy mẫu đã xong, mở cửa lấy mẫu thật trong mô phỏng. Bài đúng ngăn giữ I/II/hình hoa. Không ghi mẻ thật. | model-practice, LaundryMachineModel |

## Dữ liệu và kết nối

`ClothingState.laundryFlow` là metadata tuỳ chọn, version 1, dưới cùng khoá `ttl-life-clothing-v1`. Tủ wardrobe v2, nơi cất, nhãn, bản phối, ảnh và phiếu gửi tiệm hiện có được giữ. Giới hạn 3 máy, 20 mẻ gồm lịch sử, 32 mục/mẻ, bản ghi tổng 140.000 ký tự. Không tự cắt lịch sử/ảnh khi vượt dung lượng. Action IDs có giới hạn kỹ thuật 512/mẻ để chứa đủ các thao tác từng món; thử lại thao tác đã ghi không nhân đôi mẻ.

Mọi ghi nhận qua CAS của LifeProvider, revision mẻ/flow, snapshot nguồn và stable ID. Lỗi ghi giữ biểu mẫu. Bản khác cần được xem trước khi chọn tiếp tục đối chiếu; undo cũ không đè thay đổi mới. Editor theo owner. Phần mở rộng được validator tài khoản và công cụ sao lưu giữ, bản nhập lỗi bị từ chối.

Chỉ mẻ người dùng chọn theo dõi mới tạo một dòng native trong Việc/Hôm nay. `laundry-run` đi vào thư mục thẻ, `laundry-guide` vào tài liệu, phiếu tiệm giữ loại cũ. Các thẻ mở đúng nguồn; nguồn bị bỏ không mở thay nguồn khác. Nút lưu nằm tại nội dung cụ thể, không thêm vào header mini app. Thông tin cài đặt đồng bộ/sao lưu đã mô tả phần mẻ giặt. Không tự đăng mẻ vào Tôi/Không gian hoặc bật đồng bộ.

## Nghiệm thu

| Ca | Bằng chứng kiểm tra |
|---|---|
| A01–A07 | Domain test khách/mô tả ngoài tủ/all-pairs/nhãn/giá null; actual React test lưu bản chuẩn bị và mở đúng đầu vào; browser reload giữ bước. |
| A08–A12 | Domain + actual React: bắt đầu nguyên tử, hết hạn không tự lấy đồ, lấy sớm có xác nhận, kiểm tra 1/3 món; F03 xác nhận mới chỉ đổi đúng món và placement. |
| A13–A19 | Dữ liệu cũ thiếu metadata; lỗi ghi mẻ và hồ sơ máy; nguồn đổi/xoá; owner isolation; idempotency; huỷ không đảo entry; stale undo; actual backup parser round-trip mẻ đang phơi và từ chối bản hỏng. |
| A20–A22 | Native task/ref/folder type, conflict gating, source-specific card; unknown/shared model gate; bài mô hình bằng nút, wrong choice không advance, không ghi tủ/mẻ thật. |
| A23 | Browser kiểm tra shell 320 px và 430 px: panel 280/390 px, body clientWidth bằng scrollWidth 278/388 px, ô tìm kiếm và footer trong khung; tiêu đề dài clamp hai dòng. Chữ gốc 20 px được dùng trong lượt QA 320 px rồi gỡ override. |
| A24 | Sáng/tối quan sát trong browser; Escape đóng panel sạch và trả focus về thẻ; actual React kiểm tra leave guard không rời khi lưu lỗi. CSS có focus/reduced motion, biên dịch Safari 16; dùng chung LifeDialog visualViewport đã có. |

Kiểm tra tự động tập trung gồm 122 ca, gồm ca backup parser và hồ sơ máy UI. Lượt build cuối chạy TypeScript và xác thực artifact Worker. Đây là kiểm tra phần mềm và trình duyệt cloud, chưa là nghiệm thu bàn phím/VoiceOver trên điện thoại thật. Không cam kết thông báo nền sau khi đóng Safari hoặc app biết máy/đồ thật đã xong.

## Nguồn biên tập mới đã đối chiếu

- GINETEX: https://www.ginetex.net/GB/labelling/care-symbols.asp
- Bosch: https://www.bosch-home.co.uk/en/c/spotlight/blt55846b6b9ca90629
- Woolmark: https://www.woolmark.com/care/how-to-dry-wool/
- Samsung: https://www.samsung.com/nz/support/home-appliances/debris-filter-cleaning/
- CDC: https://www.cdc.gov/hygiene/about/when-and-how-to-clean-and-disinfect-your-home.html

Nhãn món thật và sách đúng model là điều kiện ưu tiên. Nội dung biên soạn mới; không đóng gói lời thoại hoặc hình gốc video. Không khẳng định một lịch vệ sinh lọc áp dụng mọi máy.

## Rà soát tiếp sau v488

- Tái hiện được việc nhập mô tả món nhưng chưa bấm Thêm không kích hoạt leave guard. Đã chuyển phần này thành `draftItemName` tuỳ chọn của bản chuẩn bị: lưu/mở lại được, không lẫn sang mẻ khác, chưa tạo món trong tủ. Bắt đầu mẻ phải xử lý phần đang nhập trước; thẻ mẻ nêu rõ còn mô tả đang soạn.
- Lưu cách phơi trước đây có thể bỏ ghi chú phần còn chờ; kết thúc/huỷ cũng có thể bỏ điều kiện phơi đang sửa. Các thao tác này giờ lưu cùng metadata của editor qua cùng CAS. Chỉ note/endNote/dryPlan/draftItemName được gộp; không nhận thay đổi stage/items hoặc trạng thái quần áo trong gói metadata. Đổi điều kiện phơi không tự xác nhận lại cách phơi khi kết thúc.
- Yêu cầu mở hồ sơ máy được tiêu thụ một lần; giải quyết xung đột dữ liệu không phát lại yêu cầu cũ lên editor mẻ. Profile giặt tay cũng không bật nút thao tác lồng/lọc không phù hợp.
- Kiểm thử React thực tế đã bao gồm: phần chưa thêm, lỗi ghi ở màn giữ nháp, mở lại đúng mẻ, không lẫn sang mẻ mới, cùng lúc sửa ghi chú và cách phơi, kết thúc giữ mọi đầu vào, giải quyết xung đột không thay editor, đổi owner vẫn dọn editor. Domain có thêm ba ca cho pending-name, ghi metadata nguyên tử và từ chối trường không được phép.
- Trình duyệt cloud đã kiểm tra đóng panel có cảnh báo giữ phần chưa thêm và lưu thành công. Bộ kiểm tra tập trung cho bản rà soát là 125 ca; vẫn chưa là nghiệm thu thiết bị iPhone thật.
