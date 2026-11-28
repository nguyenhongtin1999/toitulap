# Onboarding — tiếp tục tinh chỉnh trên thiết kế gốc

Ngày: 12/10/2026. Tiếp tục từ v185 (`9523bea7cc2a4001f19094ad2cfedc11ad31c9c8`).

Người dùng yêu cầu “Continue” sau bản tinh chỉnh chuỗi 4. Mở rộng cùng hướng sang chuỗi 1, 2, 3, 5; không áp dụng bộ PDF đã bị loại.

## Phạm vi

- Chào mừng: giữ nguyên Cò Vàng và bố cục v176; nhãn công cụ 11/10 px, lời chào 12/11/10 px; giảm nhẹ độ nghiêng tĩnh của nhãn. Nhãn dùng nền và màu chữ riêng cho Sáng/Tối.
- Đời sống: giữ bếp, món ăn và ba công cụ minh hoạ. Tăng chữ nguyên liệu, tên món, thời gian và tên công cụ; cân padding và hình ở màn thấp.
- Tiền bạc: giữ ví, số tiền, sơ đồ ba nhánh và Ghi chi nhanh. Nới vùng chữ bên trái, giảm hình khi màn hẹp; tên công cụ 12/11 px, chữ phụ 11/10 px.
- Cò Vàng: giữ câu hỏi, câu trả lời, nhân vật, công cụ gợi ý và Sự Cố. Khung chat 13/12 px; nhãn 10 px; tên công cụ 14/13 px. Sự Cố dùng icon/nền phù hợp giao diện Tối.
- Khung minh hoạ chuỗi 2/3/5 rộng tối đa 344 px, đồng nhất với chuỗi 4. Chuỗi 4 giữ nguyên v185.

## Giữ nguyên

DOM React, nội dung và tài nguyên gốc; hero trên/copy dưới; logo, header, footer; nút trở về chỉ icon; thanh tiến trình màu phẳng và khoảng cách 4/3 px. Không thay đổi keyframe, duration, delay, cơ chế trình chiếu một lần hay reduced motion. Màn hẹp/thấp tiếp tục cuộn nội dung dọc khi cần, footer vẫn ở ngoài vùng cuộn.

## Kiểm chứng

Chạy lại kiểm tra onboarding, so sánh CSS với v185 để xác nhận rule cũ nguyên vẹn và rule mới chỉ thuộc bốn chuỗi, kiểm tra màu nhãn Sáng/Tối và build artifact. Không thêm kiểm tra snapshot chỉ để ghi lại từng giá trị CSS.

Kết quả: 4 kiểm tra onboarding đạt; 498 rule v185 còn nguyên và theo đúng thứ tự, 126 rule mới chỉ thuộc chuỗi 1/2/3/5. Component React không đổi và không có khai báo animation/transition mới. 20 cặp màu nhãn/chữ phụ được kiểm tra, tương phản thấp nhất 4,65. Build và kiểm tra artifact đạt; `git diff --check` sạch. Các kiểm tra màu/CSS không thay thế việc xem giao diện trên trình duyệt.

Chưa có công cụ control-browser tương thích trong môi trường managed Linux. Không khởi chạy preview hay thay thế bằng trình duyệt khác; bố cục và motion trên Safari/iPhone vẫn chưa được kiểm chứng trực tiếp. Bài kiểm tra Checklist thất bại ở v184/v185 đã được tái hiện trên mã gốc, nằm ngoài thay đổi này.
