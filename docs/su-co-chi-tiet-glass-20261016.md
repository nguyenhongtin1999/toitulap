# Nâng cấp trang chi tiết Sự Cố — tiếp nối Glass/Aurora v254

Nền source: `608c72374ac03983fd6fc0d897492c86432fedd1`. Tập trung vào bố cục và chất lượng trình bày của 12 trang chi tiết, tiếp nối thiết kế Aurora đã có.

## Trình bày mới

- Bìa có tiêu đề toàn chiều ngang bằng cấu trúc DOM trực tiếp; minh hoạ 3D trên một lớp kính phản sáng, vòng sáng mảnh và màu nhấn theo nhóm tình huống. Giao diện phiếu dùng bìa gọn hơn và lời giới thiệu theo đúng ngữ cảnh tạo/cập nhật phiếu.
- Đặt “Việc nên làm trước” ngay sau tab. Thẻ ưu tiên có nền kính rõ, vạch nhấn hồng đỏ và nội dung nổi bật; dải nhảy nhanh nằm bên dưới trên một thanh kính liền.
- Ba bước có ba thẻ kính riêng, nối bằng trục số nhỏ. Mỗi bước có biểu tượng tương ứng với thao tác của tình huống. Không tạo checkbox trong hướng dẫn; dấu đã làm chỉ xuất hiện khi phiếu hiện có chứa đúng bước đó. Danh sách có role=list để giữ ngữ nghĩa trên Safari khi bỏ dấu số mặc định bằng CSS.
- Thẻ theo dõi có biểu tượng phiếu kính hai lớp. Nút tạo/mở phiếu là thao tác chính; tải TXT là dòng thao tác phụ với vùng chạm 44px. Khu vực trợ giúp dùng biểu tượng người hỗ trợ.
- Phiếu có phần tổng quan, số bước đã đánh dấu, checklist, nhãn biểu mẫu và các nhóm thao tác được căn chỉnh lại. Bìa phiếu thu gọn để ưu tiên nhập thông tin. Nút lưu và quay về hướng dẫn được đặt cùng một nhóm, có mức nhấn khác nhau.
- Giữ palette Aurora, chất liệu kính, Sáng/Tối và fallback giảm độ trong suốt của v254. Không thêm chuyển động tự chạy.

## Phạm vi

Chỉ thay `components/incident-detail-page.tsx` và phần CSS dành cho chi tiết trong `app/incident-aurora.css`; thêm tài liệu này. Trang danh mục Sự Cố, `app/page.tsx`, điều hướng, schema/key phiếu, xuất TXT và các trang khác giữ nguyên v254. Nội dung gốc của 12 tình huống và ba nhãn bước trong mỗi tình huống không đổi. Toàn bộ 12 ảnh gốc tiếp tục được dùng.

State và callback lưu phiếu giữ nguyên. Hoàn thành các bước vẫn tách biệt với trạng thái an toàn tự ghi nhận. Mốc kiểm tra lại và bằng chứng vẫn theo đúng tính năng hiện có, không tự tạo nhắc hoặc tải tệp lên.

## Kiểm tra trước build

- TypeScript qua `tsc --noEmit`.
- 43 bài kiểm tra mục tiêu qua, gồm 120 trạng thái SSR/controller chi tiết với 240 callback và 24 trạng thái danh mục với 132 callback.
- CSS parse thành công với 157 rule trong phạm vi Sự Cố. Kiểm tra tĩnh thứ tự DOM của việc ưu tiên, bìa phiếu gọn và fallback trong suốt. Phần palette và CSS trang danh mục trước khối chi tiết khớp byte v254.
- Đối chiếu byte với v254: nội dung gốc, schema, lưu trữ/điều hướng, xuất TXT, danh mục, các trang tham chiếu, các bài kiểm tra có sẵn và đủ 12 ảnh.
- Điều kiện phát hành: build sạch, Worker/manifest hợp lệ, đọc trọn gzip, đủ ảnh và component/CSS mới trong gói, không lẫn tài nguyên từ các thiết kế đã bỏ.

Không có browser-control được hỗ trợ trong phiên. Chưa kiểm tra trực tiếp bố cục, blur, cuộn, focus và bàn phím trên trình duyệt thật; kiểm tra SSR/controller không thay thế bước này.
