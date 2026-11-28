# Giặt đồ — làm lại thiết kế sau khi khôi phục v297

Ngày: 17/10/2026. Đã triển khai lại bản lưu v297 lên ứng dụng trước khi xây thiết kế mới. Mã nguồn dùng các thành phần giao diện v297 làm nền, giữ header và Back từ mép trái. Bản thay đổi giao diện mới thay toàn bộ lưới sáu ô icon của lần nâng cấp trước.

## Cách trình bày

- Bìa Giữ màu / Giữ form và hình máy giặt quen thuộc được giữ; hẹn giờ chuyển ra khỏi bìa để bìa gọn hơn.
- Một thẻ lớn chuẩn bị mẻ giặt với minh hoạ giỏ đồ; hai thẻ hình cho vết bẩn và phơi đồ. Ba mục đọc nhãn, chăm máy, gửi tiệm trình bày thành hàng có minh hoạ.
- Ảnh 3D riêng cho từng chủ đề, bảng màu lilac/cobalt/peach/vàng đồng bộ. Nền Aurora nhẹ, mặt thẻ trong mờ, chữ đọc được trên cả nền Sáng và Tối. Giảm trong suốt và nền dự phòng được hỗ trợ.
- Công cụ chuẩn bị mẻ và chọn cách phơi chỉ hỏi một việc mỗi bước. Có tiến trình bốn bước, nút quay lại, chỉnh lựa chọn và kết quả theo từng bước đánh số. Nhãn chưa rõ / cấm giặt nước chặn ngay ở bước nhãn, trước khi hỏi màu và máy.
- Các mục chi tiết có bìa minh hoạ cùng chủ đề. Vết bẩn mở từng tình huống; tra ký hiệu có ô giải thích lớn, không nhồi nghĩa dài trong từng ô.
- Nội dung/công thức đã đối chiếu ở lần trước được giữ chọn lọc: 12 tình huống, 14 ký hiệu, chăm ba loại máy, tạm tính kg tối thiểu/làm tròn/phụ phí, hẹn giờ tự chọn. Không sao chép lại cách trình bày lưới icon của v298.
- Tạo việc vẫn mở bước xác nhận hiện có; sao chép/tải dùng TextExport; không gửi tin, tự đặt dịch vụ hay giả vờ máy đã sạch. Giá thiếu được để trống, không biến thành miễn phí.

## Bộ minh hoạ sản xuất

Dùng **built-in image_gen qua skill imagegen**, không dùng CLI/API fallback. Đã xem bốn kết quả, giữ nền trong suốt; chỉ tạo bản WebP 720×720 phục vụ web, không vẽ lại hay thay đổi nội dung ảnh. Tổng bốn file: 443.758 byte. Hình ký hiệu chăm sóc là SVG chính xác từ mã, không dùng AI để vẽ các ký hiệu cần độ chính xác.

- /workspace/scratch/6ea60a691da4/ttl-navigation-gesture/public/laundry-art/prepare-v2.webp
- /workspace/scratch/6ea60a691da4/ttl-navigation-gesture/public/laundry-art/stain-v2.webp
- /workspace/scratch/6ea60a691da4/ttl-navigation-gesture/public/laundry-art/dry-v2.webp
- /workspace/scratch/6ea60a691da4/ttl-navigation-gesture/public/laundry-art/label-v2.webp

Đường dẫn ứng dụng tương ứng: /laundry-art/prepare-v2.webp, /laundry-art/stain-v2.webp, /laundry-art/dry-v2.webp, /laundry-art/label-v2.webp. Hình máy giặt gốc /laundry-art/wash-day-v1.png tiếp tục được giữ.

### Prompt đã dùng

#### prepare

Use case: stylized-concept. Asset type: production illustration for the Vietnamese young-adult mobile app Tôi Tự Lập, laundry section. Create ONE polished 3D editorial still-life illustration as an isolated object cluster with a truly transparent background. Soft premium molded clay, satin plastic and subtle frosted-glass materials, lilac, cobalt blue, butter yellow, soft peach and warm off-white. Sophisticated playful Gen Z art direction, carefully composed, realistic soft contact shadows immediately under the objects, clean studio lighting, crisp silhouette and fine fabric texture. Centered objects fully in frame, generous 10% transparent padding on all sides, square composition. No words, numbers, logos, watermark, UI or poster. Not a flat icon, not a collage, not a sprite sheet. A neatly folded cobalt blue T-shirt and off-white T-shirt in a low lilac laundry basket, a peach mesh laundry bag beside it, and a small blank fabric care tag on top. Balanced sculptural arrangement, visible fabric folds; a tiny butter-yellow four-point sparkle made of solid glass floating near the basket. Clothes preparation is unmistakable.

