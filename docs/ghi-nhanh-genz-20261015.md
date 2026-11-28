# Ghi nhanh — thiết kế GenZ, 15/10/2026

Trang Ghi nhanh của Tôi Tự Lập được nâng cấp từ bản v235. Phạm vi là giao diện của mini-app `notes`, các thẻ ghi chú và cách trình bày trình soạn giấy trong trang này.

## Giao diện

- Bìa xanh trời với sổ tay và bút chì 3D, tiêu đề “Chợt nghĩ. Cứ ghi.”, sticker vàng và nút “Ghi mới”. Nút mở bản nháp trong trình soạn hiện tại.
- Tìm kiếm đứng trước dải Tất cả / Ý tưởng / Lưu trữ / Đã xoá. Nhãn Tất cả khớp bộ lọc vốn chứa cả ghi nhanh lẫn ý tưởng; số đếm lấy từ bản ghi thật.
- Thẻ giấy giữ đúng màu giấy đã lưu, hiển thị tiêu đề, trích đoạn và bản xem trước nét vẽ thật. Ghi chú cũ không có giấy vẫn đọc được. Lưới hai cột chuyển về một cột khi vùng nội dung rộng tối đa 305px; thứ tự đọc và bàn phím chạy dọc từng cột.
- Chạm thẻ mở trình soạn, không đưa ghi chú vào Việc. Lựa chọn đưa vào Việc tiếp tục nằm trong phần Chi tiết và phải lưu. Mục lưu trữ/đã xoá có nút Đưa lại/Khôi phục riêng.
- Trạng thái rỗng có nội dung riêng cho tìm kiếm, ý tưởng, lưu trữ và thùng rác. Không đưa dữ liệu mẫu vào danh sách.
- Trình soạn và bảng Chi tiết trong Ghi nhanh dùng màu, chữ và nút đồng bộ. Gõ chữ, vẽ, đổi giấy, giữ bản nháp, lưu, hoàn tác, giới hạn và xác nhận xoá vẫn dùng cơ chế hiện tại. Các nơi khác dùng trình soạn giấy giữ giao diện hiện có.
- Có màu sáng/tối, focus bàn phím, nhãn trợ năng và tuỳ chọn giảm chuyển động. Giấy màu vẫn giữ nền sáng để khớp bản lưu.

## Dữ liệu và kiểm tra

Không thay schema, kho dữ liệu, đồng bộ tài khoản, sao lưu hay dữ liệu người dùng. `saveQuickTasks`, `commit`, `openEditor`, luồng mở ghi chú từ ứng dụng khác và phần logic của trình soạn được đối chiếu nguyên văn với v235.

Đã qua TypeScript, 60 bài kiểm tra hiện có về ghi chú/giấy, thao tác việc, tìm kiếm, bản lưu, kế hoạch và điều hướng; 51 trạng thái SSR và 18 callback trực tiếp; không có thao tác ghi khi render và bản ghi đầu vào không đổi. 106 cặp màu chữ/nền đạt tỷ lệ tối thiểu 5,24:1. CSS được kiểm tra phạm vi và cả hai cơ chế giảm chuyển động. Full build được chạy khi đóng gói.

Kiểm tra SSR dùng context tài khoản khách giả lập; không xác minh đồng bộ qua mạng. Không có công cụ trình duyệt được hỗ trợ trong phiên này nên chưa kiểm tra trực tiếp bố cục, bàn phím iOS hoặc thao tác cảm ứng trên Safari/iPhone. Không khởi chạy máy chủ xem trước hay dùng ảnh dựng thay cho kiểm tra trình duyệt.

## Minh hoạ

Tạo bằng công cụ imagegen tích hợp, nền trong suốt. Ảnh Giặt đồ chỉ là tham chiếu phong cách và bảng màu. Không chứa văn bản, dữ liệu hay nút giả.

- Tệp: `/workspace/scratch/f65f8d0e4ab0/toi-tu-lap/public/notes-art/quick-thought-v1.png`
- 1254 × 1254 px, RGBA, alpha 0–255, 1.607.447 byte.
- Mô tả cuối dùng để tạo ảnh:

```text
Use case: stylized-concept
Asset type: transparent decorative hero illustration for the Vietnamese mobile app Tôi Tự Lập, page Ghi nhanh (quick notes).
Primary request: Create a polished tactile 3D stationery still life: a compact warm-cream spiral memo pad with a few blank pages and a curled lower paper corner, an oversized cobalt blue pencil resting diagonally over it, one lilac sticky paper peeking behind and one small yellow binder clip. Small confident forms readable at 145px. No additional objects.
Input images: Image 1 is a STYLE AND PALETTE reference only. Match its soft tactile material, clean ivory die-cut outer contour, warm studio lighting and refined 3D product rendering. Do not copy the washing machine or laundry subject.
Composition: one centered cohesive cluster, square canvas, three-quarter overhead view, whole object visible, balanced compact silhouette, generous transparent margin, no flat backdrop or floor. Thin warm-white die-cut border around silhouette; a soft local contact shadow, actual transparent alpha outside.
Color palette: cream #fffdf7 paper, cobalt #345bdd pencil, lilac #ddd1fc, yellow #ffd51e clip, restrained dark ink details. Soft matte materials with subtle paper texture; sculpted professional GenZ aesthetic, no glossy toy plastic.
Text: none. Paper has no letters, numbers, checklist, ticks, interface controls, logos or watermark. Avoid people, faces, scenery, heavy black outline, photorealistic clutter and excessive floating shapes. No UI mockup.
```

