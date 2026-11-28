# Thú cưng · Trình bày mới và mở rộng tính năng

Ngày: 15/10/2026. Bản nguồn nền: v240, commit `d1e13ebccf5f4d49dfdfb8fdef1c4663cfc14c39`.

## Trải nghiệm mới

Đổi nhận diện nút Thú cưng thành hồng đỏ, với gradient riêng `#f34e76 → #df315b → #b91e4b`. Nút dùng cùng nhận diện trong Thư viện, tìm kiếm và khi người dùng tự thêm lên màn hình chính. Không đổi màu ứng dụng khác hoặc danh sách ghim mặc định.

Trang dùng bìa minh hoạ nổi, nhấn chữ hồng đỏ, các thẻ pastel và sổ giấy. Năm phần chính: **Cùng bé – Sổ nhỏ – Kỷ niệm – Đi vắng – Khám phá**. Cùng bé có thẻ mốc chưa đánh dấu, bốn lối mở nhanh, nhịp chăm và ý tưởng chơi. Sổ nhỏ được tách thành Mốc hẹn / Đồ dùng / Khoản chi / Quan sát để giảm phần phải cuộn qua.

| Tính năng | Hành vi |
| --- | --- |
| Hồ sơ mở rộng | Giống/mô tả, giới tính tùy chọn, điều bé thích và điều cần tránh; tuổi hiển thị tính từ ngày sinh đã nhập. |
| Sổ quan sát | Ngày, số cân thực tế theo kg, nếp ăn, sinh hoạt, ghi chú; sửa/xóa, xem ba số cân gần nhất và xuất văn bản riêng từng bé. Không cho lưu một lần ghi hoàn toàn trống. |
| Dự tính tháng | Nhập/sửa/xóa số dự tính cho từng bé/tháng, so với khoản đã ghi và phân loại chi phí. Tiền chưa biết vẫn tách riêng; không thay đổi Ví. |
| Góc kỷ niệm | Ghi chuyện bằng chữ, chọn nhãn và sticker, lọc loại, mở sửa và xóa có xác nhận. Không yêu cầu ghi hằng ngày. |
| Sáu bộ chuẩn bị | Đón bé, ngày đi học/đi làm, ở ghép, chuyển chỗ, đi thú y và đi vắng. Mỗi bộ có năm bước, dấu tích riêng từng bé. Các bước còn lại có thể mở sang Việc để chọn/sửa trước khi lưu. |
| Thư viện nội dung | 24 bài ngắn, tìm bằng tiếng Việt hoặc không dấu, lọc loài/chủ đề và lưu để xem lại. Có thể lưu bài ngay cả khi chưa thêm hồ sơ. |
| Gợi ý chơi | 12 ý tưởng cho chó/mèo, đổi khi người dùng bấm. Không tự đếm giờ, đặt lịch hoặc chấm điểm sức khỏe. |
| Thẻ hồ sơ nhanh | Xem, sao chép/tải bản gồm nếp chăm và liên hệ thật đã nhập của riêng bé đang chọn. Phiếu dặn đi vắng cũng dùng thông tin bé thích/cần tránh mới. |

Các tính năng mốc, Cần mua, chi phí, phiếu dặn và liên hệ thú y từ v240 tiếp tục hoạt động. Lịch chỉ nhận bản nháp để người dùng kiểm tra và lưu. Cần mua chỉ ghi sau lựa chọn và xác nhận. Các nút liên kết mở công cụ có sẵn, không đặt lịch, gọi, gửi phiếu hoặc nhờ người trông tự động.

## Tương thích và dữ liệu

Giữ nguyên khóa `ttl-life-pets-v1`, schema version 1 và toàn bộ trường cũ. `details` trong hồ sơ và `extras` tại gốc là phần tùy chọn. Bản v240 không có chúng vẫn hợp lệ; mở trang chỉ đọc giá trị mặc định, không tự ghi migration.