#### stain

Use case: stylized-concept. Asset type: production illustration for the Vietnamese young-adult mobile app Tôi Tự Lập, laundry section. Create ONE polished 3D editorial still-life illustration as an isolated object cluster with a truly transparent background. Soft premium molded clay, satin plastic and subtle frosted-glass materials, lilac, cobalt blue, butter yellow, soft peach and warm off-white. Sophisticated playful Gen Z art direction, carefully composed, realistic soft contact shadows immediately under the objects, clean studio lighting, crisp silhouette and fine fabric texture. Centered objects fully in frame, generous 10% transparent padding on all sides, square composition. No words, numbers, logos, watermark, UI or poster. Not a flat icon, not a collage, not a sprite sheet. One off-white T-shirt with a clear small coffee-brown splash stain on its front, draped over a folded lilac towel, beside a peach white-tipped stain applicator pen with no markings and a translucent cobalt blue water droplet sculpture. Make the stain clearly visible and the garment the main subject; sophisticated still life, not a chemical cleaning scene.

#### dry

Use case: stylized-concept. Asset type: production illustration for the Vietnamese young-adult mobile app Tôi Tự Lập, laundry section. Create ONE polished 3D editorial still-life illustration as an isolated object cluster with a truly transparent background. Soft premium molded clay, satin plastic and subtle frosted-glass materials, lilac, cobalt blue, butter yellow, soft peach and warm off-white. Sophisticated playful Gen Z art direction, carefully composed, realistic soft contact shadows immediately under the objects, clean studio lighting, crisp silhouette and fine fabric texture. Centered objects fully in frame, generous 10% transparent padding on all sides, square composition. No words, numbers, logos, watermark, UI or poster. Not a flat icon, not a collage, not a sprite sheet. A compact cobalt blue drying rack for a Vietnamese student apartment, with an airy off-white shirt and lilac towel hanging spaced apart, small butter-yellow clothes pegs, one soft peach clothes hanger. A small lilac cloud with two pale blue raindrops floats behind the rack. Clean open geometry, clothes look dry and softly textured, nothing crowded.

#### label

Use case: stylized-concept. Asset type: production illustration for the Vietnamese young-adult mobile app Tôi Tự Lập, laundry section. Create ONE polished 3D editorial still-life illustration as an isolated object cluster with a truly transparent background. Soft premium molded clay, satin plastic and subtle frosted-glass materials, lilac, cobalt blue, butter yellow, soft peach and warm off-white. Sophisticated playful Gen Z art direction, carefully composed, realistic soft contact shadows immediately under the objects, clean studio lighting, crisp silhouette and fine fabric texture. Centered objects fully in frame, generous 10% transparent padding on all sides, square composition. No words, numbers, logos, watermark, UI or poster. Not a flat icon, not a collage, not a sprite sheet. A sculptural cream garment care tag attached with a cobalt blue loop to a folded peach sweater, next to a small translucent lilac magnifying glass and one butter-yellow clothes peg. Tag face is completely blank, absolutely no symbols or lettering, care symbols will be rendered separately by code. Calm precise composition, fashion care editorial.

## Kiểm tra và giới hạn

- TypeScript noEmit; build xuất bản bắt buộc kiểm tra lại TypeScript.
- 139 lần dựng SSR/controller, 84 thao tác cho hai theme, bố cục thẻ, bảy panel, tiến trình bốn bước, chặn nhãn sớm, đổi câu trả lời, tìm không dấu, checklist riêng theo loại máy, giá/ghi chú và hẹn giờ. Test mock không xác minh layout hoặc focus thực tế.
- Logic kiểm tra 384 tổ hợp mẻ, 32 tổ hợp phơi và 600 mức cân làm tròn; giá 0/thiếu giá và đầu vào sai. Effect hẹn giờ được chạy bằng đồng hồ/listener giả.
- CSS nằm trong Laundry; không chạm header / Back; PostCSS và Lightning CSS biên dịch mục tiêu Safari 16.
- Kiểm tra header, điều hướng, Back từ mép trái, Health và Shopping hiện có; ảnh WebP có alpha, kích thước 720×720 và tổng dung lượng dưới 500 KB.
- Không có control-browser trong môi trường này: không mở preview hay dùng đường vòng trình duyệt. Chưa kiểm tra layout, scroll, focus, native gestures, clipboard và download trên điện thoại thực tế.

