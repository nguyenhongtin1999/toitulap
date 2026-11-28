# Giặt đồ — hoàn thiện công cụ từ v299

Ngày 17/10/2026. Giữ bố cục, bìa, màu Aurora/Glass, thanh đầu trang và Back từ mép trái của v299.

## Thay đổi đã thực hiện

- Hai minh hoạ 3D riêng cho chăm máy và gửi tiệm. Sáu thẻ công cụ có sáu minh hoạ khác nhau; không dùng lại giỏ chuẩn bị mẻ cho gửi tiệm.
- Viết rõ năm hướng dẫn: dầu mỡ, cà phê/trà/trà sữa, máu mới, bùn mưa và mùi ẩm. Nêu thao tác, dùng nhãn sản phẩm để chọn thời gian/liều, kiểm tra trước sấy/ủi và khi nào dừng. Không đưa công thức hoá chất hoặc số phút chung cho mọi sản phẩm.
- Thay mã số nhóm 01/02/03 lặp lại trên thẻ vết bẩn bằng biểu tượng nhóm. Chỉ các bước thực hiện được đánh số theo thứ tự.
- Mỗi tình huống có bản sao chép/tải riêng, luôn kèm điều cần tránh, điểm dừng và nguồn. Nhánh nhãn chưa rõ / len lụa dính bẩn vẫn chặn các bước của đồ thường.
- Gửi tiệm có phần thu gọn đếm áo, quần/váy, khăn, ga/vỏ gối và món khác. Mỗi loại 0–99 chiếc; bỏ trống là không gửi; tổng không quy đổi thành kg. Không có giá trị mặc định giả định là số món đã giao.
- Tổng và chi tiết số món đi vào mẫu lời dặn và việc nhận đồ. Có số không hợp lệ thì không tạo tổng một phần, ẩn bản xuất và chặn tạo việc đến khi sửa/xoá. Chưa nhập đủ bảng giá thì không đưa kg/giá không hợp lệ vào bản lời dặn.
- Danh sách chưa tự lưu được ghi rõ. Sao chép/tải giữ bản riêng; Tạo việc đi qua xác nhận LifeTaskPreview hiện có để lưu số món. Không gửi tin hoặc đặt dịch vụ. Bản nháp Laundry được gắn theo chủ tài khoản để không giữ qua lần đổi tài khoản.

## Đối chiếu nguồn

- [ACI — Stain Removal Guide](https://www.cleaninginstitute.org/cleaning-tips/clothes/stain-removal-guide): xem các mục Coffee/Tea, Fresh Blood, Mud và nguyên tắc kiểm tra vết trước sấy. Tổng hợp ngắn, không đưa các công thức dung môi/tẩy phức tạp trong nguồn vào app.
- [Tide — Grease Stains](https://tide.com/en-us/how-to-wash-clothes/how-to-remove-stains/grease-stains): xử lý trước tại vết, đúng liều, giặt theo nhãn, kiểm tra lại trước sấy. Không yêu cầu mua thương hiệu trong nguồn.
- [Electrolux Việt Nam — Mùi quần áo](https://www.electrolux.vn/blog/cach-khu-mui-hoi-quan-ao/): đồ để ẩm/lâu trong máy, phơi chậm, cặn giặt và máy bẩn. Chỉ dùng các nguyên tắc về độ khô, liều và vệ sinh theo sách máy; không dùng các mẹo trộn nguyên liệu hay mặc định nước nóng trong bài.

## Ảnh và prompt

Dùng built-in image_gen qua skill imagegen; không dùng CLI/API fallback. Đã xem kết quả gốc. Chỉ tạo bản WebP 720×720 cho web và giữ alpha; không sửa nội dung ảnh. Hai ảnh mới tổng 206.466 byte; cả sáu ảnh 650.224 byte.

- /workspace/scratch/6ea60a691da4/ttl-laundry-refinement/public/laundry-art/machine-v2.webp
- /workspace/scratch/6ea60a691da4/ttl-laundry-refinement/public/laundry-art/service-v2.webp

### machine

Use case: stylized-concept. Asset type: production illustration for the laundry section of Vietnamese mobile app Tôi Tự Lập. Create ONE premium, playful Gen Z editorial 3D still-life, isolated with genuinely transparent background. Soft studio lighting, satin molded clay, frosted lilac plastic, cobalt blue accents, butter yellow, peach and warm off-white. Detailed fabric texture, clean silhouette, subtle contact shadows, all objects fully inside frame with generous padding. Square composition. No lettering, numbers, logos, watermark, UI, poster or collage. A modern small off-white front-loading washing machine with a frosted lilac circular door and cobalt rim. Beside the machine, a neatly folded peach microfiber cloth, a short cobalt-handled soft cleaning brush and a blank cream appliance manual with a blue spine, no printing. The machine is off, no liquid spills, no disassembly, no chemical bottles. Balanced washing-machine care composition, sophisticated collectible objects, not a flat icon.

### service

Use case: stylized-concept. Asset type: production illustration for the laundry section of Vietnamese mobile app Tôi Tự Lập. Create ONE premium, playful Gen Z editorial 3D still-life, isolated with genuinely transparent background. Soft studio lighting, satin molded clay, frosted lilac plastic, cobalt blue accents, butter yellow, peach and warm off-white. Detailed fabric texture, clean silhouette, subtle contact shadows, all objects fully inside frame with generous padding. Square composition. No lettering, numbers, logos, watermark, UI, poster or collage. A lilac reusable laundry tote bag with a neat cobalt T-shirt and folded off-white towel visible at the top. Next to the bag, a short stack of folded peach and cream garments, a small cobalt clipboard holding a completely blank cream paper, and two small plain butter-yellow item tags without marks. Clear sense of counting and preparing clothes for a laundry shop, premium fabric textures, calm composition, not a shop sign or checkout UI.

## Xác minh

- TypeScript noEmit đạt; build xuất bản bắt buộc kiểm tra lại.
- 14 kiểm tra Laundry: logic mẻ/nhãn/phơi/giá và thời gian giữ nguyên; thêm đầu vào số món, từ chối số lỗi, không suy cân nặng và bản xuất giữ cảnh báo. 173 lần dựng SSR/controller, 90 thao tác ở cả hai theme, có cả bảng giao nhận và lỗi đầu vào.
- CSS được kiểm tra phạm vi chỉ Laundry và biên dịch đích Safari 16; sáu ảnh WebP có alpha, đúng 720×720, tổng dưới 800 KB.
- Hồi quy điều hướng và Back từ mép trái. Chưa kiểm thử trình bày, focus, thao tác gốc Safari, đổi tài khoản, clipboard/download trên iPhone thực tế vì không có control-browser.

