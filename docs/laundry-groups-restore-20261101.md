# Giặt đồ — khôi phục thẻ gợi ý và thay minh họa, 01/11/2026

## Kết quả

Đối chiếu v493 (62b87b488424d0fea9c0d670082eb22326b537f9): giữ bảng màu và viền thẻ gốc trong app/laundry-genz.css, gỡ các màu kính/gradient và viền thay thế đã thêm trong v494. Khôi phục xanh trời #BEDCFF, kem #FFFDF7, hồng đào #F6D4CE, xanh lá #DBE6AD; chọn nhóm chuyển sang vàng #FFD51E, viền xanh #263A9D và viền cắt trắng 2 px. Thẻ hướng dẫn cùng hai thẻ lưu ý cũng trở lại màu và viền gốc.

Giữ bố cục hai cột, tiêu đề và nội dung luôn hiển thị. Thay SVG bằng bốn hình 3D đúng nhóm; khi đổi nhóm, hình trong thẻ hướng dẫn dùng cùng ảnh tương ứng. Không đổi nội dung hướng dẫn, bìa hay các mục cẩm nang/sổ tay vừa cập nhật.

## Kiểm tra

- 6 kiểm thử đạt: laundry-ui và laundry-quick-entry-ui; 263 lượt render và 173 thao tác của bộ điều khiển UI. Kiểm tra ảnh hướng dẫn đúng với cả bốn nhóm.
- Build production đạt: nội dung, TypeScript, Vinext, Worker artifact. Các cảnh báo bundle hiện có không chặn build.
- Trình duyệt trong khung mobile 430 px, sáng và tối: bốn ảnh tải đầy đủ; màu và shadow đúng các giá trị cũ; không tràn ngang. Đổi sang Áo trắng cập nhật đúng tiêu đề, ảnh và ba bước, chỉ có một nhóm được chọn.
- Ảnh WebP 720 × 720, alpha 0–255; tổng 165.906 byte cho bốn ảnh. Giữ nguyên các bản tạo gốc.
- Chưa kiểm tra trên điện thoại vật lý.

## Ảnh kiểm tra

- laundry-groups-light-1793545564181.jpg
- laundry-groups-dark-1793545522190.jpg

## Minh họa và bộ prompt

Tạo bằng image_gen tích hợp, transparent_background: true. Chỉ chuyển định dạng/kích thước sang WebP bằng ImageMagick, giữ alpha. Đường dẫn cuối cùng và prompt nguyên văn:

### color

/workspace/scratch/a981cac88b79/laundry-compact-cover/public/laundry-art/type-color-v6.webp

Use case: stylized-concept. Asset type: small mobile laundry-app illustration for Tôi Tự Lập. Create a premium tactile 3D pastel object still-life as one isolated transparent cutout. Match a cohesive soft 3D laundry illustration family: rounded plush forms, detailed cotton weave or delicate fabric texture, smooth matte clay/plastic accessories, clean soft lighting from upper left and faint contact shadow only. Palette of warm cream, peach, lavender, and cobalt blue. Front three-quarter view, centered compact square composition, garment clearly recognizable at 80 px, entire object visible with 8% breathing room. Genuine transparent alpha background, no backdrop, no frame, no border, no ground plane, no pedestal, no people, no hands, no logos, no watermark, no text, letters, numbers or care symbols. Not flat vector and not a line drawing. Subject: a neatly folded cobalt blue cotton crew-neck T-shirt with short sleeves, the round neckline and cloth thickness clearly visible, lying over one small folded peach cotton shirt. A tiny blank warm-cream fabric tag peeks out. The blue shirt is the dominant subject, saturated blue fabric with subtle realistic seams, two garments only. No white shirt and no laundry basket.

### white

/workspace/scratch/a981cac88b79/laundry-compact-cover/public/laundry-art/type-white-v6.webp

Use case: stylized-concept. Asset type: small mobile laundry-app illustration for Tôi Tự Lập. Create a premium tactile 3D pastel object still-life as one isolated transparent cutout. Match a cohesive soft 3D laundry illustration family: rounded plush forms, detailed cotton weave or delicate fabric texture, smooth matte clay/plastic accessories, clean soft lighting from upper left and faint contact shadow only. Palette of warm cream, peach, lavender, and cobalt blue. Front three-quarter view, centered compact square composition, garment clearly recognizable at 80 px, entire object visible with 8% breathing room. Genuine transparent alpha background, no backdrop, no frame, no border, no ground plane, no pedestal, no people, no hands, no logos, no watermark, no text, letters, numbers or care symbols. Not flat vector and not a line drawing. Subject: two neatly folded pristine warm-white cotton T-shirts, top shirt with visible round crew-neck and short sleeves, stacked lightly offset. Both garments must be genuinely WHITE, not pastel pink, blue, purple or cream-colored clothing. Subtle cool lavender shadows define the white cloth edges and cotton seams. One tiny blank care tag. No detergent, bleach, basket or colored garments.

### delicate

/workspace/scratch/a981cac88b79/laundry-compact-cover/public/laundry-art/type-delicate-v6.webp

Use case: stylized-concept. Asset type: small mobile laundry-app illustration for Tôi Tự Lập. Create a premium tactile 3D pastel object still-life as one isolated transparent cutout. Match a cohesive soft 3D laundry illustration family: rounded plush forms, detailed cotton weave or delicate fabric texture, smooth matte clay/plastic accessories, clean soft lighting from upper left and faint contact shadow only. Palette of warm cream, peach, lavender, and cobalt blue. Front three-quarter view, centered compact square composition, garment clearly recognizable at 80 px, entire object visible with 8% breathing room. Genuine transparent alpha background, no backdrop, no frame, no border, no ground plane, no pedestal, no people, no hands, no logos, no watermark, no text, letters, numbers or care symbols. Not flat vector and not a line drawing. Subject: a softly folded pale blush-pink lightweight blouse in a fine thin fluid fabric, with a modest round neckline, short flutter sleeves and a slightly draped hem showing its delicacy. A small folded lavender delicate cloth lies beside it. Fine translucent fabric edge but opaque garment body, elegant simple soft folds. No underwear, lingerie, body, mesh wash bag, washing machine, hardware or heavy cotton T-shirt.

### unknown

/workspace/scratch/a981cac88b79/laundry-compact-cover/public/laundry-art/type-unknown-v6.webp

Use case: stylized-concept. Asset type: small mobile laundry-app illustration for Tôi Tự Lập. Create a premium tactile 3D pastel object still-life as one isolated transparent cutout. Match a cohesive soft 3D laundry illustration family: rounded plush forms, detailed cotton weave or delicate fabric texture, smooth matte clay/plastic accessories, clean soft lighting from upper left and faint contact shadow only. Palette of warm cream, peach, lavender, and cobalt blue. Front three-quarter view, centered compact square composition, garment clearly recognizable at 80 px, entire object visible with 8% breathing room. Genuine transparent alpha background, no backdrop, no frame, no border, no ground plane, no pedestal, no people, no hands, no logos, no watermark, no text, letters, numbers or care symbols. Not flat vector and not a line drawing. Subject: a clear lavender magnifying glass resting diagonally in front of a large blank warm-cream fabric-care tag attached with a cobalt loop to a small folded peach knit garment. The magnifier and the blank care tag are the focal points; the folded fabric sits behind as context. The magnifier lens has a subtle transparent reflection, tag is completely blank without writing or invented symbols. No question mark or extra objects.