`extras` gồm `observations`, `memories`, `budgets`, `plans`, `savedGuides`. Giới hạn toàn bộ hồ sơ: 60 lần quan sát, 40 kỷ niệm, 30 dự tính tháng, 30 bộ chuẩn bị; giới hạn JSON chung vẫn 140.000 ký tự. Không tự cắt/xóa mục cũ khi đầy. Xóa hồ sơ chỉ xóa các bản thuộc bé đó; bài đã lưu là lựa chọn đọc chung được giữ lại. Sao lưu và nhập có lựa chọn bao gồm phần mở rộng.

Dùng kho thiết bị, chủ tài khoản, cơ chế xung đột và đồng bộ riêng của nhóm pets hiện có. Mô tả phạm vi đồng bộ được cập nhật để nêu rõ quan sát/cân nặng, kỷ niệm và dự tính. Nội dung mới không vào ngữ cảnh Cò Vàng. Không thêm dịch vụ ngoài hoặc migration cơ sở dữ liệu.

## Nội dung và minh hoạ

Đối chiếu các nguồn chính ngày 15/10/2026: RSPCA về môi trường, hành vi, ăn uống và nhờ trông; AAHA về tình huống cần thú y; FDA về liên hệ và đồ dùng có thể gây hại. Nguồn được gắn trực tiếp trong từng bài. Các nội dung chỗ ở, ngân sách, chia việc và ghi quan sát là hướng dẫn chuẩn bị của Tôi Tự Lập. Không chuyển số hỗ trợ ở Mỹ/Anh thành số dùng tại Việt Nam; không kê thuốc, tính khẩu phần, chẩn đoán hoặc tự kết luận sức khỏe.

- https://www.rspca.org.uk/adviceandwelfare/pets/cats/environment
- https://www.rspca.org.uk/adviceandwelfare/pets/cats/behaviour
- https://www.rspca.org.uk/adviceandwelfare/pets/cats/diet
- https://www.rspca.org.uk/adviceandwelfare/pets/dogs/behaviour
- https://www.rspca.org.uk/adviceandwelfare/pets/general/holiday/leavingyourpet
- https://www.aaha.org/resources/help-is-this-a-pet-emergency/
- https://www.fda.gov/animal-veterinary/animal-health-literacy/who-do-you-call-if-you-have-pet-emergency
- https://www.fda.gov/animal-veterinary/animal-health-literacy/potentially-dangerous-items-your-pet

Tái sử dụng minh hoạ 3D tại `public/pet-art/care-together-v1.png`, không đổi tệp gốc. Các thẻ và sticker mới được xây từ SVG/Lucide trong mã nguồn. Thông tin tạo ảnh gốc nằm tại `docs/thu-cung-20261015.md`.

## Kiểm tra trước xuất bản

- TypeScript `--noEmit`: đạt.
- 212/212 kiểm thử liên quan: đạt. Bao gồm dữ liệu cũ/mới, API round-trip, quyền đồng bộ, cách ly tài khoản, stale write, sao lưu, giới hạn và xóa theo từng bé.
- Controller + SSR: 85 trạng thái dựng, 77 thao tác tường minh. Kiểm tra sửa/lưu, lưu lỗi giữ bản nhập, thoát khi chưa lưu và khi xung đột, tìm/lưu/lọc bài, phần bước còn lại chuyển sang Việc, Lịch chỉ xem trước, Cần mua chỉ ghi sau xác nhận, một dialog tại một thời điểm và dữ liệu hai bé tách biệt.
- CSS parse hợp lệ: 306 rule có phạm vi Thú cưng hoặc riêng glyph-pets. 55 cặp màu chữ thường đạt ít nhất 5,30:1. Có điểm focus, nút chạm tối thiểu 44px, input 16px, khung nhỏ và giảm chuyển động.
- Không có công cụ browser QA được Sites hỗ trợ trong phiên này; chưa kiểm tra bố cục, ảnh chụp hoặc focus trên trình duyệt thực. Các số trạng thái/thao tác trên là kiểm tra controller/SSR, không phải kiểm thử giao diện trực quan.

Build và xác nhận triển khai được thực hiện trong quy trình xuất bản sau checkpoint nguồn này.
